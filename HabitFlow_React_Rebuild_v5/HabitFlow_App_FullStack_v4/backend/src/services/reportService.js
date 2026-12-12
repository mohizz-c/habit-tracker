const { addDays, bestStreak, currentStreak } = require('./streakService');
const analytics = require('./analyticsService');
const { t, WEEKDAYS, langOf } = require('../i18n');

const PERIODS = { weekly: 7, monthly: 30 };
/** Builds the data behind a weekly (7 days) or monthly (30 days) report ending on `today`. Pure. */
function build({ user, habits, logs, period, today }) {
  const days = PERIODS[period]; if (!days) throw new Error('Unknown period');
  const start = addDays(today, -(days - 1)), act = habits.filter(h => !h.archived);
  const perDay = []; for (let i = 0; i < days; i++) { const d = addDays(start, i); perDay.push({ date: d, count: habits.reduce((s, h) => s + ((h.completedDates || []).includes(d) ? 1 : 0), 0) }); }
  const perHabit = act.map(h => ({ title: h.title, category: h.category, ...analytics.windowStats(h, start, today), streak: currentStreak(h.completedDates || [], today), best: bestStreak(h.completedDates || []) }))
    .sort((a, b) => b.rate - a.rate || b.done - a.done);
  const done = perHabit.reduce((s, h) => s + h.done, 0), possible = perHabit.reduce((s, h) => s + h.possible, 0);
  const inWindow = logs.filter(l => l.date >= start && l.date <= today);
  const weekday = analytics.weekdayStats(habits, today, 90);
  return {
    period, days, start, end: today, userName: user.name,
    totals: {
      checkins: perDay.reduce((s, d) => s + d.count, 0), activeHabits: act.length, rate: possible ? Math.round(done / possible * 100) : 0,
      bestStreak: Math.max(0, ...act.map(h => bestStreak(h.completedDates || []))),
      avgMood: inWindow.length ? Math.round(inWindow.reduce((s, l) => s + l.mood, 0) / inWindow.length * 10) / 10 : null
    },
    perDay, perHabit, insights: analytics.insights({ habits, weekday, today })
  };
}
/** Turns an insight { key, params } into a sentence in the given language. */
function insightText(lang, ins) {
  const l = langOf(lang), p = { ...ins.params };
  if (p.day !== undefined) p.day = WEEKDAYS[l][p.day];
  return t(l, `insight.${ins.key}`, p);
}
module.exports = { PERIODS, build, insightText };
