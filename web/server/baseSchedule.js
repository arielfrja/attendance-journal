import { getSheetsClient, getSpreadsheetId } from './client.js';
import { MOCK_BASE_SCHEDULE } from './mockData.js';
import { BASE_CANDIDATES, resolveSheet } from './sheets.js';

export async function readBaseRows() {
  const client = getSheetsClient();
  if (!client) return MOCK_BASE_SCHEDULE;

  const spreadsheetId = getSpreadsheetId();
  const { name } = await resolveSheet(client, spreadsheetId, BASE_CANDIDATES, true);
  if (!name) return [];

  const res = await client.spreadsheets.values.get({ spreadsheetId, range: `'${name}'!A1:J` });
  const values = res.data.values || [];
  if (!values.length) return [];

  const header = (values[0] || []).join('|');
  const startIdx = header.includes('יום') || header.includes('מדריך') || header.toLowerCase().includes('day') ? 1 : 0;

  const rows = [];
  for (let i = startIdx; i < values.length; i++) {
    const v = values[i] || [];
    const guide = String(v[7] || '').trim();
    if (!guide && !v[3] && !v[0]) continue;

    rows.push({
      day: String(v[0] || '').trim().charAt(0),
      start: String(v[1] || '').trim().substring(0, 5),
      end: String(v[2] || '').trim().substring(0, 5),
      school: String(v[3] || '').trim(),
      cls: String(v[4] || '').trim(),
      students: String(v[5] || '').trim(),
      special: String(v[6] || '').trim(),
      guide,
      symbol: String(v[8] || '').trim(),
      contact: String(v[9] || '').trim(),
      _sheetRow: i + 1,
    });
  }
  return rows;
}
