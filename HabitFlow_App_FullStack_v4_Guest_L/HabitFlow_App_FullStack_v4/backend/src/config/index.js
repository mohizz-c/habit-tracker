/**
 * Central, read-at-call-time configuration.
 *
 * Secrets (SMTP password, AI API key, VAPID private key, ...) are NEVER hard-coded and NEVER sent to the browser.
 * Each one can be supplied as NAME=value or as NAME_FILE=/path/to/file (Docker / Kubernetes secrets).
 */
const fs = require('fs');

const clean = v => (typeof v === 'string' ? v.trim() : '');
const get = (name, fallback = '') => clean(process.env[name]) || fallback;
/** Reads NAME, or the file named by NAME_FILE. Returns '' when neither is set. */
function secret(name) {
  const direct = clean(process.env[name]);
  if (direct) return direct;
  const file = clean(process.env[name + '_FILE']);
  if (!file) return '';
  try { return fs.readFileSync(file, 'utf8').trim(); } catch (_) { return ''; }
}

const isProduction = () => process.env.NODE_ENV === 'production';
const appUrl = () => get('APP_URL', `http://localhost:${get('PORT', '5000')}`).replace(/\/+$/, '');

function mail() {
  const host = get('SMTP_HOST'), from = get('SMTP_FROM'), user = get('SMTP_USER'), pass = secret('SMTP_PASS');
  const port = Number(get('SMTP_PORT', '587')) || 587;
  const secureRaw = get('SMTP_SECURE').toLowerCase();
  const secure = secureRaw ? secureRaw === 'true' : port === 465;
  return { configured: !!(host && from && (!user || pass)), host, port, secure, user, pass, from };
}

const SAFE_LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i;
function ai() {
  const provider = get('AI_PROVIDER', 'anthropic').toLowerCase();
  const key = secret('AI_API_KEY');
  const anthropic = provider === 'anthropic';
  const model = get('AI_MODEL', anthropic ? 'claude-sonnet-5-5' : '');
  const baseUrl = get('AI_BASE_URL', anthropic ? 'https://api.anthropic.com' : 'https://api.openai.com/v1').replace(/\/+$/, '');
  const urlOk = /^https:\/\//i.test(baseUrl) || SAFE_LOCAL.test(baseUrl);
  return { configured: ['anthropic', 'openai'].includes(provider) && !!key && !!model && urlOk, provider, key, model, baseUrl };
}

function push() {
  const publicKey = get('VAPID_PUBLIC_KEY'), privateKey = secret('VAPID_PRIVATE_KEY'), subject = get('VAPID_SUBJECT');
  const subjectOk = /^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/i.test(subject);
  const extraHosts = get('PUSH_ALLOWED_HOSTS').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return { configured: !!(publicKey && privateKey && subjectOk), publicKey, privateKey, subject, extraHosts };
}

/** Enforcement only makes sense when a verification link can actually reach the user. */
const verificationRequired = () => get('EMAIL_VERIFICATION_REQUIRED').toLowerCase() === 'true' && (mail().configured || !isProduction());

/** Booleans only - safe to show to a logged-in user. Never includes a secret. */
function status() {
  const m = mail(), a = ai(), p = push();
  return {
    email: { configured: m.configured, mode: m.configured ? 'smtp' : isProduction() ? 'disabled' : 'dev-console' },
    ai: { configured: a.configured, provider: a.configured ? a.provider : null },
    push: { configured: p.configured },
    verificationRequired: verificationRequired()
  };
}

/** Human-readable problems, printed once at start-up (no secret values). */
function warnings() {
  const w = [], m = mail(), a = ai(), p = push();
  if (get('SMTP_HOST') && !m.configured) w.push('SMTP is partly configured: SMTP_HOST and SMTP_FROM are required, and SMTP_PASS when SMTP_USER is set.');
  if (get('AI_API_KEY') || get('AI_API_KEY_FILE')) { if (!a.configured) w.push('AI_API_KEY is set but AI is not usable: check AI_PROVIDER (anthropic|openai), AI_MODEL (required for openai) and AI_BASE_URL (https).'); }
  if ((get('VAPID_PUBLIC_KEY') || get('VAPID_PRIVATE_KEY')) && !p.configured) w.push('Push is partly configured: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT (mailto:you@example.com or https://...) are all required.');
  if (get('EMAIL_VERIFICATION_REQUIRED').toLowerCase() === 'true' && !verificationRequired()) w.push('EMAIL_VERIFICATION_REQUIRED=true is ignored in production until SMTP is configured (users could never verify).');
  if (isProduction() && m.configured && !get('APP_URL')) w.push('APP_URL is not set: links in e-mails will point to localhost. Set APP_URL=https://your-domain.');
  return w;
}

module.exports = { get, secret, isProduction, appUrl, mail, ai, push, verificationRequired, status, warnings };
