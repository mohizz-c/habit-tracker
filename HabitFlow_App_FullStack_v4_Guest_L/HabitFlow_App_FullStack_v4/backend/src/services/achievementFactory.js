const { Achievement } = require('../models');
const { currentStreak, bestStreak } = require('./streakService');

/** Catalog of every badge a user can earn. */
const CATALOG = [
  { key: 'first_habit',   title: 'First Step',      icon: '🌱', description: 'Create your first habit.' },
  { key: 'first_checkin', title: 'Off to a Start',  icon: '✅', description: 'Complete a habit for the first time.' },
  { key: 'streak_3',      title: 'Warming Up',      icon: '🔥', description: 'Reach a 3-day streak.' },
  { key: 'streak_7',      title: 'Week Warrior',    icon: '⚡', description: 'Reach a 7-day streak.' },
  { key: 'streak_30',     title: 'Unstoppable',     icon: '🏆', description: 'Reach a 30-day streak.' },
  { key: 'checkins_50',   title: 'Fifty Strong',    icon: '💪', description: 'Log 50 check-ins in total.' },
  { key: 'habits_5',      title: 'Habit Collector', icon: '🎯', description: 'Track 5 habits at once.' },
  { key: 'perfect_day',   title: 'Perfect Day',     icon: '🌟', description: 'Complete every active habit in one day (2+ habits).' }
];

/**
 * Factory pattern: decides which badge objects should exist for a user's
 * current state, hiding the rules from the controllers.
 */
class AchievementFactory {
  static catalog() { return CATALOG; }
  static evaluate(habits, today) {
    const active = habits.filter(h => !h.archived);
    const total = habits.reduce((s, h) => s + h.completedDates.length, 0);
    const bestNow = Math.max(0, ...habits.map(h => Math.max(currentStreak(h.completedDates, today), bestStreak(h.completedDates))));
    const earned = new Set();
    if (habits.length >= 1) earned.add('first_habit');
    if (total >= 1) earned.add('first_checkin');
    if (bestNow >= 3) earned.add('streak_3');
    if (bestNow >= 7) earned.add('streak_7');
    if (bestNow >= 30) earned.add('streak_30');
    if (total >= 50) earned.add('checkins_50');
    if (active.length >= 5) earned.add('habits_5');
    if (active.length >= 2 && active.every(h => h.completedDates.includes(today))) earned.add('perfect_day');
    return [...earned];
  }
  /** Saves any newly earned badges and returns only the new ones. */
  static async award(userId, habits, today) {
    const keys = AchievementFactory.evaluate(habits, today);
    const have = new Set((await Achievement.find({ user: userId }).select('key')).map(a => a.key));
    const fresh = keys.filter(k => !have.has(k));
    for (const key of fresh) {
      try { await Achievement.create({ user: userId, key }); } catch (e) { if (e.code !== 11000) throw e; }
    }
    return CATALOG.filter(c => fresh.includes(c.key));
  }
}
module.exports = AchievementFactory;
