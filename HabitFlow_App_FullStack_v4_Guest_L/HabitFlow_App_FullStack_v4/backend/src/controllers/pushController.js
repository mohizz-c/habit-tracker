const { PushSubscription, User } = require('../models');
const config = require('../config');
const push = require('../services/pushService');
const { t } = require('../i18n');

exports.configInfo = (req, res) => { const c = config.push(); res.json({ enabled: c.configured, publicKey: c.configured ? c.publicKey : null }); };
const OFF = { code: 'PUSH_NOT_CONFIGURED', message: 'Push notifications are not configured on this server.' };

exports.subscribe = async (req, res) => {
  if (!config.push().configured) return res.status(503).json(OFF);
  const sub = push.cleanSubscription(req.body.subscription);
  if (!sub) return res.status(400).json({ message: 'Invalid push subscription.' });
  const mine = await PushSubscription.countDocuments({ user: req.session.userId });
  const existing = await PushSubscription.findOne({ endpoint: sub.endpoint });
  if (!existing && mine >= 10) return res.status(400).json({ message: 'Device limit reached (10).' });
  await PushSubscription.findOneAndUpdate({ endpoint: sub.endpoint }, { $set: { ...sub, user: req.session.userId, userAgent: String(req.get('user-agent') || '').slice(0, 200) } }, { upsert: true, setDefaultsOnInsert: true });
  res.status(201).json({ message: 'Subscribed.' });
};
exports.unsubscribe = async (req, res) => {
  await PushSubscription.deleteOne({ user: req.session.userId, endpoint: String(req.body.endpoint || '') });
  res.json({ message: 'Unsubscribed.' });
};
exports.test = async (req, res) => {
  if (!config.push().configured) return res.status(503).json(OFF);
  const user = await User.findById(req.session.userId).select('language');
  const lang = user ? user.language : 'en';
  const sent = await push.sendToUser(req.session.userId, { title: 'HabitFlow', body: t(lang, 'push.test'), tag: 'hf-test', url: '/' }, lang);
  if (!sent) return res.status(404).json({ message: 'No subscribed device accepted the notification.' });
  res.json({ message: 'Test notification sent.', devices: sent });
};
