# The Chronospire on the generator: art (Round 667, made in Canva)

Waiting for `GEN_THEMES.chronospire` (the move onto the city's generator, Round 642's plan); nothing loads these yet.

- `src/`: the Canva sheets (2x2 building sheets, one quarter each, and the 3x3 ground sheet).
- `props/building-<quarter>/`: 32 buildings in four quarters (market, homes, foundry, observatory), cut with
  `GRID=2 tools/cut_building_sheet.py`, leftover keying green turned cyan with `tools/degreen_props.py`.
  `building-px.json` gives their sizes on screen (one scale for all, the middle building 200px tall). Names shared with
  other worlds have a `chrono-` prefix (CITY_BUILDING_PX is one table).
- `surfaces/`: road `brass-plates`, sidewalk `slate-pavers`, plaza `slate-inlay`, lot `iron-plate`, market-floor `brass-tiles`,
  park `violet-gravel`, water `gear-chasm` (the chasm in place of the sea), cut with `tools/cut_texture_sheet.py` (512px,
  edges cross-faded so they wrap). The ground (machinery) and chasm-lip tiles were too busy and are to be redrawn.
- Still to make: edges, ruins and gardens, landmarks/lamps/rooftop kit, yard pieces and clutter, the catwalk bridges.
