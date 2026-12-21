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

## 6. The road, for Gemini (owner: "a more futuristic desert road")

One seamless tile, the `road-wet` texture (`surfaces/road/`), drawn at 0.4 (`texScale`). Run `python3 tools/tile_check.py` on it.

```
One single square seamless tileable texture for a top-down 2D video game, seen from straight above: the road surface of Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel, saffron sun-sails and small cyan light details). The road is a smooth, modern engineered surface: large flat interlocking panels of warm caramel-bronze composite, joined by thin straight seams of brushed steel, with a few slim inlaid strips of teal glass and tiny cyan light dots along some seams, a very light dusting of fine golden sand in the seams, and subtle sun-baked variation in tone so it never looks flat. No lane markings, no arrows, no painted lines, no text.

SEAMLESS: the texture tiles perfectly in every direction: its left edge continues exactly into its right edge and its top edge into its bottom edge, with no visible border, frame, vignette or lighter or darker edges. The pattern is even all over, with no single large feature that would show as a repeat.

VIEW: straight down, flat, no perspective, no horizon, no shadows of objects, no objects standing on it.

STYLE: clean, crisp, modern hand-drawn game art with thin dark line work and flat colours with light, simple shading; bright, clean, saturated sun-lit colours that pop: caramel bronze, sandstone, brushed steel, teal and a little cyan; no pure bright green. No photo texture, no blur, no noise, no pixel art.

The whole image is the texture, edge to edge: no background, no border, no title, no labels, no text.
```

## 7. Both bridges, for Gemini (owner: "need more modern bridge")

The rules for every bridge prompt (Round 585, `tools/art-refresh/sky-gen-prompts.md`): both bridges in one picture; mirror-image ends
ending in a flat landing; everything upright at both ends; each bridge whole and in three pieces at one scale. Replaces the grand
sandstone bridge (`props/bridge/`: west, mid, east, north, vmid, south); measure the new pieces into the theme's bridge settings.

```
A sprite sheet of one modern futuristic river bridge drawn twice, once running east to west and once running north to south, for a top-down 2D game set in Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel, saffron sun-sails, sun-gold trim and small cyan light details, its roads paved in caramel-bronze composite panels), drawn in clean, crisp game art with dark outlines. On a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background.

THE BRIDGE: a sleek modern bridge carrying a road over a turquoise desert river: a wide flat deck of caramel-bronze composite road panels with thin brushed-steel seams, a slim ivory walkway strip along both long edges, and low balustrades of clear teal glass panels in slim brushed-steel frames along both long sides, with a thin bright cyan light line along the top of each balustrade; slim white solar lamp posts with small solar panels and cyan lights stand along the balustrades at even spacing; a few small saffron sun-sail canopies may hang from the lamp posts. AT EACH END a pair of tall slim white gate pylons with sun-gold trim and a small cyan light at the top, standing ON the deck's two end corners, inside the deck's width, and a short flat landing plate of ivory paving, as wide as the bridge, that ends the deck with a straight edge. Nothing is drawn past either landing plate. THE TWO ENDS OF EACH BRIDGE ARE MIRROR IMAGES, THE SAME LENGTH AND THE SAME WIDTH AS THE DECK. Nothing old-fashioned: no stone arches, no wooden planks, no ropes, no columns.

EVERYTHING STANDS UPRIGHT: every pylon, post, lamp and canopy in every piece stands the right way up, its cap, light or top at the top of the image, at both ends of both bridges. The pylons at the south end of the north-south bridge stand upright on the deck exactly like the ones at its north end: never upside down, never hanging below the deck, never mirrored top to bottom.

LAYOUT: two bands, one above the other, with clear green space between every piece and round the edge of the sheet. No labels, numbers, letters or text anywhere.
TOP BAND, THE EAST-WEST BRIDGE: its deck runs from left to right, its two long sides (with the balustrades) are its top and bottom edges. ROW 1: the whole bridge, about 4 times as wide as it is tall, centred. ROW 2: the same bridge cut into three separate pieces side by side, at exactly the same scale and height as in row 1: the WEST END (the left landing plate, the left pair of pylons and the first part of the deck; its right edge a straight vertical cut through the deck), the MIDDLE SECTION (a square length of deck with balustrades, one lamp post on each side in its middle; its left and right edges straight vertical cuts; it repeats seamlessly, its right edge continuing exactly into its left), and the EAST END (the last part of the deck, the right pair of pylons and the right landing plate; its left edge a straight vertical cut matching the middle section).
BOTTOM BAND, THE NORTH-SOUTH BRIDGE: its deck runs from top to bottom, its two long sides (with the balustrades) are its left and right edges, straight vertical lines. COLUMN 1: the whole bridge, about 4 times as tall as it is wide. COLUMNS 2 AND 3: the same bridge cut into three separate pieces at exactly the same scale and width as in column 1: the NORTH END (top of column 2: the top landing plate, the top pair of pylons and the first part of the deck; its bottom edge a straight horizontal cut), the MIDDLE SECTION (bottom of column 2: a square length of deck, one lamp post on each side in its middle; straight horizontal cuts top and bottom; it repeats seamlessly, its top edge continuing exactly into its bottom), and the SOUTH END (column 3: the last part of the deck, the bottom pair of pylons, standing upright, and the bottom landing plate; its top edge a straight horizontal cut matching the middle section; the same length as the north end).

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point), like the buildings: you see each deck from above, and the pylons, posts and lamps standing up with a little of their south-facing front showing, on both bridges. The decks themselves are flat, so their long edges are straight lines.

STYLE: detailed 2D game art, crisp clean shapes and thin dark line work, flat colours with light, simple shading, a 1-pixel dark outline round each piece. Bright, clean, saturated sun-lit colours that pop: ivory white, sandstone, caramel bronze, sun-gold, turquoise and teal glass, brushed steel, small cyan lights. No pure bright green anywhere in the bridge, no green glow, no green outline.

NOT IN THE PICTURE: no water, no river, no riverbank, no ground beyond the landing plates, no road beyond the bridges; no cast shadows; no glow spilling onto the green background; no people or vehicles; nothing floating between the pieces.
```

