import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { SessionStore } from '../core/session.store';
import { encodeGuideToken } from '../../lib/authUtils';
import { fmtDateHebrew, parseYMD, toYMD } from '../../lib/dateUtils';
import { filterList } from '../../lib/filter';
import { ComplianceDialogComponent } from './compliance-dialog.component';

/** Top bar: identity (guide picker or greeting), reporting date, admin tools. */
@Component({
  selector: 'app-bar',
  imports: [
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatDatepickerModule,
  ],
  template: `
    <header class="appbar">
      <div class="appbar-top">
        <h1>יומן פעילות מדריכים</h1>
        @if (session.isAdmin()) {
          <button mat-stroked-button (click)="openCompliance()">
            <mat-icon>checklist</mat-icon>
            מי עוד לא דיווח
          </button>
        }
      </div>

      <div class="identity-row">
        @if (session.isLockedGuide()) {
          <div class="greet">שלום {{ session.guide() }}</div>
        } @else {
          <mat-form-field appearance="outline" class="w-full">
            <mat-label>מדריך/ה</mat-label>
            <input
              matInput
              #guideAutoTrigger="matAutocompleteTrigger"
              [matAutocomplete]="guideAuto"
              [ngModel]="session.guide()"
              (ngModelChange)="typed.set($event); query.set($event)"
              (focus)="guideAutoTrigger.openPanel()"
              (blur)="commitGuide()"
            />
            <mat-autocomplete #guideAuto="matAutocomplete" (optionSelected)="commitGuide($event.option.value)">
              @for (name of options(); track name) {
                <mat-option [value]="name">{{ name }}</mat-option>
              } @empty {
                <mat-option disabled>אין התאמה — אפשר להשאיר טקסט חופשי והוא יישמר כפי שהוקלד</mat-option>
              }
            </mat-autocomplete>
          </mat-form-field>
        }

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>תאריך דיווח</mat-label>
          <input
            matInput
            [matDatepicker]="datePicker"
            [ngModel]="dateValue()"
            [min]="minDate()"
            [max]="maxDate()"
            (ngModelChange)="onDate($event)"
          />
          <mat-hint>{{ dateHint() }}</mat-hint>
          <mat-datepicker-toggle matIconSuffix [for]="datePicker" />
          <mat-datepicker #datePicker />
        </mat-form-field>
      </div>

      @if (session.guide()) {
        <div class="guide-link">
          <mat-icon>link</mat-icon>
          <span class="link-text">{{ guideLink() }}</span>
          <button mat-icon-button aria-label="העתקת הקישור" (click)="copyLink()">
            <mat-icon>content_copy</mat-icon>
          </button>
        </div>
      }
    </header>
  `,
})
export class AppBarComponent {
  readonly session = inject(SessionStore);
  private readonly dialog = inject(MatDialog);

  readonly typed = signal('');
  readonly query = signal('');
  readonly options = computed(() => filterList(this.session.guides(), this.query()));
  readonly dateValue = computed(() => (this.session.date() ? parseYMD(this.session.date()) : null));
  readonly minDate = computed(() => (this.session.limits().min ? parseYMD(this.session.limits().min) : null));
  readonly maxDate = computed(() => (this.session.limits().max ? parseYMD(this.session.limits().max) : null));
  readonly dateHint = computed(() => (this.session.date() ? fmtDateHebrew(this.session.date()) : ''));

  commitGuide(name?: string): void {
    this.session.switchGuide(name ?? this.typed());
    this.query.set(this.session.guide());
  }

  onDate(date: Date | string | null): void {
    if (date instanceof Date && !Number.isNaN(date.getTime())) this.session.setDate(toYMD(date));
  }

  guideLink(): string {
    return `${window.location.origin}/?g=${encodeURIComponent(encodeGuideToken(this.session.guide()))}`;
  }

  async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.guideLink());
      this.session.toast('הקישור הועתק');
    } catch {
      this.session.toast('העתקה נכשלה');
    }
  }

  openCompliance(): void {
    if (!this.session.date()) {
      this.session.toast('יש לבחור תאריך תחילה');
      return;
    }
    this.dialog.open(ComplianceDialogComponent, {
      data: { date: this.session.date() },
      width: '420px',
      maxWidth: '95vw',
    });
  }
}
