# tickwork reference manual (design lab: devtool-api-docs)

Documentation for **tickwork**, a fictional scheduling and queue API, set as a
single numbered reference manual (Design Lab v2, one committed style — the v1
skins are gone; v1 is preserved as the `v1` git tag). All keys, jobs, incidents
and the base URL are sample data; nothing calls a network.

## Chapters

- `index.html` — Chapter 1, Introduction: cover, bibliographic table, contents
  with dotted leaders, §1.1 first job, §1.3 endpoint ledger, §1.4 guarantees
- `quickstart.html` — Chapter 2, a numbered procedure with "Result:" lines
  and tick-off checkboxes
- `reference.html` — Chapter 3, manual entries §3.1–§3.12 (synopsis, field
  ledger, numbered listings, worked-example runner in §3.4, error ledger)
- `changelog.html` — Chapter 4, revision record table + entries v1.4.0–v2.4.0
- `status.html` — Chapter 5, service bulletins: current bulletin, 90-day
  component strips, incident log
- `404.html` — errata slip

## The one style

Printed reference manual: paper and ink, IBM Plex Sans/Serif/Mono, amber
highlighter accent with an exhaustive job list (see `DESIGN.md`), running head
instead of a topbar, contents column + margin cross-references instead of a
TOC rail, square-ruled listings and ledgers. Dark mode is the same manual
under other lighting. No hero, no pills/badges/tags, no variant switcher.

## Interactions (hooks for `js/app.js`)

- Ctrl/Cmd+K or `/` opens the index (back-of-book search dialog,
  `#search-dialog`, listbox results, amber `<mark>` matches).
- Code tabs (`[data-tabs]`, curl/JavaScript/Python) synced + persisted;
  copy buttons (`.copy-btn`) with `#copy-live` announcements.
- Edition selector (`[data-edition-select]`, v2/v1) swaps real field names
  via `.v1only`/`.v2only`; light/dark (`[data-mode-toggle]`) persisted,
  respects `prefers-color-scheme`, pre-paint script prevents flash.
- Scroll-spy marker on contents anchors (`[data-spy]`), heading anchors
  (`h2/h3[data-section]`), mobile contents page (`#burger`, `body.nav-open`).
- Mock runner in §3.4 (`#run-request`, `#run-request-422`, `#run-reset`,
  `#run-output`, `#run-status`): canned 201 and 422, labelled simulated.
- Status day ticks (`[data-uptime]`) with `[data-tick-readout]`; quickstart
  tick-off (`[data-progress]`).
- No-JS: contents navigates everything, all code panels show stacked,
  v2 edition shown, status summaries in text.

## Run it

No build step. Open `index.html`, or serve the folder
(`python3 -m http.server 8000`). Relative paths; works from `file://` and a
GitHub Pages subpath. Only external dependency is Google Fonts (IBM Plex
Sans/Serif/Mono, free/OFL); readable if fonts fail.
