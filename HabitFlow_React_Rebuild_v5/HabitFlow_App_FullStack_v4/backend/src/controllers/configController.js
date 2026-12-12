const config = require('../config');
/** Public: only what the login screen needs. */
exports.publicInfo = (req, res) => { const s = config.status(); res.json({ emailEnabled: s.email.mode !== 'disabled', emailDelivery: s.email.mode, verificationRequired: s.verificationRequired }); };
/** Logged-in: which optional services are configured. Booleans only - never a key, password or host. */
exports.status = (req, res) => res.json(config.status());
