import { Component, computed, input } from '@angular/core';
import type { Activity } from '../../types';
import { cardTitle, tagClass } from '../../lib/activityUtils';
import { LockedCardComponent } from './locked-card.component';
import { OpenCardComponent } from './open-card.component';

/** One activity card — locked (reported) or open (fillable). */
@Component({
  selector: 'app-activity-card',
  imports: [LockedCardComponent, OpenCardComponent],
  template: `
    <div class="card" [class.locked]="locked()">
      <div class="card-head">
        <div class="card-title">{{ title() }}</div>
        <span class="pill" [class]="'pill ' + pillClass()">{{ pill() }}</span>
      </div>
      @if (locked()) {
        <app-locked-card [act]="act()" />
      } @else {
        <app-open-card [act]="act()" />
      }
    </div>
  `,
})
export class ActivityCardComponent {
  readonly act = input.required<Activity>();

  readonly locked = computed(() => this.act().status === 'locked' && !this.act().unlocked);
  readonly pill = computed(() => {
    const act = this.act();
    if (act.status === 'locked') return act.tag;
    return act.isAdhoc ? 'לא מתוכננת' : 'מתוכננת';
  });
  readonly pillClass = computed(() => tagClass(this.pill()));
  readonly title = computed(() => cardTitle(this.act()));
}
