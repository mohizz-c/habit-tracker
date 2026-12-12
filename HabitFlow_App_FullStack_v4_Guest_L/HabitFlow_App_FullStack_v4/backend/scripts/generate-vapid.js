/* Prints a new VAPID key pair for web-push. Usage: npm run generate-vapid */
let webpush;
try { webpush = require('web-push'); } catch (_) { console.error('web-push is not installed. Run "npm install" in the backend folder first.'); process.exit(1); }
const k = webpush.generateVAPIDKeys();
console.log('Add these to backend/.env (or your Docker secrets). The PRIVATE key is a secret: never commit or share it.\n');
console.log(`VAPID_PUBLIC_KEY=${k.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${k.privateKey}`);
console.log('VAPID_SUBJECT=mailto:you@example.com   # change to your own address or https:// URL');
console.log('\nNote: changing the keys later signs every device out of push notifications; users must enable them again.');
