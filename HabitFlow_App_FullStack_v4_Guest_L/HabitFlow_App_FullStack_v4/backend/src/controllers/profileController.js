const bcrypt = require('bcryptjs');
const { User, Habit, HabitLog, Achievement, Reminder, PushSubscription } = require('../models');
const { emailOf, validEmail, publicUser, langOf, tzOf } = require('./helpers');
const accountMail = require('../services/accountMailService');
const { revokeSessions } = require('../services/sessionService');

exports.update = async (req, res) => {
  const name = String(req.body.name || '').trim(), email = emailOf(req.body.email);
  if (name.length < 2 || name.length > 50) return res.status(400).json({ message: 'Name must be 2–50 characters.' });
  if (!validEmail(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
  if (await User.findOne({ email, _id: { $ne: req.session.userId } })) return res.status(409).json({ message: 'That email is already used.' });
  const before = await User.findById(req.session.userId).select('email');
  if (!before) return res.status(404).json({ message: 'User not found.' });
  const set = { name, email };
  const changedEmail = before.email !== email;
  if (changedEmail) set.emailVerified = false; // a new address must be verified again
  if (['light', 'dark'].includes(req.body.theme)) set.theme = req.body.theme;
  const user = await User.findByIdAndUpdate(req.session.userId, set, { new: true, runValidators: true }).select('-password');
  if (changedEmail) { try { await accountMail.sendVerification(user); } catch (e) { console.error('Verification email failed:', e.message); } }
  res.json({ user: publicUser(user) });
};
exports.setTheme = async (req, res) => {
  if (!['light', 'dark'].includes(req.body.theme)) return res.status(400).json({ message: 'Theme must be light or dark.' });
  const user = await User.findByIdAndUpdate(req.session.userId, { theme: req.body.theme }, { new: true }).select('-password');
  res.json({ user: publicUser(user) });
};
/** PUT { language?, timezone? } */
exports.setPreferences = async (req, res) => {
  const set = {};
  if (req.body.language !== undefined) { if (!['en', 'ta'].includes(req.body.language)) return res.status(400).json({ message: 'Language must be en or ta.' }); set.language = langOf(req.body.language); }
  if (req.body.timezone !== undefined) { const tz = tzOf(req.body.timezone); if (!tz) return res.status(400).json({ message: 'Unknown time zone.' }); set.timezone = tz; }
  if (!Object.keys(set).length) return res.status(400).json({ message: 'Nothing to update.' });
  const user = await User.findByIdAndUpdate(req.session.userId, set, { new: true }).select('-password');
  res.json({ user: publicUser(user) });
};
exports.changePassword = async (req, res) => {
  const current = String(req.body.currentPassword || ''), next = String(req.body.newPassword || '');
  if (next.length < 8 || next.length > 128) return res.status(400).json({ message: 'New password must be 8–128 characters.' });
  const user = await User.findById(req.session.userId);
  if (!user || !(await bcrypt.compare(current, user.password))) return res.status(401).json({ message: 'Current password is incorrect.' });
  user.password = await bcrypt.hash(next, 12); await user.save();
  await revokeSessions(user._id, req.sessionID); // sign out other devices, keep this one
  res.json({ message: 'Password changed.' });
};
exports.deleteAccount = async (req, res) => {
  const user = await User.findById(req.session.userId);
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password))) return res.status(401).json({ message: 'Password is incorrect.' });
  const id = user._id;
  await Promise.all([Habit.deleteMany({ user: id }), HabitLog.deleteMany({ user: id }), Achievement.deleteMany({ user: id }), Reminder.deleteMany({ user: id }), PushSubscription.deleteMany({ user: id })]);
  await User.deleteOne({ _id: id });
  req.session.destroy(() => res.json({ message: 'Account deleted.' }));
};
