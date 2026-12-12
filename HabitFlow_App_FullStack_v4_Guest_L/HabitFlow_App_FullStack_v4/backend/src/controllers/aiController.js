const { Habit, User } = require('../models');
const { todayOf, habitView } = require('./helpers');
const config = require('../config');
const ai = require('../services/aiService');
const metrics = require('../metrics');

exports.recommendations = async (req, res) => {
  if (!config.ai().configured) {
    metrics.aiRequests.inc({ status: 'not_configured' });
    return res.status(503).json({ code: 'AI_NOT_CONFIGURED', message: 'AI recommendations are not configured on this server.' });
  }
  const today = todayOf(req);
  const [habits, user] = await Promise.all([Habit.find({ user: req.session.userId, archived: false }), User.findById(req.session.userId).select('language')]);
  try {
    const recommendations = await ai.recommend({ habitViews: habits.map(h => habitView(h, today)), lang: user ? user.language : 'en' });
    metrics.aiRequests.inc({ status: 'ok' });
    res.json({ recommendations, provider: config.ai().provider });
  } catch (e) {
    if (!(e instanceof ai.AiError)) throw e;
    metrics.aiRequests.inc({ status: e.code.toLowerCase() });
    console.error('AI recommendation failed:', e.code, e.status || '');
    res.status(502).json({ code: e.code, message: 'The AI service could not provide suggestions right now. Please try again later.' });
  }
};
