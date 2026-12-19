# Solaris: ground, road and edges to match the new buildings (Round 794)

Owner (Dec 19): "Think our texture tiles for ground and road and edges don't go well with the buildings, we need the color
scheme to go well and really pop." The buildings (sheets 1-7) are ivory and sandstone with teal glass, brushed steel,
saffron, sun-gold and small cyan lights; the old ground sheet (Round 516) is muddy desert earth. Two prompts, each complete on
its own, in the layouts `tools/cut_texture_sheet.py` (9 tiles) and `tools/cut_edge_strips.py` (5 strips) cut. The road is a
warm caramel bronze so it reads clearly against the ivory paving.

## 1. Ground textures (9 seamless tiles)

```
A sprite sheet of 9 seamless ground textures for a top-down 2D game, matching a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel, saffron sun-sails, sun-gold trim and small cyan light details), drawn in clean, crisp game art with thin dark line work.

LAYOUT: a grid of 3 columns by 3 rows of equal SQUARE tiles, each tile filling its whole square, with a thin flat pure green (#00FF00) gap between tiles and round the edge of the sheet. No labels, numbers, letters or text anywhere.

EVERY TILE IS SEAMLESS: the pattern runs off all four edges and continues exactly on the opposite edge, so the tile repeats without any visible seam or border. No frame, vignette, edge shading or darker rim on any tile; no single big feature in the middle; even detail spread across the whole square. NO TILE HAS A DIRECTION: no stripes, rows, planks or grain running one way, so each tile looks right on a street running across or down.

VIEW: straight down from above (flat ground, no perspective, no horizon).

ROW 1: (1) the city ground: large smooth ivory and pale sandstone paving slabs in a mixed square pattern, with very thin sun-gold seams; (2) the sidewalk: small square ivory tiles with thin warm grey seams and a few tiny teal tiles scattered; (3) the street: smooth warm caramel-bronze resin road surface, clearly darker and richer than the paving, with faint fine speckles and tiny gold glints.
ROW 2: (4) a plaza: polished ivory stone with a fine teal and gold geometric mosaic inlay spread evenly; (5) a cargo yard: warm sandstone ground with flush brushed-steel plates and small bolts; (6) a market floor: saffron and ivory ceramic tiles in a simple checker of small squares.
ROW 3: (7) a river bank: clean golden sand with soft ripples; (8) RIVER WATER seen from above: clear bright turquoise water with soft light ripples, even all over; (9) a garden path: fine ivory and pale gold gravel with tiny teal pebbles.

STYLE: the same style as the buildings: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise. Bright, clean and saturated sun-lit colours that pop: warm ivory, sandstone, caramel bronze, saffron, sun-gold, turquoise and teal. No green anywhere in the art. Calm enough that buildings and people stand out on top.

NOT IN THE PICTURE: no objects standing on the ground, no buildings, no people, no shadows, no lines or markings on the streets.
```

## 2. Edges (5 seamless strips)

```
A sprite sheet of 5 seamless horizontal edge strips for a top-down 2D game, matching a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel, saffron sun-sails, sun-gold trim and small cyan light details), drawn in clean, crisp game art with thin dark line work.

LAYOUT: 5 long horizontal strips stacked one above the other, each strip 8 times as long as it is tall, filling the width of the sheet, with a thin flat pure green (#00FF00) gap between strips and round the edge of the sheet. No labels, numbers, letters or text anywhere.

EVERY STRIP IS SEAMLESS ALONG ITS LENGTH: its left end continues exactly into its right end, so it repeats sideways with no visible seam, and it has the same height and look along its whole length. No end caps, no corners, no frame.

VIEW: straight down from above, the strip lying flat along the ground, its top edge facing one side and its bottom edge the other.

STRIP 1: a kerb: a straight ivory stone kerb with a thin sun-gold top edge and a row of small cyan light dots, between a street and a sidewalk.
STRIP 2: a yard rail: a low railing of brushed-steel posts joined by a teal glass panel and a gold handrail, seen from above.
STRIP 3: a garden rim: a border of smooth sandstone blocks with small turquoise ceramic caps.
STRIP 4: a bridge rail: a railing of white composite posts with a teal glass panel and a slim gold handrail, a small cyan light on every post.
STRIP 5: the river's edge: a straight lip of ivory stone blocks with a thin gold trim line, its outer side stepping down to the water.

STYLE: the same style as the buildings: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise. Bright, clean and saturated sun-lit colours that pop: warm ivory, sandstone, saffron, sun-gold, turquoise and teal, brushed steel. No green anywhere in the art.

NOT IN THE PICTURE: no objects, no buildings, no people, no shadows, no glow spilling onto the background.
```

## 3. All at once, for Gemini (owner, Dec 19: "give me a texture prompt for Gemini to make it all at once")

