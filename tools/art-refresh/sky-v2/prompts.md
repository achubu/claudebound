# Sky Isles, white-and-sapphire floating city (Round 833)

Owner (Dec 22), with `reference.webp`: "using this as a reference style for sky isles please generate prompts that will allow us
to replicate this world for sky isles rather than the current world".

**Round 841: all eight sheets are in the game** (`assets/environment/sky-gen/src/v2/`, its README). What came back differently
from what was asked: prompt 4's columns are of unequal width (cut one cell at a time); prompt 8's two side-gate cells are
drawn from the front, so the side gates are built from the plain pillars (`tools/cut_gate_sheet.py --row4`). Next time, ask for
the side gate as the old one was: two pillars one above the other, the door between them seen edge-on.

What the reference shows, and what each prompt asks for:
- **Buildings:** gleaming white stone and pale silver steel towers crowned with slender spires, and glowing sapphire-blue glass
  domes and round pools. The buildings stand on round, tiered terraces with lush green lawns and roof gardens.
- **Islands:** each is a platform of grey rock hanging over a sea of white clouds. Glowing blue crystal veins run through the
  rock, and crystals and cables hang beneath it.
- **Bridges:** slim white skyways with thin blue light lines.
- **Light:** bright, clear daylight.
- **Colours:** white, silver, cool steel, sapphire and azure glass, and fresh lawn green. This keeps the Round 583 rule: never
  pink, purple, violet or magenta.

