const mongoose = require('mongoose');
/** NEW MODEL 1: a daily journal entry (note + mood) attached to one habit check-in. */
const habitLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  habit: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  note: { type: String, default: '', trim: true, maxlength: 300 },
  mood: { type: Number, min: 1, max: 5, default: 3 },
  updatedAt: { type: Date, default: Date.now }
});
habitLogSchema.index({ habit: 1, date: 1 }, { unique: true });
module.exports = mongoose.model('HabitLog', habitLogSchema);