## 9. A simpler bridge, for Gemini (Round 805, owner: "they need a new simpler design with no glass edges")

Replaces section 7's glass bridge (`props/bridge/`); cut with `tools/cut_solaris_bridges.py` (point `SRC` at the new sheet). The ends
still start on the river's sand (owner: "keep the bridges starting on the sand").

```
A sprite sheet of one simple modern river bridge drawn twice, once running east to west and once running north to south, for a top-down 2D game set in Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel and sun-gold trim, its roads plain caramel-brown with white lane markers), drawn in clean, crisp game art with dark outlines. On a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background.

THE BRIDGE: a plain, simple, solid modern bridge carrying a road over a turquoise desert river: a wide flat deck of smooth caramel-brown road surface, the same colour as the city's roads, with a dashed white line down its centre; along both long edges a low solid parapet wall of smooth ivory sandstone with a thin sun-gold cap stripe along its top. NO GLASS ANYWHERE: no glass panels, no see-through railings, no balustrades, no lamp posts, no canopies, no cables. AT EACH END one short square ivory post with a sun-gold cap on each corner of the deck, standing ON the deck inside its width, and a short flat landing plate of ivory paving, as wide as the bridge, that ends the deck with a straight edge. Nothing is drawn past either landing plate. THE TWO ENDS OF EACH BRIDGE ARE MIRROR IMAGES, THE SAME LENGTH AND THE SAME WIDTH AS THE DECK. Clean and uncluttered: large plain surfaces, few details. Nothing old-fashioned: no stone arches, no wooden planks, no ropes, no columns.

EVERYTHING STANDS UPRIGHT: every post in every piece stands the right way up, its cap at the top of the image, at both ends of both bridges. The posts at the south end of the north-south bridge stand upright on the deck exactly like the ones at its north end: never upside down, never hanging below the deck, never mirrored top to bottom.

LAYOUT: two bands, one above the other, with clear green space between every piece and round the edge of the sheet. No labels, numbers, letters or text anywhere.
TOP BAND, THE EAST-WEST BRIDGE: its deck runs from left to right, its two long sides (with the parapets) are its top and bottom edges. ROW 1: the whole bridge, about 4 times as wide as it is tall, centred. ROW 2: the same bridge cut into three separate pieces side by side, at exactly the same scale and height as in row 1: the WEST END (the left landing plate, the left pair of posts and the first part of the deck; its right edge a straight vertical cut through the deck), the MIDDLE SECTION (a square length of plain deck with its parapets; its left and right edges straight vertical cuts; it repeats seamlessly, its right edge continuing exactly into its left), and the EAST END (the last part of the deck, the right pair of posts and the right landing plate; its left edge a straight vertical cut matching the middle section).
BOTTOM BAND, THE NORTH-SOUTH BRIDGE: its deck runs from top to bottom, its two long sides (with the parapets) are its left and right edges, straight vertical lines. COLUMN 1: the whole bridge, about 4 times as tall as it is wide. COLUMNS 2 AND 3: the same bridge cut into three separate pieces at exactly the same scale and width as in column 1: the NORTH END (top of column 2: the top landing plate, the top pair of posts and the first part of the deck; its bottom edge a straight horizontal cut), the MIDDLE SECTION (bottom of column 2: a square length of plain deck; straight horizontal cuts top and bottom; it repeats seamlessly, its top edge continuing exactly into its bottom), and the SOUTH END (column 3: the last part of the deck, the bottom pair of posts, standing upright, and the bottom landing plate; its top edge a straight horizontal cut matching the middle section; the same length as the north end).

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point), like the buildings: you see each deck from above, and the parapets and posts standing up with a little of their south-facing front showing, on both bridges. The decks themselves are flat, so their long edges are straight lines.

STYLE: detailed 2D game art, crisp clean shapes and thin dark line work, flat colours with light, simple shading, a 1-pixel dark outline round each piece. Bright, clean, sun-lit colours: ivory white, sandstone, caramel brown, sun-gold. No pure bright green anywhere in the bridge, no green glow, no green outline.

NOT IN THE PICTURE: no water, no river, no riverbank, no ground beyond the landing plates, no road beyond the bridges; no cast shadows; no glow spilling onto the green background; no people or vehicles; nothing floating between the pieces.
```

