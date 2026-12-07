import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DayStore } from '../core/day.store';
import { SessionStore } from '../core/session.store';
import { ActivityCardComponent } from './activity-card.component';

/** Cards area: loading / no-guide / empty / error / card list + add-adhoc. */
@Component({
  selector: 'app-cards-list',
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, ActivityCardComponent],
  template: `
    @if (!session.guide() || !session.date()) {
      <div class="empty">
        <mat-icon>person_search</mat-icon>
        <p><b>יש לבחור מדריך</b></p>
        <p class="hint">בחרו מדריך ותאריך דיווח כדי להציג את הפעילויות.</p>
      </div>
    } @else if (day.status() === 'loading') {
      <div class="empty">
        <mat-spinner diameter="36" />
        <div>טוען נתונים…</div>
      </div>
    } @else {
      @if (day.activities().length === 0) {
        <div class="empty">
          <mat-icon>{{ day.status() === 'error' ? 'error' : 'event_busy' }}</mat-icon>
          <p>
            <b>
              {{ day.status() === 'error' ? 'שגיאה בטעינה: ' + day.error() : 'אין פעילויות מתוכננות ליום זה' }}
            </b>
          </p>
          <p class="hint">
            {{ day.status() === 'error' ? 'נסו לבחור שוב מדריך או תאריך אחר.' : 'ניתן להוסיף פעילות לא מתוכננת במידה והתקיימה פעילות.' }}
          </p>
        </div>
      } @else {
        @for (act of day.activities(); track act.key) {
          <app-activity-card [act]="act" />
        }
      }
      <button mat-stroked-button class="w-full" (click)="day.addAdhoc()">
        <mat-icon>add</mat-icon>
        הוסף פעילות לא מתוכננת
      </button>
    }
  `,
})
export class CardsListComponent {
  readonly session = inject(SessionStore);
  readonly day = inject(DayStore);
}
