const { Habit, HabitLog, Reminder } = require('../models');
const { isDateKey, addDays } = require('../services/streakService');
const AchievementFactory = require('../services/achievementFactory');
const { colorOf, todayOf, serverToday, habitView } = require('./helpers');
const metrics = require('../metrics');

const clean = body => ({
  title: String(body.title || '').trim(),
  description: String(body.description || '').trim().slice(0, 200),
  category: String(body.category || 'Personal').trim().slice(0, 30) || 'Personal',
  icon: String(body.icon || '✨').slice(0, 12)
});

exports.list = async (req, res) => {
  const today = todayOf(req);
  const habits = await Habit.find({ user: req.session.userId }).sort({ createdAt: -1 });
  res.json({ habits: habits.map(h => habitView(h, today)) });
};
exports.create = async (req, res) => {
  const data = clean(req.body);
  if (!data.title || data.title.length > 60) return res.status(400).json({ message: 'Habit name must be 1–60 characters.' });
  const habit = await Habit.create({ ...data, user: req.session.userId, color: colorOf(req.body.color) });
  const habits = await Habit.find({ user: req.session.userId });
  const newBadges = await AchievementFactory.award(req.session.userId, habits, todayOf(req));
  res.status(201).json({ habit: habitView(habit, todayOf(req)), newBadges });
};
exports.update = async (req, res) => {
  const data = clean(req.body);
  if (!data.title || data.title.length > 60) return res.status(400).json({ message: 'Habit name must be 1–60 characters.' });
  const set = { ...data };
  if (/^#[0-9a-fA-F]{6}$/.test(req.body.color || '')) set.color = req.body.color;
  const habit = await Habit.findOneAndUpdate({ _id: req.params.id, user: req.session.userId }, { $set: set }, { new: true, runValidators: true });
  if (!habit) return res.status(404).json({ message: 'Habit not found.' });
  res.json({ habit: habitView(habit, todayOf(req)) });
};
exports.toggle = async (req, res) => {
  const key = String(req.body.date || '');
  if (!isDateKey(key)) return res.status(400).json({ message: 'A valid local completion date is required.' });
  if (key > addDays(serverToday(), 1)) return res.status(400).json({ message: 'You cannot check in for a future date.' });
  const habit = await Habit.findOne({ _id: req.params.id, user: req.session.userId });
  if (!habit) return res.status(404).json({ message: 'Habit not found.' });
  const exists = habit.completedDates.includes(key);
  habit.completedDates = exists ? habit.completedDates.filter(d => d !== key) : [...habit.completedDates, key];
  await habit.save();
  let newBadges = [];
  if (exists) await HabitLog.deleteOne({ habit: habit._id, date: key });
  else {
    metrics.checkins.inc();
    const habits = await Habit.find({ user: req.session.userId });
    newBadges = await AchievementFactory.award(req.session.userId, habits, key);
  }
  res.json({ habit: habitView(habit, key), completed: !exists, date: key, newBadges });
};
exports.archive = async (req, res) => {
  const habit = await Habit.findOneAndUpdate({ _id: req.params.id, user: req.session.userId }, { $set: { archived: !!req.body.archived } }, { new: true });
  if (!habit) return res.status(404).json({ message: 'Habit not found.' });
  res.json({ habit: habitView(habit, todayOf(req)) });
};
exports.remove = async (req, res) => {
  const deleted = await Habit.findOneAndDelete({ _id: req.params.id, user: req.session.userId });
  if (!deleted) return res.status(404).json({ message: 'Habit not found.' });
  await Promise.all([HabitLog.deleteMany({ habit: deleted._id }), Reminder.deleteMany({ habit: deleted._id })]);
  res.json({ message: 'Habit deleted.' });
};
