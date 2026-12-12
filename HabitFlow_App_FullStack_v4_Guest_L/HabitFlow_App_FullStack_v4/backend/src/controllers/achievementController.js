const { Achievement } = require('../models');
const AchievementFactory = require('../services/achievementFactory');
exports.list = async (req, res) => {
  const earned = await Achievement.find({ user: req.session.userId });
  const map = new Map(earned.map(a => [a.key, a.earnedAt]));
  res.json({ achievements: AchievementFactory.catalog().map(c => ({ ...c, earned: map.has(c.key), earnedAt: map.get(c.key) || null })) });
};
