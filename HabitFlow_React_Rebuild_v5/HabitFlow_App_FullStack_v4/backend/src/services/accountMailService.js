const { User } = require('../models');
const config = require('../config');
const tokens = require('./tokenService');
const mailer = require('./mailer');

/** Creates a fresh one-time token, stores only its hash, and e-mails the link (fragment, so it is not sent to servers). */
async function sendVerification(user) {
  const { token, hash } = tokens.create();
  await User.updateOne({ _id: user._id }, { $set: { verifyTokenHash: hash, verifyExpires: new Date(Date.now() + tokens.TTL.verify) } });
  return mailer.sendTemplate('verify', user, `${config.appUrl()}/#verify=${token}`);
}
async function sendReset(user) {
  const { token, hash } = tokens.create();
  await User.updateOne({ _id: user._id }, { $set: { resetTokenHash: hash, resetExpires: new Date(Date.now() + tokens.TTL.reset) } });
  return mailer.sendTemplate('reset', user, `${config.appUrl()}/#reset=${token}`);
}
module.exports = { sendVerification, sendReset };
