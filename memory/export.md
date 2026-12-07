# Monthly export (long-term)

Admin-only feature (bottom of admin screen). Exports a month of **actual
delivery** to the org's import system, mirroring `ImportExample.xlsx`.

## Target format (from ImportExample.xlsx)
One sheet, 9 columns, exactly these headers:
`יום הפעילות בחודש | שעת התחלה | סמל המוסד | איש קשר | מדריך | כיתה | משתתפים | חינוך מיוחד | נושא`

The public repo template contains **only** the `קליטת פעילויות` headers. The
org's real reference lists (schools, guides, topics) stay in the private
spreadsheet and are never committed (PII decision 2026-12-07). The export is a
single sheet named `קליטת פעילויות` (user decision 2026-10-25).

## Row selection & mapping (`collectMonthRows_`)
- Only rows with `התקיים בפועל = כן` in the selected month/year.
- Sort: date → time → guide.
- | Export col | Source |
  |---|---|
  | יום (numeric) | day-of-month from תאריך ביצוע |
  | שעת התחלה (HH:mm text) | שעת התחלה בפועל, fallback מקורית |
  | סמל המוסד (text) | col P |
  | איש קשר | col Q |
  | מדריך | **מדריך בפועל (col T)**, fallback col D |
  | כיתה | כיתה בפועל, fallback מקורית — **digits stripped** (ד1→ד) |
  | משתתפים (numeric) | col R, `^\d+$` → number |
  | חינוך מיוחד | col S |
  | נושא | col F |

- **No unknown-value warnings** — the reference lists change constantly
  (user decision); export as-is.

## UI rules
- Picker: month + year, **default = previous month**; value must be set in a
  `setTimeout` after appending options (md-select registers options async).
- **Future months are blocked** client-side (`exportFuture_`) and server-side
  (`monthTabName_` throws). No future years in the picker.
- **"בנה גליון לחודש"** — creates/replaces a tab named like `אוקטובר 2026`
  in the spreadsheet (RTL, bold frozen header). If the tab exists → confirm
  dialog (`exportConfirmDialog`) → force rebuild.
- **"הורד XLSX"** — server builds the file, client downloads immediately via
  base64 → Blob → objectURL. Filename: `קליטת פעילויות - <Hebrew month> <year>.xlsx`.

## XLSX internals (hand-built, no extra scopes)
`exportMonthXlsx` zips: `[Content_Types].xml`, `_rels/.rels`,
`xl/workbook.xml` (**built by the function `xlsxWorkbookXml_()`** — see
pitfalls: load order), `xl/_rels/workbook.xml.rels`, `xl/styles.xml`,
`xl/worksheets/sheet1.xml`. Inline strings (`t="inlineStr"`), numbers as `<v>`,
RTL via `<sheetView rightToLeft="1">`, bold header via `s="1"`.
Escaping: `escXml_` uses concatenated entity constants.

## Template pipeline
`ImportExample.xlsx` → `python tools/gen_export_template.py` → `ExportTemplate.gs`
(`EXPORT_SHEET1_NAME`, `EXPORT_HEADERS` only). The generator reads the first
sheet and never embeds reference data or names.
