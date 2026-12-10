# digidelic Design System

> A saturated neon-on-void brand and UI system. Zero border radius, pure-black canvas, mono-first typography, and solid-block color. vocabulary rooted in Marathon-style mission-control interfaces, WILLB/Clov color blocking, and ASCII glitch texture.

**One token source:** [tokens.css](tokens.css) holds every CSS custom property — palette, second set, cream surface, type, spacing, motion, focus. Every page, tool, kit and spec card links it (directly or through `styles.css`); nothing else defines a colour token in `:root` (aliases via `var()` are fine, and `npm run check` enforces it). [tokens.json](tokens.json) mirrors it in W3C DTCG format for tooling, with contrast notes, and the check keeps the two — plus `components/core.js` and `tailwind.config.js` — in step.

Three hubs share one header and footer (`site/site.css` + `site/site.js`, the `<dd-site-header>` / `<dd-site-footer>` elements): [Tools](tools/index.html), [Components](components/index.html) and [System](system/index.html) — every spec card, foundation page and kit, filterable, rendered live.

## Non-negotiable laws

- Background is pure black (`#000` / `#0a0a0a`).
- Border radius is `0`. Universal, no exceptions.
- Color arrives in solid blocks. No soft fills, no glassmorphism.
- Default border is 1px white @ 12% alpha. There is no other resting border treatment.
- No emoji. No exclamation points. Punctuation is structure: `// >> :: — ▶ ×`.
- ALL CAPS for structural text (headings, labels, nav, CTAs); lowercase for body and system output.

## Foundations

- [Accessibility](preview/foundations-accessibility.html): every computed contrast pairing with its ratio and verdict, the muted-text floor, focus ring spec, target sizes, motion policy, keyboard contract. **Cobalt `#2d6cff` is 4.70:1 on pure black but 4.43:1 on `#0a0a0a` — use it as text on `#000` only, otherwise as a fill, rule or focus ring; ink on a cobalt fill is black.** Informational text never goes below `rgba(255,255,255,.55)` (6.25:1).
- [Component States](preview/foundations-states.html): the single global reference for rest / hover / focus / active / disabled / loading / error across button, input, nav item, and card. Read a column to learn a state, a row to learn a component.
- [Anatomy](preview/foundations-anatomy.html): labeled subpart breakdowns for button, data card, input, and nav item.
- [Colors](preview/colors-palette.html), [Surfaces](preview/colors-surfaces.html), [Display type](preview/type-display.html), [Mono type](preview/type-mono.html), [Spacing & radius](preview/spacing-radius.html).

## Components

Importable React components live in `components/<Name>/`, each a `.jsx` + `.d.ts` pair compiled onto `window.DigidelicDesignSystem_da5439`. Every one takes the same prop vocabulary: `id`/`accent` (hue), `surface`, `signal`, `geometry`, `glitch`, and where meaningful `texture` and `animation`.

Thirteen source files, fifty exports. Every component has its own demo page at `components/<Name>/<Name>.html`, and [components/index.html](components/index.html) is the hub.

| Component | Also exports | Notes |
| --- | --- | --- |
| **Button** | `ButtonRow` | Four variants, three sizes, flat texture grounds, stepped motion |
| **Badge** | `BadgeCount`, `BadgeRow` | `status` is fixed-meaning; labels are seeded |
| **Card** | `CardSection`, `CardGrid` | Five grounds, checker trim, texture |
| **NodeCard** | `SectorCard`, `StatCard`, `NodeMeter` | The signature form — code header, tabular rows, status line |
| **Field** | `Input`, `Select`, `Checkbox` | Seeded focus ring, validation override |
| **Progress** | `ProgressSegments`, `ProgressStack`, `ProgressAscii`, `Spinner` | Bars, discrete segments, stacks, block-ramp meters |
| **Nav** | `TopBar`, `NavItem`, `Tabs`, `Breadcrumbs`, `Stepper`, `Pagination` | Top bar, rails, segmented tabs, steppers |
| **Overlay** | `Modal`, `Toast`, `Tooltip` | Dialogs, toast stacks, directional tooltips |
| **Menu** | `DropdownMenu`, `Popover` | Action dropdowns and popover callouts |
| **Disclosure** | `Accordion`, `TreeView` | Multi-panel accordions, hierarchical trees |
| **Data** | `DataGrid`, `MetricTile`, `KeyValueList`, `Avatar`, `EmptyState` | Tables, HUD metric tiles, inspectors |
| **Chart** | `WaterfallSpectrogram`, `CosmoRadar`, `BraidedHorizon`, `SectorTreemap`, `SignalFluxChord`, `AsciiSparkline`, `RadialTachometer` | Non-standard visualizers on d3 |
| **Emblem** | `EmblemBadge`, `EmblemCluster`, `EmblemGrid` | Cosmogram rosettes, armillaries, stepped code emblems |

