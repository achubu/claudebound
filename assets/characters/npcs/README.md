# Quest NPCs (Round 612)

One sheet of six still NPCs per world (`src/<world>.jpeg`, from `tools/art-refresh/quest-npc-prompts.md`), cut with
`python3 tools/cut_npc_sheet.py src/<world>.jpeg <world> bounty-hunter,scout,leader,veteran,tracker,messenger` into
`<world>/<role>.webp` (300px tall at most, trimmed to the character). One NPC per quest in `QUEST_ORDER` (assets/quests.js):
bounty-hunter = hunt, scout = mini, leader = boss, veteran = elite, tracker = species, messenger = mini2.
World ids are the game's: city (Neon Aftermath), elaris (Solaris), sky, wilds (Elaris), vespera, chronospire.

Done: city, elaris. Not yet wired into the game: they replace the quest-giving shrines, campfires, caches and sealed doors once
every world's sheet is in.
