# Sealed doors for every world, one sheet (Round 646)

Owner (Dec 3): "lets get a single prompt to generate doors for every world at once, we want them to look nice and look like
part of the world at the seam". Since Round 645 each world's boss door (and the Chronospire's two wing doors) is sealed by a
switch, quest or puzzle lock (`assets/boss-doors.js`). Only the Chronospire draws a gate today (`chronospire-gate-*.webp`, a
stand-alone 3/4 picture placed over the doorway, `chronoGateBox`); the other worlds show nothing at a sealed door.

The new doors stand **across the road where it meets the room's edge**: a pillar on each kerb and the doors spanning the road
between them, in the same slightly-from-above view as the buildings, so the gate reads as part of the street. Two views per
world: **front** (the road runs up and down the screen: north and south doors) and **side** (the road runs left and right: east
and west doors), each **sealed** and **open** (the pillars stay, the doors are swung or slid aside, the road clear).

One prompt, all six worlds: 6 rows x 4 columns. The sheet is on flat magenta (#FF00FF), because Elaris's art is green (the
other worlds' sheets use green); the prompt keeps magenta and pink out of the art. If the generator crowds or muddles 24
pieces, make the same prompt with only the rows you need (delete the other rows from ROWS and change "6 rows" to match);
everything else stays the same. Check before cutting: every piece upright, each row's four pieces the same gate, pillars the same
size in sealed and open, nothing drawn under or around a piece.

```
A sprite sheet of sealed gates for a 2D adventure game seen from above at a slight angle (the same three-quarter top-down view as the game's buildings: you see the tops of things and a little of their south-facing fronts). Each gate stands across a street exactly where the street leaves the screen, so it must look like part of the street: a solid pillar standing on each side of the road, on the kerbs, and the gate doors spanning the road between the two pillars.

LAYOUT: a grid of 6 ROWS by 4 COLUMNS of equal cells on a flat, solid pure magenta (#FF00FF) background, with clear magenta space between cells and round the edge of the sheet. Exactly one piece in each cell, centred, filling most of its cell. No labels, numbers, letters or text anywhere. No ground, road, shadow, glow halo or scenery drawn under or around any piece: only the gate itself on the flat magenta, so the game's own street shows through.

THE FOUR COLUMNS (the same gate in every column of a row):
COLUMN 1, FRONT, SEALED: the street runs up and down the screen, so the gate is seen from the front: a wide piece, two pillars at the left and right ends and the closed doors filling the whole gap between them. The gap between the pillars' inner faces is about two thirds of the piece's width.
COLUMN 2, FRONT, OPEN: exactly the same pillars, same size and same place in the cell; the doors are swung back flat against the pillars (or slid away into them), leaving the gap between the pillars completely open and empty.
COLUMN 3, SIDE, SEALED: the same gate turned a quarter turn, standing across a street that runs left and right: seen from its narrow end, so it is a tall narrow piece: one pillar at the top and one at the bottom, joined by the closed doors seen edge-on as a thin barrier running straight up and down between them.
COLUMN 4, SIDE, OPEN: the same tall narrow piece with the doors folded back against the two pillars, leaving the gap between the pillars completely open.

EVERY PIECE: upright and drawn from the same view, never upside down or mirrored top to bottom; lamps, banners and finials point up the screen in every cell. Pillars are solid and square-footed, their bases flat and level, ending cleanly at the bottom with nothing below them. The pillars are identical in the sealed and open versions. Each sealed gate has one glowing lock or seal at its centre in the world's accent colour; the open gate's seal is dark. The gates are grand but not huge: the doors are about the height of two people.

THE SIX ROWS (one world each):
ROW 1, a futuristic neon city after a disaster: dark gunmetal pillars with cyan and hot-orange neon strips, the doors a heavy armoured security shutter of ribbed dark steel, a glowing cyan lock panel; sleek, high-tech, no old-world brick or wood.
ROW 2, a sun-baked desert city: carved golden sandstone pillars topped with small sun discs, the doors of dark carved wood banded with bronze and a blue-tiled arch trim, a glowing gold sun-seal at the centre.
ROW 3, a floating sky city of glass and cool steel: slender pale steel pillars with blue glass panels, the doors two sheets of frosted blue glass in steel frames, a glowing ice-blue compass-rose lock; cool blues, steel greys and white only, never pink or purple.
ROW 4, an enchanted forest: mossy weathered pale stone pillars wrapped in roots and small leaves, the doors woven living branches and honey-brown wood, a glowing blue flower-rune seal at the centre.
ROW 5, a storm-lashed coast: dark slate pillars with weathered copper caps and a small copper lightning rod on each, the doors tarred dark wood banded with green-bronze, a glowing violet storm-lock crackling with tiny cyan sparks.
ROW 6, a clockwork tower of time: dark slate pillars banded with polished brass, the doors a round brass vault door of interlocking gears and riveted plates split down the middle, a glowing amber clock-face lock.

STYLE: crisp clean game art with thin dark outlines, flat colours with light, simple shading, no photo texture, no blur, no noise, matching top-down game buildings. Each row in its own world's colours as described. No magenta or pink anywhere in the art (the background is magenta). Every piece sharp-edged against the flat magenta background, with no soft glow spilling onto it.
```

## Cutting (when the sheet comes back)

Key the magenta (`KEY=magenta`, as Elaris's sheets), cut the 24 cells, trim each to its drawn pixels and save as
`assets/items/poi/<world>-gate-<front|side>-<sealed|open>.webp`. Measure each front piece's opening (the gap between the pillars'
inner faces at their base) against its width; the game scales the gate so that opening matches the road's width at the
doorway (the Chronospire's `CHRONO_GATE_OPEN` today), sets its feet on the room's edge across the road, and draws a side piece
on the east or west edge the same way. The sealed or open piece follows `doorLocked` for that exit.

## Round 647: the sheet that came in

The owner's sheet came back as 6 rows x 3 columns (front sealed, front open, side sealed; no side open). The owner chose its third
column for the side doors ("that's the look im going for"). `tools/cut_gate_sheet.py` cuts it (magenta unmixed, trimmed to the
solid pixels) into `assets/items/poi/<world>-gate-<front-sealed|front-open|side-sealed>.webp`; `doorGateBox` in
`assets/boss-doors.js` places them. An open side door shows no gate. A side+above prompt was tried and set aside (it drew
something else).

## Round 650: a simpler prompt, closed and open (owner: "gemini got confused lets try again")

Same 6 x 4 sheet, cut by `tools/cut_gate_sheet.py` (its column list will gain the fourth column). Shorter and plainer than
Round 646: each world's gate is described once, and the four columns are stated as plain pictures.

```
A sprite sheet for a 2D top-down adventure game: 24 gate pictures on a flat solid magenta (#FF00FF) background, arranged in a grid of 6 rows and 4 columns with clear space between them. No text, no labels, no ground and no shadows: only the gates on the magenta.

Each row is one gate. The four pictures in a row are the same gate:
Column 1: the gate seen from the front, CLOSED. Two pillars, one at the left and one at the right, with closed doors filling the space between them. Wide and short.
Column 2: the same gate seen from the front, OPEN. The same two pillars in the same place, the doors swung wide open against the pillars, and the space between the pillars empty.
Column 3: the same gate seen from the side, CLOSED. A tall, thin picture: one pillar at the top, one pillar at the bottom, and the closed doors seen edge-on as a thin straight bar joining them.
Column 4: the same gate seen from the side, OPEN. The same tall, thin picture: the same two pillars at the top and bottom, with nothing between them, just empty magenta.

The six rows:
Row 1: a futuristic neon city: dark steel pillars with cyan neon strips, a heavy steel shutter door, a glowing cyan lock.
Row 2: a desert city: golden sandstone pillars topped with sun discs, dark wooden doors with bronze bands, a glowing gold sun seal.
Row 3: a floating sky city: pale steel pillars with blue glass panels, frosted blue glass doors, a glowing ice-blue lock. Blues, greys and white only.
Row 4: an enchanted forest: mossy pale stone pillars wrapped in roots and leaves, doors of woven branches, a glowing blue flower rune.
Row 5: a stormy sea coast: dark slate pillars with green copper caps, dark tarred wooden doors with copper bands, a glowing violet lock.
Row 6: a clockwork tower: dark stone pillars banded with brass, round brass gear doors, a glowing amber clock-face lock.

Every picture upright, never upside down. The pillars are exactly the same in the closed and open pictures. The lock glows only on the closed pictures. Clean, crisp game art with thin dark outlines and simple shading. No pink or magenta in the gates themselves.
```

If Gemini still mixes them up, make it one row at a time: keep the prompt as it is, delete five of the six rows, and change
"24 gate pictures" to "4 gate pictures" and "6 rows and 4 columns" to "1 row of 4".

## Round 653: one picture per prompt (owner: "give me prompts that you think will get you what you need 1 at a time")

Gemini added pillars when asked for several pieces at once. The only pieces still wanted are the closed doors seen edge-on for
Elaris (forest), Vespera (storm coast) and the Chronospire (clockwork); their pillars are fine. One prompt, one picture, nothing
else in it. Cut each with `tools/cut_gate_sheet.py` support for a single bar (to be added when the pictures arrive).

### Forest
```
One single picture on a flat, solid pure magenta (#FF00FF) background, for a 2D game. In the middle stands ONE closed door seen from its thin edge, as if you were looking at a closed door from the side: a tall, narrow, upright strip about six times taller than it is wide. The door is made of woven honey-brown branches, and halfway up its edge is a small glowing blue flower rune lock. The strip is the same width from top to bottom and ends flat at the top and at the bottom. Only this one door edge: no pillars, no posts, no frame, no caps, no moss clumps, no leaves sticking out, no second piece, no ground, no shadow, no text. Crisp 2D game art with thin dark outlines and simple shading. No pink or magenta in the door.
```

### Storm coast
```
One single picture on a flat, solid pure magenta (#FF00FF) background, for a 2D game. In the middle stands ONE closed door seen from its thin edge, as if you were looking at a closed door from the side: a tall, narrow, upright strip about six times taller than it is wide. The door is dark tarred wood with green copper bands, and halfway up its edge is a small glowing violet lock. The strip is the same width from top to bottom and ends flat at the top and at the bottom. Only this one door edge: no pillars, no posts, no frame, no caps, no pointed tops, no second piece, no ground, no shadow, no text. Crisp 2D game art with thin dark outlines and simple shading. No pink or magenta in the door.
```

### Clockwork tower
```
One single picture on a flat, solid pure magenta (#FF00FF) background, for a 2D game. In the middle stands ONE closed door seen from its thin edge, as if you were looking at a closed door from the side: a tall, narrow, upright strip about six times taller than it is wide. The door is polished riveted brass, and halfway up its edge is a small glowing amber clock-face lock. The strip is the same width from top to bottom and ends flat at the top and at the bottom. Only this one door edge: no pillars, no posts, no frame, no caps, no gears sticking out, no second piece, no ground, no shadow, no text. Crisp 2D game art with thin dark outlines and simple shading. No pink or magenta in the door.
```