## 10. Bridge edges that go round the road, for Gemini (Round 808, owner: "generate a prompt that builds perfect edges around a road to make it look like a bridge")

No deck and no landing plate: the game draws its own road (lanes and kerbs) across the river and lays these rails along both
sides of it, so nothing is matched to the road and nothing covers it. Every piece is a thin strip that tiles along the road; posts
stand on the outer side only. Cut into `props/bridge-rail/`.

```
A sprite sheet of bridge side rails for a top-down 2D game set in Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel and sun-gold trim, its roads plain caramel-brown with white lane markers), drawn in clean, crisp game art with dark outlines. On a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background.

WHAT THEY ARE: the two side edges of a simple modern road bridge over a turquoise desert river, drawn WITHOUT the road between them. The game places one rail along each side of its own road, so the road itself is never drawn here. Each rail is ONE LONG NARROW STRIP: on its inner side (the side the road would be on) a low solid parapet wall of smooth ivory sandstone with a thin sun-gold cap stripe along its top; on its outer side (the side the water would be on) a narrow ledge of the bridge's ivory edge with a thin darker sandstone fascia below it. Square ivory posts with sun-gold caps stand in the parapet at even spacing, sitting INSIDE the strip's width or bulging only to the OUTER side, never into the road side. The inner edge of every strip is one perfectly straight clean line along its whole length, so it sits flush against the road. NO GLASS ANYWHERE: no glass panels, no railings you can see through, no lamp posts, no cables, no canopies. Clean and uncluttered: large plain surfaces, few details.

THE ENDS: each rail ends at both ends in a slightly wider square end post (an abutment pillar) of ivory sandstone with a sun-gold cap, standing on the outer side of the strip; its inner edge stays on the same straight line as the rest of the rail. The two ends of every rail are mirror images of each other, the same size.

THE PIECES, each one separate, with clear green space between every piece and round the edge of the sheet, all at the same scale (each strip the same thickness):
ROW 1, THE NORTH RAIL of an east-west bridge (road below it): a horizontal strip, its straight inner edge along its BOTTOM; three pieces side by side: the WEST END (end post and the start of the rail, its right edge a straight vertical cut), the MIDDLE SECTION (a length of plain rail with one post, straight vertical cuts at both ends, repeating seamlessly, its right edge continuing exactly into its left), the EAST END (the end of the rail and the end post, its left edge a straight vertical cut).
ROW 2, THE SOUTH RAIL of the same bridge (road above it): the same three pieces, its straight inner edge along its TOP, and because the view is tilted you also see the parapet's front face, a band of ivory wall below its cap.
ROW 3, THE WEST RAIL of a north-south bridge (road to its right): a vertical strip, its straight inner edge along its RIGHT side; three pieces side by side: the NORTH END (end post and the start of the rail, its bottom edge a straight horizontal cut), the MIDDLE SECTION (straight horizontal cuts top and bottom, repeating seamlessly, its top edge continuing exactly into its bottom), the SOUTH END (the end of the rail and the end post, its top edge a straight horizontal cut).
ROW 4, THE EAST RAIL of the same bridge (road to its left): the same three pieces, its straight inner edge along its LEFT side; it is the west rail mirrored left to right.

EVERYTHING STANDS UPRIGHT: every post and end post in every piece stands the right way up, its cap at the top of the image, at both ends of every rail. The posts at the south end of the north-south rails stand upright exactly like the ones at the north end: never upside down, never hanging below, never mirrored top to bottom.

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point), like the buildings: you see the tops of the parapets and posts, and a little of their south-facing fronts. The strips are straight: their long edges are straight lines.

STYLE: detailed 2D game art, crisp clean shapes and thin dark line work, flat colours with light, simple shading, a 1-pixel dark outline round each piece. Bright, clean, sun-lit colours: ivory white, sandstone, sun-gold. No pure bright green anywhere in the rails, no green glow, no green outline. No labels, numbers, letters or text anywhere.

NOT IN THE PICTURE: no road, no deck, no landing plates, no water, no river, no riverbank, no ground; no cast shadows; no glow spilling onto the green background; no people or vehicles; nothing floating between the pieces.
```

