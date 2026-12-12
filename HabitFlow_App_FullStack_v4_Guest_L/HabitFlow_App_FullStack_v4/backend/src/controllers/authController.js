const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { User } = require('../models');
const { emailOf, validEmail, publicUser, langOf, tzOf } = require('./helpers');
const metrics = require('../metrics');
const config = require('../config');
const tokens = require('../services/tokenService');
const mailer = require('../services/mailer');
const accountMail = require('../services/accountMailService');
const { revokeSessions } = require('../services/sessionService');
const csrf = require('../middleware/csrf');

const regenerate = req => new Promise((ok, no) => req.session.regenerate(e => (e ? no(e) : ok())));
const saveSession = req => new Promise((ok, no) => req.session.save(e => (e ? no(e) : ok())));
const production = process.env.NODE_ENV === 'production';
const MAIL_OFF = { code: 'MAIL_NOT_CONFIGURED', message: 'The email service is not configured on this server.' };

/** Starts a fresh session for the user and returns the matching new CSRF token. */
async function startSession(req, user) {
  await regenerate(req);
  req.session.userId = user._id.toString();
  const csrfToken = csrf.rotate(req);
  await saveSession(req);
  return csrfToken;
}

exports.csrf = (req, res) => res.json({ csrfToken: csrf.ensureToken(req) });

exports.register = async (req, res) => {
  const name = String(req.body.name || '').trim(), email = emailOf(req.body.email), password = String(req.body.password || '');
  if (name.length < 2 || name.length > 50) return res.status(400).json({ message: 'Name must be 2–50 characters.' });
  if (!validEmail(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ message: 'Password must be 8–128 characters.' });
  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ message: 'An account with this email already exists.' });
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    // If the visitor is currently using a guest session, upgrade that same user record.
    // This preserves their habits, logs, reminders and achievements.
    const current = req.session.userId ? await User.findById(req.session.userId) : null;
    const upgradingGuest = !!(current && current.isGuest);
    const user = upgradingGuest
      ? await User.findByIdAndUpdate(current._id, { $set: { name, email, password: passwordHash, language: langOf(req.body.language), timezone: tzOf(req.body.timezone) || 'UTC', emailVerified: !config.verificationRequired(), isGuest: !!config.verificationRequired() } }, { new: true })
      : await User.create({ name, email, password: passwordHash, language: langOf(req.body.language), timezone: tzOf(req.body.timezone) || 'UTC' });
    metrics.signups.inc();
    let mail = { sent: false, mode: 'disabled' };
    if (config.verificationRequired()) {
      try { mail = await accountMail.sendVerification(user); } catch (e) { console.error('Verification email failed:', e.message); }
      return res.status(201).json({ verificationRequired: true, emailSent: mail.mode === 'smtp', user: publicUser(user) });
    }
    const csrfToken = await startSession(req, user);
    res.status(201).json({ user: publicUser(user), csrfToken, emailSent: false, upgradedGuest: upgradingGuest });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'Email already registered.' });
    throw e;
  }
};
/** Creates an anonymous account so visitors can try HabitFlow before registering. */
exports.guest = async (req, res) => {
  const id = crypto.randomUUID();
  const user = await User.create({
    name: 'Guest',
    email: `guest-${id}@guest.habitflow.local`,
    password: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12),
    emailVerified: true,
    isGuest: true,
    language: langOf(req.body.language),
    timezone: tzOf(req.body.timezone) || 'UTC'
  });
  const csrfToken = await startSession(req, user);
  res.status(201).json({ user: publicUser(user), csrfToken });
};

exports.login = async (req, res) => {
  const user = await User.findOne({ email: emailOf(req.body.email) });
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password)))
    return res.status(401).json({ message: 'Incorrect email or password.' });
  if (config.verificationRequired() && !user.emailVerified)
    return res.status(403).json({ code: 'EMAIL_NOT_VERIFIED', message: 'Please verify your email address before logging in.' });
  const csrfToken = await startSession(req, user);
  res.json({ user: publicUser(user), csrfToken });
};
exports.logout = (req, res) => req.session.destroy(e => {
  if (e) return res.status(500).json({ message: 'Could not log out.' });
  res.clearCookie('habitflow.sid', { httpOnly: true, sameSite: 'lax', secure: production });
  res.json({ message: 'Logged out.' });
});
exports.me = async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: 'Not logged in.' });
  const user = await User.findById(req.session.userId).select('-password');
  if (!user) return res.status(401).json({ message: 'User not found.' });
  res.json({ user: publicUser(user), csrfToken: csrf.ensureToken(req) });
};

/** POST { token } - consumes a one-time e-mail verification token. */
exports.verifyEmail = async (req, res) => {
  const token = String(req.body.token || '');
  if (!tokens.looksValid(token)) return res.status(400).json({ message: 'This verification link is invalid or has expired.' });
  const user = await User.findOneAndUpdate({ verifyTokenHash: tokens.hash(token), verifyExpires: { $gt: new Date() } },
    { $set: { emailVerified: true, isGuest: false }, $unset: { verifyTokenHash: 1, verifyExpires: 1 } }, { new: true });
  if (!user) return res.status(400).json({ message: 'This verification link is invalid or has expired.' });
  res.json({ message: 'Email verified. Thank you!', user: publicUser(user) });
};
/** POST { email? } - logged-in users get a new link for their own address; others by e-mail (generic answer). */
exports.resendVerification = async (req, res) => {
  if (!mailer.available()) return res.status(503).json(MAIL_OFF);
  const user = req.session.userId ? await User.findById(req.session.userId) : await User.findOne({ email: emailOf(req.body.email) });
  if (user && !user.emailVerified) {
    try { await accountMail.sendVerification(user); } catch (e) { console.error('Verification email failed:', e.message); }
  }
  res.json({ message: 'If that account exists and is not verified yet, a new verification email has been sent.' });
};
/** POST { email } - always answers the same way so it cannot be used to discover which e-mails have accounts. */
exports.forgotPassword = async (req, res) => {
  if (!mailer.available()) return res.status(503).json(MAIL_OFF);
  const email = emailOf(req.body.email);
  if (!validEmail(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
  const user = await User.findOne({ email });
  if (user) { try { await accountMail.sendReset(user); } catch (e) { console.error('Reset email failed:', e.message); } }
  res.json({ message: 'If an account exists for that email, a password reset link has been sent.' });
};
/** POST { token, password } - sets a new password, ends every existing session of that user. */
exports.resetPassword = async (req, res) => {
  const token = String(req.body.token || ''), password = String(req.body.password || '');
  if (password.length < 8 || password.length > 128) return res.status(400).json({ message: 'New password must be 8–128 characters.' });
  if (!tokens.looksValid(token)) return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
  const user = await User.findOneAndUpdate({ resetTokenHash: tokens.hash(token), resetExpires: { $gt: new Date() } },
    { $set: { password: await bcrypt.hash(password, 12), emailVerified: true }, $unset: { resetTokenHash: 1, resetExpires: 1 } }, { new: true });
  if (!user) return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
  await revokeSessions(user._id);
  res.json({ message: 'Password updated. You can log in now.' });
};
