import { getSheetsClient, getSpreadsheetId } from './client.js';
import { mockResponseStore } from './mockData.js';
import { readResponseRows } from './responses.js';
import { RESP_CANDIDATES, resolveSheet } from './sheets.js';

export async function deleteReportRow(rowNumber, guide, date, isAdmin = false) {
  if (!rowNumber || rowNumber < 2) throw new Error('שורת דיווח לא תקינה');
  guide = (guide || '').trim();
  date = (date || '').trim().substring(0, 10);
  if (!guide) throw new Error('חסר שם מדריך');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('תאריך לא תקין');

  const existing = await readResponseRows();
  const found = existing.find((r) => r.rowNumber === rowNumber);
  if (!found) throw new Error('הדיווח כבר נמחק');
  if (!isAdmin && (found.guide !== guide || found.date !== date)) {
    throw new Error('הדיווח אינו שייך למדריך/תאריך הנוכחי');
  }

  const client = getSheetsClient();
  if (!client) {
    const idx = mockResponseStore.findIndex((r) => r.rowNumber === rowNumber);
    if (idx !== -1) mockResponseStore.splice(idx, 1);
    return { ok: true, deleted: rowNumber };
  }

  const spreadsheetId = getSpreadsheetId();
  const { name } = await resolveSheet(client, spreadsheetId, RESP_CANDIDATES);
  const meta = await client.spreadsheets.get({ spreadsheetId });
  const sheetId = meta.data.sheets?.find((s) => s.properties?.title === (name || 'Responses'))?.properties?.sheetId;
  if (sheetId === undefined) throw new Error('גיליון Responses לא נמצא');

  await client.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: rowNumber - 1, endIndex: rowNumber } } }],
    },
  });

  return { ok: true, deleted: rowNumber };
}