## 8. Solaris's interactable objects, for Gemini (Round 797, owner: "The sun dial needs to be deleted and replaced it looks bad", "the interact sun dial")

Replaces the pixel-art lore sundial (`sol-sundial`), merchant, Cardsmith and map chest, and the older painted shrine, waypoint,
sun mirror, sun vault, supply cache, campfire and sealed cache (`assets/items/poi/`, `SOLARIS_POI_ART` and `WORLD_POI_ART.elaris`
in `assets/cardsmith.js`). A 4 x 3 grid, cut with `COLS=4 ROWS=3 MAX=256 tools/cut_object_sheet.py` into `assets/items/poi/`.

```
One sprite sheet, in a landscape picture (4:3), of 12 separate interactable objects for a top-down 2D video game set in Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel, saffron sun-sails, sun-gold trim and small cyan light details), drawn in clean, crisp game art with a bold dark outline round each picture and flat clean shading, as sharp and detailed as a modern hand-drawn game.

BACKGROUND AND LAYOUT: a flat solid pure green (#00FF00) background with no gradient, pattern or texture. An invisible grid of 4 columns by 3 rows of equal cells, exactly one object centred in each cell and filling about three quarters of it, clear green space between every object and on every side; nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout.

CAMERA: seen from HIGH ABOVE, like a top-down city game, the same view for every object: its front side facing the viewer, parallel to the bottom edge of the picture, its top seen from above, standing up with a little of its front showing. NOT isometric: no corner pointing at the viewer, no diagonal edges, no side faces.

OBJECTS: Row 1: (1) a lore pillar: a slim ivory and sun-gold column with a glowing cyan holographic sun disc floating above it and a teal glass panel of light glyphs on its front; (2) a merchant's stall: a compact ivory market cart with a saffron sun-sail awning, small teal glass display cases of potions and gadgets, and a friendly merchant standing beside it in practical muted desert clothes (a light sand-coloured jacket and trousers, short natural dark hair, no uniform, no insignia); (3) a Cardsmith's workbench: an ivory and brushed-steel worktable with a small glowing cyan card press, a few blank glowing cards fanned on it and a sun-gold lamp arm; (4) a treasure chest: a sturdy ivory and sun-gold chest with teal glass inlays and a small cyan light on its lock. Row 2: (5) a waypoint: a round ivory teleport pad with a sun-gold ring and a soft cyan beam of light rising from its centre; (6) a shrine: a small ivory stone altar with a sun-gold sun emblem and a floating teal crystal above it; (7) a sun mirror: a tall brushed-steel stand holding a round polished solar mirror with a sun-gold rim, tilted toward the sky; (8) a sun vault: a small strong square vault of ivory armour plates with a round sun-gold door and cyan lights. Row 3: (9) a supply cache: a stack of white and teal cargo cases under a small saffron cover; (10) a campfire: a modern round steel fire pit with a warm orange flame, ringed by ivory stone seats; (11) a sealed cache: a heavy ivory and steel case with a glowing saffron seal across its lid; (12) a second lore pillar, a little different: a low ivory plinth with a slowly turning teal glass globe of light glyphs.

STYLE: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise, no pixel art. Bright, clean, saturated sun-lit colours that pop: ivory, sandstone, caramel bronze, saffron, sun-gold, turquoise and teal, brushed steel, small cyan lights; no pure bright green anywhere in the objects, no green glow, no green outline.

NOT IN THE PICTURE: no ground or street under the objects, no cast shadows, no glow spilling onto the green, no text.
```

