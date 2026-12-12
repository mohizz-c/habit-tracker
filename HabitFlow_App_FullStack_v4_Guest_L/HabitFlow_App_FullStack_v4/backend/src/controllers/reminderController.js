const { Habit, Reminder } = require('../models');
const timeOk = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v || '');
const daysOf = v => (Array.isArray(v) && v.length ? [...new Set(v.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort() : [0, 1, 2, 3, 4, 5, 6]);

exports.list = async (req, res) => {
  const reminders = await Reminder.find({ user: req.session.userId }).sort({ time: 1 }).populate('habit', 'title icon color archived');
  res.json({ reminders: reminders.filter(r => r.habit) });
};
exports.create = async (req, res) => {
  if (!timeOk(req.body.time)) return res.status(400).json({ message: 'Time must look like 07:30.' });
  const habit = await Habit.findOne({ _id: req.body.habit, user: req.session.userId });
  if (!habit) return res.status(404).json({ message: 'Habit not found.' });
  if (await Reminder.countDocuments({ user: req.session.userId }) >= 30) return res.status(400).json({ message: 'Reminder limit reached (30).' });
  const reminder = await Reminder.create({ user: req.session.userId, habit: habit._id, time: req.body.time, days: daysOf(req.body.days) });
  res.status(201).json({ reminder });
};
exports.update = async (req, res) => {
  const set = {};
  if (req.body.time !== undefined) { if (!timeOk(req.body.time)) return res.status(400).json({ message: 'Time must look like 07:30.' }); set.time = req.body.time; }
  if (req.body.days !== undefined) set.days = daysOf(req.body.days);
  if (req.body.enabled !== undefined) set.enabled = !!req.body.enabled;
  const reminder = await Reminder.findOneAndUpdate({ _id: req.params.id, user: req.session.userId }, { $set: set }, { new: true });
  if (!reminder) return res.status(404).json({ message: 'Reminder not found.' });
  res.json({ reminder });
};
exports.remove = async (req, res) => {
  const deleted = await Reminder.findOneAndDelete({ _id: req.params.id, user: req.session.userId });
  if (!deleted) return res.status(404).json({ message: 'Reminder not found.' });
  res.json({ message: 'Reminder deleted.' });
};
