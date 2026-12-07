import type { Activity, Draft } from '../../types';

/** Replay a saved localStorage draft onto freshly loaded open cards. */
export function applyDraft(
  activities: Activity[],
  draft: Draft | null,
): { activities: Activity[]; dayTopic: string; restored: boolean } {
  if (!draft?.items?.length) return { activities, dayTopic: '', restored: false };

  const byKey = new Map(draft.items.map((item) => [item.key, item]));
  let restored = false;

  const patched = activities.map((act) => {
    if (act.status !== 'open') return act;
    const saved = byKey.get(act.key);
    if (!saved) return act;

    const report = { ...act.report };
    if (saved.held) {
      report.held = saved.held;
      restored = true;
    }
    if (saved.topic) {
      report.topic = saved.topic;
      restored = true;
    }
    const actual = { ...act.actual, ...(saved.actual ?? {}) };
    return { ...act, report, actual };
  });

  return { activities: patched, dayTopic: draft.dayTopic || '', restored };
}

/** Concatenate lists preserving order and dropping duplicates. */
export function mergeUnique(first: string[], second: string[]): string[] {
  const out = [...first];
  for (const value of second) if (value && !out.includes(value)) out.push(value);
  return out;
}
