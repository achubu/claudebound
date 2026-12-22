# Elaris, techno-future forest city (Round 843)

Owner, with `reference.webp`: "this is the style i want to have for Elaris, techno future vibes with high tech ruins and also
sprawling podlike city as in the photo attached, generate prompts one at a time when you can".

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

THE WORLD: Elaris, a techno-future city grown into an ancient misty forest. Its buildings are built of dark graphite and gunmetal steel, stacked with round saucer-shaped pods that have domed tops and a ring of warm amber lights round their rims, glowing teal-cyan screens and light panels without any letters, hanging round lantern orbs, pipes and cables running between the parts, and moss and small ferns growing on ledges.

ROW 1, the CANOPY MARKET quarter, busy and full of life: (1) a wide market hall of graphite steel with a row of open shop fronts under small amber-lit awnings, glowing teal screen panels between them, two round saucer pods with amber rim lights on its roof; (2) a food hall with a glass front showing counters and warm amber lights, steaming vents, a big domed pod and a cluster of hanging lantern orbs on its roof; (3) a narrow trader's tower with a vertical column of glowing teal panels up its front, a round saucer pod crowning its roof; (4) a narrow repair shop with a wide roller door half open, tools on hooks, cables coiled on its roof round a small pod.
ROW 2, the POD HOMES quarter, calm and lived-in: (1) a block of stacked round pod flats, each with a round amber-lit window and a small balcony of planters, a moss-edged roof terrace with two domed pods; (2) a row of three joined pod houses with round teal-lit doors, solar panels and fern beds on the roof; (3) a narrow pod tower house, one round pod per floor stacked on a slim steel stem, a domed pod on top with an amber rim; (4) a narrow forest cottage of dark steel and timber with round windows, moss on its roof and a small hanging lantern orb.
ROW 3, the RELAY WORKS quarter, the machines that run the city: (1) a wide power hall of gunmetal steel with a large hangar door and teal guide lights, a big glowing teal energy core in a ring of steel clamps on its roof; (2) a signal relay station with banks of teal screens on its front, a round dish and a lattice mast on its roof; (3) a narrow cooling tower with pipes running up its front and amber warning lights, a round vent grille on its roof; (4) a narrow data spire with a vertical teal light seam, a slim antenna and a small saucer pod on its roof.
ROW 4, the GROVE GARDENS quarter, full of plants: (1) a greenhouse of dark steel frames and glass full of green ferns and orange-leaved shrubs, its roof one big glass dome; (2) a seed vault of graphite stone with a round sealed door and teal light rings, a roof garden of moss and blue flowers; (3) a narrow water tower of steel with a round glass tank of glowing teal water on its roof; (4) a narrow hydroponic tower with green crops behind tall windows and planting beds with small autumn-orange trees on its roof.

COLOURS: graphite, gunmetal and dark steel, glowing teal-cyan, warm amber and orange lights, deep forest green moss and ferns, autumn orange leaves, small blue flowers. Moody, misty and high-tech. Never pink, purple, violet or magenta in the buildings.

NOT IN THE PICTURE: no ground, paving, forest floor or trees under or behind the buildings; no fog over them; no cast shadows; no glow spilling onto the magenta; no people or animals; nothing floating between the buildings.
```
