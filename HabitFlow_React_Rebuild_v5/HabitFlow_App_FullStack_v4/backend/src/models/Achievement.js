const mongoose = require('mongoose');
/** NEW MODEL 2: a badge earned by a user (created by the AchievementFactory). */
const achievementSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  key: { type: String, required: true, maxlength: 40 },
  earnedAt: { type: Date, default: Date.now }
});
achievementSchema.index({ user: 1, key: 1 }, { unique: true });
module.exports = mongoose.model('Achievement', achievementSchema);
