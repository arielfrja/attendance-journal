import ExcelJS from 'exceljs';
import { readResponseRows } from './responses.js';
import { todayYMD } from './time.js';

export const HEB_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

/** Same labels and tab name as the Apps Script export (ExportTemplate.gs). */
export const EXPORT_SHEET1_NAME = 'קליטת פעילויות';
export const EXPORT_HEADERS = [
  'יום הפעילות בחודש', 'שעת התחלה', 'סמל המוסד', 'איש קשר', 'מדריך',
  'כיתה', 'משתתפים', 'חינוך מיוחד', 'נושא',
];

/** `נובמבר 2026` — throws the original Hebrew validation errors. */
export function monthTabName(month, year) {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error('חודש לא תקין');
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new Error('שנה לא תקינה');
  const [todayYear, todayMonth] = todayYMD().split('-').map(Number);
  if (year > todayYear || (year === todayYear && month > todayMonth)) {
    throw new Error('לא ניתן לייצא חודש עתידי');
  }
  return `${HEB_MONTHS[month - 1]} ${year}`;
}

const numeric = (value) => (/^\d+$/.test(value) ? Number(value) : value);

/** Delivered rows only (9 export columns), sorted like the original: day → time → guide. */
export async function collectMonthRows(month, year) {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const responses = await readResponseRows();
  return responses
    .filter((r) => r.held === 'כן' && r.date.startsWith(prefix))
    .map((r) => ({
      day: Number(r.date.substring(8, 10)),
      time: (r.actual.start || r.orig.start || '').substring(0, 5),
      guide: r.actualGuide || r.guide,
      values: [
        Number(r.date.substring(8, 10)),
        (r.actual.start || r.orig.start || '').substring(0, 5),
        r.symbol || '',
        r.contact || '',
        r.actualGuide || r.guide,
        (r.actual.cls || r.orig.cls || '').replace(/[0-9]/g, '').trim(),
        numeric(r.students || ''),
        r.special || '',
        r.topic || '',
      ],
    }))
    .sort((a, b) => a.day - b.day || a.time.localeCompare(b.time) || a.guide.localeCompare(b.guide));
}

export async function generateMonthlyXlsx(month, year) {
  const tabName = monthTabName(month, year);
  const rows = await collectMonthRows(month, year);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(EXPORT_SHEET1_NAME, { views: [{ rightToLeft: true }] });
  sheet.addRow(EXPORT_HEADERS);
  sheet.getRow(1).font = { name: 'Arial', size: 11, bold: true };
  sheet.getRow(1).alignment = { horizontal: 'center', vertical: 'middle' };
  rows.forEach((row) => sheet.addRow(row.values));
  sheet.columns.forEach((col) => { col.width = 16; });

  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  return { buffer, tabName, rows: rows.length, filename: `${EXPORT_SHEET1_NAME} - ${tabName}.xlsx` };
}
