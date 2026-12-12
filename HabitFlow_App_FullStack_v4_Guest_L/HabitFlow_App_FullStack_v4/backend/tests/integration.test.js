process.env.NODE_ENV = 'test';
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Database = require('../src/config/database');
const createApp = require('../src/app');
const mailer = require('../src/services/mailer');

let mongod, app;
const today = new Date().toISOString().slice(0, 10);
const creds = { name: 'Test User', email: 'test@example.com', password: 'password123' };
const binary = (res, cb) => { const chunks = []; res.on('data', c => chunks.push(c)); res.on('end', () => cb(null, Buffer.concat(chunks))); };

/** supertest agent that automatically fetches / refreshes the CSRF token and sends it on every state-changing call. */
function client() {
  const agent = request.agent(app); let token = null;
  const ensure = async () => { if (!token) token = (await agent.get('/api/csrf')).body.csrfToken; return token; };
  const wrap = m => async (url, body) => { const r = await agent[m](url).set('X-CSRF-Token', await ensure()).send(body); if (r.body && r.body.csrfToken) token = r.body.csrfToken; if (url === '/api/auth/logout') token = null; return r; };
  return { get: url => agent.get(url), raw: agent, post: wrap('post'), put: wrap('put'), patch: wrap('patch'), delete: wrap('delete') };
}
const tokenFrom = (kind) => { const m = [...mailer.outbox].reverse().find(x => x.text.includes(`#${kind}=`)); return m ? m.text.match(new RegExp(`#${kind}=([0-9a-f]{64})`))[1] : null; };

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await Database.getInstance().connect(mongod.getUri());
  app = createApp(); // in-memory session store
});
afterAll(async () => { await Database.getInstance().disconnect(); await mongod.stop(); });

test('Singleton: Database returns the same instance', () => {
  expect(Database.getInstance()).toBe(Database.getInstance());
});
test('health endpoint works', async () => {
  const r = await request(app).get('/api/health');
  expect(r.status).toBe(200);
  expect(r.body.status).toBe('ok');
});
test('protected routes reject anonymous users', async () => {
  expect((await request(app).get('/api/habits')).status).toBe(401);
  expect((await request(app).get('/api/auth/me')).status).toBe(401);
});
test('register validates input', async () => {
  const r = await client().post('/api/auth/register', { ...creds, password: 'short' });
  expect(r.status).toBe(400);
});

describe('CSRF protection', () => {
  test('state-changing requests without a token are rejected', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password });
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('CSRF_INVALID');
  });
  test('a wrong token is rejected, the right one is accepted', async () => {
    const agent = request.agent(app);
    const { csrfToken } = (await agent.get('/api/csrf')).body;
    expect((await agent.post('/api/auth/login').set('X-CSRF-Token', 'f'.repeat(64)).send({})).status).toBe(403);
    expect((await agent.post('/api/auth/login').set('X-CSRF-Token', csrfToken).send({ email: 'nobody@example.com', password: 'whatever1' })).status).toBe(401);
  });
  test('a token from one session does not work in another', async () => {
    const a = request.agent(app), b = request.agent(app);
    const ta = (await a.get('/api/csrf')).body.csrfToken; await b.get('/api/csrf');
    expect((await b.post('/api/auth/login').set('X-CSRF-Token', ta).send({})).status).toBe(403);
  });
});

