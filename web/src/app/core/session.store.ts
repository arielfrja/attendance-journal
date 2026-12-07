import { Injectable, computed, inject, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { Meta } from '../../types';
import { getTodayYMD } from '../../lib/dateUtils';
import { decodeGuideToken, getQueryParam } from '../../lib/authUtils';
import { fetchMetadata, loginGate } from '../../lib/api';

/** Client-side only expiry check of the gate token (the server re-validates the HMAC). */
function adminTokenValid(): boolean {
  const token = sessionStorage.getItem('zehut_admin_token') || '';
  const expiry = Number(token.split('.')[0]);
  return Number.isFinite(expiry) && expiry > Date.now();
}

/** Session state: identity (guide/admin), reporting date, catalog metadata. */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private snack = inject(MatSnackBar);

  readonly booted = signal(false);
  readonly bootError = signal('');
  readonly isAdmin = signal(false);
  readonly isLockedGuide = signal(false);
  readonly guide = signal('');
  readonly date = signal('');
  readonly meta = signal<Meta | null>(null);

  readonly limits = computed(() => {
    const m = this.meta();
    if (!m) return { min: '', max: '', today: '' };
    return this.isLockedGuide() ? m.limits : m.adminLimits;
  });
  readonly guides = computed(() => this.meta()?.guides ?? []);
  readonly schools = computed(() => this.meta()?.schools ?? []);
  readonly topics = computed(() => this.meta()?.topics ?? []);

  toast(message: string): void {
    this.snack.open(message, 'סגור', {
      duration: 3500,
      direction: 'rtl',
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }

  async bootstrap(): Promise<void> {
    try {
      this.meta.set(await fetchMetadata());
    } catch (err) {
      this.bootError.set((err as Error).message);
      this.booted.set(true);
      return;
    }
    this.date.set(getQueryParam('d') || getTodayYMD());
    const token = getQueryParam('g');
    if (token) {
      this.guide.set(decodeGuideToken(token));
      this.isLockedGuide.set(true);
    } else if (sessionStorage.getItem('zehut_admin_unlocked') === '1' && adminTokenValid()) {
      this.isAdmin.set(true);
    } else {
      sessionStorage.removeItem('zehut_admin_unlocked');
      sessionStorage.removeItem('zehut_admin_token');
    }
    this.booted.set(true);
  }

  async gateLogin(password: string): Promise<void> {
    await loginGate(password);
    sessionStorage.setItem('zehut_admin_unlocked', '1');
    this.isAdmin.set(true);
  }

  switchGuide(name: string): void {
    const next = name.trim();
    if (next) this.guide.set(next);
  }

  /** Guide window = today-30..today, admin = unlimited back, nobody future. */
  setDate(ymd: string): void {
    if (!ymd) return;
    const lim = this.limits();
    if (lim.max && ymd > lim.max) {
      this.toast('אסור לדווח על תאריכי עתיד');
      return;
    }
    if (lim.min && ymd < lim.min) {
      this.toast('ניתן לדווח עד 30 יום אחורה בלבד');
      return;
    }
    this.date.set(ymd);
  }
}
