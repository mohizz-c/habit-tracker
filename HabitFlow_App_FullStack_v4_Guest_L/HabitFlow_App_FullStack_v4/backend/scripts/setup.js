/**
 * Interactive, secure configuration helper:  npm run setup   (or: npm run setup -- --file ../.env  for docker compose)
 *  - generates SESSION_SECRET and VAPID keys locally
 *  - reads passwords / API keys WITHOUT echoing them to the screen
 *  - writes the file with permissions 0600 (owner only) and never prints a secret
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');
const { Writable } = require('stream');

const argv = process.argv.slice(2), fi = argv.indexOf('--file');
const target = path.resolve(fi >= 0 && argv[fi + 1] ? argv[fi + 1] : path.join(__dirname, '..', '.env'));
const SECRET_KEYS = new Set(['SESSION_SECRET', 'SMTP_PASS', 'AI_API_KEY', 'VAPID_PRIVATE_KEY']);

function parseEnv(text) {
  const out = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/); if (!m) continue;
    let v = m[2].trim(); if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1); out.set(m[1], v);
  }
  return out;
}
function fmt(v) {
  if (/^[\w@%+=:,./-]*$/.test(v)) return v;
  if (!v.includes('"') && !v.includes('\n')) return `"${v}"`;
  if (!v.includes("'") && !v.includes('\n')) return `'${v}'`;
  throw new Error('A value may not contain both quote types or line breaks.');
}

const muted = new Writable({ write(chunk, enc, cb) { if (!muted.on) process.stdout.write(chunk, enc); cb(); } }); muted.on = false;
const rl = readline.createInterface({ input: process.stdin, output: muted, terminal: !!process.stdin.isTTY });
const ask = (q, hidden = false) => new Promise(res => { process.stdout.write(q); muted.on = hidden; rl.question('', a => { muted.on = false; if (hidden) process.stdout.write('\n'); res(a.trim()); }); });
const yes = async (q, def = false) => { const a = (await ask(`${q} ${def ? '[Y/n]' : '[y/N]'} `)).toLowerCase(); return a ? a.startsWith('y') : def; };

(async () => {
  const exists = fs.existsSync(target), cur = exists ? parseEnv(fs.readFileSync(target, 'utf8')) : new Map(), next = new Map(cur);
  console.log(`\nHabitFlow setup -> ${target}${exists ? ' (existing values are kept unless you change them)' : ''}\n`);
  const text = async (key, label, def = '') => { const have = cur.get(key); const a = await ask(`${label}${have || def ? ` [${have || def}]` : ''}: `); if (a) next.set(key, a); else if (!have && def) next.set(key, def); };
  const secretAsk = async (key, label) => { const have = cur.has(key) && cur.get(key); const a = await ask(`${label}${have ? ' [press Enter to keep the current one]' : ''}: `, true); if (a) next.set(key, a); };

  next.set('NODE_ENV', cur.get('NODE_ENV') || 'development');
  await text('PORT', 'Port', '5000');
  await text('MONGODB_URI', 'MongoDB connection string', 'mongodb://127.0.0.1:27017/habitflow');
  await text('APP_URL', 'Public URL of the app (used in e-mail links)', `http://localhost:${next.get('PORT') || '5000'}`);
  if (!cur.get('SESSION_SECRET') || await yes('Generate a NEW SESSION_SECRET? (logs everyone out)', false)) next.set('SESSION_SECRET', crypto.randomBytes(48).toString('hex'));

  if (await yes('\nSet up e-mail (verification + password reset) via SMTP?', cur.has('SMTP_HOST'))) {
    await text('SMTP_HOST', 'SMTP host (e.g. smtp.yourprovider.com)');
    await text('SMTP_PORT', 'SMTP port', '587');
    await text('SMTP_SECURE', 'Use implicit TLS? (true for port 465, otherwise false)', next.get('SMTP_PORT') === '465' ? 'true' : 'false');
    await text('SMTP_USER', 'SMTP username (blank if none)');
    if (next.get('SMTP_USER')) await secretAsk('SMTP_PASS', 'SMTP password / app password (hidden)');
    await text('SMTP_FROM', 'From address (e.g. HabitFlow <no-reply@yourdomain.com>)');
    next.set('EMAIL_VERIFICATION_REQUIRED', (await yes('Require verified e-mail before login?', cur.get('EMAIL_VERIFICATION_REQUIRED') === 'true')) ? 'true' : 'false');
  }
  if (await yes('\nSet up AI habit recommendations?', cur.has('AI_API_KEY'))) {
    await text('AI_PROVIDER', 'Provider: anthropic or openai (openai = any OpenAI-compatible API)', 'anthropic');
    await text('AI_MODEL', 'Model name (leave blank for the default of the anthropic provider; required for openai)');
    if ((next.get('AI_PROVIDER') || '') === 'openai') await text('AI_BASE_URL', 'Base URL (blank = https://api.openai.com/v1)');
    await secretAsk('AI_API_KEY', 'API key (hidden)');
  }
  if (await yes('\nSet up push notifications (needs HTTPS or localhost)?', cur.has('VAPID_PUBLIC_KEY'))) {
    if (!cur.has('VAPID_PRIVATE_KEY') || await yes('Generate NEW VAPID keys? (devices must re-subscribe)', false)) {
      try { const k = require('web-push').generateVAPIDKeys(); next.set('VAPID_PUBLIC_KEY', k.publicKey); next.set('VAPID_PRIVATE_KEY', k.privateKey); console.log('Generated a new VAPID key pair.'); }
      catch (_) { console.log('web-push is not installed yet - run "npm install", then re-run this setup for the push step.'); }
    }
    await text('VAPID_SUBJECT', 'Contact for push services (mailto:you@example.com or https://...)');
  }

  const lines = ['# Generated by "npm run setup". Keep this file private (it is in .gitignore). Never commit it.'];
  for (const [k, v] of next) lines.push(`${k}=${fmt(v)}`);
  const tmp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, lines.join('\n') + '\n', { mode: 0o600 }); fs.renameSync(tmp, target); try { fs.chmodSync(target, 0o600); } catch (_) { /* Windows */ }
  console.log(`\nSaved ${next.size} settings to ${target} (permissions: owner only).`);
  console.log('Secrets set:', [...SECRET_KEYS].filter(k => next.get(k)).join(', ') || 'none', '- their values were not printed.');
  console.log('Next: npm run check-config   (add -- --smtp or -- --ai to test those connections for real)\n');
  rl.close();
})().catch(e => { console.error('Setup failed:', e.message); process.exit(1); });
