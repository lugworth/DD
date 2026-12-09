# Signal Scope

A **draw-to-beam vector scope**. Whatever you sketch on the screen becomes the
beam's signal: the phosphor dot traces it, spins it in three dimensions, wobbles
and pulses it, repeats it in symmetry and echoes, and morphs through a *tape*
of shapes — like a vector display or an oscilloscope in X·Y mode.

Rebuilt in v2.0 on the shared studio kit (`tools/shared/studio.css` +
`studio.js`). Open `index.html` in a browser — no build step, no dependencies.

## How it works

A **shape** is a set of strokes in scope units (−1…1). Before drawing, the
active shape is resampled by arc length into a fixed number of points
(**resolution**), with the jumps between strokes flagged so the beam can blank
them like a real vector display. Two shapes resampled to the same count can be
morphed point for point, so the tape **holds** one shape, **morphs** smoothly
through all of them, or **steps** with a quick snap.

Each frame the points are wobbled (a travelling sine along the path), pulsed,
jittered, rotated about X, Y and Z, given a depth wave and projected with
perspective. Symmetry repeats the path around the centre (optionally mirrored),
and echoes add smaller, turned, time-lagged copies.

The beam is drawn additively. Segments are binned by length — a fast beam is a
dim beam (**speed dimming**) — and drawn as glow, core and a white-hot centre.
Phosphor persistence comes from fading the previous frames with
`destination-out` rather than clearing them; crisp PNG export rebuilds that
persistence by stacking past frames at the export resolution.

## Direct interaction

| Tool | Does |
|---|---|
| Draw | sketch freehand strokes (drawing switches the tape to hold) |
| Line | click out a polyline; double-click to finish |
| Move | drag the shape |
| Twist | drag sideways to rotate, up and down to scale |

**Generate** places a shape from a generator — circle, polygon, star, Lissajous,
spirograph, rose, heart, spiral, torus knot, waveform, grid or scribble — each
with two parameters you can scrub live. Replace the current shape or add it to
the tape. Undo, clear and smooth act on the current shape.

## Rack

| Section | Controls |
|---|---|
| Draw | tools, undo, clear, smooth, the tape (thumbnails, new, copy, delete) |
| Generate | twelve generators, their two parameters, replace / add to tape |
| Presets | Lissajous, Spirograph, Mandala, Heartbeat, Tunnel, Knotwork, Rose garden, Test signal, Scribble |
| Evolve | mutate, wild, breed, auto-evolve; mutation may change motion, form, tape, phosphor and the shapes |
| Motion | spin X / Y / Z, depth wave, wobble (amount, frequency, drift), pulse and rate, jitter |
| Form | symmetry, mirror, echoes (count, scale, turn, lag) |
| Tape | hold / morph / step, seconds per shape, resolution |
| Phosphor | P1 green, P7 blue, P3 amber, cyan, magenta, white, laser; persistence, beam width, glow, speed dimming, blank jumps, graticule, beam head |
| Library / Export | saved looks; PNG ×2 / ×4, SVG (the current frame as glowing polylines), GIF, MP4, settings code (the whole tape inside it) |

## Keys

| Key | Action |
|---|---|
| Space | play / pause |
| T | hold / morph |
| 1–4 | tools |
| A | new empty shape |
| ← / → | previous / next shape on the tape |
| Enter | finish the polyline |
| Z | undo |
| X | clear the shape |
| M / ⇧M | mutate / wild mutation |
| B | breed |
| V | auto-evolve |
| , / . | variant trail |
| E | export PNG |
| F | full screen |
