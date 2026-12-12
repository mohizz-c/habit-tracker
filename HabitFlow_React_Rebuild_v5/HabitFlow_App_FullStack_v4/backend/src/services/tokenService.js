const crypto = require('crypto');
/** One-time tokens for e-mail verification and password reset. Only the SHA-256 hash is stored in the database. */
const TTL = { verify: 24 * 3600 * 1000, reset: 3600 * 1000 };
const hash = token => crypto.createHash('sha256').update(String(token)).digest('hex');
const looksValid = token => /^[0-9a-f]{64}$/.test(String(token || ''));
function create() { const token = crypto.randomBytes(32).toString('hex'); return { token, hash: hash(token) }; }
module.exports = { TTL, hash, looksValid, create };
