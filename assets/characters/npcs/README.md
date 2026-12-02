# Quest NPCs (Round 612)

One sheet of six still NPCs per world (`src/<world>.jpeg`, from `tools/art-refresh/quest-npc-prompts.md`), cut with
`python3 tools/cut_npc_sheet.py src/<world>.jpeg <world> bounty-hunter,scout,leader,veteran,tracker,messenger` into
`<world>/<role>.webp` (300px tall at most, trimmed to the character). One NPC per quest in `QUEST_ORDER` (assets/quests.js):
bounty-hunter = hunt, scout = mini, leader = boss, veteran = elite, tracker = species, messenger = mini2.
World ids are the game's: city (Neon Aftermath), elaris (Solaris), sky, wilds (Elaris), vespera, chronospire.

Done: city, elaris (Round 613), wilds (Round 615), in play (`assets/quest-npcs.js`: add a world's names and stories to `QUEST_NPC_WORLDS`).