`_ds_bundle.js` / `_ds_manifest.json` are the compiled bundle of these sources — all thirteen files are in it. They are generated — rebuild them after editing a `.jsx` rather than editing them by hand; `npm run check` fails when a source has changed since it was bundled or an export is missing.

### Seeded hue

A component derives its stop from `hash(id ?? label)`, so the same node is the same colour on every screen. `accent` pins a stop instead. Status colours are the exception — `ok` is always green, `critical` always danger — because an operator reads hue as meaning.

### Surfaces

Three grounds: `black`, `night` `#150a1c`, `cream` `#e8e3d0`. The ramp rotates toward warm neighbours on night so magenta/indigo/violet don't sink into the violet ground, and darkens on cream until white ink clears 4.6:1 on all ten stops.

### Spec cards

The cards under `preview/components-*.html` render the **real components** from `_ds_bundle.js` (shared base: `preview/_spec.css` + `preview/_spec.js`), so a card can't drift from what ships. Each section label names the component it shows. Patterns with no component yet are drawn by hand and tagged **spec only**: the toggle switch, urgent-motion badges and coordinate markers, context menu, combobox, tags input, multiselect, collapsible, drawer, sidebar, mobile bottom bar, icon rail, command palette, and log rows (`components-log.html`). Their props are reserved in the `.d.ts` files where planned.

## Color tokens

| Token | Hex | Role | On black |
| --- | --- | --- | --- |
| `--cobalt` | `#2d6cff` | Primary action, hero fill, focus ring | 4.70:1 |
| `--green` | `#39ff6a` | Success, live | 15.69:1 |
| `--cyan` | `#00d9ff` | Data readout, links | 12.37:1 |
| `teal`† | `#12b39b` | Duotone third | 7.95:1 |
| `--coral` / `--red` | `#ff6050` | Checkerboard, dividers | 7.04:1 |
| `--pink` | `#ff2d87` | Alerts, notifications | 5.98:1 |
| `--pink-hot` | `#ff0066` | Critical errors | 5.44:1 |
| `--sky` | `#0a84e0` | Zine ground, tickers | 5.39:1 |
| `--magenta` | `#c800ff` | Glitch overlay | 4.90:1 |
| `--orange` | `#ff5a00` | Warning, hazard | 6.71:1 |

† In CSS, `--teal` is the second-set `#03888c`. The duotone `#12b39b` is `--duo-teal` in `tokens.css`, Tailwind `teal`, and token `color.duotone.teal` — say which one you mean.

`--blue` is an alias of `--cobalt`. The former `#2d4cff` was visually indistinguishable from cobalt and failed AA for body text (3.59:1), so the two merged — the system has one blue.

Surfaces: `--black #000` · `--black-soft #0a0a0a` · `--black-panel #111110` · `--black-raised #1a1a18`. Night Garden layer: `--night #150a1c` · `--violet #8a3fb0` · `--indigo #4653e8` · `--blood #e02020`. Cream layer: `--cream #e8e3d0` · `--cream-panel #f2efe4` · `--cream-fg #0a0a0a`.

### The second set

