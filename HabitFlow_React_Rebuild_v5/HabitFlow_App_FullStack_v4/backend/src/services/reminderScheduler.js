const config = require('../config');
const { Reminder, PushSubscription } = require('../models');
const push = require('./pushService');
const { t } = require('../i18n');

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Local calendar date, HH:MM and weekday (0=Sun) of `date` in an IANA time zone. */
function localParts(date, timeZone = 'UTC') {
  let fmt;
  try { fmt = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }); }
  catch (_) { return localParts(date, 'UTC'); }
  const p = Object.fromEntries(fmt.formatToParts(date).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, weekday: WEEK.indexOf(p.weekday) };
}
/** Pure rule: should this reminder fire at this local moment? */
function isDue(reminder, habit, lp) {
  return !!reminder.enabled && reminder.time === lp.time && reminder.days.includes(lp.weekday) && !!habit && !habit.archived && !habit.completedDates.includes(lp.date);
}

/** One scheduler pass. Safe to run on several server instances: each reminder is claimed atomically once per day/time. */
async function tick(now = new Date()) {
  if (!config.push().configured) return 0;
  const userIds = await PushSubscription.distinct('user');
  if (!userIds.length) return 0;
  const reminders = await Reminder.find({ enabled: true, user: { $in: userIds } })
    .populate('user', 'timezone language').populate('habit', 'title icon completedDates archived');
  let sent = 0;
  for (const r of reminders) {
    if (!r.user || !r.habit) continue;
    const lp = localParts(now, r.user.timezone || 'UTC');
    if (!isDue(r, r.habit, lp)) continue;
    const key = `${lp.date}_${r.time}`;
    const claimed = await Reminder.findOneAndUpdate({ _id: r._id, lastSentKey: { $ne: key } }, { $set: { lastSentKey: key } });
    if (!claimed) continue;
    const lang = r.user.language || 'en';
    sent += await push.sendToUser(r.user._id, { title: 'HabitFlow', body: t(lang, 'push.timeFor', { icon: r.habit.icon, title: r.habit.title }), tag: `habit-${r.habit._id}`, url: '/#dashboard' }, lang);
  }
  return sent;
}
let timer = null;
function start() {
  if (timer || !config.push().configured) return false;
  timer = setInterval(() => { tick().catch(e => console.error('Reminder scheduler error:', e.message)); }, 30000);
  timer.unref();
  return true;
}
function stop() { if (timer) { clearInterval(timer); timer = null; } }
module.exports = { localParts, isDue, tick, start, stop };
