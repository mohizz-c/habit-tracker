/* Shows which optional services are configured (never prints secrets). Flags run real connection tests:
 *   npm run check-config               status only
 *   npm run check-config -- --smtp     also logs in to the SMTP server
 *   npm run check-config -- --ai       also makes one small AI request (may use a few tokens)
 *   npm run check-config -- --push     also validates the VAPID keys
 */
require('dotenv').config();
const config = require('../src/config');
const flags = new Set(process.argv.slice(2));
const mark = ok => (ok ? 'OK ' : '-- ');
(async () => {
  const s = config.status();
  console.log('\nHabitFlow configuration');
  console.log(`${mark(s.email.configured)} e-mail     : ${s.email.mode}${s.email.configured ? '' : ' (verification / reset links are not delivered)'}`);
  console.log(`${mark(s.ai.configured)} AI          : ${s.ai.configured ? s.ai.provider : 'not configured (the Recommendations feature will say so)'}`);
  console.log(`${mark(s.push.configured)} push        : ${s.push.configured ? 'configured' : 'not configured'}`);
  console.log(`   e-mail verification required: ${s.verificationRequired}`);
  const w = config.warnings(); if (w.length) { console.log('\nWarnings:'); w.forEach(x => console.log(' !', x)); }
  let failed = false;
  if (flags.has('--smtp')) {
    try { await require('../src/services/mailer').verifyConnection(); console.log('\nSMTP: connection and login succeeded.'); } catch (e) { failed = true; console.log('\nSMTP: FAILED -', e.message); }
  }
  if (flags.has('--ai')) {
    try { const r = await require('../src/services/aiService').recommend({ habitViews: [{ title: 'Drink water', category: 'Wellness', rate30: 60, streak: 2, archived: false }], lang: 'en' }); console.log(`\nAI: request succeeded (${r.length} suggestions).`); }
    catch (e) { failed = true; console.log('\nAI: FAILED -', e.code || '', e.message); }
  }
  if (flags.has('--push')) {
    try { const c = config.push(); if (!c.configured) throw new Error('not configured'); require('web-push').setVapidDetails(c.subject, c.publicKey, c.privateKey); console.log('\nPush: VAPID keys are valid.'); }
    catch (e) { failed = true; console.log('\nPush: FAILED -', e.message); }
  }
  console.log('');
  process.exit(failed ? 1 : 0);
})();
