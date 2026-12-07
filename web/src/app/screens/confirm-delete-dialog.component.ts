import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

/** Confirmation before deleting a report row (server re-checks ownership). */
@Component({
  selector: 'app-confirm-delete-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>למחוק את הדיווח?</h2>
    <mat-dialog-content>
      <div>האם למחוק את הדיווח של שורה {{ data.rowNumber }}?</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">ביטול</button>
      <button mat-button color="warn" [mat-dialog-close]="true">מחיקה</button>
    </mat-dialog-actions>
  `,
})
export class ConfirmDeleteDialogComponent {
  readonly data = inject<{ rowNumber: number }>(MAT_DIALOG_DATA);
}
