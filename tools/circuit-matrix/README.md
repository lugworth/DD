# Circuit Matrix

A **paintable LED logic board**. Paint wire onto a dot-matrix panel, drop
electrons on it, stamp diodes, gates and clocks, and watch the signals race —
the board runs [Wireworld](https://en.wikipedia.org/wiki/Wireworld), the
cellular automaton that is enough to build working logic.

Rebuilt in v2.0 on the shared studio kit (`tools/shared/studio.css` +
`studio.js`). Open `index.html` in a browser — no build step, no dependencies.

## How it works

Every cell is empty, **wire**, an electron **head** or an electron **tail**.
Each generation: a head becomes a tail, a tail becomes wire, and wire becomes a
head when exactly one or two of its eight neighbours are heads. Empty stays
empty. That is the whole rule — diodes, OR and XOR gates and clocks all fall
out of the wire's shape.

The parts in the stamp palette were checked by brute-force simulation:

| Part | Shape | Does |
|---|---|---|
| Diode | a split block | passes pulses one way only |
| OR | two inputs merging | a pulse on either input comes out |
| XOR | two inputs, a gap | one pulse passes, two cancel |
| Clock 6 / 8 / 12 / 16 | a ring with a tap | emits a pulse every 6, 8, 12 or 16 generations |
| Pad | a block | a solder pad to end traces on |

**✣ Generate** grows a random board: clocks placed first, then lattice walkers
route traces from their taps, branching and turning, without touching other
traces. The display draws every cell as an LED — idle wire glows faintly, heads
flare, tails cool — with afterglow, a two-pass bloom and the unlit dots visible.
Colours follow the wire's network, its state, or a single hue.

## Direct interaction

| Tool | Does |
|---|---|
| Wire | paint conductor (brush 1–4) |
| Line | drag a straight run |
| Electron | drop a head on a wire; drag to aim its tail |
| Spark | sweep to scatter pulses on any wire you cross |
| Part | stamp a component (R rotates) |
| Erase | clear cells — right-click erases with any tool |

## Rack

| Section | Controls |
|---|---|
| Draw | tools, part picker and rotate, brush, undo, clear, generate |
| Presets | Clockwork, Logic lab, Diode rain, Collider, Sprawl, Riso board |
| Evolve | mutate, wild, breed, auto-evolve; mutation may change the simulation, the display and the board |
| Simulation | speed (generations per second), static (random sparks) |
| Display | grid size, palette, dot shape, bloom, afterglow, idle wire, unlit dots, colour by |
| Library / Export | saved looks; PNG ×2 / ×4 (crisp re-render), SVG, GIF, MP4, settings code (the board is run-length encoded inside it) |

## Keys

| Key | Action |
|---|---|
| Space | play / pause |
| S | step one generation |
| 1–6 | tools |
| R | rotate the part |
| Z | undo |
| N | generate a board |
| X | clear |
| M / ⇧M | mutate / wild mutation |
| B | breed |
| V | auto-evolve |
| , / . | variant trail |
| E | export PNG |
| F | full screen |
