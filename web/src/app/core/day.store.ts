import { Injectable, computed, inject, signal } from '@angular/core';
import type { Activity, SlotFields } from '../../types';
import { deleteReportApi, fetchDayActivities, saveReportsApi } from '../../lib/api';
import { clearDraft, loadDraft, saveDraft } from '../../lib/draftStorage';
import { buildSaveItems, progressOf } from '../../lib/activityUtils';
import { applyDraft, mergeUnique } from './draft-restore';
import { SessionStore } from './session.store';

export type DayStatus = 'idle' | 'loading' | 'ready' | 'error';

/** The working day: cards, day-level defaults, drafts, save and delete. */
@Injectable({ providedIn: 'root' })
export class DayStore {
  private session = inject(SessionStore);

  readonly status = signal<DayStatus>('idle');
  readonly error = signal('');
  readonly activities = signal<Activity[]>([]);
  readonly globalTopic = signal('');
  readonly globalActualGuide = signal('');
  readonly recentTopics = signal<string[]>([]);
  readonly draftRestored = signal(false);
  readonly saving = signal(false);

  readonly progress = computed(() => progressOf(this.activities(), this.globalTopic()));
  readonly canSave = computed(() => {
    const acts = this.activities();
    const editable = acts.some((a) => !a.isCover && (a.status === 'open' || a.unlocked));
    const p = this.progress();
    return editable && p.total > 0 && p.done === p.total && !this.saving();
  });
  readonly dayTopics = computed(() =>
    mergeUnique(this.session.topics().map((t) => t.name), this.recentTopics()),
  );
  readonly cardTopics = computed(() =>
    mergeUnique(this.recentTopics(), this.session.topics().map((t) => t.name)),
  );

  async load(): Promise<void> {
    const guide = this.session.guide();
    const date = this.session.date();
    if (!guide || !date) {
      this.status.set('idle');
      this.activities.set([]);
      return;
    }
    this.status.set('loading');
    this.error.set('');
    this.draftRestored.set(false);
    try {
      const day = await fetchDayActivities(guide, date);
      const draft = applyDraft(day.activities ?? [], loadDraft(guide, date));
      this.activities.set(draft.activities);
      this.globalTopic.set(draft.dayTopic);
      this.globalActualGuide.set('');
      this.draftRestored.set(draft.restored);
      this.status.set('ready');
    } catch (err) {
      this.error.set((err as Error).message);
      this.activities.set([]);
      this.status.set('error');
    }
  }

  private patch(key: string, fn: (act: Activity) => Activity): void {
    this.activities.update((list) => list.map((a) => (a.key === key ? fn(a) : a)));
    this.persist();
  }

  private persist(): void {
    saveDraft(this.session.guide(), this.session.date(), this.activities(), this.globalTopic());
  }

  setHeld(key: string, held: 'כן' | 'לא'): void {
    this.patch(key, (a) => ({
      ...a,
      report: {
        ...a.report,
        held,
        topic: held === 'כן' && !a.report.topic ? this.globalTopic() : a.report.topic,
      },
    }));
  }

  setTopic(key: string, topic: string): void {
    const value = topic.trim();
    if (value) this.learnTopic(value);
    this.patch(key, (a) => ({ ...a, report: { ...a.report, topic: value } }));
  }

  setActualField(key: string, field: keyof SlotFields, value: string): void {
    this.patch(key, (a) => ({ ...a, actual: { ...a.actual, [field]: value } }));
  }

  setCardActualGuide(key: string, value: string): void {
    this.patch(key, (a) => ({ ...a, report: { ...a.report, actualGuide: value.trim() } }));
  }

  setGlobalTopic(value: string): void {
    this.globalTopic.set(value.trim());
    this.persist();
  }

  setGlobalActualGuide(value: string): void {
    this.globalActualGuide.set(value.trim());
  }

  markAllHeld(): void {
    const open = this.activities().filter((a) => a.status === 'open' && !a.isCover);
    if (!open.length) {
      this.session.toast('אין פעילויות פתוחות לסמן');
      return;
    }
    const topic = this.globalTopic();
    this.activities.update((list) =>
      list.map((a) =>
        a.status === 'open' && !a.isCover
          ? { ...a, report: { ...a.report, held: 'כן' as const, topic: a.report.topic || topic } }
          : a,
      ),
    );
    this.persist();
    this.session.toast('כל הפעילויות סומנו כהתקיימו ✓');
  }

  addAdhoc(): void {
    const card: Activity = {
      key: `adhoc-new-${Date.now()}`,
      status: 'open',
      tag: 'לא מתוכננת',
      isAdhoc: true,
      owner: this.session.guide(),
      base: { school: '', cls: '', start: '', end: '', students: '', special: '', symbol: '', contact: '' },
      actual: { school: '', cls: '', start: '', end: '' },
      report: { held: 'כן', topic: '', type: 'לא מתוכנן', rowNumber: 0, actualGuide: '' },
    };
    this.activities.update((list) => [...list, card]);
    this.persist();
  }

  removeAdhoc(key: string): void {
    this.activities.update((list) => list.filter((a) => !(a.key === key && a.isAdhoc && !a.report.rowNumber)));
    this.persist();
  }

  unlockCard(key: string): void {
    this.activities.update((list) => list.map((a) => (a.key === key ? { ...a, unlocked: true } : a)));
  }

  learnTopic(value: string): void {
    if (!value || this.recentTopics().includes(value)) return;
    this.recentTopics.update((list) => [...list, value]);
  }

  async save(): Promise<void> {
    if (!this.canSave()) return;
    const guide = this.session.guide();
    const date = this.session.date();
    const items = buildSaveItems(
      this.activities().filter((a) => a.status === 'open' || a.unlocked),
      this.globalTopic(),
      this.session.isAdmin() ? this.globalActualGuide() : '',
    );
    if (!items.length) return;
    this.saving.set(true);
    try {
      const res = await saveReportsApi({ guide, date, items, admin: this.session.isAdmin() });
      clearDraft(guide, date);
      this.session.toast(`הדיווח נשמר בהצלחה (${res.saved ?? res.count ?? items.length} פעילויות)`);
      await this.load();
    } catch (err) {
      this.session.toast(`שגיאה בשמירה: ${(err as Error).message} — הנתונים נשמרו בטופס`);
    } finally {
      this.saving.set(false);
    }
  }

  async deleteRow(rowNumber: number): Promise<void> {
    const guide = this.session.guide();
    const date = this.session.date();
    try {
      await deleteReportApi({ rowNumber, guide, date, admin: this.session.isAdmin() });
      this.session.toast('הדיווח נמחק');
      await this.load();
    } catch (err) {
      this.session.toast((err as Error).message);
    }
  }
}
