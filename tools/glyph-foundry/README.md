# Glyph Foundry

A **skeleton type designer**. Every glyph is a handful of strokes on a grid —
its bones. Draw or drag those bones, then dress the whole alphabet in a pen:
monoline, broad nib, brush, pixel, dots, prism lines or stencil, with outline,
inline, shadow and glow on top. Invent whole scripts, mutate and breed them,
and set your own text.

Rebuilt in v2.0 on the shared studio kit (`tools/shared/studio.css` +
`studio.js`). Open `index.html` in a browser — no build step, no dependencies.

## How it works

Units: cap height 6, baseline at y = 6, descender to 7.5. A stroke is a list
of points and a kind — **L** (straight, with optional corner rounding),
**C** (a smooth centripetal Catmull–Rom curve through the points) or **O**
(a closed loop). A one-point stroke is a dot. The built-in Latin skeletons
cover A–Z, 0–9 and `. , ! ? - : ' / & + ( )`; lower case falls back to caps.

Rendering, per glyph: the skeleton is jittered (hand jitter), widened, slanted,
sampled into polylines and inked by the pen:

| Pen | Mark |
|---|---|
| Mono | one stroke; terminals round, flat, square, slab serif or ball |
| Broad nib | a flat nib swept at an angle — thick and thin by direction; contrast sets the hairline |
| Brush | tapered at both ends, thinner along the nib angle |
| Pixel | the stroke rasterised onto a shared cell grid |
| Dots | beads spaced along the stroke |
| Prism | two to seven parallel lines |
| Stencil | monoline cut by regular bridges |

Effects work on each text block as a layer: **outline** and **inline** erode
the ink (canvas compositing; `feMorphology` in the SVG), **shadow** drops or
extrudes a copy, **glow** blurs the ink in its own colour.

Glyphs you change are stored as compact strings (`L0,6 2,0 4,6|L.7,4 3.3,4`),
so the settings code carries the whole font.

## Views and direct interaction

| View | What you do there |
|---|---|
| Specimen | name line, headline (the first line of your text), the full character set and a pangram — click any glyph to edit it |
| Type | your text, wrapped and fitted; click a glyph to edit it |
| Edit | the glyph on its grid with cap, mid, base and descender lines, a proof string and the clickable character set |

Editor tools: **Line**, **Curve** and **Loop** click out points on the
half-grid (⇧ for the quarter-grid; press and drag to place a point exactly);
double-click, Enter or ✓ Finish ends the stroke, clicking the first point closes
a loop. **Move** drags a point, or a whole stroke when you grab its line.
**Erase** removes a stroke; right-click deletes a single point. Reset, Invent
and Mirror act on the current glyph.

## Rack

| Section | Controls |
|---|---|
| Glyph | glyph picker, tools, finish, undo, clear, reset, invent, mirror |
| Text | your text — first line heads the specimen |
| Alphabet | invent a whole script (Asemic, Runic, Circuit, Loops) or go back to Latin |
| Presets | Grotesk, Chancery, Didone, Pixel 8, Neon tube, Prism 70s, Stencil, Dot matrix, Brush, Slab inline, Asemic, Runes, Circuit, Loops |
| Evolve | mutate, wild, breed, auto-evolve; mutation may change pen, skeleton, effects, setting and the glyphs themselves |
| Pen · Skeleton · Effects · Setting | every parameter above, plus palette, size, tracking, leading, and motion (still, write on, boil, breathe) |
| Library / Export | saved looks; PNG ×2 / ×4, SVG, GIF, MP4, settings code |

## Keys

| Key | Action |
|---|---|
| 1 / 2 / 3 | specimen / type / edit |
| ← / → | previous / next glyph |
| Enter | finish the stroke |
| Delete / Backspace | remove the glyph's last stroke (edit view) |
| Z | undo |
| X | clear the glyph |
| I | invent this glyph |
| N | invent a whole alphabet |
| Space | play / pause the motion |
| M / ⇧M | mutate / wild mutation |
| B | breed |
| V | auto-evolve |
| , / . | variant trail |
| E | export PNG |
| F | full screen |
