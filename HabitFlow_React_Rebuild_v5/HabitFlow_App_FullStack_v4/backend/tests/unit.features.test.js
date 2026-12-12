process.env.NODE_ENV = 'test';
const fs = require('fs');
const os = require('os');
const path = require('path');

const tokens = require('../src/services/tokenService');
const csrf = require('../src/middleware/csrf');
const config = require('../src/config');
const i18n = require('../src/i18n');
const templates = require('../src/services/emailTemplates');
const mailer = require('../src/services/mailer');
const analytics = require('../src/services/analyticsService');
const reportService = require('../src/services/reportService');
const ai = require('../src/services/aiService');
const push = require('../src/services/pushService');
const scheduler = require('../src/services/reminderScheduler');
const backup = require('../src/services/backupService');
const pdf = require('../src/services/pdfService');
const { addDays } = require('../src/services/streakService');

const ENV_KEYS = ['SMTP_HOST', 'SMTP_FROM', 'SMTP_USER', 'SMTP_PASS', 'SMTP_PASS_FILE', 'SMTP_PORT', 'AI_PROVIDER', 'AI_API_KEY', 'AI_MODEL', 'AI_BASE_URL',
  'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT', 'EMAIL_VERIFICATION_REQUIRED', 'PDF_FONT_TAMIL', 'APP_URL', 'PUSH_ALLOWED_HOSTS'];
const saved = {};
beforeEach(() => { ENV_KEYS.forEach(k => { saved[k] = process.env[k]; delete process.env[k]; }); });
afterEach(() => { ENV_KEYS.forEach(k => { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }); });

describe('tokenService', () => {
  test('tokens are random, hashed and validated', () => {
    const a = tokens.create(), b = tokens.create();
    expect(a.token).not.toBe(b.token);
    expect(tokens.hash(a.token)).toBe(a.hash);
    expect(a.hash).not.toBe(a.token);
    expect(tokens.looksValid(a.token)).toBe(true);
    expect(tokens.looksValid('short')).toBe(false);
    expect(tokens.looksValid(undefined)).toBe(false);
  });
});

describe('csrf middleware', () => {
  const run = (method, session, header) => {
    let status = 200, body = null, nexted = false;
    const req = { method, session, get: n => (n === 'x-csrf-token' ? header : undefined) };
    const res = { status(s) { status = s; return this; }, json(b) { body = b; return this; } };
    csrf.protect(req, res, () => { nexted = true; });
    return { status, body, nexted };
  };
  test('safe methods pass without a token', () => { expect(run('GET', {}, undefined).nexted).toBe(true); });
  test('POST without or with a wrong token is rejected', () => {
    expect(run('POST', { csrfToken: 'abc123' }, undefined).status).toBe(403);
    const r = run('DELETE', { csrfToken: 'abc123' }, 'abc124'); expect(r.status).toBe(403); expect(r.body.code).toBe('CSRF_INVALID');
    expect(run('PUT', {}, 'abc123').status).toBe(403);
  });
  test('a different-length token is rejected without throwing', () => { expect(run('PATCH', { csrfToken: 'abc' }, 'abcdef').status).toBe(403); expect(run('PATCH', { csrfToken: 'abc' }, 'äöü').status).toBe(403); });
  test('the matching token passes; rotate() issues a new one', () => {
    const s = {}; const req = { session: s };
    const t1 = csrf.ensureToken(req); expect(csrf.ensureToken(req)).toBe(t1);
    expect(run('POST', s, t1).nexted).toBe(true);
    const t2 = csrf.rotate(req); expect(t2).not.toBe(t1); expect(run('POST', s, t1).status).toBe(403);
  });
});

