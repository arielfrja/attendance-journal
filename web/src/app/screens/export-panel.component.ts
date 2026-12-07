import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { ExportStore } from '../core/export.store';
import { HEB_MONTHS } from '../../lib/dateUtils';

/** Admin monthly export panel: build the month tab in the sheet, or download XLSX. */
@Component({
  selector: 'app-export-panel',
  imports: [MatButtonModule, MatFormFieldModule, MatSelectModule, MatIconModule],
  template: `
    <div class="card">
      <div class="card-title">ייצוא חודשי למערכת</div>
      <div class="identity-row">
        <mat-form-field appearance="outline">
          <mat-label>חודש</mat-label>
          <mat-select [value]="exp.month()" (selectionChange)="exp.month.set($event.value)">
            @for (name of months; track name; let i = $index) {
              <mat-option [value]="i + 1">{{ name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>שנה</mat-label>
          <mat-select [value]="exp.year()" (selectionChange)="exp.year.set($event.value)">
            @for (y of exp.years; track y) {
              <mat-option [value]="y">{{ y }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>
      <div class="yn-row">
        <button mat-flat-button color="primary" [disabled]="exp.busy()" (click)="exp.build()">
          <mat-icon>table_view</mat-icon>
          בנה גליון לחודש
        </button>
        <button mat-stroked-button [disabled]="exp.busy()" (click)="exp.download()">
          <mat-icon>download</mat-icon>
          הורד XLSX
        </button>
      </div>
      @if (exp.message()) {
        <div class="hint" style="margin-top: 8px">{{ exp.message() }}</div>
      }
    </div>
  `,
})
export class ExportPanelComponent {
  readonly exp = inject(ExportStore);
  readonly months = HEB_MONTHS;
}
