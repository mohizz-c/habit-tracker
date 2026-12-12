const { Habit, HabitLog } = require('../models');
const { addDays } = require('../services/streakService');
const analytics = require('../services/analyticsService');
const { todayOf, habitView } = require('./helpers');

exports.summary = async (req, res) => {
  const today = todayOf(req);
  const all = await Habit.find({ user: req.session.userId });
  const active = all.filter(h => !h.archived).map(h => habitView(h, today));
  const doneToday = active.filter(h => h.completedDates.includes(today)).length;
  const perDay = {};
  all.forEach(h => h.completedDates.forEach(d => { perDay[d] = (perDay[d] || 0) + 1; }));
  const week = [];
  for (let i = 6; i >= 0; i--) { const d = addDays(today, -i); week.push({ date: d, count: perDay[d] || 0 }); }
  const heatmap = {};
  for (let i = 0; i < 140; i++) { const d = addDays(today, -i); if (perDay[d]) heatmap[d] = perDay[d]; }
  const since = addDays(today, -29);
  const moods = await HabitLog.find({ user: req.session.userId, date: { $gte: since } }).select('mood');
  res.json({
    today: { done: doneToday, total: active.length, percent: active.length ? Math.round(doneToday / active.length * 100) : 0 },
    totalCheckins: all.reduce((s, h) => s + h.completedDates.length, 0),
    activeHabits: active.length,
    longestCurrentStreak: Math.max(0, ...active.map(h => h.streak)),
    bestStreakEver: Math.max(0, ...active.map(h => h.bestStreak)),
    weekTotal: week.reduce((s, d) => s + d.count, 0),
    week, heatmap,
    averageMood: moods.length ? Math.round(moods.reduce((s, m) => s + m.mood, 0) / moods.length * 10) / 10 : null,
    perHabit: active.map(h => ({ id: h._id, title: h.title, icon: h.icon, color: h.color, streak: h.streak, best: h.bestStreak, rate30: h.rate30, total: h.total }))
      .sort((a, b) => b.streak - a.streak)
  });
};

/** GET /api/stats/advanced - weekday pattern, monthly trend, categories, mood trend and insights. */
exports.advanced = async (req, res) => {
  const today = todayOf(req);
  const [habits, logs] = await Promise.all([Habit.find({ user: req.session.userId }), HabitLog.find({ user: req.session.userId, date: { $gte: addDays(today, -60) } }).select('date mood')]);
  res.json(analytics.computeAdvanced({ habits: habits.map(h => h.toObject()), logs: logs.map(l => l.toObject()), today }));
};

/** CSV export of every check-in (with note and mood). Cells starting with = + - @ are neutralised. */
exports.exportCsv = async (req, res) => {
  const habits = await Habit.find({ user: req.session.userId });
  const logs = await HabitLog.find({ user: req.session.userId });
  const logMap = new Map(logs.map(l => [`${l.habit}_${l.date}`, l]));
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const rows = [['Habit', 'Category', 'Date', 'Mood', 'Note'].map(cell).join(',')];
  habits.forEach(h => [...h.completedDates].sort().forEach(d => {
    const l = logMap.get(`${h._id}_${d}`);
    rows.push([h.title, h.category, d, l ? l.mood : '', l ? l.note : ''].map(cell).join(','));
  }));
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="habitflow-export.csv"' }).send('\uFEFF' + rows.join('\r\n'));
};
