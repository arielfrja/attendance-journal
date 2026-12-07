import { getSheetsClient, getSpreadsheetId } from './client.js';
import { MOCK_TOPICS } from './mockData.js';
import { TOPICS_CANDIDATES, resolveSheet } from './sheets.js';

const ACTIVE_VALUES = ['כן', 'yes', 'true'];

/** Distinct topics already reported — the fallback when there is no catalog. */
export function pastTopics(responses) {
  return [...new Set(responses.map((r) => r.topic).filter(Boolean))]
    .sort()
    .map((name) => ({ code: '', name, grade: '' }));
}

async function readCatalog(client, spreadsheetId, name) {
  const res = await client.spreadsheets.values.get({ spreadsheetId, range: `'${name}'!A1:D` });
  const values = res.data.values || [];
  if (values.length < 2) return [];

  return values
    .slice(1)
    .map((v) => ({
      code: String(v[0] || '').trim(),
      name: String(v[1] || v[0] || '').trim(),
      grade: String(v[2] || '').trim(),
      active: String(v[3] || 'כן').trim().toLowerCase(),
    }))
    .filter((t) => t.name && ACTIVE_VALUES.includes(t.active))
    .map(({ code, name: n, grade }) => ({ code, name: n, grade }));
}

/** Catalog sheet when present (and non-empty), otherwise the distinct past topics. */
export async function readTopics(responses) {
  const client = getSheetsClient();
  if (!client) return [...MOCK_TOPICS, ...pastTopics(responses)];

  const spreadsheetId = getSpreadsheetId();
  const { name } = await resolveSheet(client, spreadsheetId, TOPICS_CANDIDATES);
  const catalog = name ? await readCatalog(client, spreadsheetId, name) : [];
  return catalog.length ? catalog : pastTopics(responses);
}
