/**
 * Full-database backup (all users). Writes a gzip file of one-document-per-line EJSON.
 *   npm run backup                     -> ./backups/habitflow-YYYYMMDD-HHMMSS.ndjson.gz
 *   npm run backup -- --dir /data --keep 14
 * The file contains password HASHES, e-mail addresses and journal notes: protect it (file mode is 0600) and encrypt where you store it.
 * The login sessions collection is deliberately excluded.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const mongoose = require('mongoose');
const Database = require('../src/config/database');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const dir = path.resolve(opt('dir', process.env.BACKUP_DIR || path.join(__dirname, '..', 'backups'))), keep = Number(opt('keep', 0)) || 0;
const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');

(async () => {
  const BSON = mongoose.mongo && mongoose.mongo.BSON; if (!BSON || !BSON.EJSON) throw new Error('The MongoDB driver does not expose EJSON.');
  await Database.getInstance().connect(process.env.MONGODB_URI);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = path.join(dir, `habitflow-${stamp()}.ndjson.gz`), gz = zlib.createGzip(), out = fs.createWriteStream(file, { mode: 0o600 });
  gz.pipe(out);
  const done = new Promise((ok, no) => { out.on('finish', ok); out.on('error', no); gz.on('error', no); });
  const write = async line => { if (!gz.write(line)) await new Promise(r => gz.once('drain', r)); };
  const db = mongoose.connection.db, names = (await db.listCollections().toArray()).map(c => c.name).filter(n => !n.startsWith('system.') && n !== 'sessions');
  await write(`#habitflow-backup 1 ${new Date().toISOString()}\n`);
  const counts = {};
  for (const name of names) {
    counts[name] = 0;
    for await (const doc of db.collection(name).find({})) { await write(`${name}\t${BSON.EJSON.stringify(doc, { relaxed: false })}\n`); counts[name]++; }
  }
  gz.end(); await done;
  console.log(`Backup written: ${file}`);
  Object.entries(counts).forEach(([n, c]) => console.log(`  ${n}: ${c}`));
  if (keep > 0) {
    const old = fs.readdirSync(dir).filter(f => /^habitflow-\d{8}-\d{6}\.ndjson\.gz$/.test(f)).sort().reverse().slice(keep);
    old.forEach(f => { fs.unlinkSync(path.join(dir, f)); console.log(`  removed old backup ${f}`); });
  }
  await Database.getInstance().disconnect();
})().catch(e => { console.error('Backup failed:', e.message); process.exit(1); });
