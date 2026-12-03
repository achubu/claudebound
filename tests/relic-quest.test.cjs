// Round 136: playtest of the first world's unlock items. Round 176: every world has two gear pieces, one per mini-boss.
// Round 645 (owner: "make the gear an item drop instead of showing it in the room with the boss"; "lets remove gear as a
// requirement to open rooms"): no gear lies in a room. Each mini-boss drops its piece when first beaten, worn at once when
// its slot is empty; a rematch drops nothing more; the pieces open no door (boss-doors.test.cjs plays the new locks).
const assert=require('node:assert');
process.env.HARNESS_ONLY='1';
const {run}=require('./expansion.test.cjs');
const r=JSON.parse(run(`(()=>{const out={};
 for(const w of WORLD_ORDER){newGame();state.region=w;configureRegion(w);state.room=regionStartRoom(w);const W=out[w]={rooms:{}};
  W.inRooms=Object.values(rooms).filter(r=>r.relic&&GEAR[r.relic[0]]).length;
  const keys=Object.keys(rooms).filter(k=>rooms[k].gearDrop);W.count=keys.length;W.pieces=keys.map(k=>rooms[k].gearDrop).sort().join()===gearOf(w).slice().sort().join();
  for(const k of keys){const id=rooms[k].gearDrop,o=W.rooms[k]={mini:!!(rooms[k].enemy&&enemies[rooms[k].enemy[0]].miniBoss)};
   state.room=k;state.pos={x:400,y:280};const s=roomSpawns(k).find(s=>s.boss);o.before=state.relics.includes(id);
   startBattle(s.uid);state.battle.enemy.hp=0;winBattle();o.got=state.relics.includes(id);o.worn=wornGear().includes(id);o.line=(state.battle.special||[]).some(x=>/dropped/.test(x));finishBattle();
   state.bossBackAt[s.type]=0;state.room=k;startBattleBeforeRematch(s.uid);state.battle.enemy.hp=0;winBattle();o.once=state.relics.filter(x=>x===id).length===1&&!state.battle.gearDrop;finishBattle()}
  W.doorShut=!hasRelic(bossDoorLocks(w)[0].token)}
 return JSON.stringify(out)})()`));
for(const [w,W] of Object.entries(r)){
 assert.equal(W.inRooms,0,w+': no gear lies in a room');
 assert.equal(W.count,2,w+': two mini-bosses carry gear');assert(W.pieces,w+': they carry the world\'s two pieces');
 for(const [k,o] of Object.entries(W.rooms)){assert(o.mini&&!o.before,w+' '+k+': a mini-boss carries it');assert(o.got&&o.line,w+' '+k+': beating it drops the piece');assert(o.worn,w+' '+k+': it goes on at once when its slot is empty');assert(o.once,w+' '+k+': a rematch drops it again never');}
 assert(W.doorShut,w+': both pieces open no door');
}
console.log('PASS: in all six worlds each mini-boss drops its gear piece once; gear opens no door.');
