const mongoose = require('mongoose');
const { Habit, HabitLog, Reminder, Achievement, User } = require('../models');
const AchievementFactory = require('./achievementFactory');
const { isDateKey } = require('./streakService');

const LIMITS = { habits: 200, dates: 3700, logs: 3700, reminders: 30 };
const DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/, COLOR = /^#[0-9a-fA-F]{6}$/;
const str = (v, max, fallback = '') => String(v ?? fallback).trim().slice(0, max);

/** Everything a user owns, nested per habit so a restore never depends on database ids. Passwords/tokens/sessions are never included. */
async function exportUser(userId) {
  const [user, habits, logs, reminders, achievements] = await Promise.all([
    User.findById(userId).select('name email theme language timezone'),
    Habit.find({ user: userId }).sort({ createdAt: 1 }), HabitLog.find({ user: userId }), Reminder.find({ user: userId }), Achievement.find({ user: userId })
  ]);
  const by = (list, h) => list.filter(x => String(x.habit) === String(h._id));
  return {
    app: 'HabitFlow', format: 1, exportedAt: new Date().toISOString(),
    profile: { name: user.name, email: user.email, theme: user.theme, language: user.language, timezone: user.timezone },
    habits: habits.map(h => ({
      title: h.title, description: h.description, category: h.category, icon: h.icon, color: h.color, archived: h.archived,
      createdAt: h.createdAt.toISOString(), completedDates: [...h.completedDates].sort(),
      logs: by(logs, h).map(l => ({ date: l.date, note: l.note, mood: l.mood })),
      reminders: by(reminders, h).map(r => ({ time: r.time, days: r.days, enabled: r.enabled }))
    })),
    achievements: achievements.map(a => ({ key: a.key, earnedAt: a.earnedAt.toISOString() }))
  };
}

/** Validates + sanitises an uploaded backup. Returns { habits, achievements } or throws Error with a user-safe message. */
function validate(payload) {
  if (!payload || typeof payload !== 'object' || payload.app !== 'HabitFlow' || payload.format !== 1) throw new Error('This file is not a HabitFlow backup.');
  if (!Array.isArray(payload.habits) || payload.habits.length > LIMITS.habits) throw new Error(`A backup may contain at most ${LIMITS.habits} habits.`);
  let reminderCount = 0;
  const habits = payload.habits.map((h, i) => {
    if (!h || typeof h !== 'object') throw new Error(`Habit #${i + 1} is not valid.`);
    const title = str(h.title, 60); if (!title) throw new Error(`Habit #${i + 1} has no title.`);
    const dates = [...new Set((Array.isArray(h.completedDates) ? h.completedDates : []).filter(d => typeof d === 'string' && DATE.test(d) && isDateKey(d)))].sort();
    if (dates.length > LIMITS.dates) throw new Error(`Habit "${title}" has too many check-ins.`);
    const done = new Set(dates);
    const logs = (Array.isArray(h.logs) ? h.logs : []).slice(0, LIMITS.logs).filter(l => l && DATE.test(String(l.date)) && done.has(l.date) && Number.isInteger(l.mood) && l.mood >= 1 && l.mood <= 5)
      .map(l => ({ date: l.date, note: str(l.note, 300), mood: l.mood }));
    const reminders = (Array.isArray(h.reminders) ? h.reminders : []).filter(r => r && TIME.test(String(r.time))).map(r => ({
      time: r.time, enabled: r.enabled !== false, days: Array.isArray(r.days) && r.days.length ? [...new Set(r.days.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort() : [0, 1, 2, 3, 4, 5, 6]
    }));
    reminderCount += reminders.length;
    const created = new Date(h.createdAt);
    return {
      title, description: str(h.description, 200), category: str(h.category, 30, 'Personal') || 'Personal', icon: str(h.icon, 12, '✨') || '✨',
      color: COLOR.test(h.color || '') ? h.color : '#8b7cf6', archived: h.archived === true, createdAt: Number.isNaN(created.getTime()) ? new Date() : created,
      completedDates: dates, logs, reminders
    };
  });
  if (reminderCount > LIMITS.reminders) throw new Error(`A backup may contain at most ${LIMITS.reminders} reminders.`);
  const known = new Set(AchievementFactory.catalog().map(c => c.key));
  const achievements = (Array.isArray(payload.achievements) ? payload.achievements : []).filter(a => a && known.has(a.key))
    .map(a => ({ key: a.key, earnedAt: Number.isNaN(new Date(a.earnedAt).getTime()) ? new Date() : new Date(a.earnedAt) }));
  return { habits, achievements };
}

/**
 * Restores validated data. mode 'merge' skips habits that already exist (same title + category);
 * mode 'replace' removes the old data only AFTER the new data was inserted, so a failure never leaves the user with nothing.
 */
async function restoreUser(userId, clean, mode) {
  const existing = await Habit.find({ user: userId }).select('title category');
  const oldIds = existing.map(h => h._id);
  const skip = mode === 'merge' ? new Set(existing.map(h => `${h.title}\u0000${h.category}`)) : new Set();
  const incoming = clean.habits.filter(h => !skip.has(`${h.title}\u0000${h.category}`));
  const habitDocs = [], logDocs = [], reminderDocs = [];
  for (const h of incoming) {
    const _id = new mongoose.Types.ObjectId();
    habitDocs.push({ _id, user: userId, title: h.title, description: h.description, category: h.category, icon: h.icon, color: h.color, archived: h.archived, createdAt: h.createdAt, completedDates: h.completedDates });
    h.logs.forEach(l => logDocs.push({ user: userId, habit: _id, ...l }));
    h.reminders.forEach(r => reminderDocs.push({ user: userId, habit: _id, ...r }));
  }
  const newIds = habitDocs.map(h => h._id);
  try {
    if (habitDocs.length) await Habit.insertMany(habitDocs);
    if (logDocs.length) await HabitLog.insertMany(logDocs);
    if (reminderDocs.length) await Reminder.insertMany(reminderDocs);
  } catch (e) { // undo the partial insert; the old data was not touched
    await Promise.all([Habit.deleteMany({ _id: { $in: newIds } }), HabitLog.deleteMany({ habit: { $in: newIds } }), Reminder.deleteMany({ habit: { $in: newIds } })]);
    throw e;
  }
  if (mode === 'replace' && oldIds.length) {
    await Promise.all([Habit.deleteMany({ _id: { $in: oldIds } }), HabitLog.deleteMany({ habit: { $in: oldIds } }), Reminder.deleteMany({ habit: { $in: oldIds } })]);
  }
  for (const a of clean.achievements) await Achievement.updateOne({ user: userId, key: a.key }, { $setOnInsert: { earnedAt: a.earnedAt } }, { upsert: true });
  if (mode === 'replace') await Achievement.deleteMany({ user: userId, key: { $nin: clean.achievements.map(a => a.key) } });
  return { habits: habitDocs.length, skipped: clean.habits.length - incoming.length, checkins: habitDocs.reduce((s, h) => s + h.completedDates.length, 0), logs: logDocs.length, reminders: reminderDocs.length };
}
module.exports = { LIMITS, exportUser, validate, restoreUser };
