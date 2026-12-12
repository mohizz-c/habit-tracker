const mongoose = require('mongoose');
/** NEW MODEL 3: a reminder time (and weekdays) for a habit. */
const reminderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  habit: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true },
  time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  days: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },
  enabled: { type: Boolean, default: true },
  lastSentKey: { type: String, default: '' }, // "<local date>_<time>" - stops duplicate server push notifications
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Reminder', reminderSchema);
