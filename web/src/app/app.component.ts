import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SessionStore } from './core/session.store';
import { GateComponent } from './screens/gate.component';
import { MainComponent } from './screens/main.component';

/** Entry: personal ?g= link → guide, shared password → admin, otherwise the gate. */
@Component({
  selector: 'app-root',
  imports: [MatIconModule, MatProgressSpinnerModule, GateComponent, MainComponent],
  template: `
    @if (!session.booted()) {
      <div class="empty">
        <mat-spinner diameter="40" />
        <div>טוען נתונים…</div>
      </div>
    } @else if (session.bootError()) {
      <div class="empty">
        <mat-icon>error</mat-icon>
        <p><b>שגיאה בטעינת המערכת</b></p>
        <p class="hint">{{ session.bootError() }}</p>
      </div>
    } @else if (!session.isLockedGuide() && !session.isAdmin()) {
      <app-gate />
    } @else {
      <app-main />
    }
  `,
})
export class AppComponent implements OnInit {
  readonly session = inject(SessionStore);

  ngOnInit(): void {
    void this.session.bootstrap();
  }
}
