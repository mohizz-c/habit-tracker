const path = require('path');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const helmet = require('helmet');
const routes = require('./routes');
const metrics = require('./metrics');

const production = process.env.NODE_ENV === 'production';

/** Builds the Express app. `sessionStore` can be injected (used by the tests). */
function createApp({ sessionStore } = {}) {
  const app = express();
  const secret = process.env.SESSION_SECRET;
  if (production && (!secret || secret.length < 32)) throw new Error('Set SESSION_SECRET to a random value of at least 32 characters.');
  if (production) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: { directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"], fontSrc: ["'self'", 'data:'],
      imgSrc: ["'self'", 'data:'], connectSrc: ["'self'"], objectSrc: ["'none'"],
      workerSrc: ["'self'"], manifestSrc: ["'self'"], frameAncestors: ["'none'"],
      upgradeInsecureRequests: production ? [] : null
    } }
  }));
  app.use(metrics.middleware);
  app.get('/metrics', async (req, res) => { res.set('Content-Type', metrics.register.contentType); res.end(await metrics.register.metrics()); });
  const smallJson = express.json({ limit: '20kb' });
  // the backup-restore route installs its own, larger parser (after authentication)
  app.use((req, res, next) => (req.path === '/api/backup/restore' ? next() : smallJson(req, res, next)));
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && origin !== `${req.protocol}://${req.get('host')}`) return res.status(403).json({ message: 'Cross-origin request blocked.' });
    next();
  });
  const store = sessionStore || (process.env.MONGODB_URI
    ? MongoStore.create({ mongoUrl: process.env.MONGODB_URI, collectionName: 'sessions', ttl: 604800, autoRemove: 'native' })
    : undefined);
  app.use(session({
    name: 'habitflow.sid', secret: secret || 'local-development-only-change-this-secret-123456',
    resave: false, saveUninitialized: false, rolling: true, store,
    cookie: { httpOnly: true, sameSite: 'lax', secure: production, maxAge: 604800000 }
  }));
  app.use('/api', routes);
  app.use('/api', (req, res) => res.status(404).json({ message: 'Not found.' }));
  // JSON errors (oversized or malformed bodies) instead of Express' default HTML page
  app.use('/api', (err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err && err.type === 'entity.too.large') return res.status(413).json({ message: 'The request is too large.' });
    if (err && err.type === 'entity.parse.failed') return res.status(400).json({ message: 'The request body is not valid JSON.' });
    console.error(err && err.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });
  app.use(express.static(path.join(__dirname, '..', '..', 'frontend'), {
    extensions: ['html'],
    setHeaders: (res, file) => { if (path.basename(file) === 'sw.js') res.set({ 'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/' }); }
  }));
  app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', '..', 'frontend', 'index.html')));
  return app;
}
module.exports = createApp;
