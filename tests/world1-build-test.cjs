// Round 643: a world 1 build test (not part of the suite). How often each kind of deck beats one Neon Aftermath fight at the
// enemy's own level, with the game's rules on (tempers, traits, boss twists, the side deck locked), the gear a player has by then,
// averaged over six talent builds, played by a player who uses Hack well (crashes the enemy before a hit, doesn't block a
// crashed turn). The starter deck should lose most late fights; the combined decks (Hack, talents and other cards) should land
// near 58% (regular) / 33% (boss). Try a setting without editing the game: HP (health multiplier) and ATK (attack added).
//   ENC=<enemy id> [HP=<x>] [ATK=<n>] [N=<fights per build>] node tests/world1-build-test.cjs
process.env.HARNESS_ONLY = '1'; process.env.TEMPER = '1'; process.env.TRAITS = '1'; process.env.BOSS_TWISTS = '1'; process.env.SIDE_LOCK = '1';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..') + '/';
const { run } = require(R + 'tests/expansion.test.cjs');
run(fs.readFileSync(R + 'assets/sim/bot.js', 'utf8')); run(fs.readFileSync(R + 'assets/sim/lab.js', 'utf8'));
run(`
function botTurnSmart(){
 const b=state.battle;if(!b||b.phase!=='fight')return;
 chooseBoosts();useWeakenNow();botSide();if(!state.battle||state.battle.phase!=='fight')return;
 let guard=0;
 while(guard++<20&&state.battle&&state.battle.phase==='fight'){
  if(typeof siftPending==='function'&&siftPending(b)){siftDiscard(siftDefaultIndex(b));continue}
  const plan=botIntent();
  let affordable=b.hand.map((c,i)=>({c,i,d:stat(c)})).filter(x=>x.d.cost<=b.energy&&!x.d.unplayable&&!(x.d.xCost&&b.energy<1));
  if(affordable.some(x=>!x.d.xCost))affordable=affordable.filter(x=>!x.d.xCost);
  if(!affordable.length)break;
  const rawOf=x=>(x.d.damage||0)+((x.d.damage||0)>0?attackBonus():0)+(boostedCardUids(b).includes(x.c.uid)?boostAmount():0);
  const dmgOf=x=>{const r=rawOf(x);return r>0?(x.d.pierce?r:Math.max(0,r-(b.enemy.armor||0)))*(x.d.hits||1)+(x.d.burn?x.d.burn*2:0)+(x.d.poison?x.d.poison*2:0)+(x.d.kindle?x.d.kindle*2:0):0};
  const lethal=affordable.find(x=>dmgOf(x)>0&&dmgOf(x)>=b.enemy.hp+(b.enemy.guard||0));if(lethal){playCard(lethal.i);continue}
  const frozen=(b.freeze||0)>0, rawThreat=(plan.kind==='elemental'&&b.counter)?0:Math.max(0,(plan.damage||0)-(plan.shear?0:talentRank('plating')));
  const threat=frozen?0:rawThreat, limit=hackLimit(b), glitch=b.glitch||0, hit=Math.max(rawThreat, (b.enemy.attack||8));
  // crash it now, before a hit lands
  if(!frozen&&rawThreat-b.block>0){const cr=affordable.filter(x=>x.d.hack&&glitch+x.d.hack>=limit).sort((a,c)=>a.d.cost-c.d.cost)[0];if(cr){playCard(cr.i);continue}}
  if((plan.kind==='charge'||plan.kind==='elemental')&&!b.counter&&!frozen){const cc=affordable.find(x=>x.d.counter);if(cc){playCard(cc.i);continue}}
  if(threat-b.block>0){const bc=affordable.filter(x=>x.d.block>0).sort((a,c)=>(c.d.block+(c.d.hack||0)*hit/limit)-(a.d.block+(a.d.hack||0)*hit/limit))[0];if(bc){playCard(bc.i);continue}}
  if(state.hp<state.maxHp*.5){const hc=affordable.find(x=>x.d.heal>0);if(hc){playCard(hc.i);continue}}
  const draw=affordable.find(x=>x.d.cost===0&&!(x.d.damage||x.d.block||x.d.heal));if(draw){playCard(draw.i);continue}
  const worth=x=>dmgOf(x)+(x.d.hack||0)*hit/limit;
  const atk=affordable.filter(x=>worth(x)>0&&(dmgOf(x)>0||x.d.hack)).sort((a,c)=>(worth(c)/Math.max(1,c.d.cost))-(worth(a)/Math.max(1,a.d.cost)))[0];if(atk){playCard(atk.i);continue}
  const any=affordable.find(x=>(x.d.block>0&&threat>b.block)||(x.d.heal>0&&state.hp<state.maxHp));if(any){playCard(any.i);continue}
  break;
 }
 if(state.battle&&state.battle.phase==='fight'){chooseRetain();botPitch();endTurn()}
}
const botTurnPlain=botTurn; botTurn=function(){return globalThis.SMART?botTurnSmart():botTurnPlain()};
`);
const ENC = process.env.ENC, N = +(process.env.N || 8), LVUP = +(process.env.LVUP || 0), NOGEAR = !!process.env.NOGEAR, CARDLV = process.env.CARDLV;
// Round 644: LVUP=<n> plays at the enemy's level + n, NOGEAR=1 without gear, CARDLV=<n> with every card at that level.
if (process.env.HP) run(`BALANCE.perEnemy.${ENC}={...(BALANCE.perEnemy.${ENC}||{}),hp:${+process.env.HP}}`);
if (process.env.ATK) run(`BALANCE.perEnemy.${ENC}={...(BALANCE.perEnemy.${ENC}||{}),attack:${+process.env.ATK}}`);
run(`globalThis.__e=simEncounters('city').find(e=>e.type==='${ENC}'&&e.kind!=='zone'||e.type==='${ENC}'&&e.level===Math.max(...simEncounters('city').filter(x=>x.type==='${ENC}').map(x=>x.level)))`);
const DECKS = {
  starter: ['strike', 'strike', 'guard', 'guard', 'focus', 'mend', 'packetSniff', 'ghostProtocol'],
  hackMix: ['logicBomb', 'bastion', 'cleave', 'ghostProtocol', 'riposte', 'packetSniff', 'shatter', 'zeroDay'],
  hackBlock: ['logicBomb', 'ghostProtocol', 'packetSniff', 'zeroDay', 'bastion', 'riposte', 'ghostProtocol', 'logicBomb'],
  lab: ['strike', 'cleave', 'bastion', 'breachSpike', 'shatter', 'staticShield', 'riposte', 'mend'],
  block: ['bastion', 'riposte', 'counter', 'bulwarkBash', 'staticShield', 'bastion', 'riposte', 'mend'],
  aggro: ['cleave', 'breachSpike', 'shatter', 'overclock', 'arcJab', 'cleave', 'spark', 'bastion'],
};
const BUILDS = ['Old·Hybrid', 'S·Crit', 'D·Energy', 'R·Fortress', 'R·Thorns', 'S·Momentum'];
const minis = JSON.parse(run(`JSON.stringify(simEncounters('city').filter(e=>e.kind==='mini').sort((a,b)=>a.level-b.level).map(e=>e.type))`));
const kind = run(`__e.kind`), beaten = kind === 'boss' ? minis : kind === 'mini' && minis.indexOf(ENC) === 1 ? minis.slice(0, 1) : [];
const stats = run(`JSON.stringify(enemyStats('${ENC}',{region:'city',level:__e.level,boss:__e.kind!=='zone'}))`);
const out = {};
for (const [dn, deck] of Object.entries(DECKS)) { let w = 0, n = 0;
  for (const bd of BUILDS) { w += +run(`(()=>{globalThis.SMART=1;const enc=__e;let w=0;
    for(let i=0;i<${N};i++){const [room,uid,lv]=enc.pool[i%enc.pool.length],level=lv+${LVUP};globalThis.POLICY='careful';
      let seed=(i+1)*48271+lv*7+${BUILDS.indexOf(bd)}*131;Math.random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
      newGame();configureRegion('city');state.region='city';state.playerLevel=level;allocate(SIM_BUILDS[${JSON.stringify(bd)}]);syncTalentVitals(false);
      state.bosses=${JSON.stringify(beaten)};
      state.pool=${JSON.stringify(deck)}.map(id=>{const c=make(id);c.level=${CARDLV===undefined?'simCardLevelFor(level)':+CARDLV};return c});
      state.deck=[];for(const c of state.pool){if(state.deck.length>=maxDeckSize())break;state.deck.push(c.uid)}state.cooldowns={};
      state.relics=${NOGEAR?'[]':'[...(enc.gear||[])]'};if(typeof ensureGear==='function'){ensureGear();for(const slot of GEAR_SLOTS)state.gear[slot]=state.relics.filter(g=>GEAR[g]&&GEAR[g].slot===slot).sort((a,b)=>GEAR[b].value-GEAR[a].value)[0]||null}
      syncTalentVitals(false);state.hp=state.maxHp;state.cleared=[];state.room=room;state.pos={x:400,y:300};startBattle(uid);
      if(state.battle&&playOutBattle(60).won)w++}
    return w})()`); n += N; }
  out[dn] = Math.round(w / n * 100); }
const combined = ['hackMix', 'hackBlock', 'lab', 'block', 'aggro'], avg = Math.round(combined.reduce((s, d) => s + out[d], 0) / combined.length);
console.log(ENC, kind, 'LVUP', LVUP, NOGEAR ? 'nogear' : 'gear', 'cardLv', CARDLV ?? 'auto', 'HP', process.env.HP || '-', 'ATK', process.env.ATK || '-', stats, JSON.stringify(out), 'combined avg', avg);
