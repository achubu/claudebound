# The Chronospire on the generator: art (Round 667, made in Canva)

Used by the preview theme `GEN_THEMES.clockwork` (Round 672; `THEME=clockwork node tests/city-atlas.cjs`); the world still plays on the old generator.

- `src/`: the Canva sheets (2x2 building sheets, one quarter each, and the 3x3 ground sheet).
- `props/building-<quarter>/`: 32 buildings in four quarters (market, homes, foundry, observatory), cut with
  `GRID=2 tools/cut_building_sheet.py`, leftover keying green turned cyan with `tools/degreen_props.py`.
  `building-px.json` gives their sizes on screen (one scale for all, the middle building 200px tall). Names shared with
  other worlds have a `chrono-` prefix (CITY_BUILDING_PX is one table).
- `surfaces/`: road `brass-plates`, sidewalk `slate-pavers`, plaza `slate-inlay`, lot `iron-plate`, market-floor `brass-tiles`,
  park `violet-gravel`, water `gear-chasm` (the chasm in place of the sea), cut with `tools/cut_texture_sheet.py` (512px,
  edges cross-faded so they wrap). The ground (machinery) and chasm-lip tiles were too busy and are to be redrawn.
- Round 669, cut with `tools/cut_object_sheet.py` (`KEY=auto` for Canva's mint backgrounds; each piece goes with the cell
  holding its middle, so nothing leaks from the cell above) and `GRID=2 tools/cut_building_sheet.py`, then `degreen_props.py`:
  - `landmark/`: clock-tower, great-hourglass, gear-monument, timekeeper-statue; `car/`: steam-carriage, gear-cart;
    `tree/`: copper-tree, amber-tree; rooftop kit `prop-vent`, `prop-chimney`, `prop-gear`, `prop-vane`; `lamp/`, `sign-traffic/`
    signpost, `traffic-light/` clock-post (src `landmarks.jpeg`).
  - `cargo/` (yard pieces: crate-stack, spare-gears, pipe-drum, steam-engine, clock-stall, crystal-stall, barrel-taps,
    watch-rack) and `clutter/` (cog-pile, gear-bench, small-hourglass, barrel, broken-clock, crystal-cluster, bent-pipe,
    brass-scrap, bollard) (src `yard.jpeg`).
  - `ruinpic-<quarter>/`: nine ruins.
  - `parkpic-<quarter>/`: eight walkable gardens, two a quarter (the owner chose these tilted ones; src `garden1/2.jpeg`).
- Round 672, edges (`tools/cut_edge_strips.py`, src `edges.jpeg`): `curb/brass-kerb`, `yard-edge/iron-railing`, `park-edge/crystal-rim`,
  `bridge-edge/gear-rail`, `waterfront-edge/chasm-lip`. `water/gear-chasm` had its contrast raised (the original was almost black).
- Still to make: the catwalk bridges; a calmer machinery ground.
