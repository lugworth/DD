# Surface Tension

A **ripple tank**. Tap the water to make waves, draw walls, slits and shallow
lenses, place wave sources — and watch the words on the pool floor bend through
the moving surface, with caustics and highlights.

Rebuilt in v2.0 on the shared studio kit (`tools/shared/studio.css` + `studio.js`).
Open `index.html` in a browser — no build step, no dependencies.

## How it works

The surface is a height field updated with the 2-D wave equation (leapfrog on two
buffers): `next = (2·h − prev + c²·speed²·∇²h) · damping`. Walls pin the height to
zero, so waves reflect; lenses lower the local wave speed, so waves slow and bend;
**Open sea** edges absorb in a sponge layer, **Tank walls** reflect. Point sources
drive a cell with a sine; line sources drive a whole segment, making plane waves —
enough for double-slit interference and focusing lenses.

Rendering samples the floor (pattern + your words) at an offset set by the
surface slope (refraction), brightens it where the surface curvature focuses
light (caustics), adds a highlight from a moving light, and tints it with water.

## Tools

Drop (tap: drop · drag: wake) · Source (tap: point · drag: line) · Wall · Lens ·
Erase (also right-click). Undo, Calm and Clear in the rack.

## Rack

Floor text · Presets (Pool, Double slit, Lens, Rain, Harbour, Interference, Still
water, Lava lamp) · Evolve (water, light, floor, walls & sources) · Water (speed,
calm, rain, drops, source rate and strength, edges) · Light (refraction, caustics,
highlights, light angle, tint) · Floor (seven palettes, six patterns, text size,
tank resolution) · Library · Export (PNG ×2 / ×4, GIF, MP4, settings code).

## Keys

Space play/pause · 1–5 tools · K calm · Z undo · X clear walls and sources · R rain on/off ·
M / ⇧M mutate / wild · B breed · V evolve · , . trail · E PNG · F full screen.
