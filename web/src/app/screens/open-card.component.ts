import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import type { Activity, SlotFields } from '../../types';
import { overrideTouched } from '../../lib/activityUtils';
import { filterList } from '../../lib/filter';
import { DayStore } from '../core/day.store';
import { SessionStore } from '../core/session.store';

/** Fillable card: did it happen, the topic, and (optionally) the actual slot details. */
@Component({
  selector: 'app-open-card',
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
  ],
  template: `
    <p class="q">האם הפעילות התקיימה?</p>
    <div class="yn-row">
      @if (isYes()) {
        <button mat-flat-button class="yn-yes" (click)="held('כן')">✓ כן</button>
        <button mat-stroked-button (click)="held('לא')">✗ לא</button>
      } @else if (isNo()) {
        <button mat-stroked-button (click)="held('כן')">✓ כן</button>
        <button mat-flat-button class="yn-no" (click)="held('לא')">✗ לא</button>
      } @else {
        <button mat-stroked-button (click)="held('כן')">✓ כן</button>
        <button mat-stroked-button (click)="held('לא')">✗ לא</button>
      }
    </div>

    @if (isYes() && !day.globalTopic()) {
      <div class="field-gap">
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>נושא הפעילות *</mat-label>
          <input
            matInput
            #topicAutoTrigger="matAutocompleteTrigger"
            [matAutocomplete]="topicAuto"
            [ngModel]="act().report.topic"
            (ngModelChange)="day.setTopic(act().key, $event); topicQuery.set($event)"
            (focus)="topicAutoTrigger.openPanel()"
          />
          <mat-autocomplete #topicAuto="matAutocomplete" (optionSelected)="day.setTopic(act().key, $event.option.value)">
            @for (topic of topicOptions(); track topic) {
              <mat-option [value]="topic">{{ topic }}</mat-option>
            } @empty {
              <mat-option disabled>אין התאמה — אפשר להשאיר טקסט חופשי והוא יישמר כפי שהוקלד</mat-option>
            }
          </mat-autocomplete>
        </mat-form-field>
      </div>
    }
    @if (isYes() && day.globalTopic()) {
      <div class="hint" style="margin-top: 8px">נושא היום: {{ day.globalTopic() }}</div>
    }

    @if (session.isAdmin()) {
      <div class="field-gap">
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>
            {{ day.globalActualGuide()
              ? 'בוצע בפועל ע״י (מהיום: ' + day.globalActualGuide() + ')'
              : 'בוצע בפועל ע״י (ריק = ' + (act().owner || session.guide()) + ')' }}
          </mat-label>
          <input
            matInput
            #subAutoTrigger="matAutocompleteTrigger"
            [matAutocomplete]="subAuto"
            [ngModel]="act().report.actualGuide || day.globalActualGuide()"
            (ngModelChange)="day.setCardActualGuide(act().key, $event); subQuery.set($event)"
            (focus)="subAutoTrigger.openPanel()"
          />
          <mat-autocomplete #subAuto="matAutocomplete" (optionSelected)="day.setCardActualGuide(act().key, $event.option.value)">
            @for (name of subOptions(); track name) {
              <mat-option [value]="name">{{ name }}</mat-option>
            } @empty {
              <mat-option disabled>אין התאמה — אפשר להשאיר טקסט חופשי והוא יישמר כפי שהוקלד</mat-option>
            }
          </mat-autocomplete>
        </mat-form-field>
      </div>
    }

    @if (act().status === 'locked') {
      <div class="hint" style="margin-top: 4px">
        דיווח קיים — עריכה תדרוס את השורה המקורית בגיליון.
      </div>
    }

    @if (act().report.held !== 'לא') {
      <details class="override" [open]="act().isAdhoc || touched()">
        <summary>
          <mat-icon>expand_more</mat-icon>
          שינוי פרטי שיבוץ (מיקום ושעות)
        </summary>
        <div class="ov-grid">
          <mat-form-field appearance="outline">
            <mat-label>בית ספר</mat-label>
            <input
              matInput
              #schoolAutoTrigger="matAutocompleteTrigger"
              [matAutocomplete]="schoolAuto"
              [ngModel]="act().actual.school"
              (ngModelChange)="setActual('school', $event); schoolQuery.set($event)"
              (focus)="schoolAutoTrigger.openPanel()"
            />
            <mat-autocomplete #schoolAuto="matAutocomplete" (optionSelected)="setActual('school', $event.option.value)">
              @for (school of schoolOptions(); track school) {
                <mat-option [value]="school">{{ school }}</mat-option>
              } @empty {
                <mat-option disabled>אין התאמה — אפשר להשאיר טקסט חופשי והוא יישמר כפי שהוקלד</mat-option>
              }
            </mat-autocomplete>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>כיתה</mat-label>
            <input matInput [ngModel]="act().actual.cls" (ngModelChange)="setActual('cls', $event)" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>שעת התחלה</mat-label>
            <input matInput type="time" [ngModel]="act().actual.start" (ngModelChange)="setActual('start', $event)" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>שעת סיום</mat-label>
            <input matInput type="time" [ngModel]="act().actual.end" (ngModelChange)="setActual('end', $event)" />
          </mat-form-field>
        </div>
      </details>
    }

    @if (act().isAdhoc && !act().report.rowNumber) {
      <button mat-button color="warn" style="margin-top: 8px" (click)="day.removeAdhoc(act().key)">
        הסר פעילות זו
      </button>
    }
  `,
})
export class OpenCardComponent {
  readonly act = input.required<Activity>();

  readonly day = inject(DayStore);
  readonly session = inject(SessionStore);

  readonly topicQuery = signal('');
  readonly subQuery = signal('');
  readonly schoolQuery = signal('');
  readonly topicOptions = computed(() => filterList(this.day.cardTopics(), this.topicQuery()));
  readonly subOptions = computed(() => filterList(this.session.guides(), this.subQuery()));
  readonly schoolOptions = computed(() => filterList(this.session.schools(), this.schoolQuery()));

  readonly isYes = computed(() => this.act().report.held === 'כן');
  readonly isNo = computed(() => this.act().report.held === 'לא');
  readonly touched = computed(() => overrideTouched(this.act()));

  held(value: 'כן' | 'לא'): void {
    this.day.setHeld(this.act().key, value);
  }

  setActual(field: keyof SlotFields, value: string): void {
    this.day.setActualField(this.act().key, field, value);
  }
}
