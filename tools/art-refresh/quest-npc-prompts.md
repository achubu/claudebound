# Quest NPCs: one sheet of six still NPCs per world (Round 611)

Owner: "lets create NPC sprites that will be the new quest sources ... each world will need its own set of still NPCs". Each world
gives six quests (`QUEST_ORDER` in `assets/quests.js`: hunt, mini, boss, elite, species, mini2); each sheet has one NPC for each,
in that order: a bounty hunter (defeat 10 enemies), a scout (the first mini-boss), the world's leader (the final boss), a veteran
(elites), a tracker (one species) and a messenger (the second mini-boss). Still pictures (one pose), standing, facing the viewer,
the hero's height. Each prompt is complete on its own. Elaris's sheet is on magenta (green clothes and leaves); the rest on green.

**Owner, Round 665: "we want a conservative look for our characters."** Natural hair colours and ordinary haircuts (no rainbow,
dyed or neon hair, no mohawks), practical clothes in muted colours with the world's glow kept to small accents, and no uniforms
or insignia that read as a political movement. Say so in every character prompt.

## Patch, the Refuge's hacker (Round 665, one picture)

Save as `assets/characters/npcs/city/hacker.webp` (keyed, trimmed, about 300px tall) and set `HACK_GUIDE_ART = true` in
`assets/hack-guide.js`. In place since Round 665 (the owner's Canva picture, natural dark hair, dark greys, small cyan accents).

```
One standing character (a non-player character) for a top-down 2D game set in a ruined neon cyberpunk city at night, on a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background. The whole picture is a tall rectangle, 2 units wide by 3 units tall; the character is centred, full body, feet on the bottom, filling about four fifths of the height, with clear background on every side. No labels, letters, speech bubbles or text anywhere.

CHARACTER: PATCH, a friendly young woman who is the hacker of a survivors' refuge. Natural dark brown hair in a neat, ordinary short cut (not dyed, no bright colours). Thin glasses with a faint cyan glow. A dark grey padded jacket over a black top, dark practical trousers, sturdy boots; a small cyan light on her collar. She raises one hand in a friendly wave and holds a slim keyboard or data-pad in the other, its keys glowing softly cyan. A conservative, practical look: muted dark greys and blacks, with the glow kept to small cyan accents; no rainbow or neon hair, no uniform, badges or insignia.

POSE: standing still, facing the viewer, relaxed and welcoming. Both feet on the ground.

VIEW: seen from the front and a little from above (tilted about 30 degrees from straight down, like a top-down role-playing game), orthographic, no perspective. A 1-pixel dark outline round her whole shape.

STYLE: detailed painted 2D game art like a top-down role-playing game hero sprite: crisp clean shapes, thin dark line work, flat colours with soft simple shading, realistic proportions (not chibi).

NOT IN THE PICTURE: no ground, no floor, no shadow under the feet, no base or pedestal; no glow spilling onto the background; no other people, animals or objects floating around her.
```

## 1. Neon Aftermath

```
A sprite sheet of 6 separate standing characters (non-player characters who give quests) for a top-down 2D game set in a ruined neon cyberpunk city at night (rain-wet streets, glowing pink and cyan signs, scavenged tech), on a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 3 columns by 2 rows of equal cells; each cell is a tall rectangle, 2 units wide by 3 units tall. Exactly one character in each cell, centred, standing on the bottom of the cell, with clear background space between every character and on every side. Nothing crosses from one cell into another. No labels, numbers, letters, speech bubbles or text anywhere.

ONE SCALE FOR ALL 6: every character is about the same height (an adult of ordinary height; a broad or armoured one may be wider, not taller), filling about four fifths of its cell's height, with the same head size, so they stand together as one cast.

CELL 1 (top row): a BOUNTY HUNTER: a tough woman in a long patched coat with a glowing cyan visor, a rifle slung on her back, holding a data-pad of wanted faces.
CELL 2 (top row): a SCOUT: a lean young runner in a hooded jacket with neon trim, goggles on the forehead, a small drone hovering at the shoulder.
CELL 3 (top row): a RESISTANCE LEADER: a grey-haired man in an armoured long coat with a glowing pink sash, arms folded, a holographic map badge.
CELL 4 (bottom row): a VETERAN: a heavy cyborg ex-soldier with one chrome arm, a scarred face and a battered shoulder plate.
CELL 5 (bottom row): a TRACKER: a quiet figure in a rain cape with a handheld scanner showing a glowing creature silhouette.
CELL 6 (bottom row): a MESSENGER: a courier on foot with a glowing parcel strapped to the back and a headset with a blinking light.

POSE: each character stands still, facing the viewer, in a relaxed, readable pose that shows who they are (holding their item, arms folded, a hand raised in greeting). Full body, feet visible, both feet on the ground.

VIEW: seen from the front and a little from above (tilted about 30 degrees from straight down, like a top-down role-playing game), orthographic, no perspective. Each character has a 1-pixel dark outline round its whole shape.

STYLE: detailed painted 2D game art like a top-down role-playing game hero sprite: crisp clean shapes, thin dark line work, flat colours with soft simple shading, realistic proportions (not chibi). Dark city blacks and greys, wet asphalt, with glowing neon pink, cyan and violet accents; worn scavenged tech and patched clothes.

NOT IN THE PICTURE: no ground, no floor, no shadow under the feet, no base or pedestal; no glow spilling onto the background; no other people or animals except a companion named above; nothing floating between the characters.
```

## 2. Solaris

```
A sprite sheet of 6 separate standing characters (non-player characters who give quests) for a top-down 2D game set in a sun-baked desert of sandstone towns, oases with palms, golden sun temples and blue-tiled domes, on a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 3 columns by 2 rows of equal cells; each cell is a tall rectangle, 2 units wide by 3 units tall. Exactly one character in each cell, centred, standing on the bottom of the cell, with clear background space between every character and on every side. Nothing crosses from one cell into another. No labels, numbers, letters, speech bubbles or text anywhere.

ONE SCALE FOR ALL 6: every character is about the same height (an adult of ordinary height; a broad or armoured one may be wider, not taller), filling about four fifths of its cell's height, with the same head size, so they stand together as one cast.

CELL 1 (top row): a BOUNTY HUNTER: a desert ranger in a wrapped sand-coloured scarf and hood, a curved blade at the hip, holding a rolled wanted scroll.
CELL 2 (top row): a SCOUT: a young dune runner with a light cloak, a spyglass and a water skin.
CELL 3 (top row): a SUN PRIEST: an elder in white and gold robes with a sun-disc staff and a tall headdress.
CELL 4 (bottom row): a VETERAN: a broad desert guard in bronze scale armour with a round shield and a spear.
CELL 5 (bottom row): a TRACKER: a beast tracker with a falcon on the gloved arm and a quiver of arrows.
CELL 6 (bottom row): a MESSENGER: a caravan runner with a satchel of letters and a turquoise sash.

POSE: each character stands still, facing the viewer, in a relaxed, readable pose that shows who they are (holding their item, arms folded, a hand raised in greeting). Full body, feet visible, both feet on the ground.

VIEW: seen from the front and a little from above (tilted about 30 degrees from straight down, like a top-down role-playing game), orthographic, no perspective. Each character has a 1-pixel dark outline round its whole shape.

STYLE: detailed painted 2D game art like a top-down role-playing game hero sprite: crisp clean shapes, thin dark line work, flat colours with soft simple shading, realistic proportions (not chibi). Warm sand, sandstone and terracotta, white and saffron cloth, with gleaming gold and deep turquoise accents.

NOT IN THE PICTURE: no ground, no floor, no shadow under the feet, no base or pedestal; no glow spilling onto the background; no other people or animals except a companion named above; nothing floating between the characters.
```

## 3. the Sky Isles

```
A sprite sheet of 6 separate standing characters (non-player characters who give quests) for a top-down 2D game set in a floating sky city of steel and blue glass above white clouds (glass bridges, cyan lights, wind vanes), on a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 3 columns by 2 rows of equal cells; each cell is a tall rectangle, 2 units wide by 3 units tall. Exactly one character in each cell, centred, standing on the bottom of the cell, with clear background space between every character and on every side. Nothing crosses from one cell into another. No labels, numbers, letters, speech bubbles or text anywhere.

ONE SCALE FOR ALL 6: every character is about the same height (an adult of ordinary height; a broad or armoured one may be wider, not taller), filling about four fifths of its cell's height, with the same head size, so they stand together as one cast.

CELL 1 (top row): a BOUNTY HUNTER: a sky marshal in a steel-blue flight coat with a glowing cyan badge, holding a wanted tablet.
CELL 2 (top row): a SCOUT: a young glider pilot with folded wing-pack, flight goggles and a scarf blowing in the wind.
CELL 3 (top row): a SKY ADMIRAL: a tall commander in a white and steel uniform with a long blue cape and a cyan-tipped cane.
CELL 4 (bottom row): a VETERAN: a heavy deck guard in riveted steel armour with a cyan energy shield.
CELL 5 (bottom row): a TRACKER: a cloud naturalist with a net pole and a glass jar holding a small glowing creature.
CELL 6 (bottom row): a MESSENGER: a wind courier on small hover boots with a message tube on the back.

POSE: each character stands still, facing the viewer, in a relaxed, readable pose that shows who they are (holding their item, arms folded, a hand raised in greeting). Full body, feet visible, both feet on the ground.

VIEW: seen from the front and a little from above (tilted about 30 degrees from straight down, like a top-down role-playing game), orthographic, no perspective. Each character has a 1-pixel dark outline round its whole shape.

STYLE: detailed painted 2D game art like a top-down role-playing game hero sprite: crisp clean shapes, thin dark line work, flat colours with soft simple shading, realistic proportions (not chibi). Cool steel greys, white and pale blue, with glowing cyan glass accents; never pink or purple.

NOT IN THE PICTURE: no ground, no floor, no shadow under the feet, no base or pedestal; no glow spilling onto the background; no other people or animals except a companion named above; nothing floating between the characters.
```

## 4. Elaris

```
A sprite sheet of 6 separate standing characters (non-player characters who give quests) for a top-down 2D game set in an enchanted forest village of huge round canopies, mossy stone ruins and glowing blue flowers, on a flat solid pure magenta (#FF00FF) background, with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 3 columns by 2 rows of equal cells; each cell is a tall rectangle, 2 units wide by 3 units tall. Exactly one character in each cell, centred, standing on the bottom of the cell, with clear background space between every character and on every side. Nothing crosses from one cell into another. No labels, numbers, letters, speech bubbles or text anywhere.

ONE SCALE FOR ALL 6: every character is about the same height (an adult of ordinary height; a broad or armoured one may be wider, not taller), filling about four fifths of its cell's height, with the same head size, so they stand together as one cast.

CELL 1 (top row): a BOUNTY HUNTER: a forest warden in a hooded green cloak with a longbow, holding a carved wooden wanted board.
CELL 2 (top row): a SCOUT: a nimble young elf-eared ranger with leaf-patterned leathers and a small horn.
CELL 3 (top row): a DRUID ELDER: an old druid with a long beard woven with leaves, an antler staff with a glowing blue crystal.
CELL 4 (bottom row): a VETERAN: a broad woodsman guard in bark-plated armour with a big axe.
CELL 5 (bottom row): a TRACKER: a beast tracker with a fox companion at the feet and a satchel of herbs.
CELL 6 (bottom row): a MESSENGER: a messenger with a bird on the shoulder and a scroll case.

POSE: each character stands still, facing the viewer, in a relaxed, readable pose that shows who they are (holding their item, arms folded, a hand raised in greeting). Full body, feet visible, both feet on the ground.

VIEW: seen from the front and a little from above (tilted about 30 degrees from straight down, like a top-down role-playing game), orthographic, no perspective. Each character has a 1-pixel dark outline round its whole shape.

STYLE: detailed painted 2D game art like a top-down role-playing game hero sprite: crisp clean shapes, thin dark line work, flat colours with soft simple shading, realistic proportions (not chibi). Fresh forest greens, moss, honey-brown wood and leather, pale weathered stone, with small glowing blue and cyan magic accents.

NOT IN THE PICTURE: no ground, no floor, no shadow under the feet, no base or pedestal; no glow spilling onto the background; no other people or animals except a companion named above; nothing floating between the characters.
```

## 5. Vespera

```
A sprite sheet of 6 separate standing characters (non-player characters who give quests) for a top-down 2D game set in a storm-lashed coastal town of dark slate rock, pale sand paths, violet crystals and copper lightning rods, on a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 3 columns by 2 rows of equal cells; each cell is a tall rectangle, 2 units wide by 3 units tall. Exactly one character in each cell, centred, standing on the bottom of the cell, with clear background space between every character and on every side. Nothing crosses from one cell into another. No labels, numbers, letters, speech bubbles or text anywhere.

ONE SCALE FOR ALL 6: every character is about the same height (an adult of ordinary height; a broad or armoured one may be wider, not taller), filling about four fifths of its cell's height, with the same head size, so they stand together as one cast.

CELL 1 (top row): a BOUNTY HUNTER: a harbour bounty hunter in an oilskin coat and wide hat, a harpoon gun on the back, holding a soggy wanted poster.
CELL 2 (top row): a SCOUT: a young lighthouse lookout with a brass spyglass and a storm lantern.
CELL 3 (top row): a STORM CAPTAIN: a bearded sea captain in a long dark coat with copper buttons and a glowing violet crystal pendant.
CELL 4 (bottom row): a VETERAN: a broad dock guard in copper-plated armour with a lightning-rod halberd crackling violet.
CELL 5 (bottom row): a TRACKER: a tide-pool naturalist in waders with a net and a glowing teal specimen jar.
CELL 6 (bottom row): a MESSENGER: a ferry courier in a rain cape with a waterproof satchel.

POSE: each character stands still, facing the viewer, in a relaxed, readable pose that shows who they are (holding their item, arms folded, a hand raised in greeting). Full body, feet visible, both feet on the ground.

VIEW: seen from the front and a little from above (tilted about 30 degrees from straight down, like a top-down role-playing game), orthographic, no perspective. Each character has a 1-pixel dark outline round its whole shape.

STYLE: detailed painted 2D game art like a top-down role-playing game hero sprite: crisp clean shapes, thin dark line work, flat colours with soft simple shading, realistic proportions (not chibi). Dark slate greys and blue-blacks, oiled canvas and tarred leather, weathered copper, with glowing violet, cyan and teal accents; teal is blue-green, never pure green.

NOT IN THE PICTURE: no ground, no floor, no shadow under the feet, no base or pedestal; no glow spilling onto the background; no other people or animals except a companion named above; nothing floating between the characters.
```

## 6. the Chronospire

```
A sprite sheet of 6 separate standing characters (non-player characters who give quests) for a top-down 2D game set in a vast clockwork tower city of brass gears, stone and stained glass, where time is broken, on a flat solid pure green (#00FF00) background, with no gradient, pattern or texture in the background.

LAYOUT: an invisible grid of 3 columns by 2 rows of equal cells; each cell is a tall rectangle, 2 units wide by 3 units tall. Exactly one character in each cell, centred, standing on the bottom of the cell, with clear background space between every character and on every side. Nothing crosses from one cell into another. No labels, numbers, letters, speech bubbles or text anywhere.

ONE SCALE FOR ALL 6: every character is about the same height (an adult of ordinary height; a broad or armoured one may be wider, not taller), filling about four fifths of its cell's height, with the same head size, so they stand together as one cast.

CELL 1 (top row): a BOUNTY HUNTER: a clockwork marshal in a brass-buttoned coat with a gear-shaped badge, holding a ticking wanted card.
CELL 2 (top row): a SCOUT: a young apprentice with brass goggles and a wind-up mechanical bird on the arm.
CELL 3 (top row): a CHRONOMANCER: an old robed timekeeper with an hourglass staff and floating glowing clock hands round the head.
CELL 4 (bottom row): a VETERAN: a heavy guard in brass clockwork armour with a big gear shield.
CELL 5 (bottom row): a TRACKER: an engineer with a pendulum detector glowing amber and a toolbelt.
CELL 6 (bottom row): a MESSENGER: a pneumatic-post runner with a brass message capsule.

POSE: each character stands still, facing the viewer, in a relaxed, readable pose that shows who they are (holding their item, arms folded, a hand raised in greeting). Full body, feet visible, both feet on the ground.

VIEW: seen from the front and a little from above (tilted about 30 degrees from straight down, like a top-down role-playing game), orthographic, no perspective. Each character has a 1-pixel dark outline round its whole shape.

STYLE: detailed painted 2D game art like a top-down role-playing game hero sprite: crisp clean shapes, thin dark line work, flat colours with soft simple shading, realistic proportions (not chibi). Polished brass and copper, dark stone and walnut wood, cream and burgundy cloth, with glowing amber and gold time-light accents.

NOT IN THE PICTURE: no ground, no floor, no shadow under the feet, no base or pedestal; no glow spilling onto the background; no other people or animals except a companion named above; nothing floating between the characters.
```
