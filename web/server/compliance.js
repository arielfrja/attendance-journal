import { readBaseRows } from './baseSchedule.js';
import { readResponseRows } from './responses.js';

const HEB_DAY_CHARS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

export async function getComplianceRoster(dateStr) {
  dateStr = (dateStr || '').trim().substring(0, 10);
  if (!dateStr) throw new Error('חסר תאריך');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) throw new Error('תאריך לא תקין');

  const [y, m, d] = dateStr.split('-').map(Number);
  const dayChar = HEB_DAY_CHARS[new Date(y, m - 1, d).getDay()];

  const base = await readBaseRows();
  const resp = await readResponseRows();

  const scheduledGuides = {};
  base.filter(r => r.day === dayChar && r.guide).forEach(r => {
    scheduledGuides[r.guide] = (scheduledGuides[r.guide] || 0) + 1;
  });

  const responsesForDate = resp.filter(r => r.date === dateStr);
  const reportsByGuide = {};
  responsesForDate.forEach(r => {
    if (r.guide) {
      reportsByGuide[r.guide] = (reportsByGuide[r.guide] || 0) + 1;
    }
  });

  const roster = Object.keys(scheduledGuides).map(guide => {
    const planned = scheduledGuides[guide];
    const reported = reportsByGuide[guide] || 0;
    let status = 'missing';
    if (reported >= planned) status = 'complete';
    else if (reported > 0) status = 'partial';
    return { guide, planned, reported, status };
  });

  roster.sort((a, b) => {
    const order = { missing: 0, partial: 1, complete: 2 };
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
    return a.guide.localeCompare(b.guide);
  });

  const total = roster.length;
  const completed = roster.filter(r => r.status === 'complete').length;

  return { date: dateStr, total, completed, roster };
}
