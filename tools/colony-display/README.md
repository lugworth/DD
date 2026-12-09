# Colony Display

**Slime-mould colonies** on a living display. Tens of thousands of agents —
up to three species — sense, steer and lay trail, and between them they grow the
vein networks *Physarum polycephalum* is famous for. Paint food to pull them,
poison to push them, walls to route them, or stir them with your finger.

Rebuilt in v2.0 on the shared studio kit (`tools/shared/studio.css` +
`studio.js`). Open `index.html` in a browser — no build step, no dependencies.

## How it works

The agent model after Jeff Jones (2010): each agent reads the trail field at
three sensors ahead of it (left, centre, right — **sensor angle** apart and
**sensor reach** away), turns toward the strongest reading by **turn**, steps
forward at **speed**, and drops **deposit** into its species' trail map. Each
step the maps **diffuse** (a 3×3 blur, mixed in) and **decay**.

Species read their own trail as attraction and the others' through **rivalry**:
positive avoids, negative merges, zero ignores. **Food** adds to every sensor
reading (**food pull**), **repel** subtracts, **walls** stop agents and wipe
trail. **Spin** adds a constant turn that curls the veins.

The display maps each species' trail through an exposure normalised by
`deposit / (1 − decay)`, so changing deposit or decay doesn't blow out the
picture, then adds glow and a screen — smooth, pixel, dot matrix or scanlines.

## Direct interaction

| Tool | Does |
|---|---|
| Seed | drop a colony of the chosen species |
| Food | paint attractor |
| Repel | paint poison |
| Wall | paint obstacles |
| Stir | drag agents along with the pointer |
| Erase | clear food and walls — right-click erases with any tool |

## Rack

| Section | Controls |
|---|---|
| Paint | tools, seed species, brush, respawn, clear field |
| Presets | Network, Foragers, Rivals, Tri-war, Cobweb, Cells, Vortex, Lace, Maze run, Ink veins, Riso merge, Poison |
| Evolve | mutate, wild, breed, auto-evolve; mutation may change behaviour, colony, display and the painted field |
| Behaviour | sensor angle, sensor reach, turn, speed, spin, deposit, decay, diffuse |
| Colony | species, rivalry, food pull, agents, spawn pattern, field resolution |
| Display | palette (bio, glass, ember, ice, neon, paper, ink), exposure, glow, screen |
| Library / Export | saved looks; PNG ×2 / ×4 (crisp re-render), GIF, MP4, settings code (the painted field is run-length encoded inside it) |

## Keys

| Key | Action |
|---|---|
| Space | play / pause |
| 1–6 | tools |
| N | respawn the colonies |
| X | clear the field |
| M / ⇧M | mutate / wild mutation |
| B | breed |
| V | auto-evolve |
| , / . | variant trail |
| E | export PNG |
| F | full screen |