Six deep, muted hues sampled from the reference plates — `--blush #d798a7` · `--oxblood #962c38` · `--botanical #3f6b45` · `--teal #03888c` · `--red-true #ff0026` · `--electric #0008ff`. Parallel to the rainbow, never seeded: a node is never “oxblood”. For plates, editorial and full-bleed grounds only. See [Textures & Overlays](preview/brand-textures.html).

## Typography

| Font | Role |
| --- | --- |
| **Geist Mono** (variable 100–900) | PRIMARY — UI, labels, terminal, coordinates, data. `fonts/GeistMono-VariableFont_wght.ttf` |
| **Space Grotesk** (700/900) | Display — uppercase tracked headlines |
| **Red Hat Mono** | Alt / fallback mono |

Numeric readouts always use `font-variant-numeric: tabular-nums` so ticking values don't jitter.

## Spacing

4px base. Scale: `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80 · 96`.

## Motion

`--dur-fast 100ms` (hover/press) · `--dur-base 160ms` (entrances) · `--ease-flow cubic-bezier(.16,1,.3,1)`.

The glitch (`gl-*`) and psychedelia (`psy-*`) layers loop by design and **must** collapse under `prefers-reduced-motion: reduce`. Never ship a looping decorative layer without that guard.

## Motifs & texture

Stripes · checkerboard · dither · scanlines · RGB glitch split · spirograph · ticker · tribal divider · marble. Plus sampled texture overlays (`.tex-crossgrid`, `.tex-flower`, `.tex-halftone`, `.tex-ascii-blue`) that drop into any `.tex-host` and tune with `--tex-op`.

`textures.css` adds the flat primitive layer: eight hard-stop, tileable `.t-*` fills driven by `--t-a` (mark) and `--t-b` (ground), six named colourways (`.t-knit`, `.t-oxblood`, `.t-blush`, `.t-electric`, `.t-paper`, `.t-bone`), and the same set in JS via `textureFill(kind, a, b, size)`. **Overlay law:** replace, never veil — no fade to transparent, no alpha ramp, one texture per composition, and never behind body copy.

The shared glitch layer (`glitch.css` + `glitch.js`) drops a degraded-signal treatment over any surface via `class="gl-stage"`.

## Logo

Canonical mark is the **monogram lockup**: a solid cobalt tile with a lowercase Space Grotesk 900 `d`, paired with a stacked mono caption (`DIGIDELIC` / `lugworth.design`). Variants in [logo-variations.html](ui_kits/digidelic/logo-variations.html).

## Iconography

No icon library. Unicode geometry only: `▶ ◀ ■ □ ◈ ▣ × + ✕ ▓ ░ ╋ ┼ ≡ ▸`.

## Tools

Fourteen generative instruments under `tools/<slug>/`, indexed at [tools/index.html](tools/index.html) (the site root). Each is a single HTML file with a README, links `tokens.css`, shares the shell in `tools/shared/` (`digi-shell.css/js` — HUD, tool switcher, export, undo/redo, permalinks, focus ring; `rack.css` — the common rack layout every tool used to copy; `studio.css` + `studio.js` — the studio kit behind Overprint, Circuit Matrix, Signal Scope, Colony Display, Glyph Foundry, Pixel Echo, Surface Tension, Culture and Readout: declarative controls, presets, mutate/breed/auto-evolve, variant trail, saved library, settings codes, crisp PNG/SVG/GIF/MP4 export), and is baked into a self-contained file in `dist/` by `npm run build`. Tool chrome takes its accent from `--accent` (lime by default, cobalt on four tools); each tool's artwork keeps its own signature palette.