Prompts 1 and 2 in one picture: the top part is cut with `tools/cut_texture_sheet.py`, the strips with
`tools/cut_edge_strips.py` (the sheet split at the widest green band between the tile grid and the first strip).

```
One sprite sheet, in a tall portrait picture (2:3), of 9 seamless ground textures and 5 seamless edge strips for a top-down 2D game, matching a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel, saffron sun-sails, sun-gold trim and small cyan light details), drawn in clean, crisp game art with thin dark line work.

BACKGROUND AND LAYOUT: a flat solid pure green (#00FF00) background with no gradient, pattern or texture. The top two thirds of the picture: a grid of 3 columns by 3 rows of equal SQUARE tiles, each tile filling its whole square, with a thin green gap between tiles. Then a wide green gap. The bottom third: 5 long horizontal strips stacked one above the other, each filling the width of the picture, with a thin green gap between strips. A thin green gap round the edge of the whole sheet. No labels, numbers, letters or text anywhere.

EVERY TILE IS SEAMLESS: its pattern runs off all four edges and continues exactly on the opposite edge, so the tile repeats without any visible seam or border. No frame, vignette, edge shading or darker rim on any tile; no single big feature in the middle; even detail spread across the whole square. NO TILE HAS A DIRECTION: no stripes, rows, planks or grain running one way.

EVERY STRIP IS SEAMLESS ALONG ITS LENGTH: its left end continues exactly into its right end, the same height and look along its whole length. No end caps, no corners, no frame.

VIEW: straight down from above, everything flat on the ground, no perspective, no horizon.

TILES, ROW 1: (1) the city ground: large smooth ivory and pale sandstone paving slabs in a mixed square pattern, with very thin sun-gold seams; (2) the sidewalk: small square ivory tiles with thin warm grey seams and a few tiny teal tiles scattered; (3) the street: smooth warm caramel-bronze resin road surface, clearly darker and richer than the paving, with faint fine speckles and tiny gold glints.
TILES, ROW 2: (4) a plaza: polished ivory stone with a fine teal and gold geometric mosaic inlay spread evenly; (5) a cargo yard: warm sandstone ground with flush brushed-steel plates and small bolts; (6) a market floor: saffron and ivory ceramic tiles in a simple checker of small squares.
TILES, ROW 3: (7) a river bank: clean golden sand with soft ripples; (8) river water seen from above: clear bright turquoise water with soft light ripples, even all over; (9) a garden path: fine ivory and pale gold gravel with tiny teal pebbles.

STRIPS, top to bottom: (1) a kerb: a straight ivory stone kerb with a thin sun-gold top edge and a row of small cyan light dots; (2) a yard rail: a low railing of brushed-steel posts joined by a teal glass panel and a gold handrail; (3) a garden rim: a border of smooth sandstone blocks with small turquoise ceramic caps; (4) a bridge rail: white composite posts with a teal glass panel and a slim gold handrail, a small cyan light on every post; (5) the river's edge: a straight lip of ivory stone blocks with a thin gold trim line, its outer side stepping down to the water.

STYLE: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise. Bright, clean and saturated sun-lit colours that pop: warm ivory, sandstone, caramel bronze, saffron, sun-gold, turquoise and teal, brushed steel. No green anywhere in the art. The ground calm enough that buildings and people stand out on top.

NOT IN THE PICTURE: no objects standing on the ground, no buildings, no people, no shadows, no glow spilling onto the green, no lines or markings on the streets.
```

## 4. Ruins, walkable gardens and street clutter, for Gemini (owner, Dec 19: "another prompt for things you need from Gemini")

Replaces the last old-style Solaris pictures: the mud-brick and pyramid ruins (`ruinpic-*`, two per quarter), the walkable
garden lots (`parkpic-*`) and the clay jars, pottery and bones of the street clutter. A 4 x 5 grid, cut with
`COLS=4 ROWS=5 tools/cut_object_sheet.py`. Rows 1-2 ruins (homes, homes, tech, tech, market, market, garden, garden), rows 3-4
gardens in the same order, row 5 clutter.

