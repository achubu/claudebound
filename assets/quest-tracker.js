// Round 656 (owner: "reduce the size of this area horizontally and add an option to track quests in this area below"):
// the HUD panel is narrower, and quests you track show under it with their progress. Each quest on the Quests screen has a
// Track button; up to QUEST_TRACK_MAX are tracked at once, and a newly taken quest is tracked while there is room.
const QUEST_TRACK_MAX = 3;
function questTracked() {
  const q = ensureQuests(); if (!state) return [];
  if (!Array.isArray(q.tracked)) q.tracked = [];
  q.tracked = q.tracked.filter(id => q.taken[id]); // finished or dropped quests fall off
  return q.tracked;
}
function questTrack(id, on) {
  const t = questTracked(); const i = t.indexOf(id);
  if (on && i < 0) { if (t.length >= QUEST_TRACK_MAX) t.shift(); t.push(id); }
  if (!on && i >= 0) t.splice(i, 1);
  if (typeof save === 'function') save();
  if (typeof renderHUD === 'function' && state && !state.battle) renderHUD();
}
function questTrackerHTML() {
  const t = questTracked(), taken = state.quests.taken; if (!t.length) return '';
  return '<div class="hud-quests-head">📜 Tracked quests</div>' + t.map(id => {
    const q = taken[id], k = QUEST_KINDS[q.kind] || {}, away = q.world !== activeRegion;
    return '<div class="hud-quest' + (away ? ' away' : '') + '"><span>' + (k.icon || '📜') + ' ' + q.text + (away ? ' · ' + questWorldName(q.world) : '') + '</span><b>' + (q.have || 0) + '/' + (q.need || 1) + '</b></div>';
  }).join('');
}
const renderHUDBeforeTracker = renderHUD;
renderHUD = function () {
  const r = renderHUDBeforeTracker.apply(this, arguments);
  try { const hud = $('hud'); if (hud && hud.append && state) { const html = questTrackerHTML(); if (html) { const d = document.createElement('div'); d.className = 'hud-quests'; d.innerHTML = html; hud.append(d); } } } catch (e) { /* cosmetic only */ }
  return r;
};
const takeQuestBeforeTracker = takeQuest;
takeQuest = function (q) {
  const had = !!(state && ensureQuests().taken[q && q.id]);
  const r = takeQuestBeforeTracker.apply(this, arguments);
  if (!had && q && state.quests.taken[q.id] && questTracked().length < QUEST_TRACK_MAX) questTrack(q.id, true);
  return r;
};
// The Quests screen: a Track button on each active quest.
const showQuestsBeforeTracker = showQuests;
showQuests = function (world = activeRegion) {
  const out = showQuestsBeforeTracker.apply(this, arguments);
  try {
    const modal = $('menuModal'); if (!modal || !modal.querySelectorAll) return out;
    const t = questTracked();
    modal.querySelectorAll('.quest-row[data-quest-id]').forEach(row => {
      const id = row.dataset.questId, on = t.includes(id), b = document.createElement('button');
      b.className = 'quest-track' + (on ? ' on' : ''); b.textContent = on ? '✓ Tracked' : 'Track';
      b.title = on ? 'Stop showing this quest under the panel' : 'Show this quest under the panel (up to ' + QUEST_TRACK_MAX + ')';
      b.onclick = () => { questTrack(id, !on); showQuests(world); };
      row.append(b);
    });
  } catch (e) { /* cosmetic only */ }
  return out;
};
if (typeof document !== 'undefined' && document.createElement && document.head) {
  const st = document.createElement('style');
  st.textContent = '#hud{width:min(260px,calc(100vw - 24px))}'
    + '#hud .hud-quests{margin-top:6px;padding-top:5px;border-top:1px solid #64d5d033}'
    + '#hud .hud-quests-head{font-size:11px;color:#79d8e6;margin-bottom:2px}'
    + '#hud .hud-quest{display:flex;justify-content:space-between;gap:6px;font-size:11px;line-height:1.3;margin:1px 0}'
    + '#hud .hud-quest b{flex:none;color:#ffd27a}#hud .hud-quest.away{opacity:.6}'
    + '.quest-row .quest-track{flex:none;align-self:center;margin-left:8px;padding:4px 9px;font-size:12px;min-height:0}'
    + '.quest-row .quest-track.on{border-color:#ffd27a;color:#ffd27a}';
  document.head.append(st);
}
