#!/usr/bin/env python3
"""
Round 178: placeholder pixel-art illustrations for each world's own reward cards and the new
mini-boss cards, painted with the pipeline in tools/generate_unique_card_art.py (backdrop;
glow + rune ring at Level 1, orbiting shards at Level 2, rays + gold frame at Level 3).
Output: assets/cards/level<0-3>/<id>.png. Replace any file with hand-made art of the same name.
Usage: python3 tools/generate_world_card_art.py [card ids...]   (Round 681: name the cards; with none it paints every missing one)
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generate_unique_card_art as gu

DESERT = ((40, 22, 8), (110, 66, 24))
SKY = ((40, 90, 150), (150, 200, 240))
FOREST = ((10, 30, 14), (34, 80, 40))
STORM = ((14, 14, 40), (44, 40, 96))
BRASS = ((36, 22, 10), (92, 62, 28))
NEON = ((8, 14, 30), (30, 40, 90))
CARDS = {
    # Round 681: the Thorn Warden's duel deck
    'briarLash':       (*NEON, (110, 200, 90), (220, 255, 200), (200, 60, 60), 'sprout'),
    'strangleRoots':   (*NEON, (90, 150, 70), (210, 240, 190), (150, 110, 60), 'coil'),
    'thornCarapace':   (*NEON, (80, 140, 80), (200, 240, 200), (170, 130, 255), 'shield'),
    'wardenCrush':     (*NEON, (150, 210, 90), (240, 255, 210), (255, 120, 60), 'lance'),
    'witherThorn':     (*NEON, (150, 90, 170), (235, 210, 245), (110, 200, 90), 'sprout'),
    'pruningShears':   (*NEON, (200, 220, 230), (255, 255, 255), (110, 200, 90), 'lance'),
    'thornproofBark':  (*NEON, (150, 110, 70), (240, 220, 190), (110, 200, 90), 'shield'),
    # Round 686: the Lunar Enforcer's and the Crown Sentinel's duel cards and their counters
    'tideCleaver':     (*NEON, (150, 170, 230), (235, 240, 255), (80, 160, 230), 'lance'),
    'moonShackle':     (*NEON, (170, 180, 220), (240, 240, 255), (120, 130, 200), 'coil'),
    'crescentGuard':   (*NEON, (190, 200, 240), (250, 250, 255), (100, 150, 230), 'shield'),
    'tidalSurge':      (*NEON, (60, 140, 220), (200, 235, 255), (230, 240, 255), 'wave'),
    'lunarRally':      (*NEON, (230, 230, 200), (255, 255, 240), (150, 180, 255), 'sun'),
    'crownEdict':      (*NEON, (230, 200, 90), (255, 245, 200), (90, 230, 255), 'lance'),
    'staticVerdict':   (*NEON, (120, 220, 255), (240, 250, 255), (230, 200, 90), 'bolt'),
    'sentinelAegis':   (*NEON, (200, 180, 110), (250, 240, 200), (90, 230, 255), 'shield'),
    'judgementBolt':   (*NEON, (255, 230, 120), (255, 255, 230), (120, 200, 255), 'bolt'),
    'sentinelRepair':  (*NEON, (150, 200, 210), (230, 250, 255), (230, 200, 90), 'gear'),
    # Round 687: the duel bosses' own basics and finishers
    'thornJab':        (*NEON, (120, 170, 90), (225, 245, 210), (200, 120, 90), 'lance'),
    # Round 699: every boss duels: each world's basics and each boss's finisher
    'duneJab':          (*DESERT, (220, 170, 90), (255, 240, 200), (255, 120, 40), 'lance'),
    'sandstoneWard':    (*DESERT, (200, 150, 90), (250, 230, 190), (160, 110, 60), 'shield'),
    'galeJab':          (*SKY, (200, 230, 255), (255, 255, 255), (120, 170, 255), 'lance'),
    'cloudGuard':       (*SKY, (220, 235, 250), (255, 255, 255), (140, 180, 240), 'shield'),
    'brambleStrike':    (*FOREST, (120, 180, 90), (225, 250, 210), (200, 120, 90), 'lance'),
    'mossGuard':        (*FOREST, (90, 150, 90), (215, 240, 210), (150, 200, 120), 'shield'),
    'squallJab':        (*STORM, (110, 170, 230), (225, 240, 255), (200, 220, 255), 'lance'),
    'breakwaterWard':   (*STORM, (80, 140, 200), (210, 235, 255), (150, 200, 255), 'shield'),
    'cogStrike':        (*BRASS, (220, 170, 90), (255, 235, 190), (120, 200, 255), 'lance'),
    'brassWard':        (*BRASS, (200, 150, 70), (250, 225, 170), (120, 200, 255), 'shield'),
    'cisternFlood':     (*DESERT, (70, 160, 220), (210, 245, 255), (255, 210, 90), 'wave'),
    'highNoon':         (*DESERT, (255, 200, 60), (255, 250, 210), (255, 110, 40), 'sun'),
    'pharaohsEclipse':  (*DESERT, (120, 90, 170), (240, 220, 255), (255, 200, 80), 'sun'),
    'bellOfThunder':    (*SKY, (230, 220, 130), (255, 250, 220), (120, 170, 255), 'bell'),
    'matriarchsDive':   (*SKY, (240, 250, 255), (255, 255, 255), (255, 170, 90), 'feather'),
    'zenithStrike':     (*SKY, (255, 240, 120), (255, 255, 230), (120, 170, 255), 'bolt'),
    'drowningTide':     (*FOREST, (60, 140, 200), (200, 235, 255), (120, 200, 120), 'wave'),
    'sovereignsTempest': (*FOREST, (180, 230, 220), (240, 255, 250), (110, 200, 150), 'swirl'),
    'tyrantsBloom':     (*FOREST, (230, 120, 170), (255, 225, 240), (120, 200, 90), 'sprout'),
    'arcOverload':      (*STORM, (130, 210, 255), (240, 250, 255), (255, 230, 120), 'bolt'),
    'phantomChorus':    (*STORM, (190, 170, 240), (245, 240, 255), (120, 200, 255), 'swirl'),
    'tempestFall':      (*STORM, (90, 150, 230), (220, 235, 255), (255, 230, 120), 'bolt'),
    'stoppedClock':     (*BRASS, (230, 200, 120), (255, 245, 210), (120, 200, 255), 'hourglass'),
    'paradoxCollapse':  (*BRASS, (170, 140, 230), (240, 230, 255), (255, 200, 90), 'hourglass'),
    'mainspringSnap':   (*BRASS, (220, 160, 70), (255, 230, 170), (255, 110, 60), 'gear'),
    'hollowToll':       (*BRASS, (160, 160, 180), (235, 235, 245), (170, 130, 255), 'bell'),
    'endOfTime':        (*BRASS, (240, 210, 130), (255, 250, 220), (255, 90, 90), 'hourglass'),
    'barkWall':        (*NEON, (150, 110, 70), (240, 220, 190), (120, 200, 90), 'shield'),
    'nightBaton':      (*NEON, (120, 120, 200), (230, 230, 255), (150, 170, 255), 'lance'),
    'tideWard':        (*NEON, (80, 150, 220), (210, 235, 255), (150, 170, 255), 'shield'),
    'gauntletBlow':    (*NEON, (210, 180, 90), (255, 245, 200), (90, 230, 255), 'lance'),
    'crownWard':       (*NEON, (220, 190, 90), (255, 245, 200), (90, 230, 255), 'shield'),
    'thicketsWrath':   (*NEON, (90, 160, 70), (220, 250, 200), (180, 90, 160), 'roots'),
    'eclipseTide':     (*NEON, (40, 50, 110), (190, 210, 255), (230, 240, 255), 'wave'),
    'finalJudgement':  (*NEON, (255, 220, 110), (255, 255, 230), (120, 200, 255), 'bolt'),
    'silverMirror':    (*NEON, (200, 205, 220), (250, 250, 255), (150, 170, 255), 'crystal'),
    'nightbreaker':    (*NEON, (120, 110, 200), (230, 225, 255), (255, 220, 140), 'lance'),
    'crownbreaker':    (*NEON, (180, 150, 90), (245, 230, 190), (255, 90, 90), 'lance'),
    'insulatedCloak':  (*NEON, (90, 110, 130), (220, 230, 240), (90, 230, 255), 'shield'),
    # Round 685: counter cards
    'noonshadeVeil':   (*DESERT, (90, 70, 140), (240, 220, 255), (255, 200, 80), 'shield'),
    'sunpiercer':      (*DESERT, (255, 200, 80), (255, 250, 220), (255, 140, 40), 'lance'),
    'anchorChain':     (*DESERT, (90, 110, 130), (220, 230, 240), (80, 170, 220), 'coil'),
    'bellSilencer':    (*DESERT, (170, 140, 70), (250, 230, 170), (200, 80, 60), 'bell'),
    'smokedGlass':     (*SKY, (60, 60, 80), (200, 200, 220), (255, 220, 120), 'crystal'),
    'rocSnare':        (*SKY, (140, 110, 80), (240, 220, 190), (220, 90, 60), 'lance'),
    'groundingRod':    (*SKY, (120, 130, 150), (230, 240, 255), (120, 200, 255), 'bolt'),
    'pluckingHook':    (*SKY, (150, 150, 170), (240, 240, 250), (240, 200, 120), 'feather'),
    'rootCutter':      (*FOREST, (170, 150, 120), (240, 230, 210), (220, 90, 50), 'lance'),
    'seedOfDefiance':  (*FOREST, (140, 100, 60), (230, 200, 150), (150, 230, 90), 'sprout'),
    'mooringSpike':    (*FOREST, (110, 120, 130), (220, 230, 240), (80, 180, 200), 'shield'),
    'calmEye':         (*FOREST, (90, 160, 150), (220, 250, 240), (200, 240, 255), 'swirl'),
    'groundWire':      (*STORM, (150, 160, 190), (230, 240, 255), (120, 220, 255), 'bolt'),
    'eyeOfTheStorm':   (*STORM, (90, 110, 170), (210, 230, 255), (160, 120, 255), 'swirl'),
    'arcBreaker':      (*STORM, (120, 200, 255), (240, 250, 255), (255, 120, 80), 'circuit'),
    'dampeningField':  (*STORM, (70, 90, 140), (200, 215, 245), (140, 220, 200), 'wave'),
    'spannerInTheWorks': (*BRASS, (170, 140, 90), (250, 230, 180), (200, 120, 60), 'gear'),
    'fixedMoment':     (*BRASS, (190, 160, 90), (255, 240, 200), (140, 200, 255), 'hourglass'),
    'causalLock':      (*BRASS, (150, 120, 80), (240, 220, 170), (200, 90, 200), 'coil'),
    'borrowedHour':    (*BRASS, (200, 170, 100), (255, 245, 210), (120, 220, 180), 'hourglass'),
    'hourglassShard':  (*BRASS, (210, 190, 140), (255, 250, 230), (255, 140, 90), 'crystal'),
    'steadfastSecond': (*BRASS, (160, 130, 80), (245, 225, 180), (160, 200, 255), 'shield'),
    'wardenBloom':     (*NEON, (230, 140, 190), (255, 230, 245), (120, 220, 120), 'flask'),
    # Round 680: Elaris's Aetherbloom cards (energy + Aether), violet aether accents
    'thornbreaker':    (*FOREST, (120, 200, 90), (230, 255, 200), (170, 130, 255), 'lance'),
    'heartwoodAegis':  (*FOREST, (150, 110, 60), (240, 220, 170), (170, 130, 255), 'shield'),
    'mosswardPurge':   (*FOREST, (110, 210, 150), (230, 255, 235), (190, 150, 255), 'swirl'),
    'brambleMirror':   (*FOREST, (90, 160, 100), (220, 245, 225), (200, 160, 255), 'coil'),
    'sapwellBloom':    (*FOREST, (230, 140, 190), (255, 230, 245), (170, 130, 255), 'flask'),
    'rootwardAnchor':  (*FOREST, (140, 100, 60), (230, 210, 170), (170, 130, 255), 'sprout'),
    # id: (background top, bottom, emblem main, emblem light, accent, motif)
    'sunflare':        (*DESERT, (255, 170, 40), (255, 240, 160), (255, 90, 40), 'sun'),
    'sandVeil':        (*DESERT, (220, 180, 110), (255, 240, 200), (160, 110, 60), 'shield'),
    'scarabSwarm':     (*DESERT, (60, 160, 120), (200, 255, 220), (255, 210, 90), 'scarabs'),
    'oasisDraught':    (*DESERT, (70, 170, 220), (210, 245, 255), (120, 220, 120), 'flask'),
    'solarLance':      (*DESERT, (255, 200, 80), (255, 250, 210), (255, 120, 40), 'lance'),
    'skyfall':         (*SKY, (240, 250, 255), (255, 255, 255), (120, 170, 255), 'feather'),
    'featherguard':    (*SKY, (200, 225, 255), (255, 255, 255), (255, 220, 120), 'shield'),
    'updraft':         (*SKY, (230, 245, 255), (255, 255, 255), (120, 255, 220), 'cloud'),
    'thunderclap':     (*SKY, (255, 240, 120), (255, 255, 230), (160, 140, 255), 'bolt'),
    'cloudburst':      (*SKY, (120, 180, 240), (230, 245, 255), (255, 255, 255), 'wave'),
    'elderRoot':       (*FOREST, (140, 100, 60), (220, 190, 140), (150, 230, 110), 'roots'),
    'sporeCloud':      (*FOREST, (170, 120, 220), (240, 220, 255), (150, 230, 110), 'spores'),
    'briarWall':       (*FOREST, (90, 150, 70), (200, 240, 170), (220, 90, 120), 'shield'),
    'crystalShard':    (*STORM, (170, 200, 255), (245, 250, 255), (130, 255, 240), 'crystal'),
    'crystalWard':     (*STORM, (140, 150, 240), (230, 235, 255), (255, 240, 120), 'shield'),
    'riptide':         (*STORM, (70, 140, 230), (210, 235, 255), (255, 255, 255), 'wave'),
    'squallStep':      (*STORM, (150, 170, 220), (240, 245, 255), (190, 140, 255), 'feather'),
    'cisternAegis':    (*DESERT, (90, 170, 220), (220, 245, 255), (230, 180, 90), 'shield'),
    'noonPeal':        (*DESERT, (240, 190, 90), (255, 245, 200), (255, 255, 255), 'bell'),
    'stormbellToll':   (*SKY, (200, 210, 255), (255, 255, 255), (255, 240, 120), 'bell'),
    'featherfallGrace': (*SKY, (255, 235, 200), (255, 255, 255), (150, 210, 255), 'feather'),
    'gearwardBulwark': (*BRASS, (210, 160, 80), (255, 235, 180), (120, 80, 30), 'gear'),
    'paradoxEdge':     (*BRASS, (230, 190, 110), (255, 245, 210), (130, 220, 255), 'hourglass'),
    # Round 185: the world mechanic cards (Hack, Heat, Tailwind, Growth, Stormcharge).
    'packetSniff':     (*NEON, (95, 242, 224), (220, 255, 250), (255, 80, 200), 'circuit'),
    'logicBomb':       (*NEON, (60, 60, 80), (200, 210, 230), (255, 90, 60), 'bomb'),
    'ghostProtocol':   (*NEON, (130, 200, 255), (235, 250, 255), (95, 242, 224), 'shield'),
    'zeroDay':         (*NEON, (255, 80, 200), (255, 220, 245), (95, 242, 224), 'circuit'),
    'sunstoke':        (*DESERT, (255, 140, 40), (255, 230, 160), (255, 60, 30), 'sun'),
    'scorchingSands':  (*DESERT, (240, 170, 70), (255, 235, 180), (255, 90, 30), 'wave'),
    'heatwave':        (*DESERT, (255, 110, 50), (255, 210, 150), (255, 230, 120), 'wave'),
    'noonBlaze':       (*DESERT, (255, 220, 90), (255, 255, 220), (255, 70, 20), 'sun'),
    'gustChain':       (*SKY, (210, 240, 255), (255, 255, 255), (120, 200, 255), 'swirl'),
    'slipstream':      (*SKY, (180, 225, 255), (255, 255, 255), (160, 255, 230), 'feather'),
    'windWall':        (*SKY, (190, 220, 250), (255, 255, 255), (120, 170, 255), 'shield'),
    'skydive':         (*SKY, (240, 250, 255), (255, 255, 255), (255, 200, 110), 'lance'),
    'saplingStrike':   (*FOREST, (120, 210, 90), (220, 255, 190), (180, 130, 70), 'sprout'),
    'barkskin':        (*FOREST, (130, 95, 55), (210, 180, 130), (140, 220, 100), 'shield'),
    'bloomMend':       (*FOREST, (240, 150, 200), (255, 230, 245), (140, 220, 100), 'sprout'),
    'ancientOak':      (*FOREST, (110, 80, 45), (200, 170, 120), (90, 190, 80), 'roots'),
    'staticCoil':      (*STORM, (190, 160, 255), (245, 235, 255), (130, 255, 240), 'coil'),
    'capacitorSpark':  (*STORM, (255, 240, 120), (255, 255, 230), (190, 150, 255), 'bolt'),
    'thunderhead':     (*STORM, (120, 120, 200), (220, 220, 255), (255, 240, 120), 'cloud'),
    'groundWire':      (*STORM, (200, 200, 220), (255, 255, 255), (255, 240, 120), 'lance'),
    # Round 206: cards from the Cardbound concept lab (Amplify, Choose one, Follow-through).
    'cinderCapacitor': (*NEON, (255, 150, 60), (255, 230, 170), (95, 242, 224), 'coil'),
    'duskProtocol':    (*NEON, (170, 120, 255), (235, 220, 255), (255, 80, 200), 'circuit'),
    'crystalAegis':    (*FOREST, (120, 230, 220), (230, 255, 250), (140, 220, 100), 'crystal'),
    'tidalDecision':   (*FOREST, (80, 170, 230), (215, 245, 255), (140, 220, 100), 'wave'),
    'wardbreakerStep': (*STORM, (255, 210, 110), (255, 250, 220), (130, 255, 240), 'lance'),
    'afterimageWard':  (*STORM, (170, 160, 255), (240, 235, 255), (255, 210, 110), 'shield'),
}
MOTIF = {k: v[5] for k, v in CARDS.items()}


def emblem(d, card, main, light, accent):
    cx, cy, m = 64, 62, MOTIF[card]
    if m == 'sun':
        for k in range(12):
            a = k * math.pi / 6; d.line([cx + 22 * math.cos(a), cy + 22 * math.sin(a), cx + 38 * math.cos(a), cy + 38 * math.sin(a)], fill=accent, width=4)
        d.ellipse([cx - 20, cy - 20, cx + 20, cy + 20], fill=main, outline=light, width=2); d.ellipse([cx - 8, cy - 10, cx + 4, cy + 2], fill=light)
    elif m == 'shield':
        d.polygon([(cx, cy - 36), (cx + 30, cy - 24), (cx + 26, cy + 12), (cx, cy + 36), (cx - 26, cy + 12), (cx - 30, cy - 24)], fill=main, outline=light)
        d.polygon([(cx, cy - 26), (cx + 18, cy - 18), (cx + 15, cy + 6), (cx, cy + 24)], fill=gu.lerp(main, light, .4))
        d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=accent)
    elif m == 'scarabs':
        for dx, dy in ((-20, -14), (18, -10), (-2, 16)):
            d.ellipse([cx + dx - 12, cy + dy - 9, cx + dx + 12, cy + dy + 13], fill=main, outline=light)
            d.line([cx + dx, cy + dy - 9, cx + dx, cy + dy + 13], fill=accent, width=2); d.ellipse([cx + dx - 5, cy + dy - 15, cx + dx + 5, cy + dy - 7], fill=accent)
    elif m == 'flask':
        d.rectangle([cx - 6, cy - 36, cx + 6, cy - 18], fill=light); d.ellipse([cx - 26, cy - 22, cx + 26, cy + 32], fill=main, outline=light, width=2)
        d.ellipse([cx - 18, cy - 4, cx + 18, cy + 26], fill=accent); d.ellipse([cx - 14, cy - 14, cx - 4, cy - 4], fill=light)
    elif m == 'lance':
        d.polygon([(cx - 38, cy + 32), (cx + 30, cy - 30), (cx + 36, cy - 24), (cx - 32, cy + 38)], fill=main)
        d.polygon([(cx + 22, cy - 40), (cx + 46, cy - 16), (cx + 44, cy - 42)], fill=light)
        for k in range(4): d.line([cx - 20 + k * 10, cy + 20 - k * 10, cx - 30 + k * 10, cy + 6 - k * 10], fill=accent, width=2)
    elif m == 'feather':
        d.line([cx - 30, cy + 34, cx + 26, cy - 34], fill=light, width=3)
        for k in range(9):
            t = k / 8; px, py = cx - 24 + t * 46, cy + 26 - t * 54
            d.line([px, py, px - 18 + t * 6, py - 4], fill=main, width=4); d.line([px, py, px + 6, py + 16 - t * 6], fill=gu.lerp(main, accent, t), width=4)
    elif m == 'cloud':
        for dx, dy, r in ((-18, 6, 16), (0, -6, 20), (20, 6, 16), (0, 12, 16)): d.ellipse([cx + dx - r, cy + dy - r, cx + dx + r, cy + dy + r], fill=main)
        for k in range(3): d.line([cx - 16 + k * 16, cy + 36, cx - 16 + k * 16, cy + 24], fill=accent, width=3); d.polygon([(cx - 22 + k * 16, cy + 26), (cx - 10 + k * 16, cy + 26), (cx - 16 + k * 16, cy + 18)], fill=accent)
    elif m == 'bolt':
        d.polygon([(cx + 6, cy - 40), (cx - 18, cy + 4), (cx - 2, cy + 4), (cx - 10, cy + 40), (cx + 20, cy - 8), (cx + 4, cy - 8)], fill=main, outline=light)
        for k in range(3): d.arc([cx - 36 + k * 6, cy - 30 + k * 6, cx + 36 - k * 6, cy + 30 - k * 6], 200, 340, fill=accent, width=2)
    elif m == 'wave':
        for k in range(3):
            y = cy - 20 + k * 18
            d.arc([cx - 40, y - 14, cx, y + 14], 180, 360, fill=gu.lerp(main, light, k / 3), width=5); d.arc([cx, y - 14, cx + 40, y + 14], 0, 180, fill=gu.lerp(main, light, k / 3), width=5)
        d.ellipse([cx + 24, cy - 36, cx + 32, cy - 28], fill=accent)
    elif m == 'roots':
        d.rectangle([cx - 8, cy - 34, cx + 8, cy + 10], fill=main)
        for dx in (-30, -14, 14, 30): d.line([cx, cy + 6, cx + dx, cy + 36], fill=main, width=5)
        d.ellipse([cx - 26, cy - 46, cx + 26, cy - 18], fill=accent)
    elif m == 'spores':
        for k in range(14):
            a = k * 2.4; r = 6 + (k * 7) % 30; s = 3 + k % 4
            d.ellipse([cx + r * math.cos(a) - s, cy + r * math.sin(a) - s, cx + r * math.cos(a) + s, cy + r * math.sin(a) + s], fill=[main, light, accent][k % 3])
    elif m == 'crystal':
        d.polygon([(cx, cy - 40), (cx + 20, cy - 8), (cx + 8, cy + 36), (cx - 8, cy + 36), (cx - 20, cy - 8)], fill=main, outline=light)
        d.polygon([(cx, cy - 40), (cx + 20, cy - 8), (cx, cy)], fill=light); d.line([cx, cy, cx, cy + 36], fill=accent, width=2)
    elif m == 'gear':
        for k in range(10):
            a = k * math.pi / 5; d.rectangle([cx + 30 * math.cos(a) - 7, cy + 30 * math.sin(a) - 7, cx + 30 * math.cos(a) + 7, cy + 30 * math.sin(a) + 7], fill=main)
        d.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], fill=main, outline=light, width=2); d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=accent)
    elif m == 'hourglass':
        d.rectangle([cx - 26, cy - 38, cx + 26, cy - 32], fill=light); d.rectangle([cx - 26, cy + 32, cx + 26, cy + 38], fill=light)
        d.polygon([(cx - 20, cy - 32), (cx + 20, cy - 32), (cx + 3, cy), (cx + 20, cy + 32), (cx - 20, cy + 32), (cx - 3, cy)], fill=main, outline=light)
        d.polygon([(cx - 12, cy + 30), (cx + 12, cy + 30), (cx, cy + 14)], fill=accent); d.line([cx, cy, cx, cy + 14], fill=accent, width=2)
    elif m == 'circuit':
        for k in range(5):
            y = cy - 32 + k * 16; d.line([cx - 38, y, cx - 8 + (k % 2) * 16, y], fill=main, width=3); d.line([cx - 8 + (k % 2) * 16, y, cx + 10, cy], fill=main, width=3)
            d.ellipse([cx - 42, y - 4, cx - 34, y + 4], fill=accent)
        d.rectangle([cx + 6, cy - 16, cx + 38, cy + 16], fill=gu.lerp(main, (0, 0, 0), .5), outline=light, width=2); d.rectangle([cx + 16, cy - 6, cx + 28, cy + 6], fill=accent)
    elif m == 'bomb':
        d.ellipse([cx - 28, cy - 18, cx + 28, cy + 38], fill=main, outline=light, width=2); d.rectangle([cx - 6, cy - 26, cx + 6, cy - 16], fill=light)
        d.line([cx, cy - 26, cx + 14, cy - 40], fill=light, width=3); d.ellipse([cx + 10, cy - 46, cx + 22, cy - 34], fill=accent); d.ellipse([cx - 16, cy - 6, cx - 4, cy + 6], fill=light)
    elif m == 'swirl':
        for k in range(4): d.arc([cx - 40 + k * 9, cy - 34 + k * 8, cx + 40 - k * 9, cy + 34 - k * 8], 20 + k * 40, 300 + k * 40, fill=gu.lerp(main, accent, k / 3), width=5)
    elif m == 'sprout':
        d.rectangle([cx - 3, cy - 10, cx + 3, cy + 36], fill=accent)
        d.ellipse([cx - 34, cy - 30, cx, cy - 2], fill=main, outline=light); d.ellipse([cx, cy - 40, cx + 34, cy - 10], fill=main, outline=light)
        d.ellipse([cx - 30, cy + 28, cx + 30, cy + 40], fill=gu.lerp(accent, (0, 0, 0), .4))
    elif m == 'coil':
        for k in range(6): d.ellipse([cx - 22, cy - 36 + k * 11, cx + 22, cy - 24 + k * 11], outline=gu.lerp(main, light, k / 5), width=4)
        d.line([cx - 30, cy + 34, cx + 30, cy - 38], fill=accent, width=2)
    elif m == 'bell':
        d.polygon([(cx - 8, cy - 34), (cx + 8, cy - 34), (cx + 26, cy + 18), (cx - 26, cy + 18)], fill=main, outline=light)
        d.rectangle([cx - 30, cy + 16, cx + 30, cy + 22], fill=light); d.ellipse([cx - 6, cy + 22, cx + 6, cy + 34], fill=accent)
        for k in range(2): d.arc([cx - 46 - k * 6, cy - 20 - k * 6, cx + 46 + k * 6, cy + 30 + k * 6], 300, 60, fill=accent, width=2)


if __name__ == '__main__':
    gu.CARDS.clear(); gu.CARDS.update({k: v[:5] for k, v in CARDS.items()}); gu.emblem = emblem
    # Painting is not deterministic, so only missing files are written (--force repaints them all).
    force, n = '--force' in sys.argv, 0
    only = [a for a in sys.argv[1:] if not a.startswith('--')]  # Round 681: paint only these cards (since Round 677 every other card's PNG is gone)
    for card in (only or CARDS):
        for level in range(4):
            out = os.path.join(gu.ROOT, 'assets', 'cards', 'level%d' % level, card + '.png')
            if force or not os.path.exists(out): gu.paint(card, level).save(out, optimize=True); n += 1
    print('wrote', n, 'files')
