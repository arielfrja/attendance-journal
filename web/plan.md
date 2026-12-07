# Migration Plan: Google Apps Script to a modern web app (`web/`)

> **Update 2026-11-10:** the client is now **Angular 19 + Angular Material 19**
> (Material used out of the box, `azure-blue.css` prebuilt theme) instead of
> Vanilla JS/MDC. `ng serve` on :3000 proxies `/api` to the unchanged Express
> backend on :3001. The component/state descriptions below still describe the
> intent; see `memory/current-state.md` for the actual file layout.

## 1. Objectives & Scope
Port the Zehut Ramla guide reporting system (יומן דיווח פעילות מדריכים) from Google Apps Script (`Code.gs` + `Index.html`) into a modern, modular Vanilla JavaScript web application in the `web/` subdirectory using **MDC (Material Design Components)** with **minimum modifications**.

## 2. Key Architecture Principles
- **MDC with Minimum Mods**: Preserve the proven Material Web / MDC markup, typescale, styles, and UX behaviors from `Index.html` with minimal divergence.
- **Frontend Communication**: Replace `google.script.run` with clean REST API calls (`fetch('/api/...')`).
- **File Cap Compliance**: Hard cap < 200 lines per file; target ≤ 50 lines. Modularize `Index.html` (~1400 lines) and `Code.gs` (~700 lines) into focused, single-concern files.
- **Zero-Secret Commits**: All spreadsheet credentials/secrets loaded via `.env` (gitignored).
- **Dual-Mode Data Source**: Direct Google Sheets API via `googleapis` with built-in mock fallback for instant local development.
- **RTL & Hebrew First**: `dir="rtl"`, Rubik font, Hebrew labels & domain terms.

## 3. Work Breakdown

### Step 1: Project Setup & Tooling
- Directory `web/` with `package.json`, `vite.config.js`, `index.html`.
- Dependencies: `@material/web` (MDC web components), `express`, `cors`, `dotenv`, `googleapis`, `exceljs`.
- Vite dev server with proxy to Node API backend on port 3001.

### Step 2: Shared Client Core (`web/src/lib/`)
- `dateUtils.js`: Date arithmetic, Hebrew day names, YMD formatting, 30-day reporting window limits.
- `authUtils.js`: Guide token encoding/decoding (`?g=`) and admin password check.
- `state.js`: Central state (current guide, date, activities, admin mode, dirty status).
- `api.js`: Thin client replacing `google.script.run` with async fetch calls.

### Step 3: MDC Modular Components (`web/src/components/`)
- `header.js`: MDC top appbar with title, guide greeting, personal link copy, and admin toggle.
- `guideSelector.js`: MDC autocomplete guide picker (suggestions + free text).
- `datePicker.js`: Vanilla M3/MDC date picker & quick buttons within allowed window.
- `substituteBar.js`: MDC substitute guide selector.
- `activityCard.js`: MDC activity card with status pill, yes/no toggle, topic select, and details override.
- `cardPill.js`: Status pill renderer.
- `cardYesNo.js`: MDC button group for activity execution.
- `cardTopic.js`: MDC text field / datalist for topic selection.
- `cardOverride.js`: Expandable delivery details override.
- `adhocDialog.js`: MDC dialog for adding unscheduled activities.
- `exportDialog.js`: MDC dialog for monthly export download.
- `adminModal.js`: MDC password gate modal.
- `bottomBar.js`: Fixed bottom bar with progress counter and Save button.
- `toast.js`: MDC snackbar notifications.

### Step 4: Backend API Server (`web/server/`)
- `client.js`: Google Sheets API client with JWT service account authentication.
- `baseSchedule.js`: Base schedule parser (`Base_Schedule` / first tab).
- `responses.js`: Read, upsert, and delete operations on `Responses` tab.
- `reconciliation.js`: Reconciles base schedule slots with reported responses.
- `mockData.js`: Realistic offline dataset for local development.
- `excelExport.js`: Generates monthly XLSX mirroring `ImportExample.xlsx`.
- `index.js`: Express server routing all requests on port 3001.

### Step 5: Advanced UI/UX Upgrades
- **Form Separation**: Clean header dedicated to identity & date; day settings & actions moved to day toolbar.
- **Guide Flow**: "סמן הכל כהתקיים" bulk action and automatic localStorage draft persistence.
- **Admin Dashboard**: "מי עוד לא דיווח" live compliance roster modal with direct guide switching.

### Step 6: Testing & Verification
- Verify build and dev server.
- Verify guide workflow (greeting, date window, reporting, save).
- Verify admin workflow (password gate, temp guide, substitute, export).
- Update `memory/current-state.md` and `memory/decisions.md`.
