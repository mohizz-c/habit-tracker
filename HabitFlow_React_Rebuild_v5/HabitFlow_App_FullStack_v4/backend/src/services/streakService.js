/** Pure date helpers + streak maths (no database, easy to unit test). */
const DAY = 86400000;
const isDateKey = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z'));
const toUtc = key => Date.parse(key + 'T00:00:00Z');
const toKey = ms => new Date(ms).toISOString().slice(0, 10);
const addDays = (key, n) => toKey(toUtc(key) + n * DAY);

/** Current streak ending today (or yesterday, so an un-ticked "today" does not break it). */
function currentStreak(dates, today) {
  const set = new Set(dates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(cursor)) { n++; cursor = addDays(cursor, -1); }
  return n;
}
/** Longest run of consecutive days ever recorded. */
function bestStreak(dates) {
  const sorted = [...new Set(dates)].sort();
  let best = 0, run = 0, prev = null;
  for (const d of sorted) {
    run = prev && toUtc(d) - toUtc(prev) === DAY ? run + 1 : 1;
    best = Math.max(best, run); prev = d;
  }
  return best;
}
/** % of the last `days` days (ending today) that have a check-in. */
function completionRate(dates, today, days = 30) {
  const set = new Set(dates);
  let hit = 0;
  for (let i = 0; i < days; i++) if (set.has(addDays(today, -i))) hit++;
  return Math.round((hit / days) * 100);
}
module.exports = { isDateKey, addDays, currentStreak, bestStreak, completionRate };
