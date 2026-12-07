export const HEB_DAY_CHARS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
export const HEB_DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export const HEB_MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const HEB_FULL_DAYS = ['יום ראשון','יום שני','יום שלישי','יום רביעי','יום חמישי','יום שישי','יום שבת'];

export function getTodayYMD(): string {
  return toYMD(new Date());
}

export function toYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseYMD(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysYMD(ymd: string, days: number): string {
  const d = parseYMD(ymd);
  d.setDate(d.getDate() + days);
  return toYMD(d);
}

export function hebrewDayChar(ymd: string): string {
  return HEB_DAY_CHARS[parseYMD(ymd).getDay()];
}

export function hebrewDayName(ymd: string): string {
  return HEB_DAY_NAMES[parseYMD(ymd).getDay()];
}

export function formatDisplayDate(ymd: string): string {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
}

/** "יום ראשון, 9 בנובמבר 2026" — used as the date field supporting text. */
export function fmtDateHebrew(ymd: string): string {
  try {
    const d = parseYMD(ymd);
    return HEB_FULL_DAYS[d.getDay()] + ', ' +
      d.toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return ymd;
  }
}

export const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Past/current months only — a running month has partial data (GAS rule). */
export function isFutureMonth(month: number, year: number): boolean {
  const now = new Date();
  return year > now.getFullYear() || (year === now.getFullYear() && month > now.getMonth() + 1);
}
