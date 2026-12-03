// Round 656 (owner: "add an option to track quests in this area below"): quests can be tracked from the Quests screen and show
// under the HUD panel with their progress; a new quest is tracked while there is room (three at most); finished ones fall off.
const assert = require('assert');
process.env.HARNESS_ONLY = '1';
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(()=>{newGame();state.region='city';configureRegion('city');state.room=regionStartRoom('city');
  const mk=(n,kind)=>({id:'city:'+kind+n,kind,world:'city',text:'Test quest '+n,need:3,have:0,xp:10});
  const out={};
  for(let i=1;i<=4;i++)takeQuest(mk(i,'hunt'));
  out.auto=questTracked().slice();
  state.quests.taken['city:hunt1'].have=2;renderHUD();
  out.hud=questTrackerHTML();
  questTrack('city:hunt2',false);out.after=questTracked().slice();
  questTrack('city:hunt4',true);out.four=questTracked().slice();
  delete state.quests.taken['city:hunt1'];out.gone=questTracked().slice();
  
  return JSON.stringify(out)})()`));
assert.deepStrictEqual(r.auto, ['city:hunt1', 'city:hunt2', 'city:hunt3'], 'new quests are tracked while there is room: ' + r.auto);
assert(/Tracked quests/.test(r.hud) && /Test quest 1/.test(r.hud) && /2\/3/.test(r.hud), 'the HUD lists tracked quests with progress');
assert.deepStrictEqual(r.after, ['city:hunt1', 'city:hunt3'], 'untracking takes it off');
assert.deepStrictEqual(r.four, ['city:hunt1', 'city:hunt3', 'city:hunt4'], 'tracking adds it');
assert.deepStrictEqual(r.gone, ['city:hunt3', 'city:hunt4'], 'a finished quest falls off');
console.log('quest-tracker ok');
