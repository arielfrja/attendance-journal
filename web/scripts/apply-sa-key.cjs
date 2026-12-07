/* One-off: write the service-account credentials into web/.env.local (gitignored).
 * GOOGLE_PRIVATE_KEY must be a SINGLE quoted line with literal \n escapes (dotenv format). */
const fs = require('fs');
const path = require('path');

const key = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE, '.secrets', 'zehut-web-key.json'), 'utf8'));
const envPath = path.join(__dirname, '..', '.env.local');
const old = new Map();
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) old.set(m[1], m[2]);
  }
}

const escapedKey = `"${key.private_key.replace(/\r?\n/g, '\\n')}"`;
const out = [
  `SPREADSHEET_ID=${old.get('SPREADSHEET_ID') || ''}`,
  `GOOGLE_SERVICE_ACCOUNT_EMAIL=${key.client_email}`,
  `GOOGLE_PRIVATE_KEY=${escapedKey}`,
  `ADMIN_PASSWORD=${old.get('ADMIN_PASSWORD') || ''}`,
  '',
];
fs.writeFileSync(envPath, out.join('\n'), 'utf8');

// verify dotenv-style parsing round-trip
const parsed = Object.fromEntries(
  fs.readFileSync(envPath, 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => {
    const i = l.indexOf('=');
    return [l.slice(0, i), l.slice(i + 1)];
  }),
);
const ok = parsed.GOOGLE_PRIVATE_KEY.includes('-----BEGIN PRIVATE KEY-----') && parsed.GOOGLE_PRIVATE_KEY.includes('-----END PRIVATE KEY-----');
console.log('keys:', Object.keys(parsed).join(', '));
console.log('private key single-line:', ok, '| length:', parsed.GOOGLE_PRIVATE_KEY.length);
