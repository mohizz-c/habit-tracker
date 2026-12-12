const config = require('../config');
const metrics = require('../metrics');
const templates = require('./emailTemplates');

let transport = null, signature = '';
/** In NODE_ENV=test every message is captured here instead of being sent. */
const outbox = [];

function getTransport() {
  const m = config.mail();
  if (!m.configured) return null;
  const sig = [m.host, m.port, m.secure, m.user, m.pass].join('|');
  if (!transport || sig !== signature) {
    const nodemailer = require('nodemailer'); // loaded lazily so the app still starts without SMTP
    transport = nodemailer.createTransport({
      host: m.host, port: m.port, secure: m.secure, auth: m.user ? { user: m.user, pass: m.pass } : undefined,
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000
    });
    signature = sig;
  }
  return transport;
}
/** True when a message can be delivered (SMTP) or at least shown to the developer (non-production console). */
const available = () => config.mail().configured || !config.isProduction();

/** Returns { sent, mode } where mode is 'smtp' | 'console' | 'disabled'. Throws if SMTP itself fails. */
async function send({ to, subject, text, html, type = 'other' }) {
  const t = getTransport();
  if (t) {
    await t.sendMail({ from: config.mail().from, to, subject, text, html });
    metrics.emails.inc({ type });
    return { sent: true, mode: 'smtp' };
  }
  if (!config.isProduction()) {
    if (process.env.NODE_ENV === 'test') outbox.push({ to, subject, text, type });
    else console.log(`[mail:dev-console] SMTP is not configured, so this e-mail was NOT sent.\nTo: ${to}\nSubject: ${subject}\n${text}`);
    return { sent: false, mode: 'console' };
  }
  return { sent: false, mode: 'disabled' };
}
async function sendTemplate(type, user, link) {
  const msg = templates.render(type, user.language, { name: user.name, link });
  return send({ to: user.email, type, ...msg });
}
/** Verifies the SMTP connection and login (used by `npm run check-config -- --smtp`). */
async function verifyConnection() { const t = getTransport(); if (!t) throw new Error('SMTP is not configured.'); await t.verify(); return true; }
module.exports = { send, sendTemplate, available, verifyConnection, outbox };
