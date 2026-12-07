# Current state (SHORT-TERM — updated every session)

**Last updated:** 2026-12-07 (public-release security audit; staff PII removed)

## Repository hygiene (2026-12-07)
- This repo is a **fresh single-commit export**; the old private development
  repo is not published and is not referenced here.
- The live gate password is not in git: it lives in the Apps Script
  `GATE_PASSWORD` property and Vercel env `ADMIN_PASSWORD` only. The one-off
  script that hardcoded it was deleted; `apply-sa-key.cjs` has no default.
- `ImportExample.xlsx` holds only the import header row; `ExportTemplate.gs`
  is generated from it (`EXPORT_HEADERS` only) — no staff names, no reference
  data, no PII.
- Identifiers (spreadsheet/script/deployment ids, service-account email,
  owner/deployer emails, live URLs) live in local gitignored notes
  (`memory/local/`) and env vars — never in tracked files.
- Rotation status: gate password + clasp OAuth grant not rotated (user
  decision, 2026-12-07); rotate before sharing this project with anyone who
  had access to the old private repo.

## Live
- **Apps Script app (production):** deployment **v47** (`gate password to Script
  Property`). v46 = day-substitute prefill+label; v45 = guide-selector
  autocomplete. Stable exec URL. clasp hangs since 2026-11-09 — deploys go via
  the Apps Script API (`PUT /projects/{id}/content`, `POST /versions`,
  `PUT /deployments/{id}`, same deployment ID preserved; scripts in
  Temp/opencode auto-refresh the OAuth token).
- **Gate password** now lives in Script Property `GATE_PASSWORD` (set via the
  editor UI to the pre-existing value), injected into Index.html as a JSON
  literal in doGet; missing property ⇒ gate shows a setup hint and rejects,
  guide links unaffected. Verified live 2026-11-30 (property set through the
  Project-Settings UI with browse MCP).
- **README.md** rewritten in Hebrew (problem/solution/architecture/setup,
  honest security model) for presenting as a personal project.
- **`web/` (Angular 19.2 + Material 19.2) is LIVE on Vercel (2026-11-11):**
  the production URL is in `memory/local/deployment.md` (not in git) — Express runs as a serverless function
  (`api/index.js`), `/api/*` rewrites; reads/writes the REAL spreadsheet via
  a service account `<sa-name>@<gcp-project>.iam.gserviceaccount.com`
  (key in `~/.secrets/`; shared as Editor
  on the base sheet). Gate password in prod = env var on Vercel (same value as
  the Apps Script `GATE_PASSWORD` property — do not write it in this file).
  Verified on prod: `?g=` personal link (greeting + link bar), real reported
  day rendered, gate 200/401, XLSX export 229 October rows, Rubik self-hosted
  with 0 Google-font requests, no console errors. Deployment Protection off.
  Redeploy: `cd web && vercel --prod`. Details in `memory/deployment.md`.
- **GAS v47 upgrades ported to `web/` (2026-11-30, per
  `web/UPGRADES_FROM_APPS_SCRIPT.md`):** gate = env only (`ADMIN_PASSWORD`,
  zero fallbacks; missing env → 503 setup message shown by the gate screen);
  admin-ness = 12h HMAC gate token (`server/adminToken.js`) issued by
  `/api/gate` and sent as `x-admin-token` — the client `admin` flag alone is
  ignored (spoof-tested); date window re-checked on save (future blocked for
  everyone, guide ≤30d back, admin unlimited). Verified live against the real
  sheet with a save→delete cycle (commit `10511b9`). Items 1,3,5,6,7 of the
  upgrade doc were already implemented.

## web/ architecture (as built)
- `src/app/core/`: `session.store.ts` (identity, date, limits, meta, gate login,
  snackbar toast), `day.store.ts` (cards, draft persistence, save, delete,
  `canSave`), `draft-restore.ts` (`applyDraft`, `mergeUnique`).
- `src/app/screens/`: `app-bar`, `gate`, `day-toolbar`, `cards-list`,
  `activity-card`, `open-card`, `locked-card`, `bottom-bar`, `export-panel`,
  `compliance-dialog`, `confirm-delete-dialog`, `main`.
- `src/lib/`: framework-agnostic `api`, `activityUtils`, `authUtils`, `dateUtils`,
  `draftStorage`, plus `filter.ts` (autocomplete ranking, starts-with first, max 50).
- **No custom field wrappers**: `mat-form-field` / `matInput` / `mat-autocomplete`
  / `mat-datepicker` / `mat-button` are used directly in each template.
- **Fonts are self-hosted, never the Google Fonts CDN** (2026-11-10):
  `@fontsource/rubik` (hebrew + latin subsets, weights 400/500/600/700) and
  `material-icons` (woff2) are listed in `angular.json` `styles` and emitted to
  `dist/media/`. `src/index.html` has **no** `<link>` to `fonts.googleapis.com`.
  Material's own `Roboto` typography tokens are remapped through
  `--app-font` → `--mat-sys-*-font` in `src/styles.css`, so Material components
  render Rubik too (verified: form field, buttons, datepicker, dialog, snackbar,
  plus per-weight `document.fonts.check`).
- Template-driven forms: `[ngModel]` one-way (model→view) + `(ngModelChange)` —
  avoids caret jumps while typing in autocompletes.
- Autocomplete opening on focus needs the trigger ref:
  `#x="matAutocompleteTrigger"` + `(focus)="x.openPanel()"` (`MatAutocomplete`
  has no `openPanel`).
- Builds: `ng build` dev OK; production 721 kB initial / 156 kB transfer.
  Budgets: 1.5 mb warn / 3 mb error.
