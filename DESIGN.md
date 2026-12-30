---
name: tickwork-manual
description: A printed reference manual that happens to be searchable. One style, paper and ink, IBM Plex superfamily, amber highlighter.
colors:
  paper: "#fcfcfa"
  ink: "#17181c"
  listing: "#f2f1ec"
  amber: "#f2c230"
  amber-deep: "#8a5a00"
  ok: "#176b3a"
  warn: "#8a5a00"
  danger: "#b3261e"
  dark-paper: "#101114"
  dark-ink: "#eceae4"
  dark-listing: "#17181d"
typography:
  chapter: { family: "IBM Plex Sans", weight: 600, size: "clamp(1.9rem,4vw,2.5rem)" }
  folio: { family: "IBM Plex Mono", weight: 500, size: "clamp(2.75rem,6vw,4.25rem)" }
  section: { family: "IBM Plex Sans", weight: 600, size: "1.25rem" }
  prose: { family: "IBM Plex Serif", weight: 400, size: "1.0625rem", lineHeight: 1.65 }
  code: { family: "IBM Plex Mono", weight: 400, size: "0.8125rem", lineHeight: 1.65 }
rounded: { all: "0" }
---

# tickwork reference manual design (v2)

## Overview
One committed style: a printed technical manual that happens to be searchable.
No hero, no skins, no label layer. Every piece of furniture carries information:
section numbers other pages cite ("see §3.4"), a running head, contents with
dotted leaders, numbered listings, a revision record, service bulletins, an
errata slip, and Ctrl+K as the back-of-book index. Dark mode is the same manual
under other lighting, not an inversion.

Chapters: 1 Introduction (front matter: cover, bibliographic table, contents,
then §1.1 with code), 2 Quickstart (numbered procedure, "Result:" lines,
tick-off checkboxes), 3 API reference (manual entries: synopsis, field ledger,
numbered listing, worked example in §3.4), 4 Revision history (record table,
then entries; Added/Fixed lead the sentence), 5 Service bulletins (current
bulletin, component ledgers, incident log). 404 is an errata slip.

## Colour
Paper `#fcfcfa`, ink `#17181c`, alpha-derived muted ink and hairlines, listing
tint `#f2f1ec`. Dark: ground `#101114`, text `#eceae4`, listing `#17181d`.
Amber `#f2c230` is the reader's highlighter. Its jobs, exhaustively: search-match
highlighting, current-section marker in contents, text selection, focus
underline, link-hover underline, today's tick on status strips, ticked
quickstart checkbox. Never body text on paper (deep amber `#8a5a00` is the
text-safe form, for POST and code numbers), never a button fill, never a
background field. Semantic ok/warn/danger stay in status states, the incident
log, and method words. Syntax: keys/keywords by weight, strings ok-green,
numbers deep amber, comments faint italic.

## Typography
IBM Plex superfamily: Sans for titles, contents, tables, UI; Serif for prose
only (1.0625rem/1.65, ≤68ch); Mono for code, synopses, folios, running head,
contents numbers, tabular data. No display weight, no hero type.

## Layout
Running head (one ruled mono strip, sticky): title, current chapter, search
prompt, edition selector, light/dark. Below: contents (15.5rem, dotted leaders,
scroll-spy marker) | text (42rem) + margin (12.5rem) for cross-references,
version notes and warnings. Home and 404 drop the contents column on desktop;
on mobile contents is a full-screen contents page and margin notes fold inline
with a left rule. Field ledgers restack at 390px; listings scroll inside their
rules; the page never scrolls sideways. Radius 0, hairlines, no shadows/cards.

## Motion
Native scroll, instant anchors, no reveal-on-scroll. Index panel, tab underline,
copy/runner feedback are text-or-underline changes. Reduced motion: all off.

## Do / don't
Do: cite section numbers, number listings, warnings in the margin, fictional-data
note once in the colophon, "required" as a word in the ledger (absence = optional).
Don't: heroes, ledes, eyebrows, pills/badges/tags, callout boxes, pager cards,
rolling nav, rounded code cards, teal, variant skins.
