import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { DayStore } from '../core/day.store';

/** Fixed bottom bar: day progress + all-or-nothing save. */
@Component({
  selector: 'app-bottom-bar',
  imports: [MatButtonModule, MatProgressBarModule],
  template: `
    <div class="bottombar">
      <div class="grow">
        <div id="progress">הושלמו {{ day.progress().done }} מתוך {{ day.progress().total }}</div>
        <mat-progress-bar
          mode="determinate"
          [value]="day.progress().total ? (day.progress().done / day.progress().total) * 100 : 0"
        />
      </div>
      <button mat-flat-button color="primary" [disabled]="!day.canSave()" (click)="day.save()">
        שמור את כל הדיווח
      </button>
    </div>
  `,
})
export class BottomBarComponent {
  readonly day = inject(DayStore);
}
