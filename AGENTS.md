# AGENTS.md — read this first

This repo is a **Google Apps Script web app** (not a normal Node project). Before doing anything:

1. Read `memory/README.md` (knowledge-base map + rules).
2. Read `memory/current-state.md` (short-term state — what's live, what's pending).
3. Read `memory/pitfalls.md` before editing `Code.gs` or `Index.html` — Apps Script has traps that look like normal JS/HTML but are not.

## Hard rules

- **Deploy flow**: `npx clasp push --force` → `npx clasp version "desc"` → bump the active deployment **via the Manage-deployments UI only** (drive it with the chrome-devtools MCP). **Never** use `clasp redeploy` and never create a "New deployment" — either kills the public `/exec` URL that all guides use.
- **Secrets stay out of git**: the spreadsheet ID lives ONLY in the Script Property `SPREADSHEET_ID` (Project Settings) and in local `.clasp.json` (gitignored). Never write IDs into committed files.
- **Browser automation**: chrome-devtools MCP only, attached to the user's Chrome started with `--remote-debugging-port=9222` (never a custom `--user-data-dir`).
- **Never save/modify real guide data during tests.** Read-only unless explicitly testing the write path; delete any test rows immediately.
- At the end of a working session, **update `memory/current-state.md`** (and `decisions.md` if a decision was made).

## File size & architecture rules

- **Never write a file longer than 200 lines.** Hard cap.
- **Target ≤ 50 lines per file.** Files over 50 lines are "long files" — avoid creating them; when touching one, split it.
- **Split the existing long files** — including `Index.html` (~1400 lines) and `Code.gs` (~700 lines) — into a professional component-based architecture: directories/subdirectories locally, one concern per file, components separated (styles / gate / datepicker / autocomplete / cards / export / server modules).
- Apps Script constraints that shape the layout (see `memory/pitfalls.md`):
  - The Apps Script project is a **flat namespace** — local directories are the organization layer; verify clasp pushes subdirectories before relying on it, otherwise keep flat names with clear prefixes.
  - Split HTML into **partial files** (e.g. `Styles.html`, `Datepicker.html`, `Autocomplete.html`, `AppJs.html`) included from a thin `Index.html` via a server-side `include()` helper (`HtmlService.createHtmlOutputFromFile(name).getContent()`); template scriptlets (`INIT_*` params) stay only in `Index.html`.
  - Split `.gs` by concern (`Code.gs` = doGet + routing only; then Data/Save/Export/Xlsx/Topics modules). **Files load alphabetically** — no top-level cross-file constant access (build inside functions).
- New work must respect the cap immediately; migrate old code opportunistically but always in **small, separately deployed and tested steps** — never mix a big refactor with a feature change in one deployment.
