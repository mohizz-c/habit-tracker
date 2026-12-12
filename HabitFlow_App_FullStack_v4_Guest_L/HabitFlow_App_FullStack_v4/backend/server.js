require('dotenv').config();
const config = require('./src/config');
const Database = require('./src/config/database');
const createApp = require('./src/app');
const scheduler = require('./src/services/reminderScheduler');

const PORT = Number(process.env.PORT || 5000);
config.warnings().forEach(w => console.warn('[config]', w));
Database.getInstance().connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected');
    const server = createApp().listen(PORT, '0.0.0.0', () => console.log(`HabitFlow running on port ${PORT}`));
    const s = config.status();
    console.log(`[config] email: ${s.email.mode} | AI: ${s.ai.configured ? s.ai.provider : 'not configured'} | push: ${s.push.configured ? 'on' : 'not configured'} | e-mail verification required: ${s.verificationRequired}`);
    if (scheduler.start()) console.log('[config] server-side push reminders are running');
    const stop = () => { scheduler.stop(); server.close(() => Database.getInstance().disconnect().finally(() => process.exit(0))); setTimeout(() => process.exit(0), 8000).unref(); };
    process.on('SIGTERM', stop); process.on('SIGINT', stop);
  })
  .catch(e => { console.error('Startup failed:', e.message); process.exit(1); });
