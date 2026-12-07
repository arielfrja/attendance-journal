import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import type { Activity } from '../../types';
import { canEditCard } from '../../lib/activityUtils';
import { DayStore } from '../core/day.store';
import { SessionStore } from '../core/session.store';
import { ConfirmDeleteDialogComponent } from './confirm-delete-dialog.component';

/** A reported card: read-only summary plus edit/delete for the owner or an admin. */
@Component({
  selector: 'app-locked-card',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="locked-summary">{{ statusText() }}</div>
    <div class="locked-summary hint">
      {{ act().actual.school }} • כיתה {{ act().actual.cls }} • {{ act().actual.start }}-{{ act().actual.end }}
    </div>
    @if (editable()) {
      <div class="locked-actions">
        <button mat-button (click)="day.unlockCard(act().key)">
          <mat-icon>edit</mat-icon>
          ערוך דיווח
        </button>
        <button mat-button color="warn" (click)="remove()">
          <mat-icon>delete</mat-icon>
          מחק דיווח
        </button>
      </div>
    }
  `,
})
export class LockedCardComponent {
  readonly act = input.required<Activity>();

  readonly day = inject(DayStore);
  private readonly session = inject(SessionStore);
  private readonly dialog = inject(MatDialog);

  readonly editable = computed(() =>
    canEditCard(this.act(), this.session.isAdmin(), this.session.guide()),
  );

  readonly statusText = computed(() => {
    const act = this.act();
    const base = 'סטטוס: ' + (act.report.held === 'כן' ? 'התקיימה' : 'לא התקיימה');
    const topic = act.report.held === 'כן' && act.report.topic ? ` | נושא: ${act.report.topic}` : '';
    const sub =
      this.session.isAdmin() && act.report.actualGuide && act.report.actualGuide !== act.owner
        ? ` | בוצע ע״י: ${act.report.actualGuide}`
        : '';
    return base + topic + sub;
  });

  remove(): void {
    const ref = this.dialog.open(ConfirmDeleteDialogComponent, {
      data: { rowNumber: this.act().report.rowNumber },
      width: '360px',
      maxWidth: '95vw',
    });
    ref.afterClosed().subscribe((confirmed: boolean) => {
      if (confirmed) void this.day.deleteRow(this.act().report.rowNumber);
    });
  }
}