describe('config', () => {
  test('nothing configured -> every optional service is off', () => {
    const s = config.status(); expect(s.email.configured).toBe(false); expect(s.ai.configured).toBe(false); expect(s.push.configured).toBe(false);
  });
  test('mail needs host + from, and a password when a user is set', () => {
    process.env.SMTP_HOST = 'smtp.example.com'; expect(config.mail().configured).toBe(false);
    process.env.SMTP_FROM = 'HabitFlow <no-reply@example.com>'; expect(config.mail().configured).toBe(true);
    process.env.SMTP_USER = 'user'; expect(config.mail().configured).toBe(false);
    process.env.SMTP_PASS = 'pw'; expect(config.mail().configured).toBe(true);
    expect(config.mail().secure).toBe(false); process.env.SMTP_PORT = '465'; expect(config.mail().secure).toBe(true);
  });
  test('secrets can come from NAME_FILE (docker secrets)', () => {
    const f = path.join(os.tmpdir(), `hf-secret-${process.pid}.txt`); fs.writeFileSync(f, 'file-secret\n');
    process.env.SMTP_PASS_FILE = f; expect(config.secret('SMTP_PASS')).toBe('file-secret');
    process.env.SMTP_PASS = 'direct'; expect(config.secret('SMTP_PASS')).toBe('direct'); fs.unlinkSync(f);
    process.env.SMTP_PASS = ''; expect(config.secret('SMTP_PASS')).toBe('');
  });
  test('AI: key required; anthropic has a default model, openai needs one; https required for remote hosts', () => {
    expect(config.ai().configured).toBe(false);
    process.env.AI_API_KEY = 'sk-test-secret'; expect(config.ai().configured).toBe(true);
    process.env.AI_PROVIDER = 'openai'; expect(config.ai().configured).toBe(false); process.env.AI_MODEL = 'some-model'; expect(config.ai().configured).toBe(true);
    process.env.AI_BASE_URL = 'http://evil.example.com/v1'; expect(config.ai().configured).toBe(false);
    process.env.AI_BASE_URL = 'http://localhost:11434/v1'; expect(config.ai().configured).toBe(true);
    process.env.AI_PROVIDER = 'unknown'; expect(config.ai().configured).toBe(false);
  });
  test('push needs both keys and a valid subject', () => {
    process.env.VAPID_PUBLIC_KEY = 'pub'; process.env.VAPID_PRIVATE_KEY = 'priv'; expect(config.push().configured).toBe(false);
    process.env.VAPID_SUBJECT = 'not-a-subject'; expect(config.push().configured).toBe(false);
    process.env.VAPID_SUBJECT = 'mailto:me@example.com'; expect(config.push().configured).toBe(true);
  });
  test('status() never contains a secret value', () => {
    process.env.AI_API_KEY = 'sk-super-secret'; process.env.SMTP_HOST = 'h'; process.env.SMTP_FROM = 'f@x.com'; process.env.SMTP_USER = 'u'; process.env.SMTP_PASS = 'p4ss-secret';
    process.env.VAPID_PUBLIC_KEY = 'pubkey'; process.env.VAPID_PRIVATE_KEY = 'privkey-secret'; process.env.VAPID_SUBJECT = 'mailto:a@b.co';
    const text = JSON.stringify(config.status()) + JSON.stringify(config.warnings());
    ['sk-super-secret', 'p4ss-secret', 'privkey-secret'].forEach(s => expect(text.includes(s)).toBe(false));
  });
  test('verification is only enforced when it can work', () => {
    process.env.EMAIL_VERIFICATION_REQUIRED = 'true'; expect(config.verificationRequired()).toBe(true); // non-production: dev console
    const old = process.env.NODE_ENV; process.env.NODE_ENV = 'production';
    expect(config.verificationRequired()).toBe(false); expect(config.warnings().join(' ')).toContain('ignored in production');
    process.env.SMTP_HOST = 'h'; process.env.SMTP_FROM = 'f@x.com'; expect(config.verificationRequired()).toBe(true);
    process.env.NODE_ENV = old;
  });
});

describe('i18n + e-mail templates', () => {
  test('t() interpolates and falls back to English / the key', () => {
    expect(i18n.t('en', 'push.timeFor', { icon: '💧', title: 'Water' })).toBe('💧 Time for: Water');
    expect(i18n.t('ta', 'push.timeFor', { icon: '💧', title: 'Water' })).toContain('Water');
    expect(i18n.t('xx', 'lang.name')).toBe('English'); expect(i18n.t('ta', 'no.such.key')).toBe('no.such.key');
  });
  test('every English key has a Tamil text', () => { Object.keys(i18n.D.en).forEach(k => expect(i18n.D.ta[k] !== undefined).toBe(true)); });
  test('templates escape user input and contain the link in both languages', () => {
    ['en', 'ta'].forEach(lang => {
      const m = templates.render('verify', lang, { name: '<script>alert(1)</script>', link: 'https://x.test/#verify=abc' });
      expect(m.html.includes('<script>')).toBe(false); expect(m.html).toContain('https://x.test/#verify=abc'); expect(m.text).toContain('https://x.test/#verify=abc'); expect(m.subject.length > 5).toBe(true);
    });
  });
  test('without SMTP the mailer captures the message in test mode (no network)', async () => {
    mailer.outbox.length = 0;
    const r = await mailer.sendTemplate('reset', { email: 'a@b.co', name: 'A', language: 'ta' }, 'https://x.test/#reset=1');
    expect(r.mode).toBe('console'); expect(r.sent).toBe(false); expect(mailer.outbox).toHaveLength(1); expect(mailer.outbox[0].to).toBe('a@b.co'); expect(mailer.available()).toBe(true);
  });
});

