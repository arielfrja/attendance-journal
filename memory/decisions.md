# Decision log (append-only; newest last)

| Date | Decision | Why |
|---|---|---|
| 2026-09 | One active deployment; URL never changes; bump via Manage-deployments UI only | All guides hold personal links; a new deployment kills them |
| 2026-09 | Secrets out of git: spreadsheet ID → Script Property; `.clasp.json` gitignored | Repo may go public someday |
| 2026-09-16 | Personal links `?g=<base64(UTF-8)>`; no login | Zero-friction for guides |
| 2026-09-16 | All-or-nothing day save; topic required when כן | Prevent partial/broken reports |
| 2026-09-16 | Desktop reporting window hard-locked to today-30…today | Business rule |
| 2026-10-07 | Shared gate password for the no-`?g=` entry — value lives in Script Property `GATE_PASSWORD` / env, never in git | Simple admin gate; accepted that it's not real security |
| 2026-10-08 | `?g=` links show a greeting instead of the guide dropdown; blocking boot loader until data arrives | UX |
| 2026-10-08 | Admin = entering without `?g=` (password = admin entry) | No separate role plumbing |
| 2026-10-09 | Substitute model: col T `מדריך בפועל`, col D stays planned owner; one-time guides never enter the base schedule; substitute names visible to admin only; substitute gets read-only `מילוי מקום` card | Provenance + privacy |
| 2026-10-13 | Desktop date field = plain dd/mm/yyyy text (Enter/blur commit, validated); touch keeps native picker | Chrome's native date input commits partial keystrokes (typing `1` → `01` + auto-jump) |
| 2026-10-21 | Export lists embedded as code constants generated from `ImportExample.xlsx` (`ExportTemplate.gs` + `tools/gen_export_template.py`) | No new OAuth scopes; template file stays in repo |
| 2026-10-21 | No unknown-value warnings in export | The org updates the reference lists constantly; warnings would be noise |
| 2026-10-25 | Exported XLSX = **single sheet named `קליטת פעילויות`** (reference sheet not exported) | The import system reads by position |
| 2026-10-25 | Class digits stripped in export (ד1→ד; classes are א..יב); participants/day numeric | Import format |
| 2026-10-25 | Export picker defaults to previous month; future months blocked client+server | Months are exported when over |
| 2026-10-25 | Gate password field = native `<input type="password">` inside a real `<form>` | So browsers can save/autofill the password |
| 2026-11-01 | Mobile keeps the **native** date dialog (no edits); desktop keeps the vanilla popup | Native Android dialog UX flaws are OS-side; don't fight them |
| 2026-11-01 | **Date window by role**: guide = today-30; admin (gate) = **unlimited back**; nobody future (`max=today` both) | Admin fixes old reports; guides report recent days |
| 2026-11-01 | File-size & architecture rules in AGENTS.md: ≤50 lines target, 200 cap, split into component files incrementally | Maintainability; each deploy small and tested |
| 2026-11-01 | Guide selector = **autocomplete with free text** (was md-select): temporary guides are first-class; `?g=` accepts any name | Admin can create fully unplanned activities for one-time lecturers; temp guides report via their personal link |
| 2026-11-02 | Vanilla JS + MDC web app with Node/Express backend in `web/` subdirectory | Modernizes stack while preserving Material Design components (MDC) with minimal mods, strict ≤50 line modularity, and mock fallback |
| 2026-11-02 | Form separation + Guide Flow ("סמן הכל כהתקיים" & Draft Auto-save) + Admin Live Compliance Roster | Separates identity/date from day actions, eliminates repetitive field clicks, prevents lost entries, and gives admins instant compliance status |
| 2026-11-10 | `web/` client = **Angular 19 + Angular Material 19** (replaces the Vanilla JS/MDC attempt) | Framework-grade structure (services, signals, DI, typed templates) with Material used out of the box |
| 2026-11-10 | **No custom field wrappers** — `mat-form-field`/`matInput`/`mat-autocomplete`/`mat-datepicker` used directly in templates | User requirement: Material as-is; wrappers added indirection and diverged from the framework's own API |
| 2026-11-10 | State = plain Angular services with `signal`/`computed` (`SessionStore`, `DayStore`); no NgRx/store library | Enough for one screen; keeps the ≤50-line file rule realistic |
| 2026-11-10 | Forms = template-driven `[ngModel]` one-way + `(ngModelChange)` rather than `[(ngModel)]` | Two-way binding resets the caret while typing Hebrew into autocompletes |
| 2026-11-10 | Admin gate password validated **server side** (`POST /api/gate`, `ADMIN_PASSWORD`) | Removes the password constant from the shipped bundle; legacy passwords still accepted |
| 2026-11-10 | Guide `?g=` tokens = `btoa` of UTF-8 bytes via `TextEncoder`/`TextDecoder` | The old `escape()` variant produced mojibake guide names |
| 2026-11-10 | **Fonts self-hosted** (`@fontsource/rubik` hebrew+latin 400/500/600/700, `material-icons` woff2) — no Google Fonts CDN link | CDN/offline environments render a fallback font; bundle must be self-sufficient |
| 2026-11-10 | One font everywhere: Material's `--mat-sys-*-font` tokens remapped to `--app-font` (Rubik) | Material defaults to Roboto, which isn't installed → mixed/fallback typography |
| 2026-11-10 | `web/` is no longer git-ignored (only `web/.angular/`, `web/dist/`) | The ignore line hid every new file while all existing `web/` files were tracked |
| 2026-11-10 | Server resolves sheet tabs by candidate names and creates `Responses` with headers when missing | GAS accepted several tab names per role; hardcoded `Responses` broke on renamed spreadsheets |
| 2026-11-10 | Web export = GAS parity: "בנה גליון לחודש" writes the month tab (with "הגליון קיים / להחליף תוכן?" confirm) alongside "הורד XLSX" | The original app both wrote the tab into the spreadsheet and downloaded XLSX; download-only would break the מערכת flow |
| 2026-11-10 | No-match autocomplete = disabled `mat-option` (Material out of the box), text "אין התאמה — אפשר להשאיר טקסט חופשי והוא יישמר כפי שהוקלד" | GAS showed the same hint in its custom autocomplete; free-text entries must stay first-class |
| 2026-11-11 | Google auth = **Service Account** in a dedicated GCP project, shared as Editor on the sheet | The clasp-OAuth shortcut was blocked by Google (unverified spreadsheets scope); SA is free (no billing) and the code already spoke JWT |
| 2026-11-11 | Web production = **Vercel**, Express exported as the serverless handler, Deployment Protection OFF | Guides must open personal links anonymously; `vercel --prod` from `web/` is the whole flow |
| 2026-11-30 | Gate password = **env only** (`ADMIN_PASSWORD`, zero fallbacks) and admin-ness derives from a 12h **HMAC gate token** the server issues — client `admin` flag alone is ignored | `web/UPGRADES_FROM_APPS_SCRIPT.md` items 2+4 (GAS v47 parity): no hardcoded secrets, double date-window enforcement (UI + server), future blocked for everyone |
| 2026-12-07 | Public-release cleanup: removed the gate password from docs/scripts, deleted the one-off env-export script, and reduced `ImportExample.xlsx`/`ExportTemplate.gs` to the header template (no staff names) | No credentials or PII in the published tree; the old history (which still contains them) is replaced by a new repo |
