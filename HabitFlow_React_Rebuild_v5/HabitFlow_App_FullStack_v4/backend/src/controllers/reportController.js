const { Habit, HabitLog, User } = require('../models');
const { todayOf } = require('./helpers');
const report = require('../services/reportService');
const pdf = require('../services/pdfService');
const metrics = require('../metrics');

/** GET /api/reports/pdf?period=weekly|monthly&lang=en|ta&today=YYYY-MM-DD */
exports.pdf = async (req, res) => {
  const period = String(req.query.period || 'weekly');
  if (!report.PERIODS[period]) return res.status(400).json({ message: 'Period must be weekly or monthly.' });
  const today = todayOf(req);
  const [user, habits, logs] = await Promise.all([User.findById(req.session.userId).select('name language'), Habit.find({ user: req.session.userId }), HabitLog.find({ user: req.session.userId })]);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  const asked = ['en', 'ta'].includes(req.query.lang) ? req.query.lang : user.language;
  const { lang, fallback } = pdf.resolveLanguage(asked);
  const data = report.build({ user, habits: habits.map(h => h.toObject()), logs: logs.map(l => l.toObject()), period, today });
  let buf;
  try { buf = await pdf.render(data, { lang }); }
  catch (e) { if (e.code === 'MODULE_NOT_FOUND') return res.status(503).json({ message: 'PDF generation is not installed on this server (run npm install).' }); throw e; }
  metrics.reports.inc({ period });
  res.set({
    'Content-Type': 'application/pdf', 'Content-Length': buf.length, 'Cache-Control': 'no-store',
    'Content-Disposition': `attachment; filename="habitflow-${period}-report-${today}.pdf"`,
    'X-Report-Language': lang, 'X-Report-Language-Fallback': fallback ? '1' : '0', 'Access-Control-Expose-Headers': 'X-Report-Language, X-Report-Language-Fallback'
  }).send(buf);
};
