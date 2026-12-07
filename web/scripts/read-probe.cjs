/* Probe: read a range from the real sheet. usage: node scripts/read-probe.cjs "'Responses'!A1:J3" */
const { google } = require('googleapis');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env.local') });

async function main() {
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const sheets = google.sheets({ version: 'v4', auth });
  const range = process.argv[2] || "'Responses'!A1:J3";
  const res = await sheets.spreadsheets.values.get({ spreadsheetId: process.env.SPREADSHEET_ID, range });
  res.data.values.forEach((row, i) => console.log('row' + (i + 1), JSON.stringify(row)));
  console.log('total rows:', res.data.values.length);
}

main().catch((e) => { console.error('ERROR:', e.status || '', e.message); process.exit(1); });
