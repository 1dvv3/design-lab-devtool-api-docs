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

- Client-side search over a hand-maintained index: `Ctrl/Cmd+K` or `/`,
  arrow keys, Enter to open, ranked by title then keyword match.
- Code tabs (curl / JavaScript / Python) synced across the page and persisted,
  with arrow-key tab navigation.
- Copy buttons with clipboard API plus textarea fallback and Copied feedback.
- Version switcher (v2 current / v1 legacy) that swaps real content: field
  names, request examples, feature availability notes.
- Anchor links on headings, scroll-spy on-this-page rail, mobile docs drawer.
- Hand-rolled syntax highlighting, no library.
- Mock "Send test request" on the reference page returns a canned 201.
- Status uptime bars generated from a fixed fictional dataset.

## Techniques borrowed (playbook)

- Signature: degirum monochrome restraint. No shader hero; typography, spec
  rows and code samples do the work, colour lives in data only.
- Rolling-clone nav links, hairline spec tables, named easing tokens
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
