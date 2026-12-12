const config = require('../config');
const metrics = require('../metrics');
const { PushSubscription } = require('../models');
const { t } = require('../i18n');

/** Only real push-service hosts are accepted so a client cannot make the server call arbitrary URLs (SSRF). */
const BUILT_IN_HOSTS = ['fcm.googleapis.com', 'android.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'];
const BUILT_IN_SUFFIXES = ['.push.services.mozilla.com', '.push.apple.com', '.notify.windows.com'];
function endpointAllowed(endpoint) {
  let u; try { u = new URL(String(endpoint)); } catch (_) { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return false;
  const h = u.hostname.toLowerCase();
  return BUILT_IN_HOSTS.includes(h) || BUILT_IN_SUFFIXES.some(s => h.endsWith(s)) || config.push().extraHosts.includes(h);
}
const b64url = (v, max) => typeof v === 'string' && v.length >= 8 && v.length <= max && /^[A-Za-z0-9_-]+=*$/.test(v);
/** Returns a clean { endpoint, p256dh, auth } or null. */
function cleanSubscription(sub) {
  if (!sub || typeof sub !== 'object' || !sub.keys) return null;
  if (!endpointAllowed(sub.endpoint) || String(sub.endpoint).length > 600) return null;
  if (!b64url(sub.keys.p256dh, 200) || !b64url(sub.keys.auth, 100)) return null;
  return { endpoint: String(sub.endpoint), p256dh: sub.keys.p256dh, auth: sub.keys.auth };
}

let lib = null, configured = '';
function webpush() {
  const c = config.push(), sig = `${c.subject}|${c.publicKey}`;
  if (!lib) lib = require('web-push'); // lazy: the app starts without it when push is off
  if (sig !== configured) { lib.setVapidDetails(c.subject, c.publicKey, c.privateKey); configured = sig; }
  return lib;
}

/** Sends one payload to every device of a user. Returns the number of push services that accepted it. */
async function sendToUser(userId, payload, lang = 'en') {
  if (!config.push().configured) return 0;
  const subs = await PushSubscription.find({ user: userId });
  let ok = 0;
  for (const s of subs) {
    try {
      await webpush().sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 3600 });
      ok++; metrics.pushes.inc();
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await PushSubscription.deleteOne({ _id: s._id }); // device unsubscribed
      else console.error('Push failed:', e.statusCode || e.message);
    }
  }
  return ok;
}
module.exports = { endpointAllowed, cleanSubscription, sendToUser, t };
