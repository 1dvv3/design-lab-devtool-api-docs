# tickwork docs (design lab: devtool-api-docs)

Documentation site for **tickwork**, a fictional scheduling and queue API.
Restored to the v1 modern docs style per Daksh's verdict (31 Dec 2026): he
liked the old version's default modern style way more than the v2 redesign, so
the site is back to v1 with modern committed as the one style. The v1 variant
switcher and its terminal / retro OS / brutalist skins are removed. All keys,
jobs, incidents and the base URL are sample data; nothing calls a network.

## Pages

- `index.html` — docs home: one-request intro, how delivery works, endpoint index
- `quickstart.html` — API key to delivered webhook in five steps
- `reference.html` — auth, idempotency, pagination, rate limits, eight endpoints
  with parameter tables and responses, error catalogue, mock request runner
- `changelog.html` — releases v1.4.0 to v2.4.0, including the v1 to v2 migration
- `status.html` — component uptime bars (90 days) and incident history
- `404.html` — designed not-found page

## Style

One style: **modern docs** — monochrome, hairlines, huge light display type.
Accent teal is quarantined to code, method badges and status. Dark/light
toggle in the top bar; first visit respects `prefers-color-scheme`; choices
persist in `localStorage`.

## Interactions

- Client-side search over a 95-entry structured index (pages, endpoints,
  fields, headers, error codes, concepts, releases): `Ctrl/Cmd+K` or `/`,
  fuzzy ranking, grouped results with snippets and match highlighting,
  recents, wrap-around arrow keys, combobox ARIA. A sheet on mobile.
- Code tabs (curl / JavaScript / Python) synced across the page and persisted,
  sliding indicator, arrow/Home/End tab navigation.
- Copy buttons with clipboard API plus textarea fallback, check morph and
  an aria-live announcement. Key lines carry a subtle wash.
- Version switcher (v2 current / v1 legacy) that swaps real content: field
  names, request examples, feature availability notes.
- Heading anchors copy the deep link; arrival flashes the target. Scroll-spy
  rail with a gliding indicator that never goes blank mid-page.
- Mobile drawer: 44px rows, drag-to-close with flick and rubber-band,
  focus trap, burger morphs to a close icon. One-row 56px mobile topbar.
- Hand-rolled syntax highlighting, no library; URLs are never comment-dimmed.
- Mock runner on the reference page returns canned 201 and 422 responses
  with a reset; no request leaves the page.
- Status bars and percentages come from one fixed fictional dataset, so they
  cannot contradict each other; degraded/outage also encoded by bar height,
  with date tooltips and keyboard day navigation.
- Keyboard: `?` shortcuts dialog, `[`/`]` previous/next page, `g` chords.
- Quickstart steps can be ticked off; progress persists.

## Techniques borrowed (playbook)

- Signature: degirum monochrome restraint. No shader hero; typography, spec
  rows and code samples do the work, colour lives in data only.
- Underline-sweep nav links, hairline spec tables, named easing tokens
  (`--ease-house`, `--ease-expo`), product-pace motion, native scroll for docs.
- Anti-slop rules: no card grids, no stat strips, no gradient text, no glow,
  no kicker labels, no banned hype copy, no em dashes.

## Run it

No build step. Open `index.html` directly, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

Relative paths throughout, so it works from `file://` and from a GitHub Pages
project subpath. Only external dependency is Google Fonts (Inter Tight, IBM
Plex Mono); the site stays readable if fonts fail.
