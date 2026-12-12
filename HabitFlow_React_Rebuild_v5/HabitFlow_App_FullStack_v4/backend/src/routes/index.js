const express = require('express');
const rateLimit = require('express-rate-limit');
const { requireAuth, wrap, validId } = require('../middleware/auth');
const csrf = require('../middleware/csrf');
const auth = require('../controllers/authController');
const profile = require('../controllers/profileController');
const habits = require('../controllers/habitController');
const logs = require('../controllers/logController');
const achievements = require('../controllers/achievementController');
const reminders = require('../controllers/reminderController');
const stats = require('../controllers/statsController');
const aiCtl = require('../controllers/aiController');
const pushCtl = require('../controllers/pushController');
const reportCtl = require('../controllers/reportController');
const backupCtl = require('../controllers/backupController');
const configCtl = require('../controllers/configController');

const router = express.Router();
const test = process.env.NODE_ENV === 'test';
const limiter = (windowMs, limit, byUser = false) => rateLimit({
  windowMs, limit: test ? 1000 : limit, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again later.' },
  ...(byUser ? { keyGenerator: req => String(req.session.userId) } : {})
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: test ? 1000 : 10,
  standardHeaders: 'draft-7', legacyHeaders: false, message: { message: 'Too many attempts. Try again in 15 minutes.' }
});
const aiLimiter = limiter(3600 * 1000, 15, true), reportLimiter = limiter(3600 * 1000, 40, true), restoreLimiter = limiter(3600 * 1000, 10, true);

router.get('/health', (req, res) => res.json({ status: 'ok', app: 'HabitFlow', version: '4.0.0' }));
// CSRF: every POST/PUT/PATCH/DELETE below needs the X-CSRF-Token header (GET /api/csrf hands it out)
router.get('/csrf', auth.csrf);
router.use(csrf.protect);
router.get('/config/public', configCtl.publicInfo);
// auth
router.post('/auth/register', authLimiter, wrap(auth.register));
router.post('/auth/guest', authLimiter, wrap(auth.guest));
router.post('/auth/login', authLimiter, wrap(auth.login));
router.post('/auth/logout', auth.logout);
router.get('/auth/me', wrap(auth.me));
router.post('/auth/verify-email', authLimiter, wrap(auth.verifyEmail));
router.post('/auth/resend-verification', authLimiter, wrap(auth.resendVerification));
router.post('/auth/forgot-password', authLimiter, wrap(auth.forgotPassword));
router.post('/auth/reset-password', authLimiter, wrap(auth.resetPassword));
// profile
router.put('/profile', requireAuth, wrap(profile.update));
router.patch('/profile/theme', requireAuth, wrap(profile.setTheme));
router.put('/profile/preferences', requireAuth, wrap(profile.setPreferences));
router.put('/profile/password', requireAuth, authLimiter, wrap(profile.changePassword));
router.delete('/profile', requireAuth, authLimiter, wrap(profile.deleteAccount));
// habits
router.get('/habits', requireAuth, wrap(habits.list));
router.post('/habits', requireAuth, wrap(habits.create));
router.put('/habits/:id', requireAuth, validId, wrap(habits.update));
router.patch('/habits/:id/toggle', requireAuth, validId, wrap(habits.toggle));
router.patch('/habits/:id/archive', requireAuth, validId, wrap(habits.archive));
router.delete('/habits/:id', requireAuth, validId, wrap(habits.remove));
// journal (HabitLog)
router.get('/logs/recent', requireAuth, wrap(logs.recent));
router.get('/habits/:id/logs', requireAuth, validId, wrap(logs.forHabit));
router.put('/habits/:id/log', requireAuth, validId, wrap(logs.save));
// achievements, reminders, stats, export
router.get('/achievements', requireAuth, wrap(achievements.list));
router.get('/reminders', requireAuth, wrap(reminders.list));
router.post('/reminders', requireAuth, wrap(reminders.create));
router.put('/reminders/:id', requireAuth, validId, wrap(reminders.update));
router.delete('/reminders/:id', requireAuth, validId, wrap(reminders.remove));
router.get('/stats/summary', requireAuth, wrap(stats.summary));
router.get('/stats/advanced', requireAuth, wrap(stats.advanced));
router.get('/export.csv', requireAuth, wrap(stats.exportCsv));
// v4: AI, push, reports, backup, service status
router.get('/ai/recommendations', requireAuth, aiLimiter, wrap(aiCtl.recommendations));
router.get('/push/config', requireAuth, pushCtl.configInfo);
router.post('/push/subscribe', requireAuth, wrap(pushCtl.subscribe));
router.delete('/push/subscribe', requireAuth, wrap(pushCtl.unsubscribe));
router.post('/push/test', requireAuth, limiter(60 * 1000, 5, true), wrap(pushCtl.test));
router.get('/reports/pdf', requireAuth, reportLimiter, wrap(reportCtl.pdf));
router.get('/backup/export.json', requireAuth, wrap(backupCtl.exportJson));
router.post('/backup/restore', requireAuth, restoreLimiter, express.json({ limit: '5mb' }), wrap(backupCtl.restore));
router.get('/config/status', requireAuth, configCtl.status);

module.exports = router;
