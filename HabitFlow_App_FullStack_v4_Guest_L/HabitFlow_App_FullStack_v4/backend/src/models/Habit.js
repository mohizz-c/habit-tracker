const mongoose = require('mongoose');
const habitSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 60 },
  description: { type: String, default: '', trim: true, maxlength: 200 },
  category: { type: String, default: 'Personal', trim: true, maxlength: 30 },
  icon: { type: String, default: '✨', maxlength: 12 },
  color: { type: String, default: '#8b7cf6', match: /^#[0-9a-fA-F]{6}$/ },
  archived: { type: Boolean, default: false },
  completedDates: [{ type: String, match: /^\d{4}-\d{2}-\d{2}$/ }],
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Habit', habitSchema);
