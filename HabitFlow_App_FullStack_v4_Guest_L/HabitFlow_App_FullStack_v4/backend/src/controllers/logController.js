const { Habit, HabitLog } = require('../models');
const { isDateKey } = require('../services/streakService');

exports.save = async (req, res) => {
  const date = String(req.body.date || '');
  if (!isDateKey(date)) return res.status(400).json({ message: 'A valid date is required.' });
  const mood = Number(req.body.mood || 3);
  if (!Number.isInteger(mood) || mood < 1 || mood > 5) return res.status(400).json({ message: 'Mood must be 1–5.' });
  const habit = await Habit.findOne({ _id: req.params.id, user: req.session.userId });
  if (!habit) return res.status(404).json({ message: 'Habit not found.' });
  if (!habit.completedDates.includes(date)) return res.status(400).json({ message: 'Complete the habit for that day before adding a note.' });
  const note = String(req.body.note || '').trim().slice(0, 300);
  const log = await HabitLog.findOneAndUpdate({ habit: habit._id, date }, { $set: { user: req.session.userId, note, mood, updatedAt: new Date() } }, { upsert: true, new: true, setDefaultsOnInsert: true });
  res.json({ log });
};
exports.forHabit = async (req, res) => {
  const habit = await Habit.findOne({ _id: req.params.id, user: req.session.userId });
  if (!habit) return res.status(404).json({ message: 'Habit not found.' });
  const logs = await HabitLog.find({ habit: habit._id }).sort({ date: -1 }).limit(60);
  res.json({ logs });
};
exports.recent = async (req, res) => {
  const logs = await HabitLog.find({ user: req.session.userId, note: { $ne: '' } }).sort({ date: -1, updatedAt: -1 }).limit(8).populate('habit', 'title icon color');
  res.json({ logs: logs.filter(l => l.habit) });
};
