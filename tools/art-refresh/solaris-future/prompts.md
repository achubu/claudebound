# Solaris, futuristic and in daylight (Round 781)

Owner: Solaris "seems to have a less realistic look and maybe not futuristic enough", "the city doesn't feel as alive", "Daylight";
bridges "need to attach to the roads seamlessly" and "be more futuristic". Made in Canva (kept private in the owner's account).
Buildings: square image, references = the city buildings sheet (Canva media MAHeF4N5rHY) and sheet 1 (MAHeGMZFBPQ); cut with
`GRID=2 tools/cut_building_sheet.py`, sizes in `CITY_BUILDING_PX` at half the cut size (a 2x2 sheet draws each building twice as large).
Each prompt below is complete on its own.

Done and in the game (Round 790): sheets 1-5 (`sheet-1-buildings.png` to `sheet-5-water-gardens.png`) and sheet 6 (`sheet-6-slim-towers.png`: four slim three-floor towers, one per quarter, for narrow lots; the same prompt as sheet 4 with the subject "four NARROW buildings ... about half as wide as it is tall"). Every Solaris building is now from these sheets. Sheet 7 (`sheet-7-landmarks.png`, Round 793): sun clock, solar spire, sun fountain, skyport (the subject replaced by four grand monuments; "no pyramids, no obelisks, no sphinx").
(`sheet-2-homes.png`) and sheet 3 (`sheet-3-solar-works.png`, Canva media MAHeHG6jB8s), both exported at full size in Round 787.

## Sheet 3: solar works

```
Using the two reference images ONLY for camera angle, drawing style, outline weight and scale: a sprite sheet of 4 new separate buildings for a top-down 2D video game, on a flat solid pure green background (#00FF00) with no gradient, pattern or texture. Layout: an invisible 2 by 2 grid of equal square cells, exactly one building centred in each cell, clear green space between every building and on every side; nothing crosses from one cell into another. No labels, letters, numbers or text anywhere. No title, no frame, no poster layout.

Camera, exactly as in the references: seen from HIGH ABOVE. Each building is a straight front elevation: its front wall is a flat rectangle facing the viewer, parallel to the bottom edge of the image, and above it the flat roof is seen from above as a rectangle the same width; the roof fills the top half of the building. NOT isometric: no corner points at the viewer, no side walls visible, no diagonal edges. Straight crisp edges, a bold dark outline round each building, flat clean shading.

Subject: the SOLAR WORKS quarter of Solaris, a futuristic high-tech desert city of the far future in bright midday sun. Each building has three floors. Cell 1: a solar power station hall of white ceramic and brushed steel, a wide roll-up hangar door, a flat roof completely covered in black solar panels with a glowing sun-gold collector at its centre. Cell 2: a hover-skiff garage and workshop of sandstone and graphite steel with a wide glass door, cyan guide lights, flat roof with a landing pad marked by a simple painted circle. Cell 3: a narrow energy-storage tower of graphite and teal glass with glowing amber battery cells visible behind its windows, flat roof with antennas. Cell 4: a sun-tracking research lab with a white facade, vertical gold louvres and a flat roof holding a round mirror dish and sensor masts. Colours: warm sandstone, ivory white, brushed steel, graphite, teal glass, sun-gold accents, small cyan light details.

Clearly modern and high-tech: not medieval, not ancient, no mud brick, no thatch, no wooden doors, no pyramids. No ground, no sand, no street under the buildings, no cast shadows, no glow spilling onto the green, no people.
```

## Sheet 4: market

```
Using the two reference images ONLY for camera angle, drawing style, outline weight and scale: a sprite sheet of 4 new separate buildings for a top-down 2D video game, on a flat solid pure green background (#00FF00) with no gradient, pattern or texture. Layout: an invisible 2 by 2 grid of equal square cells, exactly one building centred in each cell, clear green space between every building and on every side; nothing crosses from one cell into another. No labels, letters, numbers or text anywhere. No title, no frame, no poster layout.

Camera, exactly as in the references: seen from HIGH ABOVE. Each building is a straight front elevation: its front wall is a flat rectangle facing the viewer, parallel to the bottom edge of the image, and above it the flat roof is seen from above as a rectangle the same width; the roof fills the top half of the building. NOT isometric: no corner points at the viewer, no side walls visible, no diagonal edges. Straight crisp edges, a bold dark outline round each building, flat clean shading.

Subject: the MARKET quarter of Solaris, a futuristic high-tech desert city of the far future in bright midday sun, busy and full of life. Each building has three floors. Cell 1: a glass-fronted bazaar hall with deep red and saffron fabric sun-sails over its ground-floor shops, glowing gold holographic sign panels without any letters, flat roof with air units. Cell 2: a spice-and-tea emporium of sandstone and white ceramic with arched glass shop windows, hanging brass lanterns, striped awnings, flat roof with a shaded seating terrace. Cell 3: a narrow tech-goods shop tower of white composite with a vertical glowing cyan sign strip without letters, shop window full of gadgets, flat roof with a dish. Cell 4: a food hall with an open glass front showing counters, warm amber lights, fabric canopies, flat roof with water tanks and vents. Colours: warm sandstone, ivory white, brushed steel, teal glass, saffron, deep red and sun-gold accents, small cyan light details.

Clearly modern and high-tech: not medieval, not ancient, no mud brick, no thatch, no wooden doors, no pyramids. No ground, no sand, no street under the buildings, no cast shadows, no glow spilling onto the green, no people.
```

## Sheet 5: water gardens

```
Using the two reference images ONLY for camera angle, drawing style, outline weight and scale: a sprite sheet of 4 new separate buildings for a top-down 2D video game, on a flat solid pure green background (#00FF00) with no gradient, pattern or texture. Layout: an invisible 2 by 2 grid of equal square cells, exactly one building centred in each cell, clear green space between every building and on every side; nothing crosses from one cell into another. No labels, letters, numbers or text anywhere. No title, no frame, no poster layout.

Camera, exactly as in the references: seen from HIGH ABOVE. Each building is a straight front elevation: its front wall is a flat rectangle facing the viewer, parallel to the bottom edge of the image, and above it the flat roof is seen from above as a rectangle the same width; the roof fills the top half of the building. NOT isometric: no corner points at the viewer, no side walls visible, no diagonal edges. Straight crisp edges, a bold dark outline round each building, flat clean shading.

Subject: the WATER-GARDEN quarter of Solaris, a futuristic high-tech desert city of the far future in bright midday sun. Each building has three floors. Cell 1: a vertical-farm greenhouse block with glass floors full of green crops, white steel frame, flat roof with misting pipes and solar panels. Cell 2: a public bathhouse and spa of white ceramic and blue-glazed tiles, round porthole windows, a flat roof with a shallow glowing blue pool and palms. Cell 3: a narrow water-tower of brushed steel and glass with glowing blue water visible inside, pipes down its front, flat roof with a dish. Cell 4: a desalination plant of sandstone and steel, tall glass tanks of blue water on its flat roof, chrome pipes, cyan light strips. Colours: warm sandstone, ivory white, brushed steel, teal and aqua glass, fresh green plants, small cyan light details.

Clearly modern and high-tech: not medieval, not ancient, no mud brick, no thatch, no wooden doors, no pyramids. No ground, no sand, no street under the buildings, no cast shadows, no glow spilling onto the green, no people.
```

## Ground textures

Square image, no reference. Cut with `GRID=2 tools/cut_texture_sheet.py`; check with `tools/tile_check.py`.

```
Four square seamless tileable ground textures for a top-down 2D video game, arranged in an invisible 2 by 2 grid of equal square tiles that fill the whole image edge to edge with no gaps, borders, frames, labels, letters or text. Each texture is seen from exactly straight above (flat, no perspective, no horizon), evenly lit with no shadows and no vignette, and repeats seamlessly on all four sides.

Top left: a road surface for a futuristic desert city: smooth dark graphite solar-panel paving made of large flat panels with very thin seams and a faint blue-black sheen, slightly dusty with fine pale sand at the seams. Top right: a pedestrian sidewalk of large smooth pale cream composite stone slabs in a straight grid with thin seams, faintly dusty. Bottom left: a public plaza floor of pale sandstone and white tiles in a simple geometric sun-ray pattern with thin brass inlay lines. Bottom right: fine natural golden desert sand with soft gentle ripples, realistic, warm but not too bright or yellow.

Style: detailed, realistic 2D game textures in bright midday daylight, clean and modern, high-tech desert city. No objects, no plants, no people, no text.
```

## Bridge railing

Wide image (2:1). Solaris's bridges become the road itself carried across the river (seamless by construction,
`cityBridgeDraw`: the deck is the road, a railing strip down each side, a pier block at each corner cut from the strip's start), so
only the railing is drawn. Cut on one whole repeat into `surfaces/bridge-edge/`, 128px tall.

```
A single long horizontal strip of bridge railing for a top-down 2D video game, seen from directly above, filling the whole width of the image edge to edge and repeating seamlessly from its left end to its right end, on a flat solid pure green background (#00FF00) above and below it. The railing is a futuristic glass safety barrier: a brushed steel top rail along its full length, panels of clear teal-tinted glass between slim steel posts at even spacing, and one thin glowing cyan light line running along its base. At the far left end only, one square steel pier cap slightly wider than the railing, with a small sun-gold light at its centre. Clean modern high-tech style, a bold dark outline, flat clean shading, bright daylight. No text, no shadows, no glow spilling onto the green, nothing else in the picture.
```

## Hover cars and street props

Square image, reference = sheet 1. Cars into `props/car/`, the rest into clutter, cargo and tree slots.

```
Using the reference image ONLY for drawing style, outline weight and camera: a sprite sheet of separate objects for a top-down 2D video game, on a flat solid pure green background (#00FF00) with no gradient, pattern or texture. Layout: an invisible 3 by 3 grid of equal square cells, exactly one object centred in each cell, with clear green space around every object; nothing crosses from one cell into another. No labels, letters, numbers or text anywhere. No title, no frame.

Camera: seen from HIGH ABOVE, the object's top seen from above and its front facing the bottom of the image, not isometric, no perspective. Bold dark outline round each object, flat clean shading, like the reference.

Objects for the streets of Solaris, a futuristic high-tech desert city in bright midday sun: cell 1, a sleek white-and-gold hover car seen from above, pointing right, no wheels, a soft cyan glow strip underneath its edge; cell 2, a compact sand-coloured hover utility van pointing right; cell 3, a small teal two-seat hover pod pointing right; cell 4, a solar charging post of brushed steel with a small cyan screen; cell 5, a modern planter box of white ceramic with a desert agave; cell 6, a tall date palm in a round steel planter seen from above (its leafy crown spreading out); cell 7, a shade sail on two steel posts with a bench under it; cell 8, a vending kiosk of white composite with a glowing gold panel without letters; cell 9, a row of three stacked cargo crates of graphite and orange with steel straps.

Colours: ivory white, warm sandstone, brushed steel, graphite, teal, sun-gold, small cyan lights. Clearly modern and high-tech, nothing medieval or ancient. No ground under the objects, no cast shadows, no glow spilling onto the green, no people.
```

## Still to write once these are in

- Landmarks (to replace the pyramid, obelisk, sphinx and fountain), ruins and walkable gardens in the same style.
- New Solaris enemies (owner asked for them in Canva), drawn as four-frame walk sheets (`tools/art-refresh/creature-walk-prompt.md`).
