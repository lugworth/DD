# Pixel Bloom

A **living field of pixel glyphs**. Regions of tiny tile shapes drift across the
panel, two palettes trade places on a timer, accent tiles flare up and glitch
streaks race along the rows. Every control in the rack is live.

Fourteenth sibling in the tools family — same shell, same rack UX. Open
`index.html` in a browser. No build step, no dependencies.

## How it works

Every cell on the grid asks a handful of seeded value-noise fields what it
should be:

| Field | Decides |
|---|---|
| void mask | whether the cell is a black void at all (**Black voids**) |
| palette | which palette the cell takes, and where the cross patches are (**Cross patches**) |
| glyph | which tile shape the region uses, from the shapes that are switched on |
| shade | which of five shades of the palette colour (**Shade range** spreads them) |
| accent | whether the cell flares to one of the three accent colours (**Accents**) |

The noise is domain-warped (**Warp**) and flattened so slider percentages behave
like real percentages. Pairs of cells can merge into 2×2 **Big tiles**. In
**Alternate** mode the palettes swap every **Switch every** seconds, with the
**Transition** sweeping the change across the field instead of cutting.
**Sparkle** re-rolls a share of cells each frame; **Streaks** spawns short
traces that grow, hold and fade.

All tiles are pre-rendered into an atlas (every glyph × every colour), so each
frame is only `drawImage` calls — cheap enough for 60 fps at small cell sizes.

## Rack

| Section | Controls |
|---|---|
| Seed | seed number, ⟳ Reseed, presets (Bloom, Drift, Static, Coarse, Ember, Ghost) |
| Shape | cell size, grout, region size, warp, big tiles |
| Motion | speed, frame rate, sparkle |
| Colour | palette mode, six colour wells, switch timing, transition, cross patches, voids, accents, shade range |
| Glyphs | ten tile shapes, each switchable (at least one stays on) |
| Glitch | streak rate and length |
| Settings | the full settings as a code to copy or paste, a shareable link, reset |

The rack accent follows whichever palette is on screen. Value readouts use it
only when it clears 4.5:1 on black, so a dark palette never makes them unreadable.

## Keys

| Key | Action |
|---|---|
| Space | new seed |
| P | play / pause |
| E | export PNG |
| F | full screen |
| Esc | leave full screen |

## Saving a look

Settings persist in the browser between visits. **Copy code** gives the whole
look as JSON; **Copy link** gives a URL that opens with it. Both are validated
on the way in, so a hand-edited code can't break the page.

Under `prefers-reduced-motion` the field starts paused on its first frame —
press Play to start it.
