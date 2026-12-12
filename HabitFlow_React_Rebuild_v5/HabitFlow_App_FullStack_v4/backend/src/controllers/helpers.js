const { isDateKey, currentStreak, bestStreak, completionRate } = require('../services/streakService');
const { langOf } = require('../i18n');
const emailOf = v => String(v || '').trim().toLowerCase();
const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;
const colorOf = (v, fallback = '#8b7cf6') => (/^#[0-9a-fA-F]{6}$/.test(v || '') ? v : fallback);
const serverToday = () => new Date().toISOString().slice(0, 10);
/** The browser sends its local date (?today=YYYY-MM-DD); fall back to the server's date. */
const todayOf = req => { const t = String((req.query && req.query.today) || (req.body && req.body.today) || ''); return isDateKey(t) ? t : serverToday(); };
/** Returns a valid IANA time-zone name or null. */
const tzOf = v => {
  const s = String(v || '').trim();
  if (!s || s.length > 64) return null;
  try { new Intl.DateTimeFormat('en', { timeZone: s }); return s; } catch (_) { return null; }
};
const publicUser = u => ({ id: u._id, name: u.name, email: u.email, theme: u.theme, language: langOf(u.language), timezone: u.timezone || 'UTC', emailVerified: !!u.emailVerified, isGuest: !!u.isGuest, joinedAt: u.joinedAt });
const habitView = (h, today) => {
  const o = h.toObject ? h.toObject() : h;
  return { ...o, streak: currentStreak(o.completedDates, today), bestStreak: bestStreak(o.completedDates), rate30: completionRate(o.completedDates, today, 30), total: o.completedDates.length };
};
module.exports = { emailOf, validEmail, colorOf, todayOf, serverToday, publicUser, habitView, langOf, tzOf };
