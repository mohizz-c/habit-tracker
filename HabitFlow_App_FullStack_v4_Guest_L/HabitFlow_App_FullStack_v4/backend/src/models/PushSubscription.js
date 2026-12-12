const mongoose = require('mongoose');
/** A browser/device that agreed to receive web-push notifications. */
const pushSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  endpoint: { type: String, required: true, unique: true, maxlength: 600 },
  p256dh: { type: String, required: true, maxlength: 200 },
  auth: { type: String, required: true, maxlength: 100 },
  userAgent: { type: String, default: '', maxlength: 200 },
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('PushSubscription', pushSchema);
