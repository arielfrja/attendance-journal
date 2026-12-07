import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { DayStore } from '../core/day.store';
import { SessionStore } from '../core/session.store';
import { filterList } from '../../lib/filter';

/** Day-level settings: bulk mark, unified day topic, day substitute (admin only). */
@Component({
  selector: 'app-day-toolbar',
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
  ],
  template: `
    @if (session.guide() && session.date()) {
      <div class="card">
        <div class="day-toolbar-head">
          <div class="card-title">פעולות יום מרוכזות</div>
          @if (day.draftRestored()) {
            <span class="draft-badge">שוחזרה טיוטה מקומית ✓</span>
          }
        </div>
        <div class="day-toolbar-actions">
          <button mat-flat-button color="primary" (click)="day.markAllHeld()">
            <mat-icon>done_all</mat-icon>
            סמן הכל כהתקיים
          </button>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>נושא יומי אחיד (אופציונלי)</mat-label>
            <input
              matInput
              #topicAutoTrigger="matAutocompleteTrigger"
              [matAutocomplete]="topicAuto"
              [ngModel]="day.globalTopic()"
              (ngModelChange)="day.setGlobalTopic($event); topicQuery.set($event)"
              (focus)="topicAutoTrigger.openPanel()"
            />
            <mat-hint>יוחל על כל הפעילויות הפתוחות</mat-hint>
            <mat-autocomplete #topicAuto="matAutocomplete" (optionSelected)="day.setGlobalTopic($event.option.value)">
              @for (topic of topicOptions(); track topic) {
                <mat-option [value]="topic">{{ topic }}</mat-option>
              } @empty {
                <mat-option disabled>אין התאמה — אפשר להשאיר טקסט חופשי והוא יישמר כפי שהוקלד</mat-option>
              }
            </mat-autocomplete>
          </mat-form-field>

          @if (session.isAdmin()) {
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>מחליף לכל היום (מנהל)</mat-label>
              <input
                matInput
                #subAutoTrigger="matAutocompleteTrigger"
                [matAutocomplete]="subAuto"
                [ngModel]="day.globalActualGuide()"
                (ngModelChange)="day.setGlobalActualGuide($event); subQuery.set($event)"
                (focus)="subAutoTrigger.openPanel()"
              />
              <mat-hint>מחליף לכל המשבצות</mat-hint>
              <mat-autocomplete #subAuto="matAutocomplete" (optionSelected)="day.setGlobalActualGuide($event.option.value)">
                @for (name of subOptions(); track name) {
                  <mat-option [value]="name">{{ name }}</mat-option>
                } @empty {
                  <mat-option disabled>אין התאמה — אפשר להשאיר טקסט חופשי והוא יישמר כפי שהוקלד</mat-option>
                }
              </mat-autocomplete>
            </mat-form-field>
          }
        </div>
      </div>
    }
  `,
})
export class DayToolbarComponent {
  readonly session = inject(SessionStore);
  readonly day = inject(DayStore);

  readonly topicQuery = signal('');
  readonly subQuery = signal('');
  readonly topicOptions = computed(() => filterList(this.day.dayTopics(), this.topicQuery()));
  readonly subOptions = computed(() => filterList(this.session.guides(), this.subQuery()));
}
