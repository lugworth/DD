# Culture

A **cellular-automaton petri dish** and rule lab. Seed a dish, paint cells, stamp
gliders, guns and methuselahs, then edit the rule — or let evolution mutate it.

Rebuilt in v2.0 on the shared studio kit (`tools/shared/studio.css` + `studio.js`).
Open `index.html` in a browser — no build step, no dependencies.

## Rule families

| Family | Rule | Example |
|---|---|---|
| Life-like | birth / survival neighbour counts (Moore) | `B3/S23` Life, `B36/S23` HighLife, `B3678/S34678` Day & Night |
| Generations | as Life-like, but dying cells fade through extra states | `B2/S/C3` Brian's Brain, `B2/S345/C4` Star Wars |
| Cyclic | a cell advances when enough neighbours hold the next state | `CYC N14,T1,R1,VN` spirals |
| Larger than Life | counts in a radius-R square (summed-area table) | `R5,B34-45,S33-57` Bosco's bugs |

Type a rule string and press **Use**, toggle the B/S bits, or use the sliders
for the other families. Mutation flips bits and nudges thresholds; breeding
takes birth from one parent and survival from the other.

## Tools and rack

Draw · Spray · Stamp (glider, spaceship, R-pentomino, acorn, diehard, pulsar,
glider gun, B-heptomino; R rotates) · Erase. Presets for twelve classic rules ·
Evolve · Dish (speed, seed pattern, density, round dish, wrap, reseed when it
dies, grid) · Look (seven palettes, trail, age colouring, cell shape) · Library ·
Export (PNG ×2 / ×4, SVG with merged runs, GIF, MP4, settings code).

## Keys

Space play/pause · S step · 1–4 tools · R rotate pattern · N reseed · X clear ·
M / ⇧M mutate / wild · B breed · V evolve · , . trail · E PNG · F full screen.
