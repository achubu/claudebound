# Adding a world on the generator (Round 664)

The owner's rule: creating a new world should be simple, with none of the edge or collision problems earlier worlds had.
Every rule below is checked by a test, so a world that breaks one fails the suite the day it is switched on.

## 1. Its rooms

- Build the room map as the tile worlds are (`tools/build_tile_world.py` into `assets/<id>-data.js`, `TILE_WORLD_DATA[id]`),
  with `roles` naming `start`, `boss`, `mini1` and `mini2`. The generator reads only these; it never names rooms itself.
- Add the world to `WORLD_ORDER` (`assets/tile-worlds.js`) and to `WORLD_BOSS_ROOMS`.

## 2. Its theme (`assets/chrono-gen.js`)

```js
GEN_THEMES.<id> = Object.assign({}, GEN_THEMES.<a theme to borrow from>, genTileRooms('<id>'), {
  id: '<id>', art: 'assets/environment/<id>-gen/', version: () => '<round>',
  furnitureAspect: { lamp: …, 'traffic-light': …, 'sign-traffic': … },   // the width/height of its own pictures
  rivers: seed => …,                                                   // its water or open sky: a Set of 'gx,gy' 50px cells
  // … its art tables, surfaces, bridge measurements
});
```

- `genTileRooms(id)` gives the room hooks (`exits`, `extraLinks`, `bossRooms`, `landing`, `keys`, `startKey`, `span`, `mains`,
  `alley`, `hole`) from the world's own data, with fresh caches. **Never copy these hooks by hand**: a copied hook that names
  another world silently plans that world's rooms.
- Borrowing from another theme copies its settings too. Set back anything that belongs only to that world, as Elaris and
  Vespera do for the Sky Isles: `skyEdge: false, isleEdge: null, yardsBuild: false, samePics: null, …`.
- Add new sprite kinds to `citySpriteBoxes`, so objects keep clear of them.

## 3. Switch it on (`assets/city-gen.js`)

- One line in `GEN_REGIONS`: `{ id, theme, dy: 0, rooms: 'tile', live: () => GEN_<ID>_LIVE }`, and the `let GEN_<ID>_LIVE` flag.
  Diagonal roads are dropped, extra links added, the world is painted and walked on the generator, and objects are placed
  as in the city, all from that table (`genOpenRegion`, `genTileRegion`). Nothing else names worlds.
- Objects: every system that places one is listed in `roomObjects` (`assets/room-objects.js`). A new kind of object goes there.
  A system choosing a room for an object takes one where `roomFits(key, type)`.

## 4. Check it

- `SEEDS=77,9,1,2 node tests/gen-world-contract.test.cjs`: objects clear of every sprite and edge, doors, borders, trees, clutter,
  bridges, cars and furniture, and that the theme plans its own world. It finds the new world by itself.
- `node tests/gen-theme-contract.test.cjs`: art present, textures at one size, furniture boxes that hold their pictures.
- `SEED=<n> node tests/playtest-walk.cjs <id>` on a few seeds: every door and object reached in the browser.
- `node tests/seam-check.cjs <id> <seed>` and `WORLD=<id> node tests/sky-bridges.cjs`: seams and bridge decks, by eye and by pixel.
- `node tests/city-atlas.cjs` with `THEME=<theme>`: the whole world in one picture.
