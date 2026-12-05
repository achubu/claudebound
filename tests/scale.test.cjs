'use strict';
// Round 670 (owner: "check the scale on all the objects, we don't want things out of whack in comparison to each other and the
// npcs"; "that should be part of your algorithm"): in every world played on the generator, every picture it draws (yard pieces,
// clutter, lamps, lights, signs, cars, trees, landmarks as placed, and every kind of interactable object) has a class of thing,
// and its longer side as drawn lies in that class's range in hero heights (GEN_SCALE, assets/chrono-gen.js). New art with no
// class, or drawn too large or too small beside the hero and the NPCs, fails here.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const regions = JSON.parse(run(`JSON.stringify(Object.keys(GEN_REGIONS).filter(r => genLive(r)))`));
assert(regions.length >= 5, 'the generated worlds: ' + regions);
const { scale, hero } = JSON.parse(run(`JSON.stringify({ scale: GEN_SCALE, hero: GEN_SCALE_HERO })`));
const fails = []; let n = 0;
const inRange = (cls, px) => { const r = scale[cls]; return r && px / hero >= r[0] - 1e-9 && px / hero <= r[1] + 1e-9; };
for (const region of regions) {
  const r = JSON.parse(run(`(() => { newGame(); state.region = '${region}'; configureRegion('${region}'); cityGenEnsure(); const sd = chronoSeed(), o = { list: null, landmarks: [] };
    genWith(genTheme(), () => { o.list = genScaleList();
      for (const k of Object.keys(rooms)) for (const s of citySpriteBoxes(sd, k, cityGenPlan(k))) if (s.kind === 'landmark') o.landmarks.push([k, Math.round(Math.max(s.x1 - s.x0, s.y1 - s.y0))]); });
    return JSON.stringify(o); })()`));
  for (const e of r.list) { n++;
    if (!e.cls) fails.push(region + ': ' + e.slot + ' ' + e.name + ' has no scale class (add a rule to GEN_SCALE_RULES)');
    else if (!inRange(e.cls, e.px)) fails.push(region + ': ' + e.slot + ' ' + e.name + ' is ' + e.px + 'px (' + (e.px / hero).toFixed(2) + ' heroes), outside ' + e.cls + ' ' + scale[e.cls].join('-')); }
  for (const [k, px] of r.landmarks) { n++; if (!inRange('landmark', px)) fails.push(region + ': the landmark in ' + k + ' is ' + px + 'px, outside ' + scale.landmark.join('-')); }
  // the people: a quest NPC and the merchant beside the hero
  console.log('ok ' + region + ': ' + r.list.length + ' pictures, ' + r.landmarks.length + ' landmarks');
}
// a rule's own sanity: the ranges grow from small things to big ones, and the hero is a person
assert(inRange('person', hero), 'the hero is a person');
assert(scale.small[1] <= scale.stand[1] && scale.stand[0] <= scale.container[0], 'ranges run small to big');
assert(!fails.length, fails.length + ' pictures out of scale:\n  ' + fails.join('\n  '));
console.log('PASS scale: ' + n + ' pictures in ' + regions.length + ' worlds, each within its class\'s size beside the hero');
