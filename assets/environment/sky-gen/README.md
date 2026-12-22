# Sky Isles generator art (Round 841)

The owner's white, silver and sapphire floating city (reference `tools/art-refresh/sky-v2/reference.webp`, prompts in
`tools/art-refresh/sky-v2/prompts.md`), drawn by ChatGPT on magenta (green for the textures) and kept in `src/v2/`. The Round
545-587 art (lavender deck, glass walkways, deck bridges, the pink originals and `tools/recolor_sky.py`) was deleted; git
history keeps it. Nothing is recoloured any more; `tests/sky-art.test.cjs` checks no picture is pink or purple, no keying colour
is left, and that this folder holds exactly the pictures `GEN_THEMES.sky` names.

- `src/v2/buildings-1.jpg`, `buildings-2.jpg` (prompts 1 and 2): `props/building-<quarter>/sk-*` (28 buildings: market, the
  skyport bazaar; homes; tech, the aether works; garden, the sky gardens) and `props/landmark/sk-*` (the Sky Heart crystal, the
  terraced spire, the winged guardian, the fountain), cut with `KEY=magenta tools/cut_building_sheet.py`.
- `src/v2/ruins-gardens.jpg` (prompt 4, its columns of unequal width cut one cell at a time): `props/ruinpic-<quarter>/sk-*`
  (10 wrecks) and `props/parkpic-<quarter>/sk-*` (15 walkable roof gardens). `building-px.json` gives every building, ruin and
  garden its size in the game: one scale, the middle building 200px tall.
- `src/v2/objects.jpg` (prompt 5): yard pieces (`props/cargo/`), clutter, four vehicles, four trees, the street lamp, the traffic
  beacon and the sign post. Its rooftop kit is left out (it goes on generated roofs only, and every building here is a picture).
- `src/v2/textures-edges.jpg` (prompt 3): `surfaces/ground/sk-slabs` (the one ground, Round 583; the same picture as
  `sidewalk/sk-slabs`; cut on its own repeat so it tiles), `road/sk-road`, `water/sk-clouds` (its large shading evened out so its
  repeat doesn't show), and the edge strips `curb/sk-kerb`, `yard-edge/sk-step`, `park-edge/sk-planter-rim`,
  `waterfront-edge/sk-rim` (the islands' edge on the open sky) and `bridge-edge/sk-rail`. The other textures on the sheet are
  not used (owner, Rounds 556 and 583: one ground).
- `src/v2/rails.jpg` (prompt 7): `props/bridge/<n|s|w|e>-<a|mid|b>`, the rails laid along both sides of a street over the sky
  (Round 808), cut and lined up on their bars by `tools/cut_sky_rails.py`, which prints `railDims`.
- `src/v2/undersides-islets.jpg` (prompt 6): `props/underside/` (the rock hung under the islands' south edges,
  `genSkyUndersides`) and `props/islet/` (distant islets and loose rocks over the open sky, `genSkyIslets`), cut by
  `tools/cut_sky_undersides.py`.
- `src/v2/objects-gate.jpg` (prompt 8): the Sky Isles' map objects in `assets/items/poi/sky-*`, `events/{updraft,aerie,chimes,
  starwell}`, `pieces/compass-needle` and `assets/environment/sky-portal` (`KEY=magenta COLS=7 ROWS=3 tools/cut_object_sheet.py`),
  and its last four cells (`src/v2/gate-row.png`) the boss gate, `tools/cut_gate_sheet.py src/v2/gate-row.png --row4 sky`.
- `props/cloud/`: the Round 553 loose clouds, kept.
