import { Injectable, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { SessionStore } from './session.store';
import { buildMonthSheet, downloadMonthlyXlsx } from '../../lib/api';
import { isFutureMonth } from '../../lib/dateUtils';
import { ReplaceSheetDialogComponent } from '../screens/replace-sheet-dialog.component';

/** Admin monthly export: build the spreadsheet tab (with overwrite confirm) or download XLSX. */
@Injectable({ providedIn: 'root' })
export class ExportStore {
  private readonly session = inject(SessionStore);
  private readonly dialog = inject(MatDialog);
  private readonly now = new Date();

  readonly years = [this.now.getFullYear(), this.now.getFullYear() - 1];
  /** Default: the previous month (as the original app did). */
  readonly month = signal(this.now.getMonth() === 0 ? 12 : this.now.getMonth());
  readonly year = signal(this.now.getMonth() === 0 ? this.now.getFullYear() - 1 : this.now.getFullYear());
  readonly message = signal('');
  readonly busy = signal(false);

  private allowed(): boolean {
    if (!isFutureMonth(this.month(), this.year())) return true;
    this.session.toast('לא ניתן לייצא חודש עתידי');
    return false;
  }

  async build(): Promise<void> {
    if (!this.allowed()) return;
    this.busy.set(true);
    try {
      let res = await buildMonthSheet(this.month(), this.year(), false);
      if (res.exists) {
        if (!(await this.askReplace(res.tabName))) return;
        res = await buildMonthSheet(this.month(), this.year(), true);
        this.reportTo(`הגליון "${res.tabName}" הוחלף`, res.rows, 'הגליון הוחלף');
        return;
      }
      this.reportTo(`נבנה הגליון "${res.tabName}"`, res.rows, 'הגליון נבנה');
    } catch (err) {
      this.session.toast(`שגיאה בבניית הגליון: ${(err as Error).message}`);
    } finally {
      this.busy.set(false);
    }
  }

  async download(): Promise<void> {
    if (!this.allowed()) return;
    this.busy.set(true);
    this.message.set('מייצר קובץ XLSX להורדה…');
    try {
      await downloadMonthlyXlsx(this.month(), this.year());
      this.message.set('הקובץ הורד בהצלחה!');
      this.session.toast('הקובץ הורד בהצלחה');
    } catch (err) {
      this.message.set('');
      this.session.toast(`שגיאה: ${(err as Error).message}`);
    } finally {
      this.busy.set(false);
    }
  }

  private reportTo(what: string, rows = 0, toastText: string): void {
    this.message.set(`${what} — ${rows} שורות.`);
    this.session.toast(`${toastText} (${rows} שורות)`);
  }

  private askReplace(tabName: string): Promise<boolean> {
    const ref = this.dialog.open(ReplaceSheetDialogComponent, { data: { tabName }, width: '420px', maxWidth: '95vw' });
    return new Promise((resolve) => {
      ref.afterClosed().subscribe((value) => resolve(Boolean(value)));
    });
  }
}