describe('analyticsService', () => {
  const today = '2026-03-15'; // a Sunday
  const days = (n, from = today) => Array.from({ length: n }, (_, i) => addDays(from, -i));
  const habit = (dates, extra = {}) => ({ title: 'H', category: 'Wellness', archived: false, completedDates: dates, createdAt: new Date('2026-01-01T00:00:00Z'), ...extra });
  test('windowStats only counts days since the habit existed', () => {
    const h = habit(days(5), { createdAt: new Date('2026-03-11T00:00:00Z') });
    expect(analytics.windowStats(h, '2026-03-01', today)).toEqual({ done: 5, possible: 5, rate: 100 });
    expect(analytics.windowStats(habit([]), '2026-03-10', today)).toEqual({ done: 0, possible: 6, rate: 0 });
  });
  test('weekdayStats finds the weekday that is always skipped', () => {
    const dates = days(90).filter(d => new Date(d + 'T00:00:00Z').getUTCDay() !== 1); // never on Mondays
    const w = analytics.weekdayStats([habit(dates)], today, 90);
    expect(w[1].rate).toBe(0); expect(w[2].rate).toBe(100); expect(w).toHaveLength(7);
  });
  test('monthlyTrend lists 6 months oldest first and counts check-ins', () => {
    const m = analytics.monthlyTrend([habit(['2026-03-01', '2026-03-02', '2026-02-10'])], today, 6);
    expect(m).toHaveLength(6); expect(m[0].month).toBe('2025-10'); expect(m[5]).toEqual({ month: '2026-03', count: 2 }); expect(m[4].count).toBe(1);
  });
  test('moodTrend averages per week and leaves empty weeks null', () => {
    const t = analytics.moodTrend([{ date: today, mood: 4 }, { date: addDays(today, -1), mood: 2 }], today, 2);
    expect(t[1].avg).toBe(3); expect(t[0].avg).toBeNull();
  });
  test('insights: "noData" without history, weekday + habit + streak insights with it', () => {
    expect(analytics.insights({ habits: [], weekday: analytics.weekdayStats([], today), today })[0].key).toBe('noData');
    const strong = habit(days(90).filter(d => new Date(d + 'T00:00:00Z').getUTCDay() !== 1), { title: 'Strong' });
    const weak = habit(days(40).filter((d, i) => i % 5 === 0), { title: 'Weak' });
    const habits = [strong, weak], keys = analytics.insights({ habits, weekday: analytics.weekdayStats(habits, today, 90), today }).map(i => i.key);
    expect(keys).toEqual(expect.arrayContaining(['bestWeekday', 'worstWeekday', 'topHabit', 'weakHabit']));
  });
  test('computeAdvanced returns every section', () => {
    const r = analytics.computeAdvanced({ habits: [habit(days(10))], logs: [], today });
    ['consistency', 'weekday', 'monthly', 'categories', 'moodTrend', 'perHabit', 'insights'].forEach(k => expect(r[k] !== undefined).toBe(true));
    expect(r.perHabit[0].rate).toBe(33);
  });
});

