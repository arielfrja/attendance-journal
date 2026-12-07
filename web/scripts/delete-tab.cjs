/* Cleanup: delete the test month tab (add-sheet probe) from the real spreadsheet. */
const { google } = require('googleapis');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env.local') });

async function main() {
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const sheets = google.sheets({ version: 'v4', auth });
  const id = process.env.SPREADSHEET_ID;
  const tabName = process.argv[2];
  if (!tabName) throw new Error('usage: node scripts/delete-tab.cjs "ספטמבר 2026"');

  const before = await sheets.spreadsheets.get({ spreadsheetId: id });
  const tab = before.data.sheets.find((s) => s.properties.title === tabName);
  if (!tab) return console.log(`tab "${tabName}" not present — nothing to do`);
  console.log('found tab, sheetId:', tab.properties.sheetId);

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: id,
    requestBody: { requests: [{ deleteSheet: { sheetId: tab.properties.sheetId } }] },
  });
  const after = await sheets.spreadsheets.get({ spreadsheetId: id });
  console.log('tabs after delete:', after.data.sheets.map((s) => s.properties.title).join(', '));
}

main().catch((e) => { console.error('ERROR:', e.status || '', e.message); process.exit(1); });
