const bcrypt = require('bcryptjs');
const { User } = require('../models');
const backup = require('../services/backupService');

exports.exportJson = async (req, res) => {
  const data = await backup.exportUser(req.session.userId);
  res.set({ 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="habitflow-backup-${new Date().toISOString().slice(0, 10)}.json"` }).send(JSON.stringify(data, null, 2));
};
/** POST { backup, mode: 'merge'|'replace', password? } - 'replace' needs the account password. */
exports.restore = async (req, res) => {
  const mode = req.body.mode === 'replace' ? 'replace' : req.body.mode === 'merge' ? 'merge' : null;
  if (!mode) return res.status(400).json({ message: 'Mode must be merge or replace.' });
  if (mode === 'replace') {
    const user = await User.findById(req.session.userId);
    if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password))) return res.status(401).json({ message: 'Password is incorrect.' });
  }
  let clean;
  try { clean = backup.validate(req.body.backup); } catch (e) { return res.status(400).json({ message: e.message }); }
  const result = await backup.restoreUser(req.session.userId, clean, mode);
  res.json({ message: 'Backup restored.', ...result });
};
