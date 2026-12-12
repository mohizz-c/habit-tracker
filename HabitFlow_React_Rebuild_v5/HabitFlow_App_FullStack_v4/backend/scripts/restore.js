/**
 * Restores a file made by scripts/backup.js into the CURRENT database.
 *   npm run restore -- --file backups/habitflow-20260101-120000.ndjson.gz --yes
 *   add --replace to empty the restored collections first (otherwise it refuses to touch non-empty ones)
 * Always stop the app first and keep a fresh backup of the current data.
 */
require('dotenv').config();
const fs = require('fs');
const zlib = require('zlib');
const readline = require('readline');
const mongoose = require('mongoose');
const Database = require('../src/config/database');

const args = process.argv.slice(2), has = n => args.includes('--' + n);
const opt = n => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : undefined; };
const file = opt('file');
if (!file || !has('yes')) { console.error('Usage: npm run restore -- --file <backup.ndjson.gz> --yes [--replace]'); process.exit(1); }
const lines = () => readline.createInterface({ input: fs.createReadStream(file).pipe(zlib.createGunzip()), crlfDelay: Infinity });

(async () => {
  const BSON = mongoose.mongo && mongoose.mongo.BSON; if (!BSON || !BSON.EJSON) throw new Error('The MongoDB driver does not expose EJSON.');
  // pass 1: validate the header and find the collections
  const counts = {}; let first = true;
  for await (const line of lines()) {
    if (first) { first = false; if (!line.startsWith('#habitflow-backup 1')) throw new Error('This is not a HabitFlow backup file.'); continue; }
    const tab = line.indexOf('\t'); if (tab < 1) continue; const name = line.slice(0, tab);
    if (name === 'sessions' || name.startsWith('system.')) throw new Error(`Refusing to restore the "${name}" collection.`);
    counts[name] = (counts[name] || 0) + 1;
  }
  await Database.getInstance().connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  for (const name of Object.keys(counts)) {
    const existing = await db.collection(name).estimatedDocumentCount();
    if (existing > 0 && !has('replace')) throw new Error(`Collection "${name}" already has ${existing} documents. Use --replace to overwrite it.`);
  }
  if (has('replace')) for (const name of Object.keys(counts)) await db.collection(name).deleteMany({});
  // pass 2: insert in batches
  const batch = {}, flush = async name => { if (batch[name] && batch[name].length) { await db.collection(name).insertMany(batch[name], { ordered: false }); batch[name] = []; } };
  first = true;
  for await (const line of lines()) {
    if (first) { first = false; continue; }
    const tab = line.indexOf('\t'); if (tab < 1) continue; const name = line.slice(0, tab);
    (batch[name] = batch[name] || []).push(BSON.EJSON.parse(line.slice(tab + 1), { relaxed: false }));
    if (batch[name].length >= 500) await flush(name);
  }
  for (const name of Object.keys(batch)) await flush(name);
  const models = require('../src/models'); await Promise.all(Object.values(models).map(m => m.syncIndexes()));
  console.log('Restore finished:'); Object.entries(counts).forEach(([n, c]) => console.log(`  ${n}: ${c}`));
  await Database.getInstance().disconnect();
})().catch(e => { console.error('Restore failed:', e.message); process.exit(1); });
