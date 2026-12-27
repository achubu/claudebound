#!/usr/bin/env python3
"""Round 878: stand-in art for the 62 new cards (assets/card-expansion.js). Owner, Round 782: archived card
paintings may stand in while new art is made. Each new card borrows the archived painting below (closest in
theme), saved as a 512px WebP at assets/cards/level0/<id>.webp and shown at every level until its own art
exists. Re-run after changing the table; a card that gets real art is taken out of it and out of
EXPANSION_ART_STANDIN."""
import os, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAINTED = 'unused assets/cards/level{}'  # the archived paintings (level folders hold each card's four stages)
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
}
def find(src):
    name, stage = src.split('/')
    for ext in ('.png', '.jpeg', '.jpg'):
        p = os.path.join(ROOT, PAINTED.format(stage), name + ext)
        if os.path.exists(p): return p
    sys.exit('no archived painting ' + src)
def main():
    assert len(set(STANDIN.values())) == len(STANDIN), 'two cards share a stand-in'
    for card, src in STANDIN.items():
        im = Image.open(find(src)).convert('RGB'); s = 512 / max(im.size)
        if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        im.save(os.path.join(ROOT, 'assets/cards/level0', card + '.webp'), quality=85)
    print('wrote', len(STANDIN), 'stand-in paintings')
if __name__ == '__main__': main()
