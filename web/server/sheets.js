/** Sheet discovery — the original app accepted several tab names per role. */

export const BASE_CANDIDATES = ['Base_Schedule', 'מערכת שעות בסיס', 'בסיס', 'Schedule', 'מערכת שעות'];
export const RESP_CANDIDATES = ['Responses', 'יומן ביצוע ותשובות', 'יומן ביצוע', 'תשובות', 'דיווחים'];
export const TOPICS_CANDIDATES = ['Topics_Catalog', 'נושאים', 'Topics', 'קטלוג נושאים'];

export async function sheetTitles(client, spreadsheetId) {
  const meta = await client.spreadsheets.get({ spreadsheetId });
  return (meta.data.sheets || []).map((s) => s.properties?.title).filter(Boolean);
}

export function pickSheetName(titles, candidates, fallbackFirst = false) {
  const hit = candidates.find((c) => titles.includes(c));
  if (hit) return hit;
  return fallbackFirst ? titles[0] || '' : '';
}

/** Resolve a role → tab name, or '' when no candidate exists. */
export async function resolveSheet(client, spreadsheetId, candidates, fallbackFirst = false) {
  const titles = await sheetTitles(client, spreadsheetId);
  return { titles, name: pickSheetName(titles, candidates, fallbackFirst) };
}
