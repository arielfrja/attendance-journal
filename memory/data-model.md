# Data model (long-term)

All data lives in ONE spreadsheet (ID in Script Property `SPREADSHEET_ID`).

## Tabs
1. **First tab** (currently named `לאריאל`) — the base weekly schedule.
   `Code.gs` looks for it by candidate names, falls back to the first tab.
2. **`Responses`** — the journal; created automatically if missing.
   No `Topics_Catalog` tab exists yet (topic autocomplete falls back to past topics).

## Base schedule columns (read as display values, header row skipped)
| Col | Field |
|---|---|
| A | יום (letter א–ש; JS getDay mapping: א=Sun … ש=Sat) |
| B / C | start / end time (HH:mm, substring(0,5)) |
| D | school name |
| E | class (e.g. ד1, ג2, גן) |
| F | students count |
| G | special education (כן/לא) |
| H | **guide name** |
| I | institution symbol (סמל מוסד) |
| J | contact person (איש קשר) |

## Responses columns (A–T, header row 1, display values)
| Col | Header |
|---|---|
| A | מזהה דיווח (UUID) |
| B | חותמת זמן (yyyy-MM-dd HH:mm:ss) |
| C | תאריך ביצוע (YYYY-MM-DD text) |
| D | שם המדריך — **planned owner** (the scheduled guide) |
| E | התקיים בפועל (כן/לא) |
| F | נושא הפעילות |
| G | סוג פעילות (מתוכנן / לא מתוכנן / נערך ידנית / מילוי מקום) |
| H–K | בית ספר/כיתה/שעות מקוריים (as scheduled) |
| L–O | בית ספר/כיתה/שעות בפועל (actual delivery details) |
| P | סמל מוסד |
| Q | איש קשר |
| R | מספר תלמידים (participants) |
| S | חינוך מיוחד (כן/לא) |
| T | **מדריך בפועל** (actualGuide) — empty = planned guide delivered it themselves; a name = substitute (existing guide or one-time free text). Col D stays the planned owner — never overwrite. |

## Semantics & invariants
- **Row key** = `date||guide(planned)||orig school||orig class||orig start`
  (`buildKey_`). Upsert: same key → overwrite row (edit); no key → append.
- Ad-hoc activities (לא מתוכנן) have empty orig school+start; matched by rowNumber.
- **Delete** (`deleteReport`) guards guide+date ownership; admin bypasses.
- **Date limits**: reporting window is `today-30 … today` (hard, enforced
  client + server; desktop uses dd/mm/yyyy text field, touch keeps native picker).
- One-time guides exist ONLY in col T — never added to the base schedule.
- Cover card (`מילוי מקום`): a guide whose name is in col T of rows owned by
  another guide sees them read-only; cover cards are excluded from progress
  and from save payload.
- The spreadsheet is owned by `<spreadsheet-owner-email>`; the deployer
  (`<deployer-email>`) must keep **Editor** rights — losing them breaks all
  saves with "אין לך הרשאה לגשת למסמך המבוקש" while reads still work (happened
  2026-10-20, fixed by restoring Editor).