## 11. Street lights, traffic lights and signs, for Gemini (Round 813, owner: "I think we are missing street lights and signs and stuff like that no?")

Solaris has had no street furniture since Round 484 (owner then: "no lamps in the desert"); its old brass lantern doesn't fit the
futuristic city. The game places lamps evenly along each kerb, one traffic light per crossing and a few signs, so each piece is one
upright object, cut into `props/lamp/`, `props/traffic-light/` and `props/sign-traffic/`.

```
A sprite sheet of street furniture for a top-down 2D game set in Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel and sun-gold trim, its roads plain caramel-brown with white lane markers), drawn in clean, crisp game art with dark outlines. On a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background.

THE PIECES: nine separate objects in a 3 by 3 grid, with wide clear green space between every piece and round the edge of the sheet, all at the same scale (as if each stood on the same pavement next to a person 1.8 metres tall), each standing upright on a small round or square base plate:
ROW 1, THREE STREET LIGHTS, each about 4.5 metres tall and slim: (1) a slender brushed-steel pole with a long curved arm and a flat teal-glass light bar at its end; (2) a tall ivory pole with a small solar panel on top and a ring light below it; (3) a twin-headed pole with two short arms, each holding a slim warm-white light. Each light shows only a small soft glow inside its lamp, never spilling outside the object.
ROW 2, THREE TRAFFIC LIGHTS, each about 3.5 metres tall: (1) a slim steel post with one tall rounded signal head facing the viewer, three lights stacked (red, amber, teal); (2) an ivory post with a short arm holding a horizontal signal head; (3) a short holographic crossing post with a walking-figure signal (a simple pictogram, no letters).
ROW 3, THREE STREET SIGNS, each about 2.5 metres tall, on one or two slim posts: (1) a round sign with a white arrow on a teal disc; (2) a triangular warning sign with an ivory face, gold border and a simple sun pictogram; (3) a rectangular holographic direction board with three plain arrows. Pictograms and arrows only: no letters, words or numbers.

EVERYTHING STANDS UPRIGHT: every pole, post and sign stands the right way up, its top at the top of the image.

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point), like the buildings: you see the tops of the lamps and the front faces of the signals and signs.

STYLE: detailed 2D game art, crisp clean shapes and thin dark line work, flat colours with light, simple shading, a 1-pixel dark outline round each piece. Bright, clean colours: ivory white, brushed steel, sun-gold, teal glass. No pure bright green anywhere in the objects, no green glow, no green outline. No labels, numbers, letters or text anywhere.

NOT IN THE PICTURE: no ground, no road, no pavement, no cast shadows, no glow spilling onto the green background, no people or vehicles, nothing floating between the pieces.
```

## 12. Solaris's remaining objects, for Gemini (Round 820, owner: "Review solaris for interactable objects that don't match the theme and color scheme and generate a new prompt to replace them all")

