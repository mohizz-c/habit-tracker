/** Pure analytics (no database): weekday patterns, monthly trend, categories, mood trend and plain-language insights. */
const { addDays, currentStreak, bestStreak } = require('./streakService');

const dayDiff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
const dateKey = d => new Date(d).toISOString().slice(0, 10);
const weekdayOf = key => new Date(key + 'T00:00:00Z').getUTCDay();
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

/** First day a habit could have been done (creation day, or an earlier back-filled check-in). */
function firstDay(habit) {
  const dates = habit.completedDates || [];
  const first = dates.length ? [...dates].sort()[0] : null;
  const created = habit.createdAt ? dateKey(habit.createdAt) : null;
  return [created, first].filter(Boolean).sort()[0] || '0000-01-01';
}
/** done / possible days of one habit between start and end (inclusive), counting only days the habit existed. */
function windowStats(habit, start, end) {
  const from = start > firstDay(habit) ? start : firstDay(habit);
  if (from > end) return { done: 0, possible: 0, rate: 0 };
  const possible = dayDiff(from, end) + 1, set = new Set(habit.completedDates || []);
  let done = 0;
  for (let i = 0; i < possible; i++) if (set.has(addDays(from, i))) done++;
  return { done, possible, rate: pct(done, possible) };
}
const active = habits => habits.filter(h => !h.archived);

function weekdayStats(habits, today, days = 90) {
  const out = Array.from({ length: 7 }, (_, day) => ({ day, done: 0, possible: 0, rate: 0 }));
  const start = addDays(today, -(days - 1));
  for (const h of active(habits)) {
    const set = new Set(h.completedDates || []), from = start > firstDay(h) ? start : firstDay(h);
    for (let k = from; k <= today; k = addDays(k, 1)) { const o = out[weekdayOf(k)]; o.possible++; if (set.has(k)) o.done++; }
  }
  out.forEach(o => { o.rate = pct(o.done, o.possible); });
  return out;
}
/** Check-ins per calendar month for the last `months` months (oldest first), archived habits included. */
function monthlyTrend(habits, today, months = 6) {
  const keys = []; let y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  for (let i = 0; i < months; i++) { keys.unshift(`${y}-${String(m).padStart(2, '0')}`); m--; if (m === 0) { m = 12; y--; } }
  const counts = Object.fromEntries(keys.map(k => [k, 0]));
  habits.forEach(h => (h.completedDates || []).forEach(d => { const k = d.slice(0, 7); if (k in counts) counts[k]++; }));
  return keys.map(month => ({ month, count: counts[month] }));
}
function categoryStats(habits, today, days = 30) {
  const start = addDays(today, -(days - 1)), map = new Map();
  for (const h of active(habits)) {
    const s = windowStats(h, start, today), c = map.get(h.category) || { category: h.category, done: 0, possible: 0 };
    c.done += s.done; c.possible += s.possible; map.set(h.category, c);
  }
  return [...map.values()].map(c => ({ ...c, rate: pct(c.done, c.possible) })).sort((a, b) => b.rate - a.rate);
}
/** Average mood per 7-day bucket, oldest first; avg is null when there were no journal entries that week. */
function moodTrend(logs, today, weeks = 8) {
  const out = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const end = addDays(today, -w * 7), start = addDays(end, -6);
    const l = logs.filter(x => x.date >= start && x.date <= end);
    out.push({ end, avg: l.length ? Math.round(l.reduce((s, x) => s + x.mood, 0) / l.length * 10) / 10 : null, n: l.length });
  }
  return out;
}
function overallRate(habits, start, end) {
  let done = 0, possible = 0;
  active(habits).forEach(h => { const s = windowStats(h, start, end); done += s.done; possible += s.possible; });
  return { done, possible, rate: pct(done, possible) };
}

/** Insights as { key, params } so each language can word them itself. `day` is a weekday index (0 = Sunday). */
function insights({ habits, weekday, today }) {
  const list = [], act = active(habits);
  const totalPossible = weekday.reduce((s, d) => s + d.possible, 0);
  if (!act.length || totalPossible < 14 || !habits.some(h => (h.completedDates || []).length)) return [{ key: 'noData', params: {} }];
  const wd = weekday.filter(d => d.possible >= 4);
  if (wd.length >= 2) {
    const best = wd.reduce((a, b) => (b.rate > a.rate ? b : a)), worst = wd.reduce((a, b) => (b.rate < a.rate ? b : a));
    if (best.rate - worst.rate >= 15) { list.push({ key: 'bestWeekday', params: { day: best.day, pct: best.rate } }); list.push({ key: 'worstWeekday', params: { day: worst.day, pct: worst.rate } }); }
  }
  const start30 = addDays(today, -29), st = act.map(h => ({ h, s: windowStats(h, start30, today) })).filter(x => x.s.possible >= 7);
  if (st.length) {
    const top = st.reduce((a, b) => (b.s.rate > a.s.rate ? b : a)), weak = st.reduce((a, b) => (b.s.rate < a.s.rate ? b : a));
    if (top.s.rate >= 60) list.push({ key: 'topHabit', params: { title: top.h.title, pct: top.s.rate } });
    if (weak.s.rate < 50 && weak.h !== top.h) list.push({ key: 'weakHabit', params: { title: weak.h.title, pct: weak.s.rate } });
  }
  act.filter(h => !(h.completedDates || []).includes(today) && currentStreak(h.completedDates || [], today) >= 3)
    .slice(0, 2).forEach(h => list.push({ key: 'streakRisk', params: { title: h.title, n: currentStreak(h.completedDates, today) } }));
  const now = overallRate(habits, addDays(today, -6), today), prev = overallRate(habits, addDays(today, -13), addDays(today, -7));
  if (prev.possible >= 7) { const diff = now.rate - prev.rate; if (Math.abs(diff) >= 10) list.push({ key: diff > 0 ? 'trendUp' : 'trendDown', params: { pts: Math.abs(diff) } }); }
  return list;
}

function computeAdvanced({ habits, logs, today }) {
  const act = active(habits), start30 = addDays(today, -29);
  const weekday = weekdayStats(habits, today, 90);
  return {
    consistency: overallRate(habits, start30, today).rate,
    weekday, monthly: monthlyTrend(habits, today, 6), categories: categoryStats(habits, today, 30),
    moodTrend: moodTrend(logs, today, 8),
    perHabit: act.map(h => ({ id: h._id, title: h.title, icon: h.icon, color: h.color, ...windowStats(h, start30, today), streak: currentStreak(h.completedDates || [], today), best: bestStreak(h.completedDates || []) })).sort((a, b) => b.rate - a.rate),
    insights: insights({ habits, weekday, today })
  };
}
module.exports = { dayDiff, firstDay, windowStats, weekdayStats, monthlyTrend, categoryStats, moodTrend, overallRate, insights, computeAdvanced };
