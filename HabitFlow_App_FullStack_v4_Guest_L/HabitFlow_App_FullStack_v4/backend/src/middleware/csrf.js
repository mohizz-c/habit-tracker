const crypto = require('crypto');
/**
 * CSRF protection (synchronizer token). The token lives in the server-side session and must be sent back in the
 * X-CSRF-Token header on every state-changing request. SameSite cookies and the Origin check remain as extra layers.
 */
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
const newToken = () => crypto.randomBytes(32).toString('hex');
function ensureToken(req) { if (!req.session.csrfToken) req.session.csrfToken = newToken(); return req.session.csrfToken; }
/** Call after session.regenerate() (login/register) so the fresh session gets a fresh token. */
function rotate(req) { req.session.csrfToken = newToken(); return req.session.csrfToken; }
function matches(expected, got) {
  if (!expected || !got) return false;
  const a = Buffer.from(String(expected)), b = Buffer.from(String(got));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function protect(req, res, next) {
  if (SAFE.has(req.method)) return next();
  if (req.session && matches(req.session.csrfToken, req.get('x-csrf-token'))) return next();
  res.status(403).json({ message: 'Security token missing or expired. Please try again.', code: 'CSRF_INVALID' });
}
module.exports = { ensureToken, rotate, protect, matches };
