---
name: tickwork-docs
description: Monochrome docs for a fictional scheduling and queue API. Accent colour is quarantined to code, data and status. Typography does the work.
colors:
  canvas: "#fafaf9"
  surface: "#f1f1f0"
  surface-2: "#e8e8e6"
  ink: "#141414"
  ink-muted: "#55554f"
  hairline: "#dededb"
  hairline-strong: "#c6c6c1"
  code-bg: "#101114"
  code-ink: "#e8e8ea"
  accent: "#2f7d8a"
  accent-bright: "#57b7c4"
  ok: "#1e7d46"
  warn: "#9a6a00"
  danger: "#b3261e"
  dark-canvas: "#0b0c0e"
  dark-surface: "#121317"
  dark-ink: "#f2f2f0"
  dark-muted: "#a6a6a0"
  dark-hairline: "#26272d"
typography:
  display: { family: "Inter Tight", weight: 300, size: "clamp(2.9rem, 5.6vw, 5rem)", lineHeight: 0.98, tracking: "-0.04em" }
  h1: { family: "Inter Tight", weight: 400, size: "clamp(2.5rem, 4.5vw, 3.5rem)", lineHeight: 1.02, tracking: "-0.035em" }
  h2: { family: "Inter Tight", weight: 500, size: "1.625rem", lineHeight: 1.2, tracking: "-0.025em" }
  h3: { family: "Inter Tight", weight: 600, size: "1.125rem", lineHeight: 1.35 }
  body: { family: "Inter Tight", weight: 400, size: "1rem", lineHeight: 1.65 }
  small: { family: "Inter Tight", weight: 400, size: "0.875rem", lineHeight: 1.55 }
  code: { family: "IBM Plex Mono", weight: 400, size: "0.84375rem", lineHeight: 1.7 }
rounded: { code: "8px", control: "6px", pill: "999px" }
spacing: [4, 8, 12, 16, 24, 32, 48, 64, 96]
components:
  topbar: { background: "{colors.canvas}", borderBottom: "1px solid {colors.hairline}" }
  code-block: { background: "{colors.code-bg}", color: "{colors.code-ink}", radius: "{rounded.code}" }
  method-badge: { font: "{typography.code}", note: "accent family only, encodes HTTP method" }
---

# tickwork docs design

Restored to the v1 modern docs style per Daksh's verdict (31 Dec 2026), with
modern committed as the one style; the v1 terminal / retro OS / brutalist
variant skins and their switcher are removed.

## Overview
Operate/Read mode. A developer arrives with a job to schedule or an error to
decode, so the page starts inside the task: endpoint index, code, tables.
Signature move, from the playbook assignment: degirum monochrome restraint.
No shader hero, no gradient, no illustration. A huge light headline, hairline
spec rows, and code samples carry the whole page. Sample data is fictional
and labelled as a demo where it could be mistaken for live data.

## Colors
One neutral ladder plus one muted teal. The accent has exactly three jobs:
syntax highlighting inside code blocks, HTTP method and status encoding, and
the focus ring. It is never a section background, never body text, never a
button fill. Semantic colours (ok, warn, danger) appear only on the status
page and in response codes. Dark mode remaps the same token names to a near
black canvas with the accent brightened for contrast.

## Typography
Inter Tight for everything readable, IBM Plex Mono for code and data only.
Display weight is 300 and stays there: resist 700. Headings tighten tracking
as they grow. Body measure caps at 68ch. Tabular numerals in tables and
status figures.

## Layout
Three columns on wide screens: docs nav (15rem), reading column, on-this-page
rail (13rem) with scroll-spy. Prose caps at a 46rem measure; code, tables,
index rows and components share one wider 52rem edge, left-aligned with the
prose, so wide things are wide on purpose. Below 1180px the rail drops.
Below 820px the nav becomes a drawer behind a menu button and the topbar
collapses to one 56px row (burger, brand, search icon, short version select,
theme icon). Whitespace comes from gaps and hairlines, not cards: index
entries and the pager are hairline rows, not boxes. One radius geometry
throughout, stated above.

## Elevation and depth
Hairlines and a surface ladder. No shadows except the search dialog.

## Shapes
8px code blocks, 6px controls, pills only for method badges and the status
dot label.

## Components
Topnav links with a 1px underline sweep on hover/current; labels stay
readable at all times. No version pill next to the wordmark: the version
select is the one version signal. Code blocks with language tabs (curl,
JavaScript, Python), copy button with a width-locked Copied state, and
hand-rolled syntax highlighting. Search dialog on Cmd/Ctrl+K or slash, with
arrow-key navigation. Version switcher (v2 current, v1 legacy) that swaps
real content differences, not just labels. Dark/light toggle persists in
localStorage; first visit respects prefers-color-scheme.

## Do's and don'ts
Do: keep colour inside code and data, keep headings sentence case, put each
number in the sentence it proves, label fictional data.
Don't: gradient text, glow, glass panels, icon-tile card grids, stat strips,
kicker labels above headings, emoji icons, arrows after every link, bounce
easing, smooth-scroll hijacking (docs keep native scroll and anchors).

## Responsive behavior
Tested widths 320, 390, 768, 1024, 1440. Below 640px tables restack into
rows (field + type, then description; incidents keep duration visible) —
they never squeeze or scroll sideways. Code blocks scroll horizontally,
never the page. Drawer rows and mobile topbar controls are at least 44px.
The closed drawer paints no shadow.

## Motion
Two easings: house cubic-bezier(.25,.74,.22,.99) for theme cross-fades and
underline sweeps, expo cubic-bezier(.16,1,.3,1) for the search dialog and
drawer. Product pace: 120 to 220ms for state changes. Transform and opacity
only. The delivery diagram's retry dash drifts at 6s; reduced motion stops
it and every slide, and keeps colour feedback.

## Known gaps
Search index is hand-maintained in js/app.js. The mock request runner on the
reference page returns canned responses; it does not call a network. Status
history bars are generated from a fixed fictional dataset, with degraded and
outage days also encoded by bar height so state never relies on colour alone.
Syntax comment colour is #8a8d96 (5.69:1 on the light code background,
5.60:1 on dark); all syntax colours pass 4.5:1 in both modes.
