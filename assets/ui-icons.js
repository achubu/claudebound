'use strict';
// =====================================================================
// Round 851 (owner: "Let's try to use Canva to improve the interface but I may roll it back if it looks worse"):
// painted icons in front of the top bar's labels. Canva's sheet: tools/art-refresh/ui-icons/topbar-sheet.png, cut by
// tools/cut_ui_icons.py into assets/ui/topbar/. To roll back, set UI_ICONS = false (nothing else reads the icons).
// =====================================================================
const UI_ICONS = true;
const UI_NAV_ICONS = { Map: 'map', Deck: 'deck', Character: 'character', Gear: 'gear', Quests: 'quests', Menu: 'menu' };
function uiAddNavIcons() {
  if (!UI_ICONS || typeof document === 'undefined' || typeof $ !== 'function') return 0;
  const nav = $('nav'); if (!nav || !nav.querySelectorAll) return 0;
  let n = 0;
  for (const b of nav.querySelectorAll('button')) {
    const name = UI_NAV_ICONS[(b.textContent || '').trim()]; if (!name || (b.querySelector && b.querySelector('.ui-ico'))) continue;
    const img = document.createElement('img'); img.className = 'ui-ico'; img.alt = ''; img.src = 'assets/ui/topbar/' + name + '.webp?v=851';
    b.classList.add('has-ico'); b.prepend(img); n++;
  }
  return n;
}
if (UI_ICONS && typeof document !== 'undefined' && document.head && typeof document.createElement === 'function') {
  const st = document.createElement('style');
  st.textContent = '#nav button.has-ico{display:inline-flex;align-items:center;gap:5px}' +
    '#nav button .ui-ico{width:20px;height:20px;flex:none;object-fit:contain;filter:drop-shadow(0 0 2px rgba(95,242,224,.35))}' +
    '@media(max-width:720px){#nav button .ui-ico{width:16px;height:16px}#nav button.has-ico{gap:3px}}';
  document.head.append(st);
  uiAddNavIcons();
  if (typeof renderWorld === 'function') { const renderWorldBeforeIcons = renderWorld; renderWorld = function () { const out = renderWorldBeforeIcons.apply(this, arguments); uiAddNavIcons(); return out; }; }
}
