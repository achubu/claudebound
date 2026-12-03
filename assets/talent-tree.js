'use strict';
// =====================================================================
// Round 640 (owner: "make the talent tree easier to navigate, more compact and clearer and easier to use").
// The Character page's talent section is rebuilt as one compact panel:
//  - a header with the points to spend, the points spent and Reset;
//  - one tab per branch (only that branch's tree shows), with its points;
//  - the tree as a tight grid: small icon tiles with their rank, each row labelled with the branch points it needs
//    (a row you haven't reached is dimmed), straight lit lines from each talent to the ones it opens;
//  - a details panel beside the tree (below it, pinned to the bottom, on phones): what the talent does, a checklist of
//    what it needs, and Learn. Hovering a talent previews it; clicking a glowing talent that is already selected learns
//    it, so points go in with two clicks.
// The old functions keep their names (inspectTalent, renderTalentConnectors, #talentDetail, #learnTalent,
// #resetTalents) so other code and older tests still work.
// =====================================================================
function ttEsc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
let ttArmed = null, ttLearning = false; // the talent tapped last: a second tap on it learns (kept after learning, so taps keep adding ranks)
function ttInFight() { return !!(state && state.battle && state.battle.phase === 'fight'); }
function ttNode(branch, id) { return (TALENT_BRANCHES[branch] && TALENT_BRANCHES[branch].nodes.find(n => n.id === id)) || null; }
function ttNeed(node) { return TALENT_TIERS[node.tier] || 0; }
// Where each talent sits: one column pair per leaf (the prerequisite subtree stays together), rows by depth and tier,
// empty rows dropped. Same rule as talentRowsHTML, so the shape of each branch doesn't change.
function ttLayout(branch) {
  const positions = new Map(); let leaves = 0;
  // (owner: Momentum beside Edge Calibration) a talent needing the same branch points as the one it follows sits on
  // that one's row, to its side, in a column of its own; the rest go below and their parent centres over them.
  const place = (node, row) => {
    const kids = branch.nodes.filter(n => n.req && n.req[0] === node.id), down = kids.filter(k => k.tier > node.tier), side = kids.filter(k => k.tier <= node.tier);
    const slots = down.map(k => place(k, Math.max(k.tier, row + 1)));
    const slot = slots.length ? Math.round(slots[0] + slots[slots.length - 1]) / 2 : leaves++;
    positions.set(node.id, { row, slot });
    side.forEach(k => place(k, row));
    return slot;
  };
  branch.nodes.filter(n => !n.req).forEach(n => place(n, n.tier));
  const used = [...new Set([...positions.values()].map(p => p.row))].sort((a, b) => a - b);
  for (const p of positions.values()) p.row = used.indexOf(p.row);
  const rows = used.map((_, i) => Math.min(...branch.nodes.filter(n => positions.get(n.id).row === i).map(ttNeed)));
  return { positions, leaves: Math.max(2, leaves), rows };
}
function ttNodeState(branch, node) {
  const rank = talentRank(node.id), can = talentAvailable(branch, node) && !ttInFight();
  return { rank, can, learned: rank > 0, maxed: rank >= node.max };
}
function ttNodeHTML(branch, node, pos) {
  const s = ttNodeState(branch, node);
  const cls = 'tt-node' + (s.learned ? ' learned' : '') + (s.maxed ? ' maxed' : '') + (s.can ? ' available' : '') + (!s.learned && !s.can ? ' locked' : '');
  return '<button type="button" class="' + cls + '" style="grid-row:' + (pos.row + 1) + ';grid-column:' + (pos.slot * 2 + 2) + ' / span 2" data-branch="' + branch + '" data-talent="' + node.id + '"'
    + ' aria-label="' + ttEsc(node.name) + ', rank ' + s.rank + ' of ' + node.max + '" aria-pressed="' + (selectedTalent === node.id) + '">'
    + '<span class="tt-ic"><img src="' + talentArt(node.id) + '" alt="" width="40" height="40" loading="lazy">' + (s.can ? '<i class="tt-plus">+</i>' : '') + '</span>'
    + '<span class="tt-rank">' + s.rank + '/' + node.max + '</span><span class="tt-name">' + ttEsc(node.name) + '</span></button>';
}
function ttTreeHTML(key) {
  const branch = TALENT_BRANCHES[key], L = ttLayout(branch), spent = branchSpent(key);
  const labels = L.rows.map((need, i) => '<span class="tt-gate' + (spent >= need ? ' open' : '') + '" style="grid-row:' + (i + 1) + '" title="' + (need ? 'Needs ' + need + ' points in ' + ttEsc(branch.name) : 'Open from the start') + '">' + (spent >= need ? '' : '🔒') + need + '</span>').join('');
  return '<div class="tt-tree talent-lane ' + key + '" data-branch="' + key + '" style="--tt-cols:' + (L.leaves * 2) + ';--tt-rows:' + L.rows.length + '">'
    + '<div class="tt-grid">' + labels + branch.nodes.map(n => ttNodeHTML(key, n, L.positions.get(n.id))).join('') + '</div></div>';
}
function ttDetailHTML(branch, node) {
  const b = TALENT_BRANCHES[branch], s = ttNodeState(branch, node), spent = branchSpent(branch), need = ttNeed(node), pts = talentPoints();
  const checks = [];
  if (need) checks.push([spent >= need, need + (need === 1 ? ' point in ' : ' points in ') + b.name + ' (' + spent + ')']);
  if (node.req) { const p = ttNode(branch, node.req[0]); checks.push([talentRank(node.req[0]) >= node.req[1], (p ? p.name : node.req[0]) + ' rank ' + node.req[1] + ' (' + talentRank(node.req[0]) + ')']); }
  if (!s.maxed) checks.push([pts > 0, pts > 0 ? 'A point to spend (' + pts + ')' : 'A point to spend: gain a level']);
  const label = s.maxed ? 'Mastered' : ttInFight() ? 'Finish the fight first' : s.can ? 'Learn · rank ' + (s.rank + 1) : pts < 1 ? 'No points to spend' : 'Locked';
  const pips = '<span class="tt-pips">' + Array.from({ length: node.max }, (_, i) => '<i class="' + (i < s.rank ? 'lit' : '') + '"></i>').join('') + '</span>';
  return '<div class="tt-d-top"><img src="' + talentArt(node.id) + '" alt="" width="48" height="48"><div><b>' + ttEsc(node.name) + '</b>'
    + '<small>' + ttEsc(b.name) + ' · rank ' + s.rank + '/' + node.max + '</small>' + pips + '</div></div>'
    + '<p class="tt-desc">' + node.desc + '</p>'
    + (checks.length && !s.maxed ? '<ul class="tt-needs">' + checks.map(([ok, t]) => '<li class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✔' : '✖') + ' ' + ttEsc(t) + '</li>').join('') + '</ul>' : '')
    + '<button id="learnTalent" type="button" class="primary"' + (s.can ? '' : ' disabled') + '>' + label + '</button>';
}
function ttShowDetail(branch, id) {
  const panel = typeof $ === 'function' && $('talentDetail'), node = ttNode(branch, id); if (!panel || !node) return;
  panel.innerHTML = ttDetailHTML(branch, node);
  const learn = $('learnTalent'); if (learn) learn.onclick = () => ttLearn(branch, id);
}
// Learn one rank and redraw, keeping the page's scroll (spendTalent redraws the whole Character page).
function ttLearn(branch, id) {
  const m = $('menuModal'), top = m ? m.scrollTop : 0, tree = document.querySelector && document.querySelector('.tt-tree'), left = tree ? tree.scrollLeft : 0;
  selectedTalent = id; selectedTalentBranch = branch;
  const before = talentRank(id); ttLearning = true; try { spendTalent(branch, id); } finally { ttLearning = false; } ttArmed = id;
  if (m) m.scrollTop = top; const t2 = document.querySelector && document.querySelector('.tt-tree'); if (t2) t2.scrollLeft = left;
  if (talentRank(id) > before && typeof juiceSound === 'function') try { juiceSound('level'); } catch (e) { /* sound is optional */ }
}
inspectTalent = function (branch, id) {
  let node = ttNode(branch, id); if (!node) { node = TALENT_BRANCHES[branch] && TALENT_BRANCHES[branch].nodes[0]; if (!node) return; id = node.id; }
  selectedTalent = id; selectedTalentBranch = branch;
  if (document.querySelectorAll) document.querySelectorAll('[data-talent]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.talent === id)));
  ttShowDetail(branch, id);
};
switchTalentBranch = function (key) {
  if (!TALENT_BRANCHES[key]) return;
  selectedTalentBranch = key;
  const keep = ttNode(key, selectedTalent) ? selectedTalent : (TALENT_BRANCHES[key].nodes.find(n => talentAvailable(key, n)) || TALENT_BRANCHES[key].nodes[0]).id;
  ttArmed = null; ttRender(); inspectTalent(key, keep);
};
// Straight lines with right-angle turns (Round 295) from each talent down to the ones it opens; lit once it is open.
renderTalentConnectors = function () {
  if (!document.querySelectorAll) return;
  document.querySelectorAll('.tt-tree').forEach(tree => {
    const key = tree.dataset.branch, branch = TALENT_BRANCHES[key], grid = tree.querySelector('.tt-grid'); if (!branch || !grid) return;
    const old = grid.querySelector('.talent-connectors'); if (old) old.remove();
    const box = grid.getBoundingClientRect(); if (!box.width || !box.height) return;
    let svg = '<svg class="talent-connectors" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="' + Math.round(box.width) + '" height="' + Math.round(box.height) + '">';
    for (const node of branch.nodes) {
      if (!node.req) continue;
      const ce = grid.querySelector('[data-talent="' + node.id + '"] .tt-ic'), pe = grid.querySelector('[data-talent="' + node.req[0] + '"] .tt-ic'); if (!ce || !pe) continue;
      const c = ce.getBoundingClientRect(), p = pe.getBoundingClientRect();
      const x1 = Math.round(p.left - box.left + p.width / 2), y1 = Math.round(p.bottom - box.top), x2 = Math.round(c.left - box.left + c.width / 2), y2 = Math.round(c.top - box.top);
      const lit = talentRank(node.req[0]) >= node.req[1];
      let d;
      if (Math.abs(p.top - c.top) < 4) { const a = p.right - box.left, z = c.left - box.left, ym = Math.round(p.top - box.top + p.height / 2); d = a < z ? 'M ' + Math.round(a) + ' ' + ym + ' H ' + Math.round(z) : 'M ' + Math.round(p.left - box.left) + ' ' + ym + ' H ' + Math.round(c.right - box.left); }
      else { const mid = Math.round(y2 - 8); d = x1 === x2 ? 'M ' + x1 + ' ' + y1 + ' V ' + y2 : 'M ' + x1 + ' ' + y1 + ' V ' + mid + ' H ' + x2 + ' V ' + y2; }
      svg += '<path class="connector-wire ' + (lit ? 'lit' : 'dim') + '" d="' + d + '"/>';
    }
    grid.insertAdjacentHTML('afterbegin', svg + '</svg>');
  });
};
function ttTabsHTML() {
  return Object.entries(TALENT_BRANCHES).map(([k, b]) => { const n = b.nodes.filter(x => talentAvailable(k, x)).length;
    return '<button type="button" class="tt-tab ' + k + '" data-talent-tab="' + k + '" aria-pressed="' + (k === selectedTalentBranch) + '"><span>' + ttEsc(b.icon || '') + ' ' + ttEsc(b.name) + '</span><small>' + branchSpent(k) + ' pts' + (n && !ttInFight() ? ' · ' + n + ' ready' : '') + '</small></button>'; }).join('');
}
function ttHTML() {
  const pts = talentPoints(), b = TALENT_BRANCHES[selectedTalentBranch];
  return '<section class="tt" aria-label="Talents"><div class="tt-head"><h2>Talents</h2>'
    + '<span class="tt-points' + (pts ? ' has' : '') + '">' + pts + ' point' + (pts === 1 ? '' : 's') + ' to spend</span>'
    + '<span class="tt-spent">' + talentSpent() + '/' + (MAX_PLAYER_LEVEL - 1) + ' spent</span>'
    + '<button id="resetTalents" type="button" class="tt-reset"' + (talentSpent() ? '' : ' disabled') + ' title="Take back every point to spend again">↺ Reset</button></div>'
    + '<div class="tt-tabs" role="tablist">' + ttTabsHTML() + '</div>'
    + '<p class="tt-sub">' + ttEsc(b.subtitle || '') + '</p>'
    + '<div class="tt-body"><div class="tt-tree-slot">' + ttTreeHTML(selectedTalentBranch) + '</div><aside id="talentDetail" class="tt-detail" aria-live="polite"></aside></div>'
    + '<p class="tt-hint">Tap a talent to read it; tap a glowing one again to learn it. The numbers on the left are the ' + ttEsc(b.name) + ' points each row needs.</p></section>';
}
function ttWire() {
  const root = document.querySelector('#menuModal .tt'); if (!root) return;
  root.querySelectorAll('[data-talent-tab]').forEach(t => { t.onclick = () => switchTalentBranch(t.dataset.talentTab); });
  root.querySelectorAll('.tt-node').forEach(el => {
    el.onclick = () => { const { branch, talent } = el.dataset, node = ttNode(branch, talent);
      if (ttArmed === talent && node && talentAvailable(branch, node) && !ttInFight()) ttLearn(branch, talent); else { ttArmed = talent; inspectTalent(branch, talent); } };
    el.onmouseenter = () => { if (matchMedia && matchMedia('(hover: hover)').matches) ttShowDetail(el.dataset.branch, el.dataset.talent); };
    el.onmouseleave = () => { if (matchMedia && matchMedia('(hover: hover)').matches) ttShowDetail(selectedTalentBranch, selectedTalent); };
  });
  const reset = $('resetTalents'); if (reset) reset.onclick = () => { if (!talentSpent()) return; if (typeof confirm === 'function' && !confirm('Take back all ' + talentSpent() + ' talent points?')) return; resetTalents(); };
}
// Redraw just the talent section (tab switches); spending redraws the whole page through showCharacter.
function ttRender() {
  const root = document.querySelector && document.querySelector('#menuModal .tt'); if (!root) return;
  root.outerHTML = ttHTML(); ttWire(); renderTalentConnectors();
  const node = ttNode(selectedTalentBranch, selectedTalent); ttShowDetail(selectedTalentBranch, node ? selectedTalent : TALENT_BRANCHES[selectedTalentBranch].nodes[0].id);
}
const showCharacterBeforeTalentTree = showCharacter;
showCharacter = function () {
  const out = showCharacterBeforeTalentTree.apply(this, arguments);
  if (!ttLearning) ttArmed = null;
  try {
    const m = $('menuModal'), head = m && m.querySelector && m.querySelector('.talent-header'); if (!head || !head.parentNode) return out;
    // everything from the old header on (tabs, detail, the three trees, the footer) goes; the new section takes its place
    let el = head; const gone = []; while (el) { if (!(el.classList && el.classList.contains('char-stats-pop'))) gone.push(el); el = el.nextElementSibling; }
    const holder = document.createElement('div'); holder.innerHTML = ttHTML(); head.before(holder.firstChild); gone.forEach(x => x.remove());
    if (!TALENT_BRANCHES[selectedTalentBranch]) selectedTalentBranch = Object.keys(TALENT_BRANCHES)[0];
    ttWire(); renderTalentConnectors();
    if (!ttNode(selectedTalentBranch, selectedTalent)) selectedTalent = TALENT_BRANCHES[selectedTalentBranch].nodes[0].id;
    ttShowDetail(selectedTalentBranch, selectedTalent);
    if (typeof uiAddCloseX === 'function') uiAddCloseX();
  } catch (e) { if (typeof console !== 'undefined') console.error(e); }
  return out;
};
if (typeof addEventListener === 'function') addEventListener('resize', () => { if (document.querySelector('#menuModal .tt')) renderTalentConnectors(); });
if (typeof document !== 'undefined' && document.createElement && document.head) {
  const st = document.createElement('style');
  st.textContent = [
    '.tt{--tt-a:#f3b665;margin-top:10px;font:13px/1.35 system-ui,sans-serif}',
    '.tt-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;padding-right:46px}.tt-head h2{margin:0;font-size:20px;flex:0 0 auto}',
    '.tt-points{padding:3px 10px;border-radius:999px;background:#1a2632;border:1px solid #3c5262;color:#9fb2bf;font-weight:700;font-size:12px}',
    '.tt-points.has{background:#3a2c0c;border-color:#e5c45e;color:#ffe68b;box-shadow:0 0 10px #e5c45e44}',
    '.tt-spent{color:#8ea3b1;font-size:12px}.tt-reset{margin-left:auto;padding:4px 10px;font-size:12px;border-radius:7px}',
    '.tt-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}',
    '.tt-tab{display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 4px;border-radius:8px;border:1px solid #33495a;background:#0f1c27;color:#c9d6de;font-weight:700;font-size:12px;letter-spacing:.5px}',
    '.tt-tab small{font-weight:500;color:#8ea3b1;font-size:11px;letter-spacing:0}',
    '.tt-tab.surge{--tt-a:#f3b665}.tt-tab.disruption{--tt-a:#78dfff}.tt-tab.resolve{--tt-a:#7be3bc}',
    '.tt-tab[aria-pressed=true]{border-color:var(--tt-a);color:var(--tt-a);background:#152532;box-shadow:inset 0 -3px 0 var(--tt-a)}',
    '.tt-sub{margin:6px 2px 8px;color:#9fb2bf;font-size:12px}',
    '.tt-body{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:10px;align-items:start}',
    '.tt-tree{overflow-x:auto;padding:8px 6px 10px;border-radius:10px;border:1px solid #26394a;background:radial-gradient(ellipse at top,#1b2f3c,#08121e)}',
    '.tt-tree.surge{--tt-a:#f3b665}.tt-tree.disruption{--tt-a:#78dfff}.tt-tree.resolve{--tt-a:#7be3bc}',
    '.tt-grid{position:relative;display:grid;grid-template-columns:30px repeat(var(--tt-cols),minmax(32px,1fr));grid-template-rows:repeat(var(--tt-rows),auto);row-gap:6px;min-width:calc(30px + var(--tt-cols) * 33px)}',
    '.tt-gate{grid-column:1;align-self:start;margin-top:12px;font-size:11px;font-weight:700;color:#6d8291;text-align:center;white-space:nowrap}.tt-gate.open{color:var(--tt-a)}',
    '.tt-grid .talent-connectors{position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:0}',
    '.tt-grid .connector-wire{fill:none;stroke-width:2;stroke:#3b4f5e}.tt-grid .connector-wire.lit{stroke:var(--tt-a);filter:drop-shadow(0 0 3px var(--tt-a))}',
    '.tt-node{position:relative;z-index:1;justify-self:center;display:flex;flex-direction:column;align-items:center;gap:2px;width:66px;padding:0;margin:0;background:none;border:0;color:#c9d6de;cursor:pointer;box-shadow:none;min-height:0}',
    '.tt-ic{position:relative;width:42px;height:42px;border-radius:9px;border:2px solid #3b4f5e;background:#0e1922;overflow:hidden;display:block}',
    '.tt-ic img{width:100%;height:100%;object-fit:cover;display:block}',
    '.tt-node.locked .tt-ic img{filter:grayscale(.85) brightness(.55)}.tt-node.locked .tt-name{color:#71848f}',
    '.tt-node.available .tt-ic{border-color:#7df08a;box-shadow:0 0 10px #7df08a66}',
    '.tt-node.learned .tt-ic{border-color:var(--tt-a);box-shadow:0 0 8px color-mix(in srgb,var(--tt-a) 45%,transparent)}',
    '.tt-node.maxed .tt-ic{border-color:#ffe68b;box-shadow:0 0 12px #ffe68b88}',
    '.tt-node.learned.available .tt-ic{border-color:#7df08a}',
    '.tt-node[aria-pressed=true] .tt-ic{outline:2px solid #fff;outline-offset:2px}',
    '.tt-node:focus-visible .tt-ic{outline:3px solid #fff;outline-offset:2px}.tt-node:focus-visible{outline:none}',
    '.tt-plus{position:absolute;left:2px;top:1px;font:800 14px/1 system-ui;color:#7df08a;text-shadow:0 0 3px #000,0 0 3px #000;font-style:normal}',
    '.tt-rank{margin-top:-11px;z-index:1;padding:0 5px;border-radius:6px;background:#06121e;border:1px solid #3b4f5e;font:700 10px/14px system-ui;color:#c9d6de}',
    '.tt-node.learned .tt-rank{color:#ffe68b;border-color:var(--tt-a)}',
    '.tt-name{font:600 10px/1.15 system-ui;background:#0c1823;border-radius:3px;padding:0 2px;text-align:center;max-width:66px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
    '.tt-detail{position:sticky;top:0;padding:10px;border-radius:10px;border:1px solid #2e4556;background:#0b1622;box-shadow:0 6px 18px #0008}',
    '.tt-d-top{display:flex;gap:9px;align-items:center}.tt-d-top img{width:48px;height:48px;border-radius:9px;border:1px solid #3b4f5e;flex:0 0 48px}',
    '.tt-d-top b{display:block;font-size:15px;color:#f4efe0}.tt-d-top small{display:block;color:#8ea3b1;font-size:11px}',
    '.tt-pips{display:flex;gap:3px;margin-top:3px}.tt-pips i{width:12px;height:4px;border-radius:2px;background:#2b3c49}.tt-pips i.lit{background:#ffe68b}',
    '.tt-desc{margin:8px 0;color:#dbe5eb;font-size:12.5px;line-height:1.4}',
    '.tt-needs{list-style:none;margin:0 0 8px;padding:0;font-size:12px}.tt-needs li{padding:1px 0}.tt-needs .ok{color:#8fe39a}.tt-needs .no{color:#f08a7d}',
    '.tt-detail #learnTalent{width:100%;padding:8px;border-radius:8px;font-weight:800}',
    '.tt-hint{margin:8px 2px 0;color:#71848f;font-size:11px}',
    '@media (max-width:720px){.tt-body{grid-template-columns:1fr}.tt-detail{position:sticky;bottom:-24px;top:auto;z-index:3}',
    '.tt-node{width:52px}.tt-ic{width:38px;height:38px}.tt-name{font-size:9px;max-width:52px}.tt-grid{grid-template-columns:24px repeat(var(--tt-cols),minmax(26px,1fr));min-width:calc(24px + var(--tt-cols) * 27px)}',
    '.tt-pips{display:none}.tt-hint{display:none}.tt-tab{font-size:11px}.tt-desc{font-size:12px;margin:6px 0}.tt-d-top img{width:40px;height:40px;flex-basis:40px}}'
  ].join('\n');
  document.head.append(st);
}