How the sheets are made:
- **Background:** the object sheets are drawn on flat **magenta** (#FF00FF), since the art has real greens (lawns, trees). Cut
  them with `KEY=magenta`, as Elaris's were (Round 549).
- **Textures:** the texture sheet keeps green gaps for `tools/cut_texture_sheet.py`, and its tiles have no green.
- **Prompts:** each prompt is complete on its own (Round 494). Buildings follow the Solaris camera that works:
  front elevation, roof filling the top half.
- **Bridges:** side rails only, along a road the game draws over the sky (Round 808).

New code these sheets need when they come in:
- Prompt 6, **the island's underside:** a cliff of rock hung below every south-facing island edge, out over the clouds. Today
  the island just ends at its flat `deck-rim`.
- Prompt 6, **distant islets:** small floating islands drawn in the open sky as scenery. They are not walkable and are drawn
  under everything else.

Everything else drops into the existing slots: `surfaces/*`, `props/building-<quarter>`, `ruinpic-*`, `parkpic-*`, cargo,
clutter, landmark, car, tree, `prop-*`, lamp, sign and bridge. The old pink-born art and `tools/recolor_sky.py` retire once
this set is in.

**One prompt at a time** (owner: "one prompt at a time, fit as many objects or buildings or textures as you can in each
prompt"). There are eight prompts, each packed full. Each one is written here when it is handed over, after the one before
it is in (Round 834: prompt 2 written on the owner's "next"):
1. 16 buildings, four quarters of four (4x4).
2. 12 more buildings, slim spires among them, plus 4 landmarks.
3. 12 ground textures and 6 edge strips.
4. 10 ruins and 15 walkable roof gardens (5x5).
5. 36 objects (6x6): yard pieces, vehicles, trees, street objects, rooftop kit and clutter.
6. 18 island undersides and 18 distant islets and rocks (6x6).
7. Skyway rails, 20 pieces (three middle sections per rail).
8. The objects, the four events, the door piece and the boss gate (21 pictures, 7x3).

## Prompt 1: 16 buildings

Cut with `KEY=magenta tools/cut_building_sheet.py` (4x4). Quarters by row: bazaar, homes, aether works, gardens.

```
A sprite sheet of 16 separate buildings for a top-down 2D video game, on a flat solid pure magenta background (#FF00FF) with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 4 columns by 4 rows of equal cells; each cell is a tall rectangle, 3 units wide by 4 units tall. Exactly one building in each cell, centred, with clear magenta space between every building and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout.

In every row, columns 1 and 2 are WIDE buildings and columns 3 and 4 are NARROW buildings:
- A WIDE building is as wide as its cell. Its roof fills the top half of the building and its front wall the bottom half.
- A NARROW building is two thirds as wide as its cell. Its roof fills the top half of the building and its front wall the bottom half.
Every building has three floors. All 16 share one scale: every floor is the same height in every building, and a doorway is the same height in every building.

CAMERA: seen from HIGH ABOVE. Each building is a straight front elevation: its front wall is a flat rectangle facing the viewer, parallel to the bottom edge of the image, and above it the roof is seen from above as a rectangle the same width. Domes, spires and gardens stand on the roof, inside its edges. NOT isometric: no corner points at the viewer, no side walls visible, no diagonal edges. Straight crisp edges, a bold dark outline round each building, flat clean shading. Every window is whole; the ground floor has its doorway or shop opening.

THE WORLD: the Sky Isles, a gleaming city of white stone and pale silver steel floating high above a sea of white clouds in bright clear daylight, its towers crowned with slender spires and glowing sapphire-blue glass domes, round tiered terraces with lush green lawns and roof gardens, thin glowing blue light lines along every rim.

ROW 1, the SKYPORT BAZAAR quarter, busy and full of life: (1) a white market hall with tall arched glass shopfronts and slim white awnings, a large glowing sapphire glass dome on its roof; (2) a food hall with an open glass front showing counters and warm white lights, three small blue domes and air units on its roof; (3) a narrow airship-ticket tower with a vertical glowing blue sign strip without letters, a slender silver spire on its roof; (4) a narrow traders' house with round windows and small hanging blue lanterns, a roof terrace of green lawn with little white tables.
ROW 2, the SKY HOMES quarter, calm and lived-in: (1) a terraced apartment block of white stone with deep balconies full of potted plants, a roof garden of green lawn round a small round blue pool; (2) a row of three joined townhouses in white and pale grey with blue doors, solar panels and a strip of lawn on the roof; (3) a narrow tower house with bay windows on every floor, a small blue dome topped by a slender spire; (4) a narrow villa of white stone with tall blue-glass windows, a round sapphire dome and a small tree on its roof.
ROW 3, the AETHER WORKS quarter, the machinery that keeps the city afloat: (1) a levitation-engine hall of silver steel and white panels with a wide hangar door and blue guide lights, a big glowing sapphire crystal core in a ring of silver clamps on its roof; (2) an airship dock of white steel, a round landing pad with a blue light ring and a mooring mast on its roof; (3) a narrow beacon house of white stone with a vertical blue light seam up its front, a tall slender silver spire with a glowing blue tip; (4) a narrow weather station of steel and blue glass, a round sensor dish and wind vanes on its roof.
ROW 4, the SKY GARDENS quarter, full of lawns and trees: (1) a glass conservatory of white steel frames and clear blue-tinted glass full of green plants, its roof one big glass dome; (2) a garden pavilion of white stone with tall arches, a roof garden in rings of green lawn round a round blue fountain pool; (3) a narrow bell tower of white stone with a small blue dome and a slender spire; (4) a narrow hydroponic farm house with green crops behind tall windows, green planting beds on its roof.

COLOURS: white stone, pale silver, cool steel, sapphire and azure glass, lush fresh green lawns and leaves, small glowing blue light lines. Clean, elegant and futuristic. Never pink, purple, violet or magenta in the buildings.

NOT IN THE PICTURE: no ground, no paving, terrace or island under the buildings; no clouds; no cast shadows; no glow spilling onto the magenta; no people or animals; nothing floating between the buildings.
```

## Prompt 2: 12 more buildings and 4 landmarks

Cut with `KEY=magenta tools/cut_building_sheet.py` (4x4). Rows 1-3 are buildings, with one slim spire per quarter (column 4);
row 4 is landmarks (keyed at up to 512px, Round 541).

```
A sprite sheet of 12 separate buildings and 4 grand monuments for a top-down 2D video game, on a flat solid pure magenta background (#FF00FF) with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 4 columns by 4 rows of equal cells; each cell is a tall rectangle, 3 units wide by 4 units tall. Exactly one building or monument in each cell, centred, with clear magenta space between every one and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout. Drawn at high resolution with crisp line work, so everything stays sharp when shown large.

ROWS 1 TO 3, BUILDINGS: in every row, columns 1 and 2 are WIDE buildings (as wide as the cell), column 3 is a NARROW building (two thirds as wide as the cell) and column 4 is a SLIM spire building (half as wide as the cell). Every building's roof fills the top half of the building and its front wall the bottom half. Every building has three floors. All 12 share one scale: every floor is the same height in every building, and a doorway is the same height in every building.

ROW 4, MONUMENTS: each nearly fills its cell, drawn larger than a building's floor would suggest, standing on its own plinth or base.

CAMERA: seen from HIGH ABOVE. Each building is a straight front elevation: its front wall is a flat rectangle facing the viewer, parallel to the bottom edge of the image, and above it the roof is seen from above as a rectangle the same width. Domes, spires and gardens stand on the roof, inside its edges. Monuments are seen the same way: their front faces the viewer and the bottom of the image, their top seen from above. NOT isometric: no corner points at the viewer, no side walls visible, no diagonal edges. Straight crisp edges, a bold dark outline round each one, flat clean shading. Every window is whole; the ground floor has its doorway or shop opening.

THE WORLD: the Sky Isles, a gleaming city of white stone and pale silver steel floating high above a sea of white clouds in bright clear daylight, its towers crowned with slender spires and glowing sapphire-blue glass domes, round tiered terraces with lush green lawns and roof gardens, thin glowing blue light lines along every rim.

ROW 1: (1) a skyport bazaar arcade, a long white building with a row of arched shopfronts under blue glass canopies, a roof of small blue domes; (2) an apartment court of white stone and pale grey with long balconies and climbing green plants, a roof garden with small trees; (3) a narrow white chapel-like hall with one tall arched blue window, a blue dome on its roof; (4) a slim bazaar shop spire with a blue glass shopfront, a small dome and a slender silver spire on its roof.
ROW 2: (1) an aether refinery of silver steel and white panels with blue-glowing pipes running up its front, glowing crystal tanks on its roof; (2) a grand library of white stone with tall columns and blue glass windows, a large sapphire dome on its roof; (3) a narrow lift-tower station with a glass lift shaft lit blue up its front, a round landing pad on its roof; (4) a slim house with balconies and potted plants, a small lawn and a spire on its roof.
ROW 3: (1) an observatory of white stone with a big rotating silver telescope dome on its roof; (2) a bathhouse of white marble with round windows, a roof of shallow round blue pools in a green lawn; (3) a narrow greenhouse tower of white frames and blue-tinted glass full of green plants; (4) a slim relay tower of silver steel with a glowing blue crystal on its roof.
ROW 4, MONUMENTS: (1) the Sky Heart, a huge glowing sapphire-blue crystal floating above a round white stone plinth ringed by silver arches; (2) a round tiered white terrace with a green lawn on each tier rising to a tall slender white spire with a glowing blue tip; (3) a statue of a winged guardian in white stone on a square pedestal, wings spread, between two small blue light pillars; (4) a round three-tiered fountain of white marble with glowing blue water falling from tier to tier.

COLOURS: white stone and marble, pale silver, cool steel, sapphire and azure glass and glow, lush fresh green lawns and leaves, small glowing blue light lines. Clean, elegant and futuristic. Never pink, purple, violet or magenta.

NOT IN THE PICTURE: no ground, no paving, terrace or island under the buildings or monuments (except each monument's own plinth or base); no clouds; no cast shadows; no glow spilling onto the magenta; no people or animals; nothing floating between the cells.
```

## Prompt 3: 12 ground textures and 6 edge strips

Green gaps (no green in any tile or strip, so nothing in the art is keyed out). The tile grid is cut with
`GRID=4 tools/cut_texture_sheet.py` (4 columns, 3 rows; check with `tools/tile_check.py`), the strips with
`tools/cut_edge_strips.py`, the sheet split at the wide green band between them.

```
One sprite sheet, in a tall portrait picture (2:3), of 12 seamless ground textures and 6 seamless edge strips for a top-down 2D game set in the Sky Isles: a gleaming city of white stone and pale silver steel floating high above a sea of white clouds in bright clear daylight, its towers crowned with slender spires and glowing sapphire-blue glass domes, thin glowing blue light lines along every rim. Drawn in clean, crisp game art with thin dark line work.

BACKGROUND AND LAYOUT: a flat solid pure green (#00FF00) background with no gradient, pattern or texture. The top two thirds of the picture: a grid of 4 columns by 3 rows of equal SQUARE tiles, each tile filling its whole square, with a thin green gap between tiles. Then a wide green gap. The bottom third: 6 long horizontal strips stacked one above the other, each filling the width of the picture, with a thin green gap between strips. A thin green gap round the edge of the whole sheet. No labels, numbers, letters or text anywhere.

EVERY TILE IS SEAMLESS: its pattern runs off all four edges and continues exactly on the opposite edge, so the tile repeats without any visible seam or border. No frame, vignette, edge shading or darker rim on any tile; no single big feature in the middle; even detail spread across the whole square. NO TILE HAS A DIRECTION: no stripes, rows, planks or grain running one way.

EVERY STRIP IS SEAMLESS ALONG ITS LENGTH: its left end continues exactly into its right end, the same height and look along its whole length. No end caps, no corners, no frame.

VIEW: straight down from above, everything flat, no perspective, no horizon.

TILES, ROW 1: (1) the island ground: large smooth white stone paving slabs in a mixed square pattern with very thin pale silver seams; (2) the sidewalk: small square pale grey-white tiles with thin cool grey seams and a few tiny sapphire-blue glass tiles scattered; (3) the street: smooth cool steel-grey composite road surface, clearly darker than the paving, with faint fine speckles and tiny blue glints; (4) THE OPEN SKY seen from far above: a sea of soft, bright white clouds with gentle pale blue shadows between them, fluffy and even all over.
TILES, ROW 2: (5) a plaza: polished white marble with a fine sapphire-blue and silver inlay of small circles and lines spread evenly; (6) a cargo deck: brushed steel plates with small bolts and thin blue seam lights; (7) a market floor: white and pale azure ceramic tiles in a simple checker of small squares; (8) a second open sky: thinner white clouds with glimpses of deep blue haze far below between them, even all over.
TILES, ROW 3: (9) the deck beside the open sky: fine pale silver metal grating with small holes; (10) a garden path: fine white and pale grey gravel with tiny blue pebbles; (11) a courtyard: pale grey and white hexagonal stone pavers with thin silver seams; (12) a works floor: dark steel-blue metal plating in square panels with small round blue indicator lights spread evenly.

STRIPS, top to bottom: (1) a kerb: a straight white stone kerb with a thin silver top edge and a row of small glowing blue light dots; (2) a yard rail: a low railing of slim white steel posts with a solid white panel and a thin glowing blue line along its top, seen from above; (3) a garden rim: a border of smooth white stone planter blocks with small white and pale blue flowers in them; (4) a terrace step: a low straight white stone step with a thin glowing blue line along its edge; (5) the island's rim over the open sky: a thick straight lip of white stone and silver steel with a glowing sapphire-blue light strip along its outer side; (6) a pool edge: a straight white marble lip with a thin silver trim line, its outer side stepping down to clear blue water.

STYLE: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise. Bright, clean daylight colours: white, pale silver, cool steel grey, steel blue, sapphire and azure blue, soft white clouds. No green anywhere in the art. Never pink, purple, violet or magenta. The ground calm enough that buildings and people stand out on top.

NOT IN THE PICTURE: no objects standing on the ground, no buildings, no plants, no people, no shadows, no glow spilling onto the green, no lines or markings on the streets.
```

## Prompt 4: 10 ruins and 15 walkable roof gardens

Cut with `KEY=magenta GRID=5 tools/cut_building_sheet.py` (5x5; `ENCLOSED=dark` for the ruins' holes). Ruins go to
`ruinpic-<quarter>`, gardens to `parkpic-<quarter>`.

```
A sprite sheet of 25 separate pictures for a top-down 2D game set in the Sky Isles, a gleaming city of white stone and pale silver steel floating high above a sea of white clouds in bright clear daylight, its towers crowned with slender spires and glowing sapphire-blue glass domes, round tiered terraces with lush green lawns. On a flat solid pure magenta background (#FF00FF), with no gradient, pattern or texture in the background: rows 1 and 2 are wrecked, storm-damaged buildings; rows 3, 4 and 5 are small walkable gardens.

LAYOUT: an invisible grid of 5 columns by 5 rows of equal cells; each cell is a tall rectangle, 3 units wide by 4 units tall. Exactly one picture in each cell, centred, with clear magenta space between every picture and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout. Drawn at high resolution with crisp line work.

In every row, columns 1 and 2 are WIDE, columns 3 and 4 are NARROW and column 5 is SLIM:
- A WIDE picture is as wide as its cell and about as tall as its cell.
- A NARROW picture is two thirds as wide as its cell and about as tall as its cell.
- A SLIM picture is half as wide as its cell and about as tall as its cell.
All 25 share one scale: a doorway is the same size in every picture.

ROWS 1 AND 2, RUINS (blocked, solid wrecks): each keeps the straight outline of the building it was, with all its wreckage inside that rectangle and nothing spilling outside it. What is left of the roof fills the top half and the broken front wall the bottom half, 1 or 2 floors still standing. Cracked white stone, bent silver steel, shattered blue glass, dark dead crystals.
ROW 1: (1) a storm-wrecked market hall with a caved-in blue dome; (2) a burnt-out engine hall with a cracked dark crystal core on its roof; (3) a shattered glass conservatory; (4) a broken apartment block with one wall standing; (5) a snapped beacon spire.
ROW 2: (1) a crashed airship gondola resting on a broken roof; (2) a collapsed library with fallen columns inside its outline; (3) a cracked domed villa; (4) a broken bell tower with its dome fallen in; (5) a narrow broken gate with half an arch.

ROWS 3 TO 5, ROOF GARDENS (places to walk): each is a flat, solid rectangle of ground with straight, crisp edges and square corners, filling its whole rectangle, with a low white stone planter border round all four sides and an open gap in the border at the middle of the bottom side (the entrance). Most of each garden is open green lawn or white paving that a person can walk across; things in it stay small and low or sit along the edges. The middle stays open.
ROW 3: (1) a lawn court with a small round blue pool in one corner and white benches; (2) a ring garden of green lawn round a paved white centre; (3) a lantern garden with small blue lanterns on slim poles along one side; (4) a narrow garden path between small round trees; (5) a slim lawn strip with a single blossom tree at the top.
ROW 4: (1) a fountain court with a small white fountain off-centre; (2) a flower garden in low raised white beds with white and blue flowers; (3) a terrace of cushions and low tables under a light white canopy; (4) a narrow stepping-stone garden beside a small channel of blue water; (5) a slim paved walk with potted plants along both sides.
ROW 5: (1) a sky-viewing terrace of white paving with a low silver telescope on a stand in one corner; (2) a reflecting pool court, a long shallow blue pool along one side and lawn beside it; (3) a herb garden in small square beds with white gravel paths; (4) a narrow lawn with a curved white bench and a small blue light pillar; (5) a slim garden of small round shrubs on white gravel.

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point). The ground of a garden is flat, so it fills its rectangle; anything standing on it shows a little of its front. A ruin shows its roof from above and its front wall below it, facing the viewer; no side walls. Each picture has a 1-pixel dark outline round its whole shape.

STYLE: detailed 2D game art, crisp clean shapes and thin dark line work, flat colours with light, simple shading. White stone and marble, pale silver, sapphire and azure glass and water, lush fresh green lawns and leaves, small glowing blue lights. Never pink, purple, violet or magenta.

NOT IN THE PICTURE: no walkways or paving outside each picture's rectangle; no clouds; no cast shadows; no people or animals; no glow spilling onto the background; nothing floating between the pictures.
```

## Prompt 5: 36 objects

Cut with `KEY=magenta GRID=6 tools/cut_building_sheet.py` (6x6), `ENCLOSED=clear` for frames and racks. Slots: row 1 `cargo`,
row 2 `car`, row 3 `tree`, row 4 `lamp`, `traffic-light`, `sign-traffic` and `clutter`, row 5 `prop-ac`, `prop-solar`,
`prop-tank`, `prop-vent` and two more rooftop pieces, row 6 `clutter`.

```
A sprite sheet of 36 separate objects for a top-down 2D game set in the Sky Isles, a gleaming city of white stone and pale silver steel floating high above a sea of white clouds in bright clear daylight, its towers crowned with slender spires and glowing sapphire-blue glass domes, lush green lawns and trees, thin glowing blue light lines along every rim. On a flat solid pure magenta background (#FF00FF), with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 6 columns by 6 rows of equal SQUARE cells. Exactly one object in each cell, centred, with clear magenta space between every object and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout. Drawn at high resolution with crisp line work, each object filling as much of its cell as its size allows.

ONE SCALE FOR ALL 36: a person would stand exactly as tall as the vending machine. Rows 1 and 2 are large pieces that nearly fill their cells; trees are taller than a person; street objects are tall and thin; rooftop kit and clutter are about half the height of their cells.

ROW 1, CARGO AND YARD PIECES: (1) a stack of rounded white cargo pods with blue stripes; (2) a hover pallet of silver crates with a soft blue glow under it; (3) a small white delivery drone resting on its round landing pad; (4) a white cargo crane arm on a steel base; (5) a rack of glowing blue fuel cells in a white steel frame; (6) a folded white airship sail bundled and tied on a low cart.
ROW 2, VEHICLES (no wheels; they hover): (1) a sleek white sky-skiff with a blue glass canopy, facing right; (2) the same sky-skiff facing the top of the image; (3) a white delivery hover-van with blue trim, facing right; (4) the same hover-van facing the top of the image; (5) a small round white air-taxi pod with a blue glass bubble, facing right; (6) a white hover-bike with a blue light strip, facing right.
ROW 3, TREES AND PLANTS (seen from above, round crowns): (1) a round tree with lush green leaves; (2) a tree with white blossoms among green leaves; (3) a slim tall cypress-like green tree; (4) a small tree in a round white stone planter; (5) a cluster of round green shrubs; (6) a young tree with pale silver-green leaves.
ROW 4, STREET OBJECTS: (1) a tall slim white street lamp with a glowing blue globe; (2) a slim traffic beacon post with blue, white and amber lights; (3) a slim sign post with a glowing blue panel without readable text; (4) a short white bollard with a glowing blue ring; (5) a holo-map kiosk, a white stand with a glowing blue map panel without readable text; (6) a slim flag pole with a long blue banner without letters or symbols.
ROW 5, ROOFTOP KIT: (1) a white rooftop air unit with a fan; (2) a small solar panel on a tilted stand; (3) a round steel water tank on legs; (4) a white rooftop vent; (5) a small white satellite dish; (6) a small white wind turbine with three blades.
ROW 6, CLUTTER: (1) a curved white bench; (2) a round white planter with white and blue flowers; (3) a white recycling bin with a glowing blue light; (4) a white vending machine with glowing blue buttons; (5) a small market kiosk with a white awning and blue fruit crates; (6) a small pile of white and silver crates.

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point): you see the top of each object and a little of its front, which faces the viewer and the bottom of the image. Everything stands upright. Each object has a 1-pixel dark outline round its whole shape.

STYLE: detailed 2D game art, crisp clean shapes and thin dark line work, flat colours with light, simple shading. White, pale silver, cool steel, sapphire and azure glass and glow, fresh green leaves, a little amber only on the traffic beacon. Never pink, purple, violet or magenta.

NOT IN THE PICTURE: no ground, no paving or lawn patch under the objects (except a piece's own pad, stand or planter); no clouds; no cast shadows; no people or animals; no glow spilling onto the background; nothing floating between the objects.
```

## Prompt 6: 18 island undersides and 18 islets and rocks

A 6x6 sheet on magenta. It needs its own cutter and new drawing code:
- Rows 1-3 hang below the south edge of every island. The middle sections are laid side by side, with an end piece at each
  corner. A small island takes one whole piece.
- Rows 4-6 drift in the open sky as scenery, under everything else and never walkable.

```
A sprite sheet of 36 separate pieces for a top-down 2D game set in the Sky Isles: a gleaming city of white stone and pale silver steel floating high above a sea of white clouds in bright clear daylight, each island a platform of grey rock hanging in the sky with glowing sapphire-blue crystal veins, crystals and a few cables hanging beneath it. On a flat solid pure magenta background (#FF00FF), with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 6 columns by 6 rows of equal SQUARE cells. Exactly one piece in each cell, with clear magenta space between every piece and on every side. Nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout. Drawn at high resolution with crisp line work. All 36 at one scale.

ROWS 1 TO 3, ISLAND UNDERSIDES: the rock that hangs BELOW an island's edge, as you look down past the edge from above. The game draws the island's flat top itself; these pieces show only the underside. Each is grey and blue-grey rock in rough vertical facets, narrowing downward into jagged hanging points, with thin glowing sapphire-blue crystal veins, a few small blue crystals, and here and there a short dangling cable with a small blue light. Every underside piece has a TOP edge that is one perfectly straight horizontal line, touching the top of its cell, where it meets the island's rim; the rock hangs down from it and ends in an uneven, pointed bottom edge about two thirds of the way down the cell.
ROW 1, SIX MIDDLE SECTIONS: each exactly as wide as its cell, SEAMLESS SIDEWAYS: its left edge continues exactly into its right edge. All six have the same rock band at their left and right edges (the same depth and the same facets where they meet), so any one can follow any other and many placed side by side make one unbroken underside. Their hanging points differ in the middle.
ROW 2, SIX END PIECES: columns 1 to 3 are LEFT ENDS, where an underside turns an island's west corner: straight vertical cut on the right side matching the middle sections, the rock narrowing in and rounding off to the left. Columns 4 to 6 are RIGHT ENDS, the left ends' mirror images.
ROW 3, SIX WHOLE UNDERSIDES for small islands: each a complete hanging rock with both ends rounded off, its straight top edge as wide as 2 thirds of its cell in columns 1 and 2, half its cell in columns 3 and 4, and one third of its cell in columns 5 and 6.

ROWS 4 AND 5, DISTANT ISLETS: small floating islands drifting in the open sky as scenery, seen from above at a slight tilt: each a flat top with its rocky underside hanging below it, narrowing to jagged points, with thin glowing blue crystal veins. Drawn a little paler and softer, as if through a thin haze, so they read as far away. Each fills about two thirds of its cell.
ROW 4: (1) bare rock with a little green grass; (2) rock with a small white domed hut; (3) rock with a slim white spire; (4) rock with two round green trees; (5) rock with a tiny round white temple; (6) rock with a small blue pool and a lawn.
ROW 5: (1) a long thin islet with a white wall ruin; (2) rock with a small white watchtower with a blue light; (3) two small islets joined by a short rock bridge; (4) rock with a tiny garden of white flowers; (5) rock with a small moored white airship above it; (6) bare rock with one large glowing blue crystal on top.

ROW 6, LOOSE ROCKS: six small floating rocks of different shapes, each about one third of its cell, each with one or two glowing blue crystals, for scattering in the sky.

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point). Everything hangs or floats the right way up: rock points hang downward, toward the bottom of the image, in every piece. Each piece has a 1-pixel dark outline round its whole shape.

STYLE: detailed 2D game art, crisp clean shapes and thin dark line work, flat colours with light, simple shading. Cool grey and blue-grey rock, glowing sapphire and azure crystals, white stone, fresh green grass and trees, bright daylight. Never pink, purple, violet or magenta.

NOT IN THE PICTURE: no clouds, no sky, no paving or buildings on the undersides, no bridges between pieces (except the one rock bridge in row 5), no cast shadows, no glow spilling onto the background, no people.
```

## Prompt 7: skyway rails, 20 pieces

Side rails only (Round 808): the game draws the road over the sky and lays these along both sides. Each rail has three middle
sections that join any to any, so a long skyway doesn't repeat one piece. Cut like Solaris's rails (`tools/cut_solaris_rails.py`,
adapted to five pieces a row and magenta).

```
A sprite sheet of bridge side rails for a top-down 2D game set in the Sky Isles, a gleaming city of white stone and pale silver steel floating high above a sea of white clouds in bright clear daylight, its roads smooth steel-grey with white lane markers, drawn in clean, crisp game art with dark outlines. On a flat solid pure magenta (#FF00FF) background, with no gradient, pattern or texture in the background.

WHAT THEY ARE: the two side edges of a slim, elegant skyway bridge crossing the open sky between two floating islands, drawn WITHOUT the road between them. The game places one rail along each side of its own road, so the road itself is never drawn here. Each rail is ONE LONG NARROW STRIP: on its inner side (the side the road would be on) a low solid parapet of smooth white stone with a thin silver cap and a thin glowing sapphire-blue light line along its top; on its outer side (the side the sky would be on) a narrow white ledge with a thin steel fascia below it. Slim white posts with small glowing blue tips stand in the parapet at even spacing, sitting INSIDE the strip's width or bulging only to the OUTER side, never into the road side. The inner edge of every strip is one perfectly straight clean line along its whole length, so it sits flush against the road. Solid, not see-through: no glass panels, no cables, no canopies. Clean and uncluttered.

THE ENDS: each rail ends at both ends in a slightly wider square end pillar of white stone with a small sapphire-blue crystal on its cap, standing on the outer side of the strip; its inner edge stays on the same straight line as the rest of the rail. The two ends of every rail are mirror images of each other, the same size.

THREE MIDDLE SECTIONS PER RAIL, each with straight cuts at both ends, all the same length and thickness, all with the same parapet and cap where they meet, so any one can follow any other and each repeats seamlessly on its own: (A) plain rail with one post in its middle; (B) the same with a slim white lamp post with a glowing blue globe in place of the post, standing on the outer side; (C) the same with a small round white bay jutting out on the outer side, holding a little blue crystal.

THE PIECES, each one separate, with clear magenta space between every piece and round the edge of the sheet, all at the same scale (each strip the same thickness), five pieces in each row:
ROW 1, THE NORTH RAIL of an east-west bridge (road below it): a horizontal strip, its straight inner edge along its BOTTOM: the WEST END (end pillar and the start of the rail, its right edge a straight vertical cut), MIDDLE A, MIDDLE B, MIDDLE C (straight vertical cuts at both ends), the EAST END (the end of the rail and the end pillar, its left edge a straight vertical cut).
ROW 2, THE SOUTH RAIL of the same bridge (road above it): the same five pieces, its straight inner edge along its TOP, and because the view is tilted you also see the parapet's front face, a band of white wall below its cap.
ROW 3, THE WEST RAIL of a north-south bridge (road to its right): a vertical strip, its straight inner edge along its RIGHT side; five pieces side by side: the NORTH END (end pillar and the start of the rail, its bottom edge a straight horizontal cut), MIDDLE A, MIDDLE B, MIDDLE C (straight horizontal cuts top and bottom), the SOUTH END (the end of the rail and the end pillar, its top edge a straight horizontal cut).
ROW 4, THE EAST RAIL of the same bridge (road to its left): the same five pieces, its straight inner edge along its LEFT side; it is the west rail mirrored left to right.

EVERYTHING STANDS UPRIGHT: every post, lamp and end pillar in every piece stands the right way up, its cap or globe at the top of the image, at both ends of every rail. The pillars at the south end of the north-south rails stand upright exactly like the ones at the north end: never upside down, never hanging below, never mirrored top to bottom.

VIEW: seen from above, tilted 30 degrees from straight down, orthographic (no perspective, no vanishing point), like the buildings: you see the tops of the parapets and posts, and a little of their south-facing fronts. The strips are straight: their long edges are straight lines.

STYLE: detailed 2D game art, crisp clean shapes and thin dark line work, flat colours with light, simple shading, a 1-pixel dark outline round each piece. White stone, pale silver, sapphire-blue glow. Never pink, purple, violet or magenta in the rails. No labels, numbers, letters or text anywhere.

NOT IN THE PICTURE: no road, no deck, no landing plates, no clouds, no sky, no island, no ground; no cast shadows; no glow spilling onto the magenta background; no people or vehicles; nothing floating between the pieces.
```

## Prompt 8: the Sky Isles' objects, events, door piece and boss gate (21 pictures)

Owner: "next" after the seventh. The old objects (`assets/items/poi/sky-*.webp`) are already white, blue and gold, but each one
sits on a puff of cloud. The new islands are paved, so these stand on nothing.

How to cut it:
- Cells 1-17 with `KEY=magenta COLS=7 ROWS=3 MAX=256 tools/cut_object_sheet.py` into `assets/items/poi/`, as `sky-<type>`,
  `events/<event>` and `pieces/compass-needle`. The four event pictures replace the shared ones for the Sky Isles only.
- The four gate pictures in row 3 with `tools/cut_gate_sheet.py`, as the `sky` row.

```
One sprite sheet, in a wide landscape picture (7:3), of 21 separate pictures for a top-down 2D video game set in the Sky Isles: a gleaming city of white stone and pale silver steel floating high above a sea of white clouds in bright clear daylight, its towers crowned with slender spires and glowing sapphire-blue glass domes, round terraces with lush green lawns, thin glowing blue light lines along every rim, small touches of polished gold. Drawn in clean, crisp game art with a bold dark outline round each picture and flat clean shading, as sharp and detailed as a modern hand-drawn game.

BACKGROUND AND LAYOUT: a flat solid pure magenta (#FF00FF) background with no gradient, pattern or texture. An invisible grid of 7 columns by 3 rows of equal SQUARE cells, exactly one picture centred in each cell and filling about three quarters of it, clear magenta space between every picture and on every side; nothing crosses from one cell into another. No labels, numbers, letters or text anywhere. No title, no frame, no poster layout.

CAMERA: seen from HIGH ABOVE, like a top-down city game, the same view for every picture: its front side facing the viewer, parallel to the bottom edge of the picture, its top seen from above, standing up with a little of its front showing. NOT isometric: no corner pointing at the viewer, no diagonal edges, no side faces. Everything stands upright, never upside down.

ROW 1: (1) the Cardsmith's forge: a round white marble workbench under a small white and blue canopy, a glowing blue anvil-plate on it and a few blank glowing cards in a silver rack; (2) the merchant's stall: a white stall with a blue-and-white striped awning, shelves of small glowing goods, and the merchant beside it, a friendly middle-aged man with short natural brown hair in a practical muted blue-grey coat, no uniform, no insignia; (3) a lore stone: a tall slim white marble pillar with a glowing blue band of carved lines (no readable letters) and a small gold cap; (4) a Nexus Waypoint: a round white stone platform ringed by three curved silver arches, a swirl of glowing sapphire light rising in its middle; (5) the Gale Strongbox: a heavy white and gold vault-chest bound in silver chains, a glowing blue lock on its front; (6) a wind vane: a slim white pillar with a gold weather vane and a small spinning blue crystal propeller on top, a short blue pennant streaming from it; (7) a shrine: a white marble pedestal holding a glowing sapphire crystal between two small gold wings.
ROW 2: (1) a campfire: a round gold brazier on three short legs with a calm blue-white flame, a folded blue blanket beside it; (2) a supply cache: two white travel trunks with gold corners and a coil of rope, a pale canvas cloth over one; (3) a sealed door-chest: a large white chest with silver bands and a glowing blue seal on its lid, locked; (4) a treasure chest: a white and gold chest with a gentle blue glow at its seam; (5) a portal: a tall upright arch of white stone with gold trim and a small spire on its top, blue lights down its sides, the space inside filled with a swirling bright sapphire and white light (no scene or city inside it); (6) a compass needle: one long slim needle of polished gold with a sapphire-blue tip and a small round hole at its middle, as if broken off a great compass rose; (7) an updraft well: a round hole in white paving ringed by a low silver rim, white feathers spinning upward in a pale blue swirl of rising air.
ROW 3: (1) an abandoned aerie: a huge round nest of pale woven twigs as wide as a cart, lined with a few lost travellers' things (a satchel, a lantern, a scarf); (2) singing chimes: a bare white-barked tree hung with dozens of small silver and blue glass chimes; (3) a starwell: a round white marble pool whose water shows a deep night sky full of stars even in daylight; (4) the boss GATE seen from the front, CLOSED: two white stone pillars with gold trim, a small blue dome and spire on each, the space between them filled by closed doors of sapphire glass framed in silver, a glowing gold compass-rose seal in the middle; wide and short; (5) the same gate from the front, OPEN: the same two pillars in the same place, the doors swung wide open against the pillars, the space between them empty; (6) the same gate from the side, CLOSED: a tall thin picture, one pillar at the top and one at the bottom, the closed doors seen edge-on as a thin straight bar of silver and blue glass joining them; (7) the same gate from the side, OPEN: the same tall thin picture with the same two pillars and nothing between them. The pillars are exactly the same in the closed and open pictures; the seal glows only on the closed ones.

STYLE: crisp clean shapes and thin dark line work, flat colours with light, simple shading, no photo texture, no blur, no noise, no pixel art. White stone and marble, pale silver, polished gold accents, sapphire and azure glass and glow, a little fresh green only where a plant belongs. Never pink, purple, violet or magenta in any picture.

NOT IN THE PICTURE: no clouds or cloud puffs under the objects, no ground or paving under them (except an object's own base or platform), no cast shadows, no glow spilling onto the magenta, no text.
```

## Prompt 9: sky traffic (24 pictures)

Owner (Round 842): "lets add some objects like birds, hover cars, transport ships, floating cargo, birds, futuristic transport to
the sky/cloud area". Until this sheet comes, the sky's traffic is three pictures from prompt 5 (owner: "dont place motorcycles in the clouds": no hover bikes or motorcycles in this sheet either) (`GEN.skyFlyers`). Cut it with
`KEY=magenta COLS=6 ROWS=4 tools/cut_object_sheet.py` into `assets/environment/sky-gen/props/flyer/`, then list the pictures
with their widths in `GEN.skyFlyers` (birds about 24-40px, hover cars about 50-64px, ships and barges up to about 180px).

```
One sprite sheet, in a wide landscape picture (3:2), of 24 separate pictures for a top-down 2D video game set in the Sky Isles: a gleaming city of white stone and pale silver steel floating high above a sea of clouds. Everything in this sheet is FLYING through the open sky between the floating islands: birds, hover cars, transport ships and floating cargo.

BACKGROUND AND LAYOUT: a flat solid pure magenta (#FF00FF) background with no gradient, pattern or texture. An invisible grid of 6 columns by 4 rows of equal cells, exactly one picture centred in each cell, with a wide margin of plain magenta round every picture; nothing touches or crosses a cell's edge or another picture. No grid lines, no borders, no labels, no numbers, no text anywhere.

CAMERA: seen from HIGH ABOVE, like a top-down city game, the same view for every picture: looking down at the top of each thing at a steep angle, so its top is seen and a little of its front side. Every vehicle and bird travels SIDEWAYS, from left to right across the picture, its nose or beak pointing to the RIGHT.

ROW 1, birds (small, each picture a little flock or a single bird, wings spread in flight): (1) a single white gull gliding, wings wide; (2) three white gulls flying together in a loose line; (3) a single slender blue-grey swallow mid wing-beat; (4) a V of five small white birds; (5) a large white sky-heron with long trailing legs and broad wings; (6) a pair of pale silver-blue doves side by side.

ROW 2, hover cars and small craft: (1) a sleek two-seat white hover car with a blue glass canopy and two glowing sapphire thrusters at the back; (2) a rounded white air taxi with a big domed blue window and four small glowing rotor rings; (3) a small round white courier pod with one porthole window and three short silver fins, a sapphire glow under it; (4) a long low white hover limousine with silver trim and a row of blue windows; (5) a small white delivery drone with four rotor rings carrying one silver parcel under it; (6) a white open sky skiff like a small speedboat with a curved windscreen, silver fins and a blue glow under its hull.

ROW 3, transport ships (the largest pictures, each filling most of its cell): (1) a white passenger sky ferry: a long rounded hull with a row of round blue windows, a small upper deck with a rail, and glowing sapphire engines at the back; (2) a silver cargo freighter: a long flat-topped hull carrying four white shipping containers, two engine pods at the sides; (3) a white airship: a long silver-white gas envelope with thin sapphire bands and a small gondola with blue windows hanging under it; (4) a white sky tram: three short rounded carriages joined in a line, blue window strips, a small glow under each; (5) a white and silver air bus with a long blue window band and two side thrusters; (6) a small white patrol cutter with swept-back wings and a single blue light on top (no insignia, no lettering).

ROW 4, floating cargo: (1) a single white shipping container hanging from a small four-rotor lifting drone; (2) a stack of three silver crates on a hovering pallet with glowing blue pads under its corners; (3) a cluster of five white cargo spheres held together by a silver net, floating; (4) a round white cargo balloon with a silver basket of crates hanging under it; (5) a flat white hover barge loaded with sacks and crates, a small sapphire glow along its sides; (6) a line of three small white cargo pods towed by one little silver tug drone, joined by thin cables.

STYLE: detailed 2D game art, crisp clean shapes and thin dark line work, flat colours with light, simple shading, a 1-pixel dark outline round each picture, no photo texture, no blur, no noise, no pixel art. White and pale silver with polished metal, sapphire-blue glass and sapphire-blue glowing engines and pads. No pink, no purple, no magenta anywhere on the pictures themselves. People, if any, in plain practical clothes in muted colours.

NOT IN THE PICTURE: no clouds, no sky, no ground, no islands, no roads; no cast shadows; no motion lines or speed streaks; no glow spilling onto the magenta background; no text, logos or insignia.
```
