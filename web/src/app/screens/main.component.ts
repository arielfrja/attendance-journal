import { Component, effect, inject } from '@angular/core';
import { DayStore } from '../core/day.store';
import { SessionStore } from '../core/session.store';
import { AppBarComponent } from './app-bar.component';
import { DayToolbarComponent } from './day-toolbar.component';
import { CardsListComponent } from './cards-list.component';
import { ExportPanelComponent } from './export-panel.component';
import { BottomBarComponent } from './bottom-bar.component';

/** Authenticated screen: appbar + day cards + admin tools + fixed bottom bar. */
@Component({
  selector: 'app-main',
  imports: [
    AppBarComponent,
    DayToolbarComponent,
    CardsListComponent,
    ExportPanelComponent,
    BottomBarComponent,
  ],
  template: `
    <app-bar />
    <main>
      <app-day-toolbar />
      <app-cards-list />
      @if (session.isAdmin()) {
        <app-export-panel />
      }
    </main>
    <app-bottom-bar />
  `,
})
export class MainComponent {
  readonly session = inject(SessionStore);
  private readonly day = inject(DayStore);

  constructor() {
    effect(() => {
      const guide = this.session.guide();
      const date = this.session.date();
      if (guide && date) void this.day.load();
    });
  }
}