describe('logged-in user flow', () => {
  let a, habitId;
  beforeAll(async () => {
    a = client();
    const r = await a.post('/api/auth/register', creds);
    expect(r.status).toBe(201);
  });
  test('duplicate email is rejected', async () => {
    expect((await client().post('/api/auth/register', creds)).status).toBe(409);
  });
  test('wrong password is rejected', async () => {
    expect((await client().post('/api/auth/login', { email: creds.email, password: 'nope-nope' })).status).toBe(401);
  });
  test('create habit awards the first badge', async () => {
    const r = await a.post('/api/habits', { title: 'Read 10 pages', category: 'Learning', icon: '📚', color: '#22aa66' });
    expect(r.status).toBe(201);
    habitId = r.body.habit._id;
    expect(r.body.newBadges.map(b => b.key)).toContain('first_habit');
  });
  test('toggle check-in updates streak and badges', async () => {
    const r = await a.patch(`/api/habits/${habitId}/toggle`, { date: today });
    expect(r.status).toBe(200);
    expect(r.body.completed).toBe(true);
    expect(r.body.habit.streak).toBe(1);
    expect(r.body.newBadges.map(b => b.key)).toContain('first_checkin');
  });
  test('journal note requires a completed day and saves mood', async () => {
    const bad = await a.put(`/api/habits/${habitId}/log`, { date: '2020-01-01', note: 'x', mood: 4 });
    expect(bad.status).toBe(400);
    const ok = await a.put(`/api/habits/${habitId}/log`, { date: today, note: 'Felt great', mood: 5 });
    expect(ok.status).toBe(200);
    expect(ok.body.log.mood).toBe(5);
  });
  test('reminders can be created and listed', async () => {
    const c = await a.post('/api/reminders', { habit: habitId, time: '07:30', days: [1, 2, 3] });
    expect(c.status).toBe(201);
    const l = await a.get('/api/reminders');
    expect(l.body.reminders).toHaveLength(1);
    expect((await a.post('/api/reminders', { habit: habitId, time: '25:99' })).status).toBe(400);
  });
  test('stats summary reflects today', async () => {
    const r = await a.get(`/api/stats/summary?today=${today}`);
    expect(r.body.today.done).toBe(1);
    expect(r.body.longestCurrentStreak).toBe(1);
    expect(r.body.averageMood).toBe(5);
  });
  test('advanced analytics returns every section', async () => {
    const r = await a.get(`/api/stats/advanced?today=${today}`);
    expect(r.status).toBe(200);
    ['consistency', 'weekday', 'monthly', 'categories', 'moodTrend', 'perHabit', 'insights'].forEach(k => expect(r.body[k]).toBeDefined());
    expect(r.body.weekday).toHaveLength(7);
    expect(r.body.monthly).toHaveLength(6);
  });
  test('achievements list marks earned badges', async () => {
    const r = await a.get('/api/achievements');
    expect(r.body.achievements.find(b => b.key === 'first_habit').earned).toBe(true);
  });
  test('CSV export includes the habit', async () => {
    const r = await a.get('/api/export.csv');
    expect(r.status).toBe(200);
    expect(r.text).toContain('Read 10 pages');
  });
  test('preferences: language and time zone', async () => {
    const ok = await a.put('/api/profile/preferences', { language: 'ta', timezone: 'Asia/Kolkata' });
    expect(ok.status).toBe(200);
    expect(ok.body.user.language).toBe('ta');
    expect(ok.body.user.timezone).toBe('Asia/Kolkata');
    expect((await a.put('/api/profile/preferences', { timezone: 'Mars/Olympus' })).status).toBe(400);
    expect((await a.put('/api/profile/preferences', { language: 'fr' })).status).toBe(400);
  });
  test('PDF reports (weekly + monthly)', async () => {
    for (const period of ['weekly', 'monthly']) {
      const r = await a.get(`/api/reports/pdf?period=${period}&lang=en&today=${today}`).buffer(true).parse(binary);
      expect(r.status).toBe(200);
      expect(r.headers['content-type']).toContain('application/pdf');
      expect(r.body.slice(0, 4).toString()).toBe('%PDF');
    }
    const ta = await a.get(`/api/reports/pdf?period=weekly&lang=ta&today=${today}`).buffer(true).parse(binary);
    expect(ta.status).toBe(200);
    expect(['0', '1']).toContain(ta.headers['x-report-language-fallback']); // '1' = no Tamil font on this machine
    expect((await a.get('/api/reports/pdf?period=yearly')).status).toBe(400);
  });
  test('backup export + restore (merge, then replace with password)', async () => {
    const exp = await a.get('/api/backup/export.json');
    expect(exp.status).toBe(200);
    const backup = JSON.parse(exp.text);
    expect(backup.app).toBe('HabitFlow');
    expect(backup.habits[0].title).toBe('Read 10 pages');
    expect(backup.habits[0].logs).toHaveLength(1);
    expect(exp.text.includes('"password"')).toBe(false);
    const merge = await a.post('/api/backup/restore', { backup, mode: 'merge' });
    expect(merge.status).toBe(200);
    expect(merge.body.habits).toBe(0); // same title + category already exists
    expect(merge.body.skipped).toBe(1);
    expect((await a.post('/api/backup/restore', { backup, mode: 'replace' })).status).toBe(401); // password required
    expect((await a.post('/api/backup/restore', { backup, mode: 'replace', password: 'wrong-password' })).status).toBe(401);
    const rep = await a.post('/api/backup/restore', { backup, mode: 'replace', password: creds.password });
    expect(rep.status).toBe(200);
    expect(rep.body.habits).toBe(1);
    expect(rep.body.logs).toBe(1);
    const list = await a.get('/api/habits');
    expect(list.body.habits).toHaveLength(1);
    expect(list.body.habits[0].completedDates).toContain(today);
    expect((await a.post('/api/backup/restore', { backup: { app: 'Other' }, mode: 'merge' })).status).toBe(400);
    habitId = list.body.habits[0]._id; // ids change after a replace
  });
  test('users cannot touch other users\' habits', async () => {
    const b = client();
    await b.post('/api/auth/register', { name: 'Other', email: 'other@example.com', password: 'password123' });
    expect((await b.delete(`/api/habits/${habitId}`)).status).toBe(404);
  });
  test('archive then delete cascades', async () => {
    expect((await a.patch(`/api/habits/${habitId}/archive`, { archived: true })).body.habit.archived).toBe(true);
    expect((await a.delete(`/api/habits/${habitId}`)).status).toBe(200);
    expect((await a.get('/api/reminders')).body.reminders).toHaveLength(0);
  });
  test('prometheus metrics endpoint is exposed', async () => {
    const r = await request(app).get('/metrics');
    expect(r.status).toBe(200);
    expect(r.text).toContain('habitflow_checkins_total');
  });
});

