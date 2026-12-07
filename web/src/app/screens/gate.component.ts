import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { SessionStore } from '../core/session.store';

/** Admin password gate — validated by the server (/api/gate). */
@Component({
  selector: 'app-gate',
  imports: [FormsModule, MatIconModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <div class="gate-overlay">
      <form class="gate-card" (submit)="$event.preventDefault(); submit()">
        <mat-icon class="gate-icon">lock</mat-icon>
        <h2>יומן פעילות מדריכים</h2>
        <p class="hint">הזינו סיסמה כדי להמשיך</p>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>סיסמה</mat-label>
          <input
            matInput
            type="password"
            autocomplete="current-password"
            [ngModel]="password()"
            (ngModelChange)="password.set($event); error.set('')"
            [ngModelOptions]="{ standalone: true }"
          />
        </mat-form-field>

        @if (error()) {
          <div class="gate-error">{{ error() }}</div>
        }
        <button mat-flat-button color="primary" type="submit" [disabled]="busy()">
          {{ busy() ? 'נכנס…' : 'כניסה' }}
        </button>
      </form>
    </div>
  `,
})
export class GateComponent {
  private readonly session = inject(SessionStore);

  readonly password = signal('');
  readonly error = signal('');
  readonly busy = signal(false);

  async submit(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.session.gateLogin(this.password().trim());
    } catch (err) {
      this.error.set((err as Error).message || 'סיסמה שגויה, נסו שוב');
      this.busy.set(false);
    }
  }
}
