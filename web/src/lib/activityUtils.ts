import type { Activity, SaveItem } from '../types';

/** Pill color class for a card tag (ported from the original app). */
export function tagClass(tag: string): string {
  if (!tag) return 'plan';
  if (tag.includes('לא מתוכן') || tag.includes('לא מתוכנן')) return 'adhoc';
  if (tag.includes('מילוי מקום') || tag.includes('מחליף')) return 'cover';
  if (tag.includes('נערך')) return 'edited';
  if (tag.includes('דווח')) return 'done';
  return 'plan';
}

export function cardTitle(act: Activity): string {
  if (act.isAdhoc && act.actual.school) {
    return `${act.actual.start} - ${act.actual.end} • ${act.actual.school} • כיתה ${act.actual.cls}`;
  }
  if (act.isAdhoc) return 'פעילות לא מתוכננת';
  return `${act.base.start} - ${act.base.end} • ${act.base.school} • כיתה ${act.base.cls}`;
}

/** Card topic wins; otherwise the day topic (only for held כן). */
export function effectiveTopic(act: Activity, globalTopic: string): string {
  const t = (act.report.topic || '').trim();
  if (t) return act.report.topic;
  return act.report.held === 'כן' ? globalTopic : '';
}

export function overrideTouched(act: Activity): boolean {
  return act.actual.school !== act.base.school || act.actual.cls !== act.base.cls ||
    act.actual.start !== act.base.start || act.actual.end !== act.base.end;
}

/** Edit/delete allowed for: admin, own row without a substitute, or my own coverage. */
export function canEditCard(act: Activity, isAdmin: boolean, guide: string): boolean {
  if (isAdmin) return true;
  if (act.isCover) return false;
  if (act.report.actualGuide && act.report.actualGuide !== act.owner) return false;
  return act.owner === guide;
}

export function isComplete(act: Activity, globalTopic: string): boolean {
  if (!act.actual.school || !act.actual.start) return false;
  if (act.report.held === 'לא') return true;
  if (act.report.held === 'כן') return Boolean(effectiveTopic(act, globalTopic).trim());
  return false;
}

/** Cover cards are read-only informational — excluded from progress & save. */
export function progressOf(activities: Activity[], globalTopic: string): { total: number; done: number } {
  const countable = activities.filter((a) => !a.isCover);
  return { total: countable.length, done: countable.filter((a) => isComplete(a, globalTopic)).length };
}

/** Save payload: every non-cover card; per-card substitute wins over the day-level one. */
export function buildSaveItems(
  activities: Activity[],
  globalTopic: string,
  dayActualGuide: string,
): SaveItem[] {
  return activities.filter((a) => !a.isCover).map((a) => ({
    orig: a.isAdhoc
      ? { school: '', cls: '', start: '', end: '' }
      : { school: a.base.school, cls: a.base.cls, start: a.base.start, end: a.base.end },
    actual: { ...a.actual },
    held: (a.report.held === 'לא' ? 'לא' : 'כן') as 'כן' | 'לא',
    topic: effectiveTopic(a, globalTopic),
    rowNumber: a.report.rowNumber,
    actualGuide: (a.report.actualGuide || '').trim() || dayActualGuide,
  }));
}