- Invoke the CLI as `node node_modules\@angular\cli\bin\ng.js ...`
  (`npx ng` does not resolve).

## Server additions (web/server)
- `gate.js` + `POST /api/gate`: password checked **server side** against
  `ADMIN_PASSWORD` only; the legacy fallbacks were removed in v47.
- `time.js` (Asia/Jerusalem `todayYMD`/`nowStamp`), `sheets.js` (tab candidates
  `BASE_CANDIDATES`/`RESP_CANDIDATES`/`TOPICS_CANDIDATES` + `resolveSheet`),
  `topics.js` (`Topics_Catalog` with active filter, else distinct past topics),
  `metadata.js` (`buildMetadata`).
- `responses.js`: resolves the journal tab by candidates and **creates
  `Responses` + 20 headers** when missing; no row caps (`A2:T`).
- `saveResponses.js`: keeps the existing report UUID, Jerusalem timestamp,
  upsert by `date|guide|school|cls|start`, adhoc upsert only when the row's
  guide+date match; returns `{ok, saved, count, updated, added}`.
- `deleteResponse.js`: GAS messages (`שורת דיווח לא תקינה` / `הדיווח כבר נמחק` /
  `הדיווח אינו שייך למדריך/תאריך הנוכחי`).
- `excelExport.js`: GAS parity — tab `קליטת פעילויות`, 9 GAS headers, day→time→
  guide sort, class digits stripped (`ד1`→`ד`), numeric students, filename
  `קליטת פעילויות - נובמבר 2026.xlsx`, future month rejected.
- `index.js` maps validation errors to **400** (`תאריך לא תקין`, `חודש לא תקין`,
  `לא ניתן לייצא חודש עתידי`); `/api/activities` + `/api/compliance` validate
  the date format.

## Verified (mock mode only, 2026-11-10)
`SPREADSHEET_ID=mock-local-test`, `ADMIN_PASSWORD=test1234`, never real data:
gate → admin login → guide autocomplete → date 8.11.2026 → 3 cards → mark-all →
day topic → save (3 locked, "דווח ✓") → adhoc add + save (4 locked) → edit/unlock
→ delete dialog → "הדיווח נמחק" (3 again) → compliance dialog ("דיווחו 1 מתוך 2")
→ `?g=` link mode (greeting, no admin UI, token fixed with
TextEncoder/TextDecoder) → draft badge + restored topic → XLSX export 200 (6965
bytes). No console errors. Test drafts cleared from `localStorage`.

Second pass (after the GAS rescan, same day): save → edit in place (row 2 updated,
still 4 rows, UUID kept) → adhoc upsert (row 5, class changed, no new row) →
delete row → row gone and card back to `open` → `/api/export` 200 (7076 bytes,
sheet `קליטת פעילויות`, 9 headers, digits stripped, numeric students).

## Third pass — remaining GAS gaps closed (2026-11-10)
- `monthSheet.js` + `POST /api/export/sheet` = GAS `buildMonthExport`:
  `force=false` returns `{exists:true, tabName}` when the month tab is there,
  otherwise creates/replaces it (values, RTL, frozen row 1, bold header).
  Mock mode keeps the tab set in memory so the flow is testable.
- Export panel now has both GAS actions — "בנה גליון לחודש" (with the
  "הגליון קיים / להחליף תוכן?" dialog) and "הורד XLSX" — plus the `expResult`
  line. Logic lives in `core/export.store.ts`, dialog in
  `screens/replace-sheet-dialog.component.ts`.
- The personal guide-link bar shows for `?g=` guides too (GAS `updateGuideLink_`
  showed it whenever a guide was set).
- Every autocomplete renders a disabled `mat-option`
  "אין התאמה — אפשר להשאיר טקסט חופשי והוא יישמר כפי שהוקלד" via `@empty`.

Verified the same day: build → `נבנה הגליון "אוקטובר 2026" — 0 שורות.`, second
build → dialog → replace → `הגליון "נובמבר 2026" הוחלף — 0 שורות.`, 1 delivered
row → `rows: 1`, future/bad month → 400, `?g=` mode shows the link bar,
no-match row rendered (`aria-disabled=true`), no console errors.

## Intentional web-only extras (not GAS)
localStorage drafts + restore badge, compliance roster dialog ("מי עוד לא דיווח"),
server-side gate password, substitute prefill label `(מהיום: X)`.

## Known context
- `canSave` requires at least one editable card (`open` or `unlocked`) so the
  button disables once everything is locked.
- Card pill shows `act.tag` whenever `status === 'locked'` (keeps "דווח ✓" when a
  locked card is unlocked for editing).
- Chrome 156 ignores `--remote-debugging-port` on the default profile; working
  route = `chrome://inspect` toggle (WS-only). MCP may drop and need a re-flip.
- Mobile date dialog stays **native** (2026-11-01 decision) — the six "bugs" were
  Android's own dialog UX.
- npm blocked install scripts (esbuild/lmdb/watcher); Angular builds fine anyway.
- PowerShell drops env vars set to `''` — always pass non-empty values.

## AGENTS.md change (still open)
- File size rules (≤50 lines target, 200 hard cap) apply to `web/` immediately
  and are respected there. The **Apps Script** split (`Index.html` ~1400 lines,
  `Code.gs` ~700) is still NOT started.

## Git
- `web/` is tracked and shipped (Angular port). The root `.gitignore` no longer
  ignores `web/` (that line hid every new file); only `web/.angular/` and
  `web/dist/` are ignored. Commits: `77a33b1` (Angular port), `d1a5b2c`
  (self-hosted fonts), `bd6fd08` (server data-layer parity).

