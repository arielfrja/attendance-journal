import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import type { ComplianceRow, ComplianceStatus } from '../../types';
import { fetchCompliance } from '../../lib/api';
import { SessionStore } from '../core/session.store';

const STATUS_LABEL: Record<ComplianceStatus, string> = {
  complete: 'הושלם ✓',
  partial: 'חלקי',
  missing: 'טרם דיווח',
};
const STATUS_CLASS: Record<ComplianceStatus, string> = {
  complete: 'done',
  partial: 'edited',
  missing: 'no',
};

/** Admin compliance roster for the selected date; a row switches to that guide. */
@Component({
  selector: 'app-compliance-dialog',
  imports: [MatDialogModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <h2 mat-dialog-title>מעקב דיווחים יומי</h2>
    <mat-dialog-content>
      @if (error()) {
        <div class="compliance-summary">{{ error() }}</div>
      } @else {
        <div class="compliance-summary">
          {{ total() ? 'דיווחו ' + completed() + ' מתוך ' + total() + ' מדריכים מתוכננים' : 'טוען נתוני מעקב…' }}
        </div>
        <div class="compliance-list">
          @for (row of rows(); track row.guide) {
            <div class="compliance-row" (click)="pick(row.guide)">
              <div><b>{{ row.guide }}</b> ({{ row.reported }}/{{ row.planned }})</div>
              <span class="pill" [class]="'pill ' + statusClass(row.status)">{{ statusLabel(row.status) }}</span>
            </div>
          }
        </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>סגור</button>
    </mat-dialog-actions>
  `,
})
export class ComplianceDialogComponent {
  private readonly session = inject(SessionStore);
  private readonly ref = inject(MatDialogRef<ComplianceDialogComponent>);
  private readonly data = inject<{ date: string }>(MAT_DIALOG_DATA);

  readonly rows = signal<ComplianceRow[]>([]);
  readonly total = signal(0);
  readonly completed = signal(0);
  readonly error = signal('');

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const data = await fetchCompliance(this.data.date);
      this.rows.set(data.roster);
      this.total.set(data.total);
      this.completed.set(data.completed);
    } catch (err) {
      this.error.set((err as Error).message);
    }
  }

  statusLabel(status: ComplianceStatus): string {
    return STATUS_LABEL[status];
  }

  statusClass(status: ComplianceStatus): string {
    return STATUS_CLASS[status];
  }

  pick(guide: string): void {
    this.ref.close();
    this.session.switchGuide(guide);
  }
}
