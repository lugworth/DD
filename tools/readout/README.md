# Readout

A **display-board composer**. Build an airport split-flap board, a nixie clock,
a slanted seven-segment countdown, a fourteen-segment lab readout, an amber LED
scoreboard or a vacuum-fluorescent till — then click any cell and type.

Rebuilt in v2.0 on the shared studio kit (`tools/shared/studio.css` + `studio.js`).
Open `index.html` in a browser — no build step, no dependencies.

## How it works

Each row is a template: text plus live fields — `{time}`, `{hm}`, `{date}`,
`{day}`, `{year}`, `{down}` (countdown), `{count}` (seconds), `{n1}` `{n2}`
(counters), `{rand:4}` (digits), `{temp}`, `{pct}`. Rows are aligned to the
board; rows longer than the board scroll. Every cell has a target character:
split-flap cells flip through the flap alphabet one card at a time (with the
falling-flap animation); segment, LED and VFD cells can scramble before they
settle. Segment shapes are hexagons computed per cell (with slant); LED and VFD
use a 5×7 dot font; lit elements go to a layer that is shrunk and added back for
the glow.

Typing on the board overwrites characters in place: a cell inside a live field
freezes that field into text first, and padding cells pin the row to full width,
so nothing jumps.

## Rack

Board text (one line per row, insert-field buttons, counters, restart clock) ·
Presets (Departures, Nixie clock, Countdown, Telemetry, Scoreboard, Ticker, VFD
till, Signal, Cream flaps) · Evolve (display, board, motion; row shuffling is
opt-in; breeding never changes your words) · Display (six technologies, eight
light colours, five housings, glow, unlit visibility, slant) · Board (columns,
rows, align, gap) · Motion (flap speed, scramble, scroll speed, countdown) ·
Library · Export (PNG ×2 / ×4, SVG, GIF, MP4, settings code).

## Keys

Click a cell and type · arrows move · Enter next row · Esc stop typing ·
Space hold/run · 1–6 displays · M / ⇧M mutate / wild · B breed · V evolve · , . trail · E PNG · F full screen.