describe('email verification', () => {
  const u = { name: 'Verify Me', email: 'verify@example.com', password: 'password123' };
  afterAll(() => { delete process.env.EMAIL_VERIFICATION_REQUIRED; });
  test('registration sends a link; the token verifies the address once', async () => {
    const c = client();
    expect((await c.post('/api/auth/register', u)).body.user.emailVerified).toBe(false);
    const token = tokenFrom('verify');
    expect(token).toBeTruthy();
    expect((await c.post('/api/auth/verify-email', { token: 'f'.repeat(64) })).status).toBe(400);
    const ok = await c.post('/api/auth/verify-email', { token });
    expect(ok.status).toBe(200);
    expect((await c.get('/api/auth/me')).body.user.emailVerified).toBe(true);
    expect((await c.post('/api/auth/verify-email', { token })).status).toBe(400); // single use
  });
  test('when verification is required, login is blocked until the link was used', async () => {
    process.env.EMAIL_VERIFICATION_REQUIRED = 'true';
    const c = client(), e = { name: 'Strict', email: 'strict@example.com', password: 'password123' };
    const reg = await c.post('/api/auth/register', e);
    expect(reg.status).toBe(201);
    expect(reg.body.verificationRequired).toBe(true);
    expect((await c.get('/api/auth/me')).status).toBe(401); // no session yet
    const blocked = await c.post('/api/auth/login', { email: e.email, password: e.password });
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe('EMAIL_NOT_VERIFIED');
    await c.post('/api/auth/verify-email', { token: tokenFrom('verify') });
    expect((await c.post('/api/auth/login', { email: e.email, password: e.password })).status).toBe(200);
    expect((await c.post('/api/auth/resend-verification', { email: 'nobody@example.com' })).status).toBe(200); // generic answer
    delete process.env.EMAIL_VERIFICATION_REQUIRED;
  });
  test('changing the e-mail address requires verifying it again', async () => {
    const c = client(); await c.post('/api/auth/login', { email: u.email, password: u.password });
    const before = mailer.outbox.length;
    const r = await c.put('/api/profile', { name: u.name, email: 'verify-new@example.com' });
    expect(r.body.user.emailVerified).toBe(false);
    expect(mailer.outbox.length).toBe(before + 1);
  });
});

