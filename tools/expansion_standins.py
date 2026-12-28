#!/usr/bin/env python3
"""Round 878: stand-in art for the new cards (62 in Round 878, 72 more in Round 889, 68 in Round 892) (assets/card-expansion.js). Owner, Round 782: archived card
paintings may stand in while new art is made. Each new card borrows the archived painting below (closest in
theme), saved as a 512px WebP at assets/cards/level0/<id>.webp and shown at every level until its own art
exists. Re-run after changing the table; a card that gets real art is taken out of it and out of
EXPANSION_ART_STANDIN."""
import os, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAINTED = 'unused assets/cards/level{}'  # the archived paintings (level folders hold each card's four stages)
PAINTED_X = 'unused assets/assets/cards/level{}'  # the second archive, for sources written x:name/stage
STANDIN = {  # new card: archived painting, as name/stage (every stand-in a different picture)
    'firewallBreaker': 'verdict/1', 'neonRush': 'spark/1', 'rootkit': 'ghostProtocol/1', 'holoDecoy': 'ghostProtocol/2',
    'pulseCannon': 'spark/2', 'systemOverload': 'ghostProtocol/3', 'dataSiphon': 'spark/3',
    'emberDash': 'cinder/0', 'mirageWard': 'heatwave/0', 'solarFlare': 'phoenix/1', 'duneStrider': 'gale/1',
    'sunforgedAegis': 'gearwardBulwark/1', 'kilnBurst': 'cinder/1', 'heliosLance': 'phoenix/0', 'glassStorm': 'shatter/0',
    'caravanCache': 'focus/0', 'scorchMend': 'mend/0',
    'featherDart': 'gustChain/0', 'cloudPiercer': 'gale/2', 'stormVeil': 'stormglass/0', 'skyHook': 'riposte/0',
    'jetstream': 'gustChain/1', 'zenithDive': 'featherfallGrace/0', 'windRider': 'featherfallGrace/1', 'arcStorm': 'stormglass/1',
    'aeroBarrier': 'bastion/0', 'skyforgeHammer': 'strike/0', 'thermalLift': 'mend/1', 'crosswind': 'duskProtocol/0',
    'canopyCrash': 'ancientOak/0', 'sporeLance': 'venom/0', 'vineSnare': 'guard/0', 'photosynthesis': 'mend/2',
    'venomBloom': 'venom/1', 'worldTreeWrath': 'ancientOak/1',
    'ionShell': 'staticCoil/0', 'voltLash': 'capacitorSpark/0', 'surgeTide': 'cisternAegis/1', 'thunderRelease': 'capacitorSpark/1',
    'crystalLattice': 'crystalWard/0', 'stormglassBlade': 'crystalShard/0', 'undertow': 'glacial/0', 'lighthouseBeam': 'crystalShard/1',
    'squallSurge': 'squallStep/0', 'tideTurner': 'cisternAegis/0', 'galvanicMend': 'staticCoil/1', 'thunderSiege': 'stormglass/2',
    'tickStrike': 'strike/1', 'gearGuard': 'gearwardBulwark/0', 'pendulumSwing': 'cleave/0', 'timeLoop': 'focus/1',
    'stasisField': 'crystalAegis/0', 'epochCleave': 'cleave/1', 'secondHand': 'riposte/1', 'chronoWard': 'crystalAegis/1',
    'hourglassBolt': 'verdict/0', 'rewindStrike': 'counter/0', 'gearstorm': 'shatter/1', 'paradoxShield': 'bastion/1',
    'overwind': 'oath/0', 'temporalEcho': 'oath/1', 'causalityBreak': 'verdict/2',
    # Round 889: the second wave
    'bitFlip': 'logicBomb/3', 'proxyShield': 'afterimageWard/2', 'packetStorm': 'packetSniff/0', 'neonBaton': 'wardbreakerStep/0',
    'kernelPanic': 'logicBomb/1', 'firmwarePatch': 'mend/3', 'spikeDriver': 'paradoxEdge/0', 'ghostRoute': 'ghostProtocol/0',
    'chromeBreaker': 'logicBomb/2', 'signalJam': 'packetSniff/1', 'overchargedShot': 'spark/0', 'nullRoute': 'afterimageWard/1',
    'sunspark': 'noonBlaze/0', 'sandshroud': 'scorchingSands/0', 'furnaceHeart': 'cinderCapacitor/0', 'obsidianEdge': 'cleave/2',
    'pyreVolley': 'noonBlaze/1', 'dawnMend': 'noonPeal/0', 'sirocco': 'scorchingSands/1', 'searingBrand': 'cinder/2',
    'sunwellBulwark': 'gearwardBulwark/2', 'meltdown': 'phoenix/2', 'mirageStep': 'heatwave/1', 'crucible': 'cinderCapacitor/1',
    'gustKick': 'gale/0', 'cirrusStep': 'squallStep/1', 'stormLance': 'lightningRod/0', 'galeForce': 'gustChain/2',
    'mistGuard': 'windWall/2', 'hawksEye': 'skydive/0', 'highAltitude': 'skydive/1', 'cycloneFury': 'gale/3',
    'skyAnchor': 'windWall/1', 'breezeMend': 'featherfallGrace/2', 'sonicBoom': 'stormbellToll/0', 'feintSpiral': 'duskProtocol/1',
    'mossDart': 'saplingStrike/3', 'taprootGuard': 'guard/2', 'thornVolley': 'saplingStrike/1', 'sapMend': 'barkskin/1',
    'overgrowthCrush': 'ancientOak/2', 'toxinBurst': 'venom/2', 'bramblehide': 'barkskin/2', 'seedVault': 'saplingStrike/2',
    'creeperLash': 'ancientOak/3', 'forkedPath': 'duskProtocol/2', 'rotFang': 'venom/3', 'groveColossus': 'barkskin/3',
    'staticTap': 'capacitorSpark/2', 'brineWall': 'cisternAegis/2', 'maelstrom': 'riptide/0', 'conduit': 'staticCoil/2',
    'overloadBurst': 'lightningRod/1', 'tidalHook': 'riptide/1', 'seaSpray': 'glacial/1', 'coralBastion': 'crystalWard/1',
    'ripCurrent': 'riptide/2', 'stormDrum': 'stormbellToll/1', 'galeWatch': 'noonPeal/1', 'leviathansCall': 'glacial/2',
    'clockTap': 'strike/2', 'escapement': 'crystalAegis/2', 'minuteVolley': 'shatter/2', 'skipAhead': 'focus/2',
    'frozenSecond': 'crystalWard/2', 'woundSpring': 'paradoxEdge/1', 'hourHand': 'verdict/3', 'recoilSpring': 'counter/1',
    'tempoShift': 'paradoxEdge/2', 'entropyRay': 'crystalShard/2', 'mainspringGuard': 'gearwardBulwark/3', 'zeroHour': 'cleave/3',
    # Round 901: the energy-next-turn cards
    'powerBank': 'duskProtocol/3', 'solarCell': 'bastion/3', 'updraftRhythm': 'riposte/2', 'dormantSeed': 'guard/3',
    'stormcellOverload': 'shatter/3', 'mainspringCoil': 'crystalAegis/3',
    # Round 892: the third wave (x: is the second archive, unused assets/assets/cards)
    'heatShimmer': 'heatwave/2', 'emberBrand': 'cinder/3', 'scorchLash': 'noonBlaze/2', 'duneCollapse': 'scorchingSands/2',
    'mirageTwin': 'heatwave/3', 'furnaceWall': 'cinderCapacitor/2', 'sunbakedMend': 'noonPeal/2', 'solarSiphon': 'phoenix/3',
    'kindlingSpark': 'x:wildfire/0', 'zenithInferno': 'noonBlaze/3', 'caravanWatch': 'bastion/2', 'glassFurnace': 'cinderCapacitor/3',
    'ashenRecall': 'noonPeal/3', 'sandstormLash': 'scorchingSands/3',
    'zephyrJab': 'gustChain/3', 'updraftGuard': 'x:tempestSurge/1', 'stormMark': 'lightningRod/2', 'thunderSpiral': 'x:chainLightning/0',
    'cloudSiphon': 'skydive/2', 'downdraft': 'skydive/3', 'staticFeather': 'squallStep/2', 'skywardMend': 'featherfallGrace/3',
    'squallBarrier': 'stormbellToll/2', 'skyBreaker': 'x:tempestSurge/0', 'twinGust': 'windWall/3', 'ionFront': 'x:stormBattery/2',
    'plummet': 'x:sovereignGale/0', 'glide': 'squallStep/3',
    'sporeKiss': 'x:thornlash/0', 'stranglerFig': 'x:rootbind/3', 'rotBloom': 'x:thornlash/1', 'thicketWall': 'x:bulwarkBash/2',
    'myceliumNet': 'x:verdantPact/3', 'fernMend': 'x:verdantPact/1', 'venomMark': 'x:thornlash/2', 'rootquake': 'x:rootbind/0',
    'seedlingGuard': 'x:rootbind/1', 'bloodthorn': 'x:wildfire/1', 'witheringTouch': 'x:thornlash/3', 'canopyShelter': 'guard/1',
    'slowRot': 'x:rootbind/2', 'pollenBurst': 'x:verdantPact/2',
    'sparkGap': 'capacitorSpark/3', 'tidalMark': 'riptide/3', 'staticRecall': 'staticCoil/3', 'breakerWave': 'x:tidecall/0',
    'capacitorWall': 'x:staticShield/0', 'markedDischarge': 'lightningRod/3', 'brineMend': 'cisternAegis/3', 'stormSurge': 'stormglass/3',
    'abyssalTide': 'x:tidebound/0', 'pressureFront': 'x:static/0', 'arcLance': 'crystalShard/3', 'riptideWard': 'crystalWard/3',
    'undercurrentPull': 'glacial/3', 'lightningHarvest': 'stormbellToll/3',
    'tickGuard': 'x:clockworkVolley/1', 'rewindLash': 'x:rewindMend/0', 'pendulumGuard': 'afterimageWard/3', 'stopwatch': 'x:accelerate/0',
    'secondStrike': 'wardbreakerStep/1', 'towerFall': 'x:temporalBarrage/0', 'borrowedMinute': 'x:rewindMend/1', 'cogToss': 'x:clockworkVolley/0',
    'timeDebt': 'paradoxEdge/3', 'momentMark': 'wardbreakerStep/2', 'gearworkMend': 'x:delayedBulwark/0', 'leapSecond': 'x:futureSight/0',
}
def find(src):
    folder = PAINTED_X if src.startswith('x:') else PAINTED
    name, stage = src.split(':')[-1].split('/')
    for ext in ('.png', '.jpeg', '.jpg', '.webp'):
        p = os.path.join(ROOT, folder.format(stage), name + ext)
        if os.path.exists(p): return p
    sys.exit('no archived painting ' + src)
def main():
    assert len(set(STANDIN.values())) == len(STANDIN), 'two cards share a stand-in'
    only = set(sys.argv[1:])  # card ids to write (default: all)
    for card, src in STANDIN.items():
        if only and card not in only: continue
        im = Image.open(find(src)).convert('RGB'); s = 512 / max(im.size)
        if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        im.save(os.path.join(ROOT, 'assets/cards/level0', card + '.webp'), quality=85)
    print('wrote', len(only) if only else len(STANDIN), 'stand-in paintings')
if __name__ == '__main__': main()
