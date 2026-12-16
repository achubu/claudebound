// Round 94: every card level points at an image that exists, and the refreshed
// pixel-art illustrations (assets/cards/art-refresh.md) are used where painted.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert');
const {run}=require('./expansion.test.cjs');
const list=JSON.parse(run(`JSON.stringify(Object.keys(defs).flatMap(id=>[0,1,2,3].map(l=>[id,l,cardArtPath(id,l)])))`));
const missing=list.filter(([, , p])=>!fs.existsSync(path.join(__dirname,'..',p)));
assert.deepEqual(missing,[],'card art files exist');
// Round 236: Sift's stand-in emblem was listed like a painting; Round 358: the owner's paintings for Nano Mend and Sift at all four levels.
// Round 487: the owner's Paradox Edge, Noon Peal, Noon Blaze and Lightning Rod at all four levels.
// Round 523: the owner's Sapling Strike and Riptide at all four levels.
// Round 527: the owner's Packet Sniff, Logic Bomb and Cinder Capacitor at all four levels.
// Round 532: the owner's Oath of the First Star redesign at all four levels.
// Round 529: the owner's Elder Root redesign at levels 1-3; Round 624: its level 0 (Canva).
// Round 180: 36 more paintings from achubu/Cardbound (13 cards now have all four stages).
// Round 620: Canva base paintings for Scorching Sands, Skydive, Wind Wall and Stormbell Toll (levels 1-3 show the base for now). Rounds 622-623: all twelve of their upgrades.
const refreshed={scorchingSands:[0,1,2,3],skydive:[0,1,2,3],windWall:[0,1,2,3],stormbellToll:[0,1,2,3],oath:[0,1,2,3],packetSniff:[0,1,2,3],logicBomb:[0,1,2,3],cinderCapacitor:[0,1,2,3],saplingStrike:[0,1,2,3],riptide:[0,1,2,3],paradoxEdge:[0,1,2,3],noonPeal:[0,1,2,3],noonBlaze:[0,1,2,3],lightningRod:[0,1,2,3],gustChain:[0,1,2,3],gearwardBulwark:[0,1,2,3],featherfallGrace:[0,1,2,3],crystalShard:[0,1,2,3],cisternAegis:[0,1,2,3],capacitorSpark:[0,1,2,3],ancientOak:[0,1,2,3],heatwave:[0,1,2,3],duskProtocol:[0,1,2,3],staticCoil:[0,1,2,3],squallStep:[0,1,2,3],ghostProtocol:[0,1,2,3],crystalAegis:[0,1,2,3],crystalWard:[0,1,2,3],wardbreakerStep:[0,1,2,3],afterimageWard:[0,1,2,3],barkskin:[0,1,2,3],briarWall:[0,1,2,3],zeroDay:[0,1,2,3],bloomMend:[0,1,2,3],tidalDecision:[0,1,2,3],thunderhead:[0,1,2,3],sunstoke:[0,1,2,3],slipstream:[0,1,2,3],sporeCloud:[0,1,2,3],elderRoot:[0,1,2,3],cloudburst:[0,1,2,3],thunderclap:[0,1,2,3],updraft:[0,1,2,3],featherguard:[0,1,2,3],skyfall:[0,1,2,3],solarLance:[0,1,2,3],oasisDraught:[0,1,2,3],sandVeil:[0,1,2,3],scarabSwarm:[0,1,2,3],sunflare:[0,1,2,3],nanoMend:[0,1,2,3],sift:[0,1,2,3],accelerate:[0,1,2,3],chronoSpike:[0,1,2,3],clockworkVolley:[0,1,2,3],delayedBulwark:[0,1,2,3],futureSight:[0,1,2,3],rewindMend:[0,1,2,3],temporalBarrage:[0,1,2,3],arcBulwark:[0,1,2,3],arcJab:[0,1,2,3],breachSpike:[0,1,2,3],bulwarkBash:[0,1,2,3],chainLightning:[0,1,2,3],lunarEdict:[0,1,2,3],mirrorguard:[0,1,2,3],overclock:[0,1,2,3],phantomResonance:[0,1,2,3],prismLance:[0,1,2,3],rootbind:[0,1,2,3],sovereignGale:[0,1,2,3],static:[0,1,2,3],staticShield:[0,1,2,3],stormBattery:[0,1,2,3],tempestSurge:[0,1,2,3],thornlash:[0,1,2,3],tidebound:[0,1,2,3],tidecall:[0,1,2,3],verdantPact:[0,1,2,3],wildfire:[0,1,2,3]};
// Round 708: Canva base paintings for the duel and counter cards that had stand-ins (four to a sheet); levels 1-3 show the base.
const canvaBase=['wardenBloom','thornJab','barkWall','thicketsWrath','tideCleaver','moonShackle','crescentGuard','tidalSurge','nightBaton','gauntletBlow','crownEdict','crownWard','sentinelAegis','sentinelRepair','judgementBolt','finalJudgement','crownbreaker','insulatedCloak','nightbreaker','silverMirror','duneJab','sandstoneWard','highNoon','pharaohsEclipse','tideWard','eclipseTide','lunarRally','staticVerdict','thornbreaker','heartwoodAegis','mosswardPurge','brambleMirror','sapwellBloom','rootwardAnchor','brambleStrike','mossGuard','cisternFlood','noonshadeVeil','sunpiercer','anchorChain','bellSilencer','bellOfThunder','galeJab','cloudGuard','matriarchsDive','zenithStrike','smokedGlass','rocSnare','groundingRod','pluckingHook','sovereignsTempest','tyrantsBloom','drowningTide','rootCutter','seedOfDefiance','mooringSpike','calmEye','tempestFall','squallJab','breakwaterWard','phantomChorus','arcOverload','groundWire','eyeOfTheStorm'];
for(const id of canvaBase){refreshed[id]=[0];assert.ok(fs.statSync(path.join(__dirname,'..','assets/cards/level0',id+'.webp')).size>12000,id+' is a painting, not a stand-in');}
assert.deepEqual(JSON.parse(run(`JSON.stringify(refreshedCardArt)`)),refreshed,'every painting is wired in');
for(const [id,stages] of Object.entries(refreshed)){
 for(const l of stages)assert.equal(run(`cardArtPath(${JSON.stringify(id)},${l})`),`assets/cards/level${l}/${id}.webp`,id+' level '+l+' uses its new painting');
 for(const l of [0,1,2,3])assert(/\.webp$/.test(run(`cardArtPath(${JSON.stringify(id)},${l})`)),id+' level '+l+' borrows a new painting');
}
assert.equal(run(`cardArtPath('accelerate',3)`),'assets/cards/level3/accelerate.webp','Round 205: Accelerate has all four paintings');
assert.equal(run(`cardArtPath('strike',2)`),'assets/cards/level2/strike.webp','Round 677: the first paintings load as 512px WebPs too');
assert.equal(require('node:child_process').spawnSync('python3',['tools/card_art_webp.py','--check'],{cwd:require('node:path').join(__dirname,'..')}).status,0,'Round 677: every card picture the game loads is a WebP of at most 512px');
const sides=JSON.parse(run(`JSON.stringify(Object.keys(SIDE_CARDS).map(sideArtPath))`));assert(sides.every(p=>p.endsWith('.webp')&&fs.existsSync(path.join(__dirname,'..',p))),'all side cards use their refreshed paintings');
console.log('PASS: '+list.length/4+' cards x 4 levels have art; '+Object.values(refreshed).flat().length+' refreshed card paintings and '+sides.length+' side-card paintings wired in.');
