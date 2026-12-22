# Elaris, techno-future forest city (Round 843)

Owner, with `reference.webp`: "this is the style i want to have for Elaris, techno future vibes with high tech ruins and also
sprawling podlike city as in the photo attached, generate prompts one at a time when you can"; then "can you push the art to be
more vibrant and even more impressive than sky isles": every prompt asks for saturated jewel-like colour, bright glowing
lights and rich detail.

What the reference shows, and what each prompt asks for:
- **Buildings:** tall slender towers of dark graphite steel standing in an old forest, stacked with round saucer-shaped pods.
  Each pod has a domed top and a ring of warm amber lights round its rim. The towers carry teal-cyan glowing screens and panels,
  and hanging lantern orbs, and are linked by pipes and walkways.
- **Ruins:** high-tech ruins: toppled pod towers and broken machinery, overgrown with moss, ferns and vines.
- **Forest:** a misty old-growth forest of tall trees, some in autumn orange and red, with a floor of ferns, moss and blue flowers.
- **Light:** soft misty daylight under the canopy; small teal and amber lights on everything.
- **Colours:** graphite and gunmetal, teal-cyan glow, warm amber and orange lights, deep forest green, autumn orange and red,
  blue flowers.

How the sheets are made:
- **Background:** flat **magenta** (#FF00FF), since the art has real greens. Cut with `KEY=magenta`, as the Sky Isles' were.
  The art itself carries no pink, magenta or purple.
- **Prompts:** each prompt is complete on its own (Round 494). Buildings use the camera that works for Solaris and the Sky
  Isles: front elevation, with the roof filling the top half.
- **Bridges** over Elaris's three lakes: side rails only, along a road the game draws over the water (Round 808).

The plan, one prompt at a time, in the order of the Sky Isles' (Rounds 833-840):
1. 16 buildings
2. 12 more buildings and 4 landmarks
3. textures and edges
4. ruins and walkable gardens
5. yard pieces, clutter, vehicles, trees, lamps, signs
6. lake shores and water dressing
7. bridge rails
8. map objects, events and the boss gate

Owner (after the first eight were in): "we need it to feel more like an overgrown techno city partially in ruins"; "the overgrowth
needs to be more random and not just rectangular areas, maybe we can combine texture tiles and pre generated graphics"; "lets just
try all 4": (1) moss tiles with drawn ragged edges, chosen by which corners are overgrown (a dual grid, 16 tiles); (2) a noise
map of where nature has won, thicker near ruins, gardens and lakes, thinner on main roads; (3) cut-out overgrowth pieces
scattered along the moss edges and round ruins; (4) vines along walls, kerbs and railings.
9. overgrowth tiles (techniques 1 and 2)
10. overgrowth pieces (technique 3)
11. vine strips (technique 4)

## Prompt 1: 16 buildings

Cut with `KEY=magenta tools/cut_building_sheet.py` (4x4). Quarters by row: canopy market, pod homes, relay works, grove
gardens (slots `building-market`, `-homes`, `-tech`, `-garden`).

```
A sprite sheet of 16 separate buildings for a top-down 2D video game, on a flat solid pure magenta background (#FF00FF) with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 4 columns by 4 rows of equal cells; each cell is a tall rectangle, 3 units wide by 4 units tall. Exactly one building in each cell, centred, with clear magenta space between every building and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout.

In every row, columns 1 and 2 are WIDE buildings and columns 3 and 4 are NARROW buildings:
- A WIDE building is as wide as its cell. Its roof fills the top half of the building and its front wall the bottom half.
- A NARROW building is two thirds as wide as its cell. Its roof fills the top half of the building and its front wall the bottom half.
Every building has three floors. All 16 share one scale: every floor is the same height in every building, and a doorway is the same height in every building.

CAMERA: seen from HIGH ABOVE. Each building is a straight front elevation: its front wall is a flat rectangle facing the viewer, parallel to the bottom edge of the image, and above it the roof is seen from above, the same width. Round pods and domes on the roof are seen from above as circles, inside the roof's edges. NOT isometric: no corner points at the viewer, no side walls visible, no diagonal edges. Straight crisp edges, a bold dark outline round each building, flat clean shading. Every window is whole; the ground floor has its doorway or shop opening.

THE WORLD: Elaris, a breathtaking techno-future city grown into an ancient enchanted forest, the most dazzling place in the game. Its buildings are sleek towers of polished graphite and gunmetal steel with chrome trim, stacked with round saucer-shaped pods that have glossy domed tops and bright rings of glowing amber and gold lights round their rims. Every building is alive with light: vivid glowing teal and cyan screens and light panels without any letters, neon light strips tracing its edges, rows of lit windows, hanging lantern orbs glowing warm gold, glowing pipes and cables carrying light between the parts, and lush emerald moss, bright ferns, trailing vines and little clusters of glowing blue flowers on every ledge. Rich, jewel-like colour and crisp, highly detailed craftsmanship, like premium hand-painted concept art for a top game.

ROW 1, the CANOPY MARKET quarter, bustling and dazzling: (1) a wide market hall of polished graphite steel with a row of open shop fronts under glowing amber awnings, stalls of bright fruit, crystals and gadgets, vivid teal screen panels between them, two big saucer pods ringed with gold lights on its roof; (2) a food hall with a sweeping glass front showing counters and warm golden lights, glowing steam vents, a large glossy domed pod and a cluster of glowing lantern orbs on its roof; (3) a narrow trader's tower with a vertical column of bright teal and cyan panels up its front and neon strips on its corners, a gleaming saucer pod crowning its roof; (4) a narrow repair shop with a wide roller door half open on a workshop lit in amber, glowing tools on hooks, bright cables coiled on its roof round a small pod.
ROW 2, the POD HOMES quarter, warm and lived-in: (1) a block of stacked round pod flats, each with a round window glowing warm gold and a balcony overflowing with emerald plants and orange blossoms, a moss-edged roof terrace with two domed pods and string lights; (2) a row of three joined pod houses with round glowing teal doors, gleaming solar panels and bright fern beds on the roof; (3) a narrow pod tower house, one glossy pod per floor stacked on a slim chrome stem, a domed pod on top ringed with amber lights; (4) a narrow forest cottage of dark steel and warm timber with round glowing windows, a carpet of emerald moss and glowing blue flowers on its roof and a hanging gold lantern orb.
ROW 3, the RELAY WORKS quarter, the glowing heart of the city's machines: (1) a wide power hall of gunmetal steel with a large hangar door and bright teal guide lights, a huge brilliantly glowing teal energy core crackling inside a ring of chrome clamps on its roof; (2) a signal relay station with banks of vivid teal screens on its front, a gleaming round dish and a lattice mast tipped with a bright amber beacon on its roof; (3) a narrow cooling tower with glowing pipes running up its front and pulsing amber warning lights, a round vent grille breathing teal light on its roof; (4) a narrow data spire with a brilliant vertical cyan light seam, a slim antenna and a small saucer pod ringed with gold lights on its roof.
ROW 4, the GROVE GARDENS quarter, bursting with colour: (1) a greenhouse of dark steel frames and sparkling glass full of emerald ferns, flame-orange shrubs and glowing blue flowers, its roof one big gleaming glass dome; (2) a seed vault of polished graphite stone with a round sealed door framed by bright teal light rings, a roof garden of emerald moss and glowing blue flowers; (3) a narrow water tower of chrome steel with a round glass tank of brilliant glowing teal water on its roof; (4) a narrow hydroponic tower with bright green crops behind tall glowing windows, and planting beds with small blazing orange-and-red autumn trees on its roof.

COLOURS: vibrant and saturated: polished graphite, gunmetal and chrome; brilliant glowing teal and cyan; warm glowing amber and gold; rich emerald green moss and ferns; blazing autumn orange and red leaves; glowing sapphire-blue flowers. High contrast between the dark steel and the bright lights, every building a jewel. Never pink, purple, violet or magenta in the buildings.

NOT IN THE PICTURE: no ground, paving, forest floor or trees under or behind the buildings; no fog over them; no cast shadows; no glow spilling onto the magenta; no people or animals; nothing floating between the buildings.
```

## Prompt 2: 12 more buildings and 4 landmarks

Cut with `KEY=magenta tools/cut_building_sheet.py` (4x4). Rows 1-3 are buildings, column 4 a slim pod spire (the reference's
tall stacked towers); row 4 is landmarks (keyed at up to 512px, Round 541).

```
A sprite sheet of 12 separate buildings and 4 grand monuments for a top-down 2D video game, on a flat solid pure magenta background (#FF00FF) with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 4 columns by 4 rows of equal cells; each cell is a tall rectangle, 3 units wide by 4 units tall. Exactly one building or monument in each cell, centred, with clear magenta space between every one and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout. Drawn at high resolution with crisp line work, so everything stays sharp when shown large.

ROWS 1 TO 3, BUILDINGS: in every row, columns 1 and 2 are WIDE buildings (as wide as the cell), column 3 is a NARROW building (two thirds as wide as the cell) and column 4 is a SLIM pod spire (half as wide as the cell). Every building's roof fills the top half of the building and its front wall the bottom half. Every building has three floors. All 12 share one scale: every floor is the same height in every building, and a doorway is the same height in every building.

ROW 4, MONUMENTS: each nearly fills its cell, drawn larger than a building's floor would suggest, standing on its own base.

CAMERA: seen from HIGH ABOVE. Each building is a straight front elevation: its front wall is a flat rectangle facing the viewer, parallel to the bottom edge of the image, and above it the roof is seen from above, the same width. Round pods and domes on the roof are seen from above as circles, inside the roof's edges. Monuments are seen the same way: their front faces the viewer and the bottom of the image, their top seen from above. NOT isometric: no corner points at the viewer, no side walls visible, no diagonal edges. Straight crisp edges, a bold dark outline round each one, flat clean shading. Every window is whole; the ground floor has its doorway or shop opening.

THE WORLD: Elaris, a breathtaking techno-future city grown into an ancient enchanted forest, the most dazzling place in the game. Its buildings are sleek towers of polished graphite and gunmetal steel with chrome trim, stacked with round saucer-shaped pods that have glossy domed tops and bright rings of glowing amber and gold lights round their rims. Every building is alive with light: vivid glowing teal and cyan screens and light panels without any letters, neon light strips tracing its edges, rows of lit windows, hanging lantern orbs glowing warm gold, glowing pipes and cables carrying light between the parts, and lush emerald moss, bright ferns, trailing vines and little clusters of glowing blue flowers on every ledge. Rich, jewel-like colour and crisp, highly detailed craftsmanship, like premium hand-painted concept art for a top game.

ROW 1: (1) a canopy arcade, a long graphite building with a row of shop fronts under glowing amber awnings and hanging gold lantern orbs, a line of small glossy saucer pods on its roof; (2) a pod apartment court with long balconies of emerald plants and flame-orange blossoms and windows glowing warm gold, a roof garden of ferns and small autumn trees round a glowing teal pool; (3) a narrow tea house of dark steel and warm timber with a round glowing doorway and paper-like amber light panels, a domed pod on its roof; (4) a slim pod spire: three glossy saucer pods ringed with amber lights stacked on a chrome stem, glowing teal panels between them, a bright lantern orb hanging from the top pod.
ROW 2: (1) a bio-lab of gunmetal steel with tall windows showing glowing teal tanks and green specimens, glass domes full of luminous plants on its roof; (2) a grand archive of polished graphite with tall teal-lit columns and a huge round glowing door, a big glass dome with a slowly turning holographic globe of light inside it on its roof; (3) a narrow lift-tower station with a glass lift shaft glowing cyan up its front, a round landing pad ringed with amber lights on its roof; (4) a slim pod spire: two large pods on a lattice stem wrapped in vines and glowing blue flowers, a slim antenna with a red-orange beacon at the top.
ROW 3: (1) a sky-rail station of chrome and dark steel with a wide glowing teal entrance, a curved glass canopy and two glossy pods on its roof; (2) a bathhouse of dark stone with round glowing windows, a roof of round pools of brilliant glowing teal water in emerald moss; (3) a narrow lantern workshop with a front full of glowing gold lantern orbs hanging in rows, a small pod on its roof; (4) a slim pod spire: a tall stem of gunmetal with one big saucer pod at the top ringed with bright gold lights, a column of teal screens running up the stem.
ROW 4, MONUMENTS: (1) the Elder Tree Core, an ancient giant tree whose trunk is wrapped in chrome rings and glowing teal circuit lines, its canopy blazing orange and gold, standing in a round stone base ringed with blue flowers; (2) the Grand Pod Tower, a tall landmark tower of five stacked glossy saucer pods of growing size ringed with amber and gold lights, joined by glowing pipes, on a wide graphite base; (3) a statue of a forest guardian in dark polished stone, a cloaked figure holding up a glowing teal lantern, on a square pedestal between two amber light posts; (4) a round fountain of graphite stone whose three tiers spill brilliant glowing teal water, glowing blue flowers round its rim.

COLOURS: vibrant and saturated: polished graphite, gunmetal and chrome; brilliant glowing teal and cyan; warm glowing amber and gold; rich emerald green moss and ferns; blazing autumn orange and red leaves; glowing sapphire-blue flowers. High contrast between the dark steel and the bright lights, every building a jewel. Never pink, purple, violet or magenta.

NOT IN THE PICTURE: no ground, paving, forest floor or trees under or behind the buildings or monuments (except each monument's own base); no fog over them; no cast shadows; no glow spilling onto the magenta; no people or animals; nothing floating between the cells.
```

## Prompt 3: 12 ground textures and 6 edge strips

Magenta gaps, not green: the forest tiles are green. Cut the tiles with `KEY=magenta GRID=4 tools/cut_texture_sheet.py`
(the `KEY` option is new in Round 843) and the strips with `tools/cut_edge_strips.py` (it keys on the sheet's own background
colour), the sheet split at the wide magenta band between them. Check the tiles for seams.

```
One sprite sheet, in a tall portrait picture (2:3), of 12 seamless ground textures and 6 seamless edge strips for a top-down 2D game set in Elaris: a breathtaking techno-future city grown into an ancient enchanted forest, its sleek graphite and chrome towers stacked with glossy saucer-shaped pods ringed with glowing amber and gold lights, vivid glowing teal and cyan light panels, lush emerald moss, ferns and glowing blue flowers everywhere, and blazing orange and red autumn trees. Drawn in rich, vibrant, highly detailed game art with crisp dark line work.

BACKGROUND AND LAYOUT: a flat solid pure magenta (#FF00FF) background with no gradient, pattern or texture. The top two thirds of the picture: a grid of 4 columns by 3 rows of equal SQUARE tiles, each tile filling its whole square, with a thin magenta gap between tiles. Then a wide magenta gap. The bottom third: 6 long horizontal strips stacked one above the other, each filling the width of the picture, with a thin magenta gap between strips. A thin magenta gap round the edge of the whole sheet. No labels, numbers, letters or text anywhere.

EVERY TILE IS SEAMLESS: its pattern runs off all four edges and continues exactly on the opposite edge, so the tile repeats without any visible seam or border. No frame, vignette, edge shading or darker rim on any tile; no single big feature in the middle; even detail spread across the whole square. NO TILE HAS A DIRECTION: no stripes, rows, planks or grain running one way.

EVERY STRIP IS SEAMLESS ALONG ITS LENGTH: its left end continues exactly into its right end, the same height and look along its whole length. No end caps, no corners, no frame.

VIEW: straight down from above, everything flat, no perspective, no horizon.

TILES, ROW 1: (1) the city ground: large dark graphite stone paving slabs in a mixed square pattern, thin glowing teal lines in some of the seams, small tufts of bright emerald moss in the joints; (2) a sidewalk: smaller square slabs of the same graphite stone with fine moss in the joints and a few tiny glowing teal light studs scattered; (3) the street: a smooth dark gunmetal road surface, clearly darker than the paving, with faint fine speckles and tiny teal glints; (4) LAKE WATER seen from above: deep dark teal water with soft glowing cyan ripples and small golden light reflections, even all over.
TILES, ROW 2: (5) the forest floor: rich emerald moss with small ferns, fallen orange and red autumn leaves and a few tiny glowing blue flowers, spread evenly; (6) a plaza: polished graphite stone with a fine inlay of glowing teal circuit lines and small gold circles spread evenly; (7) a works floor: dark steel plates with small bolts and thin glowing amber seam lights; (8) a second lake water: clear shallow teal water over smooth dark pebbles, with glowing cyan ripples.
TILES, ROW 3: (9) a boardwalk deck seen from above: dark polished timber and steel in a square basket-weave pattern (no long planks one way), with small teal light studs; (10) a garden path: fine dark gravel with tiny glowing blue pebbles and moss; (11) a courtyard: graphite hexagonal pavers with emerald moss in the joints; (12) a ruin floor: cracked old tech plating half covered in moss, ferns and fallen autumn leaves, with faint teal circuits showing through.

STRIPS, top to bottom: (1) a kerb: a straight graphite stone kerb with a chrome top edge and a row of small glowing teal light dots; (2) a yard rail: a low railing of slim gunmetal posts with a solid dark panel and a glowing amber line along its top, seen from above; (3) a garden rim: a border of graphite planter blocks overflowing with emerald ferns, glowing blue flowers and a few orange leaves; (4) a terrace step: a low straight graphite step with a glowing teal line along its edge; (5) the lake shore: a straight lip of dark stone and chrome with a glowing teal light strip along its outer side, its outer side stepping down to dark teal water; (6) a moss bank: a straight soft edge of thick emerald moss and ferns with small glowing blue flowers, ending at dark teal water.

STYLE: rich, vibrant, saturated colour and crisp clean shapes with fine dark line work, detailed but calm enough that buildings, people and creatures stand out on top. Polished graphite, gunmetal and chrome; glowing teal and cyan; warm amber and gold; rich emerald moss; blazing autumn orange and red leaves; glowing sapphire-blue flowers. No photo texture, no blur, no noise. No pink, purple, violet or magenta anywhere in the art.

NOT IN THE PICTURE: no objects standing on the ground, no buildings, no trees, no people, no shadows, no glow spilling onto the magenta, no lines or markings on the streets.
```

## Prompt 4: 10 high-tech ruins and 15 walkable forest gardens

Cut with `KEY=magenta GRID=5 tools/cut_building_sheet.py` (5x5; `ENCLOSED=dark` for the ruins' holes). Ruins go to
`ruinpic-<quarter>`, gardens to `parkpic-<quarter>`. The owner asked for "high tech ruins": rows 1 and 2 are the old
tech city reclaimed by the forest.

```
A sprite sheet of 25 separate pictures for a top-down 2D game set in Elaris: a breathtaking techno-future city grown into an ancient enchanted forest, its sleek graphite and chrome towers stacked with glossy saucer-shaped pods ringed with glowing amber and gold lights, vivid glowing teal and cyan light panels, lush emerald moss, ferns and glowing blue flowers everywhere, and blazing orange and red autumn trees. On a flat solid pure magenta background (#FF00FF), with no gradient, pattern or texture in the background: rows 1 and 2 are high-tech ruins, the remains of an older tech city that the forest has taken back; rows 3, 4 and 5 are small walkable forest gardens.

LAYOUT: an invisible grid of 5 columns by 5 rows of equal cells; each cell is a tall rectangle, 3 units wide by 4 units tall. Exactly one picture in each cell, centred, with clear magenta space between every picture and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout. Drawn at high resolution with crisp line work.

In every row, columns 1 and 2 are WIDE, columns 3 and 4 are NARROW and column 5 is SLIM:
- A WIDE picture is as wide as its cell and about as tall as its cell.
- A NARROW picture is two thirds as wide as its cell and about as tall as its cell.
- A SLIM picture is half as wide as its cell and about as tall as its cell.
All 25 share one scale: a doorway is the same size in every picture.

ROWS 1 AND 2, HIGH-TECH RUINS (blocked, solid wrecks): each keeps the straight outline of the building it was, with all its wreckage inside that rectangle and nothing spilling outside it. What is left of the roof fills the top half and the broken front wall the bottom half, 1 or 2 floors still standing. Cracked graphite plating, bent chrome beams, shattered glass, broken saucer pods, dangling cables, and the forest growing through it all: thick emerald moss, ferns, vines, small orange-leaved saplings and glowing blue flowers. A few old teal and amber lights still flicker in the wreckage, faint and beautiful.
ROW 1: (1) a toppled pod tower lying in the wreck of a hall, its big saucer pod cracked open and full of ferns; (2) a dead power hall whose huge energy core is cracked and dark, with a faint teal glow still inside, vines over its clamps; (3) a shattered greenhouse dome with a young autumn tree growing up through the broken glass; (4) a broken pod apartment block with one wall of round windows still standing, moss pouring from them; (5) a snapped data spire, its top half gone, cables hanging, a faint cyan light seam still glowing.
ROW 2: (1) a crashed transport ship resting on a broken roof, its hull split and grown over with moss and blue flowers; (2) a collapsed relay station with a fallen dish and a bent lattice mast wrapped in vines; (3) a cracked round seed vault with its round door fallen open, roots spilling out; (4) a broken cooling tower with its pipes burst and ferns growing from them; (5) a narrow broken gateway of two graphite pillars, one fallen, an old amber lamp still lit on the standing one.

ROWS 3 TO 5, FOREST GARDENS (places to walk): each is a flat, solid rectangle of ground with straight, crisp edges and square corners, filling its whole rectangle, with a low graphite planter border overflowing with ferns round all four sides and an open gap in the border at the middle of the bottom side (the entrance). Most of each garden is open emerald moss lawn or dark stone paving that a person can walk across; things in it stay small and low or sit along the edges. The middle stays open.
ROW 3: (1) a moss court with a small round pool of glowing teal water in one corner and two graphite benches; (2) a ring garden of emerald moss round a paved centre inlaid with glowing teal circuit lines; (3) a lantern garden with glowing gold lantern orbs on slim chrome poles along one side; (4) a narrow fern path between small blazing orange autumn trees; (5) a slim moss strip with a single red-leaved maple at the top.
ROW 4: (1) a fountain court with a small graphite fountain of glowing teal water off-centre; (2) a flower garden in low raised beds of glowing blue flowers and orange blossoms; (3) a resting terrace of cushions and low tables under a light canopy strung with small amber lights; (4) a narrow stepping-stone garden beside a small channel of glowing teal water; (5) a slim paved walk with potted ferns and small glowing mushrooms along both sides.
ROW 5: (1) a stargazing terrace of dark paving with a small chrome telescope on a stand in one corner; (2) a reflecting pool court, a long shallow pool of glowing teal water along one side and moss lawn beside it; (3) a herb garden in small square beds with dark gravel paths and tiny glowing blue pebbles; (4) a narrow moss lawn with a curved graphite bench and a small amber light post; (5) a slim garden of small round shrubs in autumn orange and green on dark gravel.

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point). The ground of a garden is flat, so it fills its rectangle; anything standing on it shows a little of its front. A ruin shows its roof from above and its front wall below it, facing the viewer; no side walls. Each picture has a 1-pixel dark outline round its whole shape.

STYLE: rich, vibrant, saturated, highly detailed game art with crisp clean shapes and fine dark line work, like premium hand-painted concept art for a top game. Polished graphite, gunmetal and chrome; glowing teal and cyan; warm amber and gold; rich emerald moss and ferns; blazing autumn orange and red leaves; glowing sapphire-blue flowers. No pink, purple, violet or magenta anywhere in the art.

NOT IN THE PICTURE: no paths or paving outside each picture's rectangle; no fog; no cast shadows; no people or animals; no glow spilling onto the background; nothing floating between the pictures.
```

## Prompt 5: 36 objects

Cut with `KEY=magenta GRID=6 tools/cut_building_sheet.py` (6x6), `ENCLOSED=clear` for frames and racks. Slots: row 1
`cargo`, row 2 `car`, rows 3 and 5 `tree`, row 4 `lamp`, `traffic-light`, `sign-traffic` and `clutter`, row 6 `clutter`. No
rooftop kit (every Elaris building will be a picture); a second row of trees instead.

```
A sprite sheet of 36 separate objects for a top-down 2D game set in Elaris: a breathtaking techno-future city grown into an ancient enchanted forest, its sleek graphite and chrome towers stacked with glossy saucer-shaped pods ringed with glowing amber and gold lights, vivid glowing teal and cyan light panels, lush emerald moss, ferns and glowing blue flowers everywhere, and blazing orange and red autumn trees. On a flat solid pure magenta background (#FF00FF), with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 6 columns by 6 rows of equal SQUARE cells. Exactly one object in each cell, centred, with clear magenta space between every object and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout. Drawn at high resolution with crisp line work, each object filling as much of its cell as its size allows.

ONE SCALE FOR ALL 36: a person would stand exactly as tall as the vending machine. Rows 1 and 2 are large pieces that nearly fill their cells; trees are much taller than a person and nearly fill their cells; street objects are tall and thin; clutter is about half the height of its cell.

ROW 1, CARGO AND YARD PIECES: (1) a stack of rounded graphite cargo pods with glowing teal stripes; (2) a hover pallet of chrome crates with a soft teal glow under it; (3) a small graphite delivery drone resting on its round landing pad ringed with amber lights; (4) a gunmetal cargo crane arm on a steel base with an amber beacon; (5) a rack of brilliantly glowing teal power cells in a dark steel frame; (6) a cart of fresh logs and glowing blue mushrooms on a hovering sled.
ROW 2, VEHICLES (no wheels; they hover): (1) a sleek graphite hover car with a teal glass canopy and amber running lights, facing right; (2) the same hover car facing the top of the image; (3) a dark green and chrome forest hover-truck with a covered cargo bed, facing right; (4) the same hover-truck facing the top of the image; (5) a round glossy pod taxi with a big teal glass bubble and a ring of gold lights, facing right; (6) a small open two-seat hover-cart with a striped canopy and amber lights, facing right.
ROW 3, TREES (seen from above, round crowns, trunks just showing at the bottom): (1) a huge ancient tree with a blazing orange autumn crown; (2) a big tree with a deep red maple crown; (3) a tall dark green fir with layered branches; (4) a broad tree with a lush emerald crown hung with small glowing gold lantern orbs; (5) a tree with a golden-yellow autumn crown; (6) a tree with emerald leaves and clusters of glowing blue blossoms.
ROW 4, STREET OBJECTS: (1) a tall slim graphite street lamp with a glowing gold lantern orb hanging from a curved arm; (2) a slim traffic beacon post with teal, white and amber lights; (3) a slim sign post with a glowing teal panel without readable text; (4) a short graphite bollard with a glowing teal ring; (5) a holo-map kiosk, a dark stand with a glowing teal map panel without readable text; (6) a slim banner pole with a long amber banner without letters or symbols.
ROW 5, MORE TREES AND PLANTS: (1) a giant mossy old tree whose trunk is wrapped in a chrome ring with a glowing teal band; (2) a cluster of tall emerald ferns; (3) a small autumn tree in a round graphite planter ringed with teal light; (4) a cluster of glowing blue mushrooms taller than a person; (5) a bush of flame-orange leaves; (6) a young silver birch with golden leaves.
ROW 6, CLUTTER: (1) a curved graphite bench with a moss cushion; (2) a round graphite planter of glowing blue flowers and orange leaves; (3) a dark recycling bin with a glowing teal light; (4) a graphite vending machine with glowing teal buttons and a lit amber window; (5) a small market stall with an amber-lit awning and crates of bright fruit; (6) a small pile of chrome and graphite crates with moss on them.

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point): you see the top of each object and a little of its front, which faces the viewer and the bottom of the image. Everything stands upright. Each object has a 1-pixel dark outline round its whole shape.

STYLE: rich, vibrant, saturated, highly detailed game art with crisp clean shapes and fine dark line work, like premium hand-painted concept art for a top game. Polished graphite, gunmetal and chrome; glowing teal and cyan; warm amber and gold; rich emerald moss and ferns; blazing autumn orange, red and gold leaves; glowing sapphire-blue flowers and mushrooms. No pink, purple, violet or magenta anywhere in the art.

NOT IN THE PICTURE: no ground, paving or moss patch under the objects (except a piece's own pad, stand or planter); no fog; no cast shadows; no people or animals; no glow spilling onto the background; nothing floating between the objects.
```

## Prompt 6: 36 pieces of lake dressing

Elaris's three lakes are its open water, as the sky is the Sky Isles'. These go on the water the way the Sky Isles' islets go on the
sky (new code, like `genSkyIslets`: placed in world positions, clear of the shore, under the bridges). Cut with `KEY=magenta
GRID=6 tools/cut_building_sheet.py` (6x6) into a new slot, `lake/`; rows 1-2 lie flat on the water, rows 3-6 stand in it.

```
A sprite sheet of 36 separate pictures of things on and in a lake, for a top-down 2D game set in Elaris: a breathtaking techno-future city grown into an ancient enchanted forest, its sleek graphite and chrome towers stacked with glossy saucer-shaped pods ringed with glowing amber and gold lights, vivid glowing teal and cyan light panels, lush emerald moss, ferns and glowing blue flowers everywhere, and blazing orange and red autumn trees. The city's lakes are deep dark teal water with glowing cyan ripples. On a flat solid pure magenta background (#FF00FF), with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 6 columns by 6 rows of equal SQUARE cells. Exactly one picture in each cell, centred, with clear magenta space between every picture and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout. Drawn at high resolution with crisp line work.

ONE SCALE FOR ALL 36: a person would be as tall as the floating lantern buoy in row 3. Each picture fills as much of its cell as its size allows; the small islets in row 5 nearly fill their cells.

ROW 1, FLOATING PLANTS (flat on the water, seen from straight above): (1) a cluster of three round emerald lily pads; (2) lily pads with one big glowing sapphire-blue water lily; (3) a cluster of glowing teal lotus flowers on round pads; (4) a scatter of floating orange and red autumn leaves; (5) a long drift of small lily pads with tiny glowing white flowers; (6) a ring of floating moss with small glowing blue buds.
ROW 2, MORE ON THE SURFACE (flat, seen from straight above): (1) a fallen mossy log floating, with ferns on it; (2) a small raft of planks with a glowing gold lantern on it; (3) a floating round lantern ring of six small amber lights; (4) a patch of floating golden leaves round a single blue lily; (5) a soft glowing teal circle of ripples, as if something just surfaced; (6) a cluster of floating glowing blue seed pods.
ROW 3, IN THE WATER, SMALL: (1) a floating lantern buoy, a graphite float with a glowing gold orb on a short mast; (2) a clump of tall reeds and cattails with a few glowing blue tips; (3) a mossy boulder breaking the surface; (4) three stepping stones of dark stone with moss; (5) a channel marker post of chrome with a teal light ring; (6) a cluster of small dark rocks with glowing blue mushrooms on them.
ROW 4, HIGH-TECH RUINS IN THE WATER: (1) a half-sunken saucer pod tilted in the water, moss on its dome, its amber rim lights still faintly glowing; (2) the top of a drowned data spire sticking out of the water, a faint cyan light seam on it; (3) a broken chrome arch rising from the water, vines hanging from it; (4) a sunken hover car with only its glass canopy above the water, ferns growing on it; (5) a toppled graphite pillar lying in the shallows with a small tree on it; (6) a half-sunken round hatch with a glowing teal ring round it.
ROW 5, SMALL ISLETS (seen from above, each a little island with a rocky moss edge): (1) a tiny islet with one blazing orange autumn tree; (2) an islet with a red maple and a stone lantern glowing gold; (3) an islet with tall emerald ferns and a glowing blue flower patch; (4) a rocky islet with a dark green fir; (5) an islet with a small pod shrine, a glossy saucer pod on a short stem ringed with amber lights; (6) an islet with a golden-leaved birch and a mossy bench.
ROW 6, BOATS AND WATER LIFE: (1) a small graphite rowing boat moored, a gold lantern at its bow, facing right; (2) a sleek little teal-lit hover-boat, facing right; (3) a round glass-domed tour pod floating, gold lights round its rim; (4) a pair of white swans with faint glowing blue wing tips; (5) a group of three ducks; (6) a large glowing teal fish just under the surface, seen from above.

VIEW: rows 1 and 2 are seen from straight above, flat on the water. Rows 3 to 6 are seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point): you see the top of each thing and a little of its front, which faces the viewer and the bottom of the image. Everything that stands, stands upright. Each picture has a 1-pixel dark outline round its whole shape.

STYLE: rich, vibrant, saturated, highly detailed game art with crisp clean shapes and fine dark line work, like premium hand-painted concept art for a top game. Polished graphite, gunmetal and chrome; glowing teal and cyan; warm amber and gold; rich emerald moss and ferns; blazing autumn orange, red and gold leaves; glowing sapphire-blue flowers. No pink, purple, violet or magenta anywhere in the art.

NOT IN THE PICTURE: no water under or round the pictures (the game draws the lake), no shore, no fog, no cast shadows, no reflections, no people, no glow spilling onto the background; nothing floating between the cells.
```

## Prompt 7: lake bridge rails, 20 pieces

Side rails only (Round 808): the game draws the road over the lake and lays these along both sides, with the street's kerb
inside them (Round 841). Each rail has three middle sections that join any to any. Cut with `tools/cut_sky_rails.py`, adapted
to Elaris's folder; it prints the `railDims` for the theme.

```
A sprite sheet of bridge side rails for a top-down 2D game set in Elaris: a breathtaking techno-future city grown into an ancient enchanted forest, its sleek graphite and chrome towers stacked with glossy saucer-shaped pods ringed with glowing amber and gold lights, vivid glowing teal and cyan light panels, lush emerald moss and ferns, and blazing orange and red autumn trees. Its roads are smooth dark gunmetal, and they cross the city's dark teal lakes on bridges. Drawn in rich, vibrant, crisp game art with dark outlines. On a flat solid pure magenta (#FF00FF) background, with no gradient, pattern or texture in the background.

WHAT THEY ARE: the two side edges of an elegant high-tech bridge crossing a lake, drawn WITHOUT the road between them. The game places one rail along each side of its own road, so the road itself is never drawn here. Each rail is ONE LONG NARROW STRIP: on its inner side (the side the road would be on) a low solid parapet of polished graphite with a chrome cap and a glowing teal light line along its top; on its outer side (the side the water would be on) a narrow dark ledge with a thin chrome fascia below it, a little emerald moss and trailing fern along it. Slim graphite posts topped with small glowing gold lantern orbs stand in the parapet at even spacing, sitting INSIDE the strip's width or bulging only to the OUTER side, never into the road side. The inner edge of every strip is one perfectly straight clean line along its whole length, so it sits flush against the road. Solid, not see-through: no glass panels, no cables, no canopies.

THE ENDS: each rail ends at both ends in a slightly wider square end pillar of graphite with a glossy little saucer pod on its top ringed with amber lights, standing on the outer side of the strip; its inner edge stays on the same straight line as the rest of the rail. The two ends of every rail are mirror images of each other, the same size.

THREE MIDDLE SECTIONS PER RAIL, each with straight cuts at both ends, all the same length and thickness, all with the same parapet and cap where they meet, so any one can follow any other and each repeats seamlessly on its own: (A) plain rail with one post in its middle; (B) the same with a slim graphite lamp post with a hanging glowing gold lantern orb in place of the post, standing on the outer side; (C) the same with a small round bay jutting out on the outer side, holding a planter of glowing blue flowers and orange leaves.

THE PIECES, each one separate, with clear magenta space between every piece and round the edge of the sheet, all at the same scale (each strip the same thickness), five pieces in each row:
ROW 1, THE NORTH RAIL of an east-west bridge (road below it): a horizontal strip, its straight inner edge along its BOTTOM: the WEST END (end pillar and the start of the rail, its right edge a straight vertical cut), MIDDLE A, MIDDLE B, MIDDLE C (straight vertical cuts at both ends), the EAST END (the end of the rail and the end pillar, its left edge a straight vertical cut).
ROW 2, THE SOUTH RAIL of the same bridge (road above it): the same five pieces, its straight inner edge along its TOP, and because the view is tilted you also see the parapet's front face, a band of dark wall below its cap.
ROW 3, THE WEST RAIL of a north-south bridge (road to its right): a vertical strip, its straight inner edge along its RIGHT side; five pieces side by side: the NORTH END (end pillar and the start of the rail, its bottom edge a straight horizontal cut), MIDDLE A, MIDDLE B, MIDDLE C (straight horizontal cuts top and bottom), the SOUTH END (the end of the rail and the end pillar, its top edge a straight horizontal cut).
ROW 4, THE EAST RAIL of the same bridge (road to its left): the same five pieces, its straight inner edge along its LEFT side; it is the west rail mirrored left to right.

EVERYTHING STANDS UPRIGHT: every post, lamp and end pillar in every piece stands the right way up, its cap, pod or lantern at the top of the image, at both ends of every rail. The pillars at the south end of the north-south rails stand upright exactly like the ones at the north end: never upside down, never hanging below, never mirrored top to bottom.

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point), like the buildings: you see the tops of the parapets and posts, and a little of their south-facing fronts. The strips are straight: their long edges are straight lines.

STYLE: rich, vibrant, highly detailed game art, crisp clean shapes and fine dark line work, a 1-pixel dark outline round each piece. Polished graphite and chrome, glowing teal, warm amber and gold, emerald moss. No pink, purple, violet or magenta in the rails. No labels, numbers, letters or text anywhere.

NOT IN THE PICTURE: no road, no deck, no landing plates, no water, no shore, no ground; no cast shadows; no glow spilling onto the magenta background; no people or vehicles; nothing floating between the pieces.
```

## Prompt 8: Elaris's objects, events and boss gate (21 pictures)

The last prompt. The old pictures are `assets/items/poi/wilds-*` (and `wilds-chest`, `wilds-portal`); Elaris's switches are
the three Spirit Lanterns that open the Heartwood Hollow (`WORLD_RELAYS.wilds`), and its events are the Moonlit Spring, the
Wounded Ranger, the Glowing Seedpod and the Strangling Vines (shared with Solaris today; these would be Elaris's own, as the Sky
Isles' are). Cut cells 1-17 with `KEY=magenta COLS=7 ROWS=3 MAX=256 tools/cut_object_sheet.py`, the lit lantern kept for a
lit state the game doesn't draw yet; the four gate pictures with `tools/cut_gate_sheet.py` as the `wilds` row (the side-gate
cells drawn edge-on as asked, which the Sky Isles' sheet didn't do).

```
One sprite sheet, in a wide landscape picture (7:3), of 21 separate pictures for a top-down 2D video game set in Elaris: a breathtaking techno-future city grown into an ancient enchanted forest, its sleek graphite and chrome towers stacked with glossy saucer-shaped pods ringed with glowing amber and gold lights, vivid glowing teal and cyan light panels, lush emerald moss, ferns and glowing blue flowers everywhere, and blazing orange and red autumn trees. Drawn in rich, vibrant, highly detailed game art with a bold dark outline round each picture, as sharp and detailed as premium hand-painted concept art for a top game.

BACKGROUND AND LAYOUT: a flat solid pure magenta (#FF00FF) background with no gradient, pattern or texture. An invisible grid of 7 columns by 3 rows of equal SQUARE cells, exactly one picture centred in each cell and filling about three quarters of it, clear magenta space between every picture and on every side; nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout.

CAMERA: seen from HIGH ABOVE, like a top-down city game, the same view for every picture: its front side facing the viewer, parallel to the bottom edge of the picture, its top seen from above, standing up with a little of its front showing. NOT isometric: no corner pointing at the viewer, no diagonal edges, no side faces. Everything stands upright, never upside down.

ROW 1: (1) the Cardsmith's forge: a round graphite workbench under a small canopy strung with amber lights, a glowing teal anvil-plate on it and a few blank glowing cards in a chrome rack; (2) the merchant's stall: a graphite stall with an amber-lit awning, shelves of small glowing goods and lanterns, and the merchant beside it, a friendly middle-aged woman with tied-back natural dark brown hair in a practical muted moss-green jacket, no uniform, no insignia; (3) a lore stone: a tall mossy graphite monolith with glowing teal circuit lines carved into it (no readable letters) and ferns at its foot; (4) a Nexus Waypoint: a round dark stone platform ringed by three curved chrome arches wrapped in vines, a swirl of glowing teal and gold light rising in its middle; (5) the Heartwood Hollow, SEALED: a great ancient hollow tree with a blazing orange crown, its trunk wrapped in chrome rings and teal circuit lines, the bark grown shut over a tall opening; (6) a Spirit Lantern, UNLIT: an old wardens' lantern of dark iron and glass on a post wrapped in roots and moss, its flame out, the glass dark; (7) a shrine: a mossy graphite pedestal holding a glowing teal crystal seed between two curled bronze leaves.
ROW 2: (1) a campfire: a ring of mossy stones round a warm amber fire, a folded green blanket and a small kettle beside it; (2) a supply cache: two graphite travel trunks with chrome corners and a coil of rope, a moss-green cloth over one; (3) a sealed door-chest: a large dark chest bound in chrome with a glowing teal seal on its lid, locked; (4) a treasure chest: a graphite and gold chest with a gentle amber glow at its seam and a little moss on its lid; (5) a portal: a tall upright arch of dark stone and chrome with a small saucer pod on its top ringed with amber lights, vines and glowing blue flowers climbing its sides, the space inside filled with a swirling bright teal and gold light (no scene or city inside it); (6) the Moonlit Spring: a small round pool of clear glowing teal water between big mossy tree roots, a few glowing blue flowers at its rim; (7) the Wounded Ranger: a forest ranger, a woman with short natural brown hair in a practical muted green coat and boots, sitting against a mossy tree stump with a bandage on her arm, her pack beside her, no uniform, no insignia.
ROW 3: (1) the Glowing Seedpod: a seedpod as big as a lantern, glowing soft teal and gold, resting in a nest of ferns; (2) the Strangling Vines: thick thorny vines wrapped round an old chrome courier crate, something glinting gold inside; (3) a Spirit Lantern, LIT: the same lantern on its root-wrapped post as in row 1, now burning with a bright green-gold flame, its light running along the roots; (4) the boss GATE seen from the front, CLOSED: two tall graphite pillars, each crowned with a glossy saucer pod ringed with amber lights, the space between them filled by closed doors of dark chrome and glowing teal glass woven with living vines, a glowing gold leaf-shaped seal in the middle; wide and short; (5) the same gate from the front, OPEN: the same two pillars in the same place, the doors swung wide open against the pillars, the space between them empty; (6) the same gate from the SIDE, CLOSED: a tall thin picture, one pillar at the top and the other at the bottom of the picture, both seen from the side, and between them the closed doors seen EDGE-ON as one thin straight vertical bar of chrome and teal glass joining the two pillars; (7) the same gate from the SIDE, OPEN: the same tall thin picture with the same two pillars one above the other and nothing between them. The pillars are exactly the same in the closed and open pictures; the seal glows only on the closed ones.

STYLE: rich, vibrant, saturated, crisp clean shapes and fine dark line work, no photo texture, no blur, no noise, no pixel art. Polished graphite, gunmetal and chrome; glowing teal and cyan; warm amber and gold; rich emerald moss and ferns; blazing autumn orange and red leaves; glowing sapphire-blue flowers. People in plain practical clothes in muted colours. No pink, purple, violet or magenta anywhere in the art.

NOT IN THE PICTURE: no ground, forest floor or paving under the objects (except an object's own base, roots or platform), no fog, no cast shadows, no glow spilling onto the magenta, no text.
```

## Prompt 9: 16 overgrowth tiles

Moss only, on magenta; the game's paving shows through. Each tile is the corners named (a dual grid: the game picks a tile by
which of the four cell corners around it are overgrown, from a noise map); the edge meets every side at its middle. Cut with
`KEY=magenta GRID=4 tools/cut_texture_sheet.py`, keeping the magenta see-through.

```
One sprite sheet, in a square picture (1:1), of 16 square tiles of overgrowth for a top-down 2D game set in Elaris: a breathtaking techno-future city grown into an ancient enchanted forest, where nature is reclaiming the streets: sleek graphite and chrome towers with glossy saucer-shaped pods ringed with glowing amber lights, vivid glowing teal light panels, lush emerald moss, ferns and glowing blue flowers everywhere, and blazing orange and red autumn trees. Drawn in rich, vibrant, highly detailed game art with crisp dark line work.

BACKGROUND AND LAYOUT: a flat solid pure magenta (#FF00FF) background with no gradient, pattern or texture. A grid of 4 columns by 4 rows of equal SQUARE tiles filling the picture, with a thin magenta gap between tiles and round the edge of the sheet. No labels, numbers, letters, grid lines or text anywhere.

WHAT A TILE IS: each tile shows ONLY a mat of overgrowth lying flat on the ground: thick lush emerald moss with small ferns, low grass tufts, tiny glowing sapphire-blue flowers, a few fallen orange and red autumn leaves, and a few thin roots. Wherever a tile has no overgrowth it is plain flat magenta, so the game's own paving shows through there. No paving, stone, road or ground of any kind is drawn: only the moss mat.

HOW THE TILES JOIN: think of every tile as four equal corner quarters: top-left, top-right, bottom-right and bottom-left. In each tile the moss covers exactly the corner quarters listed below, and the rest is magenta. Where the moss meets the magenta, its edge is ragged, organic and uneven, with tufts, fern tips, small clumps and loose leaves breaking it up, never a straight line or a smooth curve. That edge ALWAYS meets the tile's sides at exactly the MIDDLE of each side. A side whose two corners are both covered is moss along its whole length, right to the tile's border. A side whose two corners are both bare is magenta along its whole length. This way any tile can sit beside any other and the moss joins up into one long winding patch.

THE 16 TILES, row by row, left to right (moss in):
ROW 1: (1) top-left only; (2) top-right only; (3) bottom-right only; (4) bottom-left only.
ROW 2: (5) top-left and top-right (the top half, edge across the middle, wandering); (6) top-right and bottom-right (the right half); (7) bottom-right and bottom-left (the bottom half); (8) bottom-left and top-left (the left half).
ROW 3: (9) every corner except bottom-right (moss with a ragged bite out of the bottom-right); (10) every corner except bottom-left; (11) every corner except top-left; (12) every corner except top-right.
ROW 4: (13) top-left and bottom-right (two separate patches, the middle of the tile bare); (14) top-right and bottom-left (two separate patches); (15) all four corners: the whole tile is moss to every edge, seamless, its pattern continuing on the opposite edge; (16) all four corners again, a second version of tile 15 with different ferns, flowers and leaves, also seamless.

VIEW: straight down from above, everything flat, no perspective, no horizon.

STYLE: rich, vibrant, saturated colour and crisp clean shapes with fine dark line work, detailed but calm enough that buildings, people and creatures stand out on top. Lush emerald and deep forest green moss, bright green fern fronds, glowing sapphire-blue flowers, blazing autumn orange and red leaves, a few dark brown roots. No photo texture, no blur, no noise. No pink, purple, violet or magenta anywhere in the art itself.

NOT IN THE PICTURE: no paving, no stones, no buildings, no trees, no objects, no people, no shadows, no dark outline or rim round the moss patches, no glow spilling onto the magenta.
```

## Prompt 10: 30 pieces for inside the overgrowth

Owner: "more variety in the overgrowth and open spaces with object in the growth". Flat pieces lying in the moss (walked over,
drawn on the ground), so the patches hold things: plants, rubble and overgrown tech. Cut with `KEY=magenta GRID=6 ROWS=5
tools/cut_object_sheet.py`; listed in the theme's `overgrowth.pieces`. They replace the lake pieces lent to it in Round 844.

```
One sprite sheet, in a picture 6 wide by 5 tall (6:5), of 30 separate small pieces of overgrowth for a top-down 2D game set in Elaris: a breathtaking techno-future city grown into an ancient enchanted forest, where nature is reclaiming the streets: sleek graphite and chrome towers with glossy saucer-shaped pods ringed with glowing amber lights, vivid glowing teal light panels, lush emerald moss, ferns and glowing blue flowers everywhere, and blazing orange and red autumn trees. Drawn in rich, vibrant, highly detailed game art with crisp dark line work.

BACKGROUND AND LAYOUT: a flat solid pure magenta (#FF00FF) background with no gradient, pattern or texture. A grid of 6 columns by 5 rows; each piece stands alone in the middle of its own cell, with plenty of magenta all round it, never touching its cell's edge or another piece. No labels, numbers, letters, grid lines or text anywhere.

VIEW: seen from HIGH ABOVE, almost straight down, as things lying on the ground. Every piece is low and flat: nothing tall, no tree trunks, no standing posts.

THE 30 PIECES, row by row, left to right:
ROW 1, plants: (1) a clump of bright green fern fronds spreading out flat; (2) a tuft of long wild grass with seed heads; (3) a patch of glowing sapphire-blue flowers on dark leaves; (4) a cluster of glowing teal mushrooms; (5) a low round shrub with blazing orange autumn leaves; (6) a ring of small white and gold wildflowers.
ROW 2, roots and vines: (7) thick tree roots creeping across in an S shape; (8) a mat of dark green ivy spreading out; (9) a tangle of vines with small orange berries; (10) a pile of fallen orange, red and gold autumn leaves; (11) a carpet of soft emerald moss with tiny glowing blue spores; (12) a twisted root knot with moss and a few small ferns.
ROW 3, rubble: (13) cracked graphite paving slabs pushed up by roots, moss in the cracks; (14) a scatter of mossy broken stones; (15) a fallen graphite column section lying flat, overgrown with ivy; (16) a broken chrome panel half buried in moss with a faint teal light still glowing; (17) a small heap of rubble with ferns growing through; (18) a toppled stone planter spilling soil and flowers.
ROW 4, overgrown tech: (19) a fallen street lamp lying flat in the moss, its amber light still faintly glowing, vines over it; (20) a wrecked small hover-scooter on its side, rusted, ferns growing round it; (21) a broken round maintenance drone lying in moss, one teal eye still lit; (22) a coiled thick cable with vines wound round it; (23) an old round pod hatch lying flat, cracked, with moss over half of it; (24) a broken teal light panel lying face up, cracked, with small flowers growing through the cracks.
ROW 5, more: (25) a moss-covered bench lying on its back; (26) a shallow puddle with lily pads and a glowing blue flower; (27) a fairy ring of small glowing mushrooms; (28) a scatter of large fallen pine cones and seed pods; (29) a nest of twigs and moss with three teal eggs; (30) a small cracked statue head lying on its side, overgrown with moss and ferns.

STYLE: rich, vibrant, saturated colour and crisp clean shapes with fine dark line work. Lush emerald and forest green, glowing sapphire blue, warm amber and teal lights, blazing autumn orange, red and gold, graphite and weathered chrome. No photo texture, no blur, no noise. No pink, purple, violet or magenta anywhere in the art itself.

NOT IN THE PICTURE: no ground, paving, grass or texture under the pieces (only magenta round each one), no shadows, no glow spilling onto the magenta, no people, no creatures, no buildings.
```
