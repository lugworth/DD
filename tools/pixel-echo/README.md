# Pixel Echo

A **feedback-loop painter**. Paint into the loop — every few frames the whole
picture is redrawn zoomed, turned, swirled or shifted, so each mark leaves a trail
of echoes, and every echo steps one colour along a ramp.

Rebuilt in v2.0 on the shared studio kit (`tools/shared/studio.css` + `studio.js`).
Open `index.html` in a browser — no build step, no dependencies.

## How it works

Each cell of a low-resolution grid holds an age (0 = empty). Every echo step,
each cell looks up where it came from under the inverse of the feedback
transform (zoom, turn, swirl, drift, ripple, optional symmetry fold), copies that
age and adds one. Age picks the colour from the ramp; past **Echo life** the
cell goes dark (or, with **Cycle colours**, the ramp repeats). **Echo every**
sets how many frames pass between steps — 1 smears continuously, higher values
give distinct stacked copies. **Hold thin lines** lets one-pixel lines survive turning.

## Tools

Pen · Spray · Ring stamp · Text stamp · **Emitter** (press the centre, drag the
radius; paths: orbit, Lissajous, bounce, wander, spiral, fountain) · **Anchor**
(the point everything zooms and turns about) · Erase. Right-click removes an emitter.

## Rack

Presets (Stack, Tunnel, Spiral, Droste, Kaleido, Smear, Whirlpool, Rain, Game Boy,
Ripple, Bloom) · Evolve (mutate, wild, breed, auto-evolve; feedback, colour,
pixels, emitters) · Feedback · Colour (ten ramps) · Pixels (grid, square / gap /
round / scanline, speed) · Library · Export (PNG ×2 / ×4, GIF, MP4, settings code).

## Keys

Space play/pause · 1–7 tools · Z remove last emitter · X clear · N scatter emitters ·
M / ⇧M mutate / wild · B breed · V evolve · , . trail · E PNG · F full screen.
