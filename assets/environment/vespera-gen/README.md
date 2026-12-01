# Vespera (the storm coast) generator art (Round 610)

The owner's eight Vespera sheets (`src/`, from `tools/art-refresh/vespera-gen-prompts.md`, on green), cut like Elaris's art.
Played since Round 610 (`GEN_THEMES.vespera` in `assets/chrono-gen.js`, `GEN_VESPERA_LIVE` in `assets/city-gen.js`).

- `surfaces/`: `ground/slate-rock` (also `sidewalk/slate-rock`), `road/golden-sand`, `plaza/slate-flags`, `plaza/crystal-gravel`
  (also `park/crystal-gravel`), `lot/dock-gravel`, `market-floor/sandstone`, `sand/wet-shore`, `water/storm-sea` (its broad light
  evened out, then its edges cross-faded so it wraps). The path-verge tile (sand and gravel in blotches) is left out. Edges:
  `curb/stone-edge`, `yard-edge/driftwood-fence`, `park-edge/crystal-rim`, `bridge-edge/pier-rail`, `waterfront-edge/sea-rocks`
  (opaque strips on their own repeat, 128px tall; the sea rocks wait, as Elaris's reed bank).
- `props/building-<quarter>/`: 32 buildings (`ENCLOSED=dark`: green in doorways is their dark inside); the first sheet's net
  warehouse and crystal trader touched and were cut one at a time. `ruinpic-*` 8, `parkpic-*` 8; `building-px.json` their sizes
  (each sheet scaled so its middle picture is 200px tall). Names shared with other worlds got a `storm-`/`shore-` prefix.
- `props/cargo`, `clutter`, `landmark` (crystal ring, lighthouse, lightning tower, sailor statue), `car` (boat cart, net cart),
  `tree`, `prop-*` (lightning rod, chimney, crystal, fish vane), `lamp`, `sign-traffic`, `traffic-light` (orb post).
- `props/bridge/`: the pier, `west`/`mid`/`east` and `north`/`vmid`/`south`; `vmid` is cut between its cross railings and
  scaled (one factor) to the north piece's deck width.
