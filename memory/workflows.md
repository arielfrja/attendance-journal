# Workflows — step-by-step recipes (long-term)

## Deploy a code change
See `deployment.md`. Short: check syntax → `clasp push --force` →
`clasp version "desc"` → UI bump via chrome-devtools → wait 60s → live test.

## Change the gate (admin) password
1. Edit `GATE_PASSWORD` in `Index.html`.
2. Deploy (full flow above). Users who saved the old password in the browser
   must update it via the password manager.

## Update export reference data (symbols, guides, topics, headers)
1. Edit `ImportExample.xlsx` (it is the source of truth).
2. `python tools/gen_export_template.py` (regenerates `ExportTemplate.gs`).
3. Deploy.

## Change export mapping/rules
Edit `collectMonthRows_` / `exportMonthXlsx` in `Code.gs` (see `export.md` for
current rules). Verify locally first by porting the XML generation to a python
script and opening the result with openpyxl — much faster than a deploy cycle.

## Add a guide
Add rows to the base schedule tab (columns per `data-model.md`). The guide
appears in the admin dropdown automatically; send them a personal link
`/exec?g=<base64(UTF-8 name)>` (the admin UI shows the link with a copy button
once a guide is selected).

## Safe live testing
- Fresh tab + `?cb=<n>` to bypass caching; gate password to enter admin mode.
- Prefer read-only checks (snapshot, download export — no writes).
- Testing writes: pick a guide/day, use obvious test values, then delete the
  created rows (admin delete) and verify the sheet is clean.
- Verify exported xlsx locally: openpyxl + `zipfile.testzip` + compare to
  `ImportExample.xlsx`.

## Diagnose "save failed" reports
1. Executions log (הפעלות) — which function failed, for whom.
2. If `saveAllReports` fails while reads succeed → almost always the deployer
   lost **Editor** on the spreadsheet (check the "צפייה בלבד" chip / Drive
   `capabilities.canEdit`); ask `<spreadsheet-owner-email>` to restore.

## Browser automation setup
- Chrome must run with `--remote-debugging-port=9222` (default profile — never
  `--user-data-dir`).
- Chrome ≥155: DevTools HTTP endpoints return 404 (removed); the WS endpoint
  from `DevToolsActivePort` still works — the MCP handles it, but sometimes
  needs its own restart after Chrome restarts.
- In the app: after every click that re-renders, re-take the snapshot — uids
  go stale; dialogs (md-dialog) appear in a11y snapshots as modal dialogs with
  their own uid space.