describe('forgot / reset password', () => {
  const u = { name: 'Forgetful', email: 'forget@example.com', password: 'old-password-1' };
  beforeAll(async () => { await client().post('/api/auth/register', u); });
  test('the answer is identical for unknown and known e-mails; only known ones get mail', async () => {
    const before = mailer.outbox.length;
    const unknown = await client().post('/api/auth/forgot-password', { email: 'ghost@example.com' });
    expect(mailer.outbox.length).toBe(before);
    const known = await client().post('/api/auth/forgot-password', { email: u.email });
    expect(known.status).toBe(200);
    expect(known.body.message).toBe(unknown.body.message);
    expect(mailer.outbox.length).toBe(before + 1);
    expect((await client().post('/api/auth/forgot-password', { email: 'not-an-email' })).status).toBe(400);
  });
  test('the reset token sets a new password once', async () => {
    const token = tokenFrom('reset'), c = client();
    expect((await c.post('/api/auth/reset-password', { token, password: 'short' })).status).toBe(400);
    expect((await c.post('/api/auth/reset-password', { token: 'a'.repeat(64), password: 'new-password-1' })).status).toBe(400);
    expect((await c.post('/api/auth/reset-password', { token, password: 'new-password-1' })).status).toBe(200);
    expect((await c.post('/api/auth/reset-password', { token, password: 'another-pass-2' })).status).toBe(400); // single use
    expect((await client().post('/api/auth/login', { email: u.email, password: u.password })).status).toBe(401);
    expect((await client().post('/api/auth/login', { email: u.email, password: 'new-password-1' })).status).toBe(200);
  });
});

describe('optional services without configuration', () => {
  let c;
  beforeAll(async () => { c = client(); await c.post('/api/auth/register', { name: 'Svc', email: 'svc@example.com', password: 'password123' }); });
  test('AI recommendations say plainly that AI is not configured', async () => {
    const r = await c.get('/api/ai/recommendations');
    expect(r.status).toBe(503);
    expect(r.body.code).toBe('AI_NOT_CONFIGURED');
  });
  test('push is reported as not configured and subscribing is refused', async () => {
    expect((await c.get('/api/push/config')).body.enabled).toBe(false);
    expect((await c.post('/api/push/subscribe', { subscription: {} })).status).toBe(503);
    expect((await c.post('/api/push/test', {})).status).toBe(503);
  });
  test('status endpoints expose booleans only', async () => {
    const s = await c.get('/api/config/status');
    expect(s.body.ai.configured).toBe(false);
    expect(s.body.push.configured).toBe(false);
    expect(s.body.email.mode).toBe('dev-console');
    expect(Object.keys((await request(app).get('/api/config/public')).body).sort()).toEqual(['emailDelivery', 'emailEnabled', 'verificationRequired']);
  });
  test('AI works when a key is configured (provider call mocked)', async () => {
    process.env.AI_API_KEY = 'test-key'; const realFetch = global.fetch;
    global.fetch = async () => ({ ok: true, json: async () => ({ content: [{ type: 'text', text: '[{"title":"Evening walk","description":"10 minutes","category":"Fitness","icon":"🚶","reason":"Easy win"}]' }] }) });
    try {
      const r = await c.get('/api/ai/recommendations');
      expect(r.status).toBe(200);
      expect(r.body.recommendations[0].title).toBe('Evening walk');
    } finally { global.fetch = realFetch; delete process.env.AI_API_KEY; }
  });
});
