// Extracted from index.html (Round 37) so an external page (compendium.html)
// can read card data via a shared <script src>, without needing access to
// index.html's own inline script scope. Loaded before index.html's main
// inline script, so `defs` is a plain global by the time anything else
// references it -- nothing about how the game itself uses `defs` changed,
// only where it's declared. expansion.js's addCard() still extends this
// same object afterward exactly as before.
const defs={
 strike:{name:'Ember Blade',cost:1,kind:'Attack',icon:'⚔',tiers:[{damage:6},{damage:9},{damage:12},{damage:16}]},
 guard:{name:'Crystal Ward',cost:1,kind:'Defense',icon:'◈',tiers:[{block:5},{block:7},{block:9},{block:12}]},
 focus:{name:'Starlit Focus',cost:0,kind:'Skill',icon:'✦',exhaust:true,tiers:[{draw:2},{draw:2,block:2},{draw:3,block:2},{draw:3,block:3,energy:1}]},
 cleave:{name:'Sundering Arc',cost:2,kind:'Attack',icon:'☄',tiers:[{damage:13},{damage:17},{damage:21},{damage:26}]},
 riposte:{name:'Silver Riposte',cost:1,kind:'Attack',icon:'⟡',tiers:[{damage:4,block:3},{damage:5,block:4},{damage:7,block:5},{damage:9,block:7}]},
 bastion:{name:'Winter Bastion',cost:2,kind:'Defense',icon:'❄',tiers:[{block:11},{block:14},{block:17},{block:21}]},
 mend:{name:'Bloom of Life',cost:0,kind:'Healing',icon:'❀',exhaust:true,tiers:[{heal:7},{heal:9},{heal:12},{heal:16}]},
 // Round 226: a starter heal you can use every time you draw it (Bloom of Life is free but once a fight).
 nanoMend:{name:'Nano Mend',cost:1,kind:'Healing',icon:'✚',tiers:[{heal:7},{heal:9},{heal:11},{heal:14}]},
 spark:{name:'Astral Needle',cost:0,kind:'Attack',icon:'✧',exhaust:true,tiers:[{damage:3},{damage:4},{damage:6},{damage:8}]},
 shatter:{name:'Shatter Lance',cost:2,kind:'Attack',icon:'⚒',pierce:true,tiers:[{damage:10},{damage:13},{damage:16},{damage:20}]},
 phoenix:{name:'Phoenix Covenant',cost:2,kind:'Soulbound Attack',icon:'♨',soulbound:true,tiers:[{damage:14,heal:2},{damage:17,heal:3},{damage:21,heal:4},{damage:26,heal:6}]},
 oath:{name:'Oath of the First Star',cost:2,kind:'Soulbound Defense',icon:'✵',soulbound:true,tiers:[{block:14,draw:1},{block:17,draw:1},{block:20,draw:2},{block:25,draw:2}]},
 neonCovenant:{name:'Neon Covenant',cost:0,kind:'Soulbound Skill',icon:'◉',soulbound:true,tiers:[{draw:1,energy:1},{draw:1,energy:1,block:2},{draw:1,energy:1,block:4},{draw:1,energy:1,block:6}]},
 verdict:{name:'Eternal Verdict',cost:3,kind:'Soulbound Attack',icon:'⚜',soulbound:true,tiers:[{damage:24},{damage:29},{damage:35},{damage:43}]}
};
// Moved alongside `defs` (Round 37) so compendium.html can generate the
// exact same card text the game itself shows, instead of a separate page
// guessing at a description format that doesn't actually exist on `defs`
// entries (there's no flat description string -- the real effect lives
// in `tiers`, and `rules()` is what turns that into readable text).
let stat=c=>({...defs[c.id],...defs[c.id].tiers[c.level]});
function rules(c){const d=stat(c),p=[];if(d.damage)p.push('Deal '+d.damage+' damage.'+(d.pierce?' Pierce: ignores enemy armor.':''));if(d.block)p.push('Gain '+d.block+' block.');if(d.heal)p.push('Heal '+d.heal+' HP.');if(d.draw)p.push('Draw '+d.draw+'.');if(d.energy)p.push('Gain '+d.energy+' energy.');if(d.exhaust)p.push('Exhaust.');return p.join(' ')}
// Round 94: refreshed pixel-art illustrations (512x512 WebP, see
// assets/cards/art-refresh.md). Stages not yet painted reuse the nearest lower
// painted stage (or the first one); stats always follow the real level.
const refreshedCardArt={scorchingSands:[0,1,2,3],skydive:[0,1,2,3],windWall:[0,1,2,3],stormbellToll:[0,1,2,3],oath:[0,1,2,3],packetSniff:[0,1,2,3],logicBomb:[0,1,2,3],cinderCapacitor:[0,1,2,3],saplingStrike:[0,1,2,3],riptide:[0,1,2,3],paradoxEdge:[0,1,2,3],noonPeal:[0,1,2,3],noonBlaze:[0,1,2,3],lightningRod:[0,1,2,3],gustChain:[0,1,2,3],gearwardBulwark:[0,1,2,3],featherfallGrace:[0,1,2,3],crystalShard:[0,1,2,3],cisternAegis:[0,1,2,3],capacitorSpark:[0,1,2,3],ancientOak:[0,1,2,3],heatwave:[0,1,2,3],duskProtocol:[0,1,2,3],staticCoil:[0,1,2,3],squallStep:[0,1,2,3],ghostProtocol:[0,1,2,3],crystalAegis:[0,1,2,3],crystalWard:[0,1,2,3],wardbreakerStep:[0,1,2,3],afterimageWard:[0,1,2,3],barkskin:[0,1,2,3],briarWall:[0,1,2,3],zeroDay:[0,1,2,3],bloomMend:[0,1,2,3],tidalDecision:[0,1,2,3],thunderhead:[0,1,2,3],sunstoke:[0,1,2,3],slipstream:[0,1,2,3],sporeCloud:[0,1,2,3],elderRoot:[0,1,2,3],cloudburst:[0,1,2,3],thunderclap:[0,1,2,3],updraft:[0,1,2,3],featherguard:[0,1,2,3],skyfall:[0,1,2,3],solarLance:[0,1,2,3],oasisDraught:[0,1,2,3],sandVeil:[0,1,2,3],scarabSwarm:[0,1,2,3],sunflare:[0,1,2,3],nanoMend:[0,1,2,3],sift:[0,1,2,3],accelerate:[0,1,2,3],chronoSpike:[0,1,2,3],clockworkVolley:[0,1,2,3],delayedBulwark:[0,1,2,3],futureSight:[0,1,2,3],rewindMend:[0,1,2,3],temporalBarrage:[0,1,2,3],arcBulwark:[0,1,2,3],arcJab:[0,1,2,3],breachSpike:[0,1,2,3],bulwarkBash:[0,1,2,3],chainLightning:[0,1,2,3],lunarEdict:[0,1,2,3],mirrorguard:[0,1,2,3],overclock:[0,1,2,3],phantomResonance:[0,1,2,3],prismLance:[0,1,2,3],rootbind:[0,1,2,3],sovereignGale:[0,1,2,3],static:[0,1,2,3],staticShield:[0,1,2,3],stormBattery:[0,1,2,3],tempestSurge:[0,1,2,3],thornlash:[0,1,2,3],tidebound:[0,1,2,3],tidecall:[0,1,2,3],verdantPact:[0,1,2,3],wildfire:[0,1,2,3],wardenBloom:[0],thornJab:[0],barkWall:[0],thicketsWrath:[0],tideCleaver:[0],moonShackle:[0],crescentGuard:[0],tidalSurge:[0],nightBaton:[0],gauntletBlow:[0],crownEdict:[0],crownWard:[0],sentinelAegis:[0],sentinelRepair:[0],judgementBolt:[0],finalJudgement:[0],crownbreaker:[0],insulatedCloak:[0],nightbreaker:[0],silverMirror:[0],duneJab:[0],sandstoneWard:[0],highNoon:[0],pharaohsEclipse:[0],tideWard:[0],eclipseTide:[0],lunarRally:[0],staticVerdict:[0],thornbreaker:[0],heartwoodAegis:[0],mosswardPurge:[0],brambleMirror:[0],sapwellBloom:[0],rootwardAnchor:[0],brambleStrike:[0],mossGuard:[0],cisternFlood:[0],noonshadeVeil:[0],sunpiercer:[0],anchorChain:[0], bellSilencer:[0], bellOfThunder:[0], galeJab:[0], cloudGuard:[0], matriarchsDive:[0], zenithStrike:[0], smokedGlass:[0], rocSnare:[0], groundingRod:[0], pluckingHook:[0], sovereignsTempest:[0], tyrantsBloom:[0], drowningTide:[0], rootCutter:[0], seedOfDefiance:[0], mooringSpike:[0], calmEye:[0], tempestFall:[0], squallJab:[0], breakwaterWard:[0], phantomChorus:[0], arcOverload:[0], groundWire:[0], eyeOfTheStorm:[0], arcBreaker:[0], dampeningField:[0], mainspringSnap:[0], spannerInTheWorks:[0], stoppedClock:[0], paradoxCollapse:[0], hollowToll:[0], endOfTime:[0], fixedMoment:[0], causalLock:[0], borrowedHour:[0], hourglassShard:[0], steadfastSecond:[0], cogStrike:[0], brassWard:[0], firewallBreaker:[0], neonRush:[0], rootkit:[0], holoDecoy:[0], pulseCannon:[0], systemOverload:[0], dataSiphon:[0], bitFlip:[0],proxyShield:[0],packetStorm:[0],neonBaton:[0],kernelPanic:[0],firmwarePatch:[0],spikeDriver:[0],ghostRoute:[0],chromeBreaker:[0],signalJam:[0],overchargedShot:[0],nullRoute:[0],emberDash:[0],mirageWard:[0],solarFlare:[0],duneStrider:[0],sunforgedAegis:[0],kilnBurst:[0],heliosLance:[0],glassStorm:[0],caravanCache:[0],scorchMend:[0],sunspark:[0],sandshroud:[0],furnaceHeart:[0],obsidianEdge:[0],pyreVolley:[0],dawnMend:[0],sirocco:[0],searingBrand:[0],sunwellBulwark:[0],meltdown:[0],mirageStep:[0],crucible:[0],featherDart:[0],cloudPiercer:[0],stormVeil:[0],skyHook:[0],jetstream:[0],zenithDive:[0],windRider:[0],arcStorm:[0],aeroBarrier:[0],skyforgeHammer:[0],thermalLift:[0]}; // Round 891: Canva art for the new cards (tools/art-refresh/new-cards-889/); Round 767: Brass Ward; Round 766: Cog Strike; Round 761: Steadfast Second; Round 756: four more Chronospire cards; Round 748: four Chronospire cards; Round 742: the last Vespera counters and two Chronospire cards; Round 741: two Vespera finishers and two counters; Round 738: four Vespera cards; Round 736: Elaris's Drowning Tide and three of its counters; Round 732: the last Sky Isles counters and two Elaris cards; Round 730: four more Sky Isles cards; Round 729: the last Solaris counter and three Sky Isles cards; Round 728: Solaris finisher and counter cards; Round 727: the last Aetherbloom cards and two Elaris basics; Round 726: four Aetherbloom cards; Round 725: the last Neon Aftermath duel cards; Round 724: Solaris duel cards; Rounds 721-723: Neon Aftermath duel and counter cards; Round 719: the Lunar Enforcer's four (tools/cut_card_sheet.py); Round 708: Canva base art for the duel and counter cards (four to a sheet, tools/canva_fetch.py, cut in quarters); // Round 620: Canva base art for four cards that had only placeholder symbols (upgrade levels show the base until drawn). Round 180: 36 more paintings from achubu/Cardbound
function cardArtPath(id,level){
 const stages=refreshedCardArt[id];
 if(stages){const artLevel=stages.filter(n=>n<=level).at(-1)??stages[0];return 'assets/cards/level'+artLevel+'/'+id+'.webp'}
 return 'assets/cards/level'+level+'/'+id+'.webp'; // Round 677: every card's art is a 512px WebP (tools/card_art_webp.py)
}
// `const`/function declarations at top level create lexical globals
// (plain `defs`/`stat`/`rules`/`cardArtPath` all work fine from index.
// html's own inline script, in the same document) but do NOT create
// `window.X` properties -- and compendium.html's own detection script
// only checks `window.X` names. Explicitly mirroring these onto `window`
// is what actually makes them visible to that page. Guarded for the test
// harness, which has no `window` at all.
if(typeof window!=='undefined'){window.defs=defs;window.stat=stat;window.rules=rules;window.cardArtPath=cardArtPath}