describe('reportService', () => {
  const today = '2026-03-15', habits = [{ title: 'Read', category: 'Learning', archived: false, createdAt: new Date('2026-01-01'), completedDates: [today, addDays(today, -1), addDays(today, -2)] }];
  test('weekly report totals', () => {
    const r = reportService.build({ user: { name: 'Asha' }, habits, logs: [{ date: today, mood: 5 }], period: 'weekly', today });
    expect(r.days).toBe(7); expect(r.perDay).toHaveLength(7); expect(r.totals.checkins).toBe(3); expect(r.totals.avgMood).toBe(5); expect(r.perHabit[0]).toMatchObject({ done: 3, possible: 7 });
    expect(r.start).toBe('2026-03-09');
  });
  test('monthly has 30 days and unknown periods are rejected', () => {
    expect(reportService.build({ user: { name: 'A' }, habits, logs: [], period: 'monthly', today }).perDay).toHaveLength(30);
    expect(() => reportService.build({ user: { name: 'A' }, habits, logs: [], period: 'yearly', today })).toThrow();
  });
  test('insightText localises weekday names', () => {
    expect(reportService.insightText('en', { key: 'bestWeekday', params: { day: 1, pct: 90 } })).toContain('Monday');
    expect(reportService.insightText('ta', { key: 'bestWeekday', params: { day: 1, pct: 90 } })).toContain('திங்கள்');
  });
});

describe('aiService', () => {
  const views = [{ title: 'Read', category: 'Learning', rate30: 50, streak: 2, archived: false, email: 'leak@x.com', note: 'private' }];
  const realFetch = global.fetch;
  afterEach(() => { global.fetch = realFetch; });
  test('parseJsonArray tolerates fences and chatter, rejects garbage', () => {
    expect(ai.parseJsonArray('Sure!\n```json\n[{"title":"a"}]\n```')).toHaveLength(1);
    expect(() => ai.parseJsonArray('no json here')).toThrow(); expect(() => ai.parseJsonArray('[{bad json}]')).toThrow();
  });
  test('sanitize trims, validates, de-duplicates and caps at 5', () => {
    const raw = [{ title: 'Read', description: 'x' }, { title: ' Walk  daily ', description: 'd'.repeat(500), category: 'Hacking', icon: 'not-emoji', reason: 'r' }, null, { title: '' },
      ...Array.from({ length: 8 }, (_, i) => ({ title: `Extra ${i}`, category: 'Fitness', icon: '🏃' }))];
    const out = ai.sanitize(raw, ['read']);
    expect(out).toHaveLength(5); expect(out[0].title).toBe('Walk daily'); expect(out[0].category).toBe('Personal'); expect(out[0].icon).toBe('✨'); expect(out[0].description.length).toBe(200); expect(out[1].icon).toBe('🏃');
  });
  test('buildContext shares only titles, categories and numbers', () => {
    const ctx = JSON.stringify(ai.buildContext(views)); expect(ctx.includes('leak@x.com')).toBe(false); expect(ctx.includes('private')).toBe(false); expect(ctx).toContain('Read');
  });
  test('not configured -> AI_NOT_CONFIGURED, no network call', async () => {
    global.fetch = () => { throw new Error('must not be called'); };
    let err; try { await ai.recommend({ habitViews: views, lang: 'en' }); } catch (e) { err = e; }
    expect(err.code).toBe('AI_NOT_CONFIGURED');
  });
  test('anthropic request shape and response parsing', async () => {
    process.env.AI_API_KEY = 'k-test'; let seen;
    global.fetch = async (url, init) => { seen = { url, init }; return { ok: true, json: async () => ({ content: [{ type: 'text', text: '[{"title":"Stretch","description":"d","category":"Fitness","icon":"🤸","reason":"r"}]' }] }) }; };
    const out = await ai.recommend({ habitViews: views, lang: 'ta' });
    expect(out[0].title).toBe('Stretch'); expect(seen.url).toBe('https://api.anthropic.com/v1/messages');
    expect(seen.init.headers['x-api-key']).toBe('k-test'); const body = JSON.parse(seen.init.body); expect(body.system).toContain('Tamil'); expect(JSON.stringify(body).includes('leak@x.com')).toBe(false);
  });
  test('openai-compatible request shape and response parsing', async () => {
    process.env.AI_API_KEY = 'k'; process.env.AI_PROVIDER = 'openai'; process.env.AI_MODEL = 'm'; let seen;
    global.fetch = async (url, init) => { seen = { url, init }; return { ok: true, json: async () => ({ choices: [{ message: { content: '[{"title":"Journal","category":"Mindfulness","icon":"📓"}]' } }] }) }; };
    const out = await ai.recommend({ habitViews: views, lang: 'en' });
    expect(out[0].title).toBe('Journal'); expect(seen.url).toBe('https://api.openai.com/v1/chat/completions'); expect(seen.init.headers.authorization).toBe('Bearer k');
  });
  test('upstream errors become AiError without leaking the response body', async () => {
    process.env.AI_API_KEY = 'k'; global.fetch = async () => ({ ok: false, status: 401, json: async () => ({ error: 'echo of key k' }) });
    let err; try { await ai.recommend({ habitViews: views, lang: 'en' }); } catch (e) { err = e; }
    expect(err.code).toBe('AI_UPSTREAM'); expect(err.status).toBe(401); expect(err.message.includes('echo')).toBe(false);
    global.fetch = async () => { throw new Error('network down'); };
    try { await ai.recommend({ habitViews: views, lang: 'en' }); } catch (e) { err = e; } expect(err.code).toBe('AI_UNREACHABLE');
  });
});

