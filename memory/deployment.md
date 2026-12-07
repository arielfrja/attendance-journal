# Deployment & environment (long-term)

## Where things live
| What | Where |
|---|---|
| Spreadsheet ID | Script Property `SPREADSHEET_ID` (Project Settings → Script properties) — NEVER in git. Same ID lives in `web/.env.local` (gitignored) |
| Script project ID | `.clasp.json` (gitignored) — the linked Apps Script project |
| Live web-app URL (GAS) | The stable `/exec` URL of the single active deployment — shared with all guides; never change it |
| **New web app (Angular) URL** | Live Vercel URL — real values are in the local, gitignored `memory/local/deployment.md`; project/team come from env `VERCEL_PROJECT` / `VERCEL_TEAM_SLUG` |
| Gate password (web) | Vercel env `ADMIN_PASSWORD` — value set in Vercel and `web/.env.local` only, never in git |
| Google API credentials (web) | Service Account `<sa-name>@<gcp-project>.iam.gserviceaccount.com` (Sheets API enabled); key JSON outside the repo at `~/.secrets/<sa-key>.json` — **NEVER in the repo**; the SA is shared as **Editor** on the base spreadsheet |
| Spreadsheet owner | `<spreadsheet-owner-email>` — deployer account must hold **Editor** |

## Deploy the Angular web app (web/ → Vercel)
1. `cd web` → `vercel --prod` (project already linked via `web/.vercel`; build = `ng build`, output `dist/browser`, `/api/*` → serverless `api/index.js` wrapping the Express app).
2. Env vars live in the Vercel project (Production): `SPREADSHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` (single line, literal `\n`), `ADMIN_PASSWORD`. Change them with `vercel env add <KEY> production` (pipe the value), then redeploy.
3. Deployment Protection (Vercel login wall) must stay **OFF** — guides open personal links anonymously. If it ever flips back: PATCH `/v9/projects/$VERCEL_PROJECT?teamId=…` with `{"ssoProtection": null}` (see `web/scripts/vercel-unprotect.cjs`, reads the same env vars).
4. Helpers in `web/scripts/`: `read-probe.cjs` (read any range), `delete-tab.cjs` (remove a month tab), `apply-sa-key.cjs` (refresh `.env.local` from the key JSON).
5. Real-sheet tests already run (2026-11-11): read metadata/day/XLSX (229 October rows), write one report → deleted (zero residue), month-tab create → deleted. Never re-run writes outside a save→delete cycle.

## Deploy the GAS app (legacy, still live for guides)

1. Edit files locally, syntax-check (`node --check` on a copy for .gs; extract
   `<script>` from Index.html minus scriptlet lines for the JS).
2. `npx clasp push --force` (overwrites remote editor state — make sure the
   web editor has no unsaved changes).
3. `npx clasp version "short description"` → creates an immutable version.
4. **Bump the active deployment** via script.google.com → לפריסה → ניהול
   אפשרות פריסות → עריכה → choose the new version → לפריסה. Drive this with
   the chrome-devtools MCP. The URL never changes.
5. Wait ~60s for propagation, then live-test with `?cb=<anything>` cache buster.

## NEVER
- `clasp redeploy` or "New deployment" — creates a new deployment ID and kills
  the public exec URL (all guide links die).
- Multiple active web-app deployments — exactly ONE active deployment.
- Raw `clasp pull` then push without reviewing — can resurrect stale remote
  edits; prefer local-first.

## Config facts
- `appsscript.json`: `webapp.executeAs: USER_DEPLOYING`, `access: ANYONE`,
  timezone `Asia/Jerusalem`, V8. No oauthScopes overrides (scopes auto-derived;
  adding one would force every user to re-authorize).
- Deployment dialog must always show: לבצע בתור **עצמי**, גישה **כל מי שיש לו
  חשבון Google**.
- Executions log (הפעלות tab) is the first place to look when users report
  errors — read failures vs successes to see if it's permissions vs logic.
