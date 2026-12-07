import type { Activity, Draft } from '../types';

export function getDraftKey(guide: string, date: string): string | null {
  if (!guide || !date) return null;
  return `zehut_draft_${guide.trim()}_${date.trim()}`;
}

export function saveDraft(guide: string, date: string, activities: Activity[], dayTopic: string): void {
  const key = getDraftKey(guide, date);
  if (!key) return;
  const payload: Draft = {
    updatedAt: Date.now(),
    dayTopic: dayTopic || '',
    items: activities.map((a) => ({
      key: a.key,
      held: a.report.held,
      topic: a.report.topic,
      actual: a.actual,
    })),
  };
  try {
    localStorage.setItem(key, JSON.stringify(payload));
  } catch (err) {
    console.warn('Failed to save draft to localStorage', err);
  }
}

export function loadDraft(guide: string, date: string): Draft | null {
  const key = getDraftKey(guide, date);
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function clearDraft(guide: string, date: string): void {
  const key = getDraftKey(guide, date);
  if (key) localStorage.removeItem(key);
}
