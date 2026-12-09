'use strict';
// Four-frame generated wildlife sheets. Elements are part of each species' identity.
const ELARIS_WILDLIFE={
 // Round 172: Solaris is a sun-scorched brass desert city, so its creatures were renamed and
 // reworked to match. Ids stay the same so saves carry over. Rounds 193-195 gave them the owner's
 // own sheets (see ELARIS-ART.md).
 cinderFox:{name:'Solar Scarab',icon:'☼',hp:38,attack:7,element:'fire',sheet:'solar-scarab',cycle:'.8s'}, // Round 269: the owner's eight-frame walk (four frames used)
 drownedHeron:{name:'Mirage Ibis',icon:'≈',hp:55,attack:9,element:'water',sheet:'mirage-ibis',cycle:'.8s'}, // Round 270: the owner's eight-frame walk (four frames used)
 blightAntler:{name:'Dune Scorpion',icon:'◆',hp:44,attack:8,element:'earth',sheet:'dune-scorpion',cycle:'.8s'}, // Round 271: the owner's eight-frame walk (four frames used)
 stormMoth:{name:'Dust Devil',icon:'≋',hp:52,attack:9,element:'air',sheet:'dust-devil',cycle:'.8s'}, // Round 272: the owner's eight-frame spin (four frames used)
 // Round 22 mini-bosses (own sheets since Round 195).
 tidewardenElaris:{name:'The Cistern Warden',icon:'≈',hp:70,attack:11,armor:3,element:'water',sheet:'cistern-warden-battle',poses:{attack:1,hurt:3,walk:'cistern-warden'},cycle:'1.4s',boss:true,miniBoss:true} /* Round 661: ChatGPT's battle poses (PR #466) */,
 galeSovereign:{name:'The Noon Toller',icon:'🔔',hp:66,attack:11,armor:3,element:'air',sheet:'noon-toller-battle',poses:{attack:1,hurt:3,walk:'noon-toller'},cycle:'.8s',boss:true,miniBoss:true} // Round 274: the owner's eight-frame walk (four frames used)
};
Object.assign(enemies,ELARIS_WILDLIFE);
// Round 172: art-only keys for the old forest sheets. Vespera and Chronospire recolor these,
// so Solaris species can get their own art without changing the other worlds.
const WILDLIFE_ART={
 // Round 688: Solaris's final boss (shown as the Sun Pharaoh) and the forest's Bloom Tyrant, with ChatGPT's battle poses (PR #501)
 bloomTyrant:{name:'The Sun Pharaoh',sheet:'sun-pharaoh-battle',poses:{attack:1,hurt:3,walk:'sun-pharaoh'},cycle:'.8s',big:true},
 forestTyrant:{name:'The Bloom Tyrant',sheet:'bloom-tyrant-battle',poses:{attack:1,hurt:3,walk:'bloom-tyrant'},cycle:'1.8s',big:true},
 forestFox:{name:'Cinder Fox',sheet:'cinder-fox',cycle:'.8s'}, // Round 303: the owner's eight-frame walk (also the Static Fox and Gearhound, recolored)
 forestHeron:{name:'Drowned Heron',sheet:'drowned-heron',cycle:'1.4s'},
 forestStag:{name:'Blight Antler',sheet:'blight-antler',cycle:'.8s'}, // Round 304: the owner's eight-frame walk (also the Rimeglass and Pendulum Stags, recolored)
 prismThornling:{name:'Prism Thornling',sheet:'vespera/prism-thornling',cycle:'.8s'}, // Round 306: Vespera's own crystal thornling (the owner's eight-frame walk)
 staticFox:{name:'Static Fox',sheet:'vespera/static-fox',cycle:'.8s'},
 tempestMoth:{name:'Tempest Moth',sheet:'vespera/tempest-moth',cycle:'.8s'},
 brinewingHeron:{name:'Brinewing Heron',sheet:'vespera/brinewing-heron',cycle:'.8s'},
 ionShade:{name:'Ion Shade',sheet:'vespera/ion-shade',cycle:'.8s'},
 rimeglassStag:{name:'Rimeglass Stag',sheet:'vespera/rimeglass-stag',cycle:'.8s'},
 arcWisp:{name:'Arc Wisp',sheet:'vespera/arc-wisp',cycle:'.8s'},
 thunderMauler:{name:'Thunder Mauler',sheet:'vespera/thunder-mauler',cycle:'.8s'},
 arcSentinelArt:{name:'The Arc Sentinel',sheet:'vespera/arc-sentinel-battle',poses:{attack:1,hurt:3,walk:'vespera/arc-sentinel'},cycle:'.8s'},
 tempestColossus:{name:'The Tempest Colossus',sheet:'vespera/tempest-colossus-battle',poses:{attack:1,hurt:3,walk:'vespera/tempest-colossus'},cycle:'.8s',big:true},
 gearhound:{name:'Gearhound',sheet:'chronospire/gearhound',cycle:'.8s'},
 tickMoth:{name:'Tick Moth',sheet:'chronospire/tick-moth',cycle:'.8s'},
 mainspringColossusArt:{name:'The Mainspring Colossus',sheet:'chronospire/mainspring-colossus-battle',poses:{attack:1,hurt:3,walk:'chronospire/mainspring-colossus'},cycle:'.9s',big:true}, hollowHourArt:{name:'The Hollow Hour',sheet:'chronospire/hollow-hour-battle',poses:{attack:1,hurt:3,walk:'chronospire/hollow-hour'},cycle:'.9s',big:true} /* Round 661: ChatGPT's battle poses (PR #465) */, // Round 379: the owner's sheets
 clockwardenArt:{name:'The Clockwarden',sheet:'chronospire/clockwarden-battle',poses:{attack:1,hurt:3,walk:'chronospire/clockwarden'},cycle:'.8s'}, // Round 353: Chronospire's mini-boss hovers on its own sheet (drawn from the Crown Observer)
 chronarchArt:{name:'The Chronarch',sheet:'chronospire/chronarch-battle',poses:{attack:1,hurt:3,walk:'chronospire/chronarch'},cycle:'.8s',big:true}, // Round 353: Chronospire's boss walks on its own sheet (drawn from the Bloom Tyrant)
 rustWispArt:{name:'Rust Wisp',sheet:'chronospire/rust-wisp',cycle:'.8s'}, // Round 365: Chronospire's own wisp of rusted clockwork (the owner's detailed 2x2 grid)
 brassSentryArt:{name:'Brass Sentry',sheet:'chronospire/brass-sentry',cycle:'.8s'}, // Round 364: Chronospire's own clockwork sentry (the owner's detailed 2x2 grid)
 paradoxTwinArt:{name:'The Paradox Twin',sheet:'chronospire/paradox-twin-battle',poses:{attack:1,hurt:3,walk:'chronospire/paradox-twin'},cycle:'.8s'}, // Round 363: Chronospire's mini-boss walks on its own sheet (the owner's detailed 2x2 grid)
 lagWraith:{name:'Lag Wraith',sheet:'chronospire/lag-wraith',cycle:'.8s'}, // Round 361: Chronospire's own wraith (the owner's detailed 2x2 grid; its olive afterimages recoloured violet)
 cogMauler:{name:'Cog Mauler',sheet:'chronospire/cog-mauler',cycle:'.8s'}, // Round 349: Chronospire's own mauler (eight-frame walk drawn from the Reactor Mauler)
 pendulumStag:{name:'Pendulum Stag',sheet:'chronospire/pendulum-stag',cycle:'.8s'}, // Round 346: Chronospire's own stag (eight-frame walk drawn from the Blight Antler)
 hourglassHeron:{name:'Hourglass Heron',sheet:'chronospire/hourglass-heron',cycle:'.8s'}, // Round 346: Chronospire's own heron (eight-frame walk drawn from the Drowned Heron) // Round 342: Chronospire's own clockwork moth (an eight-frame flight drawn from the Storm Moth) // Round 341: Chronospire's own clockwork fox (an eight-frame walk drawn from the Cinder Fox) // Round 340: Vespera's boss in its own storm form (an eight-frame walk drawn from the Bloom Tyrant) // Round 339: Vespera's mini-boss in its own storm armor (an eight-frame walk drawn from the Briar Sentinel) // Round 338: Vespera's own storm mauler (an eight-frame walk drawn from the Reactor Mauler) // Round 336: Vespera's own storm wisp (an eight-frame glide drawn from the Data Wisp) // Round 335: Vespera's own frost stag (an eight-frame walk drawn from the Blight Antler) // Round 334: Vespera's own storm wraith (an eight-frame glide drawn from the Phase Shade) // Round 333: Vespera's own storm-coast heron (an eight-frame walk drawn from the Drowned Heron) // Round 332: Vespera's own storm moth (an eight-frame flight drawn from the Storm Moth), no longer the recolored Storm Moth // Round 305: Vespera's own storm fox (the owner's eight-frame walk), no longer the recolored Cinder Fox
 forestMoth:{name:'Storm Moth',sheet:'storm-moth',cycle:'.8s'}, // Round 304: the owner's eight-frame flight (also the Tempest and Tick Moths, recolored)
 // Round 234: Neon Aftermath's Briar Sentinel is animated: stand, shield up, slash (poses: sun-revenant.js),
 // and a walk on the map. The Arc Sentinel and the Brass Sentry borrow it.
 // Round 356 (trial of the owner's refreshed art): the new walk is used everywhere. Before:
 // vineguard:{name:'Briar Sentinel',sheet:'city/briar-sentinel',cycle:'1.6s',poses:{attack:2,hurt:1,walk:'city/briar-sentinel-walk'}},
 vineguard:{name:'Riot Sentinel',sheet:'city/riot-sentinel-battle',poses:{attack:1,hurt:3,walk:'city/riot-sentinel'},cycle:'.8s'}, // Round 476 (owner): the Briar Sentinel is now the Riot Sentinel, a cybernetic security robot (owner's 2x2 draft; its fourth frame, missing the shield, replaced by the second) // Round 358: the owner's detailed 2x2-grid redraw (v2 was Round 356's)
 // Round 252: the Ember Jackal is animated too: stand, rear back when hit, lunge with a raised paw.
 // Round 356 (trial of the owner's refreshed art): the new walk is used everywhere. Before:
 // emberling:{name:'Ember Jackal',sheet:'city/ember-jackal',cycle:'1.2s',poses:{attack:2,hurt:1,walk:'city/ember-jackal-walk'}},
 emberling:{name:'Ember Jackal',sheet:'city/ember-jackal-walk12',cycle:'.8s',frames:12}, // Round 358: the owner's detailed 2x2-grid redraw (v2 was Round 356's)
 // Round 255: the Circuit Thornling scuttles (four of the owner's eight walk frames; no battle poses yet).
 // Round 356 (trial): before, thornling:{name:'Circuit Thornling',sheet:'city/circuit-thornling',cycle:'.8s'},
 thornling:{name:'Circuit Thornling',sheet:'city/circuit-thornling-v3-battle',poses:{attack:1,hurt:3,walk:'city/circuit-thornling-v3'},cycle:'.8s'}, // Round 358: the owner's detailed 2x2-grid redraw (v2 was Round 356's)
 // Round 258: the Tunnel Borehound walks (four of the owner's eight frames; no battle poses yet).
 // Round 357 (trial): the owner's 2x2-grid redraw. Before:
 // burrower:{name:'Tunnel Borehound',sheet:'city/tunnel-borehound',cycle:'.8s'},
 burrower:{name:'Tunnel Borehound',sheet:'city/tunnel-borehound-v2-battle',poses:{attack:1,hurt:3,walk:'city/tunnel-borehound-v2'},cycle:'.8s'},
 // Round 264: the Phase Shade glides (four of the owner's eight frames; no battle poses yet).
 // Round 358 (trial): the owner's 2x2-grid redraw. Before:
 // shade:{name:'Phase Shade',sheet:'city/phase-shade',cycle:'.8s'},
 shade:{name:'Phase Shade',sheet:'city/phase-shade-v2-battle',poses:{attack:1,hurt:3,walk:'city/phase-shade-v2'},cycle:'.8s'},
 // The Lag Wraith, the Paradox Twin (Chronospire) and the Resonant Phantom (Vespera) keep the old shade art, recoloured.
 phaseShadeOld:{name:'Phase Shade',sheet:'city/phase-shade',cycle:'.8s'},
 // Round 266: the Crown Observer hovers (four of the owner's eight frames; no battle poses yet).
 // Round 358 (trial): the owner's detailed 2x2-grid redraw. Before:
 // crownEye:{name:'Crown Observer',sheet:'city/crown-observer',cycle:'.8s'},
 crownEye:{name:'Crown Observer',sheet:'city/crown-observer-v2',cycle:'.8s'},
 // Round 354: the Reactor Mauler walks (four of the owner's eight frames; it had a single still picture, clipped at both sides).
 // Round 356: the Crown Sentinel (mini-boss) floats on its own sheet; it borrowed the Crown Observer's still picture.
 crownSentinel:{name:'The Crown Sentinel',sheet:'city/crown-sentinel-v2-battle',poses:{attack:1,hurt:3,walk:'city/crown-sentinel-v2'},cycle:'.8s'}, // Round 358: the owner's detailed 2x2-grid redraw (Round 356's sheet before)
 forgeBeast:{name:'Reactor Mauler',sheet:'city/reactor-mauler',cycle:'.8s'},
 // Round 267: Neon Aftermath's final boss, the Thorn Warden, strides (four of the owner's eight side-walk frames).
 // Round 358 (trial): the owner's detailed 2x2-grid redraw. Before:
 // thornWarden:{name:'Thorn Warden',sheet:'city/thorn-warden',cycle:'1.1s'},
 thornWarden:{name:'Thorn Warden',sheet:'city/thorn-warden-v2-battle',poses:{attack:1,hurt:3,walk:'city/thorn-warden-v2'},cycle:'1.1s'},
 // Round 268: the mini-boss Lunar Enforcer glides (four of the owner's eight frames; no battle poses yet).
 // Round 358 (trial): the owner's detailed 2x2-grid redraw. Before:
 // moonKnight:{name:'Lunar Enforcer',sheet:'city/lunar-enforcer',cycle:'.8s'},
 moonKnight:{name:'Lunar Enforcer',sheet:'city/lunar-enforcer-v2-battle',poses:{attack:1,hurt:3,walk:'city/lunar-enforcer-v2'},cycle:'.8s'},
 // Round 273: the Data Wisp's fragments orbit its core (four of the owner's eight frames). Vespera's Arc Wisp and
 // Chronospire's Rust Wisp borrow it.
 // Round 358 (trial): the owner's detailed 2x2-grid redraw (before: sheet 'city/data-wisp').
 cryptWisp:{name:'Data Wisp',sheet:'city/data-wisp-v2',cycle:'.8s'}
};
const cityMonsterArt=monsterArt;
// Round 196: a sheet name with a folder ('sky/zenith-roc') is read from assets/monsters/<folder>/;
// big:true draws it in the larger boss box.
// Round 200: bump SPRITE_VERSION when sheets are re-cut, so browsers fetch the new images.
const SPRITE_VERSION='688';
function wildlifeSheetUrl(sheet){return 'assets/monsters/'+(sheet.includes('/')?sheet:'elaris/'+sheet)+'.webp?v='+SPRITE_VERSION} // Round 678: the game loads each sheet's WebP copy (tools/sprite_webp.py); the PNG stays the source
monsterArt=function(id){const animal=ELARIS_WILDLIFE[id]||WILDLIFE_ART[id];if(!animal)return cityMonsterArt(id);return '<span class="monster-sprite wildlife-sprite'+(animal.frames===12?' walk-twelve':'')+(animal.big?' bloom-tyrant':'')+'" role="img" aria-label="'+animal.name+'" style="background-image:url('+wildlifeSheetUrl(animal.sheet)+');--wildlife-cycle:'+animal.cycle+'"></span>'};
// Round 249: a boss node's sprite box was square (142px, sized for Neon Aftermath's boss pictures), which
// stretched the 3:4 sheet frames of every tile-world boss and mini-boss. Boss creature sprites keep 3:4.
const wildlifeBossStyle=document.createElement('style');
wildlifeBossStyle.textContent='.enemy-node.boss .monster-sprite.wildlife-sprite{width:128px;height:170.667px;position:absolute;left:50%;top:-44px;margin-left:-64px}';
document.head.append(wildlifeBossStyle);
const wildlifeStyle=document.createElement('style');
wildlifeStyle.textContent=`
.enemy-node .wildlife-sprite,.battle-monster .wildlife-sprite{display:block;background-repeat:no-repeat;background-size:400% 100%;background-position:0 0;image-rendering:auto;animation:wildlifeFrames calc(var(--wildlife-cycle,1s) * 1.4) steps(1,end) infinite;transform:scaleX(var(--enemy-facing,1));transform-origin:center;filter:drop-shadow(0 5px 3px #0009)}
.enemy-node .wildlife-sprite{width:88px;height:117.333px;position:absolute;left:50%;top:-28px;margin-left:-44px}
.enemy-node:has(.wildlife-sprite){animation:none;transform:translate(-50%,-50%)}
.enemy-node:has(.wildlife-sprite):after{top:98px}
.enemy-node.elite .wildlife-sprite{filter:drop-shadow(0 0 5px #e9ba65)}
.battle-monster .wildlife-sprite{width:150px;height:200px;--enemy-facing:-1}
#battleModal .compact-monster .walk-twelve,.wildlife-sprite.walk-twelve{background-size:1200% 100%}
@media(prefers-reduced-motion:no-preference){.enemy-node .walk-twelve,.battle-monster .walk-twelve,#battleModal .compact-monster .walk-twelve{animation:walkTwelve calc(var(--wildlife-cycle) * 1.4) steps(12,jump-none) infinite}}
@keyframes walkTwelve{from{background-position:0% 0}to{background-position:100% 0}}
@keyframes wildlifeFrames{0%,100%{background-position:0% 0}25%{background-position:33.333333% 0}50%{background-position:66.666667% 0}75%{background-position:100% 0}}
#world .region-portal{left:348px;top:310px;width:104px;height:165px;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;animation:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.region-portal .portal-art{width:96px;height:144px;object-fit:contain;image-rendering:pixelated;animation:gatewayGlow 3s ease-in-out infinite;pointer-events:none}
#world .region-portal small{font:10px system-ui;white-space:nowrap;padding:3px 7px;color:#d7fff0;background:#071f2ee8;border:1px solid #62c5ca;border-radius:4px}
#world .region-portal:hover .portal-art{filter:drop-shadow(0 0 10px #64ffdf)}
#world .region-portal:focus-visible{outline:2px solid #c4fff2;outline-offset:3px}
@keyframes gatewayGlow{0%,100%{filter:drop-shadow(0 0 4px #42bdd8)}50%{filter:drop-shadow(0 0 9px #86fff0)}}
@media(prefers-reduced-motion:reduce){.enemy-node .wildlife-sprite,.battle-monster .wildlife-sprite,.region-portal .portal-art{animation:none}}
`;
document.head.append(wildlifeStyle);
