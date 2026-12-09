# Overprint

A **riso poster composer**. Drop type, shapes and photos onto up to four spot-ink
plates, arrange them by hand, then *pull a print*: every plate is screened into
halftone, nudged out of register and multiplied onto the paper like a real
risograph run.

Rebuilt in v2.0 on the shared studio kit (`tools/shared/studio.css` +
`studio.js`). Open `index.html` in a browser — no build step, no dependencies.

## How it works

The poster is a list of **blocks** — text, rectangle, circle, triangle, ring,
half-disc, stripes, dots, star, fade and image — each sitting on one plate with
its own tint, size and rotation. Units are poster units (1000 wide; the height
follows the format: A-series, square, 4:5, landscape, 9:16 story).

Two renderers share the same blocks:

- **Proof** — each plate drawn in flat ink, offset by its misregistration and
  multiplied onto the paper. Fast, used while you drag.
- **Print** — each plate's *coverage* is rasterised, then screened per pixel at
  the classic angles (15°, 75°, 0°, 45°) as dots, lines, grain or solid, with
  ink grain, paper tooth and density. It re-renders a moment after you stop.

**Pull** (space) re-rolls the misregistration seed, so every pull is a
slightly different print. An uploaded photo is turned into a greyscale coverage
map (dark = ink) with a contrast control, so it halftones like any other block.

## Direct interaction

| Action | How |
|---|---|
| Select | click a block |
| Move | drag it (arrow keys nudge, ⇧ ×10) |
| Resize | drag a corner square (⇧ keeps the proportions) |
| Rotate | drag the dot above the block (⇧ snaps to 15°) |
| Plate, tint, text, face | the Block section of the rack |
| Order, copy, delete | ▲ Front, ▼ Back, ⧉ Copy, ✕ (Delete key) |

## Rack

| Section | Controls |
|---|---|
| Add | eleven block kinds, image upload, ✣ Compose (a random poster), undo, clear |
| Block | plate chips, text and typeface, tint, rotation, width, height, the kind's own control (stripes, dots, points, angle, contrast…) |
| Inks & paper | an ink per plate from 18 riso inks, eight papers, format |
| Press | screen (dots, lines, grain, solid), screen size, misregistration, ink density, ink grain, paper tooth, crop marks and colour bar |
| Presets | Gig poster, Swiss grid, Bauhaus, Halftone sun, Zine cover, Stack, Moiré |
| Evolve | mutate, wild, breed, auto-evolve, what mutation may change (inks, press, layout), variant trail |
| Library | named looks saved in the browser; export / import as JSON |
| Export | print PNG ×2 / ×4, SVG (proof, vector, multiply-blended plates), plate separations sheet, settings code |

## Keys

| Key | Action |
|---|---|
| Space | pull a new print |
| P | print / proof view |
| N | compose a new poster |
| D | duplicate the block |
| Delete / Backspace | remove the block |
| Arrows | nudge (⇧ ×10) |
| Z | undo |
| M / ⇧M | mutate / wild mutation |
| B | breed with a preset, saved look or earlier variant |
| V | auto-evolve on a timer |
| , / . | step back / forward through the variant trail |
| E | export PNG |
| F | full screen |
