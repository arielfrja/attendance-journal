import { getSheetsClient, getSpreadsheetId } from './client.js';
import { mockResponseStore } from './mockData.js';
import { RESP_CANDIDATES, resolveSheet } from './sheets.js';

export const RESP_HEADERS = [
  'מזהה דיווח', 'חותמת זמן', 'תאריך ביצוע', 'שם המדריך', 'התקיים בפועל',
  'נושא הפעילות', 'סוג פעילות',
  'בית ספר מקורי', 'כיתה מקורית', 'שעת התחלה מקורית', 'שעת סיום מקורית',
  'בית ספר בפועל', 'כיתה בפועל', 'שעת התחלה בפועל', 'שעת סיום בפועל',
  'סמל מוסד', 'איש קשר', 'מספר תלמידים', 'חינוך מיוחד', 'מדריך בפועל',
];

/** Resolve the journal tab, creating it with headers when it does not exist. */
export async function ensureResponsesSheet(client, spreadsheetId) {
  const { name } = await resolveSheet(client, spreadsheetId, RESP_CANDIDATES);
  if (name) return name;

  await client.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ addSheet: { properties: { title: 'Responses' } } }] },
  });
  await client.spreadsheets.values.update({
    spreadsheetId,
    range: "'Responses'!A1:T1",
    valueInputOption: 'RAW',
    requestBody: { values: [RESP_HEADERS] },
  });
  return 'Responses';
}

export async function readResponseRows() {
  const client = getSheetsClient();
  if (!client) return [...mockResponseStore];

  const spreadsheetId = getSpreadsheetId();
  const name = await ensureResponsesSheet(client, spreadsheetId);
  const res = await client.spreadsheets.values.get({ spreadsheetId, range: `'${name}'!A2:T` });
  const values = res.data.values || [];

  return values.map((v, idx) => ({
    id: String(v[0] || ''),
    stamp: String(v[1] || ''),
    date: String(v[2] || '').substring(0, 10),
    guide: String(v[3] || '').trim(),
    held: String(v[4] || '').trim(),
    topic: String(v[5] || '').trim(),
    type: String(v[6] || 'מתוכנן').trim(),
    orig: {
      school: String(v[7] || '').trim(),
      cls: String(v[8] || '').trim(),
      start: String(v[9] || '').trim().substring(0, 5),
      end: String(v[10] || '').trim().substring(0, 5),
    },
    actual: {
      school: String(v[11] || '').trim(),
      cls: String(v[12] || '').trim(),
      start: String(v[13] || '').trim().substring(0, 5),
      end: String(v[14] || '').trim().substring(0, 5),
    },
    symbol: String(v[15] || '').trim(),
    contact: String(v[16] || '').trim(),
    students: String(v[17] || '').trim(),
    special: String(v[18] || '').trim(),
    actualGuide: String(v[19] || '').trim(),
    rowNumber: idx + 2,
  })).filter((r) => r.date || r.guide);
}
