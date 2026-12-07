import type { ComplianceData, DayData, Meta, SaveResult } from '../types';
import { HEB_MONTHS } from './dateUtils';

async function parseError(res: Response, fallback: string): Promise<Error> {
  const err = await res.json().catch(() => ({}));
  return new Error(err.error || fallback);
}

export async function fetchMetadata(): Promise<Meta> {
  const res = await fetch('/api/metadata');
  if (!res.ok) throw new Error('שגיאה בטעינת נתוני מערכת');
  return res.json();
}

export async function fetchDayActivities(guide: string, date: string): Promise<DayData> {
  const res = await fetch(`/api/activities?guide=${encodeURIComponent(guide)}&date=${encodeURIComponent(date)}`);
  if (!res.ok) throw (await parseError(res, 'שגיאה בטעינת פעילויות היום'));
  return res.json();
}

export async function saveReportsApi(payload: object): Promise<SaveResult> {
  const res = await fetch('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...adminHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw (await parseError(res, 'שגיאה בשמירת הדיווח'));
  return res.json();
}

export async function deleteReportApi(payload: object): Promise<SaveResult> {
  const res = await fetch('/api/reports', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...adminHeaders() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw (await parseError(res, 'שגיאה במחיקת הדיווח'));
  return res.json();
}

export async function fetchCompliance(date: string): Promise<ComplianceData> {
  const res = await fetch(`/api/compliance?date=${encodeURIComponent(date)}`);
  if (!res.ok) throw new Error('שגיאה בטעינת מעקב דיווחים');
  return res.json();
}

export async function loginGate(password: string): Promise<void> {
  const res = await fetch('/api/gate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw (await parseError(res, 'סיסמה שגויה, נסו שוב'));
  const data = await res.json();
  if (data.token) sessionStorage.setItem('zehut_admin_token', data.token);
}

/** The server derives admin-ness from this gate token — never from client claims. */
function adminHeaders(): Record<string, string> {
  const token = sessionStorage.getItem('zehut_admin_token');
  return token ? { 'x-admin-token': token } : {};
}

export async function buildMonthSheet(
  month: number,
  year: number,
  force = false,
): Promise<{ exists?: boolean; tabName: string; rows?: number }> {
  const res = await fetch('/api/export/sheet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ month, year, force }),
  });
  if (!res.ok) throw (await parseError(res, 'שגיאה בבניית הגליון'));
  return res.json();
}

export async function downloadMonthlyXlsx(month: number, year: number): Promise<void> {
  const res = await fetch(`/api/export?month=${month}&year=${year}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'שגיאה ביצירת קובץ הייצוא');
  }
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `קליטת פעילויות - ${HEB_MONTHS[month - 1]} ${year}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
