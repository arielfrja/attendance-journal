import { getSheetsClient, getSpreadsheetId } from './client.js';
import { mockResponseStore } from './mockData.js';
import { readResponseRows, ensureResponsesSheet } from './responses.js';
import { readBaseRows } from './baseSchedule.js';
import { addDaysYMD, nowStamp, todayYMD } from './time.js';

export function buildKey(date, guide, school, cls, start) {
  return [date.trim(), guide.trim(), school.trim(), cls.trim(), start.trim()].join('||');
}

/** All-or-nothing validation — same rules and Hebrew messages as the original. */
function validate(guide, date, items, isAdmin) {
  if (!guide) throw new Error('חסר שם מדריך');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('תאריך לא תקין');
  if (!items?.length) throw new Error('אין פעילויות לשמירה');
  // Date window (double enforcement — the UI disables outside dates too):
  // admin = unlimited back, guide = 30 days back, nobody in the future.
  const today = todayYMD();
  if (date > today) throw new Error('אסור לדווח על תאריכי עתיד');
  if (!isAdmin && date < addDaysYMD(today, -30)) throw new Error('ניתן לדווח עד 30 יום אחורה בלבד');

  items.forEach((it, i) => {
    const actual = it.actual || {};
    if (it.held !== 'כן' && it.held !== 'לא') throw new Error(`יש משבצות שלא מולאו (שורה ${i + 1})`);
    if (it.held === 'כן' && !String(it.topic || '').trim()) throw new Error(`חסר נושא פעילות בשורה ${i + 1}`);
    if (!String(actual.school || '').trim() || !String(actual.start || '').trim()) {
      throw new Error(`חסרים פרטי שיבוץ בשורה ${i + 1}`);
    }
    const sub = String(it.actualGuide || '').trim();
    if (!isAdmin && sub && sub !== guide) throw new Error('הגדרת מחליף מותרת במסך המנהל בלבד');
  });
}

function buildLookup(base) {
  const lookup = {};
  base.forEach((r) => {
    lookup[`${r.school}||${r.cls}`] = { symbol: r.symbol, contact: r.contact, students: r.students, special: r.special };
    if (!lookup[`${r.school}||`]) lookup[`${r.school}||`] = { symbol: r.symbol, contact: r.contact };
  });
  return lookup;
}

function typeOf(orig, actual) {
  if (!orig.school && !orig.start && !orig.cls) return 'לא מתוכנן';
  if (actual.school !== orig.school || actual.cls !== orig.cls || actual.start !== orig.start || actual.end !== orig.end) {
    return 'נערך ידנית';
  }
  return 'מתוכנן';
}

/** Which sheet row (if any) this item overwrites. */
function resolveTarget(item, guide, date, index, byRow) {
  const orig = item.orig || {};
  const hasOrig = Boolean(orig.school || orig.start || orig.cls);
  if (hasOrig) {
    return index[buildKey(date, guide, orig.school || '', orig.cls || '', orig.start || '')] || 0;
  }
  const rowNumber = Number(item.rowNumber) || 0;
  const existing = byRow.get(rowNumber);
  if (!existing || existing.guide !== guide || existing.date !== date) return 0;
  return rowNumber;
}

/** 20 values, columns A–T (see RESP_HEADERS). */
function buildRow({ id, stamp, date, guide, item, meta, isAdmin }) {
  const orig = item.orig || {};
  const actual = item.actual || {};
  return [
    id, stamp, date, guide, item.held, item.held === 'כן' ? item.topic : '', typeOf(orig, actual),
    orig.school || '', orig.cls || '', orig.start || '', orig.end || '',
    actual.school || '', actual.cls || '', actual.start || '', actual.end || '',
    meta.symbol || '', meta.contact || '', meta.students || '', meta.special || '',
    isAdmin ? String(item.actualGuide || '').trim() : '',
  ];
}

export async function saveReports(guide, date, items, isAdmin = false) {
  guide = (guide || '').trim();
  date = (date || '').trim().substring(0, 10);
  validate(guide, date, items, isAdmin);

  const lookup = buildLookup(await readBaseRows());
  const existing = await readResponseRows();
  const byRow = new Map(existing.map((r) => [r.rowNumber, r]));
  const index = {};
  existing.forEach((r) => {
    if (r.guide === guide && r.date === date && (r.orig.school || r.orig.start)) {
      index[buildKey(r.date, r.guide, r.orig.school, r.orig.cls, r.orig.start)] = r.rowNumber;
    }
  });

  const stamp = nowStamp();
  const client = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const respSheet = client ? await ensureResponsesSheet(client, spreadsheetId) : 'Responses';
  let updated = 0;
  let added = 0;

  for (const item of items) {
    const target = resolveTarget(item, guide, date, index, byRow);
    const id = (target && byRow.get(target)?.id) || crypto.randomUUID();
    const meta = lookup[`${item.actual?.school}||${item.actual?.cls}`] || lookup[`${item.actual?.school}||`] || {};
    const row = buildRow({ id, stamp, date, guide, item, meta, isAdmin });

    if (target) updated++;
    else added++;

    if (!client) {
      const next = { ...mockToRow(row), rowNumber: target || mockResponseStore.length + 2 };
      const idx = target ? mockResponseStore.findIndex((r) => r.rowNumber === target) : -1;
      if (idx === -1) mockResponseStore.push(next);
      else mockResponseStore[idx] = next;
      continue;
    }

    if (target) {
      await client.spreadsheets.values.update({
        spreadsheetId,
        range: `'${respSheet}'!A${target}:T${target}`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: [row] },
      });
    } else {
      await client.spreadsheets.values.append({
        spreadsheetId,
        range: `'${respSheet}'!A:T`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: [row] },
      });
    }
  }

  return { ok: true, saved: items.length, count: items.length, updated, added };
}

function mockToRow(row) {
  return {
    id: row[0], stamp: row[1], date: row[2], guide: row[3], held: row[4], topic: row[5], type: row[6],
    orig: { school: row[7], cls: row[8], start: row[9], end: row[10] },
    actual: { school: row[11], cls: row[12], start: row[13], end: row[14] },
    symbol: row[15], contact: row[16], students: row[17], special: row[18], actualGuide: row[19],
  };
}
