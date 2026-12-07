import { getSheetsClient, getSpreadsheetId } from './client.js';
import { EXPORT_HEADERS, collectMonthRows, monthTabName } from './excelExport.js';

/** Mock mode: which month tabs already exist (process-local, like the responses store). */
const mockTabs = new Set();

function tabIdOf(meta, tabName) {
  return meta.data.sheets?.find((s) => s.properties?.title === tabName)?.properties?.sheetId;
}

async function writeTab(client, spreadsheetId, tabName, values) {
  const meta = await client.spreadsheets.get({ spreadsheetId });
  let sheetId = tabIdOf(meta, tabName);
  if (sheetId === undefined) {
    const created = await client.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: [{ addSheet: { properties: { title: tabName } } }] },
    });
    sheetId = created.data.replies?.[0]?.addSheet?.properties?.sheetId;
  } else {
    await client.spreadsheets.values.clear({ spreadsheetId, range: `'${tabName}'` });
  }
  await client.spreadsheets.values.update({
    spreadsheetId,
    range: `'${tabName}'!A1`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values },
  });
  await client.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        { updateSheetProperties: { properties: { sheetId, rightToLeft: true, gridProperties: { frozenRowCount: 1 } }, fields: 'rightToLeft,gridProperties.frozenRowCount' } },
        { repeatCell: { range: { sheetId, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
      ],
    },
  });
}

/**
 * Create/replace the month tab (e.g. "אוקטובר 2026") in the spreadsheet.
 * force=false + existing tab → `{ exists: true }` so the client can ask first.
 */
export async function buildMonthSheet(month, year, force = false) {
  const tabName = monthTabName(month, year);
  const rows = await collectMonthRows(month, year);
  const client = getSheetsClient();

  if (!client) {
    if (mockTabs.has(tabName) && !force) return { exists: true, tabName };
    mockTabs.add(tabName);
    return { ok: true, tabName, rows: rows.length, mock: true };
  }

  const spreadsheetId = getSpreadsheetId();
  const meta = await client.spreadsheets.get({ spreadsheetId });
  if (tabIdOf(meta, tabName) !== undefined && !force) return { exists: true, tabName };

  await writeTab(client, spreadsheetId, tabName, [EXPORT_HEADERS, ...rows.map((r) => r.values)]);
  return { ok: true, tabName, rows: rows.length };
}
