import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

/** "הגליון קיים" — ask before overwriting an existing month tab (GAS parity). */
@Component({
  selector: 'app-replace-sheet-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>הגליון קיים</h2>
    <mat-dialog-content>
      <div>הגליון "{{ data.tabName }}" כבר קיים. להחליף את תוכנו?</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">ביטול</button>
      <button mat-button color="warn" [mat-dialog-close]="true">החלף תוכן</button>
    </mat-dialog-actions>
  `,
})
export class ReplaceSheetDialogComponent {
  readonly data = inject<{ tabName: string }>(MAT_DIALOG_DATA);
}