| Tool | What it does |
| --- | --- |
| Patchwork Generator | Recursive patch grid — stripes, checkers, arcs and dots, reshuffled from a seed |
| Cosmogram Generator | Orbital diagram — bodies on rings, circuit combs and glyph borders |
| Glyph Foundry | Skeleton type designer — draw glyph bones, dress them in nibs and effects, invent and evolve alphabets |
| Diffusion Field (`reaction-field`) | Gray-Scott reaction–diffusion, CPU or WebGL2 |
| Colony Display | Slime-mould colonies — up to three species forage and fight across a field you paint |
| Signal Scope | Draw-to-beam vector scope — your strokes spin, mirror and morph on a phosphor display |
| Circuit Matrix | Paintable LED logic board — wire, electrons, diodes, gates and clocks (Wireworld) |
| Pixel Echo | Feedback-loop painter — echoes zoom, turn and drift up a colour ramp |
| Pixel Knit | Video binarised into a knit grid a texture shows through |
| Surface Tension | Ripple tank — drops, walls, slits, lenses and wave sources over words on the pool floor |
| Culture | Cellular-automaton petri dish — Life-like, Generations, cyclic and larger-than-life rules you edit and evolve |
| Readout | Display-board composer — split-flap, segment, LED, VFD and nixie boards with live clocks and counters |
| Overprint | Riso poster composer — type, shapes and photos on spot-ink plates, pulled as misregistered halftone prints |
| Pixel Bloom | Living field of pixel glyphs — seeded noise, six colour modes, glitch, PNG export |

`tools/diffusion-field/` is a redirect to `reaction-field`, kept for old links.

## UI kits

- `ui_kits/digidelic/` — full React app prototype (node-grid mission control)
- `ui_kits/digidelic-tailwind/` — Tailwind CDN build + usage docs; `tailwind.config.js` at root
- `ui_kits/shadcn/` — shadcn/ui variable theme (`globals.css`)
- `ui_kits/daisyui/` — drop-in daisyUI theme (`daisyui-digidelic.css`)
- `ui_kits/pantry/` — PANTRY.EXE, a desktop-app demo (recipes, inventory, meal planner) built from the system

## Files

```
tokens.css              — THE token source (every CSS custom property)
styles.css              — root entry; @imports the three below
colors_and_type.css     — imports tokens.css; base elements + motifs
textures.css            — flat .t-* primitives, colourways, stepped motion
glitch.css / glitch.js  — glitch layer, texture overlays, psychedelia engine
tokens.json             — W3C DTCG machine-readable tokens
tailwind.config.js      — Tailwind drop-in config
llms.txt                — condensed rules for AI coding tools
components/             — importable React components (.jsx + .d.ts + demo page)
preview/                — design system cards (components-* render the real bundle via _spec.js)
site/                   — shared hub header/footer (<dd-site-header>, <dd-site-footer>)
system/                 — System hub; card list generated by scripts/system-index.mjs
ui_kits/                — consumable kits (React app, Tailwind, shadcn, daisyUI, Pantry)
tools/                  — the generative instrument rack + shared shell
tools/build-standalone.mjs — bakes any page into one self-contained file
nav-node.js             — floating site navigator, injected into every page
server.js               — local dev server (mirrors vercel.json routing)
scripts/                — build (nav injection), check (repo integrity), system-index + ds-manifest (generated indexes)
fonts/ assets/ research/ vendor/
uploads/ scraps/        — raw working material; not linked, not deployed
```

## Develop

```sh
npm install          # express for the dev server, playwright-core for the standalone builder
npm run dev          # http://localhost:3000 — same routes as production
npm run check        # broken links, one token source, kit/core/Tailwind colours vs tokens.css,
                     # tool registry (hub, shell, nav codes), bundle freshness, System hub list, page basics
npm run build        # nav injection + single-file tool builds into dist/ (what Vercel runs)
npm run build:standalone -- preview/brand-zine.html   # bake any other page
```

The standalone builder downsizes large images and prunes unused CSS assets when it can launch Chromium (`$CHROMIUM_PATH`, a Playwright-installed Chromium, or system Chrome). Without one it still works but inlines every asset at full size.

---

*v2.6 — 11-2026. One token source, shared hub chrome, spec cards on the real components. Thirteen importable components, fourteen tools, three surfaces, flat texture layer.*