The review (every object Solaris draws, beside the Round 798 set from section 8, which matches): the four event pictures are the
forest's (`assets/items/poi/events/spring|ranger|seedpod|vines.webp`, mossy and dark, shared with Elaris), the boss door's
Sun-Seal Shard (`pieces/sun-seal-shard.webp`) is painterly molten gold, and Solaris's portal is the forest's mossy arch
(`assets/environment/elaris-portal.png`; the one to the city, `solaris-portal.webp`, is a purple neon city scene). This sheet
replaces all six with Solaris's own: a 3 x 2 grid, cut with `COLS=3 ROWS=2 MAX=256 tools/cut_object_sheet.py` into
`assets/items/poi/` as `solf-event-spring`, `solf-event-ranger`, `solf-event-seedpod`, `solf-event-vines`, `solf-shard` and
`solf-portal` (the events keep their names and effects: only Solaris's pictures change; Elaris keeps the forest ones).

```
One sprite sheet, in a landscape picture (3:2), of 6 separate interactable objects for a top-down 2D video game set in Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel, saffron sun-sails, sun-gold trim and small cyan light details), drawn in clean, crisp game art with a bold dark outline round each picture and flat clean shading, as sharp and detailed as a modern hand-drawn game.

BACKGROUND AND LAYOUT: a flat solid pure green (#00FF00) background with no gradient, pattern or texture. An invisible grid of 3 columns by 2 rows of equal cells, exactly one object centred in each cell and filling about three quarters of it, clear green space between every object and on every side; nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout.

CAMERA: seen from HIGH ABOVE, like a top-down city game, the same view for every object: its front side facing the viewer, parallel to the bottom edge of the picture, its top seen from above, standing up with a little of its front showing. NOT isometric: no corner pointing at the viewer, no diagonal edges, no side faces.

OBJECTS: Row 1: (1) a desert spring: a round ivory stone basin brimming with cool, clear turquoise water, fed by a small brushed-steel spout with a sun-gold rim, a few smooth sandstone steps round it and two small potted desert plants; (2) a wounded scout: a young woman in practical muted desert clothes (a light sand-coloured jacket and trousers, short natural brown hair, no uniform, no insignia) sitting against a low ivory wall with a bandage on her arm, a small ivory and teal med-kit case open beside her; (3) a glowing seedpod: a seedpod the size of a lantern, turquoise and sun-gold, pulsing with soft cyan light, set in a round ivory planter with a brushed-steel band. Row 2: (4) a tangled satchel: an old caramel leather satchel half buried under dry, thorny saffron and bronze desert vines, a small glint of sun-gold showing inside it; (5) a sun-seal shard: one jagged shard broken from a round sun disc of polished sun-gold, a few engraved sun rays and a thin teal glass inlay along its broken edge, glowing faintly; (6) a portal: a tall upright arch of ivory stone and sun-gold trim with a sun disc at its top and small cyan lights down its sides, the space inside the arch filled with a swirling bright turquoise and white light (no scene or city inside it).

STYLE: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise, no pixel art. Bright, clean, saturated sun-lit colours that pop: ivory, sandstone, caramel bronze, saffron, sun-gold, turquoise and teal, brushed steel, small cyan lights; no pure bright green anywhere in the objects (the plants are dusty sage and olive), no green glow, no green outline. No moss, no tree roots, no dark forest colours, no purple.

NOT IN THE PICTURE: no ground or street under the objects, no cast shadows, no glow spilling onto the green, no text.
```

## 13. Solaris's boss gate, for Gemini (Round 820, same review)

Solaris's sealed boss door (`assets/items/poi/elaris-gate-*.webp`, Round 651's sheet) is golden sandstone pillars with dark
wooden doors: the old desert look, not the ivory, sun-gold and teal city. One row of the Round 650 gate sheet
(`tools/art-refresh/door-prompts.md`), so `tools/cut_gate_sheet.py` can cut it as the `elaris` row once it takes a one-row sheet.

