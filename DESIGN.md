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
  display: { family: "Inter Tight", weight: 300, size: "clamp(3rem, 7vw, 5.5rem)", lineHeight: 1.0, tracking: "-0.035em" }
  h1: { family: "Inter Tight", weight: 400, size: "clamp(2.25rem, 4.5vw, 3.25rem)", lineHeight: 1.05, tracking: "-0.03em" }
  h2: { family: "Inter Tight", weight: 500, size: "1.5rem", lineHeight: 1.2, tracking: "-0.02em" }
  h3: { family: "Inter Tight", weight: 600, size: "1.0625rem", lineHeight: 1.35 }
  body: { family: "Inter Tight", weight: 400, size: "1rem", lineHeight: 1.6 }
  small: { family: "Inter Tight", weight: 400, size: "0.875rem", lineHeight: 1.55 }
  code: { family: "IBM Plex Mono", weight: 400, size: "0.8125rem", lineHeight: 1.65 }
rounded: { code: "8px", control: "6px", pill: "999px" }
spacing: [4, 8, 12, 16, 24, 32, 48, 64, 96]
components:
  topbar: { background: "{colors.canvas}", borderBottom: "1px solid {colors.hairline}" }
  code-block: { background: "{colors.code-bg}", color: "{colors.code-ink}", radius: "{rounded.code}" }
  method-badge: { font: "{typography.code}", note: "accent family only, encodes HTTP method" }
---

# tickwork docs design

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
button fill in the modern skin. Semantic colours (ok, warn, danger) appear
only on the status page and in response codes. Variants remap the same token
names: terminal is phosphor green on near black, retro OS is the Win95
system palette with bevels, brutalist is pure black and white with safety
orange. Those three are deliberate genre skins and exempt from the default
restraint, but contrast and focus rules still hold in all four.

## Typography
Inter Tight for everything readable, IBM Plex Mono for code and data only.
Display weight is 300 and stays there: resist 700. Headings tighten tracking
as they grow. Body measure caps at 68ch. Tabular numerals in tables and
status figures. Terminal variant sets the mono face everywhere, because
there the mono is the content. Brutalist swaps display to Archivo 900
uppercase with Space Mono labels.

## Layout
Three columns on wide screens: docs nav (15rem), reading column (max 46rem),
on-this-page rail (12.5rem) with scroll-spy. Below 1100px the rail drops.
Below 820px the nav becomes a drawer behind a menu button. Whitespace comes
from gaps and hairlines, not cards: index entries are hairline rows, not
boxes. One radius geometry per skin, stated above and zeroed in the genre
skins.

## Elevation and depth
Hairlines and a surface ladder. No shadows in the modern skin except the
search dialog. Retro uses bevel borders, brutalist uses hard offset shadows,
both as genre signals.

## Shapes
8px code blocks, 6px controls, pills only for method badges and the status
dot label. Genre skins: radius 0 throughout.

## Components
Rolling-clone nav links (label duplicated in a clipped box, rolls on hover,
gated to hover-capable pointers). Code blocks with language tabs (curl,
JavaScript, Python), copy button with a width-locked Copied state, and
hand-rolled syntax highlighting. Search dialog on Cmd/Ctrl+K or slash, with
arrow-key navigation. Version switcher (v2 current, v1 legacy) that swaps
real content differences, not just labels. Variant switcher and dark/light
toggle persist in localStorage; first visit respects prefers-color-scheme.

## Do's and don'ts
Do: keep colour inside code and data, keep headings sentence case, put each
number in the sentence it proves, label fictional data.
Don't: gradient text, glow, glass panels, icon-tile card grids, stat strips,
kicker labels above headings, emoji icons, arrows after every link, bounce
easing, smooth-scroll hijacking (docs keep native scroll and anchors).

## Responsive behavior
Tested widths 320, 390, 768, 1024, 1440. Tables scroll inside their own
wrapper. Code blocks scroll horizontally, never the page. Touch targets are
at least 44px in the drawer and topbar controls.

## Motion
Two easings: house cubic-bezier(.25,.74,.22,.99) for theme cross-fades and
nav rolls, expo cubic-bezier(.16,1,.3,1) for the search dialog and drawer.
Product pace: 120 to 220ms for state changes. Transform and opacity only.
Reduced motion removes rolls, slides and the blinking terminal cursor, and
keeps colour feedback.

## Known gaps
Search index is hand-maintained in js/app.js. The mock request runner on the
reference page returns canned responses; it does not call a network. Status
history bars are generated from a fixed fictional dataset.