```
One sprite sheet, in a portrait picture (4:5), of 20 separate pictures for a top-down 2D video game set in Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel, saffron sun-sails, sun-gold trim and small cyan light details), drawn in clean, crisp game art with a bold dark outline round each picture and flat clean shading.

BACKGROUND AND LAYOUT: a flat solid pure green (#00FF00) background with no gradient, pattern or texture. An invisible grid of 4 columns by 5 rows of equal cells, exactly one picture centred in each cell, clear green space between every picture and on every side; nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout.

CAMERA: seen from HIGH ABOVE, exactly like a top-down city game. A building or ruin is a straight front elevation: its front wall a flat rectangle facing the viewer, parallel to the bottom edge of the picture, and above it the roof seen from above as a rectangle the same width, filling the top half. NOT isometric: no corner pointing at the viewer, no side walls, no diagonal edges. Gardens are flat ground seen straight down.

ROWS 1 AND 2: EIGHT RUINS, each a damaged three-floor building of this same futuristic city, filling most of its cell, with a broken roof and some floors missing, scorched panels, cracked teal glass, bent steel beams and a little rubble at its foot, still clearly modern and high-tech (never ancient, no pyramids, no columns, no mud brick, no arches). Row 1: (1) a broken ivory apartment block with collapsed balconies; (2) a half-fallen slim sandstone tower of flats; (3) a gutted solar research lab with shattered solar panels on its roof; (4) a toppled steel relay tower lying beside its cracked base. Row 2: (5) a burnt-out glass-fronted bazaar hall with torn saffron sun-sails; (6) a collapsed food hall with a caved-in roof; (7) a cracked greenhouse tower with its glass broken and dry plants; (8) a broken water works with split steel tanks.

ROWS 3 AND 4: EIGHT WALKABLE GARDENS, each a small flat rectangular courtyard seen straight down, filling most of its cell, with paths of ivory stone people can walk on and low planting between them; no walls round them, no buildings. Row 3: (9) a palm court with four palms in round teal planters and white benches; (10) a herb garden of neat raised beds with steel edges; (11) a solar shade garden under a small solar-panel canopy, with sand and succulents; (12) a water garden with a long narrow turquoise rill and stepping stones. Row 4: (13) a date grove of small palms in rows on golden sand; (14) a rooftop-style terrace of ivory tiles with saffron sun-sails and potted plants; (15) a mosaic fountain square with a small round turquoise fountain; (16) a reed channel garden with a curving turquoise stream and reeds.

ROW 5: FOUR SMALL STREET OBJECTS, each drawn small in the middle of its cell, about one third of the cell's size: (17) a white composite planter with a small palm; (18) a solar bench of ivory stone with a small solar panel back; (19) a steel water kiosk with a glass dome and a cyan light; (20) a round recycling pod of white and teal.

STYLE: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise. Bright, clean, saturated sun-lit colours that pop: warm ivory, sandstone, caramel bronze, saffron, sun-gold, turquoise and teal, brushed steel; plants in clear leafy colours, but no pure bright green that matches the background. No green glow, no green outline.

NOT IN THE PICTURE: no ground or street outside each picture, no cast shadows, no glow spilling onto the green, no people, no vehicles, no text.
```

## 5. Yard pieces, for Gemini (Round 795: the pixel caravan and market pieces were removed as less sharp; yards are open floor until these come)

A 3 x 3 grid, cut with `COLS=3 ROWS=3 tools/cut_object_sheet.py` into `props/cargo/`; rows 1-2 caravan yards (`yardSets.cargo`), row 3 market yards (`yardSets.market`).

```
One sprite sheet, in a square picture, of 9 separate pictures for a top-down 2D video game set in Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone with teal glass, brushed steel, saffron cloth, sun-gold trim and small cyan light details), drawn in clean, crisp game art with a bold dark outline round each picture and flat clean shading, as sharp and detailed as a modern hand-drawn game.

BACKGROUND AND LAYOUT: a flat solid pure green (#00FF00) background with no gradient, pattern or texture. An invisible grid of 3 columns by 3 rows of equal cells, exactly one object centred in each cell and filling about two thirds of it, clear green space between every object and on every side; nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout.

CAMERA: seen from HIGH ABOVE, exactly like a top-down city game, the same view for every object: its front side a flat shape facing the viewer, parallel to the bottom edge of the picture, and its top seen from above above it. NOT isometric: no corner pointing at the viewer, no diagonal edges, no side faces.

OBJECTS (cargo yard pieces, waist to head height of a person): Row 1: (1) a white cargo pod with teal stripes and a small cyan light; (2) a hovering flat cargo cart of brushed steel loaded with sealed boxes; (3) a neat stack of ivory and steel crates with saffron straps. Row 2: (4) two parked sleek hover bikes side by side; (5) a tall cylindrical steel water tank with a teal glass gauge; (6) a small square drone landing pad with a parked white delivery drone. Row 3 (market yard pieces): (7) a solar-roofed market stall with fruit crates under a saffron awning; (8) a steel rack hanging bright woven cloths in saffron, teal and ivory; (9) a modern water pump station of ivory stone with a steel spout and a cyan light.

STYLE: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise, no pixel art. Bright, clean, saturated sun-lit colours that pop: warm ivory, sandstone, caramel bronze, saffron, sun-gold, turquoise and teal, brushed steel; no pure bright green that matches the background, no green glow, no green outline.

NOT IN THE PICTURE: no ground under the objects, no cast shadows, no glow spilling onto the green, no people, no animals, no text.
```