```
A sprite sheet for a 2D top-down adventure game: 4 gate pictures on a flat solid magenta (#FF00FF) background, in one row of 4 columns with clear space between them. No text, no labels, no ground and no shadows: only the gates on the magenta.

The gate belongs to Solaris, a bright futuristic high-tech desert city of the far future in midday sun: ivory white stone pillars with sun-gold trim and a sun disc on top of each, small cyan lights down their fronts; the doors are tall panels of teal glass framed in brushed steel and sun-gold; the lock is a glowing sun-gold sun seal in the middle of the closed doors.

The four pictures are the same gate:
Column 1: the gate seen from the front, CLOSED. Two pillars, one at the left and one at the right, with the closed doors filling the space between them. Wide and short.
Column 2: the same gate seen from the front, OPEN. The same two pillars in the same place, the doors swung wide open against the pillars, and the space between the pillars empty.
Column 3: the same gate seen from the side, CLOSED. A tall, thin picture: one pillar at the top, one pillar at the bottom, and the closed doors seen edge-on as a thin straight bar of steel and teal glass joining them.
Column 4: the same gate seen from the side, OPEN. The same tall, thin picture: the same two pillars at the top and bottom, with nothing between them, just empty magenta.

Every picture upright, never upside down. The pillars are exactly the same in the closed and open pictures. The lock glows only on the closed pictures. Clean, crisp game art with a bold dark outline and flat, simple shading, bright sun-lit colours: ivory, sandstone, sun-gold, turquoise and teal, brushed steel, small cyan lights. No wood, no dark brown, no pink, purple or magenta in the gate itself.
```

## 14. More yard pieces, for Gemini (Round 824, owner: no yard piece repeats in a room)

Solaris has 9 yard pieces (6 caravan, 3 market); with one of each a room, busy rooms run out and their last yards are left as
plain paving. Twelve more let every yard be filled. Cut with `COLS=4 ROWS=3 MAX=256 tools/cut_object_sheet.py` into
`assets/environment/solaris-gen/props/cargo/`, give each a size in `CITY_CARGO_SIZE` and add it to `GEN_THEMES.solaris.yardSets`.

```
One sprite sheet, in a landscape picture (4:3), of 12 separate yard objects for a top-down 2D video game set in Solaris, a bright futuristic high-tech desert city of the far future in midday sun (ivory white and warm sandstone buildings with teal glass, brushed steel, saffron sun-sails, sun-gold trim and small cyan light details), drawn in clean, crisp game art with a bold dark outline round each picture and flat clean shading, as sharp and detailed as a modern hand-drawn game.

BACKGROUND AND LAYOUT: a flat solid pure green (#00FF00) background with no gradient, pattern or texture. An invisible grid of 4 columns by 3 rows of equal cells, exactly one object centred in each cell and filling about three quarters of it, clear green space between every object and on every side; nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout.

CAMERA: seen from HIGH ABOVE, like a top-down city game, the same view for every object: its front side facing the viewer, parallel to the bottom edge of the picture, its top seen from above, standing up with a little of its front showing. NOT isometric: no corner pointing at the viewer, no diagonal edges, no side faces.

OBJECTS (each one different, each about waist-high to a person, things you would find in a caravan depot or a desert market yard): Row 1: (1) a stack of three ivory shipping cases with steel corners; (2) a low hover-sled loaded with rolled saffron cloth; (3) a teal glass solar battery cabinet with small cyan lights; (4) a round brushed-steel water cistern with a sun-gold band. Row 2: (5) a spice stall: a small counter under a saffron sun-sail with clay jars of red, gold and brown spices; (6) a fruit stall: a counter with baskets of dates, oranges and pomegranates under an ivory awning; (7) a rug stall: a frame hung with three woven rugs in saffron, teal and caramel; (8) a lantern and pottery stall: shelves of ivory and terracotta pots and small brass lanterns. Row 3: (9) a parked cargo drone, four rotors, ivory and teal; (10) a pallet of sealed sandstone-coloured sacks under a teal net; (11) a fuel pump post in ivory and steel with a cyan screen; (12) a wheeled tool chest in caramel and steel with its drawers half open.

STYLE: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise, no pixel art. Bright, clean, saturated sun-lit colours that pop: ivory, sandstone, caramel bronze, saffron, sun-gold, turquoise and teal, brushed steel, small cyan lights; no pure bright green anywhere in the objects (any plants are dusty sage and olive), no green glow, no green outline. No people, no animals, no purple.

NOT IN THE PICTURE: no ground or street under the objects, no cast shadows, no glow spilling onto the green, no text.
```
