# memory/ — project knowledge base

Everything an agent (or human) needs to work on this project without re-reading
the whole history. Split into **long-term** (rarely changes) and **short-term**
(updated every session).

## File map

| File | Term | What's inside |
|---|---|---|
| `project.md` | long | What the app is, users, stack, file structure, access model |
| `data-model.md` | long | Spreadsheet tabs, Responses columns, keys, date rules |
| `export.md` | long | Monthly export feature: rules, mapping, XLSX format, template pipeline |
| `deployment.md` | long | How deploying works, env/IDs locations, propagation |
| `workflows.md` | long | Step-by-step recipes for common tasks |
| `pitfalls.md` | long | Known traps (scriptlets, load order, md-select, XLSX schema, …) |
| `decisions.md` | long | Dated decision log — why things are the way they are |
| `current-state.md` | SHORT | What's live right now, pending items, open issues — **update each session** |

## Write protocol

- End of each working session → update `current-state.md` (live version, what
  changed, what's pending) and append to `decisions.md` if a product decision
  was made.
- Learned a new trap → add it to `pitfalls.md` immediately.
- New recurring task → add a recipe to `workflows.md`.
- **Never** put the spreadsheet ID, exec URL, or any secret in these files —
  they are committed to git. Point to where the value lives instead
  (`.clasp.json`, Script Properties, the deployment dialog).

## Language

Written in English with Hebrew domain terms inline (UI labels, sheet/column
names) — keep that convention.
