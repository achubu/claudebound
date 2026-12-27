# Art audit (Round 868): pictures that don't match their world

Checked every world by eye three ways: each world's scale sheet (`node tools/scale-sheet.cjs --out <dir>`), eight in-game
rooms per world (seed 3), and every object picture side by side. A colour scan across each world's props (brightness,
saturation, mean colour against the world's median) picked out the candidates. Glowing signs, clouds and the owner's own
v2 sets (Sky Isles, Elaris lake pieces and autumn trees) came up in that scan and were left alone: the owner chose them.

| World | Picture | What's wrong |
| --- | --- | --- |
| Solaris | `assets/environment/solaris-gen/props/car/rover.webp` | a present-day khaki jeep; every other Solaris machine is ivory, teal and gold and hovers |
| Solaris | `assets/environment/solaris-gen/props/car/skiff.webp` | all copper-brown, lost against the caramel road, none of the world's ivory and teal |
| Chronospire | `assets/items/poi/chronospire-chest.webp` | stands on a white marble slab that glows on the dark streets; no other chest has a base |
| Chronospire | `assets/environment/chronospire-gen/props/clutter/crystal-cluster.webp` | flat, bright cartoon crystals beside the world's detailed brass art |
| Chronospire | `assets/environment/chronospire-gen/props/clutter/broken-clock.webp` | a flat pale icon, much lighter and simpler than the clutter round it |

Owner (Round 868): **every prompt is futuristic**, even for something rustic: add futuristic elements (glowing light lines,
holographic displays, energy cells, hover parts, smart locks). Each prompt below is complete on its own. Generate square in
Canva, then take it to full size: `create-design` with the media id as its only reference and the format
`Instagram Post (Square)`, then `export-design` as PNG at width 1024, then `python3 tools/canva_fetch.py out.png <urls> --expect=1024x1024`,
key off green, then `python3 tools/clear_key_green.py --check`. Keep each file's name and about its old aspect ratio, so its
size rules (`GEN_SCALE`, `CITY_FURNITURE_ASPECT`, `clutterH`) still hold.

The first rover (Canva media `MAHetNnBCME`: ivory hover-rover, teal canopy, four hover pads) already meets the brief. The
first chest (`MAHev1GVt6o`) is plain steampunk with nothing futuristic, so it is redrawn with the prompt below.

## 1. Solaris rover

A single futuristic desert hover-rover for a top-down 2D game, seen from high above at a three-quarter angle, facing toward the lower left. Sleek rounded ivory-white body panels with a teal glass canopy and thin teal glowing light lines, polished gold trim, a small solar panel on the roof, a slim holographic display glowing on the dashboard, and four glowing teal hover pads in place of wheels. Clean hand-painted game art style with crisp dark outlines and soft shading, like a polished mobile strategy game. No present-day car shapes, no jeep, no wheels, no rust, no brown. Only the one vehicle, centered, filling most of the picture, with nothing else: no ground, no shadow, no text, no logo, no border. Flat pure green (#00FF00) background everywhere around the vehicle.

## 2. Solaris skiff

A single futuristic sand skiff (a small open two-seat hover boat that glides over desert sand) for a top-down 2D game, seen from high above at a three-quarter angle, facing toward the right. Long sleek pointed hull in ivory-white with a teal glass windshield, thin teal glowing light lines along the hull, polished gold trim and small gold tail fins, a holographic navigation screen at the helm, and two glowing teal hover jets underneath. Clean hand-painted game art style with crisp dark outlines and soft shading, like a polished mobile strategy game. No brown, no copper, no rust. Only the one vehicle, centered, filling most of the picture, with nothing else: no ground, no shadow, no text, no logo, no border. Flat pure green (#00FF00) background everywhere around the vehicle.

## 3. Chronospire chest

A single closed treasure chest for a futuristic clockwork city in a top-down 2D game, seen from high above at a three-quarter angle. Dark stained wood with ornate polished brass bands and corners, and futuristic parts built in: a small glowing amber holographic clock face on the front, a brass smart-lock plate with a glowing keypad ring, thin glowing amber light lines running along the brass bands, and a small energy cell set into the lid. Rich hand-painted game art style with crisp dark outlines and detailed shading, dark brass and deep wood tones with the glow as small accents. The chest stands on nothing: no base, no slab, no pedestal, no floor tile, no shadow. Only the one chest, centered, filling most of the picture, with nothing else: no text, no logo, no border. Flat pure green (#00FF00) background everywhere around the chest.

## 4. Chronospire crystal cluster

A small cluster of glowing blue power crystals for a futuristic clockwork city in a top-down 2D game, seen from high above at a three-quarter angle. Deep sapphire-blue faceted crystals with soft inner light, held in a cracked brass and dark iron energy socket with a glowing blue ring, a few cut cables with glowing ends, bent brass pipe, tiny cogs and rivets among broken paving. Rich hand-painted game art style with crisp dark outlines and detailed shading, muted dark brass and iron tones with the crystals and glow as the bright accents; not flat, not cartoonish. Only the one small cluster, centered, filling most of the picture, with nothing else: no shadow, no text, no logo, no border. Flat pure green (#00FF00) background everywhere around it.

## 5. Chronospire broken clock

A broken futuristic clock lying on the ground in pieces, for a futuristic clockwork city in a top-down 2D game, seen from high above at a three-quarter angle. A cracked glass holographic dial with faint flickering amber numerals, split into a few shards, framed by a dented dark brass rim with thin glowing amber light lines, bent ornate brass hands, a small cracked energy cell and a few loose cogs and a spring beside it. Rich hand-painted game art style with crisp dark outlines and detailed shading, dark brass and weathered tones with the glow as small accents; not flat, not an icon. Only the one broken clock, centered, filling most of the picture, with nothing else: no shadow, no text, no logo, no border. Flat pure green (#00FF00) background everywhere around it.

## Progress (Round 870)

Canva lets one full-size export (create-design, then export) through per cooldown window, and generation also stops after a few
images. Done and waiting:

| Picture | State |
| --- | --- |
| Solaris rover | **in the game** (Round 870, from `MAHetNnBCME`) |
| Chronospire chest (futuristic) | generated, `MAHeweCJuhM`; needs full-size export |
| Neon Aftermath booster pack | **in the game** (Round 871, from `MAHex1iT4_w`; full size via `Pinterest Pin`, `--expect=1024x1536`) |
| Solaris booster pack | **in the game** (Round 874, from `MAHex8P6i50`) |
| Skiff, crystal cluster, broken clock | not generated yet |
| Sky Isles booster pack | **in the game** (Round 876, from `MAHe1wRgbCs`) |
| Elaris booster pack | **in the game** (Round 877, from `MAHe3fGMfMM`) |
| Vespera booster pack | **in the game** (Round 880, from `MAHe42yd8e4`) |
| Chronospire booster pack | **in the game** (Round 881, from `MAHe8Mpbp-Q`) |

