# Elaris generator art (Round 843: the overgrown techno city)

The owner's eight sheets on magenta, `src/v2/`, from `tools/art-refresh/elaris-v2/prompts.md` (reference picture beside it):
an overgrown pod city in teal, chrome and autumn colours, partly in ruins. Played by `GEN_THEMES.wilds` in `assets/chrono-gen.js`
on the Sky Isles' machinery: each lake is exactly its cells (`plainSea`, `skyEdge`), rimmed by `waterfront-edge/el-shore` on the
grid, crossed by rail bridges, and dressed with lake pieces (`GEN.skyFlyers`, slot `lake`). The pictures were nudged off violet
toward sapphire where the magenta showed through glass; `tests/elaris-art.test.cjs` checks no keying magenta is left and that this
folder holds exactly what the theme names.

- `props/building-<quarter>/` (`buildings-1.jpg`, `buildings-2.jpg`; `KEY=magenta tools/cut_building_sheet.py`), `ruinpic-*`
  and `parkpic-*` (`ruins-gardens.jpg`, `GRID=5`), `props/landmark/` (four): every one at 0.52 of its sheet size
  (`building-px.json`, in `CITY_BUILDING_PX`). `tools/fill_key_holes.py` was run on them.
- `props/cargo`, `car`, `tree`, `lamp`, `traffic-light`, `sign-traffic`, `clutter` (`objects.jpg`, `GRID=6`).
- `props/lake/`: 36 pieces for the water (lilies, logs, lantern rafts, islets, sunken ruins, boats, birds; `lake.jpg`).
- `props/bridge/`: rail pieces `n/s/w/e-a`, `-mid`, `-b` (`rails.jpg`, `TRIM_FEET=1 tools/cut_sky_rails.py`), measured in the
  theme's `railDims`.
- `surfaces/` (`textures-edges.jpg`; `KEY=magenta tools/cut_texture_sheet.py`, edges by `tools/cut_edge_strips.py`): paving
  (ground and sidewalk are one picture, `samePics`), street, lake water, forest floor, hex lot, plaza; kerb, planter rim, step and
  the lake's shore wall.
- Map objects (`objects-gate.jpg`): `assets/items/poi/wilds-*`, the four events, `assets/environment/wilds-portal.webp`, and the
  boss gate (`tools/cut_gate_sheet.py`, `OPEN_HALVES=1`; the edge-on gate's bar from `src/v2/gate-row.png`).

## Round 844: overgrowth

`props/moss/m01..m16` (`src/v2/overgrowth.jpg`, prompt 9; `tools/cut_overgrowth_tiles.py`, which also lifts the sheet's dark
border band): the dual-grid moss tiles `GEN.overgrowth` lays from a noise map. Inside each patch the game fills the seamless
`surfaces/park/el-forest-floor`; the tiles give the outline and its fringe.