describe('pushService + scheduler rules', () => {
  test('only real push-service endpoints are accepted (SSRF guard)', () => {
    ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/Q', 'https://wns2-par02p.notify.windows.com/w/?token=1']
      .forEach(u => expect(push.endpointAllowed(u)).toBe(true));
    ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://localhost/x', 'https://evil.example.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://user:pw@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'not a url']
      .forEach(u => expect(push.endpointAllowed(u)).toBe(false));
    process.env.PUSH_ALLOWED_HOSTS = 'push.mycompany.test'; expect(push.endpointAllowed('https://push.mycompany.test/x')).toBe(true);
  });
  test('cleanSubscription validates keys', () => {
    const ok = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' } };
    expect(push.cleanSubscription(ok).endpoint).toBe(ok.endpoint);
    expect(push.cleanSubscription({ ...ok, keys: { p256dh: 'bad key!', auth: ok.keys.auth } })).toBeNull(); expect(push.cleanSubscription(null)).toBeNull(); expect(push.cleanSubscription({ endpoint: ok.endpoint })).toBeNull();
  });
  test('localParts converts an instant to the user\'s local date/time/weekday', () => {
    const when = new Date('2026-12-09T05:00:00Z'); // Wednesday
    expect(scheduler.localParts(when, 'Asia/Kolkata')).toEqual({ date: '2026-12-09', time: '10:30', weekday: 3 });
    expect(scheduler.localParts(when, 'America/Los_Angeles')).toEqual({ date: '2026-12-08', time: '21:00', weekday: 2 });
    expect(scheduler.localParts(new Date('2026-12-09T00:05:00Z'), 'UTC').time).toBe('00:05'); expect(scheduler.localParts(when, 'Not/AZone').time).toBe('05:00');
  });
  test('isDue: right minute, weekday, not archived, not already done', () => {
    const lp = { date: '2026-12-09', time: '08:00', weekday: 3 }, r = { enabled: true, time: '08:00', days: [1, 2, 3] }, h = { archived: false, completedDates: [] };
    expect(scheduler.isDue(r, h, lp)).toBe(true);
    expect(scheduler.isDue({ ...r, time: '08:01' }, h, lp)).toBe(false); expect(scheduler.isDue({ ...r, days: [0] }, h, lp)).toBe(false); expect(scheduler.isDue({ ...r, enabled: false }, h, lp)).toBe(false);
    expect(scheduler.isDue(r, { ...h, archived: true }, lp)).toBe(false); expect(scheduler.isDue(r, { ...h, completedDates: ['2026-12-09'] }, lp)).toBe(false);
  });
});

describe('backupService.validate', () => {
  const good = () => ({ app: 'HabitFlow', format: 1, habits: [{ title: ' Read ', category: 'Learning', completedDates: ['2026-03-01', '2026-03-01', '2026-03-02', 'bad'], logs: [{ date: '2026-03-01', note: 'x'.repeat(400), mood: 5 }, { date: '2026-03-09', note: 'no check-in that day', mood: 3 }, { date: '2026-03-02', mood: 9 }], reminders: [{ time: '07:30', days: [1, 9, 'x'] }, { time: '99:99' }], color: 'red' }], achievements: [{ key: 'first_habit', earnedAt: '2026-03-01T00:00:00Z' }, { key: 'made_up' }] });
  test('sanitises everything and drops what does not belong', () => {
    const c = backup.validate(good()), h = c.habits[0];
    expect(h.title).toBe('Read'); expect(h.completedDates).toEqual(['2026-03-01', '2026-03-02']); expect(h.logs).toHaveLength(1); expect(h.logs[0].note.length).toBe(300);
    expect(h.reminders).toHaveLength(1); expect(h.reminders[0].days).toEqual([1]); expect(h.color).toBe('#8b7cf6'); expect(c.achievements.map(a => a.key)).toEqual(['first_habit']);
  });
  test('rejects foreign files and oversized backups', () => {
    expect(() => backup.validate({ app: 'Other' })).toThrow(); expect(() => backup.validate(null)).toThrow();
    const many = good(); many.habits = Array.from({ length: backup.LIMITS.habits + 1 }, () => many.habits[0]); expect(() => backup.validate(many)).toThrow();
    const noTitle = good(); noTitle.habits[0].title = '  '; expect(() => backup.validate(noTitle)).toThrow();
  });
});

