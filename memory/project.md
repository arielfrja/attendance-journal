# Project overview (long-term)

## What it is
A **guide activity journal** (יומן דיווח פעילות מדריכים) for Zehut Ramla — an
Israeli educational nonprofit. Guides report which planned activities actually
took place each day; an admin manages substitutes and exports a monthly report
that is imported into the org's external system.

## Users
- **Guides** — open a personal link (`/exec?g=<base64 of name>`), see their own
  day schedule, fill "did it happen / topic / actual details", save.
- **Admin** — enters via the shared password gate (no `?g=`), gets the guide
  dropdown + substitute fields + monthly-export panel. The admin is the
  deployer's Google account; there is no real server-side auth (accepted
  trade-off — the gate is a shared password, not an identity system; see
  `decisions.md`).

## Stack
- **Google Apps Script** standalone project, V8 runtime, timezone `Asia/Jerusalem`.
- Storage: **one Google Spreadsheet** (owned by `<spreadsheet-owner-email>`, the
  deployer account has Editor) — ID only in Script Property `SPREADSHEET_ID`.
- UI: single-page `Index.html` served via `HtmlService` template —
  **Material Web** (`@material/web` via esm.run import map), Rubik font, RTL
  Hebrew, mobile-first M3 look. No framework, vanilla JS + `google.script.run`.
- XLSX export is built **by hand** (ZIP+XML via `Utilities.zip`) to avoid new
  OAuth scopes (see `export.md`).
- Repo tooling: `clasp` (push/version), python `openpyxl` (template generator +
  local verification), `tools/gen_export_template.py`.

## Files in this repo
| File | Role |
|---|---|
| `Code.gs` | Backend: doGet, metadata, day reconciliation, save, delete, monthly export + XLSX builder |
| `Config.gs` | Reads Script Property `SPREADSHEET_ID` (throws with setup instructions if missing) |
| `Index.html` | The whole frontend (gate, guide view, admin view, export panel) |
| `ExportTemplate.gs` | GENERATED from `ImportExample.xlsx` — export sheet name + header row only |
| `ImportExample.xlsx` | The org's official import template — source of truth for the export |
| `tools/gen_export_template.py` | Regenerates `ExportTemplate.gs` from `ImportExample.xlsx` |
| `appsscript.json` | Manifest, `webapp.executeAs: USER_DEPLOYING`, `access: ANYONE` |
| `.clasp.json` | Local scriptId link (gitignored) |
| `README.md` | Human setup guide (GUI-only path + clasp path) |
| `memory/` | This knowledge base |

## Access model
- Web app **executes as the deployer** (owner) — so spreadsheet permission is
  always the deployer's; guides never touch the sheet directly.
- **Who has access**: anyone with a Google account (link is shared freely).
- Guide identity = `?g=` param (Base64 UTF-8 of the guide name), or dropdown in
  admin mode. No login; the gate password only protects the admin entry.
- Sheets writes happen only through the app; the admin can also edit directly
  in the spreadsheet.

## Key UX flows
1. Guide: personal link → greeting (`שלום <name>`) + date → day cards →
   כן/לא + topic + optional override → save (all-or-nothing per day).
2. Admin (no `?g=`): password gate → guide dropdown → substitute fields
   (day-level + per-slot, free text for one-time guides) → monthly export.
3. Reported cards lock; original guide sees `דווח ע״י מחליף` without the
   substitute's name; the substitute sees a read-only `מילוי מקום` card.
