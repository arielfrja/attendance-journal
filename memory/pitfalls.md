# Pitfalls — known traps (long-term)

Each of these caused a real bug in this project. Read before touching code.

## Apps Script template scriptlets (Index.html)
- `<?= ?>` **HTML-escapes** output — `JSON.stringify('')` became the 2-char
  string `'""'` (truthy!) and silently disabled the password gate. Use
  **force-print `<?!= ?>`** for JS literals.
- NEVER write `<?` or `?>` anywhere inside JS strings or comments (e.g. in a
  comment explaining the syntax!) — the template parser breaks the whole app
  with `SyntaxError` at line 97 of "Code". Describe the syntax in words instead.

## Apps Script file load order
Files evaluate **alphabetically** (Code.gs before ExportTemplate.gs). A
top-level `var X = ... EXPORT_SHEET1_NAME ...` in Code.gs bakes `undefined`
into X. Lesson: **build cross-file constants inside functions** (see
`xlsxWorkbookXml_()`).

## XLSX (hand-built) schema strictness
Excel offers "repair" (קובץ שגוי) on schema violations that openpyxl tolerates:
- `<font>` children must be ELEMENTS: `<sz val="11"/>`, `<name val="..."/>` —
  NOT attributes (`<font sz="11">` is invalid).
- `<b/>` must come before `<sz/>` inside `<font>`.
- Empty `name=""` on `<sheet>` triggers repair — this came from the load-order
  bug above.
- `<t>` needs `xml:space="preserve"` to keep spaces.
- Entity constants must be written by concatenation (`'&' + 'amp;'`) — writing
  them literally gets mangled by editing tools.

## md-select (Material Web)
- Setting `.value` right after appending options does NOT stick (options
  register async). Set it in `setTimeout(..., ~60ms)` (see
  `populateExportPicker_`).
- The `selected` attribute on `md-select-option` does not reliably preselect.

## UI automation
- Uids go stale after any re-render — re-snapshot between clicks; loops must
  re-find uids every iteration.
- `wait_for` matches hidden nodes too — confirm the element is VISIBLE in the
  snapshot, not just present (the gate hid mid-flow once and confused us).
- The app runs in nested cross-origin iframes — `evaluate_script` cannot reach
  the app DOM; use a11y snapshots. `sessionStorage` unlock survives reloads in
  the same tab but not Chrome restarts.

## Chrome DevTools (v155+)
- HTTP JSON endpoints (`/json/version` etc.) return 404 — removed upstream.
  WS endpoint from `DevToolsActivePort` still works.
- After Chrome or MCP restarts, `list_pages` may time out twice before
  reconnecting — retry.

## Data quirk
- Users sometimes type free text into the class field (e.g. "היתה פאשלה
  וכבר נכנסו אליהם") — it flows into exports verbatim (no warnings, by
  decision). Fix in the source data, not in code.

## Spreadsheet permissions
- Deployer must be **Editor** (owner is `<spreadsheet-owner-email>`). Losing Editor
  = saves fail with "אין לך הרשאה לגשת למסמך המבוקש" while reads still work.
  This looked like a code bug but was a Drive permission change.