describe('pdfService', () => {
  function makeFakeDoc() {
    const calls = [];
    class Fake {
      constructor() {
        this.handlers = {}; this.page = { width: 595.28, height: 841.89, margins: { bottom: 48 } };
        this.proxy = new Proxy(this, { get: (t, p) => (p in t ? t[p] : (...a) => { calls.push([p, ...a]); return t.proxy; }) });
        return this.proxy;
      }
      on(ev, fn) { this.handlers[ev] = fn; return this.proxy || this; }
      registerFont(n, p) { calls.push(['registerFont', n, p]); }
      addPage() { calls.push(['addPage']); if (this.handlers.pageAdded) this.handlers.pageAdded(); return this; }
      end() { this.handlers.data(Buffer.from('%PDF-fake')); this.handlers.end(); }
    }
    return { Fake, calls };
  }
  const report = (n) => ({
    period: 'weekly', days: 7, start: '2026-03-09', end: '2026-03-15', userName: 'Asha', totals: { checkins: 9, activeHabits: n, rate: 64, bestStreak: 5, avgMood: 4.2 },
    perDay: Array.from({ length: 7 }, (_, i) => ({ date: `2026-03-${String(9 + i).padStart(2, '0')}`, count: i })),
    perHabit: Array.from({ length: n }, (_, i) => ({ title: i === 0 ? 'தண்ணீர் குடிக்க Drink water' : `Habit ${i}`, done: 3, possible: 7, rate: 43, streak: 2 })),
    insights: [{ key: 'bestWeekday', params: { day: 2, pct: 80 } }]
  });
  test('splitRuns separates Tamil from other text', () => {
    expect(pdf.splitRuns('Drink தண்ணீர் குடிக்க now')).toEqual([{ text: 'Drink ', tamil: false }, { text: 'தண்ணீர் குடிக்க', tamil: true }, { text: ' now', tamil: false }]);
    expect(pdf.splitRuns('plain')).toEqual([{ text: 'plain', tamil: false }]);
  });
  test('renders an English report to a Buffer and paginates long tables', async () => {
    const { Fake, calls } = makeFakeDoc();
    const buf = await pdf.render(report(60), { lang: 'en', PDFDocument: Fake });
    expect(Buffer.isBuffer(buf)).toBe(true); expect(calls.filter(c => c[0] === 'addPage').length >= 1).toBe(true);
    expect(calls.some(c => c[0] === 'registerFont')).toBe(false); expect(calls.some(c => c[0] === 'text' && String(c[1]).includes('Weekly report'))).toBe(true);
  });
  test('Tamil report registers the Tamil font and draws mixed text in runs', async () => {
    const f = path.join(os.tmpdir(), `hf-test-tamil-${process.pid}.ttf`); fs.writeFileSync(f, ''); process.env.PDF_FONT_TAMIL = f;
    expect(pdf.resolveLanguage('ta')).toEqual({ lang: 'ta', fallback: false });
    const { Fake, calls } = makeFakeDoc(); await pdf.render(report(3), { lang: 'ta', PDFDocument: Fake }); fs.unlinkSync(f);
    expect(calls.some(c => c[0] === 'registerFont' && c[1] === 'TamilR')).toBe(true);
    expect(calls.some(c => c[0] === 'font' && c[1] === 'TamilR')).toBe(true); expect(calls.some(c => c[0] === 'text' && String(c[1]).includes('வாராந்திர அறிக்கை'))).toBe(true);
  });
  test('English is always available', () => { expect(pdf.resolveLanguage('en')).toEqual({ lang: 'en', fallback: false }); expect(pdf.clip('abcdef', 4)).toBe('abc…'); });
});
