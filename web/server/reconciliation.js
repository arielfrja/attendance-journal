import { readBaseRows } from './baseSchedule.js';

import { readResponseRows } from './responses.js';
import { buildKey } from './saveResponses.js';

const HEB_DAY_CHARS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
const HEB_DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

export async function getDayActivities(guideName, dateStr) {
  guideName = (guideName || '').trim();
  dateStr = (dateStr || '').trim().substring(0, 10);
  if (!guideName) throw new Error('חסר שם מדריך');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) throw new Error('תאריך לא תקין');

  const [y, m, d] = dateStr.split('-').map(Number);
  const dayIdx = new Date(y, m - 1, d).getDay();
  const dayChar = HEB_DAY_CHARS[dayIdx];
  const dayName = HEB_DAY_NAMES[dayIdx];

  const base = await readBaseRows();
  const resp = await readResponseRows();

  const byKey = {};
  const adhoc = [];
  const covers = [];

  resp.forEach(r => {
    if (r.date !== dateStr) return;
    if (r.guide === guideName) {
      if (!r.orig.school && !r.orig.start) adhoc.push(r);
      else byKey[buildKey(r.date, r.guide, r.orig.school, r.orig.cls, r.orig.start)] = r;
    } else if (r.actualGuide === guideName) {
      covers.push(r);
    }
  });

  const baseSlots = base
    .filter(r => r.guide === guideName && r.day === dayChar)
    .sort((a, b) => a.start.localeCompare(b.start));

  const activities = [];

  baseSlots.forEach(s => {
    const key = buildKey(dateStr, guideName, s.school, s.cls, s.start);
    const m = byKey[key];
    if (m) {
      const isSub = Boolean(m.actualGuide && m.actualGuide !== guideName);
      activities.push({
        key, status: 'locked',
        tag: isSub ? 'דווח ע״י מחליף' : (m.type === 'נערך ידנית' ? 'נערך ידנית' : 'דווח ✓'),
        owner: guideName,
        base: { school: s.school, cls: s.cls, start: s.start, end: s.end, students: s.students, special: s.special, symbol: s.symbol, contact: s.contact },
        actual: { school: m.actual.school || m.orig.school, cls: m.actual.cls || m.orig.cls, start: m.actual.start || m.orig.start, end: m.actual.end || m.orig.end },
        report: { held: m.held, topic: m.topic, type: m.type, rowNumber: m.rowNumber, actualGuide: m.actualGuide },
      });
      delete byKey[key];
    } else {
      activities.push({
        key, status: 'open', tag: 'מתוכננת', owner: guideName,
        base: { school: s.school, cls: s.cls, start: s.start, end: s.end, students: s.students, special: s.special, symbol: s.symbol, contact: s.contact },
        actual: { school: s.school, cls: s.cls, start: s.start, end: s.end },
        report: { held: '', topic: '', type: 'מתוכננת', rowNumber: 0, actualGuide: '' },
      });
    }
  });

  Object.keys(byKey).forEach(k => {
    const m = byKey[k];
    activities.push({
      key: k, status: 'locked', tag: m.type || 'דווח ✓', owner: guideName,
      base: { school: m.orig.school, cls: m.orig.cls, start: m.orig.start, end: m.orig.end, students: m.students, special: m.special, symbol: m.symbol, contact: m.contact },
      actual: { school: m.actual.school || m.orig.school, cls: m.actual.cls || m.orig.cls, start: m.actual.start || m.orig.start, end: m.actual.end || m.orig.end },
      report: { held: m.held, topic: m.topic, type: m.type, rowNumber: m.rowNumber, actualGuide: m.actualGuide },
    });
  });

  adhoc.forEach(m => {
    activities.push({
      key: `adhoc-${m.rowNumber}`, status: 'locked', tag: 'לא מתוכנן', isAdhoc: true, owner: guideName,
      base: { school: '', cls: '', start: '', end: '', students: m.students, special: m.special, symbol: m.symbol, contact: m.contact },
      actual: { school: m.actual.school, cls: m.actual.cls, start: m.actual.start, end: m.actual.end },
      report: { held: m.held, topic: m.topic, type: 'לא מתוכנן', rowNumber: m.rowNumber, actualGuide: m.actualGuide },
    });
  });

  covers.forEach(m => {
    activities.push({
      key: `cover-${m.rowNumber}`, status: 'locked', tag: 'מילוי מקום', isCover: true, owner: m.guide,
      base: { school: m.orig.school, cls: m.orig.cls, start: m.orig.start, end: m.orig.end, students: m.students, special: m.special, symbol: m.symbol, contact: m.contact },
      actual: { school: m.actual.school || m.orig.school, cls: m.actual.cls || m.orig.cls, start: m.actual.start || m.orig.start, end: m.actual.end || m.orig.end },
      report: { held: m.held, topic: m.topic, type: 'מילוי מקום', rowNumber: m.rowNumber, actualGuide: m.actualGuide },
    });
  });

  return { date: dateStr, dayChar, dayName, guide: guideName, activities };
}
