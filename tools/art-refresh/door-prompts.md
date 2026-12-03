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
