# Balance pass — changes from upstream `achubu/Cardbound`

All changes validated against the repo's own real-script Node test harness
(`tests/*.test.cjs`, run via `node tests/<file>.test.cjs`). 8/8 pass, including
a new `tests/rebalance.test.cjs` written specifically to cover the new
mechanics below. `arena.html` (the standalone Battle Lab prototype) was left
untouched — none of these changes apply to it.

## Why

Goal: make card-level grinding actually necessary to beat tougher enemies,
without relying on RNG-driven difficulty spikes. Full design discussion and
Monte Carlo simulations that led to these numbers are in the conversation
this was built from.

## New mechanic: Armor / Pierce

- Enemies can now have a flat `armor` stat that reduces incoming non-Pierce
  card damage (`assets/expansion.js`, `cardEffect()`). A raw 6-damage Strike
  into 4 armor nets 2 damage; the same card at max level (16 damage) nets 12 —
  armor is what makes leveling *matter*, not just marginally help.
- New card **Shatter Lance** (`index.html`, `defs.shatter`) — 2-cost Attack,
  `pierce:true`, ignores armor entirely. This is the intended "answer card"
  for armored enemies.
- `rules()` in `index.html` now prints "Pierce: ignores enemy armor." on
  cards that have it.

## City enemy retuning (`index.html`, `enemies`)

| Enemy | Old HP/ATK | New HP/ATK/Armor |
|---|---|---|
| Ember Jackal, Circuit Thornling | 35-38 / 7 | unchanged / armor 0 (still the easy tier) |
| Briar Sentinel, Tunnel Borehound | 44-47 / 8 | 46-50 / 8 / armor 2 |
| Phase Shade, Data Wisp, Reactor Mauler | 52-62 / 9-10 | 56-65 / 10-11 / armor 3-4 |
| Crown Observer | 66 / 11 | 72 / 12 / armor 5 |
| Lunar Enforcer (boss) | 72 / 10 | 80 / 11 / armor 4 |
| Thorn Warden (boss) | 95 / 12 | 110 / 14 / armor 6 |

## Bug fix: 3 of the 10 city monsters never spawned

`roomSpawns()` in `assets/expansion.js` picked random patrols from a
hardcoded 5-type list that omitted **Briar Sentinel (vineguard)**,
**Reactor Mauler (forgeBeast)**, and **Crown Observer (crownEye)** — they
had full art, stats, and battle logic but could never actually appear in a
normal playthrough (confirmed by instrumenting `roomSpawns` directly). Fixed
by adding them to the spawn pool.

## Card rebalance (`index.html`, `defs`)

| Card | Old (Lv0→3) | New (Lv0→3) | Why |
|---|---|---|---|
| Ember Blade (strike) | 6/8/10/13 | 6/9/12/16 | steeper mastery reward, matters more against armor |
| Sundering Arc (cleave) | 13/16/19/23 | 13/17/21/26 | stays the top damage card at high levels |
| Winter Bastion | 12/15/18/22 | 11/14/17/21 | was strictly better than Guard at every level; toned down so Guard isn't dead weight |
| Bloom of Life (mend) | cost 1, 6/8/10/13 heal | cost 0, 5/7/9/12 heal | was the worst card in the pool; now free and always worth a slot |

## New card: Shatter Lance

2-cost, Pierce, 10/13/16/20 damage across levels. Added to both the city and
Elaris/Vespera reward pools.

## Bug fix: Elaris reward pool had zero defensive or healing cards

In `winBattle()` (`assets/expansion.js`), the post-victory reward pool for
Elaris/Vespera was `['cinder','venom','gale','counter']` — every option was
an elemental attack/counter card. There was **no way to earn another Bastion
or any healing card once you left the city.** Simulation showed this made
the natural choice (grab the new elemental cards) actively weaker against
the Bloom Tyrant than a deck that happened to still carry an old Bastion
(2.7%–40% win rate vs 26.7%–90% across card levels). Fixed by adding
`bastion` and `mend` to the Elaris/Vespera reward pool.

## Elaris / Vespera region scaling raised

In `startBattle()` (`assets/expansion.js`):
- Elaris: HP scale 1.35× → 1.75×, attack bonus +2 → +5
- Vespera: HP scale 1.6× → 2.1×, attack bonus +4 → +7

Simulation showed a Level-0 deck with zero elemental cards already won
97–100% against every Elaris wildlife type — the second zone wasn't gated at
all. This raises the floor so mastery (and actually using the Prismatic
Counter mechanic) starts to matter outside the boss fight too.

## Deliberately NOT included

Fortify (lingering block), Overclock (burst energy/self-damage), Chain
Lightning (combo scaling), and Adrenaline (comeback energy) were discussed
as design ideas but **not implemented** — they need new persistent
`state.battle` fields threaded through `save()`/`load()`/`validateImport()`,
and I couldn't verify that plumbing without a real browser session (the
Node test harness covers logic, not the full save/reload UI flow for new
fields). Recommend adding them one at a time with their own test-harness
coverage rather than all at once.

## Round 2 — healing, death penalty, loot chests, map tiering

### Mend buffed
`Bloom of Life` heal amounts raised from 5/7/9/12 → **7/9/12/16** (still 0
cost). Armor made fights longer, so sustain needed to scale with it.

### Defeat now heals to full HP
`loseBattle()` (`assets/expansion.js`) changed from `Math.max(1,Math.ceil
(state.maxHp/2))` to `state.hp=state.maxHp`. Death now fully resets HP
instead of leaving you at half.

**Worth knowing:** combined with the loot chest below, this means a
struggling player can retreat, lose on purpose, and come back at full HP —
the only real cost is a chance of losing a random Impermanent card (never a
Soulbound one). That's an intentional, low-friction way to "reset" a bad
run, but it also means death carries very little strategic weight anymore.
If that turns out to feel too forgiving in practice, the easiest dial to
turn is the loot chest's card-loss-on-death check in `baseLoseBattle()`
(`index.html`) — currently one random Impermanent card, always.

### New mechanic: Loot Chest (`assets/expansion.js`)
Replaced the old system (always get a card + separate ~8-10% potion roll)
with a single weighted roll on every non-boss victory:

- **1%** — Soulbound card (Phoenix/Oath/Verdict) — the jackpot
- **25%** — empty. The reward screen names a random animal
  (`LOOT_THIEVES` — fox, alley cat, crow, raccoon, sewer rat, stray dog)
  that got to the chest first and ran off with everything inside.
- **37%** — small healing potion
- **37%** — random Impermanent card from the usual reward pool

Implemented as `rollLootChest()`, called from `winBattle()`. The reward
screen (`renderBattle()`) was rewritten to show "VICTORY · LOOT CHEST" and
display whichever of the three outcomes actually happened. Boss-specific
guaranteed drops (Glacial Covenant, Stormglass Covenant, the extra 10%
boss-soulbound roll, the 8% elite-crystal roll) are unchanged and layer on
top of the chest roll as before.

This is a deliberate simplification: the old region-dependent potion odds
(10% city / 8% Elaris / 6% Vespera) are gone in favor of one flat rate
everywhere. If you want Vespera's chests to feel rarer/richer than the
city's, that's a natural follow-up (make `LOOT_CHEST_ODDS` a function of
`activeRegion`).

### Map redesign: enemies now scale with distance from the start room
Previously `roomSpawns()` picked enemy types from one flat list applied to
every city room regardless of location — a fresh player could stumble into
a "late-game" enemy one room from spawn. Fixed with real graph analysis, not
guesswork: computed actual BFS distance from Afterlight Refuge (`1,1`) across
all 24 city rooms (see `cityRoomDistances()`), then bucketed the spawn pool
by that distance:

| Distance from start | Spawn pool |
|---|---|
| 0-1 (adjacent) | Ember Jackal, Circuit Thornling only |
| 2 | + Tunnel Borehound, Briar Sentinel |
| 3 | Tunnel Borehound, Briar Sentinel, Phase Shade, Data Wisp |
| 4-5 (map edges) | Phase Shade, Data Wisp, Reactor Mauler, Crown Observer |

The real graph is shallow (max distance 5 across 24 rooms), which is why the
bands are close together — verified against the actual `CITY_ROOMS` graph,
not assumed. Designated boss rooms (Lunar Enforcer, Thorn Warden) are
untouched — tiering only changes the *random* patrol pool, never the
authored boss encounters. Warden Mainframe (Thorn Warden) sits at distance 4,
so the final boss now sits right at the hardest tier of the map, as intended.

## Round 3 — chest graphic + open button

The victory screen no longer reveals loot instantly. `winBattle()` still
resolves the roll immediately (state changes happen right away, same as
before), but the reward screen now shows a closed chest first:

- A new `.loot-chest-graphic` element, styled to glow like treasure, with an
  **"Open Chest"** button.
- No new image file was added — per your instruction, it **recycles
  `assets/items/upgrade-crystals.png`** (the existing Aetherlink crystal
  icon sheet), using the same `background-size:300%` slicing trick the
  crystal-collection UI already uses elsewhere in the codebase
  (`assets/mobile-crystals.css`), tinted gold via CSS `filter` (sepia +
  hue-rotate + drop-shadow) with a slow pulsing glow animation so it reads
  as "loot" rather than "tech crystal."
- Clicking **Open Chest** sets `b.chestOpened=true`, saves, and re-renders
  — only then does the actual result (card / potion / empty-with-thief /
  Soulbound) appear, exactly as it did before this change.

No test relies on the reward screen's exact markup (tests call the
underlying functions directly, not simulated clicks), so this was a
UI-only, zero-risk change — confirmed with 3 full back-to-back runs of the
whole suite (24/24 passes) since the loot-pool test involves real
unmocked randomness over thousands of trials.

## Round 4 — talent tree balance pass

Computed exact numbers with a real solver script against the actual game
code (not hand math) before changing anything. Findings and fixes:

### Bug: dead ranks in Edge / Amplifier / Jammer
All three used `Math.floor(rank/2)`, which means the **first point spent
does nothing** (rank 1 = rank 0) and the **fifth/last point also does
nothing** (rank 5 = rank 4). Verified directly:
`edge rank 5 -> attackBonus 2` (same as rank 4). Fixed by switching to
`Math.ceil(rank/2)` in `attackBonus()`, `boostAmount()`, and
`weakenAmount()` — now rank 1 and rank 5 both always matter.

### Bug: 2 fully-dead ranks each in Overcharge and Capacitor
Both were single-threshold nodes (`rank>=3`) with `max:3` — ranks 1 and 2
gave literally zero benefit, verified directly (`overcharge rank 2 ->
boostCharges 1`, same as rank 0). Reduced both to `max:1` with a linear
formula (`1+talentRank(...)`) — same payoff, no wasted points.

### Bug: 3 dead ranks (of 5) in Quickdraw
Same issue, worse: only ranks 3 and 5 did anything. Reduced to `max:2`,
linear (`4+talentRank('quickdraw')`) — zero waste.

### Structural gap: Disruption had no capstone ability
Surge got **Precision Strike** + **Overdrive Pulse**, Resolve got
**Echo Protocol**, when the expansion shipped — Disruption got nothing
equivalent, confirmed by reading `TALENT_BRANCHES.surge.nodes.push(...)`
and `.resolve.nodes.push(...)` in `assets/expansion.js`: there's no
matching `.disruption.nodes.push(...)` anywhere. Added **Overload Surge**
(`index.html`, tier 3, req `capacitor:1`): once per encounter, your next
card costs 0 energy. Implemented with the same arm/consume pattern as the
existing Overdrive and Echo buttons (`assets/expansion.js` — new
`overloadArmed`/`overloadUsed` battle-state flags, a new button in the
combat-tools panel, and a `playCard()` check that zeroes the energy cost
once).

### Net effect (measured with the same solver, before → after)

| | Surge | Disruption | Resolve |
|---|---|---|---|
| Points to fully clear the branch | 20 | 20 | 15 |
| Points to fully clear (**after fix**) | 18 | 16 | 15 |
| Min. points to reach the capstone | 15 | *(no capstone existed)* | 15 |
| Min. points to reach the capstone (**after fix**) | 13 | 12 | 15 |

Full-clear cost spread went from a 5-point gap (with one branch unable to
ever reach a capstone at all) to a 3-point spread across all three, all of
which now have a genuine once-per-encounter signature ability. Echo
(Resolve) is deliberately still the most expensive to reach — it's the
most flexible of the three capstones (works on any card type: attack,
block, heal, or draw), so costing a bit more felt right rather than
forcing artificial parity on abilities that aren't actually equivalent in
power.

I did not attempt to make the three capstones numerically identical —
Overdrive (double one attack's damage), Echo (repeat any card for its
paid cost), and Overload (next card free) are different tools for
different situations, and forcing them to deal exactly the same expected
value would flatten the branches' distinct identities. Balance here means
comparable *investment cost* for comparable *impact*, not copy-pasted
numbers.

## Round 5 — actual playtest + density/elite/region-ramp fixes

### A correction I owe you first
Everything I said about city difficulty earlier in this project (the very
first "uncapped turn-scaling death spiral" analysis) was measured against
the raw formula in `index.html`. What I hadn't caught yet: `encounter-depth.js`
**globally overrides `intent()`**, including for plain city fights, with its
own `attack → guard → heavy` 3-turn cycle (enemies periodically shield
themselves with `enemy.guard`, on top of the `armor` stat added in Round 1).
None of my earlier simulations reflected what's actually running. I only
found this while building this round's real playtest harness. Everything
below is measured against the actual composed engine (`tests/playtest.js`),
not a model of it.

### Real playtest results (city, `node tests/sweep.js 80`)

| Test | Win rate | Avg HP left |
|---|---|---|
| Distance 0-1, fresh Level-0 starter deck | 100% | 21.2 |
| Distance 2, starter deck **still** Level 0 (no investment) | 93.8% | 13.3 |
| Distance 3-4, starter deck Level 0 | 32.5% | 2.4 |
| Distance 3-4, one tier of leveling (mid deck, card Lv1) | 96.3% | 14.1 |
| Distance 5, well-built deck at card Lv2 | 63.7% | 7.8 |
| Distance 5, starter deck Level 0 | 0% | 0 |

This is close to what "difficult throughout" should look like: near the
start it's winnable but not free (some HP cost even at distance 0-1),
by distance 3-4 an unleveled deck is roughly a coin flip and a single tier
of mastery fixes it, and the far edge stays a real fight (63.7%, not 95%+)
even with a deliberately-built deck two levels deep — it never goes fully
trivial the way the original flat spawn pool did. Distance 5 with zero
investment is exactly 0%, confirming leveling is required, not optional,
to reach the far edge.

### Bug: elite spawn chance was flat 22% everywhere
Confirmed directly: `elite=!boss&&rand()<.22` — completely independent of
location, so an elite could show up in the very first room you explore.
Fixed to scale with the same distance fraction used for city enemy tiering:
`.04 + regionDistanceFrac(key)*.32` (4% near the start, up to 36% at the
map's edges). Measured over 40 seeds: **7.9% at distance 1 → 34.6% at
distance 5** — confirmed with `tests/rebalance.test.cjs`.

### Bug: patrol density was flat for most of the map
`areaPatrolCount()` only varied by whether a room was part of a 2- or
4-cell "joined" district — the **12 single, unjoined rooms** (half the
city) always got exactly 1 patrol regardless of location. This is most of
what read as "strange" — density never actually communicated progression.
Fixed for single rooms only: 1 patrol near the start, ramping to 2 then 3
(the real practical ceiling — the 4 fixed patrol-candidate positions in
`roomSpawns()` are spaced such that only 3 can ever be mutually 230px+ apart
at once, confirmed by tracing the actual candidate-selection algorithm).
Joined-district density (2- and 4-cell areas) was **deliberately left
untouched** — a 4-cell district is already at its historical total-of-4
patrol ceiling with zero headroom, and an existing test (`combined-rooms.
test.cjs`) already enforces that ceiling for good reason (avoids overcrowded
rooms). Adding a bonus there would have silently blown past it.

### Gap: Elaris and Vespera had zero distance-based scaling
Only the city got species-tiering + armor in Round 1 — Elaris and Vespera
enemies were exactly as strong next to the entry portal as they were next
to the boss room. Since neither region has multiple enemy-strength tiers to
redistribute (each only has its 4 wildlife species, roughly equal power),
fixed with a smooth continuous scalar instead of a species swap: enemy HP
and attack now ramp up to +60% HP / +5 attack at the far edge of each
region, computed from `regionDistanceFrac()` (Manhattan distance in these
regions — they're plain rectangular grids with no relic-gated shortcuts, so
no BFS is needed, unlike the irregular city graph). Verified averaged over
50 seeds per distance to control for species variance: Elaris enemies near
the boss room average **>20% tougher** than ones by the entry portal.
Confirmed the Bloom Tyrant's own room (Elderbloom Sanctuary) already sits at
that region's maximum distance, so the boss naturally benefits from this
ramp too.

### New dev tools (not part of the pass/fail suite, but shipped for you)
- `tests/playtest.js` — a reusable heuristic-bot harness that plays full
  fights through the *actual* game functions (`startBattle`/`playCard`/
  `endTurn`), not a re-implemented model.
- `tests/sweep.js [N]` — the sweep table above. Rerun any time with
  `node tests/sweep.js 80` (or a bigger N for tighter confidence) to
  re-verify the difficulty curve after future changes.

## Round 5 — actually playtesting, not just simulating in the abstract

You asked whether the game is difficult throughout when I playtest it, and
flagged that monster density felt strange with elites showing up early.
This round is a real answer to that, using a scripted bot that plays actual
battles through the live engine (`tests/playtest.cjs`,
`tests/leveling_check.cjs` — not part of the shipped test suite, kept as
reusable diagnostic tools) rather than a hand-rolled model of the rules.

### What I found already in place
On investigation, distance-based scaling for elite chance, patrol density,
and Elaris/Vespera enemy strength was already implemented
(`regionDistance`/`regionMaxDistance`/`regionDistanceFrac` in
`assets/expansion.js`, hooked into `roomSpawns()`'s elite roll and
`areaPatrolCount()` in `assets/combined-rooms.js`) — elite chance now runs
4% near a region's start room up to 36% at its far edge, patrol count scales
1→2→3, and Elaris/Vespera enemies get a within-region distance bonus on top
of their flat region multiplier. All of this was already covered by
existing tests and passing before this round started.

### What the real playtest found that no amount of code-reading would have
Running actual bot-played battles turned up something no amount of reading
the source would have: **a patient, block-focused strategy could win every
single city fight with zero damage taken, at every distance tier, even with
bare Level 0 cards and no talents.** Root cause: the enemy attack pattern
(`attack → guard → heavy`, repeating) is fully deterministic and revealed a
turn ahead via `enemyPlan()`. With perfect information and cheap/plentiful
Block, a bot can always stack exactly enough block to fully absorb even the
"heavy" hit — no amount of enemy HP/armor tuning changes that, because it
only makes fights last longer, not more dangerous, when every hit is
perfectly telegraphed and perfectly blockable.

**The actual fix:** the "heavy" hit's damage multiplier itself now scales
with distance from the start room — 1.5x near the entrance, up to 2.5x at
the map's edges (`enemyPlan()` in `assets/encounter-depth.js`). This makes
the big hit outscale what a starter-tier Block stack can reliably cover,
without touching anything about early-map fights (near the start, the
multiplier stays close to its original 1.5x).

### An honest note on how I found this
My first few rounds of playtesting in this session reported 100% win rates
with zero damage taken at every distance, including the hardest tier — I
was about to conclude the difficulty gradient wasn't working. It turned out
**my own playtest script had a bug**, not the game: since defeat now heals
to full HP (an earlier change you asked for), my win/loss check
(`state.hp>0`) was true after every loss too, silently counting losses as
wins. A phase-based check (`state.battle.phase==='reward'`) fixed it, and
the corrected numbers told a completely different, much more useful story.
I'm noting this because the fix above (the heavy-hit scaling) was only
findable once the measurement itself was trustworthy — worth keeping in
mind if you extend `tests/playtest.cjs` further.

### Real numbers, from the actual engine, Level 0 gear / no talents
(60 simulated battles per row, scripted bot: lethal check → arm counter →
block the current threat → heal below 50% → best damage/energy card)

| City room (by distance from start) | Win rate |
|---|---|
| Burnout Avenue (dist 0-1) | 100% |
| Cable Market (dist 2) | 95% |
| Furnace District (dist 3) | 23-27% |
| Memory Annex (dist 4-5) | 0% |

And confirming the "leveling required" half of the story, at the same room
(Memory Annex, the hardest tier) as gear actually improves:

| Gear | Win rate |
|---|---|
| Level 0, starter deck | 0% |
| Level 1, starter deck | 18% |
| Level 2, starter deck | 72% |
| Level 2, deck with Cleave+Bastion | 77% |
| Level 3, better deck | 97% |

Elaris showed the same shape (entry ~88%, near the Bloom Tyrant ~30% at
Level 1 gear). Vespera's flat region multiplier was tuned down slightly
(regionScale 2.1→1.9, attack bonus +7→+6) after the first pass showed its
*entry* room only winnable ~60% of the time at Level 2 gear — too hard for
an entrance. After the tweak: entry ~75%, far corner ~45%, preserving the
gradient while making the doorway feel like a doorway.

## Round 6 — armor was invisible in the UI

Report: "my attack cards aren't registering correct damage against
enemies — if I do 6 damage the enemy isn't taking 6 damage." The math was
correct the whole time (armor has worked as designed since Round 1) — the
bug was that **armor was never shown anywhere in the UI.** A Strike dealing
6 raw damage into an armored enemy nets less, exactly as intended, but the
only trace of that was a log line ("Armor absorbs X damage") competing with
everything else in a 5-line scrolling combat log — genuinely easy to miss
and reasonable to read as a bug.

Fixed in two places:
- **Enemy panel now shows a persistent 🛡 Armor stat** next to HP
  (`index.html`), plus a one-line explainer ("Armor blocks N damage from
  every non-Pierce hit. Pierce cards ignore it.") whenever the current
  enemy has any.
- **The combat log line itself now does the math in front of the player**:
  instead of two separate entries ("Armor absorbs 3 damage" / "Ember Blade
  · 3 damage"), a single line now reads `Ember Blade · 6 dmg − 3 armor = 3
  dealt` (`cardEffect()` in `assets/expansion.js`) — no math left implicit.

## Round 7 — real chest artwork

Replaced the recycled crystal-icon placeholder with actual chest artwork you
provided. New file: `assets/items/loot-chest.png` — cropped to a single
chest from your source image, background flood-filled to transparent so it
floats cleanly on the dark battle screen instead of showing a white box.
`.loot-chest-graphic` in `assets/expansion.js` now points at this image
directly (`background-size:contain`) instead of slicing/tinting the
Aetherlink crystal sheet — no more sepia/hue-rotate filter needed since the
art is already the right theme, just kept the pulsing glow animation.

## Round 8 — one Soulbound copy of each starter card

Request: make one of each starter card type Soulbound so it can't be lost.
Starter deck is `strike, strike, guard, guard, focus, mend` — the fix marks
exactly the **first** copy of each unique id (1 Strike, 1 Guard, Focus,
Mend) as Soulbound, leaving the duplicate Strike and duplicate Guard as
normal Impermanent cards still genuinely at risk on defeat.

This had to be per-**instance**, not per-card-type — the game's real
Soulbound cards (Phoenix/Oath/Verdict/Glacial/Stormglass) are Soulbound by
their card *definition*, so simply flagging `defs.strike.soulbound=true`
would have made every future Strike you ever find in a loot chest
permanently unlosable too, not just your starting one.

- `make()` (`index.html`) gained an optional third argument to force a
  specific card *instance's* Soulbound flag, independent of its
  definition's default.
- `newGame()` (`assets/expansion.js`) now passes that override for exactly
  the first occurrence of each starter card id.
- **Caught and fixed a real bug along the way**: `validateImport()` was
  unconditionally rebuilding every card's `soulbound` flag from its
  definition on every save import (`c.soulbound=!!defs[c.id].soulbound`),
  which would have silently wiped this protection the moment you exported
  and reimported a save. Changed to only force `true` for cards that are
  Soulbound by definition, otherwise preserve whatever the save says —
  verified directly with an export→import round trip in the test suite,
  not just assumed.

## Round 9 — swapped in your cleaner chest artwork

Replaced `assets/items/loot-chest.png` with your new, higher-quality single
chest image (was already tightly cropped, no second chest to trim out this
time). Background removed the same way as before — flood-filled from the
border rather than a flat white→alpha threshold, so it doesn't eat into any
light-colored pixels that are part of the chest art itself (the pale
crystal facets, the glowing rune inlays) — then cropped tight to the
result. Same filename, so no code changes were needed; `.loot-chest-graphic`
in `assets/expansion.js` already pointed at this path.

## Round 10 — Escape closes menus

Added an Escape-key handler (`index.html`) alongside the existing `M`-key
map toggle, in the same keydown listener. Pressing Escape while any menu
screen is open (Map, Character/Talents, Deck Workshop, Aetherlink, Main
Menu — anything routed through the shared `#menuOverlay`/`closeMenu()`
system) closes it, the same as clicking that screen's own "Return" button.
Guarded so it does nothing on the start screen, during normal exploration,
or mid-battle when no menu is layered on top — and ignores held-key repeat
so it only fires once per press.

**Not covered by the automated test suite**: the Node/DOM-shim harness
stubs `addEventListener` as a no-op, so there's no way to script "press
Escape" and assert the menu closed. Verified by tracing the exact condition
against every place `openMenu()`/`closeMenu()` is called, and confirmed the
full suite still passes (rules out a syntax error), but this one specific
behavior should be spot-checked by hand in a browser.

## Round 11 — per-card art, ready for your own artwork

Every card in the game now has its own image, wired up and ready for you to
replace with real art. No gameplay logic touched.

### What's there now
`assets/cards/<id>-lv<level>.png` — one file per **unique card × mastery
level**, e.g. `strike-lv0.png` through `strike-lv3.png`. All 22 cards in
`defs` (pulled directly from the live game data, not hand-typed — see
below) × 4 levels = **88 files**, generated as clearly-labeled placeholders
(colored by card kind, big ASCII tag, full card name, cost/level/Soulbound
footer, and the card's own id printed in the corner so you always know
which file you're looking at even outside the game).

### How to replace them
Just overwrite a file with the same name — `strike-lv2.png`, say — with
your own art, same or different dimensions (it's rendered with
`object-fit:cover`, so it'll crop to fit rather than distort). No code
changes needed. If a file is ever missing or fails to load, the card falls
back to its original icon glyph automatically instead of breaking.

### `tools/generate_card_placeholders.py`
Kept in the repo as a real, reusable tool, not a one-off script. Pulls the
card list straight from the live game code (via the same Node/VM test
harness everything else in this project uses) rather than a hand-maintained
list that could drift out of sync, so if you add a new card to `defs`
later, running this again fills in just that card's 4 missing placeholders
without touching any files you've already replaced with real art
(`--force` regenerates everything if you ever want to reset).

### Where the art actually renders
`cardHTML()` (`index.html`) is the single function every card view in the
game goes through — deck workshop, hand during battle, loot chest reveals,
talent-adjacent screens — so this one change point covers every place a
card appears, confirmed by reading the full call chain rather than assumed.

### Also fixed: a flaky test I ran into along the way
While validating this, `tests/rebalance.test.cjs`'s elite-spawn-rate check
(from the Round 5 distance-scaling work) occasionally failed on pure
sampling variance — a pre-existing issue unrelated to card art, caught
because I ran the suite several times in a row rather than once. Bumped its
sample size 60→300 per distance band and confirmed stable across 6+ runs.

## Round 12 — premium card frame (CSS only, no art needed)

Upgraded the card frame's chrome to read closer to a premium foil trading
card, inspired by a reference image you shared. Pure CSS/markup — no new
art assets, works with the existing placeholder images from Round 11 and
will work with your real art too. All of this was actually rendered with
headless Chromium (via Playwright) at every step and visually inspected,
not just reasoned about from the CSS — which is how the two real bugs below
got caught before shipping instead of after.

### What changed (`index.html` — `cardHTML()` and the `<style>` block)
- **Ornate double-border + 4 corner gem accents** — a dark inner ring plus a
  thin gold (purple for Soulbound) ring, with small glowing gem dots at
  each corner, all done with layered `box-shadow` and `::after`
  radial-gradients — no extra DOM elements needed.
- **Foil shimmer** — a slow diagonal sheen sweeps across the card
  (`::before`, animated `background-position`, `mix-blend-mode:overlay`),
  respects `prefers-reduced-motion`.
- **Embossed gold-gradient title** (purple for Soulbound) using
  `background-clip:text` + a thin dark `-webkit-text-stroke` for
  definition against the similarly-toned card background.
- **Kind-glyph badge** in the corner of the rules box — reuses the card's
  existing `icon` field a second time, so no new data or mapping needed.
- **Diamond-shaped level pips** (via `clip-path`) with a glow on filled
  ranks, instead of plain rounded rectangles.
- **Glossier mastery bar** with a subtle top highlight strip.
- **Card serial footer** (e.g. `STR-001/022`) — id-based tag, position in
  `Object.keys(defs)`, and total card count, all pulled live from the game
  data, not hand-typed.

### Two real bugs caught by actually rendering it, not just reading the CSS
1. **`text-shadow` silently desaturates `background-clip:text` gradients in
   Chromium** — the gold title read as muddy gray until I isolated the
   exact property causing it (confirmed with a side-by-side debug render)
   and switched to `filter:drop-shadow` instead, which doesn't have this
   interaction.
2. **The mastery bar (`.track`) is a `<span>`, which is `display:inline` by
   default — and inline elements ignore explicit `height` entirely**, per
   the CSS spec. Its fill child's `height:100%` was resolving against an
   indeterminate ancestor instead, ballooning to ~290px and pushing the new
   serial footer far outside the visible card. Root-caused by measuring
   every child element's actual bounding box in real Chromium rather than
   guessing, then fixed with one `display:block`. (For comparison: the HP
   meter bar never had this problem because it's built on a `<div>`, which
   is block-level by default — confirmed there's no second instance of this
   pattern anywhere else in the codebase.)

## Round 13 — toned down the shine, fixed a real overlay bug

Feedback: too shiny/distracting, and something was overlaid on the center
of every card's art. Both addressed:

### Removed the animated foil shimmer
The diagonal sweeping sheen (`.card::before`, `@keyframes foilSweep`) is
gone entirely — with several cards visible at once in the deck workshop,
continuous motion across all of them was the likely source of "distracting."
The static double-border and corner-gem accents (`.card::after`) stay; those
don't move.

### Fixed a real bug: the fallback glyph was painting on top of loaded art
The small icon glyph in the art panel was only ever supposed to be a
fallback — shown if a card's image file is missing or fails to load, hidden
once real art is there. Instead it was rendering on top of *every* card's
art, always, including the placeholder art from Round 11. Root cause: `.art
img` had no explicit `z-index`, while `.art-glyph` had `z-index:0` and comes
later in the DOM — in CSS stacking order, an explicit `z-index:0` beats an
implicit `z-index:auto` in the same tier, so the later glyph painted above
the image regardless of load success. Gave `.art img` `z-index:1` so it
unambiguously stacks above the glyph; the glyph now only shows through when
there's genuinely no image to display. Caught by re-examining my own
Round 12 screenshots after your report — it was visible there too, I'd
missed it.

Both fixes verified with real Chromium renders, not just read off the CSS.

## Round 14 — "14 dmg into 4 block hit for nothing"

Investigated by reproducing the exact scenario through the real engine
before touching anything — didn't want to guess. Direct test: enemy with 0
armor, 4 Block, hit with a 14-damage attack.

**The math was already correct**: 14 − 4 = 10 net damage, confirmed with
several variations (single hit, two hits in the same turn depleting Block
across both) — no compounding bug, no double-absorption, nothing zeroed
out. So this wasn't the same class of issue as the earlier Armor report.

**The actual problem was visibility** — the mechanic worked but was
essentially invisible, making a correct 10-damage hit easy to misread as
"nothing happened":

1. **No persistent Block indicator.** Unlike Armor (which got a `🛡 N
   Armor` tag next to the enemy's HP back in Round 6), Block only ever
   appeared in a transient status line inside the attack-intent box.
   Fixed: `.enemy.guard` now gets the same treatment as Armor — `◈ N
   Block` next to HP, plus an explanatory note, whenever it's active
   (`index.html`).
2. **"Enemy Block 0" printed as noise on nearly every turn**, since Block
   is normally 0 outside the enemy's periodic guard phase. Seeing "Block 0"
   constantly trains you to stop reading that line — so the one turn it
   said "Block 4," it blended in as more of the same. Fixed: the status
   line (`assets/encounter-depth.js`) now only appears when there's
   actually something to report (nonzero Block, an active status effect,
   or Enraged).
3. **The log split the math into two disconnected lines** — `"Big Hit · 14
   damage"` immediately followed by a separate `"Rootguard absorbs 4
   damage."` — instead of showing the net result in one place. Fixed the
   same way the Armor log was fixed in Round 6: `cardEffect()`'s wrapper in
   `assets/encounter-depth.js` now amends the existing damage line in
   place — `Big Hit · 14 damage − 4 block = 10 dealt` — rather than
   appending a second line.

Verified directly: the exact reported scenario (0 armor, 4 Block, 14
damage) now nets 90 HP remaining from 100, with that single combined log
line, and the Block indicator visible on the enemy panel *before* the
card is even played — not just reasoned about, tested against the real
`playCard()`/`cardEffect()` call chain.

## Round 15 — purple rules box for Soulbound cards

The card text box was tan on every card, including Soulbound ones, which
clashed with their purple frame. Added a Soulbound-specific override
(`index.html`): the rules box goes from tan (`#e3d5b4`) to a light lavender
(`#ddd0ee`) with dark plum text (`#2c1f3d`) instead of navy, and the small
"ATTACK"/"SOULBOUND ATTACK" type label shifts from muted brown to muted
purple to match. Verified with a real Chromium render before shipping —
the lavender box now reads as part of the same purple family as the border
and title, instead of looking like a leftover default.

## Round 16 — Upgrade Crystal drop rate, 2 new hidden chests, unified chest art

### A real scarcity problem, found before implementing anything
Investigated the existing "Card upgrade crystals" mechanic (`materials()` /
`setMaterials()`) before touching anything — it already existed, distinct
from the Aetherlink device crystals. Leveling a card up requires **both**
50 uses of mastery **and** spending one of these crystals. Checked how many
existed on the map: **exactly one, ever**, at Memory Annex. That's a hard
ceiling on how many cards could ever be leveled up in an entire playthrough
— a real gap given the armor/tiering balance work assumes meaningful card
leveling is possible.

### Recommended and implemented a drop rate
Added Upgrade Crystal as a 5th possible outcome of the post-battle loot
chest (`assets/expansion.js`), at **4%** — chosen to sit close to the
existing 8% elite-only device-crystal rate as a precedent for "a good drop
rate" already established in this game, while not being elite-gated (elites
are already rare, 4–36% depending on distance, so gating a second reward
behind them would make it doubly rare). New odds:

| Outcome | Odds |
|---|---|
| Soulbound card | 1% (unchanged) |
| **Upgrade Crystal (new)** | **4%** |
| Empty (looted by an animal) | 24% |
| Potion | 35.5% |
| Random Impermanent card | 35.5% |

The reward screen shows a dedicated "◆ Upgrade Crystal" result with the
running total, and the combat log reads `Loot chest: an Upgrade Crystal! (N
total)`.

### 2 new hidden chests, both granting Upgrade Crystals
Added to `chestFor()` (`assets/expansion.js`): **Reactor Causeway (3,3)**
and **Lastlight Shelter (4,3)** — both previously empty rooms (no relic, no
boss role), moderately far from the start, clear of both boss rooms. Unlike
the loot-chest drop above, these are guaranteed, one-time, walk-up-to-collect
pickups — the same interaction as the 4 existing potion caches, just
granting a crystal instead. The original 4 city potion caches and 3 Elaris
potion caches are untouched.

### All map chests now use the actual loot-chest artwork
Previously every hidden chest (old and new) rendered as a plain `▣` glyph.
Replaced with the same `assets/items/loot-chest.png` art used for the
battle-reward chest, at a smaller 46px scale with the existing pulsing glow
animation, in both places a chest can render — `renderWorld()`
(`assets/expansion.js`) for the current cell, and `assets/combined-rooms.js`
for the adjacent cells the minimap draws. Verified with a real Chromium
render, not just assumed from the CSS.

### A test-methodology note
The Node/VM harness's DOM shim has a no-op `.append()` — only content set
via direct `.innerHTML = "..."` string assignment can be read back in
tests. `renderWorld()` builds the map exclusively via `.append()` calls, so
I couldn't assert on its rendered output the way I did for the battle
screen (which uses `.innerHTML =`). Switched to source-level checks instead
(confirming `.secret-chest` is gone and `.map-chest` — pointing at the real
PNG — exists in both render call sites) and did the actual visual
confirmation with a real Chromium screenshot during development instead.

## Round 17 — map exploration overhaul (Metroid + Castlevania)

You asked whether a Metroid/Castlevania-style map overhaul was feasible,
then said the real complaint was that every room "feels like moving around
in a rectangle." I read the actual map/room data before proposing
anything, which changed the plan for the better — and led to picking a
different one of the two reference games for each of the game's two map
screens, since that's genuinely how they differ from each other:

- **Corner minimap** (always visible, already a pixel-positioned node
  graph) → leaned into **Super Metroid**: real room-size variation,
  connecting lines, locked-route lines.
- **Full map screen** (already CSS Grid) → leaned into **Castlevania
  SotN**: native grid-spanning for multi-cell areas, room-type icons, a
  completion percentage.

### The actual root cause of "it's all one rectangle"
The map data already has genuine multi-cell districts that share one
continuous background — 2- and 4-cell "joined areas" like the 4-cell Crown
Mainframe District (`JOINED_AREAS` in `assets/combined-rooms.js`) — but
every map screen rendered every single cell as the same uniform-sized box,
completely discarding that real shape/size information. Fixing this
didn't require inventing new content, just actually using data that was
already there.

### What changed
- **`roomFootprint()`** (new, `index.html`): computes each room's box size
  from its *real* footprint — a joined area spanning N columns/rows draws
  proportionally bigger, and even single unjoined rooms get a small
  deterministic size/aspect jitter (seeded by the room key, so it's stable
  across renders, not randomly reshuffling every time you open the map) —
  purely so the map doesn't read as a grid of identical tiles.
- **`graphLinks()`** (`index.html`): rewritten to skip drawing a connector
  line between two cells that are actually the same joined area (they're
  one box now), and to correctly mark a genuinely relic-gated, not-yet-open
  route with the existing crimson dashed "locked" styling.
- **`roomTag()`** (new): identifies Boss / Safe / Relic / Crystal / Chest
  rooms for small colored badges on both map screens.
- **Full map (`showMap()`, `assets/expansion.js`)**: completely rewritten
  — joined areas now use native `grid-column/row: span N` instead of one
  cell per room, added SECURE/DANGER/BOSS/YOU ARE HERE status text, room-
  type badges, a 🔒 hint naming the required relic on routes you've
  actually seen (never shown for unvisited rooms, so it can't spoil
  anything), and an overall completion percentage combining areas visited,
  hidden chests found, and relics claimed. The `combined-rooms.js` wrapper
  that used to bolt on a "· joined area" text label after the fact is now
  redundant (the box's own size communicates that) and was removed.
- **Corner minimap (`renderMinimap()`, `index.html`)**: same footprint
  logic, plus a small colored corner dot per room-type tag.

### A real cross-file bug this surfaced
The base test harness (`tests/expansion.test.cjs`, shared by every other
test file) doesn't load `combined-rooms.js` — which defines `joinedArea()`
— even though the real game always does. Calling it directly from the new
map code broke every single test the moment I ran the suite. Added
`getJoinedArea()`, a defensive wrapper that falls back to treating a room
as its own single-cell area when `joinedArea` isn't loaded, matching the
same `typeof X==='function'` pattern already used elsewhere in this
codebase for other optional cross-file dependencies.

### Verified with real Chromium renders, not just the CSS
Generated actual `renderMinimap()`/`showMap()` output from the live game
engine and rendered it with headless Chromium mid-development — confirmed
real size variation between a 4-cell joined district and a single room,
the dashed locked-route line, current-room highlighting, and the relic/
safe/boss badges all render correctly together, not just in isolation.

## Round 18 — square card art container

Changed `.art` (`index.html`) from a fixed `height:92px` (a ~1.7:1
landscape rectangle) to `aspect-ratio:1/1` — the container is now a true
square regardless of the card's own width, so any square artwork you drop
in later (`assets/cards/<id>-lv<level>.png`, same filenames as before)
will display correctly via the existing `object-fit:cover`. No image files
were touched — this is purely the container.

Verified with a real Chromium render using the actual game engine's
`cardHTML()` output and the existing Round 11 placeholder art: the square
frame crops cleanly, and the rest of the card (rules box, level pips,
mastery bar, serial footer) still lays out correctly below the now-taller
art area — the card simply grows to fit, since `.card` was already
`min-height` rather than a fixed height.

One honest note: while re-running the suite I hit a single, one-off
`TypeError` in `joinedArea()` inside the pre-existing fixed-seed room-walk
sweep in `tests/expansion.test.cjs` — since this CSS-only change cannot
possibly affect that JS logic, I swept 3,000 seeds across all three
regions plus 5 direct reruns of the file plus 5 full 8-file suite runs (40
test-file executions total) and could not reproduce it again. Flagging it
rather than quietly ignoring it, but treating it as a non-reproducible
anomaly rather than a real bug given the volume of clean runs since.

## Round 19 — card art reset to blank squares

Replaced all 88 labeled placeholder images (`assets/cards/<id>-lv<level>.png`
— the colored, text-labeled ones from Round 11) with plain blank white
500×500 PNGs, ready for you to overwrite with real art later. Same
filenames, same 500×500 size the square container (Round 18) expects — no
code changes needed, just overwrite a file to replace it.

Pulled the card list straight from the live game (`Object.keys(defs)`,
same 22 cards) rather than assuming the old placeholder set was still
accurate, so nothing was missed or renamed by mistake.

## Round 20 — card art reorganized into level folders, and a real flake finally root-caused

### Card art reorganization
Moved all 88 files from the flat `assets/cards/<id>-lv<level>.png` naming
into `assets/cards/level0/`, `level1/`, `level2/`, `level3/`, each holding
`<id>.png`. Updated `cardArtPath()` (`index.html`) and
`tools/generate_card_placeholders.py` to match, so the generator still
works correctly if it's ever run again.

### The recurring flake, finally chased down instead of dismissed
While re-testing the reorg, I hit the same intermittent crash noted (and
too quickly written off) back in Round 18. This time I didn't let it go —
instrumented a live reproduction that patched `joinedArea()` in place to
log its exact call state the moment it threw, then swept it across
repeated fresh processes until it actually reproduced with full state
captured.

**Root cause, confirmed, not guessed:** a Round 5 test helper searched for
a room containing a specific enemy type using a single random-seed roll —
`Object.keys(rooms).find(key=>roomSpawns(key).some(s=>s.type==='blightAntler'))`
— with no fallback if that one roll happened not to place that enemy
anywhere in the region. On an unlucky seed, `.find()` legitimately returned
`undefined`, `state.room` got set to `undefined`, and several calls later
`joinedArea()` crashed trying to read `rooms[undefined].name`. This was a
genuine, reproducible bug in my own test code (not the shipped game, and
not anything introduced by today's file-reorg), just rare enough (~1-3% of
runs) to look like noise for two rounds running.

**Fixed at the source**: replaced the single-roll search with
`findRoomWithType()`, which retries across fresh seeds (up to 40 attempts)
until it actually finds a matching room, and asserts loudly if it somehow
never does, rather than silently proceeding with `undefined`. Also caught
and fixed my own follow-up bug while wiring the fix in — I forgot to set
`state.room` to the found city room before calling `startBattle()`, which
looks up its spawn via `state.room` and silently no-ops on a mismatch. Both
now fixed and stress-tested at 50/50 clean runs, plus 5 full 8-file suite
runs (40/40 individual file passes) with no recurrence.

### Two stale assertions from this session's own earlier reorg
Found and fixed two test assertions still checking the *old* flat filename
format (`strike-lv2.png`) that no longer exists on disk after the folder
reorg above — a real gap in my own verification from a few turns back that
I hadn't caught until running the full suite properly this time.

## Round 21 — map expansion (4 new rooms, zero new art)

You asked whether the map could be expanded without new art. Checked how
room visuals actually render before answering: single rooms are drawn
procedurally on canvas from a shared atlas image sliced into exactly 6
district cells (`assets/environment/neon-city.js`) — matching the game's 6
existing districts exactly, one-to-one. New single rooms just reuse one of
those 6 districts; no new art needed. The bigger "joined areas" (Foundry
Quarter, Crown Mainframe District, etc.) are different — each is one real
hand-painted illustration sliced across multiple cells — those genuinely do
need new art. Went ahead with the no-art option.

### What was added
Found the real gaps in the city's grid first rather than guessing — 24 of
28 possible grid cells were occupied, leaving exactly 4 empty: `-1,2`,
`-1,3`, `5,0`, `5,3`. Filled all four:

| Room | District | Connects to |
|---|---|---|
| Undercroft Reservoir | FLOODLINE | Gearwood Verge (n), Rusted Aqueduct (e), Silt Collector (s) |
| Silt Collector | FLOODLINE | Undercroft Reservoir (n), Siltwheel Basin (e) |
| Skybridge Relay | CITADEL | Starwatch Gallery (w), Ashen Lift (s) |
| Flooded Terminus | POWER GRID | Coilgrave Annex (n), Warden Exhaust (w) |

All 7 existing neighboring rooms got the matching reverse exit added.
`places` in `neon-city.js` got the 4 new district/name/landmark entries,
appended at the end so no existing room's index (which positions its enemy/
relic sprite) shifts.

### A real bug this surfaced: `regionMaxDistance()` was hardcoded
`regionMaxDistance('city')` returned a hardcoded `5` — a guess that
happened to match the original 24-room graph's actual diameter, not a real
computation. Adding a room that extends the map's true diameter to 6
(Flooded Terminus, via Coilgrave Annex) exposed this immediately: the new
farthest room capped out at the *same* difficulty ceiling as the old
distance-5 rooms instead of actually being the new max. Fixed by computing
it from the real graph (`Math.max(...Object.values(cityRoomDistances()))`)
instead of a constant — Elaris/Vespera were left on their original tested
constants since they didn't change this round and swapping their basis
wasn't worth the risk.

This recalibrates every room's relative distance fraction slightly (by
design — a graph that's one room wider makes every other room proportionally
closer to center), which correctly shifted a few patrol-density and
heavy-hit-multiplier thresholds for pre-existing rooms. Updated the 3 test
assertions that had hardcoded the old thresholds, re-verified each new
expected value against the live graph rather than just bumping numbers
until it passed, and made the heavy-hit "map edge" test find the actual
farthest room dynamically instead of hardcoding a room key — so it can't
go stale the next time the map grows.

### Verified, not assumed
The existing "generated-room routes" sweep (part of the shared base test
harness) walks every room and every exit for connectivity/walkability
across multiple seeds — it passed immediately on the first run with the
new rooms in place. Also rendered both map screens with real Chromium
using actual explored-state data: new rooms display correctly, current-
room highlighting works, the area count correctly reads "12/28" instead of
the old 24-room total, and the grid properly extended to show the new far-
edge cells without any layout changes needed.

## Round 22 (part 1 of a large request) — patrol spawns no longer sit near entryways

You asked for a large combined set of changes: 2 mini-bosses per world
guaranteeing an Upgrade Crystal, a brand-new main boss for Vespera (which
currently has none), a 5x map expansion for Vespera, and a fix so patrols
don't spawn right next to room entrances. This is genuinely too much to
responsibly do in one pass with the same rigor as everything else in
this document, so I'm shipping the entryway fix now — fully implemented and
tested — and continuing with the rest (mini-bosses, Vespera's new boss, the
map expansion) next.

Found the actual mechanics before touching anything: a room's 4 possible
entry points are `(35,250)`/`(765,250)`/`(400,35)`/`(400,465)`
(`transition()`, `index.html`). Patrols wander up to 75px from their home
spot and trigger a fight within 43px of wherever they currently are
(`animateEnemy`) — a worst-case danger zone of ~118px from any entry. The
old default home sectors, `(400,130)` and `(400,385)`, sat only 80-95px
from the north/south entries — inside that zone, meaning a patrol could
realistically wander close enough to ambush you the moment you walked in.

### Why this took real iteration, not a one-line fix
Every room turns out to have 4 fixed static building blocks in its corners
(`solids()`, `assets/environment/neon-city.js`), leaving only a narrow
cross-shaped walkable area — far less freedom to reposition patrols than
it first looked. My first redesign (corner positions, mathematically ideal
on paper) turned out to be walkable in **zero** of 28 city rooms — sitting
exactly inside those building blocks. Traced it empirically rather than
guessing further, found the actual safe points the real geometry allows,
and discovered the rare 3-patrol (farthest-tier) rooms only support one
specific triple of positions at all — there's no arrangement of 3 points in
that cross shape that's both mutually 230px+ apart *and* fully clear of
every entry simultaneously.

### The fix
`roomSpawns()` (`assets/expansion.js`) now picks its candidate list based
on how many patrols the room actually needs:
- **1-2 patrols (the common case, verified 100% of the time now):**
  `(270,245)` and `(610,245)` first — both fully clear of the danger zone —
  with `(350,245)`/`(450,245)` as next-best fallbacks for the couple of
  rooms where a room-specific prop blocks one of the primary two.
- **3 patrols (rare, only the farthest-tier rooms):** the one verified-
  working triple, `(610,245)`+`(400,130)`+`(400,385)` — an honest,
  documented compromise, since the fixed building geometry doesn't allow a
  fully-safe triple to exist at all.

## Round 22 (part 2) — mini-bosses for City and Elaris

Continuing the large combined request. 4 of the planned 6 mini-bosses are
done, tested end-to-end, and passing the full suite — City's 2 and
Elaris's 2. Vespera (which needs a main boss from scratch, 2 mini-bosses,
and the 5x map expansion) is still pending.

### The approach: real special abilities, zero new AI code
Investigated `enemyPlan()` before writing anything: it turns out any enemy
with a truthy `element` field automatically gets the full telegraphed
attack→charge→elemental→guard pattern (1.8x hits, status effects, weakness
triangle) — completely independent of region, already fully tested
machinery. So every mini-boss's "special ability" is just: give it an
`element` in its data. No new state machine, no new battle code.

### City (`index.html`)
- **Lunar Enforcer** (the existing `moonKnight`) — gained `element:'water'`
  and `miniBoss:true`. Same enemy, same sprite, now has a genuine signature
  move it didn't have before.
- **The Crown Sentinel** (new) — reuses the existing Crown Observer
  artwork (`crown-observer.png`) under a new id/name, `element:'air'`,
  placed at Skybridge Relay (the Round 21 room).

### Elaris (`assets/elaris-wildlife.js`, `assets/expansion.js`)
- **The Tidebound Warden** (new) — reuses the Drowned Heron sprite sheet,
  `element:'water'`, placed at Sapphire Falls (`3,1`).
- **The Gale Sovereign** (new) — reuses the Storm Moth sprite sheet,
  `element:'air'`, placed at Mistfall Basin (`2,2`).

### Real bugs found and fixed along the way
1. **Element was hardcoded to `null` for any city enemy**, regardless of
   what its own definition said — a leftover from before any city enemy
   ever had one. Would have silently broken every city mini-boss's special
   ability. Fixed to read the enemy's own `element` field directly.
2. **Elaris's boss-placement was entirely hardcoded to `bloomTyrant` at
   room `3,2`**, with no generic mechanism for placing any other boss —
   unlike the city, which already supported room-designated bosses via
   `r.enemy`. Generalized it (also sets up Vespera's boss placement for
   free, next).
3. **Elaris rooms are generated programmatically** (a 4×3 loop), not read
   from a static per-room object like the city — there was nowhere to hang
   an `enemy` designation at all. Added a small `bossRooms` lookup inside
   that generation loop.
4. **The real one**: mini-bosses had to be added to `ELARIS_WILDLIFE` to
   reuse its sprites, but that's *also* the pool `roomSpawns()` draws
   random patrol types from — meaning a mini-boss could have randomly
   spawned as an ordinary low-tier patrol anywhere in Elaris, not just at
   its own designated room. Confirmed this actually happened (a pre-
   existing test caught it: expected exactly 4 regular species, observed
   6). Fixed by excluding boss-flagged entries from the random-type pool,
   then verified 0 leaks across 15 seeds.
5. Updated one pre-existing test's outdated assumption that `bloomTyrant`
   was the *only* possible Elaris boss type — a legitimate update now that
   Elaris has mini-bosses too, not a bug in the new code.

## Round 23 — three real reports, plus a fourth bug found chasing them

Three issues reported from actual play, all investigated with the real
engine rather than guessed at from description alone.

### 1. "6 attack didn't break the block, no armor, no reason for it"
Reproduced the exact numbers from the report (5 Block, three consecutive
6-damage attacks) directly — the math was correct every time (confirmed
extensively, again). The real issue was **timing**: every enemy action,
Block included, resolves at the *end* of the turn that telegraphs it —
identical to how a charge-up attack works. So the moment you see "Rootguard:
5 enemy Block" in the log, that Block doesn't exist yet; it only becomes
active starting the *next* turn — by which point the enemy has often
already moved on to a completely different queued action (a Heavy Attack,
in the reported case), making the leftover Block look unexplained. Fixed
the message (`assets/encounter-depth.js`) to say plainly what actually
happens: "Rootguard primed: 5 Block will protect the enemy starting next
turn."

### 2. Loot chests placed like patrol hazards, should be off-path
They were: every hidden chest sat at a fixed `(400,145)`, exactly on the
main north-south walking line connecting a room's north and south
entrances — in the way, not off to the side. Moved to `(330,180)`
(`assets/expansion.js`), verified walkable in all 28 city rooms and all 12
Elaris rooms, and off both the north-south and east-west through-lines.

### 3. Lost the starter Mend, "makes things very difficult"
Root-caused, not just patched: the one-Soulbound-per-starter-type
protection (Round 8) only ever gets *applied* by a brand-new game —
`load()`/`validateImport()` only ever *preserve* an existing soulbound
flag, they never retroactively grant one. Any save that predates this
protection (or lost it some other way) stays permanently unprotected just
by continuing to load it. Added `healStarterProtection()`
(`assets/expansion.js`), called from `restoreGame()` on every load: if a
starter type (Strike/Guard/Focus/Mend) has at least one copy but none
protected, its first copy is protected — same rule `newGame()` already
uses, just applied retroactively where it's missing. Verified directly: a
simulated "old-format" save with zero protection on any card comes back
from `load()` with exactly one protected copy of each starter type.

### 4. Found while stress-testing the above: mini-bosses could grant 2 crystals
Not reported — caught by running the Round 22 mini-boss tests repeatedly
while verifying today's fixes, at roughly a 9% real rate. Root cause: the
post-battle loot chest has its own independent 4% chance to roll
`'crystal'` (Round 16), completely unrelated to a mini-boss's *guaranteed*
crystal (Round 22) — when both coincidentally fired on the same kill, the
player silently got 2 instead of the promised 1. Technically "working as
built" (my own Round 22 comment even said "on top of whatever their normal
loot chest roll gave"), but a guarantee that unpredictably sometimes
doubles is a bad guarantee. Fixed (`assets/expansion.js`): a mini-boss kill
can no longer roll into the loot chest's own `'crystal'` outcome — that
specific coincidence now redirects to a card reward instead, so the
guarantee means exactly what it says. Verified with a targeted 200-run
stress test of the exact scenario that used to fail ~9% of the time: 0/200
after the fix.

## Round 24 — the full map screen redesigned to actually read as a map

You asked for undiscovered areas to be genuinely hidden, shapes that
aren't just a grid of rectangles, connector lines between rooms, more
spacing, and an overall feel closer to opening a hand-drawn map. This
replaces the Round 17 CSS-grid block map entirely.

### Real fog of war
The old map drew a same-shaped "Unknown" box at every undiscovered area's
exact grid position and size — which quietly told you the whole map's
layout (how many rooms, their shapes, where they connect) before you'd
earned any of it. Undiscovered areas now render **nothing at all**. A
visited room's real exit toward unexplored territory shows only as a
short line fading into the dark — enough to know there's more to find,
nothing about what it is.

### Organic shapes, not touching rectangles
Switched from CSS Grid (`grid-column`/`grid-row` spanning, cells touching
edge to edge) to percentage-based absolute positioning
(`mapAreaFootprint()`, `assets/expansion.js`), with real gaps between
rooms. Each room gets an asymmetric, deterministically-seeded
`border-radius` (a hand-drawn "blob" rather than a sharp rectangle) plus a
small individual rotation, both stable across renders (seeded off the
room key) so the map doesn't reshuffle every time it's opened.

### Connector lines
An SVG layer draws a gently curved path between any two rooms you've
visited that are actually connected, and a short fading stub from a
visited room toward an exit that leads somewhere you haven't been —
dashed, ink-like strokes; a locked (relic-gated) route gets a distinct
reddish dash pattern.

### The viewport now frames only what's actually explored
Previously the canvas reserved space for the entire region's grid — early
in a run, that left most of the screen empty around a small cluster in one
corner. The bounding box is now computed from `state.visited` (plus one
ring of padding for stubs to fade into), so the map fills its space from
the very first room onward and grows outward as you explore, rather than
staying a small island in a mostly-empty rectangle.

### Iterated against real renders, not just the HTML
Caught with actual Chromium screenshots, not assumed: room-type badges
initially overlapped the room name (fixed by moving them above the box
instead of into its corner, plus more top padding); adjacent organic blobs
initially crowded and overlapped each other (fixed by re-tuning the size/
fill-ratio math, since a rotated blob's visual footprint reaches further
than its own bounding width/height suggests); a 3-line room name
("Canal Pump House") in a small box could still clip a badge (fixed with a
minimum panel size). Verified again after each fix, across a multi-room
explored city cluster, a fresh single-room game, and an Elaris map with a
mini-boss room — all render cleanly.

## Round 25 — map shape reverted to rectangles, and real per-boss move patterns

### Map: kept the spacing and connector lines, reverted the organic shapes
You liked the Round 24 spacing and connector lines but not the hand-drawn
blob shapes. Reverted `mapAreaFootprint()` and the panel CSS
(`assets/expansion.js`) to plain rectangles (a small consistent 6px
corner radius, matching the rest of the UI) — removed the per-room
asymmetric border-radius and rotation entirely. Room size is still based
on real footprint (a joined area still draws meaningfully wider than a
single room), and everything else from Round 24 — percentage-based
spacing, the SVG connector lines, fog-of-war hiding of undiscovered areas
— is untouched.

### Every boss now has its own real move sequence
You asked whether bosses each play through their own small set of moves —
checked directly and found the honest answer was no: all 4 mini-bosses
shared one identical 4-turn template (differing only by which element
colored their one signature hit), and the city's own final boss,
`thornWarden`, had no element or special pattern at all — mechanically
identical to an ordinary patrol, just with bigger numbers.

Added a `BOSS_PATTERNS` lookup (`assets/encounter-depth.js`) giving each
boss its own sequence built from the existing move types
(attack/guard/heavy/charge/elemental), each with a distinct cadence and
identity:

| Boss | Pattern | Identity |
|---|---|---|
| Thorn Warden (city final boss) | guard→attack→heavy→guard→charge→elemental→attack | slow defensive wall, punishes patience |
| Lunar Enforcer | attack→attack→charge→elemental→attack | aggressive ambusher, minimal guard |
| The Crown Sentinel | charge→elemental→guard→attack→charge→elemental | patient marksman, charges often |
| The Tidebound Warden | guard→attack→charge→elemental→guard→attack | tank, guards both sides of its burst |
| The Gale Sovereign | attack→charge→elemental→heavy→charge→elemental | storm, back-to-back charges |
| The Bloom Tyrant | *(unchanged — already had a real 6-turn dual-element cycle)* | |

Gave `thornWarden` an element (`earth`, fitting its bramble/root theme) so
its pattern's charge/elemental turns actually have something to key off
of. Verified directly: all 6 sequences are genuinely distinct from each
other, and critically, the two pairs that share an element (the two water
bosses, the two air bosses) still play nothing alike — which was the
actual point.

## Round 26 (part 1) — City rebuilt as a linear spine with branching mini-boss detours

You asked for the map to become a true left-to-right linear progression
instead of an open world — divergent paths to the mini-bosses that find
their way back to the main path and the final boss, applied to every
world. This is genuinely the largest structural change in the project so
far, since it touches the actual room graph (not just visuals) plus every
system that places content in it. Doing all three worlds at once risked a
rushed, undercooked result across too many interconnected systems, so
City is being shipped first as a complete, fully-tested foundation; Elaris
and Vespera (which also still needs its entire boss roster built from
Round 22's unfinished scope) are next.

### The new structure (12 rooms, down from 28)
```
Afterlight Refuge (START) → Central Interchange → Promenade Market (joined)
  → Skyrail Approach ─┬→ Signal Observatory (direct)
                       └→ Vault Station [Lunar Enforcer + Ember Sigil + crystal chest] → rejoins ahead
  → Signal Observatory ─┬→ Crown Mainframe District (direct)
                         └→ Skybridge Relay [Crown Sentinel + Moon Lens + crystal chest] → rejoins ahead
  → Crown Mainframe District (joined) → Warden Mainframe = FINAL BOSS (Thorn Warden)
```

Both mini-boss branches are genuine diverge-and-reconverge detours —
bidirectional going in, one-way on the rejoin, so taking the branch is
optional but never a shortcut back the wrong way. The two existing hand-
painted joined districts (Promenade Market, Crown Mainframe District) were
kept exactly as they were and the spine was built to run straight through
them, since their art is calibrated to that specific cell adjacency and
can't be safely reshuffled. The relic-gate system (`requires: 'ember'`
etc.) was removed entirely — a true linear spine doesn't need gates to
prevent shortcuts, and keeping them would have created a chicken-and-egg
problem (a gate blocking the very branch where its own key is found).
Relics are now standalone rewards for exploring the branches instead.

### A real latent bug found and fixed along the way
`configure()` (`assets/environment/neon-city.js`) assumed every entry in
its `places` lookup had a matching room and would have crashed on any
future room removal. Added a safety guard rather than just avoiding the
issue this time.

### Fixing the test suite: real work, not mechanical find-replace
16 rooms were removed, and five different test files had accumulated
hardcoded references to specific rooms across every previous round —
fixing this took real care, not blind substitution:
- One fix I almost got wrong: a chest-test line looked like it needed a
  City-specific room, but tracing the actual execution order showed it
  runs *after* a portal travel to Elaris, so the original room reference
  was already correct — "fixing" it would have broken something that
  wasn't broken.
- Two tests needed a *synthetic* relic-gated exit constructed on the fly
  to keep testing the underlying lock mechanism, since City no longer has
  a real one — and both needed the temporary exit properly restored
  afterward (not just deleted), since later tests in the same shared
  process depend on that connection being real.
- One movement test turned out to be specifically exercising
  `joinedExit()`'s seamless continuous-coordinate transition (for moving
  between two cells of the same joined area) — a different mechanic from
  a standard room-to-room transition. The replacement rooms had to also be
  a real joined pair, not just any adjacent rooom, or the test would
  silently verify the wrong thing.
- Several distance/patrol/elite-rate thresholds were recalculated against
  the new graph's actual values (verified from the live engine) rather
  than assumed to still hold — the new spine's max distance is 7, not 6,
  so every distance-fraction-dependent expectation shifted slightly.

All 8 test files pass, and the new map was verified with a real Chromium
render of the fully-explored city: the spine reads clearly left to right,
both branches visibly diverge from the spine and reconverge into Crown
Mainframe District, and both boss rooms are flagged.

## Round 26 (part 2) — Elaris rebuilt the same way

Continuing the map restructure. Elaris gets the same linear-spine
treatment as City, with one added wrinkle: its rooms were previously
*programmatically generated* (a plain 4×3 loop in `configureRegion()`),
not hand-authored — a non-uniform spine-with-branches topology doesn't fit
a generic grid loop, so it's now hand-authored too, matching City.

### The new structure (same 12 rooms, none removed — just reconnected)
```
Dawnroot Landing (START) → Sunpetal Wilds (joined)
  → Emerald Expanse (joined) → Elderbloom Sanctuary = FINAL BOSS (Bloom Tyrant)

Branch A: Sunpetal Wilds → Jade River → Sapphire Falls [Tidebound Warden]
  → rejoins directly into the boss room
Branch B: Dawnroot Landing → Fernveil Grove → Canopy Cathedral [Gale Sovereign]
  → rejoins into Emerald Expanse
```

Unlike City, no rooms needed removing here — all 12 already had enough
flavor and existing connections to reshape into a clean spine + 2
branches just by redirecting exits and relocating the two mini-bosses
(Gale Sovereign moved from Mistfall Basin, which is now a required spine
room inside Emerald Expanse, to its own dedicated branch room, Canopy
Cathedral — a boss living inside a room you're required to pass through
anyway isn't a real branch). Both existing hand-painted joined districts
(Sunpetal Wilds, Emerald Expanse) were kept with their original internal
adjacency, same as City's districts — only their *external* connections
were pruned or redirected to remove shortcuts. Bloom Tyrant stays at its
existing room key, since that key is tied directly to the
Vespera-portal-unlock logic elsewhere.

### Much smaller test fallout than City's
Because no room keys were deleted (just reconnected and one boss
relocated), only 2 fixes were needed across all 8 test files: one hardcoded
reference to Gale Sovereign's old room, and one genuine flake this exposed
— a different test file relied on a single random rule to find a specific
Elaris enemy type with no retry, which the changed spawn distribution made
just likely enough to fail (confirmed genuinely flaky before the fix:
2 failures in 5 runs; 0 in 8 after, using the same retry-across-seeds
pattern already established in Round 20).

Verified with a real Chromium render of the fully-explored Elaris map:
same left-to-right spine, both branches visibly diverging and
reconverging — one straight into the boss room, one into the joined
district — exactly matching City's pattern.

## Round 27 (part 1) — map line accuracy, boss room exclusivity, chest scarcity

Three concrete fixes from your feedback, applied to both City and Elaris
immediately since they're universal, not tied to a specific region's
layout. The bigger asks from the same message — an enemy level system
with on-screen display, and substantially expanding the map so each
section is dominated by one enemy type in escalating difficulty "waves"
— are large enough to need their own dedicated pass; this is the
well-scoped part shipped now.

### 1. Map connections are now straight, not wavy
The connector-line SVG was drawing every link as a slightly curved path
(a deliberate "hand-drawn" touch from Round 24) — which could make two
rooms sitting directly next to each other look like they connected at a
diagonal. Removed the curve entirely (`assets/expansion.js`): lines are
now a plain straight segment between room centers, so cardinally-aligned
rooms connect with a clean horizontal/vertical line, and only genuinely
diagonal room pairs (like a branch's rejoin point) show an angled one —
because that's their real spatial relationship, not an artistic flourish.

### 2. Mini-bosses (and the main boss) now have their room to themselves
Checked directly and found a real bug: `3,1` (Lunar Enforcer) also had a
random Data Wisp patrol, and `5,0` (Crown Sentinel) had two Phase Shades
— the distance-based patrol-density formula was still populating boss
rooms with ordinary enemies alongside the boss. Fixed in `roomSpawns()`:
any room flagged as a boss room (mini or main, in either region) now gets
exactly one spawn — the boss, nothing else.

### 3. Chests are scarce and actually off the path now
Checked city's chest rooms against the mandatory spine and found 4 of 6
sitting directly on it — you'd pass them no matter what, which isn't "off
the path" in any real sense, and Elaris's chests were in the same
position (all 3 on the spine or in the boss room itself). Every chest in
both regions now lives specifically in a mini-boss branch room — city
keeps its 2 Upgrade Crystal chests (already correctly placed, from Round
26), Elaris's chests move from the spine into its 2 branch rooms. Both
regions go from a mix of spine/branch chests down to exactly 2, both
genuinely optional, both in a stable location that reaching the mini-boss
already requires finding — nothing for this to need to move again.

Verified with a real Chromium render of the fully-explored city: the
lines read as true straight connections, both boss rooms are flagged red
with no other enemy present, and the chest count correctly reads 0/2.

## Round 29 — City rebuilt to match your hand-designed maze, plus a real enemy-level system

You provided an exact map layout (Excel grid, confirmed via both the
image and text versions matching) — a true maze with loops, not the
simpler spine-with-branches shape from Round 28. This replaces that
layout entirely.

### The map, parsed and verified programmatically
Rather than hand-transcribing a 42-room grid (high risk of a silent
misread), the grid was parsed into exact (row, col) cells and run through
a real BFS: 42 cells, 46 edges, zero unreachable rooms, 5 genuine loops
(a tree with 42 nodes would have exactly 41 edges — 46 confirms the
branches really do loop back with multiple paths, matching what the
layout shows). The two mini-bosses sit at distance 6 and 9 from the
start; the main boss at distance 11, at the end of the long corridor —
same relative positioning as your drawing.

### A real bug caught by the test suite, not by inspection
The first level-bucketing formula silently produced **zero rooms at
level 1** — meaning the easiest enemy could never actually appear
anywhere on the 42-room map. This wasn't visible by eye; it only
surfaced because a retry-based test (`findRoomWithType`, 40 fresh-seed
attempts) still came back empty. Traced to the exact rounding error,
fixed, and verified all 8 levels are populated before moving on
(distribution: L1:1, L2:5, L3:4, L4:8, L5:8, L6:5, L7:8, L8:2 rooms).

### Enemy level: a real stat driver, not just a label
`enemyLevel(key)` is now the single source of truth for both the number
shown next to an enemy's name in battle and their actual HP/attack
scaling — city previously had **zero** distance-based scaling at all
(hardcoded to a 0 multiplier), relying purely on which species showed up.
Level is shown in the battle UI next to the enemy's name, color-coded
against the player's own level (green = ready, amber = close, red = go
level up first) via a new `levelColor()` helper.

### Zone-exclusive enemy types — real "waves," not a cumulative pool
`cityTierTypes()` was rewritten from a cumulative distance-pool (where
3-4 enemy types could all appear in the same room) to a strict per-room
`zone` field — each of the 8 zones spawns exactly one enemy type, so
reaching a new zone means a real "wave" of a new, tougher enemy, not a
random mix diluted with easier types you've already outgrown.

### Everything art-dependent re-anchored, not rebuilt
The one existing joined-art district with a compatible 2×2 block in the
new shape (Crown Mainframe District) was kept — its percentage-based art
calibration doesn't care about room coordinates, only cell adjacency, so
only the `JOINED_AREAS` cell list needed updating. The other existing
district (Promenade Market) had no matching slot in this layout and was
parked for a future region rather than forced in somewhere it wouldn't
fit.

### Also fixed along the way
- `portalTarget()` hardcoded the *previous* boss room as the City-to-
  Elaris portal trigger — would have silently broken region transitions
  after the boss moved. Caught and fixed before it shipped.
- `configure()`'s safety guard (added in Round 26) paid off directly this
  round — no crashes from the `places`/`rooms` key mismatches that
  happened naturally mid-rebuild.
- Straightened out the map's connector lines (no more artificial curve
  that could make adjacent rooms look diagonally connected) and made
  mini-boss/main-boss rooms spawn-exclusive (no stray extra patrols
  sharing a boss's room) — both carried over cleanly to the new layout
  with no extra work, since they're generic fixes.

### Test suite: extensive, deliberate repair — not mechanical find-replace
Two full rounds of test breakage (first from the zone/level system, then
again from the complete room-graph replacement) were worked through
methodically against real engine output, not assumption:
- Recalculated every distance-fraction-dependent threshold (patrol
  density, elite rate, heavy-hit scaling) against the new graph's actual
  BFS distances (max distance 12), verified from the live engine each
  time rather than estimated.
- Caught and fixed a test helper that pointed a synthetic locked-gate
  target at a room already connected to its source by a different path —
  `graphLinks()`'s own link-deduplication was silently swallowing the
  synthetic locked link, not a bug in the game.
- Rebuilt the map-render and footprint tests with real connected room
  clusters from the new graph, not just swapped individual keys.

All 8 test files verified clean across 4 full consecutive runs (32/32),
and the final maze was confirmed with a real Chromium render of the
fully-explored map against your original layout: the long corridor to
the main boss, both looping mini-boss branches, and the interconnected
right-side cluster all match.

## Round 30 — Elaris rebuilt as its own fresh maze, plus a real minimap bug fix

### Elaris: same concept as City's maze, a genuinely different shape
Not a reskin of City's layout — a diagonal/zigzag main corridor (not a
long horizontal one), with an early branch (west of the start, looping
down to the Tidebound Warden) and a late branch (looping through the
Gale Sovereign near the end), plus a small secondary loop pocket
mid-path. Built and verified the same disciplined way as City: cells
defined explicitly, then run through a real BFS before any game code was
written — 30 rooms, 39 edges (10 more than a tree needs, confirming real
loops), zero unreachable cells. Elaris only has 4 wildlife types (vs.
City's 8), so each spans 2 of the 8 zone levels; levels continue from
where City's left off (9-18) rather than restarting at 1, since the
player should be meaningfully stronger by the time they reach this
region. Both existing hand-painted Elaris districts (Sunpetal Wilds,
Emerald Expanse) were relocated into real adjacent/2×2 blocks in the new
shape.

### Two real bugs found and fixed, not just stale key cleanup
- `regionMaxDistance('elaris')` was **hardcoded to 5** this entire time —
  never made dynamic like City's. Worse, `regionDistance` used a raw
  `x+y` coordinate-sum as a distance approximation, which is exact on a
  plain grid but is just wrong once the region becomes a real maze with
  loops (confirmed directly: the old shortcut gave a near/far difficulty
  sample that wasn't meaningfully different at all). Generalized City's
  proper BFS distance function to work for any region with a frozen room
  snapshot, added the equivalent `ELARIS_ROOMS` snapshot, and verified
  the fix directly against live engine output.
- Every hardcoded reference to Bloom Tyrant's old room key (`'3,2'`) —
  `roomSpawns()`'s boss-detection checks, both directions of
  `portalTarget()` — was found and updated alongside the room data, not
  left stale like a near-miss earlier this session almost left City's
  portal.
- A touch-movement test's failure led to catching a design-constraint
  mismatch: it expected crossing between two specific rooms, which only
  worked in the *old* maze because those rooms happened to sit inside a
  joined art district (continuous-coordinate movement, not a normal
  per-room transition). Traced with the real engine rather than guessed,
  then pointed the test at the actual joined-area cells in the new maze.

### Minimap bug fix (reported directly, with a screenshot)
The inline minimap was reusing the full map screen's whole-region layout
math at a tiny 126×82px widget size — fine for a 12-room spine, illegible
once a region grew past ~20 rooms (every box shrinks and overlaps as the
map grows). It also never delivered on "limited information about your
surroundings" from earlier in this session — it was always the whole
region, just shrunk down, not actually scoped to nearby rooms.
Rewritten (`localMapNodes()` + a new `renderMinimap()`) to compute a
genuine local neighborhood — BFS 2 steps out from the player's actual
room via real exits — and lay out only that subset, so box size no
longer degrades as the map grows, regardless of total region size. The
overall discovered/total count is still shown in the header for
big-picture progress; only the visual grid itself is now local. A
regression test was added confirming the local neighborhood stays small
and constant regardless of how much of the map has been explored (it
depends only on position, never on exploration progress).

All 8 test files verified clean across 3 consecutive full runs (24/24),
plus real Chromium renders of both the fully-explored Elaris maze
(confirming the shape, both boss branches, and both art districts) and
the fixed minimap widget (confirming legible, properly-sized, correctly
color-coded boxes against the originally-reported broken state).

## Round 31 — the actual chest-movement bug

Earlier rounds treated "chests keep moving" as meta feedback about me
relocating their *room* placement across successive map rebuilds, and
fixed that (down to 2 per region, both off the mandatory path). That
wasn't what this was about — chests were visibly oscillating back and
forth on screen, in real time, like a patrolling enemy.

### Root cause: a CSS animation replacing transform instead of combining it
`.map-chest` centers itself with a base `transform: translate(-50%,
-50%)`. Its glow animation's 50% keyframe set `transform: scale(1.04)` —
in CSS, an animated `transform` **replaces** the property entirely for
that keyframe rather than stacking with the base value. So twice every
2.4-second cycle, the chest lost its centering offset, snapped about half
its own width/height away, then snapped back — a repeating back-and-forth
jump, exactly like a patrol AI.

Verified the exact magnitude directly (isolated CSS test, sampled the
real rendered position across the full animation cycle via Chromium):
the old rule jumped the chest roughly 22px diagonally and back every
cycle; a hand-copied snippet wasn't used for this, since the earlier
chest.x/chest.y investigation showed those values are static — the bug
had to be in rendering, not placement, so the actual injected CSS text
was pulled and tested as-is.

### Fix
Gave `.map-chest` its own dedicated `mapChestGlow` animation that keeps
`translate(-50%, -50%)` chained through every keyframe, so centering
survives the whole cycle. `.loot-chest-graphic` (the reward-screen
chest, which has no base transform to lose) keeps the original shared
`chestGlow` animation unchanged — only the one affected rule was touched.

Re-verified after the fix with the same method: position now stays
within 1px across the full cycle, with only the intended size-pulse
(46→48→46px) remaining.

### Regression test
Added a check against the actual live CSS the game injects (not a
hand-copied snippet, which would defeat the purpose) — confirms
`.map-chest` no longer shares the plain animation and that its own
keyframe keeps the translate chained with the scale.

## Round 32 — crystal chests now require defeating the nearby boss

### New requirement: defeat the boss before the chest opens
An Upgrade Crystal chest sits in the same room as a mini-boss by design,
but you could previously just walk past the fight and loot it. Fixed in
`checkWorldInteractions()`: a crystal-reward chest now checks whether the
room's boss is in `state.bosses` (actually defeated) before allowing
collection — walking into it beforehand shows a toast naming the boss to
beat, with no state change. Elaris's potion chests are unaffected; this
is specifically about crystal rewards, which are the ones placed next to
a boss.

### Verified enemy level display is already complete, not just assumed
Before touching anything, checked directly whether every enemy category
in both regions (regular patrol, elite, mini-boss, main boss, city and
Elaris) actually carries and renders a level: traced real battle starts
down to the actual injected HTML (`<h2>Ember Jackal <span class=
"enemy-level"... >Lv.1</span></h2>`), not just the underlying data. It
was already correct everywhere — no changes needed there; Vespera is the
only region still missing this, same as everything else about it.

### Test coverage
Extended the chest test to cover the actual sequence: walk up before the
fight (blocked, no crystal, not marked collected), defeat the boss for
real (the actual `startBattle`/`playCard`/`finishBattle` flow, not just
flipping a flag), then walk up again (now grants the crystal). Caught
and fixed two of my own mistakes while writing it: used a test-only
finishing card (`__finisher`) before its definition existed yet in file
order, and missed that `checkWorldInteractions()` bails out immediately
while a battle is still open on its reward screen — both found by
running the test and tracing the actual failure, not by assumption.

## Round 33 — enemy level was missing from the world-map label specifically

You were right, and the screenshot pinned it down exactly: the level
display I'd verified earlier only ever covered the **battle screen**'s
`<h2>` — the floating name label that appears over an enemy while
exploring, before you've engaged it, never got the same treatment. Two
genuinely separate pieces of UI, and I'd only checked one.

### Why it couldn't just reuse the battle screen's colored badge
The battle screen's level tag is real HTML (a colored `<span>`). The
world-map label is a CSS `::after{content:attr(data-name)}` pseudo-
element — and `content: attr()` can only render plain text, never HTML,
so the same color-coded span trick doesn't work here. The positioning
for this label is also split across three cascading theme-specific CSS
rules I didn't fully trust myself to restructure safely in one pass.
Given the choice between a bigger, riskier CSS rework for color-coding
here too, or a small, safe fix that reliably shows the number, I took the
safe one: the level is now appended as plain text directly into the
label string itself (`'Ember Jackal · Lv.1'`), in both live code paths
that build it — `renderWorld()` (expansion.js, your current room) and
`appendPatrols()` (combined-rooms.js, other cells of a joined district).
The dead copy in index.html's unused base `renderWorld()` got the same
treatment for consistency, though it's never actually called.

### Verified against your exact screenshot
Computed the label directly through the real engine for the same enemy
and room from your screenshot and confirmed it now reads "Ember Jackal ·
Lv.1" — not just that a level field exists somewhere, but the literal
string that will render. Added a regression test checking this
specifically, separate from the existing battle-screen level test.

## Round 34 — battle screen condensed so cards are always visible

A full redesign of the battle screen's top info area, aimed specifically
at small screens: previously a separate toolbar plus two tall full-width
stat panels, pushing the hand of cards down far enough that it could
require scrolling before seeing a single card.

### The new layout
One compact block directly above the hand: a slim Turn/Energy/Level/
Character row, then the player and enemy side by side (not stacked),
each with a name, a health bar with the HP numbers overlaid directly on
the bar itself (saves a whole line versus writing them separately), and
compact inline tags for Block/Armor/Guard — full explanations moved to
hover tooltips instead of permanent paragraphs. The enemy's current and
next attack sit in a single intent bar right below. Player health is
green, enemy health is red, confirmed programmatically (not just by eye)
with an RGB-channel check on the actual CSS values.

### A second space-eater found only by testing in a real browser
The mock-based Node test harness doesn't track DOM built via
`appendChild`/`prepend`, so initial verification missed a whole separate
panel: `.combat-tools`, prepended above everything else, which
unconditionally showed "Enemy element: Neutral · Freeze 0 · Burn 0
turns · Poison 0" — every single battle, even when literally nothing
there was active. Caught by actually loading the real game in Chromium
and measuring where the cards landed, not by trusting the mock's
approximation. Fixed to only render when something is genuinely relevant
(a real element, an active status effect, or an available talent
ability), and dropped a one-time "Elaris enemies are tougher" tip that
didn't need repeating every battle.

### What this took to get right, not just change
- A first attempt at ellipsis-truncating long enemy names didn't work —
  diagnosed as a classic flexbox gotcha (flex children need explicit
  `min-width:0` before `overflow:hidden`/`text-overflow:ellipsis` can
  actually engage) and fixed properly rather than papering over it.
- Restructured the header layout a second time after confirming the
  first version cramped names and HP onto one line badly enough to lose
  the name entirely on narrow screens — moved HP onto the bar itself
  instead, giving the name its own full-width line.
- Preserved every class name (`.intent`, `.battle-footer>.muted`,
  `#hand`) that `encounter-depth.js` depends on finding via
  `querySelector` after this HTML renders — confirmed this specifically
  still works with a real Chromium `querySelector` call, since the Node
  test mock can't simulate that lookup and a false pass there wouldn't
  mean much.
- Verified a regular (non-elite, non-boss) enemy name displays in full
  at the target small viewport, and that a worst-case long name (a boss
  with the Elite prefix) degrades gracefully to an ellipsis rather than
  breaking the layout.
- Measured, not guessed: at a real 390×700 mobile viewport, cards now
  start at y=261px (previously well below the fold with the old two-
  panel layout) — confirmed directly in Chromium, not estimated.

All 8 test files pass across 3 consecutive full runs, plus a new
regression test covering the condensed structure, the color-coding, and
that every downstream injection point survived the redesign.

## Round 35 — Mirror Array (new capstone talent) and a WoW Classic-style talent tree

### Mirror Array: clone a card into your deck for the encounter
A genuinely new mechanic, not a reskin of the existing Echo Protocol
(which just replays a card — this adds a real temporary copy to your
draw pile). Implemented as a per-card button on each card in hand, same
established pattern as the existing Boost/Retain abilities, so you
choose exactly which card to clone. The clone is deliberately never
soulbound and never counts toward permanent card mastery (it isn't a
real owned card, just a battle-scoped duplicate) — and because it only
lives inside `state.battle`, it vanishes automatically the instant the
encounter ends, no special cleanup needed.

Sits at a brand-new **tier 4**, the true end of the Resolve branch,
gated behind **Echo Protocol itself** (not just a point threshold) —
matching how WoW's own capstone talents work: you need the specific
talent before it, not just enough points spent some other way.

### Talent tree: redesigned to read as a real tree, not a scrolling list
Replaced the single-column stack of wide text cards with rows of compact
icon nodes connected by lines:
- Nodes grouped into **tier rows** (multiple nodes per row wherever the
  tree actually branches), instead of one flat vertical list.
- **Connector lines** between every talent and its prerequisite, gold
  when unlocked and dashed gray when not — computed from each node's
  real rendered position (reusing the exploration map's proven
  connector-line technique) rather than hand-tuned coordinates, so it
  handles branching and even a same-tier dependency (Disruption's
  Overload → Capacitor) without special-casing.
- Full name and description moved into a **hover tooltip** (gold title,
  description, current rank, status) instead of permanently-visible
  text — the piece that actually makes a compact icon grid readable.
- Kept the game's existing dark sci-fi palette (gold/amber already used
  elsewhere for emphasis) rather than a literal parchment reskin, so it
  reads as *this game's* talent tree in WoW's layout, not a mismatched
  genre swap.

### A real bug caught before it shipped
First visual verification showed Mirror Array completely missing from
the rendered tree. Traced to the test environment using a stale copy of
`expansion.js` left over from an earlier task — not a game bug, but
worth noting since trusting that render without digging in would have
been a false pass.

All 8 test files verified clean across 3 consecutive full runs, with
dedicated coverage for both the new talent's data (tier, requirement,
point threshold, the actual clone-and-expire gameplay sequence) and the
new rendering (tier-rows present, tooltip markup carries the real
name/description, old always-visible text blocks gone, the connector
function runs safely with no real DOM to measure). Verified visually
with real Chromium renders, including an actual hover-triggered tooltip
on the new talent.

## Round 36 — card size made a true fixed constant

The original "card size changed" report turned out to be a browser-
caching artifact on your end (confirmed gone in a fresh incognito
session), not a real bug — but along the way you asked for something
concrete and worth keeping regardless: cards should have one fixed size
that never shrinks on narrow screens, while everything else (HUD,
minimap, etc.) keeps adapting as it already did.

### What changed
Measured your reference screenshot directly (a pixel grid overlaid on
the actual image) rather than estimating: cards there render at ~218px
wide. `.card`/`.card-wrap` now use that as a true fixed width (up from
174px), and the old mobile-breakpoint override that scaled cards via
`calc(50vw - 31px)` on narrow screens was removed entirely — card size
no longer varies with viewport width at all. Confirmed directly in
Chromium at both a narrow (400px) and wide (900px) viewport: card width
measured identically (218px) at both, while the HUD still shrinks on the
narrow one exactly as before. Only the card itself was pinned.

### A real, unrelated flaky test found and fixed along the way
While verifying this, a pre-existing test (Round 33's world-map label
check) turned up genuinely flaky under repeated stress-testing — it
assumed the first patrol spawn would never roll Elite, which isn't true,
occasionally producing "★ ELITE · Ember Jackal · Lv.1" instead of the
expected plain string. Fixed with an explicit non-elite filter plus a
retry-across-seeds loop (consistent with how this exact class of bug was
handled in earlier rounds), confirmed with 20 consecutive stress-test
runs, zero failures.

One honest note: while fixing that flaky test, a regex typo
(double-escaped backslash) slipped into my own edit and broke the suite
outright for a bit. Caught and fixed before shipping — all 8 files now
verified clean across 4 consecutive full runs (32/32).

## Round 37 — card data decoupled for compendium.html, with the gap actually closed

Gemini (building a separate `compendium.html` page) asked for `defs`
(card definitions) to be extracted from `index.html` into its own file so
an external page could read it. The core idea was sound, but Gemini's
specific instructions didn't match this repo and had a bug baked in that
would've made the whole thing silently fail.

### What was wrong with the request as given
- Asked for `cards.js` at the repository root — every other JS module in
  this project lives under `assets/`. Put it at `assets/cards.js` instead
  and pointed `compendium.html` there.
- `compendium.html` also referenced a `game.js` that doesn't exist
  anywhere (the game's logic lives inline in `index.html` itself, which
  is exactly why the data needed splitting out — the logic can't be),
  and root-level `expansion.js`/`encounter-depth.js` that are actually
  under `assets/`. Fixed all three paths.

### The bug that would have made this not work at all
`const defs = {...}` at the top of a script creates a plain global
*identifier* (`defs` works fine from anywhere in that same document,
which is why `index.html` itself was never the problem) — but it does
**not** create a `window.defs` property. `compendium.html`'s own
detection script only ever checked `window.X` names, so no matter what
name got added to that list, it could never have found the data. Fixed
by explicitly mirroring onto `window` in `assets/cards.js` (guarded so
it's a no-op in the test suite, which has no `window` at all), and added
`window.defs` to `compendium.html`'s own check.

### Closing the gap from last round
Also moved `stat()`, `rules()`, and `cardArtPath()` into `assets/cards.js`
alongside `defs`, and rewired `compendium.html` to use them directly
instead of guessing at field names that don't exist on this data (there's
no flat `desc`/`type`/`img` string on a `defs` entry — the real effect
lives in `tiers`, `kind` is the actual type field, and `icon` is a single
glyph, not an image path). Also fixed `compendium.html` converting its
card object to an array via `Object.values()`, which silently threw away
each card's id (the object key) — without the id there's no way to build
the real art path or feed the card back through `rules()`. Verified
directly in a real browser: the compendium page now shows the real
type (Attack/Defense/Skill), the real generated rules text ("Deal 6
damage.", "Gain 5 block."), and the actual card art, not a placeholder.

### Verified both ends independently
The test harness only ever extracted `index.html`'s *inline* `<script>`
content — it had no way to know about an externally-sourced `<script
src>` file, so without updating it, moving `defs` out would have broken
all 8 test files silently. Fixed alongside the refactor, not as an
afterthought. Confirmed the real game still plays correctly post-move
(a card play actually resolves damage, `cardArtPath`/`rules` return
identical output to before) and confirmed the compendium page separately,
both via real Chromium renders, not just test-mode checks. 24/24 test
runs clean across 3 full passes.

## Round 38 — card size reverted, per explicit request

Round 36's fixed 218px card size (and removal of the mobile-responsive
scaling) read as too big in practice. Rolled all of it back:
`.card`/`.card-wrap` are 174px again, and the `calc(50vw - 31px)` mobile
override (145px floor) is restored, so cards once again scale with
viewport width exactly as they did before Round 36. Removed the
regression test that had specifically locked in the 218px behavior, since
it was asserting a decision that's now reversed — a prior, already-
understood state doesn't need new coverage of its own. Verified directly:
card renders at 174px again, and all 8 test files pass clean across 3
full runs.

## Round 39 — world rebalance, Vespera rebuilt, unique mini-boss cards

**Balance in one place.** Every enemy-strength setting now lives in the
`BALANCE` block at the top of `assets/expansion.js` (per-world level growth,
world multipliers, elite and boss modifiers, heavy and charged-strike
multipliers, per-boss health). `enemyStats()` is the single source of truth
for an enemy's health and attack, used by battles and by `compendium.html`.

- Removed double scaling (Elaris/Vespera multipliers stacked on rising levels).
- Boss heavy hits capped at 1.3x and boss charged strikes at 1.5x, so a single
  hit no longer decides a boss fight.
- Tuned with `tests/balance-sim.cjs` (real engine, talent-using bot, 4 builds
  x 2 play styles, player level = enemy level). At that fair-fight level a
  typical build beats every final boss ~39% of the time (Thorn Warden, Bloom
  Tyrant, Tempest Colossus) and every mini-boss ~50%; overall about 5-10
  points harder than the previous pass.

**Vespera rebuilt to the city's scale.** 42 rooms (was 4), 8 zones at levels
19-26, generated from a hand-designed maze graph (45 links, 4 loops, all rooms
reachable). Stormglass Reach (start) is unchanged, so existing Vespera saves
load; the parked Promenade and Foundry art became the Prism Bazaar and
Stormforge Foundry districts. Eight storm-touched enemy types (recolored
borrowed sprites), two mini-bosses on side branches with crystal chests (Arc
Sentinel, Lv 21; Resonant Phantom, Lv 25) and a final boss at the far end (the
Tempest Colossus, Lv 27, shifting water/air every 4 turns). Storm visuals:
tinted ground, rain, lightning flashes (disabled under reduced motion).
Element-shifting is now generic (`enemies[id].shift`), no longer Bloom-only.

**Unique mini-boss cards.** Each of the six mini-bosses drops its own card the
first time it is beaten: Soulbound 25% of the time, otherwise the same card
Impermanent. Lunar Edict, Neon Covenant (moved from always-Soulbound to this
rule), Tidebound Aegis, Sovereign Gale, Arc Bulwark, Phantom Resonance. New
card art from `tools/generate_unique_card_art.py` (pixel-art stand-ins; drop
in hand-made art under the same filenames to replace them).

**Also fixed.** Nine eastern city rooms used undefined districts and froze the
screen; tap/click near a room edge now walks through that exit (phones crop
the side exits off screen); compendium shows all cards with all four levels
and live boss dossiers; "Exhaust." no longer duplicated on lightning cards.

## Round 40 — expanded talent trees

Each tree is roughly twice as deep (5 -> 9 rows) and twice as wide (2-3 -> 4-6
paths): Surge 6 -> 17 talents, Disruption 7 -> 17, Resolve 6 -> 16. Rows
unlock at 0/1/3/5/7/10/13/16/20 points spent in that tree; with 29 points in
total no build can take everything. Existing talent ids, ranks and
prerequisites are unchanged (only their row moved), so saved builds stay valid.
Full-clear costs stay within 4 points of each other (36/34/32).

- Surge: Boost & Overdrive · Critical strikes (Lethal Focus, Adrenaline Loop,
  Executioner) · Elemental (Attunement, Kindling, Exploit Weakness,
  Stormcaller) · Momentum combos (Momentum, Flurry) · Armor breaking
  (Sunder, Shatterpoint).
- Disruption: Weaken & Silence (Suppression Field, Static Silence, Dominion)
  · Draw engine (Foresight, Recycler) · Energy (Surge Battery) · Deck ·
  Counter mastery (Counter Weave, Resonant Rebound, Reflux, Null Field).
- Resolve: Armor/Echo/Mirror · Block & retaliation (Bulwark Doctrine,
  Retaliation Coil, Fortress Protocol, Unbreakable) · Life steal (Siphon
  Edge, Second Wind, Undying Core) · Retained-card tempo (Preparation, Total
  Recall, Steady Mind).

Effects live in `assets/talent-matrix.js` and hook the engine through
`cardEffect()` hooks plus wrappers on playCard/endTurn/enemyPlan/startBattle/
loseBattle/stat. `tests/talent-matrix.test.cjs` checks every new talent with
exact numbers. One tree shows at a time on every screen (tabs show points
spent; path chips under each tree); wide trees scroll sideways on phones.

Balance: 16 builds (4 original + 4 per tree, one per new path) simulated
across all three worlds; new talents tuned over six passes (e.g. Preparation
originally cut a card's cost every turn and pushed builds to 100%). "Typical"
in tests/balance-sim.cjs is now the 16-build average, and every boss's health
was retuned against it: final bosses ~39%, mini-bosses ~50%. Build averages
across all areas: Surge paths 59-68%, Disruption 62-75%, Resolve 78-93%.

Also fixed: deep trees could centre a node on a quarter column, which CSS
grids drop (rounded to the half-column grid); the talent detail panel was
empty when a tab's selected talent belonged to another tree.

## Round 41 — level cap 60

`MAX_PLAYER_LEVEL` is now 60 (was 30). One talent point per level from level 2,
so 59 points at the cap (was 29). XP stops at the cap; save imports accept
levels 1-60. Aetherlink sockets now unlock every 12 levels (1, 12, 24, 36, 48;
was 1, 6, 12, 20, 30), defined once in `AETHERLINK_SOCKET_LEVELS`. Enemy levels
still top out at 27 in Vespera, so levels 28-60 are headroom for future content.

## Testing

```
for f in tests/*.test.cjs; do node "$f"; done
```
All 8 pass. `tests/rebalance.test.cjs` covers armor/pierce math, the revived
enemy types, the Elaris reward-pool fix, the region-scaling increase, full-HP
defeat recovery, the loot chest's exact odds boundaries (0%, 0.99%, 1%,
49.9%, 50% rolls), and that distance-based tiering actually produces only
easy enemies next to the start and only hard ones at the map's edges, that
the empty-chest band grants no card/potion while still naming a thief, that
every talent rank (including the first and last) always does something,
that Overload Surge actually lets a card through with 0 energy exactly once,
that the heavy-hit multiplier scales with distance without regressing
early-map fights, that the combat log now explains an armor reduction in
one readable line instead of two separate ones, that exactly one starter
copy of each card type survives both an import round trip and 100
simulated defeat card-loss rolls while its duplicate stays at risk, that
`cardHTML()` references the correct per-card-per-level art path with a
working glyph fallback, that all 22 cards × 4 levels (88 files) actually
exist on disk, that the mastery bar's `display:block` fix is present in
the CSS source, that `.art img` stacks above `.art-glyph` so the fallback
icon can't overlay loaded art, and that the animated foil sweep is gone
while the static corner-gem accents remain (the Node/VM harness can't run
real layout or paint order, so these check the CSS rules directly — the
actual visual fixes were verified with real Chromium renders during
development), that a 14-damage hit into 4 Block correctly nets 10 damage in
one combined log line, that the enemy panel shows Block before the card
consuming it is even played, and that "Enemy Block 0" no longer prints as
status-line noise, that Soulbound cards override the rules-box color to
a purple tone rather than reusing the tan default, that the new loot chest
odds land in the right bands (including the new 4% Upgrade Crystal band)
and actually increment the persistent `materials()` count, that the city
map has exactly 6 hidden chests (2 granting crystals, 4 unchanged potion
caches) with Elaris untouched at 3, that walking to a new crystal chest
grants a crystal and not a potion, and that both chest-rendering call sites
use the real loot-chest artwork instead of the old glyph, that a real
4-cell joined area renders meaningfully bigger than a single room on both
map screens, that unjoined single-room sizes are deterministically varied
rather than uniform, that locked relic-gated routes are correctly flagged,
that room-type tags identify the right rooms, that the completion
percentage is sane and reaches exactly 100% once everything is found, and
that a locked-route hint never appears on a room the player hasn't visited
yet, and (Round 18) verified with a real Chromium render that the now-
square art container crops cleanly with object-fit:cover and the rest of
the card still lays out correctly beneath it. Round 20 replaced the
find-a-matching-room test helper with one that retries across fresh seeds
instead of trusting a single random roll (stress-tested at 50/50 clean
runs of the file plus 5 full 8-file suite runs with no recurrence of the
crash it used to cause), and fixed two assertions still checking the old
flat card-art filename format after the level-folder reorg. Round 21
verified the 4 new rooms are fully connected and walkable (the existing
generated-room-routes sweep), confirmed `regionMaxDistance()` now reflects
the real graph instead of a stale constant, and re-verified (not just
bumped) the 3 pre-existing threshold assertions that correctly shifted as
a result. Round 22 verified every 1-2-patrol room's spawn sectors are
genuinely clear of the measured ~118px entry-danger zone, and that the
documented rare 3-patrol exception still resolves without crashing across
a 7-seed x 2-region sweep. Round 22 part 2 verified all 4 mini-bosses
spawn at their correct designated rooms with their element intact, get the
real telegraphed elemental pattern (not a plain attack), guarantee exactly
1 Upgrade Crystal each on defeat, and — the one that actually mattered —
never once spawn as an ordinary random patrol across a 15-seed sweep.
Round 23 verified the hidden chest position is walkable in every room of
both regions, that Block is confirmed inactive during the very turn that
telegraphs it and active starting the next, that a simulated old-format
save with zero starter protection comes back from load() with exactly one
protected copy of each starter type, and that a mini-boss kill grants
exactly 1 Upgrade Crystal — never 2 — across 60 different seeds. Round 24
verified the new map canvas replaces the CSS-grid system entirely (no more
grid-column positioning), that rooms use real percentage-based spacing and
an organic asymmetric border-radius with per-room rotation, that a
connector-line SVG layer with real and stub links is present, that
per-room shapes are stable across repeated calls, and that an unvisited
area's real name never appears in the map HTML before it's been found —
plus real Chromium renders of a multi-room city cluster, a fresh single-
room game, and an Elaris map, iterated against each screenshot until the
badge/spacing/overflow issues those renders caught were actually fixed.
Round 25 verified the map still sizes rooms by real footprint as plain
rectangles (no organic radius/rotation remaining) with spacing and
connector lines intact, and that all 6 bosses now have genuinely distinct
move sequences — including confirming the two same-element boss pairs
don't just share a reskinned template. Round 26 verified all 8 test files
pass against the rebuilt city graph, with every affected threshold
recalculated (not just re-keyed) against the new topology's real values,
plus a real Chromium render of the fully-explored city confirming the
spine reads left to right with both branches visibly diverging and
reconverging into the final district. Round 26 part 2 verified all 8 test
files pass against the rebuilt Elaris graph, confirmed the same flaky-
random-roll class of bug from Round 20 was genuinely reproducing (2/5
runs) before fixing it the same way (0/8 after), and a real Chromium
render of the fully-explored Elaris map confirming the same spine-plus-
branches structure as City. Round 27 part 1 verified every boss room (mini
or main, both regions) spawns exactly the boss and nothing else, that no
chest sits on either region's mandatory spine, and confirmed with a real
Chromium render that connector lines are genuinely straight between
cardinally-aligned rooms.

## Round 42 — Card Mastery doubling

- Soulbound cards now need 50 uses for Level 1, 100 for Level 2 and 200 for Level 3 (plus 1 Upgrade Crystal each). Impermanent cards still auto-upgrade every 100 uses.
- Battle hand, deck workshop (Ready filter, upgrade button, tooltips) and save import all use the per-level requirement.
- New test: tests/mastery-doubling.test.cjs.

## Round 43 — Regular enemies 10% tougher

- Every regular and elite enemy in all three worlds has 10% more health (`BALANCE.normalHp`). Mini-bosses and final bosses are unchanged.
- Simulated (balance-sim, 30 fights × 16 builds × 2 styles): typical regular-fight win rates fall about 6–8 points; boss and mini-boss win rates identical. Adding +10% attack too was tested and rejected — it compounds to ~21% and drops some city zones below 20%.

## Round 44 — Pitch, Aether, the side deck and enemy afflictions

New file `assets/aether-deck.js` (+ `assets/aether-deck.css`), loaded after talent-matrix.js. It wraps enemyPlan, endTurn, playCard, cardEffect, startBattle, winBattle, renderBattle, showDeck, newGame, restoreGame and validateImport.

**Pitch & Aether.** Every hand card has a *Pitch* toggle. When you end the turn, marked cards burn away for the rest of the encounter (exhausted) and give Aether = energy cost + 1 (0-cost 1, 1-cost 2, 2-cost 3). Aether carries between turns (max 8); every encounter starts with 2, so one pitched card buys the first draw and later draws take a couple. At least 4 cards must stay cycling, and the retained card can't be pitched.

**Side deck.** A second, player-built deck (up to 6 cards, 2 copies each) managed in the Deck Workshop. Spend 4 Aether to look at its top 2 cards and keep one (the other goes to the bottom). Up to 2 side cards wait in their own row until played; they cost their own energy. New journeys and old saves get Purifying Light, Aegis Ward and Dispel Lance. Drops: 12% from regular enemies, 35% from elites, guaranteed from every boss (final bosses may drop Stasis Field). Pool by world: city tier (Purifying Light, Dispel Lance, Aegis Ward, Null Anchor, Verdant Restore), Elaris adds Grounding Rod and Mirror Sigil, Vespera adds Phase Veil and Aether Overflow.

| Side card | Cost | Effect |
|---|---|---|
| Purifying Light | 0 | Cleanse all debuffs and purge Static; undo this turn's Shackle / Fog |
| Dispel Lance | 0 | Strip Empower and Barrier, 4/7/10 piercing damage by world |
| Aegis Ward | 0 | 4 + level/2 Block; Rend can't cut it this turn |
| Null Anchor | 1 | Prevent the next affliction, whatever it is |
| Verdant Restore | 0 | Heal 5 + level/3, cleanse Bleed |
| Grounding Rod | 0 | Arm a counter for the enemy's current element |
| Mirror Sigil | 1 | Next damaging action: you take half, enemy takes all of it |
| Phase Veil | 1 | Negate all damage of the next damaging action |
| Aether Overflow | 0 | +1 energy, draw 1, +1 Aether |
| Stasis Field | 2 | Enemy skips its next action (final-boss drop) |

**Afflictions.** Riders on enemy actions, telegraphed on the intent panel for this turn and next, each with the side cards that answer it. Hexes: Lacerate (Bleed 2/3/4, stacks to double, never below 1 HP), Enfeeble (Frail: −25% card damage for 2 turns), Shackle (−1 energy), Mind Fog (draw 1 fewer), Static Flood (unplayable Static cards; pitch for 1 Aether), Empower (+2/3/4 attack, stacks once), Aether Barrier (5/10/16, refreshes). Strikes: Rend (cuts half your Block), Crushing Blow (+30%), Siphon (enemy heals the damage), Barrage (3 hits at 45%, Block and Armor per hit). Regular enemies carry one, mini-bosses two, final bosses three; they land every 3rd turn (elites and enraged final bosses every 2nd). A regular enemy's strike affliction lands on its plain attacks (turns 4, 7 …) instead of stacking onto a heavy hit; a boss strike affliction scheduled on a guard/charge turn carries to its next attack.

**Balance.** Simulated with the bot taught to pitch, draw and play side cards (`tests/talent-sim.cjs`; `NO_SIDE=1` turns that off). Typical-build win rates vs Round 43 (30 fights × 16 builds × 2 styles, fair-fight levels): city regulars Lv3 93→66%, Lv7 89→69%, Lv8 41→22% (Crown Observer uses Mind Fog — Shackle there measured 10%); Elaris regulars down 5–17 points; Vespera regulars down 2–20, except Lv26 79→31% (Thunder Mauler's Rend). Mini-bosses: Lunar 47%, Crown Sentinel 42%, Tidebound 49%, Gale 46%, Arc 38%, Resonant 37%. Final bosses: Thorn Warden 31%, Bloom Tyrant 29%, Tempest Colossus 33%. Boss health was retuned with every affliction active so a typical build wins about 40% against mini-bosses and 28% against final bosses (was ~50% / ~39%): perEnemy hp moonKnight .6, crownSentinel .69, thornWarden .64, tidewardenElaris .8, bloomTyrant .46, arcSentinel .64, resonantPhantom .96, stormTyrant .45 (galeSovereign unchanged). balance-sim targets now zone 30–100, mini 34–50, boss 22–36.

Also: compendium gains a Side Deck section, per-enemy affliction notes (with answers) and new attack-guide entries; side-card and Static art via `tools/generate_side_card_art.py`; new `tests/aether-deck.test.cjs` covers pitching, Aether, draws, all 11 afflictions and schedules, all 10 side cards, drops, deck rules and save migration; `tests/trace-fight.cjs` prints one fight's log for debugging.

## Round 45 — Two-bubble enemy intent

- The enemy intent panel is now two bubbles: a rose one for **when you end this turn** and a blue one for **the turn after**. Each shows the action, its damage (or "no attack", "3 × N" for Barrage, "frozen", "negated by Phase Veil"), a counter-window marker, and its own affliction with the answers. Side by side on desktop, stacked on phones.

## Round 46 — Static must be cleansed

- Static junk cards can no longer be pitched for Aether. Each one in your hand has a **Cleanse · 2 ✦** button that spends 2 Aether to remove it for the rest of the encounter; Purifying Light still purges every Static at once, and Null Anchor still prevents Static Flood. Card text, telegraph answers and the compendium say so.
- The simulation bot cleanses Static when it has the Aether. Test coverage: Static can't be pitched, cleansing needs 2 Aether, removes the card from every pile and spends the Aether.

## Round 47 — Readable battle HUD

- New `assets/battle-hud.js` + `assets/battle-hud.css` (visual only; restyles what renderBattle draws). Encounter text scales with the window (`clamp(14px, 1.35vw, 19px)`), so it grows on big screens and stays legible on phones, where the two combatants now stack.
- Health: tall rounded bars with a gloss highlight, large bold numbers, a heart icon for you and a fanged skull for the enemy. Your bar turns green → amber (≤50%) → pulsing red (≤25%).
- Energy: a gold pill with a lightning bolt and one glowing orb per point (empty sockets for spent energy, blue orbs for bonus energy above your maximum) and a big "2/3" count.
- Armor: a steel shield with a gold rim and the number on it. Block: a glowing cyan crystal (orange for enemy Block).
- Intent bubbles, Aether row, combat log and hand title also scale up.

## Round 48 — Intent labels

- The two intent bubbles are now labelled "Enemy move next turn:" (rose) and "Enemy move the turn after:" (blue), in normal case and a little larger.

## Round 49 — Card variety, card choice, energy → Aether, faster city

New file `assets/card-variety.js` (loaded after aether-deck.js); art from `tools/generate_variety_card_art.py`; tests in `tests/card-variety.test.cjs`.

- **Choose your card reward.** A loot chest that holds a card now offers three different cards from the current world's pool; take one or leave them all ("Leave them"). Pools: city 11 cards, Elaris 13, Vespera 13 (Vespera finally has its own).
- **15 new cards, 5 per world, 4 levels each:**
  - City: Arc Jab (0: 3 dmg, +1 Aether), Bulwark Bash (1: damage = your Block), Overclock (0: +1 energy, exhaust; pitches for 3 Aether), Static Shield (1: 6 Block, cleanse 1 debuff), Breach Spike (1: 5 dmg, enemy −2 Armor for the fight).
  - Elaris: Thornlash (1: 4 dmg, Poison 3, doubled if already poisoned), Wildfire (2: 8 dmg, Burn 3 or double an existing Burn, max 10), Rootbind (1: 5 Block, next enemy attack −4), Tidecall (1: draw 2, +1 card next turn), Verdant Pact (0: heal 4, +1 Aether, exhaust).
  - Vespera: Chain Lightning (2: 5 dmg × 3, Armor per hit), Storm Battery (1: +2 Aether, draw 1), Mirrorguard (2: 10 Block, reflect half of what Block stops), Tempest Surge (X: 7 dmg per energy spent), Prism Lance (2: 12 piercing, ignores Barrier).
- **Unspent energy → Aether.** Ending a turn with energy left gives 1 Aether. City side-deck use went from ~0–0.3 to ~0.7–1.5 plays per fight in simulation.
- **Faster early city.** City regular enemies' extra health eased from ×1.1 to ×0.95. Simulated level-3 city fights: ~23 → ~17 turns; level-7: ~12.5 → ~10.
- **Balance.** The simulator's decks now include the new cards a player would pick (BASIC_DECKS=1 restores the old decks), and the bot understands X-cost and multi-hit cards. Boss health retuned so a typical build still wins ~40% vs mini-bosses and ~28% vs final bosses: moonKnight .73, crownSentinel .72, thornWarden .95, tidewardenElaris 1.4, galeSovereign .79, bloomTyrant .77, arcSentinel .72, resonantPhantom .82, stormTyrant .46. Final typical win rates: Lunar 38%, Crown Sentinel 38%, Thorn Warden 27%, Tidebound 45%, Gale 44%, Bloom Tyrant 25%, Arc 41%, Resonant 40%, Tempest Colossus 32%. Regular fights mostly 65–100%; the last Vespera zone (Lv 26) is the hardest at 27%.

## Round 50 — Exploration: points of interest and the Wandering Merchant

New file `assets/exploration.js` (loaded after combined-rooms.js); tests in `tests/exploration.test.cjs`.

- **Points of interest.** About a third (36%) of ordinary rooms in each world (never the start, a boss room or a chest room) get one, placed from the journey seed on a reachable spot at least 150px from patrol homes. Each world has five lore finds plus at least one of each other kind:
  - ⛩ **Aether Shrine** — choose 1 of 3 blessings for your next fight: Ward of Glass (6 + level/2 opening Block), Surge Rite (+1 energy, +1 card on turn 1), Aether Well (+3 Aether), Keen Edge (+3 damage on every attack), Vigil (heal 30% after the win).
  - 🔥 **Campfire** — rest for 35% max HP, or train an active card for +15 mastery uses.
  - ⌨/◈/ϟ **Lore** (Data Terminal / Whispering Stone / Storm Glyph) — five short story fragments per world, +2 Shards each; reading all five gives +15 Shards and a side card.
  - ⬙ **Supply Cache** — 3–6 Shards, 25% chance of a potion.
  - ⚠ **Sealed Cache** — optional risk: 50% +9 Shards, 50% lose 15% max HP (never below 1).
  Each is single-use; walking onto it opens it (step away to reopen). Used ones dim. The map tags rooms with their point of interest and shows found/used counts and lore progress.
- **Shards** (new currency, shown in the HUD): 1–2 per regular win, 3 per elite, 6 per mini-boss, 10 per final boss.
- **Wandering Merchant** 🛒 — sets up in a random ordinary room, with a new room and stock each time you enter a world or are defeated. Three wares from: side-deck card (10), healing potion (5), card bundle (choose 1 of 3, 8), Upgrade Crystal (25), bottled blessing (4); always includes a side card. Each sells once.
- Saves: `shards`, `blessing`, `poi` are validated on import; older saves start with empty exploration data.

## Round 51 — Smoother start in Elaris

Problem (simulated, all 16 builds, player level = enemy level, arriving with the city deck): Elaris Lv 10 regulars won 42%, Lv 11 35%, Lv 12 36%; Drowned Heron 4–9% at Lv 11–12, Storm Moth 22–27%.

- **Entry ramp** (`BALANCE.entryRamp.elaris`): regular and elite enemies (never bosses) at Lv 10/11/12/13 have ×0.90/0.88/0.90/0.95 health and −1/−1/−1/0 attack, so difficulty climbs from the portal instead of jumping.
- **Drowned Heron** health ×0.85 and **Storm Moth** ×0.9 (the two worst early fights).
- **Elaris attunement:** arriving from the city for the first time offers a choice of 1 of 3 Elaris cards (Cinder Lance, Venom Bloom, Gale Cut, Thornlash, Wildfire, Rootbind, Tidecall, Verdant Pact); it joins the active deck if there's room.
- Result with the city deck: Lv 10 **78%**, Lv 11 **66%**, Lv 12 **65%** (Heron 81/59/53%, Moth 61/54/61%). With an Elaris deck after a few rewards: 95/89/88%, then Lv 13 ~70%+. Bosses unchanged.

## Round 52 — Store rules

- The Wandering Merchant no longer sells Upgrade Crystals, and never sells Soulbound cards: card bundles and upgraded cards are always Impermanent.
- New wares: **Upgraded card** (12 Shards — choose 1 of 3 Impermanent cards from this world at level 1, level 2 in Vespera) and **Card upgrade pack** (15 Shards — raise one of your Impermanent cards by a level; mastery starts fresh; can't be bought if you have none to upgrade).
- Every stock is a side card + a card upgrade (upgraded card or pack) + one of potion / card bundle / blessing.
- Every world always has a store: if no ordinary room is free, the merchant sets up in the safe start room. The map now names the area the merchant is in.

## Round 53 — Drop rates

- Loot chests: a card choice is now the most common outcome at **55%** (was 35.5%). Potions 25% (was 35.5%), empty 15% (was 24%); Soulbound jackpot 1% and Upgrade Crystal 4% unchanged.
- Side-deck card drops: **5%** from regular and elite enemies (was 12% / 35%). Bosses still always drop one, lore sets pay one, and the merchant always stocks one.

## Round 54 — Card choice at 40%

- Loot chests: card choice **40%**, potion 35%, empty 20%, Upgrade Crystal 4%, Soulbound 1%. (Side-card drops stay at 5% from regular and elite enemies.)

## Round 55 — Show the unspent-energy Aether

- The unspent-energy rule (Round 49: end a turn with energy left → +1 Aether) was working but invisible until after the turn. The Aether row now counts it in the pending pips and says "+N at end of turn (incl. +1 from unspent energy)"; with nothing pending it reads "Pitch cards or end the turn with energy left to gain Aether".

## Round 56 — Stacked copies in the Deck Workshop

- Copies of the same card at the same level and ownership (Soulbound or Impermanent) now show as one tile with a gold ×N badge and "k of N copies in deck". Buttons work on one copy at a time: Add a copy / Remove a copy / Upgrade a copy / Destroy a copy (destroys the least-used copy not in your deck first). The tile shows the most-used copy's mastery (or a copy that's ready to upgrade).
- The active-deck list stacks the same way ("Sundering Arc · Lv 0 ×2").
- Soulbound and Impermanent copies stay separate stacks because one can be lost and the other can't; different levels stay separate too.

## Round 57 — Weaken button

- The Weaken ability is now a large glowing magenta button with a cracked-blade icon, "WEAKEN" and "Enemy attack −N · once per fight", pulsing while available and lifting on hover. After use it turns into a dimmed "WEAKENED · Enemy attack −N" plate, and the enemy gets a "▼ −N attack" chip. Visual only (battle-hud.js / battle-hud.css).

## Round 58 — View the side deck any time

- The Aether row has a **▾ View side deck** toggle that expands the cards still left in your side deck for this encounter, sorted by name so the draw order stays hidden. They are shown dimmed and can't be played or taken from there. A note says how many are left and whether you have the 4 Aether needed to draw ("You need 4 Aether to draw — you have 2."). Drawing still only happens through the Side deck button, which stays disabled until you have enough Aether.

## Round 59 — The map only shows what you've seen

- Room tags (Boss, Relic, Chest, Crystal, points of interest, the merchant) appear only for areas you have visited; an unexplored area is never tagged.
- The map footer no longer reveals totals: "N areas explored · X hidden chests found · Y relics claimed", and "Points of interest found: N" (with lore read and Shards). The merchant's location is listed only once you've seen its area. (This replaces Round 52's always-named merchant.)

## Round 60 — Upgrade Crystal pickup image

- New `assets/pickups.js`. Every Upgrade Crystal you receive now shows the up-arrow crystal from `assets/items/upgrade-crystals.png` (popping in, then floating) with "You now have N":
  - in the victory screen for loot-chest crystals and the guaranteed mini-boss crystal (beside any card or side-card reward);
  - in an "Item found" window for hidden crystal chests and the Memory Annex crystal in the world.

## Round 61 — Map without overlaps, doorways to the unknown; campfire clarity

- The exploration map is laid out on fixed-size grid cells (150 × 104 px) instead of squeezing the whole explored area into one fixed box, so room panels never overlap. A large map scrolls, and it opens centred on the room you're in.
- Paths leading to areas you haven't explored end in a small glowing **doorway** marker just outside the room — you can see there's a way through without the map revealing what's beyond it.
- Campfires (already single-use) now say so: "The fire burns out after one use", the toast confirms it burned out, a used campfire reads "The campfire has burned out. Each campfire can be used once — to rest or to train one card", and the buttons ignore repeat clicks.

## Round 62 — Damage-over-time per turn

- Both combatants show a "☠ −N HP / turn" badge whenever damage-over-time is active, with the breakdown underneath: on you, Bleed + Burn + Poison (red); on the enemy, Poison + Burn (green). The total matches what actually ticks at the end of the turn (checked in the browser: −5 on you, −7 on the enemy).

## Round 63 — Signal Amplifier and Deep Interference: +1 per rank

- Signal Amplifier now adds +1 Power Boost per rank (Boost = 1 + rank, up to +6 at rank 5; was +1 at ranks 1/3/5, max +4). Deep Interference adds +1 Weaken per rank (Weaken = 1 + rank, up to −6 enemy attack; was max −4). Talent descriptions updated.
- Simulated effect (20 fights × 16 builds × 2 styles): bosses and mini-bosses about 3–13 points easier (e.g. Thorn Warden 27→35%, Crown Sentinel 38→51%, Arc Sentinel 41→54%, Tempest Colossus 32→41%); regular fights a little easier too. Boss health not retuned.

## Round 64: compact burgundy Weaken, always-visible debuffs

- The Weaken button (and the WEAKENED plate) is half its old size and burgundy instead of purple.
- Both combatants have a **Debuffs** strip that is always visible and shows "None" when nothing is active. It lists every active debuff with a tooltip, plus the total HP lost per turn.
  - You: Bleed, Poison, Burn (turns left), Frail, Shackled, Drained, Exposed, Fogged.
  - Enemy: Poison, Burn (amount and turns), Weakened, Rootbind, Frozen, Silenced.
- The scattered duplicates are gone: the top status line, the intent status text and the loose debuff tags.

## Round 65: Aether is only spent when you play a side card

- Drawing from the side deck is free: look at the top 2 side cards, then take one or put both back on top. Viewing the side deck, opening Character, and drawing never cost Aether.
- Playing a side card is what costs Aether: 4, plus the card's own energy. Side cards show a "4 ✦" badge and are greyed out until you can afford them.
- Unspent energy converts 1:1. Each energy left when you end your turn gives 1 Aether, up to the 8 cap. The Aether preview shows the exact amount.
- Updated the Deck Workshop text, the compendium, the tests, and the simulation bot. Bosses stay in target: Thorn Warden 31%, Bloom Tyrant 30%, Tempest Colossus 34% (SEED=11, 30 runs).

## Round 66: Weaken is a one-shot, tripled

- Weaken (once per encounter) now lowers only the enemy's **next attack**, then wears off. It used to last the rest of the fight.
- Its value is tripled: 3 base, +3 per Deep Interference rank, up to 18. Charge turns, guard turns, Silenced turns and frozen turns don't use it up.
- Updated the button, the "WEAKENED" plate (it shows "WEAKEN USED" once spent), the debuff strip, the talent descriptions and the compendium. Balance was not re-simulated, as requested.

## Round 67: the side deck is always open, 4 Aether minimum

- There's no more draw, choose or put-back step. In every fight, every side card in your side deck is shown and can be played directly, once per encounter.
- Side cards cost Aether only, never energy: 4 plus the card's listed cost, so the minimum is 4. Purifying Light, Dispel Lance, Aegis Ward, Verdant Restore, Grounding Rod and Aether Overflow cost 4. Null Anchor, Mirror Sigil and Phase Veil cost 5. Stasis Field costs 6.
- The cost badge on each side card shows its Aether price. Cards you can't afford are greyed out. The panel can be collapsed with "Hide side deck".
- Updated the Deck Workshop text, the compendium (side cards list their Aether cost), the tests and the simulation bot. Balance was not re-simulated.

## Round 68: Jammer Reserve, extra Weaken charges

- New Disruption talent, **Jammer Reserve**: 2 ranks, needs Deep Interference 3, sits beside Suppression Field. Each rank adds +1 Weaken charge per encounter, for up to 3 charges.
- Only one Weaken is active at a time. When it wears off after the enemy's next attack, the button comes back if you have charges left.
- The Weaken button shows "N of M charges left". The WEAKENED plate shows the charges remaining, and once all charges are spent it reads "All 3 charges spent".
- Weaken now runs through a shared `useWeaken()` function. New talent tests cover the charges, one-at-a-time use, and wearing off. The sim bot can use the extra charges.

## Round 69: the merchant always sells potions and unlimited card upgrades

- Every Wandering Merchant now stocks a side card, **healing potions** and **card upgrades**, plus one more ware (an upgraded card, a card bundle or a blessing).
- **Potions** cost ◇ 4 and never sell out. That's about two regular fights of Shards. A potion heals 5 HP (plus 1 per Recovery Protocol rank), so it's priced to be a cheap top-up.
- **Card upgrades** are unlimited. You pay when you pick the card, and the price depends on the level reached: ◇ 12 to level 1, ◇ 20 to level 2, ◇ 30 to level 3. Taking one card from 0 to 3 costs ◇ 62.
  - Why these prices: in the playthrough, a world paid about 150–180 Shards, roughly 1.5 per regular fight, 3 per elite and 6–10 per boss, and runs ended with 200–600 Shards left over. At these prices a world's income buys about three full card upgrades, or about ten single steps.
- The upgrade screen lists your Impermanent cards with their price, cheapest first. Cards you can't afford are greyed out, and you can buy several in a row. Opening it is free, and "Back to the merchant" returns to the shop.
- Updated the exploration tests and the compendium.

## Round 70: XP by level gap, quiet rooms and waystones, compact side deck

- **Less XP for enemies below your level.** Enemies at or above your level give full XP: 25, elites 40, bosses 50. Each level you are above the enemy takes 20% off (80%, 60%, 40%, 25%), with a 10% floor at five or more levels. The victory screen shows "+N XP" and says when it was reduced. In the playthrough, players left the city at level 20–25 against level 1–9 enemies; now clearing a world no longer outruns it.
- **Quiet rooms with events in Elaris and Vespera.**
  - Three rooms per world have no enemies: Elaris 2,2 / 5,6 / 10,7 and Vespera 2,4 / 6,4 / 10,5.
  - Each holds an event with two choices, three different events per world.
  - Elaris events: Moonlit Spring, Wounded Ranger, Glowing Seedpod and Strangling Vines.
  - Vespera events: Storm Shelter, Humming Conduit, Glass Scavenger and Echoing Prism.
  - The choices cover resting, potions, Shards, risky card upgrades, deck training and blessings. Each event can be used once.
- **Waystone shortcuts.** Each world has a waystone at the landing and its twin mid-world: Elaris at Mistbound Thicket (level 15), Vespera at Glasswind Reach (level 22). The landing stone stays dark until you touch the far one. After that you can travel between them any time, for example to go back to the start and the merchant.
- Lore and the four kinds of points of interest are still guaranteed in every world. The minimum number of points of interest was raised so Elaris still fits all of them.
- **Side deck fix.** In battle the side deck is now a compact row of chips showing each card's icon, name and Aether price, with the full text on hover. Chips you can afford glow and play with one click. "Card details" opens the full cards.
- On phones, the fighters and both enemy-move bubbles now sit side by side, so your hand is visible without scrolling.
- New tests in tests/pacing.test.cjs, and the compendium is updated.

## Round 71: the side deck grows from 2 to 6

- New journeys start with room for **2** side cards: Purifying Light and Aegis Ward are equipped, and Dispel Lance waits in your collection to swap in.
- You gain **+1 slot** for each of these bosses, reaching 6 by late Vespera:
  - Crown Sentinel (city), which takes you to 3
  - Gale Sovereign (Elaris), 4
  - Bloom Tyrant (Elaris), 5
  - Resonant Phantom (Vespera), 6
- When a slot opens, the victory screen says so, and an unequipped side card is equipped into it automatically.
- The Deck Workshop shows "Room for N of 6 cards" and names the boss that opens the next slot. Adding a card beyond the current room explains how to expand it.
- Battles only bring the cards that fit. Older saves with more cards equipped than they have room for are trimmed to fit.
- Updated the tests (aether-deck) and the compendium.

## Round 72: the side deck gets its own column beside your hand

- In battle, the side deck now sits in its own column to the right of your hand instead of in a row above it.
- Side cards are stacked one per row, and the column scrolls up and down. The list is capped at 430px on desktop and 300px on phones.
- The column header shows how many side cards are left and how many you can afford right now. Cards you can't afford are greyed out, and their tooltip says how much Aether they need.
- The Aether bar stays above your hand.
- On phones the column is narrower and its cards are compact: name, Aether price and text, with no art.
- The Round 70 "Card details" toggle is gone. The column always shows the full card text.

## Round 73: Nexus Waypoints, with teleporting from the map

- Every world now has a **Nexus Waypoint** at its start and another in its middle:
  - Neon Aftermath: Afterlight Refuge and Tunnelworks Corridor
  - Elaris: Dawnroot Landing and Mistbound Thicket
  - Vespera: Stormglass Landing and Glasswind Reach
- **Walking into a waypoint's room discovers it.** The start waypoints are discovered as soon as you arrive in a world.
- **Teleporting:** the map has a "Nexus Waypoints" panel listing every waypoint you've discovered, grouped by world. Click one to teleport, including to another world you've already reached. Stepping on a waypoint opens the same list. You can't teleport during a fight.
- Teleporting into another world remembers where you'd been there.
- These replace the Round 70 waystones. Older saves with an attuned waystone get both of that world's waypoints.
- Updated tests/pacing.test.cjs, tests/exploration.test.cjs and the compendium.

## Round 74: click a waypoint on the map to teleport

- On the exploration map, every Nexus Waypoint you've discovered in the current world has a cyan glow and a "⟟ Teleport" badge. Click it, or focus it and press Enter or Space, to teleport there.
- The waypoint you're standing at is labelled "⟟ Waypoint" and can't be clicked. Waypoints you haven't discovered aren't clickable, and nothing on the map teleports during a fight.
- The "Nexus Waypoints" button list under the map stays, for waypoints in other worlds.
- Map room panels now carry a `data-cells` attribute so map features can find their rooms.

## Round 75: playtest fixes

- **Fixed: phantom level-up line on victory screens.** Since Round 70, every potion or empty-chest victory showed "Level N! +0 maximum HP, +0 healing, and +0 talent point(s)" and hid the XP gained. A missing pair of brackets made the level-up line always appear. Victory screens now show "+N XP" (and say when it was reduced) and only mention a level-up when one happens.
- **Fixed: card-choice chests didn't show XP at all.** They now show the same "+N XP" line.
- **Fixed: Elaris and Vespera maps started at "34% complete".** Worlds with no relics counted that part as already done. The percentage now averages only the parts a world actually has.
- **Simulation harness:** fights now start with the progress a player would have by then, meaning bosses already beaten (so side deck room grows) and the side cards picked up along the way. Before this, every simulated fight used a 2-card starter side deck.
  - With that fixed, the Bloom Tyrant comes out at 22%, back in its target range, instead of 9%.
  - Late Vespera is still a little too hard: level 26 regulars 28%, the Arc Sentinel 30%, the Tempest Colossus 21%.
- New regression test in tests/pacing.test.cjs for the victory screen.

## Round 76: build balance, elite rewards, city events, bounties, full-exploration reward

- **Talent builds balanced late game.** Defensive and control talents gave flat amounts that couldn't keep up with Vespera's numbers. Reactive Plating, Bulwark Doctrine, Retaliation Coil, Siphon Edge, Counter Weave, Reflux and Weaken now scale with the world: ×1.3 in Elaris and ×1.6 in Vespera. Simulated with SEED=7, 20 fights per build, comparing the worst build before and after (✓ means the average is now in its target range):

  | Fight | Average win rate | Worst builds before | Worst builds now |
  |---|---|---|---|
  | Vespera level 26 regulars | 28% → 50% ✓ | 0% | 5–25% |
  | Arc Sentinel | 30% → 43% ✓ | 0% | 0–15% |
  | Tempest Colossus | 21% → 33% ✓ | 0% | 0–25% |

  - Resolve builds such as R·Retain went from 10–20% to 80–90%. Elemental is still strongest, but no longer the only build that works.
  - Elaris checked: Bloom Tyrant 33%, Tidebound Warden 45%. The Gale Sovereign came out at 52%, so its health went up from 0.79 to 0.82.
  - The talent descriptions mention the scaling.
- **Elites are worth fighting.** An elite's loot chest always gives a card choice instead of an empty chest or a potion (crystal and Soulbound rolls still win). Elites drop 6 Shards instead of 3.
- **City quiet rooms and events.** Overgrown Alley, Wisplight Row and Corrupted Passage have no enemies. Each holds a city event, three of these four per journey:
  - Abandoned Terminal: hack it for Shards, or train your deck.
  - Street Medic: pay for a heal, or get a free potion.
  - Busted Vending Machine: kick it for potions, or pay for one.
  - Lost Courier: return the parcel for a blessing and Shards, or open it for a chance at a side card.
- **Bounties.** Every fight has one optional bounty, shown as a chip in the top bar that turns green when done or grey and crossed out when missed. Victory screens say whether you earned it. The four bounties:
  - Swift: win within 4 turns (5 for elites, 7 for bosses).
  - Untouched: lose no HP.
  - Self-reliant: play no side card.
  - Overkill: deal 15+ damage with one card.
  - Rewards: +3 Shards, +5 for elites, +8 for bosses.
- **Full exploration reward.** Visiting every room and finding every chest and relic in a world gives +20 Shards and a side card, once per world. The map shows a note with the goal.
- New tests in tests/round76.test.cjs, and the compendium is updated.

## Round 77: Chronospire, the fourth world, and the ⏳ Suspend mechanic

**Suspend** comes from Magic: The Gathering.
- A card marked ⏳ Suspend N can be played normally, or set aside for 0 energy with its own **⏳ Suspend · free** button.
- A suspended card waits in the **⏳ Suspended** tray with a big countdown. The number drops by 1 each time you end your turn.
- At 0 the card plays itself at the start of your turn, for free, with its charged bonus. For example, Temporal Barrage deals 14 + 8 = 22 damage.
- You can have up to 3 suspended cards at once.

Making it clear on screen:
- Every Suspend card has a gold "⏳ SUSPEND N" badge. Its rules text spells out the whole rule, including when it fires and its exact charge.
- The Suspend button says when the card will play itself and what bonus it gets.
- The tray shows each card's countdown, when it fires and its charge. After a card fires, a green banner shows what it did, including the damage.
- **How Suspend works** is a 3-step guide. It opens on arrival in Chronospire and the first time you hold a Suspend card, and the tray's button reopens it any time.
- The combat log also records each suspend and each auto-play.

The new cards (all Impermanent, with art from tools/generate_chrono_card_art.py):
- Temporal Barrage, Suspend 2: 14 damage, charged +8.
- Delayed Bulwark, Suspend 1: 9 Block, charged +6.
- Clockwork Volley, Suspend 2: 3 hits of 4, charged +2 per hit.
- Future Sight, Suspend 1: draw 2, charged +1 card.
- Rewind Mend, Suspend 2: heal 7, charged +6. Exhausts.
- Chrono Spike, Suspend 1: 7 piercing damage, charged +4.
- Accelerate, costs 0: all suspended countdowns drop by 1, and anything that reaches 0 fires immediately.

New enemy affliction:
- ⟲ **Rewind** adds 1 turn to every suspended countdown. If nothing is suspended, you lose 1 Aether instead.
- It can be stopped with Purifying Light or Null Anchor.

**Chronospire**, a clockwork citadel where time is broken:
- **Getting there:** a rift opens in the Eye of the Tempest after you beat the Tempest Colossus.
- **Layout:** 34 rooms, all two-way, at levels 28–36.
- **Enemies:** 8 new regular enemies (Gearhound, Tick Moth, Brass Sentry, Lag Wraith, Hourglass Heron, Pendulum Stag, Rust Wisp, Cog Mauler). They reuse existing sprites, recoloured in brass.
- **Bosses:**
  - The Clockwarden, a mini-boss at level 30.
  - The Paradox Twin, a mini-boss at level 33.
  - The Chronarch, the final boss at level 36. It switches element every 4 turns.
- **Points of interest:**
  - Nexus Waypoints at Chronospire Gate and Hourglass Hall.
  - Three quiet rooms with four new events: Clockmaker's Bench, Paradox Pool, Giant Hourglass and Echoing Corridor.
  - Five Chrono Inscription lore entries, two crystal chests and a merchant.
- **On arrival** you get Temporal Barrage and Chrono Spike, plus the Suspend guide.
- **Other numbers:** talents scale ×1.9 here, and side cards drop from all tiers. Card rewards come from the Suspend cards plus late-game staples.

Balance (simulated with SEED=7, 10–12 fights per build; the bot suspends every Suspend card that costs 2 or more):
- Average win rates: regulars 98% at level 28 and 56% at level 35; mini-bosses 48% and 49%; the Chronarch 30%. All are inside their target ranges.
- If the bot never uses Suspend, level 35 regulars drop to 9% and the Chronarch to 1%, so this world is built around the mechanic.

Fixed along the way:
- Elaris, Vespera and Chronospire enemies were invisible in the small battle portrait, because their sprites had no size there.
- The full-exploration map note read "every room, chest here". It now reads "Find every room and hidden chest in this world".

Tests: tests/chronospire.test.cjs. The sims now cover Chronospire, and NO_SUSPEND=1 turns the bot's Suspend use off.

## Round 78: Diagonal shortcuts in Neon Aftermath and Elaris

- New `assets/diagonals.js`. Wherever the old path bent around a corner
  (A → B → C), A and C now also get a direct diagonal road. The old route still
  works. Neon Aftermath gains 25 shortcuts and Elaris gains 14. Boss rooms and
  the joined districts don't get them.
- Rooms with a diagonal road use the new 8-way roundabout art
  (`assets/environment/diagonal/neon-8way.webp` and `jungle-8way.webp`).
- Walk into a corner along the painted diagonal road to cross, or click or tap
  the gold corner label (↗ ↖ ↘ ↙ plus the room name). You arrive at the
  matching corner of the next room. The exploration map draws the diagonal
  links.
- Enemy levels and room distances are unchanged; they are still measured on the
  original grid.
- The industrial foundry maps are saved in `assets/environment/industrial/` for
  a later world.

## Round 79: Purpose-made roundabout art for Neon Aftermath diagonals

- Each Neon Aftermath diagonal room now shows a painting with **only its open
  corner roads**. There are 12 variants in `assets/environment/diagonal/city/`,
  named by their open corners (e.g. `ne-sw.webp`). They were built by combining
  the quadrants of two matching paintings: one with all four diagonals, one with
  none.
- Collision follows the painting: you walk on the roads, sidewalks and
  roundabout, never on rooftops. The walkable area is a 4-pixel trace stored in
  `diagonals.js` (`DIAG_MASK_SRC`).
- You arrive a few steps in along the diagonal you came from. Hidden chests
  whose usual spot is now inside a building move to the nearest pavement.
- Tests: the diagonal connectivity check now flood-fills from the centre to
  each open corner. The chest walkability check accounts for chest relocation.
- Elaris still uses the earlier jungle art until its matching paintings arrive.
- Removed the unused squashed `neon-8way.webp`.

## Round 80: Purpose-made jungle crossroads for Elaris diagonals

- Elaris diagonal rooms now use the new jungle crossroads paintings. There are 9
  variants in `assets/environment/diagonal/elaris/`, built the same way as the
  city ones: each shows only the paths that are open.
- Collision follows the dirt paths, the stepping stones and the clearing around
  the spring. Moss-covered stone curbs and the planted blocks are solid.
- In painted rooms, the walkable area is exactly the traced paths, with no extra
  body-width margin, because jungle paths are only about 45px wide.
- Reaching the room edge near an open corner now counts as taking that diagonal.
  The painted jungle paths don't always meet the exact corner pixel.
- Arrival points sit clear of the corner zones, so you can't bounce straight
  back. Tap-to-move only steps between grid points when the ground in between
  is open, so it routes around thin wall tips.
- Corner labels always show their direction arrow.
- Tests: an arrival must be walkable and outside any corner zone. Corner
  reachability uses the corner zones.
- Removed the unused `jungle-8way.webp`.

## Round 81: Cleaner exploration map

- Removed the oval door markers on unexplored paths. A short dotted line
  leading off a room now marks a path you haven't taken yet.

## Round 82: The exploration map is a giant city

- New `assets/map-terrain.js`. The map paints each explored room's own ground
  art onto the grid, edge to edge: street blocks, the diagonal roundabouts, the
  joined-district paintings and the jungle clearings. Explored Neon Aftermath
  reads as one continuous city, and Elaris as one jungle.
- Unexplored rooms stay dark (fog of war). Your current room has a gold glow.
- Room names are now compact floating tags over their tile, and connection
  lines are thin dotted guides.
- Map cells are 16:10 (176×110) so the art keeps its shape. Room tiles are
  cached after their first draw, and paintings that are still loading redraw
  the map when they finish.
- New `tests/map-terrain.test.cjs`.

## Round 83: Map frontier and seamless joins

- **Seamless joins:** where two explored rooms touch, each tile's edge is
  mirrored a short way into its neighbour and cross-faded. The pictures blend
  instead of meeting at a hard line, and because the edges are mirrored, every
  road stays exactly where it is and runs straight through the join.
- **Frontier:** edges facing unexplored ground are softly dimmed and blurred
  into the fog, with no outline. A blurred, darkened copy of the explored land
  sits underneath, and the sharp art fades out over it near the edges. The
  frontier shape is gently irregular and continuous around corners.
- **Fog:** unexplored ground is dark with a faint survey grid.
- Room name tags are 40% opaque, and the connection lines 30% opaque, so more of the art shows through.
- **Closed roads:** two explored rooms side by side with no path between them
  get a small striped barricade where their roads would meet. This happens in
  Vespera and Chronospire.

## Round 84: Smaller world enemies, danger-coloured names

- New `assets/enemy-labels.js`. Enemies in the world are drawn 20% smaller in
  every world, and their name bubbles are 30% smaller.
- An enemy whose level is 2 or more above yours has its name shown in red. It
  goes back to normal once you catch up.
- New `tests/enemy-labels.test.cjs`.

## Round 85: Sharper map with zoom

- The map terrain is drawn at the screen's real pixel size, device pixel ratio
  included, so it's crisp on high-DPI screens. It redraws at the new resolution
  whenever you zoom. Room art is cached at 400×250, half the room's size.
- The terrain is never stretched. It's always drawn at 16:10 per room, and the
  map no longer widens to fill the panel when only a few rooms are explored.
- **Zoom:** the − / + buttons, a percentage readout and "Fit" sit above the
  map. Ctrl or ⌘ + scroll and trackpad pinch zoom around the cursor, and
  two-finger pinch works on touch screens. The range is 30% to 300%, and the
  zoom is remembered between openings.
- Very large zooms are capped at about 16 megapixels so mobile Safari can still
  draw them.

## Round 86: New Crown Mainframe and Prism Bazaar art

- Crown Mainframe District (Neon Aftermath, 4 rooms) and Prism Bazaar
  (Vespera, 2 rooms) now use the new crossroads paintings: violet crystal
  citadel for the Mainframe, garden bazaar for Prism Bazaar.
- Each room in a district gets the crossroads. Neighbouring rooms are mirror
  images, so every road and kerb meets its twin exactly at the shared edge and
  the district reads as one continuous place.
- Collision follows the painted roads: the east–west and north–south streets
  with their pavements, plus the roundabout. Buildings, towers, ponds and trees
  are solid. Hidden chests in these rooms use the pavement fallback spots.
- The 8-way versions are saved as `mainframe-8way.webp` and
  `promenade-8way.webp`, ready for when those districts get diagonals.

## Round 87: Painted Neon Aftermath streets and a new Crown Mainframe

- **Crown Mainframe District** has a new single 2×2 painting: violet citadels,
  waterfalls and crystal roundabouts. It's calibrated onto the district's
  streets band by band, like the other districts, and replaces the mirrored
  crossroads from Round 86.
- **Plain city rooms are now painted.** The 13 Neon Aftermath rooms with no
  diagonal roads and no district use quarters of two new neon street paintings
  (`assets/environment/city-blocks/neon-a.webp` and `neon-b.webp`): 8
  different crossroads, chosen per room. Each quarter's roads are stretched onto
  the room's existing street corridor, so exits, spawns and points of interest
  stay where they were. Only the four corner blocks are solid; the old loose
  street props are gone with the procedural texture.
- New `assets/city-paintings.js`. The exploration map picks the paintings up
  automatically and redraws once they've loaded.
- New `tests/city-paintings.test.cjs`.

## Round 88: Painted Elaris rooms and the organic-path engine

- **Painted Elaris rooms:** the 7 plain Elaris rooms (no diagonals, not in a
  district) now use quarters of the new jungle crossroads painting
  (`city-blocks/elaris-a.webp`). The sandy roads are fitted onto the existing
  path corridor, so exits, spawns and points of interest are unchanged.
  `city-paintings.js` now takes a painting list per world.
- **Organic-path engine** (`assets/organic-paths.js`): a district can be one
  free-form landscape with winding paths. `tools/build_organic_area.py` traces
  the dirt paths into a walk mask and registers it in `assets/organic-areas.js`.
  Inside such a district:
  - you walk only on the paths;
  - each exit sits where a path meets that edge, and its label is drawn there;
  - you arrive at that door when you come in;
  - patrols and chests move onto the paths;
  - tapping a door label walks you there.
  The engine is off until a fitted painting is registered; it's covered by
  `tests/organic-paths.test.cjs` with a synthetic winding-path district.
- Saved for later: the first organic Elaris draft and the medieval town map
  (`assets/environment/later/`).

## Round 89: Emerald Expanse becomes an organic jungle

- Elaris's Emerald Expanse district (4 rooms) is now one free-form jungle
  painting with winding sandy paths, wooden bridges, waterfalls and temple
  ruins, the first district on the organic-path engine.
- You walk only on the paths and bridges. The three exits (west to Drowned
  Thicket, south to Stormlit Marsh, south to Galeward Shallows) sit where the
  paths leave the painting, with their labels there, and you arrive on the path
  when you come in. Patrols are placed on the paths.
- "Path closed" signs are hidden in organic districts; the painting shows where
  the paths end.
- `build_organic_area.py` accepts several path colours and `--clear` boxes, used
  here to drop a sunbeam the tracer mistook for path.
- Tests: the real painting's three doors must all connect along the paths, and
  every patrol must stand on a path.

## Round 90: Five more organic districts

- Five more districts are now organic paintings with winding paths:
  - **Crown Mainframe District** (Neon Aftermath): rain-soaked neon walkways.
  - **Sunpetal Wilds** (Elaris): sunflower-meadow trails.
  - **Stormglass Reach** (Vespera): storm-cliff flagstones.
  - **Prism Bazaar** (Vespera): cobbled market lanes.
  - **Stormforge Foundry** (Vespera): catwalks over molten channels.
  Six districts in total use the engine now. Wide two-room paintings keep their
  own 3.2:1 shape.
- **Doors on room boundaries:** a door can now sit on a path that leaves the
  district right on the line between two of its rooms. The search may reach up
  to 220 px into a neighbouring district room that has no exit of its own on
  that side. Leaving through such a door hands you to the room that owns the
  exit, and arriving puts you in whichever room the landing spot is in.
- **`build_organic_area.py`:**
  - `--close N` to seal seams and bridge joints;
  - edge-padded closing, so paths keep touching the border;
  - keeps only the largest connected path network.
  Shaded or lightning-lit catwalk colours and bridge colours were added per
  painting.
- Tests: all six real paintings must have every door on a path, landing points
  on a path, all doors connected, and every patrol on a path.

## Round 91: Neon Aftermath becomes one continuous painted city

- **The map:** the first world is rebuilt on your six district paintings, laid
  out as a 3×2 map. Each painting covers 3×3 rooms, so the city is 54 rooms
  (it was 42):
  - Harbor Ruins (start)
  - Neon Square
  - Crystal Citadel
  - Overgrown Park
  - Lantern Quarter
  - Junkyard Lots
- **Streets:** `tools/build_world_map.py` stitches the paintings and traces
  every street, plaza and park path into one connected walk mask (8 px
  cells, in `assets/neon-world.js`).
  - The tracer had to bridge Neon Square's puddled plaza and the Junkyard
    arena, and a few hand-placed links join the plaza steps, the temple
    courtyards and the junkyard spur.
  - It drops the pools and waterfalls the tracer mistook for paving, and
    slivers where a street only grazes a room's edge.
  - `tools/build_world_rooms.py` turns the result into rooms, with exits
    wherever a street crosses a room edge.
- **Each room is an 800×500 window onto the map.** You walk only on the
  painted streets. Leave by any street that crosses the room's edge and you
  arrive at the matching spot in the next room, so walking feels continuous.
  The edge you came in by stays shut briefly so you can't bounce straight
  back.
- **Exit labels** sit on each side's main street, and that street must
  continue on the far side. Tapping a label walks you there.
- **Placement:** patrols, chests, relics, points of interest and the merchant
  are all placed on the streets. You're snapped onto the nearest street if a
  fixed arrival point (portal, waypoint, defeat) lands inside a building.
- **Progression:**
  - The Thorn Warden is at the Warden's Crown, the Crystal Citadel's
    hilltop arena. It also holds the portal to Elaris.
  - The Crown Sentinel guards the Scrap Fortress in the Junkyard (with a
    crystal chest).
  - The Lunar Enforcer guards the Moon Temple in the Lantern Quarter (with
    the Ember Sigil and a crystal chest).
  - Briarstep Boots are in the park's Statue Garden, the Moon Lens on the
    Billboard Steps above Neon Square, and the Upgrade Crystal on the
    Lighthouse Pier.
- **Gates:**
  - The Ember Sigil opens the Crystal Citadel.
  - Briarstep Boots open the Junkyard.
  - The Moon Lens opens the park's lake-bridge shortcut into the Lantern
    Quarter.
  - Enemy zones (1–8) follow walking distance from the Afterlight Refuge.
  - Nexus Waypoints are at the Refuge and in Neon Square.
- **Retired for the city:** the old Crown Mainframe district, the diagonal
  roundabouts and the painted crossroads. That art stays in use in Elaris.
- **Old saves:** they keep the character, deck, levels, relics and boss kills;
  Neon Aftermath exploration restarts at the Refuge. Imports migrate the same
  way.
- **Map:** the exploration map shows the painted city seamlessly, without
  barricades or cross-fades.
- **Engine and fixes:**
  - The organic-path engine now supports whole-world maps, caches walkable
    spots per room, and keeps patrols at least 125 px from doors.
  - Bug fix: crossing between rooms of the same district now works anywhere
    along the seam, not only near the middle. This affected organic districts.
- **Tests:**
  - New: `tests/neon-world.test.cjs` (two-way doors, continuous streets,
    gates and progression, everything on the streets, the portal) and
    `tests/neon-world-migrate.test.cjs`.
  - The harness now loads the page scripts in page order and skips duplicate
    loads.
  - City room references in the older tests were moved to the new layout.

## Round 92: Neon Aftermath pathing playtest and fixes

A full pathing playtest of the painted city with the real controls (now
`tests/neon-world-pathing.test.cjs`). It walks across 1,600+ street crossings
and back, taps from every exit to every other exit, enemy, point of interest,
relic and chest, random-walks with keyboard and taps, and reaches every room
using exit labels alone.

**Fixed**
- **Junkyard sealed off:** the Scrap Fortress, Collapsed Freeway and Overpass
  Ramp couldn't be entered. The street joining them was traced narrower than
  the link threshold. Links are now found on the cleaned 8px mask (24px or
  wider).
- **Thorn Warden unreachable by tapping:** the road out of the Warden's Crown
  hugs the room edge. The walk mask now grows by one 8px cell, so narrow
  necks are passable and tappable.
- **Signal Tower unreachable by tapping:** a side street had two crossings
  into it but only one label. Each side now gets a label for every separate
  street crossing (150px+ apart), and labels follow the patch of street you're
  on. Exits you can't reach from where you stand aren't labelled.
- **Arrivals inside buildings:** landings within the 12px margin the movement
  clamps to pushed you into scenery. Landings now stay inside it, and a clamp
  that would put you on scenery is undone.
- **Sideways landings:** crossing could drop you a few streets over, so you
  couldn't walk straight back. Crossings now continue the same street. You
  enter right at the edge and walk in while it stays street, with only 12px
  of sideways slack. If the street doesn't carry on, there's no crossing.
- **Accidental crossings:** a tap-to-move route could stray over a room edge
  on its way somewhere. Routes now cross only at the end, through the exit
  they were sent to. Edge crossings also only fire while you're heading that
  way (no auto-bounce), which replaces the old 0.7s guard.
- **Traced artefacts:**
  - Water in the Crystal Citadel was traced as street; teal water is now
    excluded.
  - Thin park paths that touched only corner-to-corner are joined, since
    movement is axis by axis.
  - Small isolated scraps of street are removed.
  - The Neon Square plaza steps are joined to the tower plaza.
- **Spots you can't reach:** enemies, points of interest, relics, chests and
  the merchant are never placed on a patch of street with no exit of its own.
  You also never land on one.
- **Doors:** a door must be a spot you can stand on (14px from an edge) and
  must land you on a reachable street.
- **Tap-to-move:**
  - Painted and organic rooms use a finer 8px grid, aligned to the walk
    mask, so narrow streets route.
  - Routes try the other axis before giving up on a kerb corner.
  - Organic districts' internal seams are unaffected.

## Round 93: wider paths, interactables beside the paths

- **Wider paths (about 20%):** every walkable path grows by 10% of its local
  width on each side, capped at 28px a side (`tools/widen_paths.py`).
  - Neon Aftermath's painted city gains about 18% more walkable ground. The
    widening is done on the 4px trace before the game mask is built, in
    `tools/build_world_rooms.py`.
  - The five organic districts' masks (Emerald, Sunpetal, Foundry, Promenade,
    Stormglass) are widened the same way, gaining 17–23% more ground.
- **Interactables off the path:** chests, relics, points of interest, events,
  the Wandering Merchant and Nexus Waypoints in painted and organic rooms now
  stand beside the street rather than on it.
  - A spot is used when it is not walkable itself, the nearest street is
    12–28px away (aiming for 20px), and that street is one you can reach.
    Interaction radii are 38–48px, so you can always use the item.
  - Spots keep 90px clear of exit doors. Points of interest and the merchant
    also keep 150px from patrols. Chests keep clear of the room's relic and
    boss.
  - Tapping an item routes you to the street beside it.
  - Bosses and patrols still stand on the paths.
  - Code: `organicItemSpot()` in `organic-paths.js`; wrappers for `poiSpot`,
    `poiAt` and relics (applied on `configureRegion`) in `neon-world.js`.
- **Room links match where you can stand:** feet sit 22px below your position
  and movement is clamped to a 12px margin. That leaves a band at the top of
  each room, and the outermost column, where you can never stand.
  - The world generator now works out pockets and links on the cells you can
    actually stand on.
  - Before, a street that only joined up inside that band (a sliver at the
    top of Scrap Fortress) looked connected but wasn't.
  - One new real link: Ruined Tower Lot ↔ Collapsed Freeway. Relic gates and
    progression are unchanged.
- **Tests:**
  - New `tests/item-placement.test.cjs` checks every item in organic rooms
    across three seeds and three worlds: beside a reachable path, within
    reach, and tap-routable.
  - neon-world and exploration tests now expect items beside the street.
  - The pathing playtest only starts crossings from street you can reach.

## Round 94: refreshed card illustrations

- Integrated the new pixel-art card illustrations added to the repo: 27
  paintings, 512×512 WebP, in `assets/cards/level0`–`level3`.
  - Arc Jab, Breach Spike, Bulwark Bash, Chain Lightning and Overclock have
    all four levels.
  - Static Shield has levels 0, 2 and 3; Thornlash has 0, 1 and 2; Wildfire
    has level 1.
- `cardArtPath()` in `assets/cards.js` uses them in battles, the deck
  workshop and the compendium.
  - A level without its own painting borrows the nearest lower painted stage,
    or the first painted stage if there's none lower. Stats always follow the
    real level.
  - Every other card keeps its existing art.
- The card script's cache tag is bumped (`?v=art-refresh-27`) in `index.html`
  and `compendium.html`, so browsers fetch the new resolver.
- Brought over `assets/cards/art-refresh.md` (status and follow-up list) and
  `tools/art-refresh/` (prompts and packaging script).
- Left out:
  - `.DS_Store` files.
  - The duplicate `Cardbound/` and top-level `characters/`, `environment/`
    and `monsters/` folders. These are copies of files that already live
    under `assets/`.
  - A 500px `level2/stormglass.png`; the game keeps the 2048px `.jpeg`.
  - The older world/room data in `origin/main`, because Round 93's map is
    newer.
- New `tests/card-art.test.cjs` checks that all 51 cards × 4 levels resolve
  to an existing image and that the refreshed paintings are wired in.

## Round 95: cache tags and a small handoff bundle

- Every local script and stylesheet in `index.html`, and the compendium's
  game frame, now loads with `?v=round94`. Browsers (and GitHub Pages
  visitors) then fetch the new files instead of stale cached ones. This
  matches the cache-busting `origin/main` already used. Bump the tag when
  shipping a new round.
- Added `CLAUDE.md`, handoff notes that Claude reads automatically in new
  sessions.

## Round 96: tidy folders and set aside unused art

- claudebound is now the primary repo (see `CLAUDE.md`). Achubu/Cardbound is
  worked on by ChatGPT and is only a source of image assets.
- Deleted files the game never loads:
  - The nested `Cardbound/` copy of the project. It held older code, and
    images byte-identical to `assets/`.
  - Root-level duplicates of `assets/` content: `characters/`,
    `environment/`, `items/`, `monsters/`, and the `.js`/`.css` copies.
  - `.DS_Store` files.
  - `assets/environment/meadowrest.js`, which `index.html` no longer loads.
- Moved graphics the game no longer uses into `unused assets/`, keeping their
  old paths. `unused assets/README.md` lists what is there and why. Usage was
  checked against:
  - every literal path in the page code;
  - `cardArtPath()` for every card and level;
  - `talentArt()`;
  - the district paintings `JOINED_AREAS` actually uses;
  - `diagArtFor()` across every room in every region.
- Merged `assets/Talent Graphics/` into `assets/talents/`, so all talent art
  lives in one folder. Updated `talentArt()` and `talents.css`.
- `tests/area-art.test.cjs` now derives the district paintings to check from
  `JOINED_AREAS` instead of a fixed list that still named `burnout`.
- Cache tags bumped to `?v=round96`.
- Verified that the full test suite passes, and that a browser run through all
  four regions, every card's art, the talent art and the compendium makes no
  failed requests.

## Round 97: the game is now Aethercede

- Renamed Cardbound to Aethercede everywhere it appears:
  - page titles, the start screen, the main menu, the Battle Lab and the
    compendium;
  - credits, docs and the art-generation prompts.
- The GitHub repo name `achubu/Cardbound` and its Pages URL are left as they
  are, because they name the real repository. Earlier CHANGES.md entries are
  history and keep the old name.
- localStorage keys moved from `cardbound-` to `aethercede-`. New
  `assets/save-migration.js` runs first in `index.html` and `arena.html`. It
  copies every old key to its new name once, never overwriting a new key, so
  these carry over:
  - adventure saves;
  - shared upgrade materials;
  - Battle Lab progress;
  - map zoom and the touch-mode setting.
- Exported save files now use format `aethercede-save`. Import still accepts
  older `cardbound-save` files.
- Test harness env var `CARDBOUND_RENDER` is now `AETHERCEDE_RENDER`.
- Removed a stray tracked `tools/__pycache__` file.
- New `tests/save-migration.test.cjs`. Cache tags bumped to `?v=round97`.


## Round 98: hidden Upgrade Crystal moved to mid-map

- The hidden Upgrade Crystal in Neon Aftermath moved from Lighthouse Pier
  (`2,4`), two rooms from the start, to Broadcast Row (`5,6`).
  - Broadcast Row sits in the central row, at the east edge of the open city.
  - It is next to the Moon Temple and the Ember Sigil gate into the sealed
    Citadel/Junkyard half, where the final boss waits.
  - It is still reachable without any relic.
- It sits at (444, 254), just off the street, and the `organicItemSpot()`
  placement check confirms that spot is beside the street.
- `tools/build_world_rooms.py` now places it there too, so a map rebuild
  keeps the new spot.
- The objective hint now points to Broadcast Row instead of the old "Memory
  Annex" name.
- `tests/neon-world.test.cjs` asserts there is exactly one hidden crystal, on
  `5,6`, reachable from the start with no relics.
- Cache tags bumped to `?v=round98`.

## Round 99: live site link

- Merged `main`'s new `CNAME` (`aethercede.com`). The README's live-build
  link now points to https://aethercede.com/ instead of the old Cardbound
  Pages URL.
- The only remaining `cardbound` strings are intentional:
  - the save migration, which reads old `cardbound-` storage keys;
  - import of old `cardbound-save` files;
  - the `achubu/Cardbound` repo name;
  - CHANGES.md history.

## Round 100: Neon Aftermath rooms painted one image each (first 12)

- Neon Aftermath is being repainted one room per image, so each room gets about
  three times the detail of a 3×3-room district painting.
  - Rooms with their own painting live in `assets/environment/rooms/room-X-Y.webp`.
  - The first 12: the whole top row (`0,4`–`8,4`) and the three harbor rooms
    `0,5`, `1,5` and `2,5`.
  - Every other room keeps its slice of the old district painting until it is
    repainted.
- `paintNeonWorld()` draws a room's own painting onto a full-resolution canvas
  (2000×1250, still shown at 800×500 by CSS), so it stays sharp when scaled up
  on large and high-DPI screens.
- New `tools/build_room_masks.py`:
  - traces each room image's pale teal streets (plus crosswalk and lane paint);
  - joins pieces split by a short straight gap, such as the Spire Gate arch and
    tower or the Warden's Crown crosswalk;
  - keeps only street that reaches the room's exits;
  - writes the result into the world walk mask and the `NEON_ROOM_ART` list in
    `assets/neon-world.js`.
  - Re-run it after adding room images.
- Looser crossings (`neonLoose()` / `neonLandingFrom()`):
  - Separately painted rooms don't line their streets up exactly with their
    neighbours.
  - Between two rooms where either has its own painting, any street reaching
    the shared edge is a door, and you arrive on the nearest street along the
    far edge.
  - Old district rooms keep the strict street-to-street rule, so their painted
    dead ends stay closed.
- Mask cells straddling a room boundary: rooms are 500px tall but mask cells
  are 8px. Lookups inside a room now never read past the room's own last full
  cell, so a room's bottom edge no longer reads the street of the room below.
- Points of interest keep the base rule of standing 150px clear of patrols.
  The 100px fallback is gone, and a room with no such spot gets none.
- New `tests/room-art.test.cjs` checks every painted room:
  - its image exists;
  - its exits have usable doors;
  - crossings land on a street, both ways;
  - it is drawn at full resolution.
- `tests/neon-world.test.cjs` now checks landings with `neonLandingFrom()`.
- Cache tags bumped to `?v=round100`.

## Round 101: small chests and objects on their own spots off the road

- Chests, relics and every point of interest are now small markers, about a
  third of their old size. That includes data terminals, shrines, campfires,
  caches, events, the merchant and Nexus Waypoints. Labels are 9px.
  - Chests: 20px.
  - Points of interest: 20px.
  - Relics: 24px.
  - Hidden crystal: 14×18.
- In painted Neon Aftermath rooms they stand on hand-checked open ground off
  the road (`NOOKS` in `tools/build_room_masks.py`, written to `NEON_NOOKS`).
  - Spots were found by growing outline-free ground out from the road edge,
    since buildings and props in the pixel art have dark outlines.
  - Every spot was then checked by eye. Spots on roofs, props, rails or
    container stacks were dropped, as were any closer than 30px to the road.
  - The three Citadel rooms' spots were picked by hand on their paved
    courtyards.
- Each spot has its own footpath from the street:
  - baked into the walk mask, starting 12px inside the road;
  - ending 16px short of the object's base, so you stand in front of it;
  - drawn as a faint dotted trail over the painting.
- Order per room: relic first, then chest, then the room's point of interest.
  A point of interest moves on to a later spot to stay 150px clear of patrols.
  The start waypoint and the Moon Lens use spots too.
- `tests/room-art.test.cjs` now also checks every spot:
  - it is off the road;
  - it is not walkable itself;
  - it is within reach of its path;
  - it is reachable.
  It also checks that the points of interest, the relic and the waypoint use
  spots, and that the markers are small.
- Cache tags bumped to `?v=round101`.

## Round 102: the Neon Aftermath map is drawn from the streets

- The exploration map (M) no longer pastes room paintings together, because
  separately painted rooms don't line up as one picture. Each explored Neon
  Aftermath room is drawn from the walk mask instead (`mapPathTile()` in
  `assets/map-terrain.js`):
  - a dark street surface with a one-cell neon rim and a soft glow;
  - set on dark ground with faint city blocks.
- The mask is one continuous world, so streets run cleanly from room to room.
- Other worlds keep their art-based map.
- Cache tags bumped to `?v=round102`.

## Round 103: new Sunken Warehouses painting

- Room `2,5` (Sunken Warehouses) is repainted with a fountain roundabout, a
  quay and the city edge. The fountain island is part of the walkable plaza.
- Its item spot moved to the open quay paving beside the crane, (250, 233).
- Cache tags bumped to `?v=round103`.

## Round 104: relaxed pathing in Neon Aftermath

- Playtest finding: you could only walk on the painted asphalt, so sidewalks,
  kerbs and plaza edges blocked you. On touch, any tap within 170px of a side
  edge or 110px of the top/bottom (plus the outer 20% of the screen) was taken
  as "leave the room", which made roads near the edges hard to use.
- Streets are widened by `NEON_RELAX` = 2 mask cells (16px) on every side, at
  load time in `assets/neon-world.js`.
  - This covers sidewalks, kerbs, plaza edges and narrow necks.
  - Widening happens only inside each room, never across a room boundary, and
    not in the outer 16px band of a room, so the crossings between rooms are
    exactly as before.
  - Object spots stay off the path.
- Touch controls (`assets/touch-controls.js`):
  - Only a tap within 44px (sides) or 34px (top/bottom) of an edge, or the outer
    5% of the screen, means "exit".
  - Exits, from a tap at an edge or on an exit sign, head for the street that
    actually leaves on that side (`organicDoor`), not the middle of the edge.
  - A tap on a spot that can't be reached walks you to the closest reachable
    spot within 90px, instead of "Tap an open path nearby".
  - The bottom hint bar no longer swallows taps (`pointer-events:none`).
- Playtested in the browser across all 12 painted rooms:
  - keyboard movement in four directions;
  - tap-to-move to 12 street points per room (all reached, apart from taps right
    at an exit, which correctly take you through);
  - walking by exit signs from the start through the harbor.
- The pathing playtest test passes.
- New checks in `tests/room-art.test.cjs`.
- Cache tags bumped to `?v=round104`.

## Round 105: map connections always line up

- On the exploration map, every Neon Aftermath room's streets are trimmed back
  32px from its edges.
- Each real exit is redrawn as one connector (`mapSeam()`):
  - Both rooms compute it from the same shared-edge data, so the two halves
    meet at the same point and width.
  - Further crossings on the same edge are kept only where the two rooms'
    streets really meet (within 70px).
- Street stubs that reach an edge with no exit, or with no partner across it,
  are cut from the map. Gameplay pathing is unchanged.
- Cache tags bumped to `?v=round105`.
- Follow-up: connectors attach only to street patches of at least 120 mask
  cells, so a thin sliver next to an edge can't capture a crossing. Smaller
  patches are cut from the map. This fixes Lantern Market → Neon Arcade, which
  had hooked onto an isolated sliver at the top of Neon Arcade.

## Round 106: Holo Stage painting

- Room `5,5` (Holo Stage) has its own painting: a four-way crossroads with the
  hologram stage. That makes 13 painted rooms.
- Its item spot is in the open plaza in front of the stage, (118, 128).
- Cache tags bumped to `?v=round106`.

## Round 107: Fountain Row painting

- Room `1,6` (Fountain Row) has its own painting: a four-way crossroads with a
  paved fountain plaza, which is walkable. That makes 14 painted rooms.
- Its item spot is beside the scrap pile in the dock yard, (560, 420).
  Candidate spots on rooftops and planters were rejected.
- Cache tags bumped to `?v=round107`.

## Round 108: Neon Square painting

- Room `4,5` (Neon Square) has its own painting: a T-junction lined with
  shops. That makes 15 painted rooms.
- Its sidewalks are walkable, so the only open ground off the path is a
  storefront alcove between a kiosk and the planters, (236, 120).
  - That spot holds the room's point of interest, including Neon Aftermath's
    second Nexus Waypoint.
  - Spots on café umbrellas and shop signs were rejected.
- A Nexus Waypoint now always takes its spot, even with a patrol within 150px
  (it is not a fight). Before, it fell back to the middle of the road.
- Cache tags bumped to `?v=round108`.

## Round 109: Harbor Gardens painting

- Room `0,6` (Harbor Gardens) has its own painting: a bend in the harbor road
  with the lighthouse and piers. That makes 16 painted rooms.
- Streets reach its top and right exits. The street stub at the bottom edge
  is a painted dead end.
- Its item spot is on the concrete quay beside the crane, (330, 200).
  Candidates in the water, on a container, or with a footpath across props
  were rejected.
- Cache tags bumped to `?v=round109`.

## Round 110: Amethyst Causeway painting

- Room `6,5` (Amethyst Causeway) has its own painting: a T-junction among the
  Citadel waterfalls. That makes 17 painted rooms.
- Streets reach its exits on the top, bottom and left (the east side has no
  exit).
- Its item spot is on open stone ground by the south gate, (520, 440).
- Cache tags bumped to `?v=round110`.

## Round 111: Citadel Heart and Prism Steps paintings

- Room `7,5` (Citadel Heart) has its own painting: a gothic-arched avenue with
  a castle row on the east side. Streets reach its exits on the top, bottom
  and right.
- Room `8,5` (Prism Steps) has its own painting: a crossroads among crystal
  spires and falls. Streets reach its exits on the top, bottom and left.
- That makes 19 painted rooms.
- Item spots:
  - `7,5`: the terrace by the chapel door, (300, 240).
  - `8,5`: the stone plaza in front of the twin falls, (590, 175).
  - Candidates in a fenced pool and on rooftops were rejected.
- Cache tags bumped to `?v=round111`.

## Round 112: Neon Arcade painting

- Room `3,5` (Neon Arcade) has its own painting: an arcade street with a side
  road east. Streets reach its exits on the top, bottom and right.
- That makes 20 painted rooms, and the top two rows are complete.
- Its item spot is on the shopfront pavement beside an arcade cabinet,
  (300, 395). A candidate on a vending machine was rejected.
- Cache tags bumped to `?v=round112`.

## Round 113: Tidewall Street painting

- Room `2,6` (Tidewall Street) has its own painting: a harbor-side bend with
  warehouses and piers. Streets reach its exits on the top and left.
- That makes 21 painted rooms.
- No item spot yet: from here on, rooms go in first and their spots are
  picked in one pass once every room is painted. Until then chests and relics
  use the automatic placement beside the road.
- Cache tags bumped to `?v=round113`.

## Round 114: the rest of row 6 painted

- Rooms `3,6` Canal Walk, `4,6` Glowstep Lane, `5,6` Broadcast Row,
  `6,6` Shattered Aqueduct, `7,6` Violet Crossing and `8,6` Crystal Falls have
  their own paintings. That makes 27 painted rooms: rows 4, 5 and 6 are
  complete.
- `tools/build_room_masks.py` gained `extend_to_edges()`. Some paintings have a
  dark border strip (10px in Glowstep Lane, 60px in Violet Crossing), so a
  street stopped just short of its exit edge. Any street within 80px of an exit
  side with no street at the edge is now carried straight out to it.
- No item spots for these rooms yet. Spots for every room are picked in one
  pass once all rooms are painted.
- Cache tags bumped to `?v=round114`.

## Round 115: row 7 west half painted

- Rooms `0,7` Bandstand Ruins, `1,7` Blossom Grove, `2,7` Carousel Green,
  `3,7` Pagoda Court and `4,7` Dragon Gate have their own paintings. Each
  reaches all of its exits.
- That makes 32 painted rooms.
- The tracer also picks up the paved park footpaths in these garden rooms, so
  they are walkable, in line with the relaxed pathing.
- No item spots yet; they will be picked once all rooms are painted.
- Cache tags bumped to `?v=round115`.

## Round 116: Moon Temple and Scrapyard Gate painted

- Room `5,7` Moon Temple has its own painting: a wide temple plaza, which gives
  room for the boss fight and holds the Ember Sigil relic and a chest. Streets
  reach its exits on the left and bottom.
- Room `6,7` Scrapyard Gate has its own painting: the junkyard entrance.
  Streets reach its exits on the right and bottom. The street stub at the top
  edge is a painted dead end.
- That makes 34 painted rooms.
- Re-uploaded `2,7`, `3,7` and `4,7` were byte-identical to the earlier files,
  so nothing changed for them.
- Item spots (including the Ember Sigil and the chest) will be picked once all
  rooms are painted. Until then they use the automatic placement beside the
  road.
- Cache tags bumped to `?v=round116`.
- `tests/rebalance.test.cjs`: the Elaris chest check reused the city chest's
  position, which now depends on Moon Temple's painting. It now checks Elaris
  rooms at the default chest spot (330, 180).

## Round 117: Parking Garage and Overpass Ramp painted

- Room `7,7` Parking Garage has its own painting. Streets reach its exits on
  the top and left. The top exit still needs the Ember Sigil.
- Room `8,7` Overpass Ramp has its own painting. Its street reaches its bottom
  exit. The overpass stubs at the top and right edges are painted dead ends.
- Row 7 is complete; that makes 36 painted rooms.
- Cache tags bumped to `?v=round117`.

## Round 118: row 8 west third painted

- Rooms `0,8` Willow Paths, `1,8` Old Oak Lawn and `2,8` Lake Bridge have their
  own park paintings. Each reaches all of its exits. Lake Bridge's east exit
  still needs the Moon Lens.
- That makes 39 painted rooms.
- Re-uploaded `2,6` and `8,7` were identical to the files already in, so
  nothing changed for them.
- Cache tags bumped to `?v=round118`.

## Round 119: new Willow Paths painting (room 0,8)

- Replaced `assets/environment/rooms/room-0-8.webp` with the owner's new Willow Paths
  painting. Its streets reach the top, right and bottom exits, so all three crossings work.
- Re-ran `tools/build_room_masks.py`. Still 39 painted rooms.
- No item spots for this room yet. Per the owner, spots are picked in one pass once every
  room image is in place.

## Round 120: rooms 3,8 to 7,8 painted (Koi Garden, Lantern Street, Noodle Row, Faded Lots, Ruined Tower Lot)

- Wired in five new room paintings in row 8. The streets in each one reach every exit the
  room needs (3,8 / 4,8 / 5,8: all four; 6,8: top, bottom, left; 7,8: right and bottom).
- Re-ran `tools/build_room_masks.py`. 44 painted rooms.
- The room-art test's "old rooms stay strict" pair moves to 3,9 / 4,9, which are still unpainted.
- No item spots for these rooms yet, per the owner's hold until every room is in.

## Round 121: rooms 8,8, 0,9 and 1,9 painted (Collapsed Freeway, Statue Garden, row 9)

- Wired in three new room paintings. Their streets reach every exit the room needs
  (8,8: top, bottom, left; 0,9: top and right; 1,9: top, left, right).
- The 3,5 and 1,6 uploads in the same batch match the paintings already in the game, so
  those files are unchanged.
- Re-ran `tools/build_room_masks.py`. 47 painted rooms.
- No item spots for the new rooms yet, per the owner's hold until every room is in.

## Round 122: rooms without item spots fall back to beside-the-street placement

- `neonNooks()` now treats a painted room with an empty spot list as having no spots. Before,
  the Koi Garden (3,8) Nexus Waypoint stood in the middle of the crossroads. That broke the
  neon-world, item-placement and exploration tests. Those rooms' points of interest, chests and
  relics now use `organicItemSpot` beside the street until their spots are picked.

## Round 123: market card upgrades cost three times as much

- The Wandering Merchant's card upgrades now cost ◇ 36 to level 1, ◇ 60 to level 2 and ◇ 90 to
  level 3 (were 12 / 20 / 30), at the owner's request. The merchant's listing and the upgrade
  menu show the new prices. Nothing else in the shop changes.
- `tests/exploration.test.cjs` checks the new prices and the purchase amounts.

## Round 124: the minimap looks like the large map

- The minimap now draws the same terrain as the exploration map: the stylized neon streets
  (or each world's room art), the fog and survey grid, the ragged frontier and the gold frame
  on your room. It is framed on the rooms around you (one room out, clamped to the world).
- `drawMapTerrain(canvas, tileW, bounds)` takes optional bounds. `renderMinimap` is wrapped in
  `assets/map-terrain.js`, and redraws only when the room or the explored set changes.
- `tests/map-terrain.test.cjs` checks the minimap framing and size.

## Round 125: victory loot shows as pictures

- Every piece of loot on the victory screen now has a graphic, not just a line of text
  (end of `assets/pickups.js`):
  - Cards won in the fight show as cards. That includes the covenant cards, boss Soulbound
    cards and a side deck card offered alongside a card choice.
  - Crystals keep their existing art.
  - Potions, Shards, completed bounties, Vigil healing, XP, level-ups, new side deck slots and
    an empty chest each get a small illustrated tile (inline SVG; the empty chest uses the
    loot-chest image, greyed).
- The text lines those tiles replace are removed. Story lines (a portal opening) and missed
  bounties stay as text.
- `winBattle` records the cards each win adds (`b.newCards`).
- New `tests/loot-art.test.cjs` checks which lines become tiles and that won cards are tracked.

## Round 126: talents use a fixed ×1.4, no world scaling

- `talentScale()` is now a flat 1.4 in every world. It was ×1, ×1.3, ×1.6 and ×1.9 for Neon
  Aftermath, Elaris, Vespera and Chronospire.
- Affects the talents that used it, rounded per rank total: Reactive Plating, Bulwark Doctrine,
  Retaliation Coil, Siphon Edge, Counter Weave, Reflux, and Weaken strength (Deep Interference).
- Talent descriptions say "Boosted ×1.4" instead of the per-world multipliers.
- Tests updated: round76, chronospire, talent-matrix, card-variety, plating-armor.

## Round 127: objects standing on a road count as road

- `tools/build_room_masks.py` has a new `fill_road_objects` step. Along every row and column,
  a gap of up to 170px between two stretches of wide street (at least 50px across) is filled
  in, so a gate arch, a bridge, a fountain or debris lying across a street no longer blocks the
  way. Alleys and paths between buildings are too narrow to count, so buildings stay blocked.
  Thin slivers along kerbs and walls are dropped.
- Prime example: the Dragon Gate (4,7) arch is now walked straight through. The fountain plaza
  in Fountain Row (1,6) and debris on the Collapsed Freeway (8,8) also open up.
- Re-ran the tool. `tests/room-art.test.cjs` checks the Dragon Gate.

## Round 128: smaller hero

- The main character is drawn 20% smaller in the world (`#player .hero-sprite` scaled to 0.8,
  from the feet, so they still stand where the game puts them). The breathing animation keeps
  the smaller size, and the ground shadow is narrower to match. Movement and hit areas are
  unchanged.

## Round 129: tap a card's copy count to see every copy

- In the Deck Workshop, the ×N count on a card is now a button. It opens a window listing every
  copy of that card (Soulbound and Impermanent, all levels). Each copy shows its art, type,
  level, a mastery bar with uses so far, and whether it is in the active deck.
- Each copy has its own buttons: put in deck / remove from deck (same deck size, copy limit and
  minimum rules as before) and Upgrade · 1 crystal for a mastered Soulbound copy. Impermanent
  copies show "Upgrades itself".
- The count also appears on a single tile when other copies of the card exist at another level.
- New helpers in `index.html`: `cardCopies`, `addCopyToDeck`, `removeCopyFromDeck`,
  `upgradeCopy`, `showCardCopies`. New `tests/card-copies.test.cjs`.

## Round 130: 30% fewer card drops

- Loot chests now hold a card choice 28% of the time (was 40%). The 12 points go to healing
  potions (35% to 47%). Soulbound jackpot, Upgrade Crystal and empty-chest odds are unchanged.
- Elites used to turn every potion or empty chest into a card choice. Now they do it 70% of the
  time (`ELITE_CARD_ODDS`), so their card drops are also cut by 30%.
- Boss, mini-boss, covenant and side deck card drops are unchanged.
- `tests/rebalance.test.cjs` checks the new 72% boundary and the elite odds.

## Round 131: new Sunken Warehouses (2,5) and Neon Square (4,5) paintings

- Replaced both room images with the owner's new versions. Sunken Warehouses' street reaches
  top and bottom; Neon Square's reaches left, right and bottom, as each room needs.
- Their old item spots (picked for the old paintings) are removed. Those rooms' points of
  interest, chests and relics fall back to beside-the-street placement until the item-spot pass
  once every room is in.
- Re-ran `tools/build_room_masks.py`. Still 47 painted rooms.

## Round 132: the last seven rooms are painted (row 9), all 54 done

- Wired in Fountain Circle (2,9), Jade Alley (3,9), Paper Lantern Way (4,9), Red Lantern
  Market (5,9), Tire Mountains (6,9), South Lot (7,9) and Scrap Fortress (8,9). Every street
  reaches the exits its room needs.
- Every Neon Aftermath room now has its own painting, so every crossing uses the loose rule.
  The room-art test's "old rooms stay strict" check is now "all 54 rooms are painted".
- Re-ran `tools/build_room_masks.py`. Next: the item-spot pass for the rooms that have none.

## Round 133: item spots for every painted room

- With all 54 rooms painted, every room painted after Round 101 now has hand-checked item spots
  (`NOOKS` in `tools/build_room_masks.py`): 35 rooms, 101 spots in all.
- Candidates were traced automatically (open ground 40-85px from the street, away from water,
  low texture), then checked by eye on each painting. Spots sit on open ground (dirt, grass,
  sidewalks, docks, parking lots), never on roofs, statues, benches, stalls or water. Three
  hand-placed spots on paving that counts as road were swapped out.
- The Briarstep Boots relic in Statue Garden (0,9) now stands at the boots cave in the painting.
- Broadcast Row (5,6) has no open ground beside its street, so it keeps beside-the-street
  placement.
- `tests/room-art.test.cjs` now expects 100+ spots and that only 5,6 has none. Every spot passes
  the existing checks: off the path, its own footpath, reachable.

## Round 134: side deck on the left of the hand

- In battle, the side deck column now sits on the left of your hand instead of the right
  (`row.prepend(col)` in `assets/aether-deck.js`), on desktop and phone.
- `tests/aether-deck.test.cjs` checks the order.

## Round 135: new Holo Stage painting (room 5,5)

- Replaced the Holo Stage image with the owner's new version (concert stage in the south-west
  block). The crossroads reaches all four exits.
- New item spots on open ground in the concert lot, (268, 318) and (255, 440), replacing the
  spot picked for the old painting.
- Re-ran `tools/build_room_masks.py`.

## Round 136: first-world unlock items are visible while guarded

Playtest of Neon Aftermath's three relics (Moon Lens 5,4; Ember Sigil 5,7; Briarstep Boots 0,9):
- All three relic rooms are reachable from the start, you can stand next to each relic, each is
  collected once its room is cleared, and the six locked doors open with their relic. With all
  three, every one of the 54 rooms is reachable.
- The problem: a relic stayed invisible until every enemy in its room was beaten, and nothing
  said so. Now a guarded relic is always shown, dimmed with a 🔒, and walking up to it says how
  many enemies are left ("Briarstep Boots is guarded. Defeat the 2 enemies in this area to claim
  it."). Picking it up still needs the room cleared (end of `assets/pickups.js`).
- The objective hints name the exact rooms and say to beat the guards (Moon Temple, Statue
  Garden in the south-west of the park, Billboard Steps above the Holo Stage).
- New `tests/relic-quest.test.cjs` plays the whole chain.

## Round 137: painted sprites for points of interest

- Five new owner sprites (Gemini, magenta background keyed out, cropped, 256px WebP with alpha)
  in `assets/items/poi/`: Nexus Waypoint, Data Terminal, Sealed Cache, Supply Cache, Aether
  Shrine.
- In the world they replace the round emoji badges: 44px, standing on their spot (anchored near
  the bottom), name label below, greyed out once used (end of `assets/pickups.js`).
- The Data Terminal sprite is used for Neon Aftermath's lore points only; Elaris and Vespera
  lore stones, the campfire and the merchant keep their badges until they get art.
- New `tests/poi-art.test.cjs`.

## Round 138: merchant, campfire and event sprites; Elaris map chest

- Three more owner sprites in `assets/items/poi/` (magenta keyed out, cropped, 256px WebP):
  Wandering Merchant, Campfire and the event marker (glowing "?" beacon). They replace those
  emoji badges in every world.
- Map chests in Elaris now use the new `elaris-chest.webp`. Map chests in the other worlds keep
  the original `assets/items/loot-chest.png`, and the loot chest shown after a battle is
  unchanged.
- `tests/poi-art.test.cjs` covers the new sprites and the Elaris chest.

## Round 139: Neon Aftermath 10% harder

- New `BALANCE.difficulty` knob (per world, applied last in `enemyStats`). Neon Aftermath is set
  to 1.1: every enemy there (regulars, elites, mini-bosses and the Thorn Warden) has 10% more
  health and 10% more attack, rounded. Other worlds stay at 1.
- Examples: Emberling 36/7 → 40/8, Moon Knight 73/13 → 80/14, Thorn Warden 149/17 → 164/19.

## Round 140: Upgrade Crystals 1%, card choices 25%

- Loot chest after a fight: Soulbound card 1% (unchanged), Upgrade Crystal 1% (was 4%), empty
  20% (unchanged), healing potion 53% (was 47%), card choice 25% (was 28%).
- Mini-bosses still always drop one Upgrade Crystal; elites still turn a potion or empty chest
  into a card choice 70% of the time.
- `tests/rebalance.test.cjs` checks the new boundaries.

## Round 141: destroying a card gives Shards

- Destroying an Impermanent card in the Deck Workshop now salvages Shards (◇):
  5 × (level + 1), so Level 0 → 5, Level 1 → 10, Level 2 → 15, Level 3 → 20
  (`destroySalvage` in `index.html`). The button shows the amount ("Destroy card · +◇ 15") and
  a message confirms it. Soulbound cards still can't be destroyed.
- `tests/card-copies.test.cjs` checks the amounts. (First pushed as Upgrade Crystals; the owner meant Shards.)

## Round 142: destroy salvage by level

- Destroying a card now gives ◇ 5 / 20 / 50 / 100 Shards for Level 0 / 1 / 2 / 3
  (`DESTROY_SHARDS` in `index.html`), replacing Round 141's 5 per level.

## Round 143: bigger Wandering Merchant

- The merchant sprite is drawn at 72px (other points of interest stay 44px) with a warm glow
  so it stands out; its name label sits below it. `tests/poi-art.test.cjs` checks the size.

## Round 144: choose your side card at the merchant (◇ 100)

- The merchant's side deck card now costs ◇ 100 (was 10) and is no longer random: "Buy Side
  deck card" opens a picker with every side card available in this world (as cards, with how
  many you already own). Picking one pays and adds it; still one per merchant visit.
- `buySideCard` / `openSidePicker` in `assets/exploration.js`; `tests/exploration.test.cjs`
  covers the price, the free picker, getting the chosen card and the once-per-visit limit.

## Round 145: Aetherlink crystals 20% rarer

- Elites now drop an Aetherlink crystal 6.4% of the time (was 8%), as `ELITE_AETHERLINK_ODDS`
  in `assets/expansion.js`. Type (Capacity / Assault / Aegis) and rarity odds (80 / 17 / 3%)
  are unchanged. `tests/rebalance.test.cjs` checks the value.

## Round 146: points of interest show what you got

- Using a point of interest that gives you something now opens an "Acquired" window with
  pictures instead of only a passing message: side cards and cards as cards, plus Shards,
  potion, healing and blessing tiles (end of `assets/pickups.js`). Covers the Data Terminal
  (its +2 Shards, and on the fifth terminal the +15 Shards and side card that weren't shown
  before), supply and sealed caches, events, campfire rests and shrines. The merchant keeps
  its own screens.
- New `tests/poi-rewards.test.cjs`.

## Round 147: Aetherlink gauntlet art

- The owner's gauntlet painting (magenta keyed out, the purple glow kept as a soft halo) is in
  `assets/items/aetherlink-gauntlet.webp` and shown at the top of the Aetherlink screen.
- Its five painted sockets show the game state: each slotted crystal is drawn in its socket
  with a rarity glow, open sockets stay empty, and sockets not yet unlocked are dimmed with a
  lock; hovering a socket names it (`gauntletHTML` in `assets/pickups.js`).
- The screen's drop-rate note now reads the real elite odds (6.4%) instead of a fixed "8%".
- `tests/poi-art.test.cjs` checks the five sockets, a slotted crystal and the locks.

## Round 148: the Aetherlink interface on the new gauntlet screen

- New owner gauntlet painting (`assets/items/aetherlink-gauntlet.webp`, from the clean
  "blankaetherlink" version, magenta keyed out) replaces Round 147's.
- The real Aetherlink socket panels are drawn on its screen (`GAUNTLET_SCREEN` in
  `assets/pickups.js`): five sockets side by side, each with its crystal, name, effect and
  crystal picker, or its unlock level. Text is sized to the gauntlet (container units) and
  checked to fit at desktop and tablet widths.
- On narrow screens each socket shows just its number and crystal; tapping a socket opens the
  crystal picker. Names and effects are still listed in the collection below.
- `tests/poi-art.test.cjs` checks the screen position and that the panels move onto it.

## Round 149: world 2 becomes Solaris (work in progress)

- World 2 (region id still `elaris`, so saves carry over; the name "Elaris" is kept for a
  later world) is now **Solaris**, a sun-scorched desert city on a 9×6, 54-room grid: Neon
  Aftermath's layout mirrored top-to-bottom, start at 0,0 (Dawnfire Gate), mini-bosses at 5,2
  (Temple of the Noon Bell) and 8,0 (Mirror Fortress), the Bloom Tyrant at 8,5 (The Solar
  Crown). Levels 10-17 by distance from the start, 18 for the boss room.
- Rooms are painted from a small kit of flippable tiles: `tools/build_solaris.py` picks a tile
  and a flip for every room (neighbours get different variants), traces the streets once per
  tile and writes the world walk mask, plan and layout to `assets/solaris-data.js`.
  `assets/solaris.js` draws the flipped tile and plugs the mask into the painted-world engine
  (loose crossings, stylized map).
- Owner tiles so far (`assets/environment/solaris/src/`): corner-a, corner-b, t-bottom-a,
  t-bottom-b, t-right-a. Placeholders cut from them stand in for the crossroads, straight
  road and both dead ends until those are painted.
- Old saves standing in an Elaris room resume at Dawnfire Gate. Visible "Elaris" text now
  says "Solaris".

## Round 150: killing blows through enemy Block, Frail and Barrier land

- Bug (owner report): "Bulwark Bash · 31 damage − 5 block = 1 dealt" and "30 damage − 5 block
  = 6 dealt · Frail: −2". When a hit took the enemy to 0 HP, enemy Block, Frail and Barrier
  were subtracted from the HP the enemy had left instead of from the whole hit, so a hit
  that should have killed left the enemy alive with a few HP.
- The base card effect now records the full hit (`b._hitTotal`); the Block wrapper
  (`encounter-depth.js`) and the Frail/Barrier wrapper (`aether-deck.js`) work from the full
  hit on a killing blow and set the enemy's HP once at the end. Hits that don't kill are
  unchanged.
- `tests/card-variety.test.cjs` covers kills and non-kills with Block, Frail and Barrier.

## Round 151: Solaris portal art; smaller, glowing portals

- New owner painting `assets/environment/solaris-portal.webp` (magenta keyed out by flood fill
  from the edges, so the neon signs inside the arch survive): a sandstone sun-gate with the
  neon city inside. It replaces the old forest portal for the Solaris portal that leads back
  to Neon Aftermath (`assets/solaris.js`).
- Every portal is drawn at half its old size (48×72, the sun-gate 59×79) and pulses with a
  soft glow (cyan; gold and cyan for the sun-gate). Reduced-motion players get a steady glow.
- `tests/poi-art.test.cjs` checks the art and sizes.

## Round 152: make a card Soulbound for 500 Shards

- Impermanent cards get a "Make Soulbound · ◇ 500" button in the Deck Workshop (it binds the
  most-used copy in the stack) and on each copy in the all-copies window. The card keeps its
  level and mastery uses; from then on it is protected and levels up the Soulbound way
  (mastery plus an Upgrade Crystal). `soulbindCard` / `SOULBIND_COST` in `index.html`.
- `tests/card-copies.test.cjs` checks the price, the kept level and uses, and that it binds once.

## Round 153: the Cardsmith

- Every world now has a **Cardsmith** (⚒) in its start room, beside the Nexus Waypoint
  (`assets/cardsmith.js`). Walk up to it to:
  - upgrade an Impermanent card by one level (◇ 36 / 60 / 90, same prices as the merchant);
  - make an Impermanent card Soulbound (◇ 500; it keeps its level and mastery).
- The "Make Soulbound" buttons added to the Deck Workshop in Round 152 moved to the Cardsmith.
  The merchant still sells card upgrades too.
- New `tests/cardsmith.test.cjs`. CLAUDE.md now lists `solaris` and `cardsmith` in the script
  order and notes that `elaris` is shown as Solaris.

## Round 154: Solaris sprites for the merchant, Cardsmith, Sun Dials and chests

- Four owner sprites (magenta keyed out by flood fill from the edges, plus enclosed pockets of
  the background colour, e.g. under the awnings) in `assets/items/poi/`: `sol-merchant`,
  `sol-cardsmith`, `sol-sundial`, `sol-chest`.
- In Solaris they replace the merchant, the ⚒ Cardsmith badge, the ☀ Sun Dial badge and the
  forest chest on the map (end of `assets/cardsmith.js`). Other worlds keep their own art.
- `tests/cardsmith.test.cjs` checks the files and that they are used in Solaris only.

## Round 155: city portal into Solaris

- New owner painting `assets/environment/city-solaris-portal.webp`: a steel-and-neon gate with
  the sunlit desert city inside. It replaces the old forest portal for the Neon Aftermath
  portal into Solaris (Warden's Crown), half size with the cyan pulsing glow
  (`assets/solaris.js`). `tests/poi-art.test.cjs` checks it.

## Round 156: the Cardsmith moves to the middle of each world

- The Cardsmith now stands in the room of each world's middle Nexus Waypoint instead of the
  start room: Neon Square (city), Brass Yards (Solaris), Glasswind Reach (Vespera), Hourglass
  Hall (Chronospire), about halfway in. Its spot keeps clear of the waypoint and the room's
  patrols. `tests/cardsmith.test.cjs` checks the room and the clearance.

## Round 157: lore points hold 15 Shards

- Each lore point (Data Terminal in Neon Aftermath, Sun Dial in Solaris, Storm Glyph in
  Vespera, and Chronospire's) now gives ◇ 15 Shards when read, up from 2 (`LORE_SHARDS` in
  `assets/exploration.js`). Reading all five in a world still adds ◇ 15 and a side card.
- `tests/exploration.test.cjs` checks the new total.

## Round 158: caches hold more Shards

- Supply caches now give ◇ 15 Shards (was 3-6; the 25% chance of a potion is unchanged).
- Sealed caches now give ◇ 25 on a good pry (was 9); the other 50% still shocks you for 15%
  of your max HP. They stay worth more than a supply cache because of that risk.
- `CACHE_SHARDS` / `SEALED_SHARDS` in `assets/exploration.js`; `tests/exploration.test.cjs`
  checks both.

## Round 159: side deck cards stack; destroy a copy for 5 Shards

- In the Deck Workshop's side deck panel, copies of the same side card now stack into one tile
  with a ×N count and an "x of N copies in side deck" line, like the main deck. Each stack has
  "+ Add a copy", "− Remove a copy" and "Destroy a copy · +◇ 5".
- Destroying a side card removes a spare copy first (one not in the side deck) and gives
  ◇ 5 Shards (`destroySideCard`, `SIDE_DESTROY_SHARDS` in `assets/aether-deck.js`).
- `tests/aether-deck.test.cjs` checks the stacking and the Shards.

## Round 160: boosted talents climb in steps

- The ×1.4 multiplier on talents is gone (`talentScale()` is now 1). Boosted talents use fixed
  steps instead: ranks 1-5 count as 1, 2, 4, 6, 8 (`TALENT_STEPS` in `index.html`).
  - Bulwark Doctrine: +1 / +2 / +4 Block on Defense cards.
  - Retaliation Coil: 1 / 2 / 4 damage back.
  - Counter Weave: +2 / +4 / +8 counter damage. Reflux: 2 / 4 / 8 HP.
  - Siphon Edge: 1 / 2 HP.
  - Reactive Plating: +1 / +2 / +4 / +6 / +8 Armor.
  - Deep Interference: Weaken 3 + 3 per step (6 / 9 / 15 / 21 / 27); base Weaken is 3 again.
- Talent descriptions list the per-rank values. Tests updated: round76, chronospire,
  talent-matrix, card-variety, plating-armor.

## Round 643: world 1's late fights need a build; Zero Day comes earlier

Owner (Dec 3): "can the later fights be won with using hack? that should be the focus, or a proper build"; "hack shouldnt be used
on its own, it should be combined with talents and other cards if possible"; asked whether Hack should get talent and card
combos: "it's fine as is"; tougher late fights and an earlier Zero Day: yes.

- **First, a correction to Round 640's playtest.** Its campaign bot spent talent points with `SIM_SPILL`, which is only the tail
  of the lab's talent plans: it never takes a branch's first talent, so the bot had no talents at all, and "loses every fight from
  the Reactor Mauler on" was wrong. `tests/world1-campaign.cjs` now follows a whole plan (`SIM_BUILDS['Old·Hybrid']`). The lab
  itself was right (its plans start with a branch's first talent).
- **The build test** (`tests/world1-build-test.cjs`, a tool, not in the suite): one city fight at the enemy's own level, the game's
  rules on (tempers, traits, boss twists, the side deck locked), the gear a player has by then, averaged over six talent builds,
  played by a player who uses Hack well (crashes the enemy before a hit, doesn't block a crashed turn). Six decks: the starter
  deck, and five combined decks (a Hack mix, Hack with Block, the lab's deck, Block, aggro). It found every late fight too easy,
  even for the starter deck (Reactor Mauler 61%, Thorn Warden 47%), and a deck of Hack cards alone the weakest of all (its cards
  hit softly), which suits the owner's plan: Hack is a support layer.
- **Tougher late fights** (health only; +2 attack on the Reactor Mauler overshot to 32%): Reactor Mauler x1.45
  (`BALANCE.perEnemy.forgeBeast`, 94 to 136 HP), Crown Observer x1.1 (107 to 118), Crown Sentinel 0.797 to 0.98 and Thorn
  Warden 0.477 to 0.62 (`BOSS_TWIST_HP`; 102 to 126 and 81 to 106). Win rates, starter deck / combined decks (target):
  Reactor Mauler 43 / 57 (58), Crown Observer 33 / 54 (58), Crown Sentinel 20 / 32 (33), Thorn Warden 17 / 30 (33).
  At three levels above the enemy, where real players usually are, the combined decks still win nearly every time; HP carried
  between fights is what makes a run hard.
- **Zero Day earlier** (`ENEMY_CARD`): the Phase Shade (level 5) drops Zero Day and the Crown Observer (level 8) Spark, so a Hack
  deck comes together before the hard fights.
- `tests/world1-late-fights.test.cjs` pins the numbers and the drop.

## Round 642: Chronospire gates fit their doorways; a little more in each room; the art prompts to build it like Neon Aftermath

Owner (Dec 3): "think we need to refresh chronospire to have more buildings and objects and the like, i like the doors we have
there but they don't quite fit into the doorway/path to the next room"; "lets try to have it built more like neon city"; "i can
provide new graphics".

- **Gates in their doorways** (`chronoGateBox` in `assets/chrono-locks.js`): the gate was a fixed 92px picture dropped near the
  door point, clamped away from the screen's edges (north gates floated low, south gates high, none matched the road). Now the
  arch's opening (`CHRONO_GATE_OPEN`, 63% of the picture's width at its foot) is the door stub's 100px, the picture is
  158x177 (never stretched), centred on the stub; a south gate stands on the room's edge, a north gate at the mouth of its stub
  (its top runs off the screen into the next room), an east or west gate just inside the edge on the road's lower kerb.
  `tests/chrono-gates.test.cjs` (20 gates on seeds 3 and 77).
- **More in each room** (`GEN_THEMES.chronospire.fill`, `chronoRoomProps`): the landmark tries each of the quarter's landmarks
  until one fits (it used to give up on the first); a fill pass (4d) builds a second row beside the streets, trying every unused
  building at each spot so narrow gaps get narrow buildings (Round 385's rules hold: within 60px of a road, a yard each, never
  twice in a room); clutter gets more tries (up to 14) and no longer only beside buildings. The owner's spacing rule for small
  pieces (165px) is unchanged. Per room on seed 77: buildings 3.3 to 4.4, landmarks 0.4 to 0.6, clutter 1.3 to 3.9. Measured: a
  building can stand on only about 58% of the solid ground (the rest is too narrow between roads or by a chasm), so this painter
  is near its limit; the real refresh is the next step.
- **Built like Neon Aftermath: the art set** (`tools/art-refresh/chronospire-gen-prompts.md`): eight complete prompts in the
  same sheet layouts as Vespera's (ground textures, edges, two building sheets, yard pieces and clutter, ruins and gardens,
  landmarks/vehicles/trees/rooftop kit, both brass catwalks), keeping the Chronospire's look (brass and slate plates, machinery
  ground, blue-violet night, amber lamps), with chasms of gears as its water. Once the owner's sheets arrive the Chronospire
  moves onto the city's generator as Vespera did (Round 610); its room map, wings, sealed doors and breakers stay.
- Also: `tools/enemy_sizes.py` skips `-battle` sheets (Round 641's battle poses had put them in `enemy-sizes.css`, which the
  map never uses; `tests/enemy-sizes.test.cjs`). `tests/item-names.test.cjs` checks that opening an object or taking a relic
  calls `showItemName` instead of reading `openPOI`'s source (it had failed since `quest-npcs.js` wrapped `openPOI` after it).
  A Round 640 comment in `layout-polish.css` named Round 383 and moved `tests/item-size.test.cjs`'s anchor; reworded.
  `tests/solaris-patrols.test.cjs` skips the third waypoint's room (Round 640 keeps patrols out of it). `sprites/manifest.json`
  rebuilt for Round 641's art. Still failing, as on main: `tests/wearable-tool.test.cjs` (the legacy Gear Studio base sheet,
  one pixel off its outline; not used by the game since Round 603).

## Round 641: ChatGPT's five world helms and seven battle-pose sheets

ChatGPT's PRs #427-438, reviewed and brought in (Claude can't merge them, so their files come in here and the PRs are closed).

- **Five helms** (PRs #427-431): `sunforged-helm`, `galecrest-helm`, `thornward-helm`, `stormcaller-helm`, `chronoguard-helm`,
  each fitted on all 36 frames. Added with `tools/hero_look_add.py` (`assets/characters/looks/<look>/`,
  `assets/hero-wear-looks.js`, 11 looks); `--check` passes, and a composite of each on the hero fits in all four directions.
- **Battle poses** (PRs #432-438): `-battle` sheets (frame 1 stand, 2 attack, 3 stand, 4 hurt, same cells as the walk) for the
  Thorn Warden, Tempest Colossus, Lunar Enforcer, Crown Sentinel, Circuit Thornling, Tunnel Borehound and Riot Sentinel,
  wired as `poses: { attack: 1, hurt: 3, walk: ... }` in `ELARIS_WILDLIFE`; `SPRITE_VERSION` 641; `tools/enemy_sizes.py` re-run.
  Checked in the browser: battles load the pose sheets, map patrols still walk with the walk sheets. The sprite audit's
  "magenta edge" on the Riot Sentinel's frames 1 and 3 is its pink energy shield, not keying fringe.
- `CHATGPT-NOTES.md`: job 4 done, job 5 partly done with the rest listed.

## Round 640: world 1 playtest; a compact talent tree; scroll-wheel map zoom; one glow and one reach for objects; a third waypoint by each boss

- **World 1 playtest** (owner: "playtest world 1 for issues, gameplay, pathing, errors, enemy design"):
  - Pathing: `tests/playtest-walk.cjs city` on seeds 1, 2, 9, 77 and 4242: every door (387 crossings) and every object reached,
    no walk-past pop-ups, no page errors. One flag, seed 77: the Cardsmith stands on the pavement in room 2,7. Its large picture
    has no open ground clear of buildings there, so `cityFixSpot` falls back to the street as designed.
  - Two real bugs found on the way, both fixed. The Cardsmith's spot and room caches had no journey seed in their key, so a
    second journey in one session (or loading another save) kept the last city's spot. Its five preferred spots also asked
    for 110px from patrols and then checked for 120px, so on some maps all five failed and the fallback search (which didn't
    avoid streets) was used. Both caches now carry the seed; the spots ask for 120px; the fallback skips streets.
  - `tests/world1-campaign.cjs` (new, not in the suite): a whole world 1 journey in a real browser, as shipped (side deck locked,
    tempers, traits and boss twists on), with the Difficulty lab's bot. No page errors, no stuck or NaN fights. The balance
    findings are reported to the owner, with no changes made yet: the late world goes from winnable to unwinnable at the
    Reactor Mauler, and the final boss is weaker than the regular enemies around it.
- **Talent tree** (owner: "make the talent tree easier to navigate, more compact and clearer and easier to use"; then "placement
  of momentum could be off to the side on the same level"). New `assets/talent-tree.js` (after `ui-clarity`) rebuilds the
  Character page's talent section:
  - One header with the points to spend, the points spent and Reset (Reset now asks first).
  - A tab per branch with its points and how many talents are ready; only that branch's tree shows.
  - Small icon tiles with their rank, a green + on any you can learn now, and locked ones greyed.
  - Each row labelled with the branch points it needs (🔒 until reached), with straight lit lines.
  - A details panel beside the tree (pinned to the bottom on phones) with what the talent does, a ✔/✖ checklist of what it
    needs, and Learn. Hovering previews a talent; tapping a glowing talent a second time learns it.
  - A talent needing the same points as the one it follows sits beside it on that row: Momentum by Edge Calibration, Overdrive
    Pulse by Twin Overcharge, Echo Protocol by Recovery Protocol. Each branch is two rows shorter and fits on a laptop screen.
  - The old big banner and path chips are gone. `inspectTalent`, `#talentDetail`, `#learnTalent` and `#resetTalents` keep their
    names. `tests/talent-tree.test.cjs` (desktop and phone); `ui-clarity` reads `.tt-node`.
- **Map zoom** (owner: "zoom in and out on the map using the scroll wheel"): the wheel zooms the Map screen round the cursor (it
  used to need Ctrl). Shift + wheel and sideways trackpad swipes still scroll; dragging with the mouse moves the map, and a drag
  never clicks. `tests/map-wheel.test.cjs`.
- **Objects** (owner: "add a very light opaque glow to interactable objects and make the area consistent as to where you can
  interact with each object"):
  - Every object not yet used wears one soft pale halo (`layout-polish.css`, last rule). The Round 383 tint was too faint to
    see, and chests had lost theirs. Waypoints keep their pulse.
  - Interaction is one rule, `nearObject` in `assets/item-reach.js`: an object opens when the hero's body comes within
    `INTERACT_GAP` (10px) of its picture box (`cityItemBox` in the generated worlds, 56/76px elsewhere). It replaces the
    old 38/40/48px circles round each centre, so a big merchant no longer needs you inside its picture and a small chest no
    longer opens from far off. Used by relics, chests, points of interest, the merchant, the Cardsmith, the city's board,
    breakers and vault, the relay switches, quest NPCs and quest givers. `tests/interact-reach.test.cjs`.
- **A third Nexus Waypoint** (owner: "lets add a 3rd waypoint, try to add waypoints within a few rooms of a boss"): new
  `assets/boss-waypoints.js` (right after `waypoints.js`).
  - Every world gets a waypoint two rooms from its final boss (three or one when no room two away is free), alone in its room:
    no point of interest, merchant, Cardsmith, chest, relic, switch, quest NPC or patrol.
  - After a loss sends you to the world's start, you can teleport straight back to the boss.
  - The room comes from the room map and the journey's seed (`lateWaypointRoom`, `NEXUS_POINTS[world].late`, `nexusKeys`).
    The waypoint lists, discovery, travel and god mode use all three.
  - `tests/boss-waypoints.test.cjs` checks six worlds on three seeds.

## Round 639: Elaris's two mini-bosses get their own art (ChatGPT, work queue job 3)

- PR #424: the Tidebound Warden (a crested heron in teal and cream) and the Gale Sovereign (a moon-marked grey moth) have their
  own 4-frame walk sheets (`assets/monsters/elaris/tidebound-warden.png`, `gale-sovereign.png`; centred in every frame, the size
  class of the creatures they are named for). They wore the Drowned Heron's and the Storm Moth's sheets. Wired through two new
  art keys (`tideboundArt`, `galeSovereignArt` in `assets/tile-worlds.js`); the regular Drowned Heron and Storm Moth keep theirs.
  `SPRITE_VERSION` 639; `tools/enemy_sizes.py` re-run; sprite audit clean; elaris-wildlife and world-cards pass.
- Round 637's balance check, now in: the Difficulty lab on Neon Aftermath (30 fights each) gives the same win rates with the
  side-deck lock as without (every fight within a few percent), so world 1's difficulty is unchanged.

## Round 638: ChatGPT's mirrored left walk and three steadier creatures (work queue jobs 1 and 2)

- PR #421: the hero's right-to-left walk is now his left-to-right walk mirrored, with the Aetherlink moved to the near wrist
  (owner, Rounds 634-635). Checked: only the left row changed; the feet stay on one line; each frame's body sits where the mirrored
  right frame's does; at game size the gait matches the right walk. The six looks' left rows were refitted to it (with all six
  worn, 0-2% of the khaki shows; only row 2 of each changed). One small flaw: the far forearm, where the gauntlet was painted
  out, is a flat skin-coloured patch with a dark mark, barely visible at game size; queued for ChatGPT to tidy.
- PR #422: one frame each re-placed for the Circuit Thornling (frame 1, partly: further would clip it), the Lunar Enforcer and
  the Hollow Hour (frame 2), so they no longer jump sideways. The Hollow Hour's frame 4 still sits a little left (minor).
- The pictures changed under the same names, so the versions are raised: `HERO_WEAR_VERSION` and `SPRITE_VERSION` (638), each
  look's `v` (`tools/hero_look_add.py --rebuild`; `--check` passes), the hero sheet's and the scripts' tags. Proofs in
  `tools/art-refresh/reviews/hero-left-walk-r634/` and `creature-registration-r636/`. hero-walk, hero-wear, hero-wear-renderer,
  helmets, gear-sheet, circuit-thornling and the sprite audit pass.

## Round 637: the side deck is the reward for clearing world 1 (owner: "can we introduce the side deck as a reward for clearing world 1 and opening the portal to world 2")

- The owner chose that all three wait: until Neon Aftermath's final boss, the Thorn Warden (whose defeat opens the portal to
  Solaris), is beaten, there is no side deck, no Pitch or Aether and no enemy afflictions (`sideUnlocked`,
  `SIDE_UNLOCK_BOSS` in `assets/aether-deck.js`). Afflictions stop at `scheduledRider`; no Pitch buttons and no unspent-energy
  Aether; the Aether panel stays in the battle screen hidden (the layout places the log and the turn bar round it) and the
  side column isn't built; no side-card drops and none at the merchant (`merchantStock`, `assets/exploration.js`); the Deck
  screen shows a locked panel saying how to unlock it.
- Beating the Thorn Warden unlocks them: the reward screen says so, naming the three starter side cards, and a guide (Pitch,
  Aether, the side deck, afflictions) opens once the battle closes, after any other pop-up that battle brought (it waits until
  the screen is free, and counts as seen only once shown). Saves past the city, and any fight outside it, are unlocked.
- The test harness keeps the old behaviour unless `SIDE_LOCK=1` (`NO_SIDE_LOCK`, like `TEMPER`), so tests written for
  afflictions in the city still hold; `tests/side-unlock.test.cjs` covers the lock, the unlock and the guide (harness and
  browser). `ui-clarity` sets it on its page.
- Also fixed three tests already failing on `main`: `more-quests` and `save-progress-bugs` still looked for quest givers among
  the world's objects (quests come from NPCs since Round 613: `questGiverObjects`), and `sprites/manifest.json` was rebuilt for
  this week's new art.

## Round 636: pull requests are Claude's to handle; every graphics job queued for ChatGPT (owner)

- Owner: "you can handle that moving forward, i don't use PRs or read them". Written into `CLAUDE.md` (Working conventions):
  Claude reviews ChatGPT's PRs, brings in what passes and closes each once its work is in, with a one-line comment saying
  where it went. The 25 open PRs were closed: #393-#411 (all in the game, Rounds 618-628, or replaced) and #318-#365 (the
  layered-hero gear approach rolled back in Round 603).
- Owner: "re check all of the graphics from gpt and make sure it has work to do". Every enemy sheet the game uses (56) was
  checked frame by frame; `tools/sprite_audit.py` is clean. Found: three creatures that jump sideways in one frame (the Circuit
  Thornling, the Lunar Enforcer, the Hollow Hour); two mini-bosses with no art of their own (the Tidebound Warden wears the
  Drowned Heron's sheet, the Gale Sovereign the Storm Moth's); only the Sunwrapped Revenant has battle poses (attack, recoil),
  none of the 20 bosses; five helms with no look. With the hero's left walk, `CHATGPT-NOTES.md` now starts with a WORK QUEUE
  of the five jobs in order, each with its files.

## Round 635: the left-walk note made plainer (owner: "we need it mirrored but with the aetherlink")

- `CHATGPT-NOTES.md`: the left walk is the right walk mirrored in full, with the one correction that the Aetherlink gauntlet
  moves to the near arm (his left arm, toward the viewer when he walks left). Round 634's note kept today's upper body instead.

## Round 634: a note for ChatGPT: redraw the hero's right-to-left walk as a mirror of his left-to-right walk (owner)

- Owner: "fix the right to left movement of the main character, that back leg is strange, need to mirror left to right
  movement". Not done in code: flipping the right row would move the Aetherlink gauntlet to the far arm and the pouch to the
  wrong side, so it is a redraw (art is ChatGPT's job). `CHATGPT-NOTES.md` has the job at the top (the legs and stride from
  the mirrored right walk, the upper body as the left view has it, same cell size and feet line, then the six looks' row 2
  refitted), with a comparison sheet in `tools/art-refresh/reviews/hero-left-walk-r634/`. `NOTES.md` records it.

## Round 633: a slower walk up and down the screen (owner: "up and down seems too fast can that be a little slower")

- Walking up or down the screen now takes a pose every `HERO_STEP_PX_VERTICAL` (13px) moved instead of 9px: about 30% slower
  steps; left and right stay at 9px (`heroStepPx` in `index.html`). The poses are counted as he goes (`heroWalkSteps`, was
  the total distance), so turning between the two never jumps his stride. `tests/hero-walk.test.cjs` moves him one step's
  length for each direction; hero-walk and hero-wear pass.

## Round 632: the hero's steps follow the ground he covers (owner: "is there a way to smooth out the main character walk by adjusting the timing?")

- The walk stepped on the clock (0.085s a pose): a cycle took 0.68s while he moved 119px at 175px/s, but his feet cover about
  70px a cycle at the size he's drawn (the side view's feet at most 47px apart, less a foot's length, twice), so he skated.
  `animateHero` (`index.html`) now advances a pose every `HERO_STEP_PX` (9px) of ground covered (`heroWalkDist`): a cycle of
  72px, 0.41s at full speed, and slower when he is (diagonals, sliding along a wall, a tap route), so his feet stay put. Across a
  door or a jump it counts what his speed would cover. A short stop keeps the stride where it was, so he picks it up again
  instead of starting over. (The front and back views can't match the ground exactly: their feet move toward the viewer.)
- `tests/hero-walk.test.cjs` moves him one step's length per call; hero-walk, hero-wear, hero-wear-renderer and helmets pass.

## Round 631: no street furniture drawn into a parked car; quest NPCs placed by the object rule (owner: "can we have a rule adjusted to make sure this kind of object overlap doesnt occur")

- The owner's example: a vending machine on the sidewalk drawn into a parked armoured car. Street furniture kept from cars only
  by the distance between their feet (40 x 30px), but a picture rises far above its foot (a lamp 80px). The new rule compares
  pictures: no lamp, traffic light, sign or piece of clutter comes within `CITY_SPRITE_GAP` (4px) of a parked car's picture, in
  this room or the next (a post near a seam reaches over it). Clutter that would touch a car swaps for the biggest piece that
  clears it (and the buildings), else is left out; a post that would is left out (`assets/chrono-gen.js`, `cityStreetFurniture`).
- The boxes are measured from the art: `CITY_CAR_BOX` covers the tallest car picture (35px above its foot, 24 below; the old
  box allowed 20 either way) and `CITY_FURNITURE_ASPECT` holds each furniture picture's width over height (the old boxes allowed
  0.4 for posts and 1.2 for clutter; a lamp is 0.57, the widest clutter 1.64). `citySpriteBoxes`, the rule that keeps
  interactable objects clear of sprites, uses the same boxes now.
- The owner's second example was the city Courier, whose pink parcel is part of his own picture. But quest NPCs were the one kind
  of object not placed by the shared rule (`cityFixSpot`, now also `globalThis.cityFixSpot`); their spots now go through it, with
  their size in `CITY_ITEM_PX` (`npc`: 68, the gold mark included), and a spot is only kept once checked.
- `tests/sprite-overlap.test.cjs`: every generated world on seeds 77 and 2, no furniture picture touching a car's and every
  quest NPC clear (run against the old code, seed 77's city had lamps drawn into cars in several rooms). city-furniture,
  city-layout, quest-npcs, item-placement and city-buildings pass; playtest-walk city and vespera (seed 2) clean.

## Round 630: an Aetherlink crystal in every world's vault (owner: "add 1 to the world vaults")

- Aetherlink crystals came only from elites (6.4% each; about 77 elite patrols in the whole game, so about five crystals a
  playthrough for five sockets). Every world's vault (the Afterlight Vault, the Sunvault, the Gale Strongbox, the Heartwood
  Hollow, the Stormlocked Strongroom, the Chrono Vault) now also holds one: Assault in Neon Aftermath and Elaris, Aegis in
  Solaris and Vespera, Capacity in the Sky Isles and the Chronospire, so two of each. Its rarity is the usual roll (80%
  Uncommon, 17% Rare, 3% Epic) taken from the journey's seed, so the open vault names the crystal before you take it
  (`VAULT_CRYSTAL_TYPE`, `vaultCrystalPreview`, `takeVaultCrystal` in `assets/city-nights.js`, used by `assets/world-relays.js`).
- `tests/city-nights.test.cjs` and `tests/world-relays.test.cjs`: each vault names and gives exactly one crystal of its type.
  crystals-touch-boss and rebalance pass.

## Round 629: a World of Warcraft-style Gear screen (owner: "revamp the gear area so it looks more like how you equip gear in world of warcraft")

- `showGear` (`assets/gear.js`) is now a character pane: the hero in the middle, drawn as he looks (his sheet with every worn look
  layered on) and turned with ⟲ ⟳; square item slots down both sides (Helm and Shirt left; Gloves, Belt, Pants and Boots right);
  an Attributes / Offense / Defense panel beside him; the bags below (16 squares, only what is found and not worn).
- Quality colours as WoW's, from the world a piece comes from (Neon Aftermath and Solaris uncommon green, the Sky Isles and Elaris
  rare blue, Vespera and the Chronospire epic purple; a final boss's helm one step up, the Chronoguard Helm legendary orange),
  on names and icon borders (`gearQuality`).
- Hovering a piece shows a WoW tooltip (`gearTooltip`): its name in its colour, slot and quality, its boost, its rule as a
  green "Equip:" line, its world's two-piece set with the pieces you hold and the set bonus (opening the final boss room), and
  where it comes from. A bag piece's tooltip is shown beside the worn piece's ("Currently equipped").
- Click a slot for a list of what fits it (or to take it off); click a bag piece to wear it; drag a bag piece onto its slot, or a
  worn piece onto the bags to take it off. On a phone the slots drop their names and the stats move below.
- The Aetherlink Gauntlet stays below as before. `tests/gear-sheet.test.cjs`; gear, ui-clarity, gear-rules, hero-wear and
  helmets pass; driven in the browser (flyout, turning, drag on and off; desktop and phone, no errors); the city playtest opens
  every menu with no errors.

## Round 628: ChatGPT's creature walks: the Riot Sentinel's fourth step and the Ember Jackal's twelve-step walk

- PR #410: the Riot Sentinel's walk repeated its second pose in frame 4. ChatGPT drew the passing step from the original
  draft; frames 1-3 are unchanged to the pixel, and all four now differ. Brought in as `assets/monsters/city/riot-sentinel.png`.
- PR #411: the Ember Jackal walks on twelve poses (`city/ember-jackal-walk12.png`, 12 frames of 258 x 344, the dog filling
  each frame as before), played by the `walk-twelve` class in `assets/elaris-wildlife.js` (`frames: 12`; a 12-step animation on
  the map and in battle, still under reduced motion). ChatGPT hadn't tried it in a browser: checked here on the map and in
  battle, the animation runs through the frames with no errors.
- `SPRITE_VERSION` raised to 628 (the Riot Sentinel's picture changed under the same name) and the script and style tags bumped
  (ChatGPT's own `jackal12` tags replaced). `tools/enemy_sizes.py` now measures twelve-frame `*-walk12.png` sheets too; re-run.
  `tests/ember-jackal.test.cjs` follows the new sheet; the 30 tests that touch creature art pass.

## Round 627: ChatGPT's Neon Visor: the full cyber set, helmet included

- ChatGPT's PR #408 fits the Neon Helm (`neonVisor`) to all 36 frames. Reviewed over the bare hero, view by view: it covers
  the whole head with no hair showing, the visor's glow sits on the eye line in the front and side views, the back view has
  none, and it keeps one shape as it moves with the head. Imported with `tools/hero_look_add.py` as `neon-helm`, its sources
  and proofs in `tools/art-refresh/neon-visor-36/`; `--check` passes for all six looks. In the browser the hero wears all six
  pieces at once, facing each of the four ways, with no errors. Tests: hero-wear, hero-walk, helmets, hero-wear-renderer.
- The other five helms (Sunforged, Galecrest, Thornward, Stormcaller, Chronoguard) have no look yet: worn, they leave the
  head as it is.

## Round 626: ChatGPT's graphite boots, gloves and belt: the whole cyber set is in

- ChatGPT's PRs #404 (boots), #405 (gloves) and #406 (belt), each one design fitted to all 36 frames, reviewed over the bare
  hero, view by view: the boots replace the brown shoes in every frame and stay under the trouser cuffs; the fingerless
  gloves cover both hands with the fingertips and the cyan Aetherlink left showing; the belt and its pouch replace the
  brown ones in every frame, with nothing left over. Imported with `tools/hero_look_add.py` as `cyber-boots` (Boots,
  Cloudstep Boots), `cyber-gloves` (Ember, Thornhide Gloves, Tempest Gloves) and `cyber-belt` (all three belts); their sources
  and proofs kept in `tools/art-refresh/armor-frames/` and `tools/art-refresh/graphite-belt-36/`. `--check` passes for all five
  looks. In the browser the hero wears all five at once, facing each of the four ways, with no errors.
- `tests/hero-wear.test.cjs` swapped to the Stormglass Belt to check an item with no look; every belt has one now, so the
  test takes its look away for that check.

## Round 625: the starter cards keep their original art (owner)

- Owner, on the 17 starter cards' original illustrations (Strike, Guard, Focus, ...): "older style is fine, its actually
  better". Recorded in `assets/cards/art-refresh.md` so they are not proposed for redrawing.

## Round 624: Elder Root's base picture; every card now has its own picture at every level

- A check of all 98 cards at all four levels against the picture the game shows found one gap: Elder Root's level 0
  borrowed level 1's picture. Canva drew a calmer version of its level 1 (same root and ruins, the glow almost out); the
  owner downloaded it; it is `assets/cards/level0/elderRoot.webp`, and `refreshedCardArt.elderRoot` is `[0,1,2,3]`.
  No missing files, placeholders, shared or copied pictures remain (Static's levels are one picture on purpose: it never
  upgrades). `cards.js?v=` bumped; `tests/card-art.test.cjs` updated.
- `assets/cards/art-refresh.md`'s status was from October and listed finished work as remaining; rewritten with the current
  status and how to add a picture. The 21 stale "pending" entries in `tools/art-refresh/prompts.json`, whose pictures exist,
  are marked complete.

## Round 623: Scorching Sands level 1 (Canva), the last of the four cards' pictures

- The owner's Canva Scorching Sands level 1 is in (`assets/cards/level1/scorchingSands.webp`), so Scorching Sands, Skydive,
  Wind Wall and Stormbell Toll have all 16 of their pictures. `cards.js?v=` bumped; `tests/card-art.test.cjs` lists the stages.

## Round 622: the upgrade levels for Scorching Sands, Skydive, Wind Wall and Stormbell Toll (Canva)

- Canva drew each card's levels 1-3 from its base picture (the base given as the reference, each level a stronger version of
  the same scene); the owner downloaded them. Matched to card and level by Canva's job number in each file name. 11 of the 12
  are in (512px WebP, `assets/cards/level<N>/<id>.webp`); Scorching Sands level 1 wasn't in the downloads, so that level shows
  its base until it comes (`refreshedCardArt`: a missing stage shows the one below). `cards.js?v=` bumped;
  `tests/card-art.test.cjs` lists the stages. All 11 are served; the compendium loads them as you scroll (lazy).

## Round 621: ChatGPT's redone cyber pants, the second worn look

- ChatGPT's PR #398 replaces #395 (sent back in Round 619): a new graphite trouser design fitted to all 36 frames. Checked the
  same way: the khaki left below the belt is 0-6% per frame (was 2-22%; what is left is mostly the brown pouch the measure
  also catches), the knee plates hold still on the knees, and the belt and pouch stay in front. Imported with
  `tools/hero_look_add.py` as `cyber-pants` (the Galeweave Pants and the Mossweave Pants), its sources and proofs kept in
  `tools/art-refresh/armor-frames/cyber-pants/`; `--check` passes. In the browser the hero wears the chest and the pants
  together. `hero-wear-looks.js?v=` bumped. Tests: hero-wear, hero-walk, helmets, hero-wear-renderer.
- Canva made the 12 upgrade pictures (levels 1-3) for the four cards of Round 620, each from its base picture; they wait in
  the owner's Canva folder to be downloaded.

## Round 620: real card art for Scorching Sands, Skydive, Wind Wall and Stormbell Toll (Canva)

- A check of every card against the picture the game shows found four cards that never had an illustration, only a flat
  placeholder symbol at all four levels. The owner's Canva paintings (prompts in the card style: detailed pixel art, no text)
  are their base art now, packaged to 512px WebP like the others (`assets/cards/level0/<id>.webp`) and listed in
  `refreshedCardArt` with stage 0 only, so levels 1-3 show the base painting until their upgrades are drawn.
  `cards.js?v=` bumped in `index.html` and `compendium.html`; `tests/card-art.test.cjs` lists them. The compendium loads
  all four at every level.
- Canva works through its connector, but it hands back only a small preview: the owner downloads each picture at full size.

## Round 619: ChatGPT's cyber pants (PR #395) reviewed and sent back

- Not imported: the original khaki shows through below the belt in every frame (2-22%, measured), the knee plates change
  shape and vanish between frames, and it reuses the rejected 36-pose trousers. What to redo, with the numbers, is in
  `CHATGPT-NOTES.md`; the comparison sheets are in `tools/art-refresh/reviews/cyber-pants-pr395/`.

## Round 618: the first worn look on the original hero, ChatGPT's graphite cyber chest

- ChatGPT's PR #393 drew one chest piece on all 36 frames of `protagonist-walk9.png` (as `CHATGPT-NOTES.md` asked in Round
  606). Checked frame by frame against the bare hero: the same graphite plate and cyan chevron in every frame, the swinging
  arm in front of the chest in the side views, nothing drifting. Imported with `tools/hero_look_add.py` as `cyber-chest`
  (shirt slot: the Sunwoven Shirt and the Timeworn Shirt), its sources and proofs kept in
  `tools/art-refresh/armor-frames/cyber-chest/`; `--check` passes. In the browser, equipping the shirt draws it on the hero.
  `hero-wear-looks.js?v=` bumped. Tests: hero-wear, hero-walk, helmets, hero-wear-renderer.

## Round 617: Vespera's quest NPCs (every world has its cast)

- The owner's Vespera sheet (Gemini) is cut into `assets/characters/npcs/vespera/`: a harbour hunter, a lighthouse lookout, a
  storm captain, a dock guard with a lightning halberd, a tide naturalist (her net's green mesh keys out; the rim reads as a
  net) and a ferry courier, each with a half-funny, half-serious story (`QUEST_NPC_WORLDS.vespera`). Every world's quests now
  come from NPCs. `tests/quest-npcs.test.cjs` covers all six worlds and checks the no-cast case by taking Vespera's cast away
  for one check; `node tests/playtest-walk.cjs vespera` reaches every NPC on seeds 2 and 77.
- Canva's image generator was tried on the same prompt (it now has a connector): the job took several minutes and its sheet
  had smaller, darker, less detailed characters, so Gemini's was used.

## Round 616: quest NPCs in the Sky Isles and the Chronospire

- The owner's Sky Isles sheet is cut into `assets/characters/npcs/sky/`: an isle marshal, a glider scout, a sky admiral, a deck
  veteran, a cloud tracker with her jar and a courier on hover boots. Gemini wrote a name label above each character, so the
  cutter now leaves out a band at the top of each cell (`TOP=95`).
- The Chronospire sheet is cut into `assets/characters/npcs/chronospire/`: a clockwork marshal, a gear apprentice with a wind-up
  bird, a chronomancer, a brass guard, a pendulum engineer and a pneumatic-post runner. The chronomancer's floating clock hands
  are small separate pieces, which the cutter used to drop as specks; `SHARE=.002` keeps them (the default stays 0.01).
- Each has a half-funny, half-serious story (`QUEST_NPC_WORLDS.sky`, `.chronospire`). Only Vespera is left without a cast, so its
  quests stay on its objects. `tests/quest-npcs.test.cjs` covers five worlds (Vespera is the no-cast case);
  `node tests/playtest-walk.cjs sky|chronospire` reaches every NPC on seeds 2 and 77.

## Round 615: Elaris's quest NPCs

- The owner's Elaris sheet (on magenta) is cut into `assets/characters/npcs/wilds/` (`KEY=magenta tools/cut_npc_sheet.py`): a
  forest warden, an elf scout, a druid elder, an old woodsman, a fox tracker with her fox and a messenger with his bird, each
  with a half-funny, half-serious story (`QUEST_NPC_WORLDS.wilds`). Elaris's quests now come from them; its objects keep their
  rewards. `tests/quest-npcs.test.cjs` covers Elaris; `node tests/playtest-walk.cjs wilds` reaches every NPC on seeds 2 and 77.

## Round 614: more room over the quest NPCs' mark (owner: "add a few more pixels between the quest exclamation point and the npc")

- A quest NPC's gold ❗ sits 6px higher (`top: -22px`, other objects' at -16px), so there is a small gap above the head
  instead of the mark touching it (`assets/quest-npcs.js`).

## Round 613: quest NPCs in Neon Aftermath and Solaris (owner: "implement what we have for now"; "no they should be seperate"; "rewards are seperate from NPCs, npcs only hold quests"; "they should each have a short story explaining why they need their quest completed"; "half funny half serious stories")

- `assets/quest-npcs.js` (loaded before `god-mode`): in a world with a drawn cast (`QUEST_NPC_WORLDS`: the city and Solaris for
  now) its six quests come from six people, each alone in a quiet room near the start (`questNpcRooms`, after the rooms Round
  350 gives the start-room objects), standing on open ground off the street and reachable (`questNpcSpot`, the generator's own
  object placement). They only hold quests: talking to one shows their story (half funny, half serious), the quest and its
  reward. The shrines, campfires, caches and sealed doors keep their rewards and give no quests there; worlds without a cast
  keep their quests on them. Each NPC is drawn about the hero's height (62px), with the gold ❗ while it has a quest, on the Map
  screen too, with a walkable pad round it.
- `questGiverObjects()` (quests.js's Quests screen counts the NPCs); `tests/playtest-walk.cjs` walks to every NPC.
- Tests: new `tests/quest-npcs.test.cjs` (six per world, one per quest, each alone and reachable, the objects give none, a world
  without a cast unchanged); `tests/quests.test.cjs` takes the city's quests from its NPCs; `tests/world-bugs.test.cjs` puts
  Vespera (generated since Round 610) with the generated worlds and checks the painted world's chest pad with its tiles switched
  back on (missed in Round 610).
- **Checked on every world** (owner: "run testing to make sure pathing is good on all worlds and that the edges are all
  beautiful"): `node tests/playtest-walk.cjs` on all six worlds, seeds 2 and 77 (and 9 for the city and Solaris with the NPCs):
  every room, door and object (NPCs included) reached, no problems, no page errors. `node tests/seam-check.cjs` on every
  generated world: Vespera none; the city 6, Solaris 26, Sky Isles 76, Elaris 33 listed stretches, the same counts as before
  Round 608, and looked at by eye they are building outlines, island rims and railings that fall on a room's edge (the ground,
  clouds and textures continue across). The tests that touch Vespera, quests and objects (57 files) pass.

## Round 612: the first quest NPCs cut (Neon Aftermath and Solaris)

- The owner's first two NPC sheets are cut by the new `tools/cut_npc_sheet.py` (3 x 2 on green; Gemini's thin grid lines are
  ignored, every piece of a character is kept, specks dropped) into `assets/characters/npcs/<world>/<role>.webp`, one per quest
  kind (see its README). Not in the game yet: they replace the quest-giving objects once every world's sheet is in.

## Round 611: quest NPC prompts (owner: "lets create NPC sprites that will be the new quest sources ... each world will need its own set of still NPCs")

- `tools/art-refresh/quest-npc-prompts.md`: one prompt per world, each a sheet of six still standing NPCs, one for each of the
  world's six quests in `QUEST_ORDER` (bounty hunter: hunt; scout: first mini-boss; the world's leader: final boss; veteran:
  elites; tracker: one species; messenger: second mini-boss), themed per world, the hero's height. Elaris's on magenta.
  When the sheets are back, the NPCs replace the shrines, campfires, caches and sealed doors as quest givers.

## Round 610: Vespera on the generator (owner: "can we build the next world with prompts?")

- The owner's eight Vespera sheets are cut into `assets/environment/vespera-gen/` (see its README): 8 ground textures and 5 edge
  strips, 32 buildings in four quarters (harbour market, homes, storm works, tide shrines), 8 ruins, 8 walkable gardens, yard
  pieces and clutter, 4 landmarks, carts, trees, rooftop kit, lamps and posts, and the pier in six pieces.
- `GEN_THEMES.vespera` (`assets/chrono-gen.js`): Elaris's machinery on Vespera's own rooms (51, 9 x 6, three cut), three sea
  inlets crossed by piers, its own textures, colours, sizes and map colours (`MAP_LOOK.vespera`); played by default
  (`GEN_VESPERA_LIVE`, `assets/city-gen.js`). The pier keeps its road's width on short crossings (Round 608's trim).
- Checks: `tests/gen-theme-contract.test.cjs` passes for Vespera; `node tests/playtest-walk.cjs vespera` reaches every room, door
  and object on seeds 1, 2, 9 and 77; `WORLD=vespera node tests/sky-bridges.cjs` (now any world) finds nothing parked against a
  pier; `THEME=vespera node tests/city-atlas.cjs` paints it. A room by eye: `tools/art-refresh/vespera-gen-round610.png`.
- Not used yet, as in Elaris: the sea-rock bank strip (a strip bent round a curving shore breaks up, Round 507).

## Round 609: Vespera's art prompts for the generator (owner: "can we build the next world with prompts?")

- Vespera (world 5, the storm coast) is the next world for the generator. `tools/art-refresh/vespera-gen-prompts.md` holds its
  eight prompts, each complete on its own, in the same sheet layouts as Solaris, the Sky Isles and Elaris (so the same tools cut
  them): ground textures, edges, two building sheets (harbour market, homes, storm works, tide shrines), yard pieces and clutter,
  ruins and walkable gardens, landmarks/vehicles/trees/rooftop kit, and both piers in one picture (Round 585's bridge rules).
  The look follows the owner's Vespera tiles (Round 227); every sheet is on flat green, as the art is violet.

## Round 608: Sky Isles bridges as wide as their road, and nothing parked against them (owner: "bridge in this image is over a tile and that tile is showing"; "you also have objects too close to bridges or under them"; "theres a car underneath and you cut off part of the bridge")

- Checked the Sky Isles: their tests pass, every door and object was walked on five seeds (1, 2, 9, 77, 1234) with no problems.
- **Bridges narrower than their road.** On a short crossing the Round 584 reach rule shrank the whole bridge by one factor, so
  it came out narrower than its road and a row of the road's floor tiles showed beside it over the sky. Now the end pieces'
  plain deck inside the pylons is cut shorter instead (`genBridgeEnds`, the theme's `bridgeTrim`: east-west ends 185 source px
  each, north end 200, south end 100), so the bridge keeps its road's full width; the landing plates outside the pylons are
  never cut (owner: "you cut off part of the bridge"). Only a crossing too short even for that still scales the bridge.
- **Nothing under or against a bridge.** Every bridge's whole picture in a room is `genBridgeBoxes` (the painter's own rules);
  interactable objects already kept clear of it, and now parked cars and street furniture (lamps, signs, clutter) keep
  `CITY_BRIDGE_CLEAR` (12px) from it too.
- `tests/sky-bridges.cjs [seeds]` paints every Sky Isles room and fails on any road or kerb showing over the open sky outside
  a bridge (it reads where each bridge is drawn, `GEN_BRIDGE_LOG`) and on any car or post against a bridge. Before: 10-16 rooms per
  seed; after: none on seeds 1, 2 and 77. Before/after picture: `tools/art-refresh/sky-bridges-round608.png`.

## Round 607: Gemini's armour frames scrapped (owner: "scrap our gemini generated images, they are not consistent")

- `tools/art-refresh/armor-frames/cyber-chest/` (Gemini's pictures and the cut frames 1-4 and 10) is deleted. CHATGPT-NOTES.md
  now asks ChatGPT to design the chest plate itself from the description, frame 1 first, with no Gemini references.
  `tools/armor_frames.py` stays for checking and cutting its frames.

## Round 606: ChatGPT asked for every armour item on the 36 frames (owner: "let it know we are rolling back to the 36 frames and see if it can generate 36 frames with armor items on them")

- CHATGPT-NOTES.md: the hero is the original 36-frame sheet again; every armour item (the cyber set and the six helms) is asked
  for, drawn one frame at a time on all 36 frames, designed once per direction (frames 1, 10, 19, 28) and kept identical, cut to
  one overlay per look and checked with `tools/hero_look_add.py`. The chest plate first.

## Round 605: the chest armour's frames handed to ChatGPT (owner: "maybe we can ask chat gpt to create the chest armor 1 frame at a time and keep it consistent")

- Gemini drifts between frames (frame 4's plate came back redesigned), so the remaining frames are asked of ChatGPT in
  CHATGPT-NOTES.md: the same per-frame process (`tools/armor_frames.py source`, its image model with frames 1-3 and 10 as references,
  `frame` to check and cut, `preview` to compare with the neighbours), and frame 4 redone.
- `tools/armor_frames.py`: Gemini's picture is lined up with the frame (a few px and a few percent, one scale for both sides)
  before cutting, and a picture already used for another frame is refused. Frames 1-4 and 10 are cut.

## Round 604: armour one frame at a time with Gemini, the tool (owner: "start adding armor 1 frame at a time with gemini")

- `tools/armor_frames.py`: `source N` makes frame N of the original hero (frames 1-36 row by row: down 1-9, left 10-18, right
  19-27, up 28-36) as a 1024 x 1024 picture on green for Gemini; `frame LOOK N result.jpg` cuts the armour out of Gemini's
  repainted frame by its colours (gunmetal, cyan) inside the shirt's area, with a smoothed outline and a dark rim, after checking
  Gemini kept the hero's outline (95%+ overlap); `preview` shows the frames done on the hero; `build` writes the look's overlay
  once all 36 are done, for `tools/hero_look_add.py`. The hero keeps his own face, hair and belt (whole Gemini frames would
  flicker and couldn't stack with other gear).
- The cyber chest plate: frames 1 and 10 done (`tools/art-refresh/armor-frames/cyber-chest/`, Gemini's pictures in `gemini/`).
  Not in the game until all 36 are done.

## Round 603: the gear rolled back to the original hero (owner: "roll back all of our gear implementation and start back from our base sprite sheet and start adding armor 1 frame at a time with gemini")

- The game draws the original hero again, `assets/characters/protagonist-walk9.png` (9 columns: idle and an 8-step walk at
  0.085s a step), the sheet the owner pointed to. No gear is drawn on him: `assets/hero-wear-looks.js` lists no looks.
- Rounds 598-602's four-step hero (both sheets) and its eleven looks are moved to `unused assets/characters/hero-four-step/`.
- What stays: the simple drawing (`assets/hero-wear.js`: the base, then each worn look's overlay in slot order; the grid now
  comes from `HERO_WEAR_GRID`) and `tools/hero_look_add.py`, now on the 2304 x 1024 grid with looks in
  `assets/characters/looks/<look>/`. New armour from Gemini, one frame at a time, goes in through it.
- Tests: hero-walk (9 columns, all four directions through 8 poses), hero-wear (no looks; the drawing checked with a stand-in
  overlay registered by the test), helmets (a helm without a look leaves the hero as he is), hero-wear-renderer (the grid).

## Round 602: frames 8 and 10 removed (owner: "8 and 10 are complete junk, remove and send new sheet")

- The hero sheet's frames are numbered 1-20 row by row (down 1-5, left 6-10, right 11-15, up 16-20). Frames 8 and 10, the left
  walk's two passing poses, are blanked in `hero.png` and `hero-beltless.png`; the left walk alternates its two strides (7 and 9,
  `HERO_WALK`). Their redraw is asked for in CHATGPT-NOTES.md. `HERO_WEAR_VERSION` and the sheet's `?v=` are 602.
- `tests/hero-walk.test.cjs` checks each direction's poses through `animateHero` with a fixed step (it was still flaky: a pop-up or
  the room's edge could pause the real walk in a random world), then the real keyboard walk and a tap route.

## Round 601: ChatGPT's side-view trousers and boots in the game; the left walk's last pose still on the stopgap (owner: "the last row of frames is using strange legs and is all wrong")

- ChatGPT's PR #375 merged in (`tools/art-refresh/wearable/side-view-corrections/`): new hero sheets (only the left row's column 4
  changed), the cyber trousers and boots with redrawn side views, and the other nine looks re-checked. All eleven looks were
  added with `tools/hero_look_add.py`, so the Mossweave/Galeweave trousers and both boots now show on the hero.
- The redrawn left passing pose (column 4) was made from existing pixels (ChatGPT had no image credits), and the owner found its
  legs wrong. The left walk keeps playing column 2 twice (`HERO_WALK`). The redraw, a too-bulky hip shell on the right-facing
  trousers and the left passing pose's smeared trouser legs (owner: "leg armor is a bit off here too") are asked for in
  CHATGPT-NOTES.md; the trousers stay on meanwhile.
- `HERO_WEAR_VERSION` 601 and the sheet's `?v=601`, so browsers fetch the new sheets.
- `tests/hero-walk.test.cjs` was flaky (on main too): a random city could stop the hero against a wall or at a door. It now holds
  him mid-room while it reads the poses. `tests/hero-wear.test.cjs`: trousers and boots show, trousers first.

## Round 600: ChatGPT's to-do list (owner: "give notes to gpt to fix everything you need fixed")

- A numbered TO DO NOW list at the top of CHATGPT-NOTES.md: redraw the left walk's column 4 (both hero sheets), refit that cell in
  every look, redraw the cyber trousers' side views, fix the boots' side views, check every side-view cell at 256px and 84px, and
  hand over one PR checked with `tools/hero_look_add.py`.

## Round 599: the left walk's odd step (owner: "right to left walk still has that strange step")

- In ChatGPT's left-facing row the last pose (column 4, meant to be the second passing pose) is drawn as a second wide stride, so
  the walk went stride, pass, stride, stride. Until it is redrawn the left walk plays stride, pass, stride, pass, using the
  row's good passing pose twice (`HERO_WALK` in index.html: the poses each row walks through). Worn gear follows, as it is drawn
  per pose. The redraw is asked for in CHATGPT-NOTES.md.
- `tests/hero-walk.test.cjs`: walking left uses columns 1-3 and never column 4.

## Round 598: the four-step hero in the game, with ChatGPT's chest, belt, gloves and six helms (owner: "Use the good parts")

- ChatGPT's PR #371 (the Round 594 request) merged in: `tools/art-refresh/wearable/hero-four-step/`. The hero sheets and the
  chest, belt, gloves and six helms are used; the trousers and boots are not (stitched-rectangle legs and a floating boot in the
  side views) and went back with notes in CHATGPT-NOTES.md. Those items show no look for now.
- The game's hero is `assets/characters/hero/hero.png` (1280 x 1024: rows down, left, right, up; columns idle and a four-step
  walk). The map sprite is 420 x 336 at 84px a cell, and the walk steps every `HERO_STEP` (0.17s), about the old stride.
- `assets/hero-wear.js` draws the base, then each worn look's overlay in slot order (pants, boots, shirt, belt, gloves,
  helmet). With a belt look worn the base is `hero-beltless.png`. Gone from the game: clear patches, default layers, the layered
  base and the recipe drawing (recipes were fitted to the old sheet). Pictures not on the 1280 x 1024 grid are refused, so the
  plain hero shows instead.
- `tools/hero_look_add.py` adds a hand-off folder (`overlay.png` + `manifest.json`) as `assets/characters/hero/looks/<look>/`,
  checks it (size, every one of the 20 poses drawn, items real, of the slot and in one look only) and writes
  `assets/hero-wear-looks.js`. `--check` and `--rebuild` as before.
- The 36-frame process stays for the Gear Studio only. Its registry moved to `gear/legacy-looks.js`, and `tools/wearable_add.py`
  writes there; the Studio still shows the old sheet.
- Tests: hero-walk (5 columns; each direction steps through 4 poses), hero-wear (the new check; what the game draws equals the base
  and overlays exactly, the beltless base with a belt; trousers and boots show nothing), helmets (every helm has a look),
  hero-wear-renderer (the new grid), gear-page and wearable-tool (the legacy registry).

## Round 597: clean cuts for anchored gear, the helm set by the back of the head (owner: "you are still cutting with too much precision, too many random pixels, we need clean cuts"; "the helmet seems to shift to the left a bit")

- `tools/gear_anchors.py` cuts no more pixel by pixel. A still is one solid piece (`solid_still`): holes filled, specks
  dropped, the outline smoothed (`clean_alpha`, `CLEAN_SIGMA` 2px, pieces under `MIN_PIECE` 40px dropped), the colour inside
  filled from the nearest drawn pixel (no see-through spots), a 1px anti-aliased edge and a crisp dark outline.
- The arm drawn back over a chest piece is one smooth shape (`front_mask` through `clean_alpha`, `ARM_SIGMA`), never single
  pixels; the plate is no longer trimmed to the body's outline (that made its ragged edge).
- Helms: the head's width is measured from its outline; in the side views the helm's back sits on the back of the head and its
  visor reaches forward past the face (it had been centred, so it sat 1-2px forward/left); front and back stay centred. The
  hero's own head sways up to 5px in the walk frames, and the helm follows it.
- Previews re-made in `tools/art-refresh/wearable/anchor-test/`. Still not in the game.

## Round 596: the anchored helm fitted to the head (owner: "the helm front has the eye visor at the neck")

- The Round 595 test borrowed the old helm look's idle frame, which was sized too tall, so the eye slit sat at the mouth.
- Now each helm still comes straight from its 2x2 atlas and is fitted once per direction (`helm_stills` in
  `tools/gear_anchors.py`): scaled by one factor to the head's width (`HEAD`, x 1.1, `HELM_WIDEN`), and placed so its glowing
  eye slit sits on the hero's eye line (`HEAD[view].eye`, read over a ruler; the back view uses the front's slit height).
  The atlas's faint halo is ignored when measuring. The helm now also covers the hair in the side views.
- Previews in `tools/art-refresh/wearable/anchor-test/` re-made. Still not in the game.

## Round 595: anchor-point gear, a prototype (owner: "lets try it and see how it goes")

- Why: an image generator can't draw the same item consistently on 20 or 36 walk frames, but it draws one still well. Rigid
  gear (helms, chest plates) is one still per direction, placed on every frame at its body part's anchor, as Stardew
  Valley's hats and most games' weapons are.
- `tools/gear_anchors.py anchors` measures the anchors: for each direction the idle frame's head (helmet template) and torso
  core (middle of the shirt template) are matched against every walk frame; the torso is searched only within 5px of the
  head's shift, so a swinging arm can't pull it away. Written to `assets/characters/wearable/anchors.json`.
- `tools/gear_anchors.py preview OUT` places the Neon Helm (its idle still) and a chest plate (one still per direction,
  assembled from the existing chest look) on every frame; hero pixels that differ from the anchored idle torso (forearm,
  hand, Aetherlink) stay in front of the plate; the plate is trimmed to the body (3px).
- Result for the owner: `tools/art-refresh/wearable/anchor-test/`. Clean front and back views, the helm right on every
  frame. Still to fix: hair showing under the helm in side views (a hide-hair mask per direction), the left walk's twisted
  frames 3-5, a sliver behind the back in two right-facing frames. Not in the game yet.

## Round 594: the simple gear process asked for (two hero sheets, four-step walk, overlays only)

Owner: "lets try to go to 4" (walk frames), "we also need to remove the utility belt because you struggle to replace that area with new
belt gear", "we need to simplify the entire process, the cuts are too complex", "the hero can keep the belt however when we get a new
belt it will be built over the beltless sprite". A beltless hero made by patching (Round 559's base plus restored hands) still showed a
key chain and a pouch outline: patching finished art is the complexity. CHATGPT-NOTES.md now asks ChatGPT for two pixel-aligned hero
sheets (with and without the utility belt) on a 1280 x 1024 grid of 5 columns (standing + a four-step walk), an even walk in every
direction (today's left-facing row bobs and twists), and gear as plain overlays that cover what they replace, belts drawn on the
beltless sheet. The game changes when the art arrives; nothing in the game changes in this round.

## Round 593: the layered hero (gear as one overlay per slot; never the bare base)

Owner: "i want to implement a technique that allows us to integrate new gear easily by overlaying parts, i asked it to create a clean
base to do that with but that looks monstrous, is there a way for us to fix this?", then "lets try it". ChatGPT's PRs #364/#365 made
a bald, barefoot, slimmer hero to fit gear to. It is now used only underneath:
- `tools/wearable_add.py` (`layered_parts`, `write_layered`, run by `--rebuild`) makes `assets/characters/protagonist-walk9-layered.png`:
  today's hero everywhere except inside the gear slots' areas (the fit templates; the Aetherlink excluded), where ChatGPT's
  underlayer is (`tools/art-refresh/wearable/underlayer/hero-underlayer.png`), and a default layer per slot
  (`assets/characters/wearable/default-layers/<slot>.png`): today's hero's own pixels there. Overlaps go to the earlier slot in
  drawing order (later gear covers them anyway; a cuff stays when only boots are worn); the belt's are exactly the brown belt.
  Today's hero is drawn at alpha 252-253: nearly solid (248+) counts as solid, or the underlayer showed through.
- The game (`assets/hero-wear.js`) and the Gear Studio's wardrobe draw on the layered base, with each empty slot's default layer;
  wearing a piece removes only its slot's default. `HERO_WEAR_LAYER_V` versions the files.
- `--check`: with nothing worn the layered hero looks like today's (largest difference 5.9/255 on the game's background); the files
  must match what the templates and underlayer give. `tests/hero-wear.test.cjs`'s boots-alone check now follows the layered drawing.
- The current cyber set and the Neon Helm look as before or better on it; a little of the underlayer's khaki shows at the waist in
  some side frames (where the cyber trousers don't reach). ChatGPT asked (CHATGPT-NOTES.md) to fit gear to today's hero's outline.

## Round 592: ChatGPT's belt fix (#361) sent back

Owner: "Check gpt notes", then "Looks bad" about the new belt. PR #361 (the belt drawn behind the hands and the Aetherlink) passed every
automatic check but showed old brown leather beside the new pouch in the side walks, speckled pixels round the pouch, and a plain
black strap from behind; PR #362 (rig upgrade) came with it. Neither imported. CHATGPT-NOTES.md lists the faults with a review sheet
(`tools/art-refresh/wearable/belt-361-review.png`) and how to catch them before handing over.

## Round 591: ChatGPT's set polish: waistband, boot edges, original fingers under the gloves

Owner: "Check on gpt". ChatGPT/Codex's PR #359 (`tools/art-refresh/wearable/set-review/`): the cyber trousers fill the tan
waistband strip that showed between the chest armour and the belt; ten brown boot-edge pixels covered; and the cyber gloves gain a
`cleaned.png` that puts back 985 of the hero's own finger pixels which the beltless base (Round 559) had painted over. Dry-run with
proofs, then imported with `--from`; `--check`, hero-wear, hero-wear-renderer, wearable-tool, gear-page, gear and helmets pass
(browser checks required). With nothing worn the hands were already right (the default belt's patch restores them; 13 near-invisible
pixels differ from the original hero), so the base stays as it is.

## Round 590: the Neon Helm's cheek and chin guards (front view cut flat)

Owner: "Helm is cut wrong on the front view". The helm's cheek guards ended in a flat cut right under the visor. Cause: the helmet's fit
template was the head above the shirt (Round 571), and ChatGPT's rig scales a part to its template and cuts it to exactly that shape,
so in the front view (the collar rises at the sides of the neck) the guards were cut off. Permanent rules, for every helm to come:
- **The helmet template reaches below the head** (`HELM_CHIN` = 16px in `tools/wearable_add.py`, deepest at the middle of the head's
  width, a third of that at its sides), over the neck and collar, where a helmet's guards hang. Templates rebuilt (`--rebuild`).
- **The rig sizes a helmet by the head alone** (`rig/fit_atlas.py`: the template less the shirt's) and below the head keeps the
  drawing's own outline, only where the drawing has pixels. (First tried without this: the whole helm grew to the taller template
  and its visor dropped to the collar.) Helmet profile recalibrated (`rig/calibrate.py profiles --slot helmet`); the rig's test checks
  full coverage of the head for helmets. Its three tests pass.
- The Neon Helm rebuilt from ChatGPT's own `source-atlas.png` with `prepare_gear.py` and re-imported; every view looked at by eye.
  `--check`, hero-wear, hero-wear-renderer, wearable-tool, gear-page and helmets pass (browser checks required).

## Round 589: ChatGPT's Neon Helm in

Owner: "Chat gpt says it's done". ChatGPT/Codex's PR #356: the Neon Helm (`neon-visor`, slot `helmet`, item `neonVisor`) over all
36 poses, with a `cleaned.png` that recolours only the hair's soft edge round the head (same alpha), so no blond fringe shows; plus
its reusable fitting rig (`tools/art-refresh/wearable/rig/`: profiles for all six slots, guides, prompts, a pipeline test).
Imported with `tools/wearable_add.py --from` after a dry run with proofs (all four views looked at by eye at 256px); `--check`
passes; hero-wear, hero-wear-renderer, wearable-tool, gear-page, gear and helmets pass (browser checks required). `tests/helmets.test.cjs`
now checks the helm shows when worn, over the rest of the outfit, and not when taken off. The other five helms are still to come
(CHATGPT-NOTES.md).

## Round 588: ChatGPT's trouser, boot and chest-shoulder fixes in

Owner: "Check on chatgpt notes". ChatGPT/Codex had four open PRs. Two were the fixes asked for in CHATGPT-NOTES (Rounds 560-561):
- **#327**: the cyber trousers re-fitted on the beltless base, covering the hip cloth the old pouch left bare; the cyber boots'
  right-facing frames 3 and 7 with a rounded rear ankle instead of the pasted square corner (the other 34 frames unchanged).
- **#349**: the cyber chest's shoulders: filled, curved caps in the side views and straps out to the shoulder seams front and back.
Both were fitted on our base (hash checked), dry-run with proofs and looked at by eye (side-view shoulders, boot frames 3 and 7, the
whole outfit at 256 and 84px), then imported with `tools/wearable_add.py` (each look's `v` goes to 2, so browsers fetch the new
pictures; the fit templates are rewritten, the helmet's too as it follows the shirt). `--check`, hero-wear, hero-wear-renderer,
wearable-tool, gear-page, gear and helmets pass (browser checks required).
- **#347** (a gear-parts compiler prototype) and **#354** (a Neon Helm checkpoint: not published, browser checks not run) have nothing
  to import yet. CHATGPT-NOTES.md says so and what to hand over when the helm is ready; the six helms are still open.

## Round 587: the owner's new blue bridges; a bridge never overlaps another edge

The owner generated prompt 12 (both bridges in one picture). Every piece checked upright before cutting (Round 585's rule).
- **Cut** by `tools/cut_sky_bridges.py` (source `sky-gen/src/bridge-sheet-blue.jpeg`): the six pieces (the two whole bridges are
  references), keyed, with the glass the green showed through turned cyan instead of cut away; the east-west pieces share one top and
  bottom; the south end trimmed to the north end's length; 3px off every cut edge (the keying had touched them). The script prints
  `bridgeDeck` and `bridgeV` for `GEN_THEMES.sky`; the old `clip` (Round 586) is gone.
- **Joins**: each piece's ends land on whole pixels (`cityBridgeGrand`, `cityBridgeGrandV`); at fractional ones the edge pixel was
  part-covered and the walkway showed through as a pale line at every join.
- **Owner: "lets not have the bridge overlap with other edges as a rule, it can overlap the road but i see its overlapping a 2nd set
  of edges"; "theres an edge fiasco"**: a bridge was 1.3 x its road (Round 526), so on land its end covered the road's kerbs and
  reached the yard rim beside them. Now (every world) a bridge is its road's width plus 5px of kerb each side (`genBridgeWide`,
  `GEN.bridgeKerbPad`), and on land each side reaches only along its own road's straight run with no side street joining
  (`cityBridgeSpans` gives `runA`/`runB`; `genBridgeFit` places it), still 100px at most; when that is too short the whole bridge
  is drawn smaller by one factor. `tests/sky-isles.test.cjs` checks both.
- The faint lines left on the deck are the art's own pane frames (steel frames between glass panes), not joins.
- **Owner: "bridge needs to go over that edge"**: a long crossing needed no reach onto land, so its end stopped exactly at the sky's
  edge and the island's rim showed beside the road. Now every bridge lands at least `GEN.bridgeLand` (20px: the rim's 16 and a little)
  onto each bank, where its road goes on that far (`genBridgeFit`).
- **Owner: "this edge isnt over the texture tile"**: the Sky Isles' yard rim was the see-through glass rail, so the yard's grey ground
  showed through it past the edge. Their yards now take the islands' opaque steel deck rim (`sky-gen/surfaces/yard-edge/deck-rim`).
  (Trimming every edge picture to its drawn rows was tried and left out: it would change the city's and Elaris's edges.)
- A crossing with no water and no straight road either side was scaled to nothing, and its 0px middle sections were laid for
  ever (the walk test hung): the scale never goes below 0.35 and the loops need a step of at least 1px.
- **Objects' keep-clear boxes for bridges** (`citySpriteBoxes`) were still worked out from the city's old bridge pieces and the old
  1.3 width, far longer than the Sky Isles' bridges as drawn: in a small island room (7,1) they covered almost all the land, and its
  sealed door had nowhere clear to stand (6 open spots; now 246). The box now comes from the painter's own rules (`genBridgeFit`,
  the theme's `bridgePieces` and `bridgeV`).
- **A spot search that finds nothing waits 2s before it is tried again** (`cityFixSpot`, `cityFixFail`): it ran on every frame while
  walking (28ms a frame in that room), which is what ran the walk test out of time.
- Checked: `SEED=77` and `SEED=1 node tests/playtest-walk.cjs sky`, `SEED=77 ... elaris` (every room, no problems); sky-isles,
  gen-theme-contract, sky-art, solaris-gen, wilds-gen, city-buildings, item-placement, city-layout.

## Round 586: the upside-down bridge end hidden; one prompt for both bridges, and rules for bridge prompts

Owner: "these are upside down" (the north-south bridge's south pylons); "in future when we generate bridge prompts we need to account
for this being a possibility"; "vertical and horizontal bridges should be generated in a single prompt".
- Until the new art comes, the Sky Isles' north-south bridge draws its south end only down to the end of its deck
  (`bridgeV.south.clip` in `cityBridgeGrandV`): it ends flat at the walkway, without the upside-down pylons.
- Prompt 12 (`tools/art-refresh/sky-gen-prompts.md`) now asks for both bridges in one picture, each whole and in three pieces, with
  the four rules for every bridge prompt (also in CLAUDE.md): both bridges in one prompt; mirror-image ends with a flat landing and
  nothing past it; everything upright in every piece, said outright; one scale, a seamless middle.

## Round 585: a prompt to regenerate the north-south bridge

Owner: "now that is beautiful edge work, vertical bridge bottom is no good, we need to regenerate that". The south end of the
north-south bridge is a thin cap narrower than its deck, its pylons hanging off the bottom, so the bridge stops short of the
walkway. `tools/art-refresh/sky-gen-prompts.md` prompt 12 asks for the whole north-south set again (the three pieces matching), in
the Sky Isles' blue and steel, the two ends mirror images standing on the deck with a flat landing plate and nothing past it.

## Round 584: sky edges as clean straight cuts; mitred corners; bridges reach 100px at most

Owner, on the Sky Isles' island edges: "edges still no good here next to sky"; "this wasnt an issue in other worlds, this is very
strange that this edge can't be fixed with similar rules"; "change the sky edges to clean straight cuts so that its easier to edge";
"the edge textures you are using look rediculous but they cover the edge, find a fix with a different edge tile"; "corners of the
edges don't align, looks bad ... the texture doesnt align, not the edge itself"; "the bridge also extends too far onto the road, we
need a rule where it maybe extends only 100px over the edge".

- **The sky on the grid** (`GEN.skyEdge`): the open sky was painted from the coast's smooth fields (made for beaches), while the
  island's edge runs on the 25px grid, so a soft band of deck lay outside the edge. Now the sky is exactly the cells that aren't land
  (`genSkyEdgeLand`; `genSkyEdgeMask` paints it, `genSeaDrawn` reads it for the walk mask, so you can never walk where sky is drawn),
  and the old beach outline is not drawn in a sky-edge world. This is the other worlds' rule (Rounds 506-511: the sea wall stands on
  the grid and the walk mask's sea is the sea as drawn), applied to the sky.
- **Straight cuts, a new edge**: the glass rail is replaced by the flat steel `deck-rim` (made for deck meeting open sky); its picture
  is trimmed to its drawn rows (`genEdgeTrim`: the rail had a clear bottom 30% that showed as deck between edge and sky).
  `cityGridKerb` with r = 0 turns square corners, **mitred like a picture frame**: each run is cut at 45 degrees at a corner so the
  two runs' patterns meet on the diagonal (the light line runs on round the corner) instead of lying one over the other.
- **Bridges** (`genBridgeFit`, every world): a bridge reaches at most `CITY_BRIDGE_REACH` (100px; a theme's `bridgeReach`) past the
  water or sky on each side; a short crossing gives up the extra half middle section first, and if even its two ends are too long
  the whole bridge is drawn smaller by one factor (never stretched).
- `tests/sky-isles.test.cjs` checks the bridge rule and the sky edge settings. Checked: sky-isles, gen-theme-contract, coast-wall,
  wilds-gen, solaris-gen, sky-art, city-layout, city-surfaces; `SEED=77` and `SEED=1 node tests/playtest-walk.cjs sky` (all 51 rooms,
  no problems). `seam-check.cjs sky` now lists ~70 stretches: the edges lie on the grid, so many fall exactly on a room's border
  (land and rim on one side, sky on the other); checked by eye, none is cut.

## Round 583: the Sky Isles in blue and steel; one ground; sky edges; the owner's deck dressing and second sky cut

Owner: "sky isles is too pink, i want it to be more blue and cool steel and vibrant but not pink or purple"; "some of the art didnt
have the green background cut out properly"; "ground textures under buildings shouldnt be mixed just use one steel one"; "3 seperate
textures here not cleanly overlapping and the edges are not aligned at all"; "never implement one time fixes ... these need to be
permanent procedural generation fixes for future world generation"; "theres no beach in sky isles ... create a new rule for sky edges".

- **Blue and steel** (`tools/recolor_sky.py`): every Sky Isles picture recoloured: pinks, magentas, purples and periwinkles to blues
  (purple to clear blue, pink to azure), pale lavender, blush and cream to cool steel, a little more colour elsewhere; cyan, greens and
  golds keep their hue; shapes untouched. Originals kept in `unused assets/environment/sky-gen-pink/` (the tool always starts from
  them; copy them back to undo). The theme's kerb, rim, shade and vignette colours and its Map-screen colours moved to blue too.
- **Keying green**: the tool clears the bright pure green left inside props (shrine gate, tea pavilion's doorway, the sides of the
  weather station, turbine hall and cloud temple...) and takes the green tinge off their edges; the hydro-house's grow-lights stay.
  `tests/sky-art.test.cjs`: no pink or purple picture (112 of the 132 originals fail it), no keying green, every original kept.
- **One ground** (the cause of the mixed deck): the sidewalk paving's size came from the city's surface list (0.22) whatever the
  theme said, so the Sky Isles' deck was drawn at 0.22 inside each island beside 0.4 along its edges, and the edge band (the beach
  layer, the same deck again) was darkened. Now `genTexScale(name)` is the one answer for a ground picture's size (the theme's own
  setting first), shared by the painter and the world contract; **`tests/gen-theme-contract.test.cjs` fails any world that draws the
  same picture, compared by content, at two sizes side by side**; `GEN.samePics` lists files that are copies of one picture; a beach
  of the paving's own picture is never drawn. All ground in the Sky Isles is the one deck at 0.4.
- **Sky edges** (`GEN.skyEdge`): a floating world's island ends at its rail, straight onto the sky, never a beach (the Sky Isles; not
  Elaris). Checked in `tests/sky-isles.test.cjs`.
- **The owner's two new sheets** (Round 582's prompts) are cut by `tools/cut_sky_dressing.py` (sources in `sky-gen/src/`): 8 flat
  deck pieces (cut out of the deck squares they were drawn on) in `props/deck-flat/`, 8 standing pieces in `props/deck-stand/`, two more
  cloud seas `surfaces/water/cloud-sea-2` and `-3` (made to wrap), all recoloured. Placing them comes next.
- Checked: sky-isles, gen-theme-contract, city-buildings, wilds-gen, solaris-gen, city-layout, coast-wall, city-surfaces, sprites-page;
  `SEED=77 node tests/playtest-walk.cjs sky` (all 51 rooms, no problems); `node tests/seam-check.cjs sky 77`: 2 short stretches.

## Round 582: prompts for the Sky Isles' bare deck and a second sky

Owner, on Round 581's next steps (fill the bare deck; break up the cloud texture's repeat): "I can generate those using a prompt and
Google Gemini". `tools/art-refresh/sky-gen-prompts.md` gains two complete prompts: 10, deck dressing (8 flat walk-over pieces and 8
small standing ones) and 11, a second sky (2 seamless cloud tiles to mix in patches over the first). Wiring them in follows when
the art is back.

## Round 581: the Sky Isles reviewed: seamless clouds, more buildings on the islands

Owner: "Try to review sky isles and improve the world there." A whole-world render (seed 77) showed two problems:

- **The clouds broke along every room's edge.** The painter lined each texture up across rooms on the assumption that it repeats
  every 800px (`offX`/`offY`); the cloud sea (1880x1800 at 0.4 scale: 752x720) doesn't, so each room started it in the wrong place.
  `fill` in `paintChronoRoom` now lines a texture up by its own repeat, and so does the cloud sea's second, turned layer (it assumed
  1600px). `node tests/seam-check.cjs sky 77`: 291 cut stretches before, 1 after. The city is unchanged (6), Solaris 29 to 26; Elaris's
  ~30 are its lakes and boardwalks, the same places as before.
- **The islands were mostly bare.** 33 of the 51 rooms had no building, and yards (an empty deck square with a rim and one prop)
  outnumbered buildings, 52 to 41: islands are small, and only lots with room for three storeys got a building picture. With
  `yardsBuild` (the Sky Isles only; Elaris keeps its own) a yard lot first tries a building picture of its quarter, with the usual fit
  rules (one scale for both sides, never under 0.6); a yard only where none fits. Seed 77: 55 buildings to 38 yards, 23 rooms without
  a building. `tests/sky-isles.test.cjs` checks there are more buildings than yards on three seeds.
- Checked: `SEED=77` and `SEED=1 node tests/playtest-walk.cjs sky` (all 51 rooms, every crossing and item route, no problems);
  sky-isles, gen-theme-contract, city-buildings, wilds-gen, solaris-gen, city-layout. Saves keep working: a player saved where a
  building now stands is moved to the room's square on load (the generated worlds already did this).

## Round 580: designed gear on hold; ChatGPT draws all gear; the helmet is the Helm

Owner: "I think we aren't quite getting the results we need, let's scrap this idea, maybe we will revisit it at a later time,
let's go back to our old plan of waiting for chat gpt to draw all the gear." Then: "We will still want a helmet though ... We will
call it a helm."

- **The game no longer draws recipes** (`HERO_WEAR_USE_RECIPES = false` in `assets/hero-wear.js`): the Sunwoven Shirt and the
  Scarab Belt show their drawn looks again, and the helms show nothing on the hero until ChatGPT draws them. Nothing is deleted:
  `assets/gear-recipe.js`, the Gear Studio's Designer and Sets, `gear/recipes/`, the textures and the cutter stay, and NOTES.md
  says how to bring it back. `tests/hero-wear.test.cjs` checks recipes are off, and that switching them on still works.
- **The Helm**: the sixth slot stays (a helm per world from its final boss, 6% from elites), named "Helm" on screen; the Neon
  Visor is the Neon Helm (ids and the save key `helmet` unchanged, so saves carry over). `tests/helmets.test.cjs` checks the names.
- `CHATGPT-NOTES.md`: an art request for the six helms through the usual wearable process, with a direction for each world.

## Round 579: armour is an overlay, not a tracing (owner)

Owner: "I think you are trying to draw the armor around edges you found, just try to draw armor that covers the edges, straight
lines or curved lines, nothing jagged, don't try to trace anything exactly, this is an overlay armor piece."

- **`gearCover`** (`assets/gear-recipe.js`): every designed piece (templates and built armour) now covers a few straight-edged
  shapes laid over its fit template instead of the template's traced outline. Each frame is cut into 10px bands; each band's runs
  (a leg, an arm, the torso) are followed down as strands, and each strand is one polygon through the middle of its bands, 3px past
  the template on every side. A belt is one straight band at the waist (the rows at least 70% of its widest, so a hanging pouch
  isn't covered).
- The armoured skirt is never cut by the "skin stays in front" test; it lies over everything.
- Plates, pads, helmets and skirt were already drawn as shapes; with the cover under them, no edge follows the hero's pixels.

## Round 578: crisp outlines on all armour (owner)

Owner: "The outlines need to be more crisp ... for all armor pieces". The hero is drawn on 256px frames and shown at about 84px, so
the set style's 1px black outline and 1px accent line were a third of a screen pixel: they blurred into the plates and the accent
broke into dashes. Now (`gearPixelize`, every slot in the set style) the outline is 2px, the accent a solid 2px line two pixels
inside it, the top-edge highlight and rivets moved in to match; about one screen pixel each. Textured armour: plate rims and the
undersuit's edge are 2px, and a recipe's trim is never under 2px.

## Round 577: the owner's eight gear textures

The owner's eight-at-once sheet (Round 574's prompt) came back clean on its magenta gutters. `tools/gear_texture_cut.py` cut it:
hex mesh, brushed titanium, quilted, scale mail, chainmail and ribbed suit by their own repeat; leather and the circuit plate have
no repeat (a free-hand grain; a radial circuit layout), so the tool has a `name:free` mode for them: most of the swatch, broad light
evened out first (the circuit's bright middle would show as a blob on every repeat), edges cross-faded so it wraps. All eight are in
the Gear Studio's texture list beside the carbon weave (`assets/items/gear-textures/`), checked on the armour and trousers.

## Round 576: the UI test counts the helmet slot

`tests/ui-clarity.test.cjs` expected five gear slots on the Gear screen; Round 571 added the helmet, so six. (Found by the full
suite run for Rounds 571-575; its only other failure, `tests/gear.test.cjs`, was fixed in Round 574.)

## Round 575: bigger shoulder pads, an armoured skirt, horned helmets (the owner's knight reference)

The owner sent a second reference (a horned knight with a spear) and asked twice for bigger shoulder pads: "they should be
larger than the character's shoulders". Then: "work on one armor at a time until we perfect one"; Goldline (gold on black, horned
knight helm) is the one being perfected.

- **Shoulder pads sized to the sleeves** (`gearArmorRender`, both styles): each is measured from its own sleeve (the torso's edge to
  past the sleeve's outer edge, the shoulder's top to below its hem), then made a third wider and set to rise above the shoulder.
  Side views run from the chest's middle to past the back. Three tiers in the rounded style too.
- **Armoured skirt** (`armor.skirt`): a pointed tabard down the middle and a plate over each hip, under the belt (side views: a
  hip plate and the tabard's edge). The hero's khaki trousers passed the loose "skin stays in front" test, which cut the skirt
  away; skirt plates use a stricter one (`carve`), so only his hands stay in front.
- **Horns** (`helmet.horns`): horns curving out and up from the helmet, in place of the antenna.
- Gear Studio: "horns" and "armoured skirt" boxes; the Goldline and Bone sets wear horns, Goldline, Bone and Crimson the skirt.

## Round 574: the owner's carbon weave; a cutter for gear textures; one prompt for eight

- **Carbon weave** (the owner's first texture, prompt 1): `assets/items/gear-textures/carbon-weave.webp`, in the Gear Studio's
  texture list. The picture's left and right edges didn't meet (a visible seam), so it was cut, not used whole.
- **`tools/gear_texture_cut.py`**: finds a texture's own repeat across and down (separately: generated weaves drift a little),
  cross-fades the wrap so it has no seam, and saves the tile at a quarter size (one factor both ways; a generated texture's
  detail is about four times the hero's pixels), with a 3x3 preview. It also cuts a sheet of textures on magenta gutters.
- `assets/gear-recipe.js`: a picture texture keeps its proportions (tiles may be oblong), and a gear texture draws at its own
  pixel size times the recipe's scale.
- **One prompt for eight textures** (owner): `tools/art-refresh/gear-texture-prompts.md`, "All eight at once": a 4x2 sheet of
  grey swatches on magenta gutters, which the cutter splits and makes seamless.
- `tests/gear.test.cjs` counts the six helmets and the sixth slot (Round 571 left it expecting five).

## Round 573: faceted armour, after the owner's line-art reference

The owner sent a line-art sci-fi armoured hero ("Can you get to this level of detail"). The hero is drawn on 256px frames and
shown at about 84px, so the reference's fine bevels can't survive; its design language can:

- **Faceted armour** (`armor.style: 'faceted'` in `gearArmorRender`, `assets/gear-recipe.js`): angular six-sided pectoral plates
  either side of a centre keel, a small diamond emblem, chevron belly segments split down the middle, an angular gorget, and
  shoulder guards in three angular tiers. Side views get a profile chest plate and slanted segments. The rounded style stays
  (`style: 'rounded'`, or no style).
- **Highlight edges** (`gearPixelize`): a light line along the top of every panel, inside its black outline.
- **Helmets**: a faceted shell (cut corners in place of the dome), brow and cheek-plate seams, and a V-shaped visor.
- Gear Studio: the Designer has a "faceted" box (on by default); every armour set now uses the faceted style with three belly
  segments.

## Round 572: twice the detail on designed gear; prompts for texture fills

(Owner: "now double the complexity of each design, and give me prompts for texture fill".) `assets/gear-recipe.js`:
- **Armor:** the chest plate in panels (left and right pectoral plates and a lower plate, clipped from its shape), a diamond emblem
  at its heart facing forward (in the accent colour in sets), a second lame below each pauldron, belly plates split down the middle.
- **Helmets:** ear pods (both sides, one on the side views), a crest ridge over the dome (visor and mask), an antenna, and cheek vents
  drawn as black lines (`ink`).
- **Template pieces in the set style** split into panels per slot from each frame's box: pants (waistband, knee pads, cuffs, a fly
  seam front and back), boots (cuff, toe cap), gloves (knuckle plate), belt (buckle), shirt (yoke).
- **Every panel** gets rivets along its inner ring (`gearPixelize`, distance 5 from its edge).
- `tools/art-refresh/gear-texture-prompts.md`: ten complete prompts for seamless neutral-grey textures the game tints (carbon weave,
  hex mesh, brushed titanium, quilting, scale mail, chainmail, worn leather, circuit-etched plate, ribbed survival suit, bone).

## Round 571: helmets

(Owner: "add helmet slot but use the design for your outlines of our armor vector graphics, search Google images for
inspiration"; "All bosses should drop loot, if we need more bosses add small chance for elite enemy to drop gear".)
- **A sixth gear slot, `helmet`** (`assets/gear.js`), and one helmet per world, each giving max HP (3, 5, 7, 9, 11, 14): Neon
  Visor, Sunforged Helm, Galecrest Helm, Thornward Helm, Stormcaller Helm, Chronoguard Helm. **Every boss now drops gear**: each
  mini-boss its door piece (as before), each world's final boss its helmet (worn at once if the head is bare). Helmets are not
  door pieces (`bossDrop`; `gearOf` leaves them out), so the boss door still opens with the two mini-boss pieces. **Elites** have a
  6% chance (`GEAR_ELITE_DROP`) to drop their world's helmet early; never a door piece, so the mini-bosses stay the way to the boss.
  Helmets give HP only, no battle rule (`tests/gear-rules` exempts them).
- **Drawn as built helmets** (`gearHelmetRender`, `assets/gear-recipe.js`), after references for pixel-art sci-fi helmets
  (tactical helmets with a glowing visor, full-face masks with eye lenses, closed knight helms): a shell over the head template
  (a dome, straight sides, a jaw guard tapering to the collar) in the set style, and by style a glowing visor band, two eye
  lenses and a grille, or a narrow eye slit with a crest; sides and back drawn for themselves. The helmet template
  (`gear/templates/helmet-mask.png`) is his head above the shirt, column by column (his chin hangs into the collar's V). The
  helmet is drawn last. Each helmet has a recipe (`gear/recipes/<id>.json`, a style and palette for its world) and a pixel-art
  icon (`assets/items/gear/<id>.png`). Gear Studio: the helmet slot, a helmet style in the Designer, and a helmet in every set.
- Tests: `tests/helmets.test.cjs` (one per world, never a door piece, the boss and the elite drops, icons and recipes); the slot
  lists in `hero-wear` and `gear-page`.

## Round 570: pixel-art armour sets

(Owner, with a sheet of pixel-art armour sets: "Can you build something more like this".) A recipe with `pixel: { dark, base,
light, accent }` is drawn in that style (`gearPixelize`, `assets/gear-recipe.js`): every region (each plate, the undersuit, a
template piece) in three flat tones from its own light, smoothed over 7x7 within the region so the tones form broad shapes
rather than speckle, a black outline round it, and a neon accent line two pixels inside (not on the undersuit, which keeps two
dark tones); bands and seams in the accent colour. `GEAR_SETS`: six palettes (Crimson mech, Venom neon, Gold line, Bone, Frost,
Dune). Gear Studio: **Armour set**, **Wear the whole set** dresses all five slots alike (shirt as built armor, pants with a knee
band), with a save link per gear item. Not saved to the game: the owner picks which set goes on which items.

## Round 569: built armor, filled with any texture

(Owner: "I want to see if you can design armor that can be filled with texture".) `gearArmorRender` (`assets/gear-recipe.js`), used
when a shirt recipe has `armor`: plates placed on the body in every frame from the shirt template's measurements (its top, its
waist, the shoulder line and the torso's width below the sleeves), not traced from the shirt: a chest plate tapering from the
shoulders to the waist (pointed at its foot facing toward or away from us), 0-3 belly plates narrowing to the waist, a collar, and
pauldrons at the shoulders (one, at the near shoulder, in the side views) standing past the outline. Each plate is filled with the
recipe's texture and tint and lit as its own hard surface (from the top left, a little of his shading), with a dark rim and a light
inner edge; the rest of the shirt is an **undersuit** in a darker cloth of the same colour with his folds. His face, forearms and
hands stay in front; the Aetherlink stays clear. Designer: Built armor, pauldron size, belly plates, collar, rim colour, undersuit.
The Sunwoven Shirt is now **desert bronze plate armor** (bronze scales). First tries were checked frame by frame and corrected:
pauldrons too big, the collar over his mouth (his shirt starts right under the chin), the torso measured across the sleeves.

## Round 568: the Sunwoven Shirt as a ribbed desert survival suit

(Owner: "now change the shirt look to a body armor look out of dune for the desert".) An original design in that spirit (not a
copy of any film's costume): `gear/recipes/sunwovenShirt.json` is now dusty sand ribbing (`stripes`), with heavy dark trim, three
darker segment bands and a dark centre seam; the hero's own shading is turned down (0.6) so his polo's collar and pocket fade.
Chosen from five variants (brushed, quilted, ribbed; grey ones read as a striped shirt). A recipe keeps the shirt's silhouette (short
sleeves, collar): a true armored silhouette (a high collar, chest plates, shoulder guards) needs drawn art.

## Round 567: designed gear keeps a solid shape, past the outline where it needs to

(Owner: "dont be afraid to make the gear larger than the character outline, we want to keep it's shape without random pixels
being missing".) The shirt, pants and boots templates are now solid: closed over small gaps (3px), holes filled, and grown 2px
past the hero's outline onto empty space (never over his skin). The recipe renderer (`assets/gear-recipe.js`) draws gear solid
wherever its shape is, on or off the body (no shading to borrow off the body), with a dark rim on the shape's own edge like the
hero's outline. The Aetherlink stays clear. Drawn looks are unaffected.
(Owner: "no jagged edges, just big enough to cover the character outline, we don't need to be precise".) Each template is then
smoothed (blurred, cut a little below half: `_smooth`), so its edge is a clean curve slightly outside the outline, with no steps.

## Round 566: desert armor for Solaris's gear, designed with recipes

(Owner: "can you use your technique to create a desert style armor for the character?") The two Solaris (desert) items get
designed looks, made with the Round 564 recipes: `gear/recipes/sunwovenShirt.json` (sand-bronze scale mail, thick dark leather
trim, a gold band at the waist, a thin turquoise seam) and `gear/recipes/scarabBelt.json` (aged-bronze scales, dark trim, a
glowing turquoise gem line). Chosen from five variants rendered side by side (plates, quilting, woven straw, copper; brighter gold
looked plastic). They replace the cyber looks for these two items only; the other shirt and belts keep theirs. Checked in the game
at game size in all four directions while walking.

**Fuller fit** (owner: "you are being too carefull with the cutout and missing pixels that should be filled in"): the shirt,
pants and boots templates left a rim of the hero's own clothing round a designed piece (his navy at the shirt's shaded edges,
seams and armholes: ~1,700 px across the sheet). Each template now grows into the rest of his own cloth that touches it (looser
colour test, plus for the shirt his darkened navy), never into his skin or the Aetherlink.

## Round 565: a designed shirt reaches the belt

(Owner: the designed shirt "doesnt go down all the way to the belt"; "as long as the shirt is placed before the belt goes over it,
that should cause less issues with perfect sizing? you could make it a little longer?")
- The brown belt's default patch held the hero's original pixels wherever the base was repainted, including a band of shirt
  and trousers round the belt; drawn in the belt slot, after the shirt, it painted the old navy shirt back over a new one. It is
  now split (`split_default` in `tools/wearable_add.py`) by the original pixel's colour: his navy shirt and khaki trousers are
  its **cloth** part (`default-belt/under.png`), drawn first, under every look; the belt, buckle and pouch are its own part
  (`over.png`), still drawn in the belt slot. Together they are the patch: with nothing worn the hero is unchanged (`--check`,
  0 difference). The registry, `assets/hero-wear.js` and the Gear Studio draw both parts.
- The shirt's fit template is **tucked under the belt**: up to 8px further down, only where a belt is (the brown belt's own part
  or a fitted belt), so there's never a gap between shirt and belt and nothing pokes out below it.

## Round 564: designed gear: textures and vector details, no uploading

(Owner: "could we combine vector graphics and add textures to the gear generator to fill the gaps so we never need to upload to
the site, just choose from textures and vector?")
- **`assets/gear-recipe.js`**: a gear recipe (a few lines of JSON) drawn on the hero's grid. Shape: the slot's fit template,
  never over the Aetherlink. Material: a texture tiled in it, anchored to each frame's piece so it moves with the body (eight
  procedural textures drawn in code, or a texture picture), tinted. Shading: the hero's own light and folds multiplied in, so
  the new material keeps his painted shading. Details drawn per frame: trim along the edge (by distance to it), bands at
  fractions of the piece's height, a seam down the piece's middle (one line per frame, from its middle half, so the arms don't
  pull it about), optionally glowing.
- **The game** (`assets/hero-wear.js`): a worn item with `gear/recipes/<itemId>.json` is drawn from it in place of its drawn
  look (fetched once, checked; the drawn look shows until it loads and if it's missing or broken).
- **Gear Studio Designer**: slot, texture, tint, texture size, shading, trim, bands and seam, the hero wearing it live with the
  rest of the outfit; **Save to game** opens GitHub's new-file page for `gear/recipes/<item>.json` with the recipe filled in, so
  a design goes live with one commit and no files to upload.
- Tests: `hero-wear` (a recipe file makes the game draw it), `gear-page` (the designer draws it and links to saving it; every
  file in `gear/recipes/` is valid and names a real item of its slot).

## Round 563: fit templates for every gear slot; the belt off the Aetherlink

(Owner: "the gear tool should provide the perfect size outline for each piece of gear and allow me to upload it".)
- **Fit templates** (`tools/wearable_add.py`, `slot_templates`): per slot, where its gear goes in each of the 36 frames, from the
  hero himself (his navy shirt, khaki trousers and shoes, each within its rows of the cell, skin told apart by colour) and the
  looks already fitted (the belt's and gloves' are their fitted looks); gaps closed, stray pixels and detached bits (wristbands
  the shirt's colour) dropped. Written to `gear/templates/<slot>-mask.png` with every import and `--rebuild`; `--check` fails when
  they're stale. `gear/templates/protected.png`: the Aetherlink's bright cyan plus 2px; a look over it by more than 30 px is
  refused.
- That check found the **cyber belt drawn over the Aetherlink's screen** in left-facing frames 5, 7 and 8. Its pixels there were
  removed (237 px) and the belt re-imported the new way (`tools/art-refresh/wearable/cyber-belt/` with `manifest.json`, `--from`).
- **Gear Studio:** a Fit templates section (a guide per slot: the hero dimmed, the slot's area in cyan with its outline, the
  Aetherlink in red; download the guide or the black-and-white mask, ready for an image generator's masked edit of the base
  sheet); new looks are checked against the Aetherlink (refused) and their slot's template (a note when over 15% lies outside);
  when a look passes, it links to its folder's **upload page on GitHub**, so the owner can drag in the files and commit.
- Tests: `wearable-tool` (paint over the Aetherlink is refused), `gear-page` (the templates and the guide).

## Round 562: the Gear Studio (aethercede.com/gear) and a faster gear pipeline

(Owner: "let's make sure that we have this figured out for future gear, also optimize the gear pipeline further"; "Can we
create a separate tool for gear creation at aethercede.com/gear".)
- **Gear Studio** (`gear/index.html`): a wardrobe (a look per slot, the hero walking in all four directions at game size, drawn
  exactly as `assets/hero-wear.js` draws him) and a new-look checker (drop in `overlay.png` and `cleaned.png`, pick the slot and
  items: the tool's checks, the rejected pixels in red, a review sheet of all 36 frames with the whole outfit and old clothing
  in red, and the new look worn in the wardrobe); it downloads the hand-off's `manifest.json`. It reads the registry, the base
  sheet and the gear table from the game's own files. `tests/gear-page.test.cjs`.
- **`tools/wearable_add.py --from <folder>`** reads a hand-off folder's `manifest.json` (look, slot, items, cleaned): no copying
  by hand. **`--review <dir>`**: the same review sheet and the outfit's four walk animations at game size, for every import.
  Writes are staged and moved in together, so a failure leaves no half-written look.
- **Fit checklist** in `tools/art-refresh/wearable-gear.md` (shoulders, old clothing showing, paste boxes, stacking, the walk):
  the three problems so far were caught only by eye, so the review sheet is where to look. Automatic seam detection was tried
  and dropped: overlapping legs and ordinary straight lines in the art made it flag good frames.
- `CHATGPT-NOTES.md`: use the studio and the checklist before every hand-off.

## Round 561: the chest armor's shoulders, sent back for a refit

(Owner: "Can you fix the armor not fitting around the shoulders".) At 256px the `cyber-chest` vest is narrower than his shoulders
facing down and up (the shirt's shoulder seams show beside it), and in the side views its shoulder piece floats (behind the
shoulder blade facing left, a straight cut edge facing right). Fixing that is redrawing, which is ChatGPT's (Round 537), so
`CHATGPT-NOTES.md` has the frame-by-frame request; the look updates in place when the new overlay is run through
`tools/wearable_add.py`. No code changed.

## Round 560: the cyber gloves; the whole outfit

ChatGPT's gloves (PR #325, `tools/art-refresh/wearable/cyber-gloves/`): short fingerless gunmetal gloves for Ember, Thornhide and
Tempest Gloves, fitted on the Round 559 base sheet and checked with `--dry-run` before the hand-off. `tools/wearable_add.py`
took them first time (36 frames, 0 px past the outline). Checked by eye at 256px and at game size in all four directions: the
fingertips show, the Aetherlink on the left forearm is untouched, and the whole outfit (pants, boots, chest, belt, gloves) stacks.
Still with ChatGPT: the pants re-fit (the tan hip patch in the side views) and the two right-facing boot frames.

## Round 559: a beltless base sheet for all future gear

(Owner: "Can we create a new sprite sheet without the tool belt to use for future gear".) `assets/characters/protagonist-walk9-base.png`
is the hero without his brown tool belt and pouch (Codex's cleaned sheet from the belt handoff: same grid, outline identical).
Every look is now fitted on it and drawn on it. The brown belt became the belt slot's **default look**
(`assets/characters/wearable/default-belt/patch.png`: the pixels the base changed, opaque, laid source-atop like a clear patch),
drawn whenever no belt with a look is worn; base + it is the original hero exactly (0 difference; `tools/wearable_add.py --check`
proves it each run). So:
- with nothing worn the game shows the original sheet as before; with gear on, the outfit is built on the base: slot by slot,
  the worn look's overlay or the slot's default (`assets/hero-wear.js`, `HERO_WEAR_BASE`, `HERO_WEAR_DEFAULTS` in the generated
  `assets/hero-wear-looks.js`);
- the cyber belt no longer needs a clear patch (removed); a belt never will again;
- the tool fits and proofs against the base, and a `--clean` sheet is the base with one slot's clothing painted out.
Checked: in the browser, boots alone give the original hero (brown belt and all) with the boots over it (`tests/hero-wear.test.cjs`).
The guide (`tools/art-refresh/wearable-gear.md`) and `CHATGPT-NOTES.md` say to fit on the base; the pants' tan hip patch goes
away when ChatGPT re-fits the pants on it.

**Codex's wearable-process review (PR #323, `tools/art-refresh/reviews/wearable-process-2026-11-25/`), taken up:**
- `assets/hero-wear.js`: one owner per composed sheet's URL (revoked when neither cache nor screen holds it; Codex's probe left
  five live URLs for four cache entries), LRU cache, one build per outfit, no encoding of a build no longer wanted, bounded
  retries (2s, 8s, 30s; at once on a gear change or coming back online) for a picture that won't load, a picture of the wrong
  size or no blob (a failed load used to be remembered for the whole session, a null blob stalled the outfit).
- `tools/wearable_add.py`: `--check` read-only (it rewrote the registry); empty or repeated item ids refused; any overlay pixel
  more than 2px outside the hero refused (a faint full-sheet matte and far fragments passed); 40 solid item pixels per frame (one
  alpha-1 pixel per frame passed); pure key-colour pixels refused; a diagnostic picture of rejected pixels; `--dry-run`.
- Tests: `tests/hero-wear-renderer.test.cjs` (Codex's probe turned round: ownership, de-duplication, retries, sizes),
  `tests/wearable-tool.test.cjs` (each new rule on a real look with one fault; `--check` writes nothing); `REQUIRE_BROWSER=1`
  makes `tests/hero-wear.test.cjs` fail without a server or a reload check.
- Left for Codex to lead (CHATGPT-NOTES.md): calibrated per-slot regions and protected masks (Aetherlink, face, hands), so a
  stray pixel inside an otherwise good item can be refused; a release manifest; measuring decode time on phones.

## Round 558: cyber pants and chest armor; the hero never blinks out

- **Two more looks** from ChatGPT through the Round 555 process: `cyber-pants` (slot pants; Galeweave and Mossweave Pants; PR
  #321) and `cyber-chest` (slot shirt, sleeveless armor over the navy shirt; Sunwoven and Timeworn Shirts; PR #322). The tool
  took both first time (36 frames, 0 px past the outline, no clear patch). With the boots and belt, the hero can now wear a whole
  outfit: pants, boots, chest, belt, drawn in that order. Checked by eye at 256px and at game size in all four directions.
- **One flaw left for ChatGPT** (`CHATGPT-NOTES.md`): with the pants and the belt worn together, a tan patch shows at the hip in
  the side views: the belt's clear patch repaints the old pouch as tan trouser cloth, and that area lies just outside the leg the
  pants follow. Hard to see at game size; the pants overlay should cover the belt's clear patch too.
- **Bug fixed:** changing gear left the hero blank for a moment: the new sheet was put in place while the browser was still
  decoding it. The new sheet is now decoded first; until then the look on screen stays (`assets/hero-wear.js`).
- Gloves (`cyber-gloves`) are still to come: ChatGPT hit its image-generation limit; its preparation notes are in
  `tools/art-refresh/wearable/cyber-gloves-preparation/`.

## Round 557: the cyber boots on the hero

ChatGPT's boots (PR #319, `tools/art-refresh/wearable/cyber-boots/`), the first look delivered through the Round 555 process:
`python3 tools/wearable_add.py --look cyber-boots --slot boots --items boots,cloudstepBoots --overlay ...` took it first time
(36 frames, 0 px past the hero's outline, no clear patch: the overlay covers the brown shoes). Worn with the belt, the two stack
(boots, then belt). Checked by eye at 256px and 84px in all four directions: the brown shoes are covered in every frame. One flaw
is left for ChatGPT to redraw (`CHATGPT-NOTES.md`): in the right-facing row, frames 3 and 7, a hard-edged rectangular patch at
the back boot's ankle, hard to see at game size. `tests/hero-wear.test.cjs` checks that boots and belt stack in slot order.

## Round 556: the Sky Isles' ground, more sky, edges on the islands

(Owner: "sky isles still looks pretty bad, the ground textures clash with the city objects and buildings and we still need more
cloud and sky than ground tiles"; "think we need edges where the ground meets open sky".)

- **Ground** (owner: "use this tile for the ground in sky isles ... don't use the other texture tiles for ground"): one ground,
  the riveted lavender deck, for islands, squares and yards alike (`sidewalk/deck` is a copy, as the generator fills the
  ground from that slot); the glass walkway for roads, the cloud sea for the sky. The dark grating ring, the cargo plates,
  mosaic, chequered glass and stone pavers are no longer used.
- **More sky:** one block in sixteen is an island (`isleShare` 0.22 to 0.06); a room's guaranteed island for its objects is
  kept. Lots on islands no longer count as docks (`noDocks`: every lot near the sky became a cargo yard 30% of the time).
- **Floating buildings:** in the sky blocks, islets 10-12 cells across for one building each, a cell of sky from every road
  (scenery, not walked on). Building pictures may be drawn at 0.6 of their size in the Sky Isles (`buildFit`; 0.75 elsewhere).
- **Edges** (owner: "think we need edges where the ground meets open sky"; then "fix the edge algo, its no good"; "the edge
  you used is great"): the glass railing on every seam between ground and open sky (`isleEdge`), on the 25px grid by the 3x3
  bitmask (`cityGridKerb`), drawn after the streets like the sea wall, street kerbs stopping short of it. The first try zigzagged
  in 50px steps, gave thin slivers of deck their own railing and ran a railing beside roads that have their own rails. Now:
  the islands' outlines are smoothed on their 50px cells before the bridges are checked (a majority filter, two passes:
  notches fill, one-cell spurs and slivers go; ground under a dry road always stays, a bridge always stays a bridge); no edge
  along a road; the strip lies wholly on the island (moved in by half its width).
- Elaris inherits the Sky Isles' theme, so it sets its own values back (`noDocks: false`, `buildFit: null`, `isleEdge: null`).

## Round 555: a process for wearable gear

(Owner: "lets make sure that we document and create a process for adding new gear to the character, we don't want this to be
labor intensive with new gear"; "make sure chatgpt knows what it needs to as well".)

- **One command adds a look:** `tools/wearable_add.py --look <name> --slot <slot> --items <ids> --overlay <png> [--clean <png>]
  [--proof <dir>]`. It checks the art against the hero's sheet (2304 x 1024, all 36 frames, inside the outline, a cleaned sheet
  keeps the outline exactly, the items exist in `assets/gear.js` and are of that slot, no item in two looks), refuses with a list
  of problems, or writes `assets/characters/wearable/<look>/` (`overlay.png`, `clear.png`, `look.json`), raises the look's art
  version, regenerates the game's registry `assets/hero-wear-looks.js` and writes proof strips at 256px and 84px.
  `--check` validates every look (the test runs it); `--rebuild` regenerates the registry.
- **Looks stack:** a look no longer carries a whole cleaned hero. The tool keeps only the pixels the cleaned sheet changed, as an
  opaque *clear patch*; the game draws the hero, every worn look's clear patch inside the hero's own outline (`source-atop`),
  then the overlays in slot order (pants, boots, shirt, belt, gloves). So belt and boots combine without a cleaned hero for each
  pair. The belt was converted: the result is identical to Round 554's to the pixel; the patch is 133 KB instead of a 1.3 MB
  sheet.
- **Documented:** `tools/art-refresh/wearable-gear.md` (how it works, what Codex delivers for each look, what Claude runs, the
  looks so far). `CHATGPT-NOTES.md` has the short version for ChatGPT, for the boots and anything after.

## Round 554: the worn belt shows on the hero

(Owner: "implement this as the belt item when equiped as gear".) Codex's belt art (PR #318, kept in
`tools/art-refresh/wearable-belt/integration-test/`): a copy of the hero's sheet with the old brown belt and pouch painted out
and a belt-only sheet on the same grid, both 2304 x 1024 (four directions, nine 256px frames). Copied to
`assets/characters/wearable/`.

`assets/hero-wear.js` (after `world-font`): while a belt is worn (`state.gear.belt`, not merely owned), the two are drawn into
one sheet once, cached by look and art version (four at most), and shown in place of the hero's sheet; the hero's own animation,
frames and timing are untouched. All three belts (Scarab, Stormglass, Hourglass) share the one look through a registry
(`HERO_WEAR_ART`, `HERO_WEAR_LOOKS`), so other designs can be added per item. It follows equip, swap and unequip, finding a belt
(only when the slot was empty), saves and reloads, and world changes (it reapplies after every `renderWorld`). Until the sheet
is ready, or if a picture fails to load, the plain hero shows, never a blank one; a change made while one is loading never
lets the older one land. No stats, rewards or saves change.

Checked: the cleaned base keeps the hero's outline exactly (alpha identical); all 36 frames have belt; the belt reaches past
the outline only at the waist's soft edge (~640 px across the sheet); by eye at 256px and at game size (84px) in all four
directions, standing and mid-stride, the Aetherlink untouched. `tests/hero-wear.test.cjs`: the art, the registry, the look
following what is worn, and in the browser equip, world change, save and reload, unequip and a missing picture.

## Round 553: the Sky Isles float

(Owner: "sky isles needs to be more sky than land if possible, buildings need to be floating in the clouds with land bridges
and some open areas and space for interactable objects".) The generated Sky Isles were a city with two winding strips of open
sky through it. Now they are open sky with floating islands (`GEN_THEMES.sky.rivers`, `assets/chrono-gen.js`):

- The roads are planned first (they never read the terrain). The ground they enclose, room by room, is cut into blocks. About
  one block in five (`isleShare: 0.22`) is an island, always those under the start and boss rooms' middles. A room without a
  sizeable island (120 cells) gets a round one on its road nearest the middle, so it has room for its objects. An island's edge
  facing the sky wavers a little. Junctions, bends and dead ends of the roads stand on small islands.
- A road beside an island is on it across its whole width (decided across the road, not by the sky's 50px cells: half a road
  over the sky made bridges that bent); a road between two sky blocks is a glass bridge. Every bridge is checked to be a clean
  crossing (straight, land at both ends, 3 to 16 cells, none beside another), with a stepping island added where it isn't,
  until all are.
- Islands are small, so the Sky Isles build closer to the edge: a 25px gap from the sky instead of 75px (`shoreGap: 1`), and
  buildings on rows 6 cells deep instead of 7 (`buildD: 6`). Both are theme settings; the other worlds keep theirs (Elaris sets
  its gap back to 3, as it inherits the Sky Isles' theme).

Result on seeds 77, 1 and 9: about 48% land (it was about 90%), 37-52 bridges, about 50 buildings, every road over the sky under
a bridge, and a square for objects in every room but at most two. Browser walks on seeds 77 and 1 reach every room, door and
item with no problems. `tests/sky-isles.test.cjs` checks these on three seeds.

**The sky's clouds** (owner: "we need better variety of cloud tiles ... i want some variation in clouds"; prompts in
`tools/art-refresh/sky-clouds-prompts.md`): the owner's large cloud-sea picture (`src/cloud-sea.jpg`) replaces the 512px tile.
It didn't wrap top to bottom (seam score 6.2), so a band of 200 rows (120 columns across) was crossfaded over each seam:
`surfaces/water/cloud-sea.webp`, 1800 x 1880, seam scores 1.3 and 1.6. Drawn at 0.4, it repeats every ~720px instead of 256px.
The sky is drawn as painted (`plainSea`): the sea's wet sand, blue tint, depth, shallows and foam greyed the pastel clouds.
Elaris keeps them for its lakes.

**Loose clouds:** the owner's sheet of twelve clouds on green (`src/cloud-sheet.jpg`) is keyed (green unmixed from the soft
edges, then held back) and cut by shape into `props/cloud/` (round puff, long bank, puff trio, wisp, heart, torn, tower, twin
wisps, small puff, scallop, curl, lobed). `genSkyClouds()` scatters them over the open sky from the seed: one chance in two on
each 260px of sky, at a third to a half of the picture's size (never larger), some flipped, placed in world positions so a cloud
over a room's edge is drawn by both rooms, only where its middle is over the sky, and clipped to the sky so it passes under the
islands.

## Round 552: Elaris on the generator

(Owner: "lets do whatever will yield us consistent results across worlds when using our procedural algorithm".) Elaris, the
forest (region `wilds`), is now built by the generator from the journey's seed, like the city, Solaris and the Sky Isles:
`GEN_THEMES.wilds` in `assets/chrono-gen.js`, `GEN_REGIONS.wilds` / `GEN_WILDS_LIVE` in `assets/city-gen.js`. Its room map,
names, levels, enemies, bosses, gear and events stay; its rooms' roads, lots, buildings and scenery come from the seed.

- **Rooms:** Elaris's 51 rooms (`TILE_WORLD_DATA.wilds.layout`), straight exits only. The Sky Isles' code that puts a straight
  link round the corner where dropping a diagonal would cut rooms off is shared (`genTileExtraLinks`; Elaris gets 2,1 to 1,1).
  The Sky Isles come out the same as before (checked against a fingerprint of their seed-77 world).
- **Lakes:** three, one in each third of the forest, from a seeded random stream (`chronoRng`: `chronoHash` of keys that differ
  only in their last letter gave three lakes in the same place). The roads are planned first (they never read the terrain), so
  a lake is kept only where every road over it is a clean crossing: it covers the road's whole width, the road goes on past the
  water at both ends, and no two crossings are within 6 cells (a road grazing the shore made two little bridges side by side,
  and a road bending at the shore made a corner of bridges). Each lake tries 40 spots and takes the first with a boardwalk, as
  Elaris's lakes always had; the middle of the start and boss rooms stays dry. Banks are plain mud.
- **Art** (Rounds 549-550): the forest floor between the roads, dirt roads, mossy groves of oaks and pines with the flowering
  hedge round them, woodchip yards with the willow fence, the stone kerb, lantern posts, the owner's 31 buildings, 8 ruins, 8
  gardens and four landmarks, and a map in forest colours (`MAP_LOOK.wilds`). The boardwalk's north and south end pieces had
  a railing across the deck: taken out, so the boardwalk is open where it meets the road; the east and west ends are cut to the
  gate pillars and one panel, so a short crossing isn't stretched to 900px.
- **Object squares** are 125px in Elaris (`squareCells: 5`; 100px elsewhere): the 100px square was sized for 42px objects, and
  the Cardsmith (88px since Round 473) didn't fit one with a building behind it, so on seed 77 it stood on the street.

Tests: `tests/wilds-gen.test.cjs` (seeds 77, 1, 9: no diagonals, every room reached, two or three lakes, dry landing rooms,
every road on the water under a bridge, no two bridges meeting); `worldgen-codex` checks Elaris too; `world-bugs` checks
pads on Vespera (still a tile world) and Elaris among the generated worlds; `map-diagonals` skips generated worlds.
`THEME=wilds node tests/city-atlas.cjs` paints the whole forest. Browser walks: `SEED=<n> node tests/playtest-walk.cjs wilds`.
## Round 551: equipped cyberpunk belt handoff for Claude

Owner requested that the approved cyberpunk belt appear on the protagonist when equipped as gear. CODEX-NOTES.md now records equipped-state behavior, the three existing belt IDs and proposed shared visual mapping, the 36-frame overlay contract, the reusable fitting kit, unfinished art/calibration and acceptance checks. Includes the offline fitting kit and belt concept/four-view drafts in tools/art-refresh/wearable-belt, and starts a matching cyberpunk boots concept. No runtime code, stats, saves or live wiring of provisional artwork. Existing generator review retained. Validation: reviewed note against current assets/gear.js; documentation diff only.

## Round 550: Elaris's edges

The owner's redrawn edge sheet (five long strips on magenta, `assets/environment/wilds-gen/src/edge-sheet-2.jpg`) is cut into
`wilds-gen/surfaces/`: a mossy stone kerb, a woven willow fence (yards), a flowering hedge (gardens), a rope rail on posts with
lanterns (bridges) and a reed bank (the lake shore). Each strip is cut on its own repeat (autocorrelation), two or three periods,
at the start where its ends match best, so it tiles without a seam; magenta fringe is held back; 128px tall like the other
worlds' edges. Not in play yet: the owner sees them first (edges are shown to the owner before they go live, Round 460), and the
Elaris theme on the generator comes next.

## Round 549: the old guide lines off the map; Elaris's generator art

**The map** (owner: "the world maps seem to have the old road lines, we need to remove those"): the dotted guide lines drawn from
room centre to room centre (and their stubs) are hidden in every world (`assets/layout-polish.css`). They came from before the
maps drew each room's own roads, and in the generated worlds they cut across buildings. The roads drawn on the map are the
routes; a locked door still shows its 🔒 note on the room's label. (The white dashes inside the tile worlds' road drawing are its
centre line, from the owner's Round 343 example, and stay.)

**Elaris's art** (the owner's nine sheets, `assets/environment/wilds-gen/`, see its README): 31 buildings, 8 overgrown ruins, 8
walkable gardens, yard pieces, clutter, four landmarks, trees, rooftop kit, posts, the boardwalk bridge both ways, and eight
ground textures. The sheets are on magenta (Elaris's art is green), so `tools/cut_building_sheet.py` takes `KEY=magenta`: it keys
magenta, makes magenta shut inside a picture see-through, and holds back magenta fringe. The sheets' black cell frames and the
ruins sheet's captions were painted out before cutting. The edge sheet came back as short scenes on grass instead of long
strips on magenta, so Elaris waits for redrawn edges before it goes onto the generator.

## Round 548: the Sky Isles on the generator

Owner: "lets do whatever will yield us consistent results across worlds when using our procedural algorithm" (and "let me know
when its ready for me to test"). The Sky Isles are now built by the same generator as Neon Aftermath and Solaris, from the
journey's seed, with the owner's art (Rounds 545-547). What stays: the Sky Isles' room map, names, levels, bosses, gear, events
and quests (`TILE_WORLD_DATA.sky`). What is generated: every room's walkways, squares, buildings, roof gardens, wrecks,
landmarks, yards and street furniture.
- **The theme** (`GEN_THEMES.sky` in `assets/chrono-gen.js`): Solaris's, with the Sky Isles' rooms, start (8,1) and boss rooms,
  their art and textures (glass walkways, pearl deck, glass-tile verges, glass-pane squares, cargo plates, mosaic market decks,
  grating beside open sky), glass kerbs and railings, no grass parks (roof gardens are pictures), 2-3 floor buildings.
- **Open sky** takes the place of Solaris's rivers (`GEN_THEMES.sky.rivers`, the same machinery from the seed: a long gap north
  to south and a short one meeting it). Walkways cross it on the owner's glass bridges; the bridge code reads a theme's own
  piece measurements now (`bridgeDeck`, `bridgeV`), as the Sky Isles' pieces differ from Solaris's.
- **No diagonal walkways** on the generator (as Solaris). Dropping the one from 1,5 to 2,4 cut five rooms off, the second
  mini-boss's (0,5) among them, so a straight link round the corner takes its place (1,4 to 2,4; `GEN_THEMES.sky.extraLinks`,
  only where a diagonal's loss would cut rooms off).
- **Hooked in** like Solaris (`assets/city-gen.js`): `GEN_REGIONS.sky` (switch `GEN_SKY_LIVE`), painted by the generator
  (`paintTileWorld`), walked on its mask (`ORGANIC_AREAS['world:sky']`), objects placed by the city's rules
  (`itemsOnGround` off). The Map screen uses `MAP_LOOK.sky` (dark violet ground, pale lavender walkways). `tests/city-atlas.cjs`
  takes `THEME=sky`.

**A bug from Round 540, found by the full suite:** a new journey didn't record that it uses the seeded shuffle, so loading its
save took it for an old one (`shuffleV: 1`) and its points of interest and events could move after the first reload. New
journeys now say `shuffleV: 2` from the start (`exploration.js`'s `newGame`). Journeys begun since Round 540 reshuffle once more
on their next load and keep that order from then on; older journeys are untouched. `tests/worldgen-codex.test.cjs` checks it.

Tests updated for the generated Sky Isles: `sky-diagonals` (no diagonal exits, every room reachable, the straight link in
place), `map-diagonals` (diagonal roads on the map are checked in Elaris and Vespera, which keep theirs), `plazas` (in the
generated worlds every object stands on reachable ground and three in four in a square), `world-bugs` (chest pads checked in
Elaris, a tile world).

Checked: all 51 rooms planned, every hub and door landing walkable, all 51 reachable from the start; browser walks of every door
and object on seeds 77 and 1 with no problems and no page errors; the contract (`tests/gen-theme-contract.test.cjs`) now covers
the Sky Isles too.

## Round 547: the Sky Isles' glass plaza

The owner's replacement plaza tile (the hexagonal one couldn't tile): a 10 x 10 grid of identical square glass panes in pale
cyan and lavender (`assets/environment/sky-gen/src/plaza-sheet.jpeg`). Its outer border differs from the frames inside, so the
texture is cut between two inner frame lines eight panes apart (seam scores 1.8 and 1.1, under the 2.8 limit; checked tiled
3 x 3 by eye) into `surfaces/plaza/glass-panes.webp`. Not used by the game yet (the Sky Isles theme comes next).

## Round 546: the Sky Isles' east-west bridge

The owner's east-west bridge (`assets/environment/sky-gen/src/bridge-sheet.jpg`). It is drawn tilted like the north-south one,
which suits it (each direction has its own pieces, nothing is turned), but its separate middle piece is two panes deep against
the ends' one, so the three pieces were cut from the whole bridge in row 1: `props/bridge/west` (832px), `mid` (262px, two
panes, the bridge's own repeat of 131px, lamp-free so it repeats cleanly) and `east` (527px), all 257px deep. Joined with the
middle repeated they make one unbroken bridge. Not used by the game yet (the Sky Isles theme comes next).

## Round 545: the Sky Isles' generator art; Elaris's prompts

The owner's eight Sky Isles sheets (Archive_23, from `tools/art-refresh/sky-gen-prompts.md`) cut into
`assets/environment/sky-gen/` (96 pictures; sources in `src/`, see its README): eight ground textures (the hexagonal plaza
left out: its pattern isn't regular, so no cut of it tiles), five edge strips cut on their own repeat, 32 buildings, 8 wrecks,
8 walkable roof gardens (sizes in `building-px.json`, each sheet scaled so its middle building is 200px tall, as Round 496),
yard pieces, clutter, four landmarks, vehicles, trees, rooftop kit, posts, and the north-south bridge's three pieces. Sheet
frames drawn in dark green were painted out before cutting, and green shut inside an object (an awning, a bench's slats, a
water tower's legs) is see-through. Missing: the east-west bridge (prompt 8); turning the north-south one would lay its pylons
on their side. Not used by the game yet: the Sky Isles theme for the generator comes next, shown to the owner as a preview
before the Sky Isles switch over (as Solaris, Rounds 483-486).

`tools/key_object.py` and the city's art tools are unchanged; the cutting was done with `tools/cut_building_sheet.py`
(`SLOT_PREFIX`, `ENCLOSED`) and `prepare_city_art.py`'s texture blending.

Also: `tools/art-refresh/elaris-gen-prompts.md`, the nine prompts for Elaris (the forest), the next world after the Sky Isles,
in the same layouts (its lakes take the place of Solaris's rivers, crossed by wooden boardwalk bridges).

## Round 544: one contract for every generated world; the Sky Isles' art prompts

Owner: "lets do whatever will yield us consistent results across worlds when using our procedural algorithm, if you require
new art for that just send the prompts".

Checked first: art drawn larger than its pixels (the Round 541 blur) across both generated worlds. A browser audit of every
picture drawn while painting a third of each world's rooms found 6 of 146 enlarged, the worst 1.19x (a city shrine hall); the
rest, textures included, are at or under their pixels. Left as it is: capping buildings at their pixels would shrink them and
change how full every block is, which the owner approved.

What does make the worlds consistent is building every world with the one generator. Only the city and Solaris use it; the
Chronospire runs an older version, and the Sky Isles, Elaris and Vespera are hand-tiled paintings. Two steps:
- **The contract** (`tests/gen-theme-contract.test.cjs`): every world on the generator is checked the same way: its room map
  hooks; four quarters, each with its own building pictures; every picture its tables name on disk; every building, ruin and
  park size keeping its picture's proportions (3%); every landmark's aspect its picture's (1%) and `landmarkPx` its width; a
  size for every cargo piece and a height for every clutter piece. The city and Solaris pass; a new world must too.
- **The Sky Isles' art set** (`tools/art-refresh/sky-gen-prompts.md`): nine prompts, each complete, in the layouts the tools
  already cut for Solaris: ground textures, edges, two building sheets, yard pieces and clutter, ruins and roof gardens,
  landmarks/vehicles/trees/rooftop kit (landmarks at high resolution), and the bridge both ways. The look is the Sky Isles'
  own (pastel cyberpunk city above the clouds, glass deck); open sky takes the place of Solaris's rivers, crossed by glass
  bridges. When the sheets arrive the Sky Isles get a theme and move onto the generator.

## Round 543: the city's landmarks at a higher resolution

The owner generated the Round 542 prompt (`assets/environment/city-gen/src/landmarks-hires-round543.jpg`). The five landmarks
that were drawn larger than their pictures were cut from it (`tools/key_object.py --max=512`; the hologram stage with
`--clear-enclosed`, for the green inside its wireframe diamond): pylon 155x470, sculpture 512x334, holo-beam 407x434, mech
461x445, holo-stage 495x438 (were 84-256 px wide). The new drawings are the same objects with slightly different proportions,
so every city landmark's aspect ratio is now its picture's exact one, and the city has `landmarkPx` like Solaris: a landmark
is never drawn wider than half its picture (the room canvas is 2x). At seed 77 no landmark in either world is drawn larger
than its picture (the pylon exactly at its size). The four older 256px landmarks (fountain, billboard, hovercar, metro) are
capped at 128 room px wide too, so on some seeds they draw a little smaller than before. The city's art version is bumped.

Tests: `worldgen-codex` (now for the city too), `city-layout`, `city-buildings`, `city-surfaces`, `city-fill`,
`item-placement`, `sprites-page`; browser walks on city seeds 1 and 77.

## Round 542: prompt for the city's landmarks at a higher resolution

Owner: "give me a prompt to generate whatever you need to fix it, i can generate that". Five city landmarks are drawn larger
than their pictures (Round 541: pylon 2.1x, sculpture and holo-beam 1.3x, mech and holo-stage 1.1x).
`tools/art-refresh/city-landmarks-hires-prompt.md` asks for all five on one sheet, as large as a cell allows (they need 512px
on the longest side), described from the current pictures so they keep their look and proportions.

## Round 541: Solaris landmarks at full resolution

Owner: "it's not that its stretched, it's blurry due to being made too large, maybe we need to generate a higher resolution
image". The fountain's picture was 256px wide and Solaris drew it 260 room pixels across (520 canvas pixels: 2x enlarged);
the pyramid and sphinx were the same. The owner's sheet (`solaris-gen/src/Gemini_..._s9rmk...`) holds all four landmarks at
260-583px, but they had been cut and then shrunk to 256px. Re-cut at full size (`tools/key_object.py` takes `--max=N` now;
it never enlarges): pyramid 512, sphinx 512, fountain 406, obelisk 218 px wide. Their aspect ratios in `landmarkAspect` are
now the pictures' exact ones. A Solaris landmark is never drawn wider than half its picture (`landmarkPx`; the room canvas
is 2x), so the fountain draws at most 203 room pixels across instead of 260, sharp. Solaris's art version is bumped.

The city's landmarks (from Archive_5, not in the repo) are still drawn 1.1-2.1x their pictures (the pylon most): a request
for 512px versions is in `CHATGPT-NOTES.md`.

Tests: `tests/worldgen-codex.test.cjs` (no landmark drawn larger than its picture).

## Round 540: Codex's generation review, first steps; portal placement; one map style

Owner: "review chatgpt notes and implement fixes as necessary". `CODEX-NOTES.md` (Round 539) made six proposals for the
city and Solaris. Taken up:

- **Faster room masks and walk grids (proposal 2).** Each blocker marks only the 8px cells it covers (`cityMaskBlocked`),
  instead of every cell testing every blocker. A room's walk grid (`organicGrid`) is read from its mask in the generated
  worlds, instead of ~5,800 trips through `walkable()`'s wrappers per room. `cityEnemyOk` sweeps old seeds' tables only
  when the seed or world changes. Masks, objects and patrols come out identical on seeds 1 and 4242 (compared before and
  after); a new journey plus both worlds runs about 17% faster in the harness (9.4s to 7.8s).
- **Seeded shuffles (proposal 6).** `sort(() => rand() - .5)` asks a sort to order things with a comparator that contradicts
  itself. Browsers sort differently, so the same seed could lay a world out differently in Chrome and Safari (a save moved
  between them). There were six (the generator's squares and lot order; the points of interest, guaranteed objects,
  blessings and events). They use `seededShuffle` (Fisher-Yates). This changes new journeys' layouts. A save from before
  this round is marked `shuffleV: 1` when loaded and keeps the old order, so nobody's world changes mid-journey.
- **Building variety over the visible neighbourhood (proposal 4).** Among the few best-fitting pictures for a lot, one not
  already standing within 360px (`CITY_BUILDING_SPREAD`, about half a room) comes first; the 40px rule, district preference
  and fallbacks are as before. Over seeds 1, 2, 9, 21, 77 and 4242, same-picture pairs within 400px fell by about 20-35% per
  world (e.g. city seed 9: 60 to 41; Solaris seed 1: 35 to 22). Cross-district picks and picture scale are unchanged
  (34 against 36 cross-district picks; mean scale within 0.005).
- **Final coverage (proposal 1).** `genFinalCoverage(theme, seed)` sorts every cell of the finished world, per room, into
  street, sidewalk, sea, building, ruin, landmark, yard, park, square and residual ground, with the largest residual patch.
  Seed 77: about 12% residual in both worlds, 21-23% in the worst room. A diagnostic only; open ground isn't a fault in
  itself.

**Owner's requests during this round:**
- **The portal** (owner: "the portal should be placed with the same rules as interactable objects, not overlapping the road
  and edges"): it had one fixed spot (348,310 in a 104x165 box) in every room. In the city and Solaris it now gets its spot
  from `cityFixSpot` like the objects (`cityPortalSpot`, `portal: 80` in `CITY_ITEM_PX`): off the street, 5px clear of
  sprites and edges, away from patrols and the HUD, its picture standing on the spot.
- **The Map screen** (owner: "solaris map looks weird with all that background, just draw roads and objects ...
  standardized for all worlds ... neon city's map looks great ... you can use different color schemes but don't drastically
  change the map"): the tile worlds already drew the city's style (dark ground, pale roads with a kerb, objects). The
  generated worlds drew their own ground and road textures, which only looked right in the city. Solaris and the
  Chronospire now draw it in flat colours (`MAP_LOOK`: warm dark ground and sandstone roads; dark ground and brass roads);
  the city keeps its tiles.
- **Room names on the map** (owner: "very small, barely visible"): 6.5px and faint, status 5px, no box, in every world;
  the room you are in and boss rooms keep their frames; object badges are unchanged.
- **Room names beside the roads** (owner: "make sure the room text is not over the road, have it above a road in all
  rooms"): labels were centred on each room's crossing, on the road. `placeMapLabels` (`assets/map-terrain.js`) moves each
  to the nearest spot near the crossing whose whole box is off the road with a road just below it (beside one, where a room's
  roads only run north-south), reading the room's floor in the generated worlds and the map's road paths elsewhere. A lock
  note hangs under the name instead of widening the label, and labels scale with the map's zoom, so the spot holds at every
  zoom. `tests/map-labels.cjs` (browser): every label in all six worlds is placed and off the road, at 100% and 60%.

Not taken up yet (design changes for the owner to decide): reserving space for objects before scenery is placed (3), and
tying landmarks and compositions to room roles (5).

Also: `tests/auto-mastery.test.cjs` still expected a save with too many mastery uses to be refused; Round 535 clamps it
instead (so a journey isn't lost), and that round ran only the related suites. The test expects the clamp now.

Tests: `tests/worldgen-codex.test.cjs` (blocked cells exactly as the old loop, room by room; the walk grid as `walkable()`
gives it; the shuffle and its save versioning; no twin pictures within 40px; coverage shares add up). The full suite and
browser walks on city seeds 1, 2 and 77 and Solaris seeds 9 and 21.

## Round 539: Codex procedural-generation review notes

Owner: review the first two worlds and create a notes file for Claude in the repo.
`CODEX-NOTES.md` records a review of Round 538 across six seeds in Neon Aftermath and Solaris.
It proposes final-scene coverage scoring, measured navigation/placement optimizations, earlier gameplay-anchor
reservations, visible-neighborhood art diversity, role-aware landmarks and stable seeded shuffles.
The notes distinguish measured results from proposals and preserve the existing art, road and edge rules.
No game code or assets changed. Validation: six-seed plan/placement scan, city-buildings test, one CPU profile,
and live God Mode visual inspection. The full suite was not rerun for this documentation change.

## Round 538: notes for ChatGPT

Owner: "if you find that chatgpt is making mistakes and you want to let it know, feel free to provide a file for it to learn
from your notes". `CHATGPT-NOTES.md` (repo root):
- what went wrong: the worldgen review read an older commit, so its top finding had already been fixed;
- how to avoid it: random outcomes aren't bugs (fix `Math.random` to test them), give world, seed and room in every report,
  and say when something was seen only in God Mode;
- the sprite-sheet hand-over rules;
- what went well.

CLAUDE.md says to add to it when ChatGPT makes a mistake.

## Round 537: who does what; pair-fight drops checked

Owner: "chat gpt will handle fixing the sprite animations, you handle everything non graphical". Written into CLAUDE.md
(Working conventions).

The Round 535 pair-fight review noted a won pair fight with no card offered. Checked: that chest had rolled empty, one of the
chest's ordinary outcomes (`rollLootChest`). When the chest rolls a card, a pair fight offers the card of the enemy that fell
last, one chest a fight, as a single fight does. A check for it is in `tests/pair-gear-bugs.test.cjs`.

## Round 536: worldgen review fixes (travel stall, failed art, placement report)

Owner: Codex's gameplay and worldgen review (reviewed at Round 534). Its findings, one by one:

1. **City and Solaris placement caches mixed** (high): already fixed in Round 535 (the theme is in every cache key and
   mark). Checked again with the review's own repro (seed 9, room 4,4): the clearance answers are now the same whichever
   world is visited first.
2. **Solaris waypoint travel stalled the browser** (high; seen in God Mode). Profiled: the minimap drew *every explored
   room in the world*, not only the 3x3 rooms it shows. In God Mode every room is explored, so arriving in Solaris built
   all 51 map tiles, and each tile that finished loading asked for a full redraw, which built and drew them all again:
   the work grew with the square of the rooms. Now `drawMapTerrain` uses only the rooms in its window plus one ring (for
   the seams), and redraws asked for by arriving tiles are merged into one per frame. God Mode travel to Brass Yards: 3
   redraws and 24 tiles (was 51 tiles redrawn on every arrival); travel itself 1.5s instead of 2.5s in a headless browser,
   now about the same as in a normal journey.
3. **A room's paint waited for every picture and listened for `load` only** (medium): one picture that failed to load
   held the room unpainted for ever. `chronoArtImage` marks a failed picture (and forgets it after 20s, so it is asked for
   again); `paintChronoRoom` also wakes on `error`, draws a failed picture as an empty one, and doesn't keep such a room as
   finished, so it is painted again with the picture later.
4. **Relaxed placements weren't visible** (medium): `cityFixSpot` writes down every object it could only place by relaxing
   a rule (on the street, the HUD and margin, the edge gap, the patrols' distance); `cityPlacementReport()` lists the current
   world's. Seed 1: the city's 4,5 waypoint and 1,4 vault and Solaris's 6,4 merchant (the review's example), all for the
   edge gap only.

The review's sprite notes (Ember Jackal's uneven walk, Dust Devil's red fringe) are Codex's to redraw.

Tests: `tests/placement-report.test.cjs` (harness), `tests/travel-stall.cjs` (browser: God Mode travel builds at most 25
tiles in a few redraws; a room whose ground art is refused is still painted).

## Round 535: bug hunt fixes (26 bugs)

Owner: "Can you find more bugs?" Four reviews (saves and progression, enemies and pairs, battle, world) reproduced 26 bugs;
each fix has a regression check that fails on Round 534 and passes now (`tests/save-progress-bugs`, `pair-gear-bugs`,
`battle-core-bugs`, `world-bugs`).

**Saves and progression** (a save that fails validation loses the journey):
- Soulbinding a card with more uses than its mastery cap made the save unloadable: uses are clamped on soulbind, and the
  validator clamps instead of rejecting.
- Decks over 30 cards (legal up to 35) were rejected: `maxLegalDeckSize()`.
- Chronospire saves in rooms past the old 6x9 grid failed on a fresh page: the save's own seed map is built before the
  room check (`chrono-gen.js` `validateImport` wrapper).
- Reloading on a card-choice screen gave duplicate card ids: `nextUidAfter()` counts the battle's offers and piles too.
- Taking a health gear piece off and on healed you each time: gear HP is now removed on unequip.
- The Solaris arrival card pick was hidden behind the Heat intro: the intro waits until the pick closes.
- Species quests could target a species that never spawns: targets come from the world's patrols and their partners.

**Pair fights and gear:**
- When the target died during the enemy turn, the turn froze and the survivor could act twice: the turn now ends properly
  (`stepIn` in `encounter-depth.js`).
- Second Chance judged lethal partner hits on stale HP.
- Phase Veil, Mirror Sigil, Null Anchor and Rootbind were never used up by the partner; the partner's guard never reset.
- Pressure is per enemy; quest kills count both enemies of a pair; the overkill bounty measures the enemy hit.
- Riot Guard and Cloudstep no longer react to a frozen, countered or silenced enemy's skipped strike.

**Battle core:**
- Swipe no longer hits from an enemy dying to poison/burn, and you can't win at 0 HP.
- Mirrorguard reflects only Block that actually stopped a landed strike (not countered, after Rend).
- Lightning Disrupt halves all three Barrage hits; Rootbind is spread across Barrage's hits and kept when the strike is countered.
- Cinder Lance keeps a larger Burn already on the enemy.

**World:**
- No walkable item pads in the generated worlds (the hero could walk onto buildings or sea and be teleported); opened
  chests lose their pads elsewhere.
- Object-placement caches are keyed by theme, so city and Solaris rooms with the same key no longer mix.
- Objects keep away from patrols (70px where the room allows; Solaris seed 21 room 5,5's chest sits 64px away, the best
  off-street spot that small room has).

## Round 534: enemy sprite report

Owner: "generate a report ... of all the enemies that need animations or sprites improved. chatgpt will generate new ones".
`tools/art-refresh/enemy-sprite-report.md`: all 56 enemies checked (sheets viewed side by side; `tools/sprite_audit.py` finds no
broken sheets). Four bosses use another enemy's art (the Sun Pharaoh is the forest Bloom Tyrant); eleven enemies, two of them world
bosses, are recolours of an earlier world's creature; sixteen walk cycles barely move; six change size between frames; and every
enemy but the Sunwrapped Revenant lacks attack and hurt poses. The report opens with the sheet format so new art drops straight in.
No code changed.

## Round 533: five enemy-trait bugs fixed

A review (passed on by the owner to check) reported five trait bugs; each was reproduced with the real-script harness, then fixed
in `assets/enemy-traits.js`:

1. **Twin strike** read Freeze after the turn had spent it and took its extra hit straight off HP. Freeze is now read before the
   turn, and the extra hit meets whatever Block the main hit left (frozen: 6 → 0; 100 Block: 6 → 0; open: still hits).
2. **Phasing / Resistant on a lethal hit**: the reduction ran after the win. A card's hit is now remembered (`traitHit`), and
   `winBattle` first gives back what the trait would have (`traitLethalSave`): an enemy whose reduction keeps it up fights on.
3. **Trait effects of a card weren't saved** (the card saved first, then Phasing / Thorns / Brittle / Static field changed things):
   the wrapper saves after them.
4. **Purging on a pair's partner** did nothing (it required the targeted enemy); the partner halves its own Poison and Burn
   (`b.pair.other`).
5. **Bloodthirst** healed from every HP you lost that turn (Bleed, the partner's hit); it heals only from what its own hit got
   through, after the Block that was up.

`tests/enemy-traits-bugs.test.cjs` pins all five. Tests: enemy-traits, save-roundtrip, enemy-pairs, enemy-armor, enemy-temper,
boss-twists, expansion.

## Round 532: Oath of the First Star redesigned

The owner's Oath of the First Star redesign, levels 0-3 (a star-crested shield over a dais in a sky temple; replaces the old
paintings, whose level 3 robot bishop had four arms), 512px webp from the 1254px sources, added to `refreshedCardArt`,
`cards.js?v=round532`. The old pngs stay in place, unused.

## Round 531: Rewind Mend redesigned

The owner's Rewind Mend redesign, levels 0-3 (an emerald heart in a brass orrery on a clockwork plinth; replaces the paintings whose
open gauntlet had an extra finger, flagged in the art review), 512px webp from the 1254px sources, `cards.js?v=round531`.

## Round 530: Verdant Pact redesigned

The owner's Verdant Pact redesign, levels 0-3 (a vine-wrapped spring and sprouting seed; replaces the paintings whose gauntlets had
no fingers, flagged in the art review), 512px webp from the 1254px sources, `cards.js?v=round530`.

## Round 529: Elder Root redesigned

The owner's Elder Root redesign for levels 1-3 (512px webp from the 1254px sources). The zip's level-0 file is a moth creature
sprite sheet, not this card, so it was left out: level 0 shows the level-1 painting (`refreshedCardArt.elderRoot = [1, 2, 3]`;
`cardArtPath` falls back to the first painted level) until the right one comes. The card-art test, `cards.js?v=round529`.

## Round 528: the north-south bridge

The owner's north-south bridge sheet (from the Round 526 prompt; `assets/environment/solaris-gen/src/bridge-vertical-sheet.jpeg`)
cut into its north end, repeating middle and south end (`props/bridge/north`, `vmid`, `south`). `cityBridgeGrandV` draws a
north-south crossing with them, tilted like the buildings so the towers stand upright: each piece scaled by one factor so the
deck between the balustrades is 1.3 x the road's width (the south piece is 1% narrower on the sheet and has its own factor),
the north end's deck starting on the north bank, the middle repeating every 404px of the sheet down to the south end (the
last copy cut short), the south end's deck ending on the south bank with its towers hanging below. Measurements in
`CITY_BRIDGE_V`. East-west crossings keep Round 519's pieces. Tests: solaris-gen, city-surfaces, sprites-page,
item-placement; playtest walk Solaris 9: no problems.

## Round 527: Packet Sniff, Logic Bomb and Cinder Capacitor card art

The owner's paintings for Packet Sniff, Logic Bomb and Cinder Capacitor, levels 0-3, at `assets/cards/level*/<card>.webp` (512px,
from the 1254px sources; `refreshedCardArt`, the card-art test, `cards.js?v=round527`).

## Round 526: bigger bridges, on top; a prompt for a north-south bridge

- Owner: "make the bridge bigger so it covers the road underneath better": the deck between the balustrades is 1.3 x the road's
  width, centred on it (`CITY_BRIDGE_COVER`), so the balustrades sit outside the road's edges; the objects' clear space round it
  grows with it (`citySpriteBoxes`).
- Owner: "it needs to be the top texture": the bridges are drawn last, over the buildings, yards, lamps and clutter.
- Owner: "we need a seperate graphic for a vertical bridge": one complete prompt, `tools/art-refresh/solaris-bridge-vertical-prompt.md`,
  for the same bridge running top to bottom, drawn like the buildings (tilted 30 degrees, towers standing up), in three pieces
  (north end, a middle that repeats downward, south end). Until it comes, north-south bridges use the turned picture.

## Round 525: objects keep clear of edges; the quest mark smaller again

- Owner: "keep a buffer between interactable objects and edges as well". The drawn edges count in `citySpriteBoxes` now (kinds
  `edge:kerb`, a street's kerb, 4px either side of its seam; `edge:rim`, the outer 14px of a yard or park; `edge:sea-wall`,
  10px either side of the paving's seam with the sand), so an object keeps its 5px (`CITY_ITEM_GAP`) from them too. Sprites
  stay absolute; edges give way only in a room with no spot clear of them (a large object in a tight room): `cityFixSpot` and
  `organicItemSpot` try each step of their order (clear of the HUD and margin, then not, then the street) with the edges kept
  before relaxing them (`cityEdgesSoft`), and an object's whole picture, not only its spot, keeps clear of the HUD and minimap.
  Tests: `city-layout` (six seeds; at most two large objects touch an edge: seed 1's waypoint and vault, seed 2026's merchant),
  `solaris-gen` (one: seed 1's merchant), `item-placement` (sprites; `cityItemSpriteClear`). Playtest walks city 1 and Solaris 9:
  no problems.
- Owner: "make the exclamation point another 30% smaller": the quest mark is 11 x 18px.

## Round 524: the quest mark 30% smaller again

Owner: "make the quest exclamation another 30% smaller". 21 x 35px to 15 x 25px, nearer its object, a slightly smaller glow
(`layout-polish.css`).

## Round 523: Sapling Strike and Riptide card art

The owner's paintings for Sapling Strike and Riptide, levels 0-3, at `assets/cards/level*/<card>.webp` (512px, from the 1254px
sources; `refreshedCardArt`, the card-art test, `cards.js?v=round523` in `index.html` and `compendium.html`).

## Round 522: the quest mark drawn like the owner's example

Owner (a picture of a chunky gold exclamation mark): "can you do something more like this one". The quest mark is now a small
drawing (`questMarkSVG` in `quests.js`, used by `city-nights.js` too): a gold bar that narrows toward the bottom with rounded
ends, a hexagon dot, a darker gold outline, a pale highlight inside each, and a soft gold glow (`layout-polish.css`), 21 x 35px (owner: "25% smaller"). Checked
in the browser. Tests: quests, city-nights, item-names.

## Round 521: a gold quest mark

Owner: "make the quest exclamation point gold and bigger". The quest mark over an object with a quest to give was the red ❗
emoji (which can't be recoloured), 14-18px. It is now a bold gold "!" in text (`quests.js`, `city-nights.js`), 42px, with a
dark brown outline and a soft gold glow so it reads on any ground (`layout-polish.css`). Checked in the browser. Tests: quests,
city-nights, item-names.

## Round 520: 5px clear round every interactable object

Owner: "when placing interactable objects in game could you make sure they have no object or buildings touching them, they
should have at least a 5px buffer between anything else next to them". The Round 457 rule kept an object's picture off every
sprite's picture with a 3px margin; it is now `CITY_ITEM_GAP` = 5px, and the grand bridges (deck and the gate towers that stand
past the road) count as sprites too (`citySpriteBoxes`). The tests hold the 5px against every sprite and every other object in
the same room: `tests/city-layout.test.cjs` (city, six seeds) and `tests/solaris-gen.test.cjs` (Solaris, seeds 9 and 1).
Playtest walks city 9 and Solaris 9: no problems. Tests: item-placement, city-surfaces, coast-wall, exploration.

## Round 519: the owner's grand bridge

The owner's bridge sheet (from the Round 518 prompt; `assets/environment/solaris-gen/src/bridge-sheet.jpeg`) cut into its three
pieces (`props/bridge/west`, `mid`, `east`; the middle repeats seamlessly, 3px trimmed off each cut). `cityBridgeGrand` scales
all three by one factor so the deck between the balustrades is the road's width, stands the gate towers on the banks, repeats
the middle across the water (the last copy cut short) and lengthens a short bridge along the road; north to south it is the
same picture turned 90 degrees. Only true crossings are bridges (deck at most 6 cells across, 3-20 long): a road running along
a river is not. Without the art, the Round 517 parapet. Tests: solaris-gen, city-surfaces, sprites-page; playtest walk Solaris
9: no problems.

## Round 518: a prompt for a grand Solaris bridge

Owner: "lets just generate an over the top bridge graphic we can use for bridges instead that matches the aesthetic". One
complete prompt in `tools/art-refresh/solaris-bridge-prompt.md`: a monumental sandstone bridge seen straight down (so it can be
turned for north-south roads), drawn whole and cut into a west end, a seamless middle section and an east end, so it fits any
road width and river width at one scale. No code changed.

## Round 517: bridges built as spans

Owner: "not loving the look of the bridges, can you find the best algorithm for this online and implement it". Round 516 laid
the parapet only on 25px seams where both cells were river, so a bridge was a few short broken stubs. Following how road
generators place crossings (Galin et al., "Procedural Generation of Roads": a crossing is one straight span with no turns on
it) and how tile games draw them (a deck with an abutment on each bank), each stretch of road over a river is now one straight
deck (`cityBridgeSpans`): the road's full width, from bank to bank plus one cell onto land at each end. `cityBridgeDraw` lays the
parapet down both sides the whole way (outer face outward, world-anchored, so a bridge across a room's edge matches) and a pier
block at each corner; the kerb leaves the deck's sides to the parapet (one edge per seam). Tests: solaris-gen, city-surfaces;
playtest walk Solaris 9: no problems; seam-check unchanged (14, yard walls on seams).

## Round 516: the owner's Solaris ground, edges, props, ruins and gardens

The owner's four sheets from the Round 515 prompts (kept in `assets/environment/solaris-gen/src/`: ground, edge, props,
ruins-gardens). Every piece kept at its own proportions (one scale both ways).

- **Ground** (each tile cut inside its green frame, slow light drifts taken out, cross-faded at the edges; the market tiles cut
  to three whole repeats instead): open ground `dunes`, the ground beside roads `packed-earth`, river banks `riverbank`, the
  rivers `river-water`, squares and market yards `market-tiles`, caravan yards `threshing-floor`, paths `garden-gravel`. Roads
  stay the sandstone slabs (Round 514).
- **Edges** (cut on one repeat): kerb `kerb-blocks`, yard wall `mudbrick-wall` (a new `yard-edge` slot the yard rim reads first;
  the city has none, so its railing is unchanged), oasis rim `stone-rim`, and a **bridge parapet** (`bridge-edge`) along both
  sides of every road crossing a river, bitmasked like a kerb, the kerb leaving those seams to it (one edge per seam).
- **Yards**: no more car parks in Solaris. A yard is a caravan yard (tent, cart, crates, a resting camel, straw) or a market
  yard (stalls, a rug rack, a well) on its own floor (`GEN.yardKind`, `GEN.yardSets`). Touching yards are one area (Round 475)
  and take one kind, so two floors never meet without a border.
- **Clutter**: water jars, pottery, a potted palm, rocks, a dry shrub, a cactus and bones along the roads; a cloth banner as the
  sign. None stands within 28px of a river.
- **Ruins and gardens**: eight ruins (`ruinpic-*`) and eight walkable oasis gardens (`parkpic-*`), placed like the city's
  (Round 502).
- The old stand-ins moved to `unused assets/environment/solaris-gen/`. `tools/cut_building_sheet.py` takes `ENCLOSED=clear`
  (green inside an object, between a wheel's spokes, is see-through). Sprites manifest rebuilt.
- Playtest walk, Solaris seeds 9 and 1: no problems. Seam-check Solaris 9 lists 14 stretches; the ones looked at are yard walls
  and a ruin's edge lying exactly on a room seam, not cuts. Tests: solaris-gen, city-surfaces, sprites-page, city-buildings,
  city-layout, coast-wall.

## Round 515: prompts for Solaris's ground, edges, yards and ruins

Owner: "give me a prompt to improve on solaris graphics as you deem necessary". Four prompts, each complete on its own, in
`tools/art-refresh/solaris-ground-prompts.md`: nine seamless desert ground tiles with no direction (sand, packed earth,
sandstone road, market tiles, caravan yard, threshing floor, river bank, river water, garden gravel); five edge strips (sandstone
kerb, mud-brick yard wall, oasis stone rim, a bridge parapet for the river crossings, garden tile edge); sixteen yard pieces and
desert clutter (tents, carts, crates, camel, stalls, rugs, a well, straw, jars, pottery, potted palm, banner, rocks, shrub,
cactus, bones); eight ruins and eight walkable oasis gardens in the building sheets' layout. No code changed.

## Round 514: rivers in Solaris, and roads that aren't the ground

Owner: "can we add rivers and make sure road tiles are different from ground tiles?"

- **Rivers** (`GEN_THEMES.solaris.hole` / `.rivers(seed)`): a river winds from Solaris's north edge to its south (about two
  cells, 100-150px, wide), and a narrower one runs in from the east or west to meet it, both from the journey's seed on
  50px world cells. They use the sea's machinery: the water blocks, nothing is built within its shore band, and a road across
  a river stays walkable (a bridge). Solaris turns off the city's sea wall, lip and wide beach (`coastWall`, `coastLip`:
  false) and draws plain sandy banks with no edge (`softBanks`); the city's rule that dries a patch of sea cut off by streets
  is off for rivers (a road would have dried every stretch it crosses).
- **Roads**: Solaris's roads were the ground's own sand (Round 485). They are now its sand-coloured sandstone paving
  (`surfaces/sidewalk/sidewalk`), so a road reads as a road; the ground and verges stay sand.
- `tests/solaris-gen.test.cjs`: roads differ from the ground; rivers exist, none of their water can be walked on, roads cross
  them. Playtest walk, Solaris seeds 9 and 1: no problems. Seam-check Solaris 9: 1 (was 2). City tests unchanged.

## Round 513: a hidden chest shows its rewards in a pop-up

Owner: "chests in the world dont show the rewards as a pop up". A hidden chest's rewards (its potion or Upgrade Crystal, and
the loot card it draws, Round 380) were only toasts at the foot of the screen, easy to miss. Now one pop-up (`showChestRewards`
in `assets/enemy-drops.js`) shows all of it as pictures, as the victory screen does: the crystal, a potion tile, and the card
itself, with Continue. It replaces the crystal-only pop-up and the toasts. `tests/chest-popup.test.cjs`; checked in the browser.

## Round 512: the kerb runs whole past yards

Owner (a picture of a yard's railing meeting a street's kerb): "any way to fix this edge issue that occurs when edges meet".
A yard or park beside a street painted its ground over the inner half of the street's kerb, so the kerb looked cut off and a
dark square showed where the railing began. The street kerbs are now drawn into a layer of their own too (`cityKerbLayer`) and
stamped again over yard and park ground only, before the rims: the kerb runs on whole and the railing's open end meets its
inner face (Round 471). Seam-check city 9: 0. Tests: city-surfaces, city-layout, city-furniture, city-buildings, coast-wall.

## Round 511: the beach can be walked on again

Owner: "can't walk on the beach anymore? lots of pathing issues now". Round 510 drew the wider beach (and in places the
walkway's paving) over some of the sea's cells, but the walk mask still blocked every sea cell, so ground that looked like
beach or paving could not be walked on. Now the sea that blocks is the sea as drawn: `cityBlockers` blocks a sea cell's 25px
quarters only where `genSeaDrawn` says the sea shows (a sea cell that is neither paving nor within the beach's reach of the
paving, `genCoastReach` / `genPavingDist`, the painter's own rule).

- `tests/coast-wall.test.cjs`: no drawn sea can be walked on; at least 95% of the drawn beach can (seed 9: 2422 of 2494
  cells; the rest are behind lots or at room edges). `tests/city-surfaces.test.cjs` counts the sea as drawn.
- Playtest walk (every door and item by tap route): seeds 9 and 1, no problems. Tests: city-surfaces, city-layout,
  city-buildings, city-fill, city-furniture, solaris-gen, item-placement.

## Round 510: a walkway, room for buildings, straight runs and a wide uneven beach

Owner: "need rule for no buildings overlapping sand and beach, need min curb size to increase, the strip of sidewalk by the
beach is too narrow", "the entire corner is a fiasco, too many edges coming together in one place", "we should never have
overlapping edges", "i like it straight", "i do want the sand to be uneven", "the sand should be wider or further out".

- What must be paving (`genCoastSand`): every street and a walkway `GEN.coastWalk` = 2 cells (50px) round it, every lot
  (building, yard, park, landmark) and `GEN.coastLotGap` = 1 cell round it, and all ground that isn't beach (the plan's own
  beach band now counts as beach: it was left as bare paving).
- The coast is decided in world-aligned blocks of `GEN.wallMinRun` = 4 cells: a block holding anything that must be paving is
  paving, any other is sand. So the wall runs straight along the block grid, every run at least 100px, the walkway 2-5 cells
  wide, and no wall strip can meet a kerb, a rim or a building (it stands at least a cell clear of each). This replaces the
  Round 509 smoothing passes, which chased each other.
- The beach in front of the wall is `GEN.beachWide` = 100px deep on average, its water's edge wandering up to
  `GEN.beachWobble` = 40px either way (world noise, so it runs on across rooms), never under `GEN.beachMin` cells.
- `tests/coast-wall.test.cjs` (seeds 77 and 9): walkway width, lot gap, no wall run under 100px. Seam-check unchanged from
  before (city 1: 4, 9: 0, 77: 8; Solaris 9: 2). Tests: city-surfaces, city-layout, city-buildings, city-fill, solaris-gen.

## Round 509: the beach worked out once for the whole city

Owner: "we need a minimum curb size, then a minimum beach size as part of the algorithm". The sand is now worked out once for
the whole city (`genCoastSand`) rather than per room, which disagreed at seams. The drawn sea is held back from the paving by
the minimum beach (the smooth shoreline could reach past the sea's cells). A sea cell reaching a street's sidewalk is paving.

## Round 508: no thin fingers in the sea wall

Owner: "fix the single cell issue". Where the sand's 50px cells left a strip of paving one or two cells wide between sand on
two opposite sides, the sea wall ran a narrow U round it. `sandReach` now turns such strips to sand (and a one-cell slit of
sand between paving to paving), so the wall runs straight past. Checked on seeds 2 and 9; seam-check city 9: 0 cut stretches.
Tests: city-surfaces, city-layout, city-buildings.

## Round 507: the sea wall on the grid

Owner: "that beach curb looks real bad, are you using the proper edge techniques?" No: Round 506 bent the strip round the
coast's smooth outline (`cityEdgeAlong`), which breaks it into slices on every curve, the reason Round 461 dropped strips there.

- With `GEN.coastWall` the beach is straight-edged on the grid: the sea's 50px cells and the ring round them, counted only where
  they reach the water without crossing a street (`sandReach`; a sliver trapped behind a street is paving, or the wall looped
  round it). The water's own edge stays smooth.
- The wall is laid like every other edge, by the 3x3 bitmask (`cityGridKerb`: one piece per straight run, an arc per corner),
  centred on the seam between paving or street and sand, drawn after the streets (`coastWallDraw`). The streets' kerbs leave
  any seam onto the sand to it (one edge per seam).
- Checked on seeds 1 and 9 by eye; seam-check city 9: 0 cut stretches. Tests: city-surfaces, city-layout, city-buildings,
  sprites-page.

## Round 506: the owner's sea wall along the beach

The owner's sea wall sheet (from the Round 505 prompt; kept as `assets/environment/city-gen/src-edges/seawall-sheet.jpeg`), cut
at its block joints into one seamless strip (`surfaces/waterfront-edge/seawall.webp`: plain blocks, a grate, more plain blocks,
then the teal-lit blocks with bollards), keyed off green, one scale both ways.

- With `GEN.coastWall` (on in the city) the paving's edge on the beach is this strip, laid along the beach's outline by
  `cityEdgeAlong` (20px, coping against the paving, its face going down to the sand, placed by world position so it runs on
  across rooms). Streets meeting the sand get it too, only next to the road. Without the art it falls back to the Round 461
  drawn lip. The owner asked to push it and judge it in game; the turns of the coast show the strip as short straight runs.
- `CITY_SURFACES` waterfront-edge rule updated; sprites manifest rebuilt. Tests: city-surfaces, sprites-page, city-buildings.

## Round 505: the owner's kerb and yard railing

From the owner's edge sheet (`src-edges/sheet-1.jpeg`): the street kerb is `surfaces/curb/kerb-neon` and the rim round yards
and parks `surfaces/park-edge/rim-rail` (its solid lower part kept, so the railing has no holes). The old kerb and rim art moved
to `unused assets/`. Shown to the owner before and after; the owner asked to push it to test in game.

## Round 504: ground textures in the buildings' style

The owner's ground sheet (from the Round 503 prompt; kept as `assets/environment/city-gen/src-ground-1.jpeg`). Each tile cut
inside its green frame (the parking tile inside its own drawn frame); tiles with a grid of joints (slabs, hex paving, deck
plates) cut to a whole number of their repeats so the joints meet across every seam, the others cross-faded at their edges;
each kept at its own proportions (one scale both ways, never distorted). The alley setts tile is not used (it reads as brick,
and every road and alley is the one road texture).

- Sidewalk paving: `paving-slabs` or `paving-hex` (one per city, as before), road and alleys `asphalt`, beach `sand-pale`, sea
  `sea-night`, and each yard its own ground: parking yards `parking`, cargo yards `deck-plates`, rubble yards `rubble-ground`
  (tex keys `yard-cargo`, `yard-rubble`, chosen by `cityYardKind`).
- The old textures moved to `unused assets/environment/city-gen/surfaces/`. Tests: city-surfaces, sprites-page, city-layout,
  city-fill, solaris-gen pass.

## Round 503: prompts for ground textures and edges that match the buildings

Owner: "can we get matching texture tiles that fit in better with the aesthetic of the buildings?".
`tools/art-refresh/city-texture-prompts.md`: two complete prompts in the buildings' clean, outlined style: 9 seamless ground
tiles (paving, plaza, road, parking and cargo yards, rubble, sand, sea, alley setts) and 4 seamless edge strips (kerb, yard
rim, park kerb, beach lip). New edges are shown to the owner before they go in.

## Round 502: the owner's ruins and walkable parks in the city

The ruin and park sheets (Archive_21), 16 each, cut with `tools/cut_building_sheet.py` (now `SLOT_PREFIX` for the folder, and
`ENCLOSED=dark` for ruins: green showing through a hole or broken window is the ruin's dark inside, not kept as green) to
`props/ruinpic-<market|homes|tech|blast>/` and `props/parkpic-<quarter>/` (sheets kept as `src-ruins-1.jpeg`, `src-parks-1.jpeg`).

- Ruins: a blast-zone lot that was a ruin is built around a ruin picture (its quarter's, or the blast zone's row), by the
  buildings' rules (one scale, 0.75-1.25, the lot shrunk to it, no twins side by side; `l.ruinPic`). It blocks like a building.
  Where none fits it is a rubble yard as before. 25-40 per city.
- Parks: about one building lot in twelve (not on the docks or in a blast zone), and about half the yards, become a walkable
  park picture (`use: 'parkpic'`) where one fills at least 60% of the lot; the lot shrinks to it. A park blocks nothing (it is
  ground; its kerb is drawn in), objects keep clear of its picture (`citySpriteBoxes`), and a yard beside one keeps its own rim
  (`cityRimKeep`). 16-24 per city.
- Tests pass (city-buildings, city-layout, city-furniture, city-fill, city-surfaces, solaris-gen, item-placement, sprites-page);
  `SEED=9 node tests/playtest-walk.cjs city` clean.

## Round 501: the world is built around the owner's buildings; no generated buildings

Owner: "can we redesign the algorithm to build a world out to fit these pre drawn sprite buildings? I do not want any
procedurally generated buildings in the game". `GEN.spriteWorld` (on in the city and Solaris), a pass in `genWorld` after the
lots are cut and their uses set:

- Every building lot is built around one of the owner's pictures, chosen once for the world: its own quarter's first, another
  quarter's only where none of its own fits (or where every one that fits is already next door), one scale for both sides,
  0.75-1.25 (never distorted), the best fill among the top three, never one a lot within 40px already has where another fits.
- The lot shrinks to the picture: footprint = picture + 8px padding, on the 25px grid, on the lot's front edge and centred.
  What is left over is a yard (with its rim, cars, cargo or rubble) when 3x3 cells or more, else open paving. A lot no picture
  fits is a yard. `cityLotSprite` reads the world's choice.
- No generated buildings remain: ruins are rubble yards in their blast zones until the ruin sheet comes (prompt in Round 500),
  and the mall is off (`GEN.mall`), since it was a generated building.
- Every building lot in both worlds has a picture (city 222-241, Solaris 233-258 on seeds 1, 9, 77). Tests: `city-buildings`
  (every building lot pictured; at most 10% from another quarter), `city-layout` and `city-furniture` (the generated-building
  checks only without `spriteWorld`: storeys, wall variety, ruins, mall). `SEED=9 node tests/playtest-walk.cjs` clean in both.

## Round 500: prompts for walkable parks and ruined buildings

Owner: "lets get prompts for walkable park areas, also unwalkable ruins and destroyed buildings". `tools/art-refresh/city-park-ruin-prompts.md`:
two complete prompts in the building sheets' layout: 16 small parks (whole rectangles of walkable ground with their own kerb and
a front entrance, low things only, open middles, a row per quarter) and 16 ruins (destroyed buildings inside their own outline,
the last row a blast zone). Placing them comes when the sheets arrive.

## Round 499: the owner's desert buildings in Solaris

The two Solaris building sheets (Archive_20). They share many buildings; 23 different ones are cut to
`assets/environment/solaris-gen/props/building-<quarter>/` (the sheets kept in `src/buildings-1.jpeg`, `src/buildings-2.jpeg`):
the bazaar's spice shop, bazaar hall, crystal and fruit stalls; adobe, terrace, beehive, thatch and wind-catcher houses; the
solar hall, skiff hangar, battery tower, relay house, pyramid power station and observatory; the well house, domed bathhouse,
water shop, cistern house, pyramid shrine, sun temple, obelisk gate and oasis garden house. They stand on Solaris's building
lots by the city's rules (`cityLotSprite`: never distorted, 0.75-1.25, of the lot's quarter, no twins side by side): about 80%
of them. `tools/cut_building_sheet.py` now gives every piece in a grid cell to that cell's building (rugs, pots and baskets
standing apart on the green stay with their stall), and skips cells named null (buildings already cut from another sheet).
`tests/city-buildings.test.cjs` checks Solaris too.

## Round 498: no grass parks in the city

Owner: "i think we need to remove all the park/grass areas and just place sprites in their place as well, they look weird".
`GEN.noParks` (on for the city, off for Solaris, whose oases stay): a lot that was a pocket park is a building lot when it is
big enough (one of the owner's buildings where one fits, else a generated one) and a yard (cars, cargo or rubble) when small.
No grass, trees or park rubble in the city. `city-furniture` and `solaris-gen` tests updated (no park rubble or trees in the city);
`SEED=1` and `SEED=9 node tests/playtest-walk.cjs city`: every door and object reachable.

## Round 497: prompts for Solaris's buildings

Owner: "give me prompts for solaris next, buildings, desert huts, pyramids, all desert themed".
`tools/art-refresh/solaris-building-prompts.md`: two complete prompts, 16 buildings each, the city's layout (4 x 4, wide and narrow
in every row, one scale), a row per Solaris quarter (bazaar, mud-brick homes, solar works, water quarter and temples), 1-2
floors, daylight; huts, domes, stepped pyramids and an obelisk gate among them.

## Round 496: the owner's buildings in the city

Owner: the two sheets of whole buildings (Archive_19), "please never distort buildings to make them fit. you can increase or
decrease the size but never distort".

- `tools/cut_building_sheet.py` keys the green out, finds each building as one piece (green shut inside one, like greenhouse
  glass, is kept) and cuts the 32 buildings to `assets/environment/city-gen/props/building-<quarter>/` (market, homes, tech,
  garden; the sheets are kept as `src-buildings-1.jpeg` and `src-buildings-2.jpeg`). `CITY_BUILDING_PX` gives each one's size in
  the game at its sheet's scale (sheet 1 about 200px tall, sheet 2 about 180px, so floors match the generated buildings).
- `cityLotSprite`: a building lot shows one of its quarter's pictures when one fits its box (the lot less its 8px padding)
  **at one scale for both sides** (0.75-1.25 of its size, never stretched or squeezed) and fills at least 80% of the box's
  width and 75% of its depth; it stands on the lot's front edge, centred. Lots within 40px of each other never show the same
  picture; when every fitting picture is already next door, the lot keeps a generated building. Choices are made once for the
  city in the lots' own order, so a building across a room's edge is the same in both rooms. Ruins, the mall and lots nothing
  fits keep generated buildings. Placement, overlap rules and walk masks are unchanged (the whole lot still blocks).
- About 80% of building lots now use the pictures (seed 77: 179 of 223). `tests/city-buildings.test.cjs` checks the rule on
  three seeds (undistorted, 0.75-1.25, inside its lot, of its quarter, no twins side by side, every picture on disk).

## Round 495: a second building sheet prompt

Owner: "lets make another 16 buildings for variety". Sheet 2 in `tools/art-refresh/city-building-prompts.md`: the same layout
and scale as sheet 1, 16 different buildings (four per quarter), complete on its own.

## Round 494: every image prompt is complete on its own

Owner: "please never separate the prompts with a shared part and an individual part, each prompt should always contain the
shared part so i can copy the entire thing for each". A standing rule in `CLAUDE.md` (Working conventions).

## Round 493: one prompt for all the city's buildings

Owner: "can this be done in a single prompt to make multiple buildings at a time please? i want at least 4 buildings per sheet
per area". `tools/art-refresh/city-building-prompts.md` is now one self-contained prompt: a 4 x 4 sheet, a row per quarter
(market, homes, tech, garden), two wide and two narrow buildings in each, all 3 floors at one scale. Run it again for more.

## Round 492: prompts for whole-building sprites

Owner: "lets get a prompt to generate buildings then we only place them where they fit and leave procedurally generated
buildings everywhere else for now". `tools/art-refresh/city-building-prompts.md`: a shared prompt and one part per city
quarter (market, homes, tech, garden). Each sheet: 4 x 2 equal cells on pure green, a row of 4 wide buildings (~150 x 200 in the
game) and a row of 4 narrow ones (~100 x 180), all with exactly 3 floors at one scale, seen at the game's 30-degree tilt (roof
and front wall only), no ground, no shadows, no text. Sized from the city's lots (building boxes mostly 100-150 wide, 150-210
deep). Placing them (only on lots they fit, 0.85-1.15 scale at most; the rest stay generated) comes when the sheets arrive.

## Round 491: building massing, a prototype (off)

Owner: "our building generation algorithm is complete junk, the buildings are ugly and basic, any way you can find a new
technique for this?", then "go ahead" on a prototype. A CityEngine-style massing step for the city's buildings, behind
`GEN_THEMES.<theme>.massing` (off; `CITY_FLAGS='{"massing":true}' node tests/city-atlas.cjs` paints it): each building lot is
split into volumes before drawing (one block, a podium with a tower set back on it, a setback, two wings at different
heights, an L), drawn back to front, each with its own roof, parapet and floor-by-floor south wall; a tower may rise over the
building behind it (only a building, never a street, yard or park: `GEN_MASS_OVER`, 125px), since a lot alone holds about
three floors. Placement, overlap rules and walk masks are unchanged (everything is the lot's own box, plus the overhang).

Result, judged against the current city on the same seed: more variety of height and shape, but not a clear improvement with
the art in the game. A tower over the building behind reads as a box laid on it, and the large flat roof textures and strip
walls, which make the buildings look basic, are still what you see most. Left off; the next step is the owner's call (art in
kit form for roofs and facades, or a different projection with real height cues).

## Round 490: palms never stand in the pool

Owner: "Palms should never start in the pool". Round 489 kept a tree's middle out of the pool, but a palm's trunk meets the
ground at the bottom of its picture (1.3 x its radius below its middle), so a palm north of the pool could stand with its
foot in the water. Rule: the trunk's base (0.4 x the radius wide, at the picture's bottom) stands 4px or more clear of the
pool (`cityTreeFootInPool`); the canopy may hang over the water. Every palm is checked, the scattered ones and the ring round
the pool. The pool sits lower in its oasis (54px or 32% from the north rim, 30px or 20% from the south), so the palms on the
north bank have room; an oasis under 130px deep is a palm grove. `tests/solaris-gen.test.cjs` checks no trunk is in a pool.

## Round 489: no cut-off trees, lamps or beach squares in the first two worlds

Owner: "go through the first 2 world looking for missing edges and cut off textures if you can, find why and add rules to keep
it from happening again".

- **How it was looked for**: `node tests/seam-check.cjs [city|elaris] [seed] [crops-dir]` (new; needs the page on :8123) paints
  every room and compares the pixels on both sides of every room seam: something drawn in one room and not the next shows as a
  run of sharp changes. Seams were nearly clean on seeds 1, 9 and 77 in both worlds (the stretches it lists now are edges that
  happen to fall on a seam, such as a glass roof's frame or a pool's lip ending 1px above it: look at its crops). The rest was
  found by eye on close-up atlases of both worlds.
- **Trees sliced by their park's outline** (palms in Solaris's oases, trees in the city's parks): a tree is drawn 2.6 x its
  radius across, inside the park's outline, but was placed only 14px from the park's edge. Rule: the whole canopy (1.3 x the
  radius) stands inside the park and clear of its rim (`CITY_TREE_INSET`, 16px); a tree that doesn't fit is smaller, or left
  out under 8px (`cityParkTrees`). Oases keep their palms: the pool is a little smaller (`cityOasisPool`) and palms stand in the
  ring round it, in its corners and halfway along long sides; a narrow oasis is a palm grove without a pool.
- **Lamps cut at room seams**: a lamp's light reaches 80px, and a post near a room's top edge stands over it, but a room drew
  only its own furniture. Rule: a room draws its eight neighbours' street furniture that reaches into it, light and picture
  (`cityFurnitureNear`); objects keep clear of those too (`citySpriteBoxes`).
- **A square of bare paving framed by the beach's lip** (the leftover from Round 462): a street stub one cell deep is never
  painted as road (the road painter lays road only where the plan's own drawing covers a cell's middle), but the coast treated
  it as street and left no sand there. Rule: one answer to "is this street painted as road here" (`roadDrawnCell` in
  `paintChronoRoom`), used by the coast's sand and by the cut under the road; a stub that isn't painted is shore by the sea.
- `tests/solaris-gen.test.cjs`: every tree in both worlds stands wholly inside its park; rooms draw their neighbours' furniture.

## Round 488: the test suite runs again; faster new journeys and world switches

Owner: "fix it and make sure it doesn't take so long moving forward". `tests/rebalance.test.cjs` never finished (past 25
minutes, on `main` too). Since Round 448 every journey has a random seed, so every `newGame()` generated a whole city
(~6s), and the suite starts journeys by the hundred (600 for one elite-rate check alone).

- **The harness fixes the seed** (`tests/expansion.test.cjs`: `FIXED_SEED`, 77 or `SEED=<n>`; `RANDOM_SEEDS=1` for fresh ones,
  read by `newGame()` in `assets/expansion.js`). Each world is generated once per test file and reused.
- **Switching worlds keeps each world's caches** (`assets/city-gen.js`): they are flushed only when that world's own seed
  changes (`cityGenSeedOf`), and the walk masks are kept per world and seed. A city-to-Solaris round trip (a portal) went from
  ~8s to ~0.15s.
- **New journeys start faster**: the region lookups behind every walk test are kept until the region changes (`genRegion`,
  `cityGenStale`), each room's mask is found by its key (`cityRoomWalk`), and the merchant's room is the first in a
  seed-drawn order that has a spot (`findMerchantRoom`), not a spot found in every room first. ~3.2s instead of ~7s in the
  harness. The merchant may stand in a different room in a journey already under way.
- `rebalance`: the elite-rate check reads each room's elite chance instead of 600 journeys; the mini-boss crystal check varies
  the loot roll, not the journey seed (60 cities); two crash sweeps use 4 and 5 seeds (were 7 and 15). 146s, was endless.
- `crystals-touch-boss` walked from fixed spots on the old tile Solaris's streets; it now starts at the generated rooms' doors
  (it passed only on seeds whose street happened to be there).
- The whole suite with `timeout 300` per test: every test passes, the slowest 144s (`rebalance`), ~39 minutes in all.

## Round 487: Paradox Edge, Noon Peal, Noon Blaze and Lightning Rod card art

The owner's paintings for Paradox Edge, Noon Peal, Noon Blaze and Lightning Rod, levels 0-3, at
`assets/cards/level*/<card>.webp` (512px, from the 1254px sources; `refreshedCardArt`, the card-art test, `cards.js?v=round487`).

## Round 486: Solaris is played on the generator

Owner: "Not seeing these changes live", then "continue". The generated Solaris (Rounds 483-485) is now the Solaris you play.

- `assets/city-gen.js` answers for the generated region you are in, not just the city: `GEN_REGIONS` (the city, and Solaris as
  region `elaris` with theme `solaris` while `GEN_SOLARIS_LIVE`), `genLive()`, `genTheme()`, `genDy()` (the city's room keys
  run from row 4, Solaris's from row 0), `genWorldCell()`; its caches are keyed by theme and seed (`cityGenKey`,
  `cityGenStale()`). The walk mask, doors, object placement (clear of every sprite, off the streets), patrols, the Map screen's
  roads and tiles (`assets/map-terrain.js`) and room preloading (`assets/room-preload.js`) all follow.
- Solaris's ground is painted by the generator (`paintSolaris`), its organic walk area reads the generated mask, objects are
  placed as in the city (`itemsOnGround()` is off there), and it has **no diagonal roads**: `worldDiagTable()` answers none and
  `configureRegion` drops those exits. The rooms stay joined through their straight doors (checked).
- Alleys get a one-cell sand verge in Solaris (`GEN.alleyVerge`): an alley with a house on each side left the hero no way
  through (doors with no route on seed 9). Making every street a full road (tried first) thinned the town out too much.
- Tests: `tests/solaris-gen.test.cjs` checks that Solaris is played on the generator (every door can be stood in, no diagonal
  exits); `item-placement` and `tests/playtest-walk.cjs` treat the generated Solaris like the city; `map-diagonals` checks the
  Sky Isles only. `SEED=1/9/77 node tests/playtest-walk.cjs elaris`: all 51 rooms, every door and object reachable, no errors.

## Round 485: bigger monuments, sand roads

Owner, on the Solaris preview: "Bigger monuments, roads need to be sand, density is okay".

- Monuments: a monument's square takes the building lots beside it that share its street front (`GEN.landmarkSpan`, up
  to 420px; the square keeps the shallower depth, the rest of a deeper lot is open sand), and each room's lot is chosen
  for the largest monument it can then hold. Broad monuments (pyramid, sphinx, fountain) take the big squares, the
  obelisk the narrow ones, at most three of those; a room with no room for a big monument keeps its houses. Up to 360px
  across (`GEN.landmarkW`): pyramids and sphinxes now stand 200-280px wide, about twice the size before.
- Roads: Solaris's roads and alleys are the sand texture, a shade darker (`roadDim`), with their sandstone kerbs and no
  lane markings (`GEN.noLanes`).
- `tests/solaris-gen.test.cjs`: roads are sand, broad monuments at least 200px wide.

## Round 484: no lamps in the desert

Owner, on the Solaris preview: "No lamps in desert". Solaris's lamp slot is empty (`GEN_THEMES.solaris.tdArt.lamp`), so the
generator places no street lamps there and draws no lamp glow; the city keeps its lamps. `tests/solaris-gen.test.cjs` checks it.

## Round 483: Solaris on the city's generator (a preview)

Owner: "can we apply the same world generation algorithm to solaris but instead of city buildings we will want to have
pyramids, huts and buildings that fit the techno desert theme". First step: the generator can build Solaris from the
owner's Round 481 sheets. **Not switched on**: Solaris is still played on its tile world until the owner has seen it.

- The city's art tables (`CITY_TD_ART`, `CITY_DISTRICT_ART`, `CITY_ROOF_KIT`, `CITY_LANDMARK_ASPECT`, `CITY_CARGO_SIZE`,
  `CITY_CLUTTER_H`, `CITY_DOOR_WALLS`) now read the theme in use (`genThemed`): a theme with its own table (`GEN.tdArt`,
  `GEN.districtArt`, ...) gets it while it is `GEN`; the city keeps its own. `cityArtPath` follows a theme's folders
  (`GEN.surfaceSlots`, `GEN.slotDir`).
- `GEN_THEMES.solaris`: Solaris's room map (`SOLARIS_LAYOUT`, 9x6, three corners cut), its seed-picked main roads, no sea,
  sand between everything. Four quarters: the bazaar (sandstone, spice stalls, clay roofs), the mud-brick homes (adobe,
  hut doors, woven roofs), the solar works (solar walls and roofs, tech fronts) and the water quarter (copper roofs, water
  sellers). Houses are 1-2 floors (`GEN.floorRange`). Rooftop kit (chimneys, tanks, windcatchers, mirrors) only on the
  plain gravel and sandstone roofs. Monuments (pyramid, obelisk, sphinx, fountain) take the largest street-front lot
  (`GEN.landmarkLot`, `GEN.landmarkW`). Parks are oases: oasis grass, palms, the oasis rim and a pool of water with a
  drawn stone lip in the middle (`cityOasisPool`; the pool blocks walking and objects). Daylight: the city's night dimming
  of ground, roads, parks and lamps is a theme setting (`groundDim`, `pavingDim`, `roadDim`, `parkDim`, `lampGlow`).
- `THEME=solaris node tests/city-atlas.cjs [seed] [out.png]` paints the generated Solaris for checking by eye.
- `tests/solaris-gen.test.cjs`: every room planned, every picture on disk, the city's tables untouched, monuments of all
  four kinds, oases with pools, houses of 1-2 floors, on three seeds.

Next (after the owner's look): wiring it into play (walk mask, objects, doors, the Map screen), as `assets/city-gen.js`
does for the city, and the diagonal roads between the cut corners.

## Round 482: the oasis rim

The owner redrew the oasis rim as a straight strip (the first one curved in its middle, so it couldn't run along an
edge). It is cut on one whole repeat of its pattern (2034px of the 4128px source, brass posts once per repeat) and
scaled to 128px tall: `assets/environment/solaris-gen/surfaces/park-edge/oasis-rim.webp`, so it tiles along an oasis's
edge with no seam. The source is kept in `src/oasis-rim.jpeg`. Still art only: the Solaris generator theme comes next.

## Round 481: Solaris generator art prepared

The owner's four Solaris sheets (ground and edges, walls and shop fronts, roofs and rooftop kit, landmarks, vehicles,
street objects and plants) cut into 41 pieces in `assets/environment/solaris-gen/` (see its README), ready for a Solaris
theme on the city's generator. Not wired in yet. Left out: the thatched and canvas roofs (single roofs, not repeating) and
the oasis rim (curved in the middle).

## Round 480: a yard's or park's rim drawn in every room it reaches, over all the ground

Owner: "still having edge issues, find a permanent rule fix for this" (a parking yard's rim stopping partway along).

- Touching yards (or parks) form one area with one rim (Round 475), and only the area's lowest-numbered lot drew it. When
  that lot lay in another room, this room drew no rim for its part of the area. Now the first of the area's lots in the
  room draws it (`rimDone`).
- Rims are queued and drawn after every lot's ground (`rimQueue`), so a later lot of the same area can't paint over them.

## Round 479: no cut-off roof holes; no stray sand or lip scraps behind coastal streets

Owner: "roof of this building has a cut off graphic".

- **Roof holes:** a ruin's hole is drawn only where the whole of it lies inside the room; one placed across a room's edge
  showed cut in half.
- **Coast, found while checking ruins near the shore:** where a street runs along the coast over the sea's first cells,
  the smooth beach shape spilled past it into the block, as a strip of sand, a scrap of concrete lip or an arc of lip with
  no sand. Now: sea cut off from the open sea by a street is dry land; sand that can't reach water without crossing a
  street is paving (worked out again on the final, noise-wobbled fields, which had been lifting near-threshold sand back
  as a thin sliver); no sand under a drawn street; the gap-filling sand (Round 461) only where it touches the beach; and
  the lip runs only round the beach that shows. One known leftover: on some seeds a street stub the room trims leaves a
  small paving square in the sand.

## Round 478: landmark squares the same colour as the paving

Owner: "the area around the statue is a different color ... it should be the same color". Each landmark had a pale cyan pool
of light, clipped to its lot, so it showed as a lighter rectangle on every landmark square. Removed.

## Round 477: enemies walk more slowly

Owner: "can we slow the movement of the enemies a little? their limbs move too fast". Every creature's walk cycle plays
40% slower (`calc(var(--wildlife-cycle) * 1.4)` in `assets/elaris-wildlife.js`; the posed walk in `sun-revenant.js` 1.1s
to 1.55s). Their speed across the map is unchanged.

## Round 476: the Riot Sentinel replaces the Briar Sentinel

Owner: "a new animated enemy sprite for neon aftermath to replace the briar sentinel ... more futuristic and cybernetic",
then "lets change it to riot sentinel and use this art".

- The owner's 2x2 walk draft (`assets/monsters/city/src/riot-sentinel-draft.jpg`) cut with `tools/strip_to_sheet.py
  --grid 2 --align 1` into `assets/monsters/city/riot-sentinel.png`; the draft's fourth frame had lost the shield and grown
  a second blade, so the second frame (the other passing pose) stands in for it. `vineguard` is now named the Riot
  Sentinel; the old sheet is in `unused assets/`. `enemy-sizes.css` regenerated; `SPRITE_VERSION` 476.
- The boots' gear rule "Briar Guard" is now "Riot Guard" (🛡); the Briarstep Boots keep their name.

## Round 475: no blur when standing still; one border round touching yards; holes only on plain roofs; orange elite glow

Owner: "sometimes the game gets blurred when i move and stop moving"; "found an issue with edges, can we fix this with
rules?" (two touching parking lots); "delete this hole roof sprite ... a rule not to place objects on roofs that dont fit";
"the circle under the elite enemies doesn't look good, just keep the glow but make it orange".

- **Blur:** a standing hero played a "breathe" scale animation, which browsers draw at low quality; removed. The camera also
  writes the world's size, place and transform only when they change, snapped to whole device pixels, and the hero too.
- **Touching yards and parks:** yards beside yards and parks beside parks form one area (`wl.rimLead`): one rim round the
  whole area, none down the middle. A yard beside a park still shares one rim on their seam. The ground of a yard or park
  now fills its whole lot under its rim, and a corner is rounded only where the rim turns round it (`groundPath`), so no
  paving shows through at seams. `city-layout`'s border check knows about areas.
- **Roof holes:** `hole-round` removed (in `unused assets/`); a ruin's hole now follows the rooftop rule: only on a plain roof
  (`CITY_ROOF_KIT`), 24px clear of every edge, else no hole.
- **Elite enemies:** the ring under them is gone; an orange glow hugs the sprite.

## Round 474: street clutter never drawn over a building

Owner: "need a rule to keep objects from being placed on buildings like this" (a vending machine on the sidewalk, its
picture rising over a shopfront), "although the lights are fine".

- `cityStreetFurniture`: a piece of clutter's whole picture (0.7 of its height to each side, its full height up) keeps 2px
  clear of every building (8px inside its lot) and landmark; if the chosen piece is too tall for the spot, the tallest one
  that fits is taken (bags, tyres, a barrier), else none. Lamps, traffic lights and signs are posts and may rise in front
  of a building. `city-layout` checks it on six seeds.

## Round 473: interactable objects sized to the hero

Owner: "scale interactable objects to be scaled to the main character sprite".

- Every city object was drawn in the same 42px box (58 for the merchant and Cardsmith), so a campfire and a vending
  machine came out the same size. `CITY_ITEM_PX` (`assets/chrono-gen.js`) now gives each kind its own size against the
  hero (about 60px tall): things a person stands at (terminals, machines, boards, the breaker, the shrine) about his
  height, the merchant 96 (his figure as tall as the hero), the Cardsmith's container 88, waist-high things (chests,
  caches, the campfire, the courier drone) 44-46, the waypoint pad 84, the vault entrance 92, the medic 76 and the gang
  80. The sizes on screen are written from the table (`city-gen.js`), and the no-overlap rule (`cityItemBox`) and the tests
  read the same table.
- Fixed while checking it: the overlap check could run while the region was still being set up and nothing counted as
  reachable, and cached that failure; an object copied to a new spot (the waypoint) kept the old "checked" mark; the night
  objects (Wanted Board, breakers, vault) weren't checked at all. All three fixed, the night objects added to the test.
  Browser check: no object overlaps a sprite on 8 seeds.

## Round 472: a better look for elite enemies

Owner: "the glow around elite enemies is not very good". The wide, blurry gold halo is replaced by a crisp gold outline
hugging the sprite (two 1px passes and a faint 3px halo) and a pulsing gold ring on the ground under its feet (still under
reduced motion). `assets/layout-polish.css`.

## Round 471: park and yard rims run up to the kerb

Owner: "find out why this corner isn't properly edged and fix the rules to make the park edge run up until the curb edge".

- **Cause:** where a yard's or park's side faces a street, the kerb owns that side and the rim stops at the corner; Round
  465 ended it half the rim's width plus 4px short (11px) so it could never cross the kerb, which left bare ground between
  the two.
- **Rule:** a rim's open end runs on to whatever takes over: up to the kerb's inner face (3.5px from the corner, half the
  kerb's width) where a street cell touches that corner (`keep.street`), else right to the corner (a neighbouring rim
  continues from there). So the rim and the kerb meet, without a gap and without overlapping.

## Round 470: a 1px black outline on every building

Owner: "can we add a 1px black border to all buildings as well?". Drawn last round each building (roof and front wall
together, the mall and ruins included), 1px on screen.

## Round 469: every yard and park keeps its border, with space round it

Owner: "the edging around some areas has disappeared, find the cause and address it with a rule so it doesn't happen
again"; "make sure there is some space between that border and its surroundings".

- **Cause:** Round 465 skipped a yard's or park's rim along a building, counting the building's wall as the border; Round
  466 then set buildings 8px in from their lots, so paving showed there and the park met it with no border.
- **Rule** (`cityRimKeep`): a rim is skipped only where a street's kerb takes the seam, or where a neighbouring yard or park
  draws the shared rim; against buildings, landmarks, squares and open paving it is always drawn. `city-layout` now checks,
  on six seeds, that every side of every yard and park has a kerb or a rim.
- **Space:** the rim lies wholly inside its own lot (`cityGridKerb`'s `off`), so 8px or more of paving shows between it and a
  building beside it; its corners turn on a radius that keeps the grass and yard ground inside them (yards' ground now has
  rounded corners too).

## Round 468: no shadows

Owner: "lets remove all shadows they dont look right". `GEN.noShadows` (on for the city): no building shadows, no dark
band round yards and parks, no shadow from the beach's lip onto the sand, no dark gutter along the kerbs. The roof's
parapet keeps its own shading (part of the roof, not a cast shadow).

## Round 467: shadows only on walkable ground, never on edges

Owner: "shadows should only drop on walkable tiles, not on anything else please"; "dont drop it on edges either".

- Building shadows are drawn into their own layer and laid down after all the lots, cut out of: every building (its own
  included), every other lot (yards, parks, landmarks, the mall's parking), and every edge. Edges (kerbs, park and yard
  rims, the beach's lip) are drawn into `cityEdgeMask` as well as onto the room for this. So a shadow shows only on the
  streets and paving.

## Round 466: padding round buildings

Owner: "can we also add a few pixels of padding between buildings and edges and the like".

- A building now stands 8px in from its lot (was 4), and its lot no longer shows a dark footing round it, so 4px or more
  of the city's paving shows between a building and a kerb or rim, and 16px between two buildings side by side. Yards,
  parks and landmarks keep their 4px inset. What blocks the way is unchanged (the whole lot).

## Round 465: one edge per seam

Owner: "things are looking good except for overlapping edges, any way to create a rule to keep this from happening?" (a
parking lot's rim running beside a road's kerb and along a building).

- `cityRimKeep(l)`: a yard's or park's rim is drawn only where the cell beside it is open paving. A seam with a street is
  the kerb's; a seam with a building (or a landmark's lot) is the building's own wall; of two yards or parks side by side,
  only the lower-numbered one draws their shared seam (so the two textures still have one border between them).
- Where a rim stops at a seam it gives way on, it ends short (half its width plus 4px), so it never reaches into the kerb
  or wall beside it.
- `cityGridKerb` takes the rule as `keep(X, Y, NX, NY)`; the lot-to-cell index is built once per city (`wl.lotIndex`).

## Round 464: bitmasked kerbs and rims switched on, for streets, parks and yards

Owner: "switch it on"; "we should use this technique everywhere if it wont break the algo".

- `GEN.gridKerb` is on: the city's streets are cut from its 25px cells by their 3x3 neighbourhood and the kerb is laid
  centred on the road's edge (Round 463).
- **Parks and yards** use the same: their lots are whole cells, so `cityGridKerb` lays their rim along the lot's edge
  (straight runs, a 12px arc at each corner) in place of the traced outline; a park's grass corner turns on the same centre
  as the rim's arc (8px at its 4px inset).
- Not changed: the beach's concrete lip (the coast is a smooth curve, not cells) and building walls and roofs.
- Checked on seeds 2, 77 and 4242 (whole city) and close-ups; walk-throughs clean on seeds 1 and 9; city, pathing,
  item-placement and map-roads suites pass.

## Round 463: 3x3-bitmask streets and kerbs (built, switched off until the owner picks)

Owner: "the curb is not perfectly placed covering the intersection between texture tiles"; "it also doesn't touch the beach
edge"; "are you using 3x3 Bitmasking for this? can you implement it?". It was not: the kerb was a strip bent along the
road's traced outline, lying beside the seam, and stopped 10px short of the sand.

- `GEN.gridKerb` (off): the road surface is cut from the city's 25px street cells (`cityGridRoad`). Each cell reads its 3x3
  neighbourhood: a corner with no street on either side is rounded (12px), a non-street cell with street on two sides of a
  corner gets a fillet. In the room a cell counts only where the plan's own drawing has road at its middle (so stubs the
  plan trims stay trimmed). The kerb (`cityGridKerb`) follows those edges: straight runs as single pieces of strip and
  each corner as an arc of it, centred on the edge (half on the road, half on the sidewalk or the sand), the strip taken
  from world position so runs carry on across rooms. Where a street meets the beach the kerb lies on that seam.
- Shown to the owner side by side before switching on. `CITY_FLAGS='{"gridKerb":true}'` renders it with `city-atlas`.
- Also retriggers the GitHub Pages deploy that failed for Round 462.

## Round 462: streets meet the beach with the lip; rooftop kit only on plain roofs

Owner: "need to fix these edges too" (a road's kerb on the sand at a corner); "you put an edge over an edge in a way that
doesn't make sense, we need to fix the algorithm so this cant happen"; "object sprites can only be placed on roofs with
simple tile textures"; "the object sprites for roofs should also not touch the roof edges".

- **Streets at the beach:** the sand that shows is the beach less the streets drawn over it. Where a street meets it, the
  street's edge gets the same concrete lip and soft shadow as the paving (`coastLipDraw(road)`), and the kerb strip is
  erased from the sand and from 10px round it, so a kerb never lies on the sand, on the lip or across it: it stops where the
  lip begins (no edge over an edge).
- **Rooftop kit only on plain roofs** (`CITY_ROOF_KIT`): fine gravel, bitumen, tar chip and rubber take kit; every other
  roof (glass, gardens, plates, seams, cables, solar, skylights, lit panels, the slab with its drain, the tar roof with its
  windows) takes nothing. A roof missing from the table takes nothing.
- **Clear of the roof's edges:** kit keeps 24px from a roof's edge (was 18): past the parapet, its shadow and a front sign.
- `city-layout` checks the busy roofs take no kit.

## Round 461: the beach: sharp sand, a concrete lip, no paving bumps

Owner: "focus on fixing the beach ... the sand looks blurry and low res. can you look into new techniques". Three options
were shown (now, sharp sand only, sharp sand with a concrete lip); the owner chose the lip, and asked to remove "these
pieces where road tile is underneath sticking out onto the beach".

- **Sharp sand:** the coast's masks (sea, beach, shallows, wet sand, foam) were worked out at room px and stretched to the
  canvas's 2x, which softened every edge; they are now worked out per canvas px from the fields read between room px
  (`GEN.coastCrisp`). The sand picture is drawn at 0.4 of its size (`texScale.sand`), so its ripples are fine, not smeared.
- **Concrete lip** (`GEN.coastLip`): no strip art at the beach. The paving ends in a lip drawn at canvas resolution (a dark
  rim, the concrete, a pale top line) with a soft shadow falling on the sand. It follows any curve in one piece; the old
  strip, bent round the coast, broke into slices. `shore-crumble` and `shore-seawall` are in `unused assets/`; the
  `waterfront-edge` surface is marked `drawn`.
- **No paving bumps:** the city's no-build margin by the sea showed as bare paving wherever the smooth sand stopped short
  of a street. A pocket of that bare ground under 6000 px², hemmed in by sand and a street or lot, is now sand.
- `tests/city-atlas.cjs` takes `CITY_FLAGS` to try theme settings side by side. Walk-throughs clean on seeds 1 and 9.

## Round 460: edges back to Round 457

Owner: "the beach edge looks horrible, all edges are now looking way worse than before". The kerbs, park and yard rims and
the shore are back exactly as they were in Round 457: the same strip art (`curb-stone`, `curb-granite`, `curb-concrete`;
`edge-granite`, `edge-kerb`, `edge-grass`, `edge-railing`; `shore-crumble`, `shore-seawall`) and the same drawing code
(`cityEdgeAlong`, checked identical to Round 457's). The Round 458 strips and the Round 459 coping are in `unused assets/`
(the planter rim as `edge-planter-round458`, beside an older file of that name). Round 459's other changes stay: doors
only on the ground floor, hand-marked window gaps, stepped floors, the two strip-window walls removed, waypoint rings.

## Round 459: clean edges, a plain beach edge, doors on the ground floor, windows that step and never get cut, waypoint rings

Owner: "your edgework is shoddy all over"; "those beach borders are all wrong looking"; "buildings should only use a sprite
with a door on the 1st floor"; "window tiles should be offset from floor to floor if possible, but dont cut a window at the
building edge"; "any windows that cant be properly cut to fit can be removed"; "waypoint pulse doesn't start from the center
dot of the waypoint".

- **Edges** (`cityEdgeAlong`): every border (kerbs, park rims, yard rails, the beach edge) was drawn as hundreds of 4px
  slices of strip, each turned on its own; they overlapped and gapped at every corner and stepped along curves. Now the
  outline is traced into whole lines, straightened (Douglas-Peucker; a corner the 4px grid cut off is put back), and each
  straight run is one piece of strip, mitred at the joins like a picture frame. Runs still take their place in the strip
  from world coordinates, so a straight edge carries on across rooms.
- **Beach edge:** tetrapods belong in the surf and the steel piling broke up on the curving coast; where the paving meets
  the sand is now a plain concrete coping (`shore-coping`, the poured kerb's art), 9px, on a smoother line (2.5px).
  Both shore strips from Round 458 are in `unused assets/`.
- **Doors only on the ground floor:** `CITY_DOOR_WALLS` (`home-pods`, the only wall picture with doors) is laid only as a
  building's bottom floor; an upper floor that would get it takes a doorless wall; homes show it at street level.
- **Windows never cut at a building's edge:** the measured gap lists for the eighteen walls from the Round 452-454 sheets
  were wrong (the tool took the flat insides of dark or lit windows for plain wall); they are now marked by hand from a
  ruler over each picture (pillars, seams, plain wall between bays). A wall that can't start and end between windows on a
  given building gives way to the next picture of its list that can.
- **Removed:** `wall-strip` and `wall-strip-dark`: one window band across nearly the whole picture, so 1 building in 9
  could not be fitted without a cut, and floors could never step.
- **Windows step floor to floor:** each floor takes a start gap different from the floor above where a fit within 15% of
  the snuggest allows (90-100% of buildings for most walls).
- **Waypoint rings** start as a point on the pad's centre dot (`--wp-cx`/`--wp-cy` per world's picture), not a fixed
  point of the box.

## Round 458: new edge strips for kerbs, parks and the shore

Owner: "do our edge textures need work? like the dividers?" The old ones were rounded cartoon stone blocks, an old iron
railing and beige rock rubble. From the owner's sheet (`assets/environment/city-gen/src/edges-round458.jpg`):

- **Kerbs:** `curb-composite` (amber reflectors), `curb-poured` (drain slots), `curb-steel` (riveted, cyan light line).
- **Park edges:** `edge-planter` (metal planter rim), `edge-glass` (glass rail, see-through), `edge-slab` (dark slabs,
  magenta light line).
- **Shore:** `shore-piling` (steel sheet piling), `shore-tetrapod` (concrete wave-breakers).
- Each strip on the sheet repeats exactly (every 250 to 1000px), so each is cut on whole repeats instead of edge-blended:
  they tile with no seam. The nine old strips are in `unused assets/`.

## Round 457: objects never overlap a sprite; waypoints pulse

Owner: "make sure we have a rule that interactable objects don't overlap buildings or other sprites like cars and signs"
and "can you make waypoints pulse with energy?".

- **The rule** (`assets/city-gen.js`): in the city, the picture of every interactable object (points of interest, the
  night objects, chests, the merchant, the Cardsmith, waypoints) must be clear of the picture of everything that stands in
  its room: buildings, landmarks, yard pieces, park trees and rubble, parked cars, lamps, lights, signs, clutter
  (`citySpriteBoxes`, `cityItemBox` in `assets/chrono-gen.js`). A spot that isn't is moved to the nearest ground that is
  walkable, joined to the streets, off the street itself (`cityItemOnStreet`, from the city's street cells) and clear, with
  a 3px margin. When a room has little open ground the rule gives way in this order: the HUD corners and the room's margin,
  the distance from patrols (150px, then 70), the street; never a sprite.
- **What was wrong:** measured in the browser, 3 to 5 of a city's 32 objects overlapped something, a few of them standing
  right on a building. An old fallback puts an object "just off the path", which in the generated city is a building lot;
  some spots also came from tables that skip the usual placement. The guard wraps `organicItemSpot`, `poiAt`, `worldPOIs`,
  `chestFor`, `merchantRoom` and `cardsmithFor`, and `organicBesideStreet` means the new rule in the city.
- **Every room gets a square:** the generator's last fallback takes any open 4x4 beside a street, even near a door or under
  the HUD. A room with no square had no open ground for its object but the street.
- **Waypoints pulse** (`assets/layout-polish.css`): a Nexus Waypoint breathes brighter and sends two rings of its world's
  colour out across the ground, in every world; off under reduced motion.
- Tests: `city-layout` checks the rule on six seeds; `item-placement` and the walk-through check city objects stand on open
  ground, off the street and off every sprite; `exploration` allows a city object nearer a patrol than 150px in a tight
  room (never under 60px, at most three a city). Browser check: no overlaps on 8 seeds (32 objects each); seeded
  walk-throughs clean on seeds 1, 9, 2026 and 4242.

## Round 456: the last four city objects

The owner's redo of the four objects that didn't work in Round 451, cut and keyed from
`assets/items/poi/src/city-objects-redo-round456.jpg`:

- **Blackout breaker** (`city-breaker`): a street substation with one big lever.
- **Afterlight Vault** (`city-vault-3`): an entryway down to an underground vault (owner: "not a floating door in the
  street"). It is drawn at the merchant's size (58px in the city), since it is a small building.
- **Drone Racers** and **Lost Courier** (`events/racer`, `events/courier`): one compact group each.

All twenty of the city's interactable objects are now from the owner's new set. The old pictures are in `unused assets/`.

## Round 455: five card art sets; the city's traffic signal

- The owner's paintings for **Gust Chain, Gearward Bulwark, Featherfall Grace, Crystal Shard and Cistern Aegis**, levels 0-3,
  are at `assets/cards/level*/<card>` (1024px PNG, 512px WebP), listed in `refreshedCardArt` and the card-art test; the
  `cards.js?v=` tag is `round455`.
- The city's **traffic signal** (`props/traffic-light/light-signal`, the owner's redo of the cell that failed on the Round
  454 sheet) replaces the two present-day traffic lights, which moved to `unused assets/`.

## Round 454: a third sheet in: the market quarter's own wall and roof, more of downtown

Owner: "let me know if you want more", then a sheet of 12.

- **Market quarter:** its own wall (`market-wall` slot: `market-flats`) and roof (`market-roof`: `market-cables`); it had
  neither. `CITY_DISTRICT_ART.market` now names a wall; both slots are in `CITY_SURFACES` and the art tools.
- **Downtown:** walls `tech-glass` and `tech-vents` (it had one), the street floor `tech-revolving`, the roof `tech-solar`
  (nothing stands on it). The solar roof is cut on its panel lines (two panels by two) and not edge-blended: blending had
  left panels of uneven width.
- **Also in:** the general wall `wall-porthole`, the garden street floor `garden-plantshop`, two rooftop stair huts
  (`stairs-hut`, `stairs-pod`; there was one), the landmark `holo-beam`.
- **Not used (1):** the traffic signal cell came back as a second copy of the wrecked truck with a pole through it.
- `tools/tile_check.py` marks `tech-glass` (5.9): flat dark glass, clean in the tiled preview.

## Round 453: the mall's own art; the garden quarter's walls; a second sheet in

Owner: "i can make many more if needed, whatever will make the world look better", then a sheet of 12.

- **The mall has its own art**: slots `mall-wall` (glass curtain wall, cyan and magenta), `mall-roof` (decking with skylight
  strips; only air units and vents stand on it) and `mall-shop` (entrances under a lit canopy, display windows), used by
  `cityLotSlots` for the lot with `l.mall === 'building'`. The slots are in `CITY_SURFACES`, `tools/prepare_city_art.py` and
  `tools/tile_check.py`.
- **Garden quarter walls:** `garden-planters` and `garden-moss` (it was down to one after Round 452).
- **Also in:** `ruin-girder` (the sheet's green holes filled with near-black), `roof-rubber`, a clean asphalt for the lot
  ground (no painted marks, replacing Round 452's), the landmark `pylon`, wrecks among the parked cars (`car-wreck`,
  `truck-wreck`), the clutter `pay-bollard`.
- Greenish haze round the grow-lights was taken out of the planters wall (green capped at the larger of red and blue).
- `tools/tile_check.py` marks `roof-rubber` (6.1) and `mall-skylights` (7.0): both are very flat surfaces, which inflates
  the score (the jump at the edge is divided by a tiny ordinary change); they repeat cleanly in the tiled previews.
- Tests: `city-layout` checks the mall uses its three slots.

## Round 452: the city's art reviewed; 19 pieces replaced from the owner's sheet

Owner: "review all of our textures and tiles for neon city and find any that don't fit the theme or need to be improved and
provide a prompt to generate a sprite sheet for all at once", then a sheet of 24.

- **Review:** every city texture and prop (about 170) laid out on contact sheets. Found: old-world brick (walls, ruins,
  rubble), old-world or present-day props (wooden crates, pallets, rope, a forklift, a bandstand, a classical statue, a
  wooden water tank, a water tower, a wooden bench, tin bins, stop and warning signs), ground far too bright for a night
  city (the white lot tiles, a pale cracked roof, tan garden beds), flat cartoony park grounds, a muddy red-brown beach.
- **In from the sheet (19):** walls `wall-strip`, `wall-strip-dark`, `home-pods`, `ruin-panel`, `ruin-panel-blown`; the
  street floor `market-tech`; roofs `roof-seam`, `garden-hydro`; park ground `park-turf`; the lot ground (`lot/yard`, dark
  asphalt) and the beach (`waterfront/sand`, pale sand); cargo `pods`, `hover-pallet`, `cable-drum`, `loader`; landmarks
  `holo-stage`, `mech`; rooftop tanks `tank-sphere`, `tank-cylinder`; clutter `bench-led`, `recycler`; `rubble-panels`;
  `sign-holo`. A wall tile is one storey cut from the sheet's three, from pillar to pillar so it ends between windows.
- **Out (to `unused assets/`, 23):** `wall-brick`, `home-tenement`, `garden-ivy`, `ruin-brick`, `ruin-plaster`,
  `market-cloth`, `roof-rust`, `roof-cracked`, `roof-slate` (the same as `roof-tar`), `garden-beds`, `park-dry`, `park-moss`,
  `park-rubble`, `crates`, `pallets`, `rope`, `forklift`, `bandstand`, `statue`, `tank-2`, `tank-3`, `bench`, `bins`,
  `rubble-bricks`, `sign-stop`, `sign-warning`, and the old lot and sand.
- **Not used from the sheet (3):** the living wall and the ruined girder wall (green shows through them and their glow is
  mixed with the green, so they can't be cut as wall tiles), and the roof membrane (its patches repeat as a grid: seam score
  3.4 against the limit of 2.8). The garden quarter is down to one wall of its own until a new one arrives.
- Yards are darkened less (30%, was 62% over the old white tiles).
- `tools/tile_check.py` marks `wall-strip` (3.0) and `home-pods` (5.2) over its limit; both are panel walls whose tile edge
  is a pillar or a pod's rim, and they repeat cleanly by eye, so they stay.

## Round 451: the city's interactable objects redrawn to match it (16 of 20)

Owner: "give me a prompt to replace all interactable objects in neon city in one prompt. I want them all to match the city
better", then a sheet of 20 objects: "let me know if any of these don't work well".

- The sheet (`assets/items/poi/src/city-objects-sheet-round451.jpg`) was cut into its 20 objects and keyed with
  `tools/key_object.py` (without `--keep-green`: the fires' and lamps' glow had spilled green onto the background).
- **Wired in (16):** Nexus Waypoint, loot chest, merchant, Cardsmith, Wanted Board, lore terminal (same files as before);
  Aether Shrine, Campfire, Supply Cache and Sealed Cache as the city's own (`city-shrine`, `city-campfire`, `city-cache`,
  `city-sealed` in `WORLD_POI_ART.city`; other worlds keep the shared ones); the events Abandoned Terminal, Street Medic,
  Busted Vending Machine, Arcade Cabinet, Glitched Billboard and Gang Toll (all city-only events). The old pictures moved
  to `unused assets/` with `-round450` in their names.
- **Not used (4), a new prompt given:** the Blackout breaker and the Afterlight Vault (owner: they don't work as standalone
  objects; the vault should be an entryway to an underground vault, not a door floating in the street), and Drone Racers and
  Lost Courier (too scattered and too dark to read at 42px). They keep their old pictures for now.
- The second chest on the sheet (a strongbox under a tarp) is not used: the city has one chest picture.

## Round 450: a shopping mall with its parking, four rooms in size

Owner: "would it be possible to add a large shopping mall and parking lot style area?" ... "it should take the size of 4 rooms".

- **One mall a city** (`GEN.mall`, in `genWorld`). A window two rooms wide and two tall (1600x1000px) is slid over the city
  in half-room steps; the one whose largest open rectangle is biggest (one of the best few, picked by the seed, never over
  the start room) is the mall's. In that rectangle the north side is **the mall**: one building up to 900px wide, three
  storeys, in the market quarter's look, never a ruin, its shopfront facing south onto a one-cell walkway and the parking
  below it. Every other piece of buildable ground in the window is **parking** (`l.mall === 'parking'`). The streets
  through the window stay as planned, so the rooms' doors, objects and enemies are untouched. About three rooms' worth of
  ground ends up as mall and parking; the rest of the window is its streets.
- **Parking lots** (`cityYardPieces`): bays in rows, the rows in pairs with a 56px aisle between pairs and a cross aisle
  every six bays, about six bays in ten taken; the bays are marked with pale lines. Cars block, aisles are walkable.
- **The mall's front** carries a row of signs, evenly spaced, each different while the art lasts; its roof is one piece,
  with kit in proportion to its size. Squares for objects are never cut out of the mall (they may be cut from parking).
- **Bug fixed (since Round 445):** in `cut()`, the line that returns a lot untouched when a square doesn't reach it had been
  swallowed by the comment before it. A lot with two squares cut from it could come out as overlapping pieces. Ordinary lots
  rarely have two squares, so nothing showed; a large parking lot does.
- No new art: the mall uses the market quarter's walls, shopfronts, roofs and signs, and the parked-car pictures. A mall
  roof, entrance and sign of its own would make it read better (owner art, later).
- Tests: `city-layout` checks the mall on six seeds (one mall, 500px+ wide, three storeys, front on its parking, 3+ parking
  lots with 30+ cars, all inside four rooms, none in the start room). Two limits moved: buildings per city 200 -> 180 (the
  mall stands where about thirty would), neighbours sharing a wall 3% -> 4% (the general wall list has three pictures).
  Seeded walk-throughs of all 54 rooms are clean on seeds 1, 2, 9 and 77.

## Round 449: main roads that differ per journey; doors pinned to their roads

Owner: "go ahead" (main roads on different lines in each journey's city).

- **Main roads come from the seed** (`GEN_THEMES.city.mains(seed)`): the two east-west avenues run on world row 1 or 2
  and row 3 or 4, and one north-south avenue runs in each third of the city (columns 0-2, 3-5, 6-8). `alley()` reads it
  through `GEN.seedNow`, which `chronoRoomPlan` sets, so a plan for another seed never reads the wrong city's roads.
- **A room's edge is crossed only on a street.** The walk mask's edge strips (`cityRoomMask`) are walkable only on street
  cells. Doors are picked from the widest walkable run along an edge, so on open ground they had drifted off the roads;
  now all 136 doors of a city land on a street.
- **Mask rule order:** blockers, then the edge rule, then the flood from the streets over the inner part of the room
  (rows 5-60, cols 2-97). Running the flood first left a cell cut off by the edge rule.
- **The walk-through's `SEED` now really applies.** `tests/playtest-walk.cjs` calls `newGame()` itself, which re-rolled
  the seed, so the Round 448 "seeded" walks were in fact random cities. The seed is now set after that call, the start
  position comes from the game, and the script prints the seed.
- Tests: `city-layout` also checks that edge strips are walkable only on streets and that every door exists and lands on
  a street; passes on 18 seeds. Truly seeded walks of all 54 rooms are clean on seeds 1, 2, 8, 9, 77 and 4242.

## Round 448: bugs that only some journeys' cities had

Owner: "continue working". The browser walk-through had failed once in Round 428 and once in Round 447 and passed on
the next run each time. The cause: a new journey's seed is random, so every run walked a different city. The failures
were real, on some seeds only.

- **`tests/playtest-walk.cjs` takes `SEED=<n>`** and prints the seed it walked, so a finding can be reproduced.
- **Bugs found on seeds 1, 2 and 9, and fixed:**
  - **No way on from a door** (seed 1, room 6,5). A door set the hero down in a notch of open ground that met the
    street only along the room's top strip, where no step is allowed. The walk mask's "joined to the streets" rule
    (Round 445) now counts only ground joined through the part of the room that can be walked (rows 4-61, columns 2-97
    of the mask). A cell in the edge strips stays only if the cell straight in from it stays.
  - **Objects opening as you walk in** (seed 1, rooms 2,8 and 3,8). A square for an object could sit at the room's edge
    beside a door. Now:
    - A square keeps 100px from the room's edges.
    - What stands in it keeps 115px from each door of the plan and 125px from every edge.
    - A square within 70px of where a door really sets you down is not used while the room has another (`plazaSpots`).
  - **An object on the sidewalk** (seed 1, room 2,7). The room needed more spots than its two squares. A room may now
    have three.
  - **The start spot.** A new journey starts on the street at once. The fixed start spot (400,300) is on a street only
    in some cities, and was put right only when the room was first drawn.
- **Generator:**
  - Landmarks: twelve a city, never in rooms side by side. A chance per room had given some cities two and others
    over twenty.
  - Quarters: each quarter's noise is measured against its own average and spread before the strongest is taken, so
    every city has all four quarters. Some cities had three.
  - Downtown (tech) buildings show more wall and less roof (82% of the lot, was 66%), so that quarter reads as towers.
- **Tests:** `city-layout` runs on six seeds (1 and 2 added) and also checks that every door sets you down on walkable
  ground and that no object stands within reach of it. The walk-through is clean on seeds 1, 2, 9 and 77: 54 rooms, 387
  crossings, no problems, nothing opening in passing. The city suites, placement, pathing, map-roads, exploration and
  `city-enemies` pass.

## Round 447: landmarks, street clutter, quarters as neighbourhoods; softer edges

Owner: "keep trying to improve the algorithm for city generation"; "what you did with the water is great, can you
similarly improve other textures and edges?". The whole city was painted again and looked at. Three weaknesses stood
out: quarters mixed building by building, every room made of the same pieces, and bare sidewalks.

- **Art placed** (from the owner's Archive_5, cut in earlier rounds' style but never wired in):
  - Seven landmarks in `props/landmark/`: fountain, statue, billboard, bandstand, hovercar, sculpture and metro. The
    radio tower was cut off at the top of its frame and was left out.
  - Eight pieces of street clutter in `props/clutter/`: dumpster, bags, vending, bins, barricade, barrier, tyres, bench.
  - Seven more neon signs: four wide (zigzag, rings, bulbs, spiral) and three tall (tubes, awning, bulbs). The eighth
    had a reflection painted under it and was left out.
- **Landmarks** (`genWorld`): about 1 room in 4 gets one. A building lot on a street (one with the street to its south
  first), with its middle well inside the room, becomes an open square on the city's own paving, with the landmark in
  the middle under a pool of light (`cityLandmarkBox`). The landmark blocks the way; its square is open. The same
  landmark is not used again until every other has been, and then as far from its last place as possible.
- **Street clutter** (`cityStreetFurniture`): on the sidewalks of the main roads, against the buildings, between the
  lamps. About every 150px, a little under half the spots are taken. Each piece blocks like a post.
- **Quarters are neighbourhoods.** A building's quarter came from its room, and the rooms' quarters changed every room
  or two, so walls of four looks were mixed along one street. Now each quarter has its own smooth noise over the city and
  a lot belongs to the strongest one at its own place. About 84% of buildings share their quarter with those around
  them, and all four quarters appear in every city.
- **Bug: no fronts on main roads.** Since Round 445 a sidewalk lies between a main road and its buildings, and "is
  there a street to the south" only looked one cell down. No building on a main road had a shopfront or a sign. It now
  looks past the sidewalk.
- **Softer edges, as on the coast:**
  - Roads: a dark, damp gutter along both kerbs, fading toward the middle of the road.
  - Buildings: the drop shadow has a soft edge, and a faint dark halo lies where a building meets the ground.
  - Parks: a worn, darker rim inside the kerb, fading toward the middle.
  - Yards: grime gathered along the edge.
- An object stands at the back of its square (Round 445) only when that spot is clear of the HUD panel and the minimap;
  otherwise at the square's middle.
- **Tests:** `city-layout` now also checks landmarks (several, different, none repeated within a room's width),
  clutter (on sidewalks only), quarters (all four, each a neighbourhood) and fronts on main roads. `city-furniture`
  empties the clutter slot for its "no art" check. The city suites, placement, pathing, `city-enemies` and the browser
  walk-through pass. The walk-through failed once at the first room on the first run after a code change and passed on
  the next two runs; the same one-off was seen in Round 428.

## Round 446: a new coast; roofs and their kit; the city's map roads

- **Coast** (owner: "design a better beach and water algorithm, our beach and water looks terrible"). The coast was the
  sea's 50px cells with rounded corners: a staircase of square notches, a sand band of one fixed width, flat dark water
  and a hard line between them. The new one (`paintChronoRoom`, the `coast` block):
  - Two smooth fields are worked out per room px from the whole world's sea cells, so they run on across room edges:
    the sea blurred (three box passes of 22px), and the same for the sea plus the ring of cells round it. World-wide
    noise wobbles both. The blur turns the notches into bays and headlands.
  - The shoreline is where the first field crosses half; the sand runs to where the second does, so it is wider in bays
    and narrower on points.
  - The water has depth: the texture a little bluer, darker far out, a band of pale teal shallows at the shore.
  - The sand has a darker wet band at the water. A thin broken line of foam marks the edge, with a fainter second line a
    little way out. There is still no border strip between water and sand (owner, Round 417).
  - Where you can walk is unchanged: the sea's cells still decide it, and the drawn shore keeps within a few px of them.
- **Roofs and their kit** (owner: "certain roof textures clash with certain roof objects"). `CITY_ROOF_KIT` lists what
  may stand on each roof:
  - Nothing on the greenhouse glass, the glass grid or the vegetable beds (a tank on a greenhouse made no sense).
  - Only air units and vents on the LED plates.
  - No skylights on roofs that already have a drain or a grid.
  - Roofs not listed take everything.
- **Map roads in the city.** `tests/map-roads.test.cjs` had been failing since the walk mask opened up to sidewalks and
  yards (Round 415): the Map screen's road net traced the walkable ground, found several "roads" per edge and drew jogs.
  For the generated city, `mapRoadNet` now reads the street plan: each door's road runs straight to the room's crossing.
  The test passes.
- Tests: `city-layout` also checks `CITY_ROOF_KIT` names real roofs and kit. city-layout, city-surfaces,
  city-furniture, chrono-gen and map-roads pass.

## Round 445: the city generator reviewed, debugged and improved

Owner: "I want you to review our neon aftermath procedural world generation algorithm, debug it, and improve it"; "also
improve roads, textures clashing, borders, and road shapes being unnatural"; and a screenshot of a yard lying over the
beach ("make sure it cant happen in the future").

**How it was reviewed.** The generator was read end to end, measured on five seeds, and the whole city was painted room
by room into one picture (new `tests/city-atlas.cjs`) and looked at.

**Bugs found and fixed**
- **Buildings changed at room edges.** About half the buildings cross a room's edge. Each room worked out a building's
  quarter, and whether a street ran along its south side, for itself. So in 50 to 90 buildings per city the walls, the
  number of floors or the shopfront changed at the seam. Both are now worked out once, from the whole city's plan
  (`l.district`, `l.south` on `lotsPx`).
- **Storeys at many scales.** A lot 75px deep still got three floors, squeezed to 15px each. About 20% of buildings had
  storeys under 25px and only 30% the full size. Now every building has storeys of 42 to 50px (`cityLotFloors`), and a
  lot too small for that is not a building.
- **Lots ignored the streets.** Lots came from splitting each block's bounding box and throwing away pieces that
  crossed a street, so buildings stood back from the streets at odd distances with bare patches between them.
- **A yard over the beach.** Nothing could be built within 2 cells of the sea, counted straight across only. A lot at a
  corner of the shore, or against the shoreline strip, lay over the sand. Now nothing is built within 3 cells (75px) of
  the sea, diagonals included.
- **Walled-in ground counted as walkable.** Two buildings side by side left an 8px slit between them, and yards behind
  buildings were open ground with no way in. The walk mask now keeps only ground joined to the room's streets, and a
  building blocks its whole lot.
- **Vehicles across the road.** The vehicles are painted side-on, so one parked on a north-south street lay across the
  lane. They now park along east-west streets only; the rest stand in parking lots.
- **Stray pink and cyan patches.** Rooms with no main road still drew the old stand-in light pools. Gone: light pools
  lie only under lamps.
- **Walls cut through a window.** A narrow wall whose dozen random starts found no fit fell back to a random cut. Every
  start is now tried, then a little more scale allowed.
- **Objects opened in passing.** An object stood at the middle of its square, which could reach out over the sidewalk.
  It now stands at the back of its square.

**Improvements**
- **Lots follow the streets** (`genWorld`):
  - A sidewalk one cell (25px) wide runs along every main road and round its corners, and is never built on.
  - The rest of the ground is cut into rectangles, largest first, so every side lies on a street, a sidewalk, the shore
    or another rectangle.
  - Each rectangle is cut into rows 7 to 13 cells deep and lots 5 to 11 cells wide, with one-cell alleys in about a
    third of the cuts. Lots then grow over any sliver beside them.
- **What a lot is follows from its size.** A lot with room for three full storeys is a building. A smaller one is a
  yard (`use: 'yard'`) or a pocket park. A yard holds cargo on the docks, rubble in a blast zone, and is a parking lot
  elsewhere (`cityYardPieces`).
- **Neighbours differ.** A building never has the same wall or roof as the one beside or behind it, where the art
  allows (`wallN`, `roofN`; at most 6 of about 370 pairs per city still match).
- **Ruins gather in blast zones:** the 18% of the city where a smooth noise runs highest has about 6 ruins in 10
  buildings; elsewhere 1 in 50. They used to be sprinkled evenly.
- **Roads:**
  - Street corners, squares and dead ends all turn on one 22px radius (`cornerR`). It was 64px, which made lopsided
    flares where a wide road met a narrow one, and a dead-end alley ended in a pill shape.
  - A waypoint room has a plain crossing; the wide "court" there is gone. Only a boss's room has a square.
- **Textures and borders:**
  - One sidewalk paving for the whole city, picked by the journey's seed. A paving per block put a pale paving beside a
    dark one across every alley.
  - A square for an object is a 100px notch in the street wall, with the buildings right beside and behind it. It used
    to keep a strip of bare paving round it.
  - Yards are darker, so they don't glare beside the paving.

**Numbers (seed 77, before and after)**

| | Before | After |
|---|---|---|
| Buildings with storeys under 42px | about 240 of 346 | 0 |
| Buildings that change at a room edge | 73 to 89 | 0 |
| Bare ground in the worst room (cells) | 12% | 8% |
| Vehicles lying across a road | 5 | 0 |

**Tests**
- New `tests/city-layout.test.cjs` pins all of this on four seeds: no overlaps, lots only on buildable ground (never
  the beach), storeys 42 to 50px, facts from the plan, neighbours differ, ruins in zones, parking, plain crossings,
  little bare ground, no walled-in pockets.
- `tests/city-fill.test.cjs` thresholds now allow for the sidewalks and beach, which are meant to be open.
- The browser walk-through passes: 54 rooms, 387 crossings, 74 item routes, no problems, nothing opening in passing.
  `city-enemies` passes.
- `tests/map-roads.test.cjs` fails ("roads with a jog" in city rooms on the Map screen). It fails the same way on main
  before this round, so it is not from this change; it needs its own look.

**Also:** the owner's card art for Capacitor Spark, Ancient Oak, Heatwave and Dusk Protocol, levels 0-3
(`refreshedCardArt`, `cards.js?v=round445`).

## Round 444: solid cargo

Owner: "you seem to have made cargo opaque, no need for that". The pallets, rope and crates had come out partly
see-through: their muted colours sit close to the magenta background, so the key took them as half background.
- The cargo sheet was cut again with a new `SOLID` option in `tools/prepare_city_art.py`: everything inside an object's
  outline is fully opaque, with a 1px soft edge. Enclosed pockets that are clearly background (the forklift cab, the
  rope coil, the gaps between drums) stay clear.
- `DESPILL` (Round 440) removes the magenta fringe.

## Round 443: style pass; one traffic light per crossing; evenly spaced lamps

- Owner: "terracota tile texture can be removed, try to review all tiles and textures and delete any that dont fit our
  neon aftermath futuristic city aesthetic", "anything that clashes in style can be removed", and a screenshot of the
  stucco wall ("this doesnt fit the style").
  - Every texture and prop was laid out on contact sheets and judged.
  - Moved to `unused assets/`:
    - Textures:
      - Terracotta roof.
      - Cobbled, brick and sett sidewalks: old-European streets.
      - Fish-scale tin roof.
      - Clapboard and stucco homes: country and Mediterranean.
      - Ferns-and-plaster garden wall.
      - Wooden boardwalk shoreline.
    - Props:
      - Yellow taxi, sedan, white van and rusty pickup: present-day cars beside the futuristic rigs.
      - Vent caps and water heater: they keyed see-through.
  - The homes quarter keeps its own walls (tenement and shanty) with the general roofs; a homes building still has 3 or
    4 floors and no shopfront.
- Owner: "make sure traffic lights are only placed once per intersection". A crossing of three or more main roads now
  gets one traffic light, on its first clear corner.
- Owner: "other lights should be evenly spaced if possible via algorithm".
  - Each side of a main road gets lamps at one even spacing: the road's length shared out at about 150px, with the far
    side half a step along.
  - A lamp that can't stand at its spot moves up to 20px either way rather than leaving a gap. Seed 77 has 87 lamps
    (was 73).
- `tests/city-furniture.test.cjs` now expects fewer traffic lights.

## Round 442: smaller cars; rooftop objects clear of the roof's edge

- Owner: "reduce car size 15%". Cars are now 61px long (were 72); their blocking boxes shrank to match.
- Owner: "improve our algorithm so that rooftop objects are never touching the edge of the roofs".
  - Rooftop props keep 18px from every edge of their roof part (were 10). That clears the 4px parapet and its inner
    shadow, which reaches about 17px in.
  - A roof part too small for a prop with that margin gets none.
  - Ruin holes keep the same margin.
  - The market's barrel roof was a texture with barrels painted into it, so a roof's edge cut barrels in half. It moved to
    `unused assets/`, and the market now uses the general roofs.

## Round 441: smaller objects, bigger buildings (city)

Owner: "need to reduce interactable object size, increase building size". In the top-down city:
- **Objects:** a quarter smaller. Points of interest, chests and relics are 42px (were 56). The merchant and the
  Cardsmith are 58px (were 76). The Afterlight Vault door is 69x42.
  - This uses a `td-city` class that the city's `renderWorld` wrapper puts on `#world`; other worlds keep their sizes.
- **Buildings:** a storey is 50px on screen (`100 * sin(tilt)`, was 42). The front wall may take up to 66% of a lot
  (was 62%). A shallow lot still drops floors, down to 3, rather than squeeze them.
- Tests: chrono-gen, city-surfaces, city-fill, item-placement, neon-world-pathing and city-enemies pass.

## Round 440: holes in ruined roofs (Sheet T)

The owner's Sheet T, cut into `props/roof-hole/`: hole-round, hole-crack, hole-double and hole-tear.
- The other four holes were painted on a square of roof of their own, which would clash with the roof they land on, so
  they were left out.
- A new `DESPILL` option in `tools/prepare_city_art.py` pulls the magenta fringe on the rebar tips back to grey.
- A ruin's hole fills 85 to 97% of the roof part it lands on. It goes on the main part and on half of the second parts.
  Roofs are shallow next to the tall walls (Round 425), so a hole is about as tall as its roof.

## Round 439: each quarter its own look (Sheets G, H, I); ruins with an ordinary roof

- **Quarters (`CITY_DISTRICT_ART`):** each of the city's four quarters (`chronoDistrict`) has its own walls, roofs and
  street floors where it has art. A quarter with fewer than three pictures for a part uses the city's general ones on
  about half its buildings, so nothing repeats down a street. New surfaces, cut with a background read from each sheet's
  corners and checked tiled by eye:
  - **Downtown (tech):**
    - Wall: tech-megablock.
    - Street floor: tech-lobby.
    - Roofs: tech-led-plates and tech-glass-grid.
    - Left out: the glass curtain wall (light/dark bands at each repeat), the LED wall (its lines break at the repeat),
      the grating roof (seam lines) and the pipes roof.
  - **Garden:**
    - Walls: garden-ivy, garden-ferns and garden-greenhouse.
    - Street floor: garden-flowers.
    - Roofs: garden-beds and garden-glass.
    - Left out: the moss and vine roofs (their repeats show).
  - **Market:**
    - Street floors: market-food, market-screens, market-cloth and market-pawn.
    - Roof: market-barrels.
    - Left out: the tarps, billboards and crates (composed pictures that repeat visibly).
  - **Homes** (Round 436) runs on the same table.
- **Ruins** (owner: "the destroyed building roofs don't look good ... maybe a roof with a large hole or something but not
  rubble"):
  - A ruin now has an ordinary roof and parapet, with a hole in its largest part from a new prop slot (`props/roof-hole/`;
    nothing until that art arrives). It keeps its burnt-out walls and has no rooftop kit and no rubble.
  - The gutted-floor surface (`ruin`, ruin-bricks and ruin-girders) moved to `unused assets/`.
  - `cityIsRuin` needs only the wall art now.
- Street clutter (Sheet Q) and landmarks (Sheet S) come next round; neon signs (O) and wrecks (R) have not arrived.

## Round 438: new water, roofs, sidewalks, edges, trees and rooftop kit (Sheets J, K, L, M, N, P)

From the owner's Archive_4 and Archive_5.
- **Textures:** the lighting of each tile is flattened first (the broad brightness change removed), so a tile no longer
  shows a light/dark cross where its edges were blended.
- **Sea:** water-ripple (J3) replaces water, which repeated visibly; the old file moved to `unused assets/`.
- **Road:** neither new asphalt tiled (a faint repeating cross, scratch lines), so the road keeps road-wet.
- **Roofs:** roof-finegravel, roof-bitumen and roof-tarchip. Not used:
  - roof-greenpaint, K1 and K7: a faint cross showed.
  - The steel roof: banding.
  - The pavers: a grid whose lines don't meet at the edge.
- **Sidewalks:** walk-runbond, walk-hex, walk-brick, walk-setts and walk-poured. Not used: the square pavers, the slate
  and the interlocking pavers (grids that don't meet at the edge, or a cross).
- **Edges:**
  - Curb: curb-granite and curb-concrete.
  - Park edge: edge-grass and edge-railing.
  - Shoreline: shore-seawall and shore-boardwalk.
- **Trees:** tree-oak, tree-cypress, tree-dead, tree-glow, bush-flower, grass-reeds and brambles. The young tree was
  drawn from the side, so it was left out. Trees now draw at their own proportions (they were squeezed into a square).
- **Rooftop kit:** vent-mesh, vent-caps, skylight-grid and ac-twin, plus water heaters as a new rooftop kind
  (`prop-heater`, 40px). The sheet's muted green keyed badly:
  - `KEY_DIST` keys by colour distance, `CELL_INSET` trims glow leaking from neighbour cells, and the heater was trimmed
    to its own outline.
  - The solar panel, dish and antenna didn't survive the keying and were left out.
- **Owner:** "eliminate stair hut 2 and 3", "and skylight 2". These moved to `unused assets/`.
- **`tools/tile_check.py`:** the limit is 2.8 (brick and poured concrete score ~2.6 and tile cleanly by eye). See-through
  edge strips are judged by eye only.

## Round 437: textures that don't tile taken out

Owner: "eliminate any texture that doesn't tile well from the game and from the sprites page".
- **Method:** every tiling texture was laid 3x3 (strips 3x1) and judged by eye, with a seam score next to it (the jump
  across the wrap-around edge against the texture's ordinary pixel-to-pixel change).
- **Taken out:** 23 textures that showed a seam or an obvious repeat. They moved to `unused assets/` under their old
  paths, and are no longer in `CITY_TD_ART` or on the Textures page (226 to 203 pictures).
  - Sidewalks: walk-tiles, walk-herringbone.
  - 15 roofs: algae, asphalt, carpark, concrete, corrugated, grating, grit, membrane, mossy, painted, patched, plates,
    puddles, riveted, tarpaper.
  - park-mud, ruin-ash, ruin-slab, home-gravel, home-tin, and the edge-planter strip.
- **What's left:**
  - 3 sidewalks, 7 roofs, 7 park grasses, 2 ruin floors, 1 home roof.
  - Every wall and shop strip, the curb, 2 park edges and the shoreline.
- **Kept although they repeat:** the sea's water and the road-wet road are the only textures for their surfaces, so they
  stay until replacements come. The sea already lays a turned copy over itself in patches.
- **New `tools/tile_check.py`:** scores every texture in the game (limit 2.3; everything left passes) and writes tiled
  previews to `/tmp/tile_check/`. Run it after adding art.

## Round 436: docks and the homes district (Sheets E and F)

- **Docks (Sheet E):** eight cargo pieces in `props/cargo/`: two containers, a container stack, pallets, a forklift, oil
  drums, rope and crates.
  - A lot within 4 cells of the shore is a dock lot (`dock` on `lotsPx`). About half of them are cargo yards
    (`cityIsYard`, 19 on seed 77), if they are at least 4 cells each way.
  - A yard is open lot ground edged by a kerb strip, so it never meets the paving without a border.
  - Cargo stands on the yard (`cityYardCargo`, sizes in `CITY_CARGO_SIZE`): about one piece per 9000px², none twice in
    a yard while others are left, never overlapping. Each piece blocks the way (`cityBlockers`); the ground between
    them is open.
  - Ruins skip yard lots.
- **Homes district (Sheet F):** the city's `homes` quarter (`chronoDistrict`) gets its own walls and roofs (new
  surfaces `home-wall` and `home-roof`):
  - Walls: home-clapboard, home-stucco, home-tenement (the top storey of a two-storey strip) and home-shanty.
  - Roofs: home-terracotta, home-gravel (cropped inside its rim) and home-tin. The asphalt shingles were left out, since
    their hip-ridge X would repeat as a grid.
  - Homes have 3 or 4 floors, no shopfronts and no signs.
- Tests: `city-surfaces` skips yards in its "no building can be walked on" check. The pathing, placement, enemy and
  walk-through suites all pass (54 rooms, 387 crossings, 80 item routes, no problems).

## Round 435: rubble, street furniture and ruins (Sheets B, C and D)

The owner's three remaining Round 424 sheets (Archive_4 and a separate zip). Every slot from Round 424 now has art:
- **Rubble (Sheet B):** eight piles in `props/rubble/`: slabs, bricks, rebar, masonry, trolley, barrel, glass and
  cornice. They lie in parks (2 to 4 each, blocking the way) and on ruined floors.
- **Street furniture (Sheet C):**
  - Lamps in `props/lamp/`: lamp-arm, lamp-twin and lamp-led.
  - Traffic lights in `props/traffic-light/`: light-pole and light-arm.
  - Signs in `props/sign-traffic/`: sign-stop, sign-warning and sign-noentry.
  - These are placed by the Round 424 rules: lamps on the kerbs of main roads, lights at crossings of three or more
    main roads, signs at alley mouths. With lamp art, the light pools lie under the lamps.
- **Ruins (Sheet D):**
  - Four burnt-out walls in `surfaces/ruin-wall/`: ruin-brick, ruin-concrete, ruin-cladding and ruin-plaster. The green
    window holes were filled with a dark interior.
  - Four gutted floors in `surfaces/ruin/`: ruin-ash, ruin-slab, ruin-bricks and ruin-girders. These were cropped inside
    the stone frame Gemini drew round each tile.
  - With both slots filled, about 1 building in 8 is now a ruin.
- **`tools/prepare_city_art.py`:**
  - A post's picture is padded so its foot sits at the bottom centre. The arm traffic light would otherwise stand off
    its post.
  - `KEY_MIN` raises the background cut, so the lamps' glow cones over magenta drop out.
  - `FILL_ENCLOSED` keeps colour enclosed by an outline (the red sign faces are close to magenta).
  - Bug fix: wall gaps were measured and then written over by a stale copy of the file. `--gaps` now also finds quoted
    slot names.
- `tests/city-furniture.test.cjs` empties the slots for its "no art, nothing placed" check.

## Round 434: Static Coil card art

The owner's Static Coil paintings, levels 0-3, are at `assets/cards/level*/staticCoil`. They are listed in
`refreshedCardArt` and the card-art test, and the `cards.js?v=` tag is now `round434`.

## Round 433: Squall Step card art; owner notes

- The owner's Squall Step paintings, levels 0-3, are at `assets/cards/level*/squallStep`. They are listed in
  `refreshedCardArt` and the card-art test, and the `cards.js?v=` tag is now `round433`.
- New `NOTES.md`: ideas the owner wants to be reminded of later. Its first entry is cards that use both Aether and
  Energy ("not for now").

## Round 432: park grasses (Sheet A)

The owner's Sheet A was cut with `tools/prepare_city_art.py --sheet` into eight seamless park grounds in
`surfaces/park/`: park-clover, park-dry, park-rubble, park-cracked, park-moss, park-gravel, park-leaves and park-mud.
Each park lays one of them over its whole area, tiled 140px, with no mixing (Round 430). The Textures page lists them
(187 pictures).

## Round 431: no building's shadow on another building; Ghost Protocol card art

Owner: "make sure buildings dont drop shadows on other buildings, it looks akward". A building's drop shadow (offset down
and to the right, longer for taller buildings) is now clipped to the ground outside every other building's lot. It falls
on streets, sidewalks and squares, never on a neighbour's roof or wall.

Also added: the owner's Ghost Protocol card art, levels 0-3, at `assets/cards/level*/ghostProtocol`. It is listed in
`refreshedCardArt` and the card-art test, and `cards.js?v=round431`.

## Round 430: one road texture; no textures mixed without a border

Owner: "lets make sure not to mix textures, road texture should all just be one, the road-wet one is good for now, lets
try not to mix any textures unless we have a border in between".

- **Roads:** every road and alley in the city is now the one road-wet texture. The asphalt base, its wet patches and the
  gravel alleys (Round 423) are gone. `floor` and `gravel` moved to `city-gen/legacy/` as `road-floor` and `road-gravel`.
  The road surface lists only `road-wet`.
- **Parks:** each park lays one grass over the whole park, not a second grass in patches (Round 424; no grass art yet).
- **Already following the rule:**
  - Sidewalk paving changes only across a street, so the curb is the border.
  - Sand meets paving at the shoreline strip; the owner asked for no border between sand and sea.
  - The sea's anti-tiling layer is the same water texture.
- The rule is in `tools/art-refresh/city-surfaces.md`: two textures never meet without a border between them (a kerb,
  an edge strip or a building).

## Round 429: Crystal Ward and Crystal Aegis card art

The owner's Crystal Ward and Crystal Aegis paintings, levels 0-3, are now at `assets/cards/level*/crystalWard` and
`crystalAegis`: a 1024px PNG and a 512px WebP for each level. Both are listed in `refreshedCardArt` and in the card-art
test, and the `cards.js?v=` tag is now `round429`.

## Round 428: every block filled; rooms scored and re-drawn

Owner: "Any way to improve our procedural generation algorithm?" I proposed (1) fill every block, (2) districts, (3) a
city-wide street network, (4) varied building shapes, (5) a check on every room that re-draws the bad ones, and
(6) rooms laid out for play. Owner: "Go ahead and do what you suggested" (1 and 5 first).

- **Measured first:** on seed 77, 29% of the city was bare paving, and the worst rooms were about half bare (0,7: 54%).
  The cause: recursive splitting drops any piece that is under 5 cells or reaches past its block, so irregular blocks
  kept big empty corners.
- **Fill** (`genWorld`, top-down city only): after the splitting, the largest open rectangle left in each block (at
  least 3x3 cells, at most a lot's size) becomes one more lot, again and again. Two fixes made this work:
  - A huge block can need hundreds of lots, so the cap of 40 per block was raised to 400.
  - Cutting a forecourt square out of a lot now keeps leftover pieces of 3 cells, not only 4, so filled lots are not
    thrown away.
- **Room check:** every room is scored by the share of its open ground left bare (`genWorldScore`). If the worst room is
  over 20%, the lots are split again from a new draw (up to three times) and the best city is kept. Roads and doors
  never change. With the fill, no seed tried so far needed a re-draw.
- **Result** on three seeds: 14 to 16% bare paving (was 29%), worst room 26 to 28% (was 54%). Most of what is left is the
  object forecourts, the sidewalks round them and the one-cell alleys. Generation takes about 0.3s.
- Tests:
  - New `tests/city-fill.test.cjs`: at most 20% bare, no room over 35%, every crossing open, on three seeds.
  - The existing city, placement, pathing and walk-through suites all pass.

## Round 427: three floors at least, storeys 42px

Owner: "Let's try 3 floor minimum". The rule changes from 4 floors at least (Round 412) to 3.
- A storey is now 42px on screen (`84 * sin(tilt)`, was 36).
- A building picks its floors as before (4 to 8), then drops floors (never below 3) when its lot is too shallow for all
  of them at full height. Before, it squeezed them.
- Half the buildings now show 40px storeys or more, and shopfront doors stand close to the hero's height.
- Only the shallowest lots still squeeze their three floors.

## Round 426: quieter building edges

Owner: "The borders around the buildings look strange, are you dropping shadows or what's going on there". Several things
were stacked round every building: a 4px strip of the pale lot texture, the drop shadow, a 6px grey parapet with a
bright rim, and two dark lines inside it. Together they read as a pale frame. Changes:
- The lot strip is darkened (78% black), so it reads as the building's contact shadow.
- The parapet is 4px and darker, with a faint 1px rim.
- The second dark line inside the parapet is gone.

## Round 425: taller storeys beside the hero

Owner: "not liking the scale of the buildings in comparison to the size of the main character"; "the character should be
about the size of the front door but I understand that's not realistic so let's try to get close without shrinking the
character".

- The hero is about 60px tall. One storey of wall was 18px, so the hero stood over three floors tall.
- A storey is now 36px on screen (`72 * sin(tilt)`), and a building's front wall may take up to 62% of its lot (was 50%).
  Half the buildings now show storeys of 30px or more and three quarters 22px or more, with windows, doors and
  shopfronts growing to match. A shallow lot still
  fits its four floors by squeezing them.
- The rest of the city is scaled to match:
  - Rooftop props are 1.4x larger.
  - Parked cars are 72px long (was 56); their blocking boxes and their offsets in the street are updated to match.
  - Blade signs are up to 26px wide and wide signs 23px tall.
  - The Round 424 street posts (not drawn yet) are 80/70/48px.
- Tried and dropped: larger lots made fewer buildings and left bare paving; shrinking the hero (the owner asked not to).

## Round 424: parks, street furniture and ruins (rules ready, waiting for art)

Owner: "we also need more grass variety to make those grass areas more like park areas with rubble", "also we maybe street
lights and stop lights and traffic signs", "also destroyed buildings", "we will need prompts for all these things and rules
to integrate them all".

- New art slots (empty until the owner's sheets arrive; an empty slot draws nothing and blocks nothing):
  - `park`: grass textures in `surfaces/park/`;
  - `ruin` and `ruin-wall`: two new surfaces;
  - `rubble`, `lamp`, `traffic-light`, `sign-traffic`: in `props/`.
- Where things go (`assets/chrono-gen.js`):
  - **Parks:** a park lays one grass and a second in soft patches. `cityParkRubble` places 2 to 4 rubble piles clear of
    the trees and of each other; they block the way.
  - **Street furniture:** `cityStreetFurniture` places lamps on the kerbs of every main road, about every 150px, the two
    sides staggered. Traffic lights go on two opposite corners of crossings of three or more main roads, and a traffic
    sign at each alley mouth on a main road. Each post stands upright on its foot at its own proportions and blocks the
    way (`cityBlockers`). Posts stay clear of cars, crossing centres, doors, object squares, buildings, the sea and each
    other. Buildings stand close to the road, so a post stands on the kerb, 3 to 10px past the road's edge.
  - **Lamp glow:** with lamp art, the pools of light lie under the lamps.
  - **Ruins:** `cityIsRuin` makes about 1 building in 8 a ruin, by a fixed hash of the lot. A ruin has a gutted floor
    for a roof with rubble on it, burnt-out walls, no parapet, no rooftop props, no shopfront and no signs. Ruins show
    only once both ruin slots have art.
- Tools and docs:
  - `tools/prepare_city_art.py` knows the new slots; `ruin-wall` gets window gaps like walls.
  - The Textures page lists the new types, with "No picture yet" for now.
  - The four sheet prompts are in `tools/art-refresh/city-topdown-prompts.md`; the rules are listed in
    `tools/art-refresh/city-surfaces.md`.
- Tests:
  - New `tests/city-furniture.test.cjs` checks that nothing is placed without art. With stand-in names it places 72
    lamps, 10 traffic lights, 10 signs, 28 ruins of 221 buildings and 37 rubble piles, all on open ground, clear of cars,
    squares and each other, each post blocking.
  - `city-surfaces` allows a surface waiting for its art.

## Round 423: gravel alleys, water that doesn't repeat, smaller slabs and plates, skylight-3 out

Owner: "skylight 3 can be removed from the game its no good"; "roof-gravel can be changed to road texture"; "our water
texture needs improvement, it repeats too much"; "walk slabs and walk plates are too big need to scale them down".

- `skylight-3` moved to `unused assets/`.
- `roof-gravel` is now the road surface's `gravel` (`surfaces/road/gravel.webp`, drawn at 0.3): alleys are gravel, main
  roads stay asphalt (where an alley meets a main road the asphalt runs through).
- Water: drawn 1.6x larger, with a second copy (turned a quarter, mirrored, shifted) laid over it in soft patches from
  world-wide noise, so its repeat no longer lines up into a visible grid.
- Sidewalk pavings can have their own scale (`scales` in the registry): slabs and plates 0.13 (others 0.22).
- Textures page rebuilt (179 pictures). Tests: city-surfaces, sprites-page, chrono-gen, item-placement, room-art,
  neon-world, neon-world-pathing and playtest-walk city pass.

## Round 422: the Textures page by world, category, type and name

Owner: "group by world 1st, then category, then type, then name of the sprite/texture"; "we can just focus on world 1 for
now, ignore the rest".

- `sprites/manifest.json` is now worlds → categories → types → pictures; types are sorted by label and pictures by name.
  World 1 (Neon Aftermath) only for now.
- Neon Aftermath's categories: Ground, Edges and borders, Buildings, Props, **Objects** (its Cardsmith, Wanted Board,
  breakers, Afterlight Vault, waypoint, merchant, chest, the shared map objects, its eight events and the portal to
  Solaris, read from WORLD_POI_ART, WORLD_CHEST_ART, POI_ART and EVENT_POOLS.city), **Creatures** (each city creature's
  sheet, from WILDLIFE_ART) and Legacy: 180 pictures.
- `tests/sprites-page.test.cjs` also checks the name order and that world 1 comes first.

## Round 421: the Textures page (aethercede.com/sprites)

Owner: "add a page called textures that lists them all and groups them by category at aethercede.com/sprites".

- `sprites/index.html` ("Textures"): every picture the top-down city draws, grouped Ground, Edges and borders, Buildings,
  Props and Legacy; each surface shows its label, whether it can be walked on, its folder, its scale and its rule, then its
  pictures on a checkerboard with name, size and file size. A filter by name, jump links, and click to enlarge. Works at
  phone width.
- It reads `sprites/manifest.json`, built by `node tools/build-sprites-manifest.cjs` from `CITY_SURFACES` and `CITY_TD_ART`
  and the files on disk (147 pictures). `tests/sprites-page.test.cjs` fails when the manifest is out of date or a picture
  is missing.

## Round 420: a rule and a folder for every city surface; curbs, lot footings and lanes; no stand-ins, no stretching

Owner: "we need to have a rule for each texture tile, there should be tile for under buildings, tile for road, tile for
curb, tile for waterfront, tile for roofs, and they should all be labeled and sorted clearly and accounted for in our
algorithm for world generation"; "the road and curb tile scale should be smaller, the tiles appear too large"; "remove all
placeholder graphics you setup using vector graphics, i still see the neon sign placeholders in game. Add lanes to the road
paths"; "some neon signs appear stretched, never stretch graphics".

- **`CITY_SURFACES`** (`assets/chrono-gen.js`): the twelve surfaces in drawing order (sea, waterfront, waterfront edge,
  sidewalk, road, curb, lot, park, park edge, roof, wall, shop), each with a label, a rule, whether it can be walked on,
  its folder and its art. The generator reads its scales and art from it.
- **Sorted art**: `assets/environment/city-gen/surfaces/<surface>/` and `props/<kind>/`; the old 3/4 city's buildings and
  textures in `legacy/` (still loadable by name). `CITY_TD_ART` slots renamed to match (`park-edge`, `waterfront-edge`,
  new `curb`); the unused trims moved to `unused assets/`. `tools/prepare_city_art.py` and `tools/prepare_chrono_gen.py`
  write to the new folders. `tools/art-refresh/city-surfaces.md` is the readable list.
- **New surfaces in the generator**: the **curb**, a kerb-stone strip along both edges of every road on the sidewalk side
  (`cityEdgeAlong` on the road mask turned inside out), and the **lot**, the ground under a building (its footing shows
  round it).
- **Smaller tiles**: road asphalt 0.45 (was 0.8), wet patches 0.35, sidewalk paving 0.22 (was 0.35), lot 0.3.
- **Lanes**: a dashed centre line down every main road, out through its doors, stopping at the crossings.
- **No drawn stand-ins**: the neon-sign boxes (drawn under every sign picture), and the drawn rooftop props, cars, trees,
  park border, window rows, shop bands and roof shading are gone; a slot with no picture draws nothing.
- **Never stretched**: signs keep their own proportions (scaled evenly to fit); wall and shop strips are scaled evenly
  (never squeezed sideways) to land their ends on plain wall, any extra height cropped evenly.
- Tests: new `tests/city-surfaces.test.cjs` (every surface has art in its own folder, every picture in surfaces/ and props/
  is listed, nothing loose at the top of city-gen/, no building or sea cell can be walked on, every crossing can);
  chrono-gen, item-placement, room-art, neon-world, neon-world-pathing, exploration, organic-paths, card-art,
  playtest-walk city and city-enemies pass.

## Round 419: no old room images in Neon Aftermath

Owner: "im also seeing old rooms generated when i enter them, please remove any old room images from the game".

The old city engine (`assets/environment/neon-city.js`) painted its district atlas (`neon-city.webp`: district colours,
street props, a "BLOCK NN" stencil) onto each room's canvas first; the generated room painted over it only once its
textures had loaded, and the atlas's own late load could repaint the old room on top. Now the atlas is not loaded (moved to
`unused assets/`) and the old painter only clears the canvas to dark when the generated city is in the game. Checked in a
browser: entering a fresh city room requests no old room art (atlas, rooms, world, city-blocks or city diagonals) and shows
the generated room. The city uses no city-block or diagonal paintings (none of its rooms qualifies).

## Round 418: a new Afterlight Vault door

Owner: "use this as the new afterlight vault door" (a vault hatch set in a concrete frame, on green).

- Keyed (largest part kept, holes filled, no green fringe), trimmed and saved as `assets/items/poi/city-vault-2.webp`
  (a new name, as poi art has no version tag); source kept at `assets/items/poi/src/city-vault-source.jpg`;
  `WORLD_POI_ART.city.vault` points to it (`cardsmith.js?v=round418`).
- The door is wide and flat, so it draws 92x56px instead of the 56px square (`layout-polish.css?v=round418`).
- `tests/city-cardsmith-art.test.cjs` checks the new picture.

## Round 417: enemies only on open ground; crossings as wide as their roads; no foam line

Owner: "make sure enemy pathing is only allowed on texture tiles and not object sprites"; then, with a screenshot of the
coast: "whatever happened with the road here is no good, i also dont want a border between water and sand".

- **Enemies** (`assets/city-gen.js`, `cityEnemyOk`): a patrol or boss is about 40px wide standing on its foot (y + 22), so
  where it may stand is checked for its whole body (x +-20, y - 24 .. y + 24): no building, car, tree or sea under it and
  its foot on walkable ground. Patrol steps (`walkable(..., 26)`) and spawn checks (`walkable(..., 28)`) in the top-down
  city use it, and every patrol and boss is moved to the nearest such spot (the door-distance pass keeps to them too).
  Before: 29-37 of the city's 90 patrols and bosses stood partly on an object and over a quarter of their steps did;
  after, none in 162,000 simulated steps over three seeds, and every patrol still moves (`tests/city-enemies.cjs`).
- **Crossings**: a crossing is as wide as the roads that meet in it (a main road's 100px square stood on 50px alleys, and a
  dead end ended in a 200px court), and city roads end flat at a crossing (the crossing and door stubs cover the joins),
  so no bump sticks out of a road.
- **No foam line** between water and sand.
- Tests: chrono-gen, item-placement, room-art, neon-world, neon-world-pathing, exploration, organic-paths, playtest-walk
  city and city-enemies pass.

## Round 416: rooftop objects to one scale; no buildings on the streets

Owner: "some scaling issues with some rooftop objects being too small, others being too big"; "some buildings are being
drawn on top of the road path".

- Rooftop objects: each kind has one size, the longer side of its picture, against one storey of wall (18px): an air
  unit 26px, a vent 20, a tank 36, a stair hut 40, solar panels 46, a skylight 32. The box follows the picture's own shape
  (they used to be squeezed into fixed boxes, so tall pictures such as the water tower on stilts came out tiny).
- Buildings on streets: a lot cut from a block only had to be 85% on the block, so up to 15% of a building could stand on a
  street (15-22 of about 240 buildings per city). In the top-down city a lot must lie wholly on its block; one that
  reaches over a street is split again. Checked over three seeds: no building over a street (the lot count barely changes).
- Tests: chrono-gen, item-placement, room-art, neon-world, neon-world-pathing, exploration, organic-paths and
  playtest-walk city pass.

## Round 415: walk on any ground; building walls end between windows

Owner: "make it a rule that if the tile is just a texture tile, it can be walked on, unless it has another image on top
like that of a building or car or other sprite"; "never cut a building floor sprite halfway through a window at the edge,
the edge of a building must always end on an edge".

- **Walking** (`assets/city-gen.js` `cityRoomMask`, `cityBlockers` in `assets/chrono-gen.js`): in the top-down city every
  ground can be walked (streets, sidewalks, squares, sand, park grass, kerbs). Blocked: buildings (their lots, roof and
  front wall), parked cars, park trees, and the sea (a road over water stays open). Tree and car positions now come from
  `cityParkTrees` / `cityParkedCars`, shared by the painter and the walk mask. Cars keep 110px from a room's crossing (where
  the game sets you down), 70px from its edges (the doors) and 90px from an object, so none blocks a way through; without
  this the first room's crossing could be parked over.
- **Walls end between windows**: `tools/prepare_city_art.py` measures each wall and shopfront strip for columns of plain
  wall between windows (`gaps`: low contrast down the column, plain 4px either side; `--gaps` re-measures all; kept in
  `CITY_TD_GAPS`). Each floor of a building is laid from a random such column and stretched (as little as possible) so its
  far end lands on another, so no floor starts or ends through a window or door.
- Tests: chrono-gen, item-placement, room-art, neon-world, neon-world-pathing, exploration, organic-paths and four
  playtest-walk city runs (fresh seeds) pass with no problems.

## Round 414: varied floors; roofs that read as roofs

Owner: "our buildings have too many identical floors and the roofs look like ground".

- Walls are laid floor by floor: each floor its own sideways shift of the wall art and its own light (about a third of
  floors darkened), a ledge under each floor, a lit cornice at the top, and on a third of buildings the upper floors in
  a second wall material (`tile` gains a sideways phase).
- Roofs: a raised 6px parapet (lit top edge, dark inner face, a shadow falling onto the roof), and a cast shadow that grows
  with the building's height; painted rooftop props no longer sit on a square placeholder shadow.

## Round 413: border strips that bend round corners; never edge on edge

Owner: "the edges dont have rounded corner which is a problem, we need edges that can be curved and used at 90 degree
angles"; "make a rule that there can never be edge on edge, there must be tile in between".

- `cityEdgeAlong(ctx, mask, ox, oy, K, art, T, wx, wy)` (`assets/chrono-gen.js`): lays a border strip along any outline,
  as spline/path tools in 2D editors bend a strip. The mask's outline is traced with marching squares every 4px (crossing
  points placed by the mask's alpha, so curves are smooth); each segment draws a slice of the strip turned to the outline,
  top on the line, depth going inward, taken from the strip at the segment's world position so straight runs read as one
  strip and it runs on across rooms. Straight edges, 90-degree corners (inside and out) and curves all use it.
- Coast: the beach and water shapes are the grid cells with their corners rounded (14px), the shoreline strip bends round
  them, the foam follows the water's rounded edge. (Also fixes the sand and water tints, which had been erasing the fill.)
- Parks: rounded corners (16px) on the grass, with the kerb bent round them.
- No edge on edge: a lot becomes a park only with at least one clear cell of paving between its kerb and any other park,
  and three cells from the shore band (whose strip is an edge too).
- Tests: chrono-gen, item-placement, room-art, neon-world, neon-world-pathing, exploration and playtest-walk city pass.

## Round 412: a coast on the grid, forecourts for objects, four-floor buildings

Owner: "the way you are using the transition tiles doesn't look very good, sand and grass tiles still do not transition
well. the squares around objects don't make any sense, can you find an optimal algorithm to place these logically?";
"minimum building height should be 4 floors".

- **Coast** (top-down city): as in autotiled games the coast keeps to the 50px grid: water cells, a band of sand exactly
  one cell wide (8-neighbours of water), the owner's crumbling-shoreline strip (new slot `shore`, `shore-crumble`) laid
  along every straight edge where sand meets paving (its pattern phased by world position, so it runs on across rooms),
  and a foam line along the water. No fades.
- **Parks**: the kerb strip sits on a solid base, so no grass shows through its gaps.
- **Squares for objects are forecourts** (`genWorld`): a square is a recess at a building's entrance opening onto the
  street; one is cut only where at least 4 cells of the building stand behind it (it used to empty whole lots), and
  forecourts on a building's front (street to the south, the wall seen) are chosen first. The trim frames are gone.
- **Buildings have at least 4 floors** (4-7 facing a street to the south, 4-5 otherwise; +1 in the tech quarter).
- Tests: chrono-gen, item-placement, room-art, neon-world, neon-world-pathing, exploration and playtest-walk city pass.

## Round 411: parked cars stay in the street, drawn last

Owner: "you can see a vehicle behind the border there". Upright vehicle art (56px wide, Round 403) stood 34px off a
north-south street's centre line, so it reached past the street's edge and the park drawn after it covered half of it.
Cars now stand wholly inside the street (20px off the centre on north-south streets; 14px north / 24px south on east-west
streets, as an upright car rises 60% of its height above its foot), and are drawn after every lot, park and border, so
nothing is ever drawn over one.

## Round 410: kerbs and trims from the owner's edge strips

The owner's sheet of six border strips on green (granite kerb, mossy planter edge, rusted steel trim, brick, crumbling
shoreline, hazard curb).

- `tools/prepare_city_art.py`: `edge` and `trim` strips keep see-through gaps where the green shows between stones.
- Parks: `edge-kerb` and `edge-planter` join `edge-granite` (one per park).
- New slot `trim`: `trim-steel` and `trim-brick` frame each square where an object stands (9px), so the squares read as
  places on the sidewalk.
- Not yet used: the shoreline strip (the beach edge is curved) and the hazard curb (kept for special spots such as
  boss arenas and breakers). City art version 410.

## Round 409: granite kerbs round the parks

The owner's Archive_17 (two takes on a sheet of border strips and corners: a stone kerb, a park planter edge, a
shoreline). The granite kerb band of the first sheet's top strip is now art slot `edge` (`edge-granite`,
`tools/prepare_city_art.py ... edge`, tiled sideways like a wall); parks run it along their four sides, outer side
outward, 14px deep, in place of the drawn border. The other strips carry their neighbouring ground (paving above, soil
or sand below) in colours that don't match the city's paving, and the beach edge is curved, so they wait for a version
drawn as a band alone. City art version 409.

## Round 408: hard, bordered edges between grounds (no blends, no ponds)

Owner (with a screenshot of a park, a beach and a pond): "the grass and sand and the circle thing here look horrible, we
need to fix this and set rules so it cant happen again"; "find what technique is used by modern 2d games and lets
implement that". Modern 2D games autotile: ground materials sit on a grid and every meeting is a hard edge with a
border, never a fade. Without border art yet, the same rules with drawn borders:

- **No inland ponds** in the top-down city (`hole`): water only along the coast.
- **Beaches**: one crisp shape (no see-through fringe) with a dark border line where they meet the paving.
- **Parks**: edged like planters, a stone kerb round the grass.
- **Sidewalk paving per block** (`genWorld` now returns `block`): each block the streets enclose takes one paving (half of
  them the main slabs), so a paving only changes across a street; the noise patches are gone.
- Tests: chrono-gen, room-art, item-placement, neon-world, neon-world-pathing and playtest-walk city pass.

## Round 407: sidewalk paving

The owner's sheet of eight sidewalk tiles.

- New art slot `sidewalk` in `CITY_TD_ART` (`tools/prepare_city_art.py` makes it seamless both ways, like a roof). The
  first is the city's main paving (cracked slabs); the others (herringbone, cobbles, chipped tiles, riveted plates) blend
  in over large soft patches from world-wide noise, so a sidewalk changes material gradually and runs on across rooms.
  The old paving tile is used only while the slot is empty.
- The manhole, drain and broken-rebar tiles were left out: each has one feature that would repeat every 250px.
- Owner: "sidewalk tile size is far too big": sidewalk tiles drawn at 0.35 (about 90px a tile).
- Owner: "billboards should only be placed on the front side of buildings never the back side ... and neon signs": a sign
  only on a building whose street is in front (south): a blade sign down the front wall or a board on the front roof edge,
  never both; nothing on back or side walls.
- Owner: "make sure objects never overlap": rooftop objects draw inside their own box with 10px between boxes (they used to
  draw 15% larger than their box); parked cars are spaced at least 80px apart.
- City art version 407.

## Round 406: eight more roofs

The owner's Archive_16 (the same eight roofs twice; the copy with green separators was cut): puddles, cracked concrete,
plates with a vent, grit with a rust stain, rooftop car park markings, broken grating, algae-streaked panels, patched
concrete. The city now has 23 roofs. City art version 406.

## Round 405: eight new roofs; four odd ones out

Owner: "do you need more roof textures? i am seeing some odd choices there", then a sheet of eight roofs.

- Added (cut from a 4x2 sheet): tar paper, corrugated metal, concrete slab with drain, gravel, rubber membrane, riveted
  plate, mossy cracked concrete, painted deck.
- Removed: `roof-scrap` (a junk pile), `roof-stone`, `roof-tile` and `roof-brick` (they read as walls or floors).
  The city now has 15 roofs. City art version 405.

## Round 404: brick and panel walls, two more shopfronts, more signs and cars

The owner's all-in-one sheet (four storey strips above, eight objects below, on green).

- Walls: `wall-brick`, `wall-panel` (with `wall-concrete`). Shopfronts: `shop-repair`, `shop-shutters` (with `shop-noodle`).
- Signs: pink and orange wide boards, purple and red blade signs. Vehicles: a taxi, a sedan, a white van, a rusty pickup
  (painted from the side; they stand upright like the angled ones).
- The strips were found as the rows with little green, cut full width and made to tile sideways; the objects were found
  by outline (`GAP=8`). City art version 404.

## Round 403: the owner's first top-down city art

The owner's Archive_16 (twelve single images) and Archive_116 (a tree, a sheet of ten roof textures, a sheet of ten
vehicles and two sheets with one of every object).

- Into `CITY_TD_ART`: 11 roofs, a concrete wall, a noodle-bar shopfront, 3 air units, 2 vents, 3 tanks, 3 stair huts,
  2 solar arrays, 3 skylights, 2 wide and 2 tall neon signs, 12 vehicles and 3 trees (`assets/environment/city-gen/td/`).
- Left out: the first taxi (drawn from the side), two signs whose pink neon keyed away with the mauve background, and a
  vent with purple patches.
- Vehicles are painted at the 3/4 angle, so they are stood upright (half flipped) instead of turned with the street.
- `tools/prepare_city_art.py` gains `--sheet <image> <cols> <rows> <slot:name or -> ...` (cut on an even grid; textures cut
  a little inside each cell so frame borders are left behind) and `--objects <image> <slot:name or -> ...` (find each
  object by its outline, row by row; `GAP=<px>` sets how close pieces must be to count as one).
- City art version 403, so browsers fetch the new pictures.

## Round 402: art slots for the top-down city

Owner: "Looks great, get it ready for new graphics if you can".

- `CITY_TD_ART` (`assets/chrono-gen.js`): thirteen art slots for `paintTopdownCity`: roof, wall and shop textures (tiled per
  floor), six rooftop props, horizontal and vertical neon signs, cars and trees. A slot with art draws it (chosen per lot
  from the seed); an empty slot keeps the Round 399-401 placeholder, so art can arrive a piece at a time. All slots are
  empty for now; files go to `assets/environment/city-gen/td/` and are preloaded with the room.
- `tools/prepare_city_art.py <image> <slot> <name>`: makes a seamless roof tile or a sideways-tiling wall/shop strip,
  or keys a thing off flat green (or magenta, read from the corners) and trims it; then registers it in `CITY_TD_ART`.
  Checked end to end with stand-in images for car, tree, wall and roof.
- `tools/art-refresh/city-topdown-prompts.md`: one prompt per slot.

## Round 401: the city at a 30-degree three-quarter view, with shopfronts

Owner asked what is standard; the answer was the front-on three-quarter view of exploration RPGs (A Link to the Past,
Stardew Valley, Eastward) at about 30-35 degrees, which matches the game's three-quarter character and object art. Owner:
"Let's do 30 degrees".

- `tilt: 30`: a floor shows about 18px of wall. Walls stay inside their own lots (at most half the lot's depth).
- A building with a street to its south is the tall one (2-6 floors, 4-8 in the tech quarter) and carries the street-level
  detail: a lit shop-window band, doors, a neon awning strip, and often a vertical blade sign down the upper floors. A
  building whose street is behind it (north) is kept low (1-3 floors) and keeps its sign on the roof edge.
- Tests: chrono-gen, room-art, item-placement and neon-world pass.

## Round 400: a tilted view of the city, alleys between buildings, squares cut from their lots

Owner: "It looks okay maybe a little bit too dense. Maybe need some alleyways. Could the buildings be not quite directly
over the top? I want to see a little bit of an angle maybe 10 degrees? What angle would work?"

- **Tilt** (`tilt: 18` on the city theme, `paintTopdownCity`): each building has 2-6 floors (4-8 in the tech quarter) and
  shows its south wall, sin(tilt) of its height (about 9px a floor at 18 degrees), drawn inside its own lot under the
  roof, so nothing covers the streets. Walls carry rows of windows, some lit. Lots are drawn back to front. 10 degrees
  shows only a sliver of wall; 15-20 reads clearly; past 30 buildings would start to hide the street behind them.
- **Alleys** (`alleys: 0.35`): about a third of the cuts that split a block into lots leave a one-cell (25px) alley.
- **Squares cut from their lots**: a square for objects no longer empties its whole lot; the lot is built on what is left
  beside, behind and in front of it, with a cell of sidewalk round the square (before, a third of all lots stood empty).
- Tests: chrono-gen, item-placement, room-art, neon-world, neon-world-pathing, exploration and playtest-walk city pass.

## Round 399: Neon Aftermath rebuilt as a top-down city of blocks and lots

Owner: "improve our algorithm for city generation, it's just not good enough"; "try to find the best 2d city generation
algorithm and copy that"; "use placeholders as necessary"; a top-down cyberpunk street map as the reference ("we want
something like this"); "don't be afraid to scrap everything if necessary and start the map over".

- **The city as one plan** (`genWorld` in `assets/chrono-gen.js`, after ProbableTrain's MapGenerator): the streets (from the
  rooms' own plans, so doors and walk masks are unchanged), then the blocks they enclose across the whole city, then each
  block split in two again and again along its longer side until every piece is a lot (about 11x12 cells), then a use for
  each lot. Water and a two-cell shore hold no lots.
- **Squares for objects** are 5x5 street-front squares inside lots, joined to the street by a short run of paving, wholly in
  one room and clear of the HUD corners; a room no lot serves takes any open 5x5 beside a street (its lots stay open).
- **Seen from straight above** (`topdown`, `paintTopdownCity`): every other lot is a rooftop that fills it (drop shadow, roof
  surface, parapet, sometimes two heights, air units, vents, tanks, stair huts, solar panels, lit skylights, a neon sign on
  its street side); 8% are parks with trees; sidewalks (the paving tile, darkened) everywhere between; dark asphalt streets
  with a fine kerb line, zebra crossings at crossings, parked cars along main streets, pools of street light. No rubble,
  grass beds or painted buildings in the city view. All drawn as placeholders until the owner's top-down art arrives.
- Tests: chrono-gen, item-placement, room-art, neon-world, neon-world-pathing, exploration and playtest-walk city pass.

## Round 398: no kerbs, no paving tile; city roads and paths blend into the ground

Owner: "remove curbs from roads altogether and remove the special tile we use for off path travel, try to blend everything
in but have a somewhat clear path".

- City theme `blend: true` (`assets/chrono-gen.js`, `paintChronoRoom`): no kerb bands and no pavement strip. The road is its
  own surface (the road texture and its wet patches) with a soft, slightly broken edge into the ground (`ragged`, tag
  `verge`). The squares and paths to objects are worn ground in the same surface at 55% with a looser edge (tag `path`),
  so the way to them reads without a border. The hex-paver tile (Round 397) is no longer drawn; its file stays.
- Layout, walk masks and placement rules are unchanged (buildings keep the clearances the pavement had).
- Owner: "water should always have that beach tile around it": an even 18px strip of the sand tile round all water
  (tag `sand2`), under the ragged beach, so the noise never thins a beach to nothing.

## Round 397: eleven new city buildings, a paved tile under objects, fuller blocks

The owner's Archive_16 (two uploads): the hex-paver plaza tile and eleven buildings from the prompts given one at a time.

- **Buildings** (`assets/environment/city-gen/`, keyed by `tools/prepare_chrono_gen.py <folder> city`, which now takes a
  single building per image and, for those, drops enclosed green haze and turns green-tinted smoke grey): market gains
  laundromat, pharmacy, karaoke-bar, food-court; homes gains walkup-flats, boarding-house, shanty-block; tech gains
  data-relay (keyed by hand with a stricter cut: its painting had ghost buildings in the fog) and robotics-workshop;
  garden gains bathhouse and temple-hall. Each has a storey factor; the tallest cap is now 300px.
- **Paved squares**: the squares and paths where objects stand use the owner's hex-paver tile (`plaza`, drawn at 0.32,
  darkened) with rounded, crisp edges and a thin dark rim, instead of grass.
- **Fuller blocks**: buildings may stand 6px from an object's square (the streets themselves keep their clearances;
  the plan keeps `street`, the floor before the squares), and the building picker skips names used within 1000px, so it
  no longer wastes its tries.

## Round 396: a street hierarchy for Neon Aftermath (main roads and alleys), bigger buildings

Owner, after the whole-city preview: "it looks better but not perfect, will need work but you can begin"; "standardize curb
size please". First step of building the city as one plan rather than room by room.

- **Main roads and alleys** (`assets/chrono-gen.js`, city `alley`): main roads run on every third column line and on two
  row lines across the whole city; every other door is an alley, 2 cells (50px) wide. Every street keeps the same curb
  and pavement (`alleyPave: 34`). Rooms keep their doors and their crossing; a crossing of alleys only is alley-sized.
  The plan marks main-road cells (`plan.main`); shapes carry `main`.
- **Buildings**: 0.9 of their painting (storey factors kept, tallest capped at 340px). Big pieces keep 52px from main
  roads and 48px from alleys. No building within 1000px of the same one in the four rooms made before (measured across
  seams), and never twice in a room; this replaces the eight-room ban, which ran out of names with big buildings.
- Tests: `neon-world-pathing` samples fewer crossings now that alleys are half as wide (threshold 350, was 600).
  `rebalance` still prints only the harness's PASS line and runs past its timeout, as it does on `main`.

## Round 395: Wardbreaker Step card art

The owner's Wardbreaker Step paintings, levels 0-3, at `assets/cards/level*/wardbreakerStep.webp` (`refreshedCardArt` and the
card-art test; `cards.js?v=round395`).

## Round 394: buildings to one scale and bigger, across room seams; rounded curbs; beach sand; Barkskin and Afterimage Ward art

Owner: "adjust buildings to be similar in scale? All doors and windows should be similar in size"; "buildings should
probably be around 3 times bigger"; "i'm seeing buildings of the same type side by side"; "round the curb corners more and
make the edges more opaque"; the beach-sand tile; Barkskin and Afterimage Ward paintings.

- **One storey, one height** (`assets/chrono-gen.js`, city `storey`): each building has a factor, measured from its
  painting's floors, doors and windows, that brings one storey to the same height on screen (shops and stalls shrink,
  tower blocks grow). The tallest are capped at 250px (`maxH`) so they fit a block.
- **Bigger**: buildings and landmarks draw at 0.55 of their painting (was 0.3 and 0.4), about twice the old size. Three
  times was tried: with one street crossing every room, the blocks between streets are only 230-330px tall once the curb
  clearance is taken off, so nothing fit. To make room, a building's picture may now run past its room's east and north
  edges (`span`): the next room keeps clear of it and draws its part (a room takes in its west, south and south-west
  neighbours' buildings). Open ground away from the streets is filled too.
- **No repeats next door**: a room never uses a building any of the eight rooms around it uses (rooms are made south rows
  first, west to east, and each checks the four made before it).
- **Rounded curbs**: road corners turn on arcs, and the pavement's on the same centres, so the curb keeps one width round
  every corner, inside and out (inside corners are rounded from exact distance fields, `closed()`).
- **Crisper edges**: grass, lawns and sand have sharper (still ragged) edges.
- **Beach sand**: the owner's sand tile (`assets/environment/city-gen/sand.webp`, via `tools/prepare_chrono_gen.py ... city`)
  replaces the drawn sand colour.
- **Card art**: Barkskin and Afterimage Ward, levels 0-3 (`refreshedCardArt`, `cards.js?v=round394`).

## Round 393: straight city streets, beaches, ragged grass, no matching buildings across a seam

Owner, in a run of messages on the generated Neon Aftermath: "curb corners need to be a bit more rounded, transitions
between tiles are not great, perhaps we could use a building as a transition point between tiles"; "use the grass tile
more sparingly and use the destroyed city tile more"; "don't use the curb tiles for the off road interactable object
paths, try using the grass"; "lets not have the curb overlap with the off path grass"; "never use that strange double half
circle look"; "just go to straight roads, 90 degree angle corners ... don't have any odd shapes please"; "this needs to be
the same width curb"; "i'm seeing buildings of the same type side by side"; "the water edge ... should look more like a
beachfront edge"; "grass edges should also not be straight".

- **Straight streets** (`assets/chrono-gen.js`, city theme `square: true`): every road, crossing and square is drawn as
  axis-aligned boxes with 90-degree corners; the pavement is the same shapes drawn wider, so the curb is one width all
  the way round. In a grid theme every east-west street in a row of rooms runs at one height and every north-south street
  in a column at one place (`chronoDoorCell`), so streets cross rooms in straight lines with no jogs. Boss squares and
  landing courts are centred on the crossing and either match the road or stand out from it by two cells or more, four
  cells clear of the room's edges: no small steps.
- **Less grass, more rubble**: overgrowth beds are rarer (`bedCut: 0.78`) and the rubble mix covers more ground (`cut: 0.4`).
- **Grass paths to objects**: the squares and paths where objects stand are grass (`plazaTex: 'overgrowth'`), laid under the
  pavement so the grass meets the curb's outer edge.
- **Ragged edges** (`ragged()`): grass beds, lawns and shores get edges broken up by noise laid over the whole world (20px
  cells), drawn with the neighbouring rooms' terrain round them, so an edge on a room seam is ragged on both sides.
- **Beaches** (`beach`): water has a sand strip, a darker wet band and a foam line at its edge instead of a hard rim.
- **Buildings over seams**: where the ground changes kind and nothing stands, a building may stand across the seam (it
  still obeys every other placement rule; the rest is left to the ragged edge).
- **No matching buildings across a seam** (both generated worlds): besides never repeating a building in a room, each
  building gets a side of every seam from the seed, and near a room's edge only buildings from that room's side may
  stand, so the two buildings facing each other across a seam always differ.
- Tests: `chrono-gen` building count threshold lowered to 3.3 per room (the seam rule leaves some lots empty, as the
  owner asked for in Round 388).

## Round 392: small objects are never grouped

Owner: "non building objects such as lamps benches barriers should never be grouped, keep them far apart, never 2 or 3 next
to each other, that should be a placement rule". In `chronoRoomProps` (both worlds) every small piece (lamps, benches,
bollards and vending machines, and clutter) stands at least 165px from every other small piece, and a square gets at most
one piece of furniture. Checked on four seeds: 843 small pieces, no two within 160px of each other in a room. `chrono-gen`
tests it.

## Round 391: the old city paintings are out; placement rules, matching curbs, no scenery shadows

Owner: "im seeing old room images, you can remove them from the game or cache?". The generated city (Rounds 387-389)
loads none of them (checked in a fresh browser on the live site); a browser holding the old page could still show them.
The 54 painted rooms (`assets/environment/rooms/`) and the six district paintings (`assets/environment/world/`) moved to
`unused assets/` (about 37MB), so nothing can load them any more. Hard refresh (Ctrl+Shift+R) to drop the cached page.

Owner: "remove shadows from images used in procedural room generation, they look wrong"; "set up clear rules that position
buildings only on certain terrain, curb tiles should only hold small objects like street lamps and benches"; "make all
curbs drawn at a similar width, use the same border on both sides of the curb"; "no buildings should overlap a curb"; "find
a different tile to use for off path traversal to objects, do not use the curb tile for those areas".

- **Placement rules** (`chronoRoomProps`, both worlds): roads and squares hold nothing; the pavement holds street
  furniture only (lamps, benches, bollards and vending machines); buildings, landmarks and clutter stand on open ground
  past the pavement and its kerb (`BIG_CLEAR` = pavement + 18px), never in a chasm or water. Checked on four seeds: none of
  863 big pieces touches a curb, all 1,377 pieces of furniture stand on the pavement.
- **No drawn shadow** under scenery pictures.
- **Curbs:** the pavement's outer edge has the same three-band kerb border as its road edge, and neither casts a shadow.
- **Object squares and their paths** have their own tile in the city (`plazaTex`: the large worn slabs, darkened, with a
  thin dark edge), no longer the curb's pavement. Lamps stand about every 240px (were 150).

## Round 390: new Briar Wall card art

The owner's new Briar Wall set (a briar barrier filling a ruined stone archway by a stream, from a few stems to a woven
wall of thorns and roses) replaces the Round 384 paintings at all four levels. `cards.js?v=round390`.
## Rounds 387-389: Neon Aftermath is generated like the Chronospire

Owner: "can we begin making neon aftermath more like chronospire? i want the city to look nearly the same but be
procedurally generated"; then "when designing the roads add areas of interactable objects", "make the roads look more like
roads, they are too sharp, water should be only on the edges with an occasional pond", "your road markings don't look
great", "try to improve neon aftermath layout ... unnatural looking road paths and unnatural tile choices underneath
objects", "never repeat buildings as a rule and leave empty space instead", "the road tile is too big", "use all the
assets for neon aftermath, the rubble the puddles, the grass, everything should be mixed".

- **One generator, two themes** (`GEN_THEMES` in `assets/chrono-gen.js`; `GEN` is the theme in use, `genWith(id, fn)`
  switches it). A theme gives a room's exits and roles, its place in the world, its art folder and textures, its
  districts and buildings, its kerb, rim, lamp and shade colours, and options: `grid` (straight streets meeting square,
  the crossing lined up with the doors, no loops or spurs), `round` (rounded corners), `pavement` (a pavement strip along
  every road, under the buildings, instead of a yard per building; object squares paved too), `hole` (the city: water in a
  ragged band round its edge and the odd pond), `texScale` and `mix` (second textures laid in soft patches from world-wide
  noise: big rubble on the ground, puddled asphalt on the roads, worn slabs on the pavement).
- **`assets/city-gen.js`** (after `chrono-locks`) puts the city on it: the walk mask is read from the generated rooms, every
  crossing is loose, objects stand on the generated squares, rooms are drawn and mapped by the generator. Kept: the
  room map, names, levels, bosses, gear, events and locks. Retired from the city: the painted rooms, their traced mask,
  the hand-listed nooks and the owner-reviewed spots (`ROOM_SPOT_FIXES.city`). A position off the new roads moves to the
  room's hub. Rooms the game drops you into at their middle keep a court there.
- **Art** (`tools/prepare_chrono_gen.py <folder> city`, `assets/environment/city-gen/`): eight textures (fine and puddled
  asphalt, small and large pavement, fine and big rubble, overgrowth, flood water), street furniture, clutter, and 40
  buildings in four quarters (market, homes, tech, gardens).
- **Never the same building twice in a room** (both worlds): a lot with nothing unused that fits stays empty.
- **Fix:** the tap-to-move grid was cached by room, so after a new journey taps could route over the old journey's streets
  (`touch-controls.js` keys it by the seed for generated worlds).
- **Speed:** a new journey re-plans the city, and placement asks hundreds of thousands of walk checks; each room's floor
  is now kept as an 8px grid per seed (`cityRoomMask`, `cityRoomWalk`, the same answers as the organic engine), and a
  room's squares are found in one distance sweep. A new game in the city went from 5.7s to 1.6s.
- **Patrols keep 120px from every door** in the city, so walking in never starts a fight (`rebalance` caught one).
- Tests: `room-art` now checks the generated city (crossings both ways, a square in every room, a new layout per seed);
  `neon-world-pathing` 54/54 rooms by tapping exits; `chrono-gen` checks no repeated building in a room.
  `rebalance` passes; `playtest-walk city`: 54 rooms, 387 crossings, 78 item routes, no problems.

## Round 386: no sand, and smaller, fewer floor inlays

Owner: "the circular images you are placing on the path are too large or placed incorrectly, they look strange"; "this pink
texture looks terrible, just remove it and delete it, we dont need it".

- The time-sand drifts are gone: no sand blobs are generated or drawn, and `gen/sand.webp` is deleted (the tool no longer
  makes it).
- Floor inlays: only one, in a court, an arena or a dead end's hub (not on the small squares where objects stand, where a
  120px disc overflowed a 125px square and its road), and sized to sit well inside that shape (130px; 150px in an arena).
- `CHRONO_ART_VERSION` 386. The walk mask is unchanged.

## Round 385: a Chronospire cityscape (scenery that follows the streets)

Owner: "the roads look great but the scenery looks like randomly dropped graphics ... is there any procedural technique we
can use to create a better looking cityscape?"; "lets use all the techniques". `chronoRoomProps` is rewritten:

1. **Districts** (`chronoDistrict`): smooth noise over the world's rooms zones them into a clock-tower quarter, a foundry
   quarter, a residential quarter and ruins. A room builds mostly from its own quarter (`CHRONO_DISTRICTS`).
2. **One landmark** per room, its largest piece, in the middle of the widest open ground, on an eight-sided yard.
3. **Street-front lots:** buildings stand in rows along the roads, a short setback from the kerb with a small even gap to
   the next: first the far side of a street (their fronts face it), then beside the roads. They are drawn smaller (0.3)
   so rows fit.
4. **Yards:** each building stands on cobbled paving that runs to the road; neighbours' yards join into pavement. Drawn
   before the road, so the kerb overlaps them.
5. **Street furniture:** lamps on the far kerb about every 150px, each with a small pool of light; a bench or bollards
   beside the squares.
6. **Back lots:** crates, scrap, pipes, barrels and the older small props behind the rows, likelier near the road and
   beside a building.
- Nothing is drawn over a road or square, and nothing stands in a chasm, as before.
- Art (the owner's seven sheets, `tools/prepare_chrono_gen.py`): yard paving, street furniture, clutter, and twelve
  buildings for the foundry, residential and ruins quarters. `CHRONO_ART_VERSION` 385. The walk mask is unchanged, so saves
  are untouched.
- Test (`chrono-gen`, three seeds): over 4.5 buildings a room, more than 90% of them along a road, a yard for each, lamps,
  all four districts, most buildings from their own quarter, and no two pieces overlapping.

## Round 384: Briar Wall card art

The owner's four Briar Wall paintings (a briar barrier across a ravine path, thickening from a few stems to a wall, and at
level 3 a thorned guardian risen from the briars) replace the old PNGs as 512px WebP, listed as `briarWall:[0,1,2,3]`.
`cards.js?v=round384`. Elder Root's level 2 is still to come.

## Round 383: an irregular Chronospire, and roads with diagonals, loops and spurs

Owner: "we want to keep the roads the same but maybe add complexity to them, maybe add diagonals, the map is what's most
stale, it's just a rectangle full of rectangular rooms". (A first try with curved roads and round squares was shown and
rejected: "roll that back". This round keeps the straight-edged road look.)

- **World shape:** the 54 rooms now grow, a room at a time, on an 8x11 grid (`CHRONO_W/H/ROOMS`); a free cell touching few
  rooms is likelier, so the world has arms, bays and gaps where it used to fill a 6x9 block. The walk mask is sized for
  the larger grid, and every generated room is listed in `plan` (the painter, loose crossings and preloader ask for it).
- **Roads (`chronoRoomPlan`)**: the floor is drawn from shapes on a 32x20 grid of 25px cells (`plan.shapes`; `plan.floor`
  is the same shapes on the grid and fills the walk mask). A 100px stub runs in from each door, then the road reaches the
  hub in three legs: straight, a 45-degree diagonal, straight (how far it runs before turning differs per road). Hubs,
  courts, arenas and the squares for objects are eight-sided. Six rooms in ten get a narrower second road that by-passes
  the hub and leaves an island; about half get a dead-end spur with a small yard. Kerb, shadow and floor texture are as
  before; corners are mitred, not rounded.
- **Map screen:** a locked door is named (Breaker 2, the gear piece) where it showed its token (`chrono:breaker2`).
- The terrain noise hashes its lattice with integer mixing (the string hash banded on the larger grid).
- **The Map screen and minimap show the real rooms** (owner: "since you are now creating the world procedurally, you should
  be able to make the map look similar to the world"): `chronoMapTile` draws a Chronospire room's tile from the same
  `plan.shapes` in the rooms' own look (owner: "make the map for chronospire look similar to the rooms, use similar colors"):
  the machinery ground and the brass-and-slate floor textures at map scale, a brass kerb and a shadow, with the room's
  objects where they stand. `mapRoadTile`
  hands the Chronospire to it; the other worlds keep their schematic roads.
- **Bigger objects in every world** (owner: "increase the size of interactable objects, they are kind of hard to identify"):
  56px for points of interest, chests, relics, switches and vaults (were 40px), 76px for the merchant and the Cardsmith
  (were 55px). `ITEM_BOX` in `assets/organic-paths.js` grew to match, so placement keeps the larger picture off the road.
- **A faint glow on every unused object** (owner: "add a faint glow to interactable objects as well"): steady, in the world's
  colour, about half as strong as the pulsing glow waypoints and chests keep; used objects have none.
- Rooms are planned when first asked for (`chronoRoomOf`), and the walk mask is read from them a cell at a time
  (`chronoWalk`); a new game no longer plans all 54 rooms (it made `tests/rebalance.test.cjs` run out of time).
- The first Nexus Waypoint stands exactly three rooms' walk from the gate (loops counted); a map without such a room is
  rejected. (`tests/waypoints.test.cjs` failed on some seeds.)
- `CHRONO_GEN_VERSION` 3 (Round 379's version 2 was live for a short while: those saves restart the Chronospire at its
  gate once more).
- Tests: `chrono-gen` checks the 25px floor (no road at an edge without an exit, props and inlays, every road leg straight
  or at 45 degrees and that diagonals are used), the 8x11 bounds and that the world is not a full block, and the lock
  names; `tile-worlds` checks the shape. `playtest-walk chronospire`: 54 rooms, 292 crossings, 54 item routes, no problems.
## Round 382: card art for Bloom Mend, Tidal Decision and Zero Day; new Updraft and Thunderhead; the Cardsmith keeps out of breaker rooms

- The owner's four-level paintings for Bloom Mend, Tidal Decision and Zero Day replace the old PNGs (512px WebP, listed in
  `refreshedCardArt` and the card-art test), and new sets replace the Updraft and Thunderhead paintings.
  `cards.js?v=round382` in `index.html` and `compendium.html`.
- Fix (Round 379): on some seeds the Chronospire's Cardsmith shared a room with a breaker. `cardsmithRoom()` now skips
  every room the generated map gave a role (`tests/one-object.test.cjs` caught it).

## Round 381: six quests and four or more hidden chests in every world

Owner: "add more quests and chests if you can, kill x number of enemies, kill the mini boss, kill x number of elites, etc";
"chests can also randomly draw from a pool of cards when opened".

- **Six quests per world** (`QUEST_ORDER` in `assets/quests.js`), each from its own shrine, campfire or cache (every world
  has eight or nine such points of interest): hunt 10 enemies, defeat 3 elites (★), defeat 5 of one kind of enemy (picked
  with the journey's seed), defeat the first mini-boss, defeat the second mini-boss, defeat the world's final boss. The
  boss quest now names the final boss by `WORLD_BOSS_ROOMS` (the Chronospire has other bosses too).
- **Every quest pays a card**: one of its world's loot cards (Round 380), slots 0-5 of `worldLootCard`; the vault is slot 6.
  So a world's six quests and its vault give seven different loot cards.
- **Two more hidden chests per world** (`extraChestRooms` in `assets/expansion.js`): in the dead ends farthest from the
  start that hold nothing else (not a boss, gear, waypoint, quiet or role room), each with a potion. Neon Aftermath now has
  five chests, the other worlds four.
- **Chests draw a card at random** from the world's loot when opened (`worldChestCard`), one you don't own yet if any.
- With seven fixed cards and four or five random chest draws, every world's loot (at most 11 cards) can be found in one
  journey.
- Tests: new `more-quests` (all six worlds: six givers, six offers, loot cards, different mini-bosses, the final boss, the
  chests standing alone and reachable; elite and target quests count only their kills). `quests`, `walk-past`,
  `card-variety` updated. Round 379 follow-ups found by the full suite: `relic-quest` keeps the journey's seed across its
  new games and counts the Chronospire's breakers as thrown; `world-deck` counts 20 bosses (the two new ones give two more
  deck slots at the end of the game).

## Round 380: every enemy drops its own card; the rest are loot in their world

Owner: "now enemies drop a card choice, spread the cards around so that each enemy drops a unique card, relevant to the
world if possible but not required"; then, for the cards left over, "lets move them to chests and quests. try to put them
in worlds where they make sense".

- **One card per enemy** (`ENEMY_CARD` in `assets/enemy-drops.js`, loads after `cycle-card`): each of the 37 regular
  enemies carries exactly one card from its own world's pool, picked to suit it (the Solar Scarab drops Scarab Swarm, the
  Thunderhorn Ram Thunderclap, the Brass Sentry Delayed Bulwark...). No card is on two enemies. A card chest won from that
  enemy holds that card: take it or leave it; the chest names the enemy. The chance of a card chest is unchanged. Arrival
  gift cards were kept off enemies where the pool allowed (only the Pendulum Stag's Chrono Spike is also a gift).
- **The rest is each world's loot** (`worldLootPool`): the cards of a world's pool that no enemy carries stay in that world
  and come from its two card quests, its vault, and now its hidden loot chests, which each hold one loot card beside their
  crystal or potion. Within a journey they are handed out in turn (`worldLootCard`: quests take slots 0 and 1, the vault 2,
  chests 3 and up), so nothing repeats until the world's loot has all been found. Boss and mini-boss chests still offer
  three cards, now from the world's loot.
- Loot sizes: Neon Aftermath 9, Solaris 11, Sky Isles 10, Elaris 10, Vespera 6, Chronospire 3. A journey's fixed sources
  give five per world (two quests, the vault, two or three chests), so the larger worlds' loot is not all found in one
  journey; boss chests offer more of it.
- Tests: `card-variety` checks the table (all 37 enemies, one card each from its own world, none shared), the loot pools
  (own-world cards no enemy carries; every pool card is on an enemy or in the loot; quests, vault and chests get different
  cards) and a hidden chest giving its card once; `expansion` checks a chest holds the enemy's card.

## Round 379: the Chronospire's room map, locks, breakers and two bosses come from the seed

Owner: "per journey room map"; "create boss rooms, at least 2 in the world, these should be unlocked using a system of
breakers in the world and require mini boss wins acquiring loot that unlocks rooms with bosses. These should require
backtracking and moving throughout the world. This should all be planned for in the environment initial generation";
"2 new bosses, I'll get the sheets to you".

- **Room map (`chronoGraph` in `assets/chrono-gen.js`)**: a spanning tree over the 6x9 grid (mostly corridors, some
  branches), cut at two edges into three wings: the Gate wing, wing A behind it, wing B behind A. Those two edges are the
  only doors between wings. Up to seven extra doors make loops inside a wing. Levels 46-54 climb in the order of play.
  `chronoApplyGraph` writes it into the game's tables in place (`TILE_WORLD_DATA.chronospire.layout/roles`,
  `CHRONO_ROOM_DATA`, start, stops, chests, `WORLD_BOSS_ROOMS`, `NEXUS_POINTS`, `FIRST_WAYPOINT_ROOMS`, `QUIET_ROOMS`)
  and drops the room-graph caches; the live room table is configured again when the map changes under it.
- **The chain, planned at generation** (`chronoGraphSolvable` plays it from the gate and rejects any map where a key lies
  behind its own lock or the order differs):
  1. Breaker 1 (Gate wing) opens the door to wing A.
  2. The Clockwarden, deep in A, guards the first gear piece; holding it opens **Mainspring Foundry**, a dead end back in
     the Gate wing.
  3. **The Mainspring Colossus** there carries the mainspring Breaker 2 (in A) needs; Breaker 2 opens wing B.
  4. The Paradox Twin, deep in B, guards the second gear piece; holding it opens **The Hollow Hour**, a dead end back in A.
  5. **The Hollow Hour** there frees Breaker 3 (in B), which opens The Last Second, a dead end near the gate.
- **Locks (`assets/chrono-locks.js`, loads after `spot-fixes`)**: the five doors carry `requires: 'chrono:<token>'`
  (breaker1-3, loot1-2) on the live room table, answered by `hasRelic()`; each locked door says what it needs and where.
  The breakers are this world's three relay switches (Round 345), renamed Spire Breaker with the owner's off/on art and
  standing where the map planned them, so all three still open the Chrono Vault; breakers 2 and 3 are dead until the boss
  before each is beaten. A sealed or open gate (the owner's art) stands in each locked doorway. The objective line names
  the next step.
- **Two bosses** (the owner's sheets, cut with `strip_to_sheet.py --grid 2`): The Mainspring Colossus (earth; Crush and
  Barrier; winds up then unloads; twist Wind-up) and The Hollow Hour (air; Rewind and Fog; twist Stolen Hour). Each has
  its own trait, move pattern and status afflictions. Tuned in the Difficulty lab toward the 33% boss target (health factors 0.78 and 0.58 in
  `BOSS_TWIST_HP`: 512 fights each gave 42% at 0.74 and 33% at 0.58; the world's other bosses measured 25-41%).
- The Difficulty lab fights each Chronospire encounter on the map of the journey it was listed from (a new game has a
  new map), and the Colossus is met wearing the first gear piece only.
- **Saves:** `CHRONO_GEN_VERSION` 2. A save from an older map restarts its Chronospire exploration at the new gate with the
  breakers off (character, deck, gear and boss kills stay), like the Round 179 rebuild.
- Tests: `chrono-gen` adds 150 maps (wings, doors, roles, dead-end boss rooms, levels, solvable in order) and plays the
  chain in the game (each step opens exactly its door and brings the next room into reach). `chronospire`, `tile-worlds`,
  `world-relays` and `rebuilt-worlds-migrate` read the generated roles. `playtest-walk chronospire` (breakers thrown,
  bosses down): 54 rooms, 301 crossings, 54 item routes, no problems.

## Round 378: a richer Chronospire

Owner: "we need better background and more complexity in the environment, I like the road path".

- Two more grounds, laid by smooth noise over the whole world's cells so they run on from room to room
  (`chronoTerrain`): beds of steam pipes, and chasms the roads cross like bridges (a lit rim, darkness below, a shadow
  falling in; nothing stands in one, and sand never lies in one).
- Flat inlays (clock dial, sun and moon, gear spiral, hourglass) set into courts, arenas and a quarter of the squares.
- Four large set pieces (aqueduct, half-buried cogwheel, boilers, fallen tower top) join the buildings.
- The room's corners darken a little, and the last six painted rooms are kept so redrawing the world is one copy.
- `tools/prepare_chrono_gen.py` takes the new drafts (it skips drafts a folder does not hold).

## Round 377: the Chronospire is generated from the journey's seed

Owner: "procedurally generate the Chronospire (last world) on the fly with the bare minimum of assets", a new layout once per
journey. The stand-in tiles are gone from the game; `assets/chrono-gen.js` (loads after `tile-worlds`) builds the inside of
every room from `state.seed`.

- **What stays fixed:** the 6x9 room graph, names, levels, the boss and mini-boss rooms and the waypoints
  (`TILE_WORLD_DATA.chronospire.layout`), so quests, gear, saves and the Map screen keep working.
- **What is generated:** each 800x500 room is a 16x10 grid of 50px cells. A road two cells wide runs from each door to a hub
  (straight or with one bend); a door on a shared edge takes the same cells in both rooms (rows 3-5 on a side wall, columns
  5-10 top and bottom, clear of the HUD and minimap). Up to two 3x3 squares open beside the roads for objects
  (`TILE_WORLD_DATA.chronospire.plazas`, now a getter); boss rooms get an arena, dead ends a court, and the rooms the game
  drops you into at their middle (first room, waypoint rooms) have their hub there. Up to two sand drifts lie on the open
  ground. The 8px walk mask (`tileWorldBits.chronospire`) is filled from the grids, so doors, patrols, item placement and the
  vector map all work as on a painted world.
- **Drawing (`paintChronoRoom`)**: three seamless textures (floor, machinery ground, time-sand) and sixteen keyed props
  (twelve buildings, four small) from the owner's Gemini drafts, in `assets/environment/chronospire/gen/`
  (`tools/prepare_chrono_gen.py`: cross-fades the texture edges so they repeat, cuts and keys the 2x2 prop sheets, turns
  leftover green glows amber). Shapes are drawn the dual-grid way in code (each corner rounded by its neighbours) with a
  brass kerb and a drop shadow; textures run on from room to room. Buildings stand only where their whole picture is clear
  of roads and squares.
- **Seed changes:** the world is built on first use and rebuilt whenever the seed changes (new journey, loaded or imported
  save). `chronoFlushCaches()` drops the Chronospire entries of every cache that does not carry the seed. A save from an
  older layout resumes at its room's hub (`state.chronoGen`), and any fall-back position off the roads moves to the hub.
- `tests/chrono-gen.test.cjs`: three seeds, every room (doors on every exit and matching across the edge, one connected
  patch, a square, patrols and hub on the floor, no road at an edge without an exit, props clear of the floor), determinism,
  the save migration, and that a seed change in one session gives exactly the doors, patrols and objects of a fresh start.
  `tests/playtest-walk.cjs chronospire` (now tapping each door where it is): 54 rooms, 387 crossings, 63 item routes, no problems.
- Squares never open under the HUD panel or the minimap. `tests/world-mechanics.test.cjs` now checks the art path the game loads
  (it still looked for the PNGs replaced in Rounds 373-375).
- Not done yet (owner's follow-up): a richer background, and boss rooms locked behind breakers and mini-boss loot, planned
  at generation.

## Round 376: Thunderhead level 3 art

The owner's Thunderhead level 3 painting (the spiralling storm eye pouring lightning into the white-hot rod inside a full shield dome) goes in at `assets/cards/level3/thunderhead.webp`; Thunderhead is now `[0,1,2,3]`. `cards.js?v=round376`.

## Round 375: Thunderhead card art (levels 0-2)

The owner's Thunderhead paintings for levels 0, 1 and 2 (a brass lightning rod on a ruined sea terrace, its storm cloud and shield of charge growing) replace the old PNGs as 512px WebP at `assets/cards/level0-2/thunderhead.webp`, listed as `thunderhead:[0,1,2]` in `refreshedCardArt` (and the card-art test). Level 3 shows the level 2 painting until its own arrives; the old level 3 PNG is removed so the card keeps one style. `cards.js?v=round375` in `index.html` and `compendium.html`.

## Round 374: Sunstoke card art

The owner's four Sunstoke paintings (a golden brazier on a sun altar in a ruined desert temple, its fire growing until a sun-dome of light closes over it) replace the old PNGs as 512px WebP at `assets/cards/level0-3/sunstoke.webp`, listed in `refreshedCardArt` (and the card-art test). `cards.js?v=round374` in `index.html` and `compendium.html`.

## Round 373: Slipstream card art

The owner's four Slipstream paintings (a ruined sky-island archway with a glowing wind current and a feather that grows into a golden quill) replace the old PNGs as 512px WebP at `assets/cards/level0-3/slipstream.webp`, listed in `refreshedCardArt` (and the card-art test). `cards.js?v=round373` in `index.html` and `compendium.html`.

## Round 372: Spore Cloud card art

The owner's four Spore Cloud paintings (glowing mushrooms in a forest ruin, the spore cloud growing with each level) replace the old PNGs as 512px WebP at `assets/cards/level0-3/sporeCloud.webp`, listed in `refreshedCardArt` (and the card-art test). `cards.js?v=round372` in `index.html` and `compendium.html`.

## Round 371: compendium check

- Owner: "is the compendium up to date?" A browser check found it shows all 97 cards (each at its four levels, with the
  current art) and all 55 enemies, with no missing images or errors. It reads cards, art and enemy stats live from the
  game in a hidden frame, and its hand-written list of each world's enemies matches what actually spawns in all six
  worlds.
- Fixed: the Sky Isles, Elaris and Vespera blurbs said 54 rooms (they have 51), and the hidden game frame's
  `index.html?v=` tag was bumped from round236 so browsers never reuse an old copy of the game.

## Round 370: Elder Root card art (levels 0, 1 and 3)

- The owner's **Elder Root** paintings: venomous roots lashing up from the floor of an ancient forest, rising to an
  awakened elder tree with glowing eyes and gold-green sigils.
- One of the four images was a failed generation (blurry, a different style, no roots), so there is no level 2
  painting yet. `refreshedCardArt.elderRoot` is `[0, 1, 3]`, so level 2 shows the level 1 painting until it arrives. The
  old `.png` files are removed. `cards.js?v=round370`.
- `world-cards` now checks the file `cardArtPath()` actually loads for each level, instead of requiring an image named
  after every level. `card-art` and `world-cards` pass.

## Round 369: Cloudburst card art

- The owner's **Cloudburst** paintings for all four levels, in a new setting (owner: the first prompt was too similar to
  Thunderclap's plaza): healing rain over a tiered Sky Isles garden terrace, from a soft grey cloud with thin streaks to
  a towering aqua-lit storm with a rainbow. The files were ordered by strength. In `refreshedCardArt` (`.webp`; the old
  `.png` files are removed). `cards.js?v=round369`. `card-art` and `world-cards` pass.
- Every Sky Isles card now has the owner's refreshed art.

## Round 368: Thunderclap card art

- The owner's **Thunderclap** paintings for all four levels: lightning striking a bronze storm-bell on a Sky Isles
  plaza, from a single bolt with a faint shockwave to a massive branching storm with gold sigils. The files arrived out
  of order and were ordered by strength. In `refreshedCardArt` (`.webp`; the old `.png` files are removed).
  `cards.js?v=round368`. `card-art` and `world-cards` pass.

## Round 367: Updraft level 1 art

- The owner's missing **Updraft** level 1 painting: one rising card and a few aether motes in a mid-strength wind
  column. `refreshedCardArt.updraft` is now `[0, 1, 2, 3]`. `cards.js?v=round367`. `card-art` passes.

## Round 366: Updraft card art (levels 0, 2 and 3)

- The owner's **Updraft** paintings: a rising wind column over a floating Sky Isles plaza, from a gentle draught of
  feathers to a towering vortex with gold sigils and three glowing cards.
- The upload held three different images (one file was in it twice), so there is no level 1 painting yet.
  `refreshedCardArt.updraft` is `[0, 2, 3]`, so level 1 shows the level 0 painting until the owner sends one. The old
  `.png` files are removed. `cards.js?v=round366`.
- Art-only round, so `card-art` and `world-cards` were run.

## Round 365: Chronospire's Rust Wisp gets its own sheet: every enemy now has its own art

- **Rust Wisp** (Chronospire): until now it borrowed the old Data Wisp art, recoloured. The owner's detailed 2×2 grid
  shows a glowing amber clock face inside a cage of rusted, verdigris-crusted gears, with chains, springs and pendulum
  weights hanging below and rust flakes drifting off.
  - Built with `strip_to_sheet.py --grid 2 --align 3`. That mode lines the frames up on a glowing core and now also
    finds an amber core when there is no cyan.
  - `WILDLIFE_ART.rustWispArt`, `tint: 'none'`. The now-unused `dataWispOld` key is removed. `SPRITE_VERSION` is now
    '365'. The drifting flakes are listed in the sprite audit's `ALLOW`.
- No Chronospire enemy uses `CHRONO_TINT` any more: every enemy in every world has its own sheet.

## Round 364: Chronospire's Brass Sentry gets its own sheet; Featherguard card art

- **Brass Sentry** (Chronospire): until now it borrowed the old Briar Sentinel art, recoloured. The owner's detailed 2×2
  grid shows a tarnished brass clockwork knight with a ticking clock-face helmet, a clock-hand halberd, a gear-toothed
  shield and puffing steam. It is built with `strip_to_sheet.py --grid 2 --align 2`. `WILDLIFE_ART.brassSentryArt`,
  `tint: 'none'`. The now-unused `briarSentinelOld` key is removed. `SPRITE_VERSION` is now '364'. `briar-sentinel` now
  checks the Brass Sentry's own sheet.
- The owner's **Featherguard** paintings for all four levels: a dome of glowing feathers over a Sky Isles plaza that
  thickens into a radiant shield. In `refreshedCardArt` (`.webp`; the old `.png` files are removed).
  `cards.js?v=round364`.
- Only the Rust Wisp is still on borrowed art in Chronospire.

## Round 363: Chronospire's Paradox Twin gets its own sheet

- **The Paradox Twin** (Chronospire mini-boss): until now it borrowed the old Phase Shade art, recoloured. The owner's
  detailed 2×2 grid shows a knight split down the middle between two moments: polished bronze on one side, rusted and
  crumbling into sand on the other, joined by an amber-and-violet seam, with a split clock-face helmet and a long blade.
  It is built with `strip_to_sheet.py --grid 2 --align 2`. `WILDLIFE_ART.paradoxTwinArt`, `tint: 'none'`.
  `SPRITE_VERSION` is now '363'. The orbiting gears, glass and sand are listed in the sprite audit's `ALLOW`.
- Left on borrowed art in Chronospire: the Brass Sentry and the Rust Wisp.

## Round 362: Skyfall card art

- The owner's **Skyfall** paintings for all four levels: a blue skyfire bolt striking a floating Sky Isles plaza, which
  grows into a cascade of crystal spears and a shockwave. In `refreshedCardArt` (`.webp`; the old `.png` files are
  removed). `cards.js?v=round362`.
- Art-only round, so `card-art` and `world-cards` were run.

## Round 361: Chronospire's Lag Wraith gets its own sheet; Solar Lance card art

- **Lag Wraith** (Chronospire): until now it borrowed the old Phase Shade art, recoloured. The owner's detailed 2×2 grid
  shows a hooded wraith with a cracked clock face, a robe hemmed in clock numerals fraying into sand, drifting gears and
  glass, and stuttering afterimages trailing behind it. It is built with `strip_to_sheet.py --grid 2 --align 2`.
  - The see-through afterimages had picked up the green background and keyed olive, so they were recoloured to a faint
    violet echo at 60% opacity.
  - `WILDLIFE_ART.lagWraith`, `tint: 'none'`. `SPRITE_VERSION` is now '361'; `enemy-sizes.css` was regenerated (×1.22).
    The drifting bits are listed in the sprite audit's `ALLOW`.
- The owner's **Solar Lance** paintings for all four levels (a golden spear over a sunlit altar that gains spiralling
  solar flames), in `refreshedCardArt` (`.webp`; the old `.png` files are removed). `cards.js?v=round361`.
- Art-only round, so the creature, card and sprite tests were run rather than the full suite.

## Round 360: the Sun Mirror painting (no glyphs left on the map); Oasis Draught card art

- The owner's **Sun Mirror** painting, for the three switches in the Solaris breaker puzzle (`WORLD_POI_ART.elaris.sunMirror`,
  `assets/items/poi/elaris-sunMirror.webp`). It is the last map object that still showed a glyph (☀).
  - Keyed with `tools/key_object.py`. The see-through sunbeam had keyed to solid yellow-green, so it was recoloured warm
    gold at 55% opacity.
  - `world-relays` now also checks the Solaris switch and vault paintings.
- The owner's **Oasis Draught** paintings for all four levels (a teal potion on a sunlit altar that gains a gold crown
  and a swirling aura), in `refreshedCardArt` (`.webp`; the old `.png` files are removed). `cards.js?v=round360`.
- This round only swaps art, so the art, card, object-painting and world-relays tests were run rather than the full
  suite. Browser check: the mirror shows in its Solaris plaza with no errors.

## Round 359: Sand Veil and Scarab Swarm card art

- The owner's paintings for two Solaris cards at all four levels, in `refreshedCardArt` (`.webp`, 512px; the old `.png`
  files are removed):
  - **Sand Veil:** a golden veil of light across a ruined desert arch. It grows from a thin curtain to a full shimmering
    dome.
  - **Scarab Swarm:** an emerald-and-gold scarab crawling out of a tomb, with more beetles and green mist at each
    level.
- `cards.js?v=round359`. `card-art` now expects them. This round only swaps art, so `card-art` and `world-cards` were run
  rather than the full suite.

## Round 358: objects drawn where they stand, bigger, at most 10% onto the road; only waypoints and chests glow; Nano Mend and Sift art

- Owner:
  - "increase the size of objects and make sure they are not placed over buildings or other objects in the room";
  - "push every object that is in the middle of the road over to the side of the road";
  - "it should take up at most 10% of the width of the road";
  - "waypoints should have a light glow that fits the world color scheme, the other objects should not. make sure no
    object is opaque until interacted and used up";
  - "i like the chests to glow".
- **Drawn where they stand.** Round 215 halved objects with the CSS `scale` property, which also halved their centring
  shift. So every picture was drawn about 20px right of and 30–40px below its spot, which is why objects looked as if
  they stood on kerbs, roofs and props. Objects are now drawn at their real size with no scale (`layout-polish.css`),
  centred on their spot, with paintings standing on it.
- **Bigger:** 40px on screen (was 32px), 55px for the merchant and the Cardsmith.
- **Beside the road, at most 10% onto it** (`assets/organic-paths.js`):
  - Objects beside a street, in Neon Aftermath's hand-picked nooks and in Chronospire, stand off the road. A picture
    may reach onto the road by at most 10% of the road's width there (`ITEM_ROAD_SHARE`, measured with `roadWidthAt`);
    the rest stands on the verge. The nooks are 30–100px off the road with their own footpath, so they are kept as they
    were.
  - In the worlds where off the road is all buildings (Solaris, the Sky Isles, `itemsOnGround()`), and in the tile
    worlds' plaza squares, objects stand on the open ground. `itemGroundCover()` checks that the whole picture is on it
    (90%, or 55% for a plaza square, `PLAZA_COVER`, since the forest's and storm coast's clearings are only partly in the
    walk mask). A square spot is nudged up to 32px to fit (`plazaFit`).
  - On the open ground, an object hugs the edge (`ITEM_IN.ideal` 22). Points of interest keep 150px clear of patrols.
  - A first version this round stood every object on the walkable street, against the kerb. The owner's 10% rule
    replaced it; the before/after images showed the objects too far onto the road.
- **Glow:** only Nexus Waypoints and hidden chests glow (`waypointGlow`), in their world's colour (`--wp-glow`: cyan in
  Neon Aftermath, gold in Solaris, pale blue in the Sky Isles, green in Elaris, violet in Vespera, amber in
  Chronospire). A chest holding an Upgrade Crystal glows cyan. Everything else has a thin dark outline. Every object is
  solid until used, then dims.
- **Card art:** the owner's Nano Mend and Sift paintings for all four levels (`refreshedCardArt`; `cards.js?v=round358`).
- Owner (screenshot): "this waypoint is on a building". Neon Square's waypoint nook (4,5) sat in a shopfront. Neon
  Square's two nooks moved onto the pavement at the kerb: (540,150) in front of a shutter, and (215,165).
  `tools/build_room_masks.py` bakes no footpath for a kerbside nook (its base within 24px of the street), since you
  stand on the street beside it. `room-art` allows such nooks.
- **Hand-placed Neon Aftermath spots** (`assets/spot-fixes.js`, `ROOM_SPOT_FIXES`). The owner reviewed every object on
  numbered sheets ("only add objects to curbs or grass"; several rounds of "bad / move up / move onto grass"). Each of
  the 54 rooms now has one fixed spot on kerb, pavement, path or grass, which every kind of object in that room uses (a
  room holds at most one since Round 350). Each spot is nudged until the player can reach it. Patrols in those rooms keep
  150px from the object, so walking up to it never starts a fight. `tools/kerb_spots.py` (a colour-based kerb/grass
  finder) was tried first; it mistook roofs for pavement and water for grass, so the spots were picked by eye.
  **Open owner note:** "i'm not loving the randomness of their positions"; positions need more work later.
- **New enemy art (trials, all Neon Aftermath).** The owner tuned a Gemini prompt (`tools/art-refresh/creature-walk-prompt.md`):
  "highly detailed ... modern indie game ... not chibi, not cartoonish" replaced "16-bit SNES", which had made creatures
  simple and cartoonish. New 2x2-grid sheets: Phase Shade, Data Wisp (its title, panel borders and frame numbers cropped
  off), Crown Observer, Lunar Enforcer, Thorn Warden, Ember Jackal, Circuit Thornling, Briar Sentinel and Crown Sentinel
  (`*-v2`/`*-v3` in `assets/monsters/city/`). Round 356's simpler trial sheets they replace are removed. Creatures that
  borrowed the old art keep it (`phaseShadeOld`, `dataWispOld`, as `briarSentinelOld` did).
- `tools/strip_to_sheet.py`: `--align 2` lines a floating creature up on its head, horizontally only, keeping the drawn
  bob; `--align 3` lines it up on a glowing cyan core. Shifted frames get room, so nothing is clipped.
- **Card art:** the owner's Sunflare paintings for all four levels.
- Tests: `item-size` rewritten. `room-art`, `item-placement`, `neon-world`, `exploration` and `cardsmith` accept the
  hand-placed spots but still check reach, the HUD corners and patrol distance. `card-art` and the creature tests expect
  the new art. `SPRITE_VERSION` is now '358'.

## Round 357: the Tunnel Borehound redrawn from a 2×2 Gemini grid

- The owner tuned a single Gemini prompt for a four-frame walk. It is in `tools/art-refresh/creature-walk-prompt.md`:
  2×2 grid; the creature described first in two sentences; "16-bit walk cycle sprite sheet"; an animal comparison for
  the gait; directions for the near legs only; "frames 1 and 3 must look clearly different". A one-frame follow-up edit
  in the same Gemini chat fixed frame 3.
- `tools/strip_to_sheet.py` gains two options:
  - `--grid 2`: four frames in a 2×2 grid, each piece of art going to the quarter that holds its centre;
  - `--align 1`: lines the frames up on the creature's front-most point and its feet. Gemini placed the Borehound up to
    50px apart between squares, which would have made it jitter.
- **Tunnel Borehound** (`city/tunnel-borehound-v2.png`, trial; the old entry is kept as a comment). The four-frame
  source is in `src/tunnel-borehound-v2-walk4.png`. `SPRITE_VERSION` is now '357'; `enemy-sizes.css` was regenerated
  (×1.30). It passes the sprite audit. `tests/tunnel-borehound.test.cjs` now expects the new sheet.

## Round 356: four refreshed Neon Aftermath enemies, on trial

- The owner sent the first refresh drafts ("i want to see these in game and test them out before i make more"). Each is
  one 2048px image on green holding eight walk frames on a 256px grid:
  - **Ember Jackal** (`city/ember-jackal-v2.png`);
  - **Circuit Thornling** (`city/circuit-thornling-v2.png`);
  - **Briar Sentinel** (`city/briar-sentinel-v2.png`);
  - **The Crown Sentinel** (mini-boss, `city/crown-sentinel.png`). Until now it borrowed the Crown Observer's still
    picture; it was the last enemy without an animation.
- New `tools/strip_to_sheet.py` does the Round 354 steps in one go:
  - keys the green, including ground shadows drawn in dark green (the Crown Sentinel used `--lo 15 --hi 60`);
  - cuts the eight cells, giving each piece of art to the cell holding its centre, so a tail spilling into the next
    cell stays with its own frame;
  - saves the eight-frame strip to `src/`, builds the four-frame sheet from frames 1, 3, 5 and 7, and pads it.
- On trial, each creature uses its new walk everywhere, with no separate attack or hurt poses, so only the new look
  shows. The old entries are kept as comments in `assets/elaris-wildlife.js`, and the old sheets are still in place.
- The Brass Sentry (Chronospire) borrowed the Briar Sentinel's art. It keeps the old art through a new art-only key,
  `briarSentinelOld`.
- `SPRITE_VERSION` is now '356'; `enemy-sizes.css` was regenerated (the Jackal ×1.37, the others ×0.85–0.88). All pass
  `tools/sprite_audit.py`. Tests updated: `ember-jackal`, `briar-sentinel`, `circuit-thornling`, `prism-thornling`.
- Publishing note: GitHub Pages' deploy of this round timed out on GitHub's side ("Timeout reached, aborting!"), and its
  re-run stayed queued, so aethercede.com kept serving Round 355. The next merge to `main` publishes it. If a deploy fails
  like this, check the "pages build and deployment" runs under Actions.

## Round 355: map roads never jog at a room edge

- Owner: "adjust the map roads so they never have these slight misalignments ... draw the roads so they are straight in
  this situation even if you need to move the road up or down". The example was Canal Walk to Glowstep Lane in Neon
  Aftermath, where a road shifted half a lane at the seam.
- Cause: each room's hub (where its roads meet) was placed from its own streets, so two neighbours often sat a grid
  step apart and the road between them took a 45° jog.
- Now (`assets/map-terrain.js`) `mapRoadAlign()` groups rooms joined east-west and gives each group one hub height,
  and does the same for hub columns among rooms joined north-south: the snapped median of their own hubs. An edge with a
  single crossing is crossed on that line (`mapRoadRaw` keeps the old per-room computation). Edges with two crossings
  keep their own spots.
- Before, Neon Aftermath had 10 jogged roads and Solaris 1. Now every world has none, and all crossings still line
  up. `tests/map-roads.test.cjs` checks that no road has a jog. Diagonal roads still join hub to hub.

## Round 354: the Reactor Mauler walks

- The owner's eight-frame walk for Neon Aftermath's **Reactor Mauler**: a furnace-bellied brass brute with three
  smokestacks and a vent-grille face. Until now it was the only regular enemy on a single still picture, which was
  clipped at both sides (found in Round 352).
- The draft was one 2048px image on green, eight frames of about 235px each on a 256px grid. Each frame was keyed
  off green, then cut by that grid, which keeps the draft's own positions (the face vents line up within 2px).
  Frames 1, 3, 5 and 7 were enlarged about 2× into `assets/monsters/city/reactor-mauler.png` and padded. The
  eight-frame strip is kept in `assets/monsters/city/src/reactor-mauler-walk8.png`.
- `WILDLIFE_ART.forgeBeast`. `SPRITE_VERSION` is now '354'; `enemy-sizes.css` was regenerated (×0.85). It passes
  `tools/sprite_audit.py`. `tests/elaris-wildlife.test.cjs` now expects the walking sheet.
- The Crown Sentinel boss still reuses the Crown Observer's still picture.
- Fix: drawing Neon Aftermath could write to the save. The Wanted Board, the vault, a rogue's patrol and its map marker
  read the city's entry through `cityNights()`, which creates it, and `ensureQuests()`. Since Round 350 those objects
  stand in ordinary rooms, so with some seeds `save-roundtrip` saw a save change on reload. Drawing now reads through
  the read-only `cityNightsPeek()` and `state.quests`. New `tests/save-stable.test.cjs` reloads 12 seeds in three
  worlds.

## Round 353: the Clockwarden and the Chronarch get their own sheets

- The owner's eight-frame drafts for Chronospire's mini-boss and boss. Until now both borrowed other creatures' art,
  recoloured.
  - **The Clockwarden** (mini-boss) hovers: a brass clock-faced eye with an amber iris and ring, drawn from the Crown
    Observer (`assets/monsters/chronospire/clockwarden.png`, `WILDLIFE_ART.clockwardenArt`).
  - **The Chronarch** (boss) walks: a golden-canopied stag with copper flowers and an amber heart, drawn from the Bloom
    Tyrant (`chronarch.png`, `chronarchArt`, `big: true`).
- Each was built the usual way: frames 1, 3, 5 and 7, cleaned and padded. The strips are kept in `src/`. Both are
  `tint: 'none'`.
- `SPRITE_VERSION` is now '353'. Both pass `tools/sprite_audit.py`, and `enemy-sizes.css` was regenerated.

## Round 352: every enemy animation checked; two sheets cleaned; a sprite audit

- Owner: "check all enemies to make sure their animations are clean and there are no artifacts".
- I reviewed all 47 creature sheets frame by frame on dark and light backgrounds, after automated checks for specks,
  clipped edges, keying fringe, haze and frame-to-frame jumps.
- Two sheets had artifacts:
  - **Rimeglass Stag** (Vespera): flat light-grey patches of the draft's background sat between the antler tines,
    under the belly and between the legs, in every frame (Round 335 removed only the brightest blob). Removed by growing
    the transparency into smooth, unsaturated grey (keeping the textured frost fur), clearing enclosed pale patches of
    400px or more, and peeling the pale fringe three times.
  - **Drowned Heron** (Elaris): frame 2 carried two slivers of a neighbouring frame's tail at its right edge. Removed.
- Everything else is clean. The flagged bits are deliberate: the Phase Shade's glitch pixels, the Dust Devil's pebbles,
  the Cistern Warden's steam, the Mirage Ibis's pink mirage fringe and the moths' and roc's wing-beat bob.
- The city's **Reactor Mauler** still uses the old single picture, which is clipped at both sides and has no walk.
  The Crown Sentinel boss reuses the Crown Observer picture, also without a walk. Both need new art.
- New `tools/sprite_audit.py` checks every sheet for these problems, with deliberate effects listed in `ALLOW`.
  `tests/sprite-audit.test.cjs` runs it. `SPRITE_VERSION` is now '352'; `enemy-sizes.css` was regenerated.

## Round 351: enemies drawn at one size in every world

- Owner: "can you standardize enemy size across all worlds? similar in what we see in neon city would be good for all maps".
- Every creature already uses the same sprite box (bosses a bigger one). The difference was the paintings: a moth, harpy
  or drake covers far less of its frame than a sentinel or wisp. Measured as the square root of the share of the frame its
  opaque pixels cover, the Sky Isles creatures averaged 0.44, Chronospire 0.51, Solaris 0.52, Vespera 0.53 and Neon
  Aftermath 0.55.
- New `tools/enemy_sizes.py` measures every four-frame sheet and writes `assets/enemy-sizes.css`. That stylesheet scales
  each creature on the map toward the Neon Aftermath median (0.55), clamped to ×0.85–×1.45. For example the Gale Harpy is
  ×1.45, the Rain Drone ×1.09 and the Data Wisp ×0.85.
- Matching is on the sheet's URL in the sprite's style, so walk and attack poses and pair partners follow. Battle portraits
  are not touched. Re-run the tool after adding or re-cutting creature sheets.
- New `tests/enemy-sizes.test.cjs`.

## Round 350: one interactable object per room, and none in a world's first room

- Owner: "no room should have more than 1 interactable object and dont have any in the first room of any world".
- Before this round, the only rooms breaking the rule were the start rooms:
  - Neon Aftermath's Refuge held the Wanted Board and the Afterlight Vault.
  - Every other world's start room held its Round 345 puzzle vault.
- New `quietItemRooms(n)` in `assets/city-nights.js` lists the rooms nearest the start that hold nothing: no point of
  interest, chest, relic, merchant, Cardsmith, breaker or switch, and no boss.
  - The Wanted Board takes the nearest such room and the Afterlight Vault the next one.
  - In the other worlds the puzzle vault takes the nearest (`worldRelayItems`).
- The breaker-box text and the "all switches done" messages now name the vault's room instead of the start room.
- Portals back to the previous world still stand in the start rooms; they are the way in, not an object to use.
- City-nights' `poiNode` wrapper now ignores other worlds' objects. Drawing a vault outside the city no longer creates an
  empty `cityNights` save entry (caught by `save-roundtrip`, whose Vespera room is now the vault's room).
- New `tests/one-object.test.cjs` checks every room in all six worlds over four seeds.
  `city-nights` and `world-relays` tests updated.

## Round 349: the last object paintings (two waypoints, the Sunvault, the city chest, three portals) and the Cog Mauler

- The owner's paintings, keyed with `tools/key_object.py`:
  - `assets/items/poi/elaris-nexus.webp`: the Solaris Nexus Waypoint (`WORLD_POI_ART.elaris`, new).
  - `elaris-sunVault.webp`: the Solaris Sunvault.
  - `chronospire-nexus.webp`: the Chronospire Nexus Waypoint (`--clear-enclosed`).
  - `city-chest.webp`: the Neon Aftermath hidden chest. `WORLD_CHEST_ART.city`; the CSS maps it to `data-environment="neon"`.
  - `assets/environment/wilds-portal.webp` (`--keep-green` for the moss and swirl), `vespera-portal.webp`,
    `chronospire-portal.webp`: three more entries in `WORLD_PORTAL_ART`. No world uses the shared `elaris-portal.png` now.
- Only the Solaris Sun Mirror still shows a glyph (☀); its prompt is in `tools/art-refresh/object-prompts.md`.
- The **Cog Mauler** (Chronospire) walks on its own sheet, built from the owner's eight-frame draft
  (`assets/monsters/chronospire/cog-mauler.png`; the strip is in `src/`). Until now it borrowed the Reactor Mauler, recoloured.
  `SPRITE_VERSION` is now '349'.
- `tests/city-cardsmith-art.test.cjs` checks the new paintings and portals.

## Round 348: interactable objects are 25% bigger, one size in every world, and solid until used

- Owner: "all of the interactable objects are too small, lets increase size by 25% and standardize it across all maps",
  and "make sure they are not opaque at all until interacted with" (taken to mean: no see-through objects before you use them).
- Measured in the browser across all six worlds before the change: paintings drew at 26px on screen, hidden chests
  22px, relics 18px, the merchant 36px, the Cardsmith 28px, and the two Solaris puzzle objects without art yet only 10px.
- A Round 348 block at the end of `assets/layout-polish.css` (it loads last) now sets one size everywhere:
  - 32px on screen for every point of interest, chest, relic, switch and vault (25% over the 26px paintings);
  - 44px for the merchant and the Cardsmith.
  The boxes are 64px and 88px because of Round 215's half scale. Hidden crystals keep their own small size.
- Until used, every object is fully opaque:
  - Guarded relics are no longer faded or greyed (the 🔒 badge stays).
  - Glyph objects get a solid disc instead of a see-through one.
  - Used objects still dim after you interact with them.
- Verified in the browser: every object measures 32px (NPCs 44px) at opacity 1 in all six worlds.
- New `tests/item-size.test.cjs`.

## Round 347: the Wanted Board posts contracts you take as quests

- Owner: "the wanted board should have quests on it not just a notice".
- The board lists the three rogues, each with:
  - its status: contract open, on the hunt (with the room where it was last seen), or brought in;
  - its reward.
- A **Take contract** button turns a contract into a ☠ Wanted quest in the Quests screen, for example
  "Bring in Mother Static (last seen: Holo Stage)", with its reward.
- A rogue now only appears (☠ on its patrol) once its contract is taken. Catching it finishes the quest and pays as before.
- The board shows ❗ on the map while contracts are open.
- Code: `assets/city-nights.js` (`takeWantedContract`, `wantedContract`, `cityWantedFor` gated) and `assets/quests.js`
  (the `wanted` kind, `rewardText`).
- `tests/city-nights.test.cjs` checks:
  - no rogue is marked before its contract is taken;
  - each contract becomes a quest;
  - the caught rogue's contract moves to done.

## Round 346: the switches and vaults get their paintings; Chronospire's Pendulum Stag and Hourglass Heron

- The owner's paintings for eight of the ten Round 345 puzzle objects replace their glyphs, through
  `WORLD_POI_ART.<world>.<type>` (`assets/items/poi/<world>-<type>.webp`):
  - Sky Isles: a brass weather vane on a marble post on a cloud, and a chained brass-bound strongbox with a
    wind-lock dial and three pale-blue gems.
  - Elaris: a wardens' lantern on a root-wrapped post, and an old tree stump with a bark-sealed door and three
    glowing runes. Both keyed with `--keep-green`.
  - Vespera: an iron lightning rod struck by a violet bolt, and a slate strongroom with a storm-lock and three violet
    bulbs.
  - Chronospire: a bronze-and-marble standing clock with a winding key, and a bronze vault with a clock-face lock and
    gear hinges.
  - Solaris's Sun Mirror and Sunvault are still to come.
  - The paintings show in the rooms and on the map (Chromium checked).
- **Pendulum Stag** and **Hourglass Heron** (Chronospire): until now they borrowed the Elaris Blight Antler and
  Drowned Heron, recolored. They now walk on their own sheets from the owner's eight-frame drafts
  (`assets/monsters/chronospire/pendulum-stag.png` and `hourglass-heron.png`; strips in `src/`).
  `SPRITE_VERSION` is now '346'.
- `tests/world-relays.test.cjs` checks the paintings and both creature sheets.

## Round 345: the Blackout puzzle in every world; straight diagonal roads on the map

- Owner request: add Neon Aftermath's breaker-switch puzzle (Round 298) to the other worlds, customised for each.
  New `assets/world-relays.js` (after `city-nights`). In every other world, three switches stand in rooms near,
  mid-way and far from the start; setting all three opens a sealed vault in the start room:

  | World | Switches | Vault | Shards |
  |---|---|---|---|
  | Solaris | ☀ Sun Mirrors (turn the beam toward Dawnfire Gate) | 🏺 Sunvault | 70 |
  | Sky Isles | 🌀 Wind Vanes (free the jammed vanes) | 🎁 Gale Strongbox | 90 |
  | Elaris | 🏮 Spirit Lanterns (relight the wardens' lanterns) | 🌳 Heartwood Hollow | 110 |
  | Vespera | ⚡ Lightning Rods (raise the toppled rods) | ⛈ Stormlocked Strongroom | 130 |
  | Chronospire | 🕰 Stopped Clocks (wind the clocks) | ⌛ Chrono Vault | 150 |

  - The vault also gives an Upgrade Crystal and one of that world's cards (seeded), like the Afterlight Vault.
  - Placement follows the city:
    - Rooms come from the journey's seed, one near, one mid-way and one far, in rooms with nothing else in them.
      Those rooms are taken out of the point-of-interest pool.
    - Each item stands at a clear spot away from patrols, with a walkable pad.
    - The vault avoids the start room's waypoint, merchant and Cardsmith.
  - Set switches and an emptied vault count as used, so they're dimmed in the room and on the map. Their names show
    progress ("Sunvault · 1/3").
  - Progress is saved per world (`state.worldRelays`). It is only written when you use a switch or the vault; just
    drawing the world doesn't touch the save (caught by `save-roundtrip`).
  - The switches and vaults also show as small icons on the map (`mapRoomObjects`).
  - They are drawn as glyphs until painted; `object-prompts.md` section 8 has a prompt for each of the 10 objects.
- **Map diagonals (owner: "they don't quite line up"):**
  - The diagonal walkway ran hub → corner door → the other room's door → hub. The two doors sit almost side by side
    across the corner, so the road kinked, and each room tile drew its own half.
  - It is now one straight road between the two rooms' hubs, drawn once over the whole map.
- New `tests/world-relays.test.cjs`, for every world:
  - three switches, one near and one far;
  - nothing else in their rooms, and every item within reach of the path;
  - the vault is locked at first, the switches show as used, and the vault pays once.
- `tests/map-diagonals.test.cjs` now expects the straight hub-to-hub road. Checked in Chromium.

## Round 344: the Character page's stats open from a 📊 Stats button

- Owner request: make the character stats part of the Character screen a button that opens the stats.
- The Character page now shows the XP bar with a **📊 Stats** button beside it, then the talent tree.
- The stat breakdown (each stat, its total and where it comes from) and any gear rules in effect open in a pop-up
  over the page.
- ✕, Esc or a click outside the card closes just the pop-up; the Character screen stays open. The table is still
  built with the page (hidden), so everything that reads it keeps working.
- `tests/ui-clarity.test.cjs`: the stats start hidden behind the button, open on click and close with ✕. Checked in
  Chromium.

## Round 343: every world's map is redrawn as clean vector roads that line up exactly

- Owner request: redraw the city **map** (the Map screen and the minimap, not the room paintings) with vector graphics
  that mimic the road shapes, so every room lines up perfectly. Owner notes during the round:
  - main roads only;
  - straight or angled, not crooked;
  - thicker;
  - roads like the owner's example: dark asphalt, pale kerbs and a dashed white centre line;
  - small graphics where the interactable objects are, placed correctly relative to the roads.
- How the roads are built (`mapRoadNet` in `assets/map-terrain.js`):
  - Every exit crossing takes `mapSeam`'s shared meeting point on the edge, snapped to a 40px grid. Both rooms snap
    the same shared point, so they agree exactly.
  - A road runs straight in from the edge to the room's hub, with at most one 45° jog just inside the edge if it has
    to shift across.
  - Vertical roads set the hub's x and horizontal roads its y, so a T, a cross or an L reads like the room's real
    layout. A dead end stops where its street stops in the room.
  - Courtyards, footpaths and plazas are left out.
- How they're drawn (`mapRoadSvg`, `mapRoadTile`):
  - The roads are SVG path data (straight lines with rounded turns) drawn through `Path2D`.
  - Layers: a soft shadow, a pale kerb, a 64px asphalt road and a white dashed centre line.
  - A room with two roads (a straight run or a corner) is drawn as one continuous road, so its turn is rounded
    rather than notched.
  - The old traced-blob drawing is kept for Solaris and the tile worlds.
- Objects (`mapRoomObjects`, `mapObjectSpot`):
  - The room's point of interest, merchant, Cardsmith, city-night objects, unopened chest and gear relic each show as
    a small copy of their own painting.
  - Each is projected onto the nearest straight road and placed just past the kerb, on the same side as it stands in
    the room. Used objects are dimmed.
  - Tiles redraw once their images load.
- **All worlds (owner: "do this for all worlds moving forward"):**
  - Solaris, the Sky Isles, Elaris, Vespera and Chronospire use the same road map. Before, they used the old
    traced-blob drawing.
  - The diagonal walkways across their cut corners are drawn as the same asphalt road, hub to door to door to hub.
    They used to be a thin cyan line.
- Fix: the map's street-patch and seam caches (and the new road caches) are now keyed by world. Before, they were
  keyed by room only, so after travelling, a world's map could reuse the previous world's street data for the same
  room key.
- New `tests/map-roads.test.cjs`:
  - in every world, every crossing meets its neighbour at exactly the same point (136 in Neon Aftermath and
    Chronospire, 124 in each of the others);
  - every exit has a road;
  - every segment is straight or 45°.
  `map-terrain` and `map-diagonals` still pass. Checked in Chromium at fit and 156% zoom.

## Round 342: every world's merchant, three more chests, the Sky Isles portal, and Chronospire's Tick Moth

- The owner's batch of eight object paintings, plus one more:
  - **Merchants for all five worlds** (Solaris already had one), through `WORLD_POI_ART.<world>.merchant`:
    - Neon Aftermath: a hooded trader with a visor beside a patched-tarp scrap cart strung with neon.
    - Sky Isles: an aviator-scarfed trader at a striped-awning brass stall on a cloud.
    - Elaris: a mushroom-hatted peddler with a mossy lantern cart and a jar of fireflies, keyed with `--keep-green`.
    - Vespera: a sou'wester-hatted trader at a beached rowboat under a tarp.
    - Chronospire: a top-hatted clockwork peddler at a walking bronze cart hung with pocket watches.
  - **Loot chests** for Elaris (root-bound and mossy), Vespera (a barnacled sea chest with violet light) and
    Chronospire (bronze, with a clock-face lock on a marble tile). `WORLD_CHEST_ART` now covers four worlds; the city
    keeps `loot-chest.png` until its chest arrives.
  - The **Sky Isles portal**: a white marble, brass-trimmed arch on a cloud with a swirling sky portal. New
    `WORLD_PORTAL_ART` in `assets/cardsmith.js` swaps the portal image per world after each render; other worlds keep
    `elaris-portal.png`.
- **Tick Moth** (Chronospire): until now it borrowed the Elaris Storm Moth, recolored. It now flies on its own
  amber-and-cream sheet from the owner's eight-frame draft (`assets/monsters/chronospire/tick-moth.png`).
  - The draft's preview sheet shows red and green blotches by the head in a few poses. The eight frames themselves
    don't have them (checked pixel by pixel), so the game sheet, cut from the frames, is clean.
  - `SPRITE_VERSION` is now '342'.
- `object-prompts.md` gains section 7: merchants and portals per world, with prompts for the remaining three portals.
- Tests: `city-cardsmith-art` (merchants, chests, portal), `poi-art` and `cardsmith` (the city merchant's own
  painting). In Chromium each world's chest, the Sky Isles portal and the Tick Moth draw their new images, and the
  city chest and the Elaris portal are unchanged.

## Round 341: three more world waypoints, the Vespera Storm Glyph, the Sky Isles chest, and Chronospire's Gearhound

- The owner's batch of five object paintings:
  - **Nexus Waypoints** for the Sky Isles (a marble platform on a cloud with brass vanes around a pale-blue wind
    portal), Elaris (a ring of mossy standing stones round a glowing green spiral, keyed with `--keep-green`) and
    Vespera (a slate rune disc on floating black rock with three lightning rods and a violet lightning ring).
    `WORLD_POI_ART.<world>.nexus`; Neon Aftermath got its own in Round 340, and Solaris and Chronospire still use the
    shared one.
  - The **Vespera Storm Glyph** lore stone: a dark slate obelisk with a glowing violet lightning glyph, arcs crawling
    over it and rain. It was the last map object drawn as an emoji glyph. Keyed with `--clear-enclosed` (a green
    speck by its tip was kept as a "light" otherwise).
  - The **Sky Isles hidden loot chest**: a white-washed, brass-bound chest on a cloud with a wind rune, pale-blue light
    and a streaming ribbon. New `WORLD_CHEST_ART` in `assets/cardsmith.js` adds a CSS rule per world
    (`#world[data-environment="<world>"] .map-chest`); the other worlds keep `loot-chest.png` (Solaris its own).
- **Gearhound** (Chronospire): until now it borrowed the Elaris Cinder Fox, recolored. It now walks on its own sheet
  from the owner's eight-frame draft, a brown fox with amber crystal spines and a clockwork collar
  (`assets/monsters/chronospire/gearhound.png`, `WILDLIFE_ART.gearhound`, `tint:'none'`). `SPRITE_VERSION` is now
  '341'.
- `tools/art-refresh/object-prompts.md` gains section 6, a chest prompt per world.
- Tests: `city-cardsmith-art` (waypoints, glyph, chest), `cinder-fox`, `static-fox` and `solaris-roster` (the
  Gearhound's own sheet). In Chromium the Sky Isles chest draws `sky-chest.webp`, other worlds' chests are unchanged,
  and the Gearhound walks its new sheet.

## Round 340: Vespera's Tempest Colossus walks on its own sheet; the Neon Aftermath waypoint painting

- **The Tempest Colossus** (Vespera boss): until now it borrowed the old Bloom Tyrant sheet. It now walks on its own
  sheet (`assets/monsters/vespera/tempest-colossus.png`, `WILDLIFE_ART.tempestColossus`, `big:true` for the boss
  box, cycle `.8s`, `tint:'none'`):
  - The source is the owner's draft of eight 704px frames, a great storm stag of dark bark with blue-teal crystal
    leaves, violet wisteria and a cyan heart core.
  - Built like the other Vespera creatures. A pass for big near-grey enclosed patches found none in the frames used,
    and nothing shows on light or dark ground.
  - The eight-frame strip is kept in `src/`. `SPRITE_VERSION` is now '340'. The Chronarch still borrows the Bloom
    Tyrant sheet.
- The owner's **Neon Aftermath Nexus Waypoint** replaces the shared `nexus.webp` in the city. It's a rusted round
  teleport pad with a glowing cyan ring, a hologram ring of glyphs above it, cables into cracked stone and a small
  control post (`WORLD_POI_ART.city.nexus`, `assets/items/poi/city-nexus.webp`). It's the first of the six per-world
  waypoints from the Round 339 prompts; the other worlds keep the shared one for now.
- Tests: `solaris-roster` (the Colossus's own sheet), `city-cardsmith-art` (the city waypoint, others unchanged), and
  `poi-art`, which expected the city's waypoint to be the shared image.

## Round 339: the terminal in Floodgate's factory yard is reached from the left; The Arc Sentinel and Gang Toll art; waypoint prompts

- **Route fix (owner report):** in room 1,6, the terminal in the yard behind the cyan-sign factory could only be
  reached through the building.
  - The yard is a separate walkable pocket. `axis_bridges()` had joined it to the north street with a straight
    corridor cut through the factory (x 675–718, y 292–375).
  - New hand fixes in `tools/build_room_masks.py`. `BRIDGE_CUTS` removes added street inside a box (traced street is
    kept). `STREET_LINKS` adds a corridor over open ground.
  - For 1,6 the factory bridge and a filled strip on the next roof are removed. A 24px corridor runs from the left
    street along the open ground between the factory and the shipping containers into the yard.
  - Re-running the builder changed only room 1,6 (132 mask cells and its nook path). `neon-world.js?v` is bumped.
- **Route review note (owner request):** `tools/route-review.md` lists all 38 remaining automatic bridges of 300px or
  more in 18 rooms, to check one by one for the same problem. Nook footpaths and the tile worlds' item pads should get
  the same pass. New `tools/nook_view.py` draws a room with its walk mask and footpaths. CLAUDE.md points to the note.
- **The Arc Sentinel** (Vespera mini-boss): until now it borrowed the Briar Sentinel sheets, recolored. It now walks
  in its own storm armor, with a cyan visor, a lightning blade and a violet-gemmed shield, from the owner's
  eight-frame draft (`assets/monsters/vespera/arc-sentinel.png`, `WILDLIFE_ART.arcSentinelArt`). It walks on one
  sheet with no separate attack or hurt poses. `SPRITE_VERSION` is now '339'.
- The owner's **Gang Toll** replaces the shared "?" pedestal for that Neon Aftermath night event. It's a barricade of
  tyres, crates and rusty corrugated metal with a magenta spray-painted skull, barbed wire, a toll mug and a burning
  barrel (`events/toll.webp`, keyed with `--clear-enclosed` for the wire coils). All 24 events now have paintings.
  The only map object still drawn as a glyph is the Vespera Storm Glyph.
- **Waypoint prompts (owner request):** `tools/art-refresh/object-prompts.md` section 5 has one Nexus Waypoint
  prompt per world, to replace the shared `nexus.webp`.
- Tests: `briar-sentinel` (the Arc Sentinel's own sheet), `event-art` (toll).

## Round 338: Vespera's Thunder Mauler walks on its own sheet; the Glitched Billboard painting

- **Thunder Mauler** (Vespera): until now it borrowed the Neon Aftermath Reactor Mauler sheet, recolored. It now
  has its own four-frame walk (`assets/monsters/vespera/thunder-mauler.png`, `WILDLIFE_ART.thunderMauler`, cycle
  `.8s`, `tint:'none'`):
  - The source is the owner's draft of eight 704px frames, an armored quadruped with a violet storm reactor and
    cyan vents.
  - The draft noted a light matte fringe. Six passes peel light, unsaturated pixels off the silhouette's edge.
    Enclosed near-white matte patches of 250px or more are cleared too, unless they sit inside the saturated violet
    core (a first try without that check punched holes in the core's sparkles).
  - The eight-frame strip is kept in `src/`. `SPRITE_VERSION` is now '338'.
- The owner's **Glitched Billboard** replaces the shared "?" pedestal for that Neon Aftermath night event. It's a
  rusty two-post billboard with a cracked screen of scrambled magenta and cyan blocks, hanging cables and a junction
  box with a blinking light, over wet pavement (`events/billboard.webp`).
- Left on the map: the Gang Toll event and the Vespera Storm Glyph.
- Tests: `forest-anim` (mauler sheet), `event-art` (billboard).

## Round 337: the Drone Racers get their painting

- The owner's **Drone Racers** replace the shared "?" pedestal for that Neon Aftermath night event: two taped-together
  scrap racing drones with cyan and magenta lights over a chalked checkered start line on cracked wet asphalt, with
  traffic cones, a crate holding a controller and a pipe trophy, and loose cables (`events/racer.webp`).
- Keyed with `--clear-enclosed`, so the background inside the rotor rings clears.
- `tests/event-art.test.cjs` covers it. Left on the map: the Glitched Billboard and Gang Toll events, and the
  Vespera Storm Glyph.

## Round 336: Vespera's Arc Wisp glides on its own sheet; the Arcade Cabinet painting; an audit of all map art

- **Arc Wisp** (Vespera): until now it borrowed the Neon Aftermath Data Wisp sheet. It now has its own four-frame
  glide (`assets/monsters/vespera/arc-wisp.png`, `WILDLIFE_ART.arcWisp`, cycle `.8s`, `tint:'none'`):
  - The source is the owner's draft of eight 704px frames, a blue-white core ringed by bronze arc plates in a violet
    storm flame with cyan data glyphs.
  - Built like the other Vespera creatures. The eight-frame strip is kept in `src/`.
  - `SPRITE_VERSION` is now '336'.
- The owner's **Arcade Cabinet** replaces the shared "?" pedestal for that Neon Aftermath night event. It's a
  battered cabinet with a magenta spaceship screen under a dripping scrap awning, with peeling stickers, glowing coin
  slots and a puddle reflecting the screen (`events/arcade.webp`).
- **Audit (owner request):** a Chromium pass rendered every room of all six worlds and recorded each interactable
  and how it is drawn. Results are in `tools/art-refresh/object-prompts.md` section 4. Still missing:
  - the Vespera Storm Glyph lore stone;
  - three city events (Drone Racers, Glitched Billboard, Gang Toll).
  - Every gear relic image loads.
  - The chest, merchant and portal are shared on purpose (optional variants).
- The audit also lists the 14 enemies, bosses included, that still borrow another creature's sheet, mostly recolored
  for Chronospire. The Elaris mini-bosses The Tidebound Warden and The Gale Sovereign use the Drowned Heron and Storm
  Moth sheets unchanged.
- Tests: `forest-anim` (wisp sheet), `event-art` (arcade).

## Round 335: Vespera's Rimeglass Stag walks on its own sheet; the Afterlight Vault painting

- **Rimeglass Stag** (Vespera): until now it borrowed the Elaris Blight Antler sheet. It now has its own four-frame
  walk (`assets/monsters/vespera/rimeglass-stag.png`, `WILDLIFE_ART.rimeglassStag`, cycle `.8s`, `tint:'none'`):
  - The source is the owner's draft of eight 704px frames, a frost-furred stag with icicled antlers and blue-violet
    crystals along its back.
  - Each frame had a pale grey blob of leftover background between the antlers and the neck. It was removed as
    near-white, unsaturated patches of 1500px or more (minimum channel over 200), grown 3px into similar pixels.
    A looser first try also cut into the frosted fur along the back, so the threshold sits above the fur's
    brightness. A faint frost haze stays around the icicles.
  - Then built like the other Vespera creatures. The eight-frame strip is kept in `src/`.
  - `SPRITE_VERSION` is now '335'.
- The owner's **Afterlight Vault** (Neon Aftermath, Round 298) replaces its 🔒/🔓 glyph. It's a round riveted steel
  vault door with a spoked wheel in a cracked concrete wall, with cyan light leaking from its seam, a keypad with a
  red light, and rubble and cables at its base (`WORLD_POI_ART.city.vault`, `assets/items/poi/city-vault.webp`).
  All three Round 298 city-night objects now have paintings.
- Tests: `forest-anim` (stag sheet) and `city-cardsmith-art` (vault).

## Round 334: Vespera's Ion Shade glides on its own sheet; the Breaker Box painting

- **Ion Shade** (Vespera): until now it borrowed the Neon Aftermath Phase Shade sheet. It now has its own four-frame
  glide (`assets/monsters/vespera/ion-shade.png`, `WILDLIFE_ART.ionShade`, cycle `.8s`, `tint:'none'`):
  - The source is the owner's draft of eight 704px frames, a hooded storm wraith with a violet slit of a face,
    lightning veins and a frayed cyan cloak.
  - Built like the Tempest Moth and Brinewing Heron. The eight-frame strip is kept in `src/`.
  - `SPRITE_VERSION` is now '334'.
- The owner's **Breaker Box** (Neon Aftermath, Round 298) replaces the ⚡ glyph at the city's three Blackout
  breakers. It's a rusty grey cabinet on a concrete post with hazard stripes, its door open on a red lever and a
  sparking fuse bank, with an amber warning light and cables into cracked pavement
  (`WORLD_POI_ART.city.breaker`, `assets/items/poi/city-breaker.webp`). Breakers already switched on show it greyed,
  like any used object.
  - Keyed with `--warm-olive`, so the warning light's halo is amber, not olive.
- Tests: `forest-anim` (shade sheet) and `city-cardsmith-art` (Breaker Box; the Vault keeps its glyph for now).

## Round 333: Vespera's Brinewing Heron walks on its own sheet; the Echoing Corridor and Wanted Board paintings

- **Brinewing Heron** (Vespera): until now it borrowed the Elaris Drowned Heron sheet. It now has its own four-frame
  walk (`assets/monsters/vespera/brinewing-heron.png`, `WILDLIFE_ART.brinewingHeron`, cycle `.8s`, `tint:'none'`):
  - The source is the owner's draft of eight 704px frames, a storm-coast heron with crystal shoulders and
    drip-tipped plumage.
  - Built like the Tempest Moth: haze under alpha 16 and specks dropped, frames 1, 3, 5 and 7 in one shared window,
    gutters padded. The eight-frame strip is kept in `src/`.
  - `SPRITE_VERSION` is now '333'.
- The owner's **Echoing Corridor** replaces the shared "?" pedestal for that Chronospire event. It's a white marble
  arch with a clock keystone and a golden swirl inside, with four fading copies of the arch behind it
  (`events/echoes.webp`). All 20 events from the Round 290 list now have paintings.
  - The see-through echoes were painted over the green and keyed to olive.
  - New `tools/key_object.py` option `--warm-olive` shifts olive-coloured pixels to warm amber at the same
    brightness. The echoes now fade in amber as the prompt intended, and the rest of the painting is untouched.
  - Keyed with `--clear-enclosed --warm-olive`.
- The owner's **Wanted Board** (Neon Aftermath, Round 298) replaces its 📋 glyph. It's a scrap-metal board on rusty
  legs under a dented awning with a red neon strip, three wanted posters with red X stamps, and a puddle reflecting
  the neon (`WORLD_POI_ART.city.wantedBoard`, `assets/items/poi/city-wanted-board.webp`).
- `tools/art-refresh/object-prompts.md` gains a section for the Round 298 city-night objects, which were made after
  the Round 290 list: the Breaker Box, Afterlight Vault and four city events still need paintings.
- Tests: `forest-anim` (heron sheet), `event-art` (echoes) and `city-cardsmith-art` (Wanted Board; the Vault keeps
  its glyph for now).

## Round 332: Vespera's Tempest Moth flies on its own sheet; the Giant Hourglass painting

- **Tempest Moth** (Vespera): until now it borrowed the Elaris Storm Moth sheet, recolored. It now has its own
  four-frame flight (`assets/monsters/vespera/tempest-moth.png`, `WILDLIFE_ART.tempestMoth`, cycle `.8s`,
  `tint:'none'`):
  - The source is a draft of eight transparent 480px frames drawn from the Storm Moth. The full eight-frame sheet is
    kept in `src/tempest-moth-flight8.png`.
  - Cleaned before cutting: haze under alpha 16 and stray specks under 200px dropped.
  - Built like the other eight-frame creatures: frames 1, 3, 5 and 7 in one shared window, then
    `tools/pad_sprite_frames.py`. That also handles the draft's note that the lowest wing pose's tail comes close to
    the image edge.
  - `SPRITE_VERSION` is now '332'.
- The owner's **Giant Hourglass** replaces the shared "?" pedestal for that Chronospire event. It's a tall
  hourglass in a twisted bronze frame with gear-shaped caps on a marble base, with glowing golden sand swirling
  upward (`assets/items/poi/events/sandglass.webp`):
  - Keyed with `tools/key_object.py ... 20 110 --clear-enclosed`.
  - The glass panels beside the bulbs had a yellow-green glow over the green background. The usual fade left them
    olive; the lower fade makes them see-through glass with a golden edge.
- `tests/forest-anim.test.cjs` now expects the moth's own sheet; `tests/event-art.test.cjs` covers the hourglass.

## Round 331: the Paradox Pool gets its painting

- The owner's **Paradox Pool** replaces the shared "?" pedestal for that Chronospire event: a round marble-and-bronze
  pool ringed with clockwork gears. Its dark water swirls into a clock face with glowing amber hands and marks, and
  small gears and sparks float above it (`assets/items/poi/events/paradoxPool.webp`; the original is in
  `events/src/`).
- Keyed with `tools/key_object.py ... 30 130 --clear-enclosed`:
  - The painting's rising mist is a thin green-tinted haze, and the usual fade left it as an olive smudge.
  - The lower fade turns it into a faint warm haze.
  - `--clear-enclosed` clears the mist-tinted green trapped inside the floating gears.
- CLAUDE.md's note on map-object keying is brought up to date (it still said Rounds 307–324) and mentions
  `--clear-enclosed`.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 330: the Clockmaker's Bench gets its painting

- The owner's **Clockmaker's Bench** replaces the shared "?" pedestal for that Chronospire event: a bronze-cornered
  wooden workbench with drawers, covered in gears, springs, screws and fine tools around a glowing open pocket
  watch. A brass magnifying lamp on a jointed arm lights it warm gold, with a stool and dropped gears on the plank
  floor (`assets/items/poi/events/clockmaker.webp`; the original is in `events/src/`).
- Keyed with plain `tools/key_object.py`.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 329: the Echoing Prism gets its painting

- The owner's **Echoing Prism** replaces the shared "?" pedestal for that Vespera event. A tall six-sided crystal
  with rainbow light bands stands on wet black rock and slate, beside a pale, ghostly copy of itself, with prismatic
  sparkles (`assets/items/poi/events/prism.webp`; the original is in `events/src/`). All four Vespera events now have
  paintings.
- Keyed with plain `tools/key_object.py`. The ghostly copy keys to a pale see-through lavender.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 328: the Glass Scavenger gets its painting

- The owner's **Glass Scavenger** replaces the shared "?" pedestal for that Vespera event. A hooded scavenger in a
  rain-soaked storm coat and violet-glinting goggles stands by a wooden handcart heaped with glass shards and glowing
  crystals, with sacks, rope and a lantern, on wet rock and sand (`assets/items/poi/events/scavenger.webp`; the
  original is in `events/src/`).
- Keyed with plain `tools/key_object.py`. The crystals' green-tinted glow turns a soft teal.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 327: the Humming Conduit gets its painting

- The owner's **Humming Conduit** replaces the shared "?" pedestal for that Vespera event: a rusted iron pipe with a
  bolted flange and frayed cable, jutting from wet black rock, with violet electricity arcing out of a crack over a
  glowing violet puddle (`assets/items/poi/events/conduit.webp`; the original is in `events/src/`).
- Keyed with plain `tools/key_object.py`.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.
- Test fix: `tests/bounty-plan.test.cjs` failed once with 48 XP where it expected 8. A Round 298 Wanted rogue had
  landed on the tested patrol and paid its own XP on the win. It now clears `b.wanted` before the win, like
  `pacing` and `round76`.

## Round 326: one font and one size for all text in the world

- Owner request: all text in the world view is the same style and size, about 10% smaller than the old enemy
  labels. Menus and the battle screen are left as they were.
- Before, the world view mixed Georgia, system-ui and monospace at eight sizes from 8 to 18px:
  - Georgia: room title, top-bar buttons, potion button.
  - system-ui: HUD, minimap, enemy labels.
  - monospace: door signs, district signs, street names.
  - Labels on the map also scaled with the map's fit-to-screen zoom, and enemy labels sat in a node drawn at 0.8.
- Now everything uses system-ui semibold at one on-screen size. That covers the map, the HUD, the minimap, the
  top-bar buttons, the hint line, toasts and the item-name pop-ups:
  - The size is 90% of the old enemy label (9px × 0.8 node scale × the map's scale, so 6.48px × the map scale), with
    an 8px floor on small screens. That's about 9.7px at 1280 wide, 13.2px at 1920 and 8px on a phone.
  - `assets/world-font.js` measures each map label's real drawn scale after every render and on resize. It sets a
    per-element `--wf` and a page-wide `--wtext`; the rules are at the end of `layout-polish.css`.
  - Emoji glyphs and the touch d-pad arrows are icons, so they keep their size.
- New `tests/world-font.test.cjs`. In Chromium, every text element in the world view measures within 0.3px of the
  target at 1280, 1920 and 390 wide.

## Round 325: quieter interactable objects; their names pop up on interaction; the Storm Shelter painting

- Owner request: interactable objects glow less, lose the text under them, and show their name when you interact.
  New `assets/item-names.js` (loaded after `ui-clarity`):
  - No name labels under points of interest, the merchant, Nexus Waypoints or relics. Enemy labels (level, bounty,
    Wanted) are unchanged.
  - A softer glow. The pulse on painted objects, chests and relics peaked at 12px + 22px; it now peaks at 7px and is
    fainter (`itemGlowSoft`). It needs its own name: `layout-polish.css` loads later and would win a same-named
    `@keyframes`. The merchant's and Cardsmiths' halos and the ring around glyph-drawn objects are toned down too.
  - When you open a point of interest (`openPOI`) or take a relic (`collectRelic`), the nearest object's name pops up
    above it in a small dark tag for about 2.5 seconds (`showItemName`). Chests already announce themselves with a
    toast.
- The owner's **Storm Shelter** replaces the shared "?" pedestal for that Vespera event. It's a rain-streaked glass
  dome with an iron frame on wet black rock, warm lamplight inside on lockers and a bedroll, and violet sparks on the
  frame (`assets/items/poi/events/shelter.webp`). The green showing through the upper glass keys to clear tinted
  glass.
- New `tests/item-names.test.cjs`; `tests/event-art.test.cjs` covers the shelter. In Chromium the label is gone, the
  glow is softer, and opening the Data Terminal pops "Data Terminal" above it.

## Round 324: the Starwell gets its painting

- The owner's **Starwell** replaces the shared "?" pedestal for that Sky Isles event: a round marble pool with gold
  and silver rims on a floating rock wrapped in cloud. Its water shows a midnight sky with stars and a violet nebula,
  and star motes rise from it (`assets/items/poi/events/starwell.webp`; the original is in `events/src/`). All four
  Sky Isles events now have paintings.
- Keyed with plain `tools/key_object.py`.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 323: the Singing Chimes get their painting

- The owner's **Singing Chimes** replace the shared "?" pedestal for that Sky Isles event: a bleached-white dead tree
  on a cloud-wrapped rock, every branch hung with glowing pale-blue glass chimes, with swirls of wind and sparkles
  drifting off to one side (`assets/items/poi/events/chimes.webp`; the original is in `events/src/`).
- New `tools/key_object.py` flag `--clear-enclosed`:
  - The wind swirls trap pockets of background tinted by the chimes' glow. Their median colour (60–75 from the
    background) passed the keep-enclosed-green rule, so they showed as bright-green patches.
  - The vending machine's display light (84) is too close in colour for a threshold to separate them, so this flag
    turns the rule off for paintings like this one.
  - Keyed with `--clear-enclosed`. The vending machine re-keys byte for byte the same.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 322: the Updraft Well and the Abandoned Aerie get their paintings

- Two Sky Isles events get the owner's paintings in place of the shared "?" pedestal (`assets/items/poi/events/`;
  originals in `events/src/`):
  - **Updraft Well**: a round marble well with brass bands and wind runes on a floating rock in clouds. Streams of
    golden air rise from it, carrying feathers, autumn leaves and sparks.
  - **Abandoned Aerie**: a huge twig nest ringed with blue-white feathers on a grey rock ledge over clouds. Inside are a
    glowing brass lantern, a satchel, a rolled map and gold coins.
- Both keyed with plain `tools/key_object.py` (no real greens in either). The well's rising air is painted an
  olive-gold. A one-off test that separated each wisp's own colour from the green behind it gave the same result, so
  the colour is the painting's and the standard keying stays.
- Checked over four grounds; `tests/event-art.test.cjs` covers both.

## Round 321: the Strangling Vines get their painting

- The owner's **Strangling Vines** replace the shared "?" pedestal for that forest event: a leather satchel half
  swallowed by thorny purple-black vines with dark-red berries, its flap pried open on spilling gold coins and a golden
  pendant, on a patch of mossy forest floor with dead leaves and a broken arrow (`assets/items/poi/events/vines.webp`;
  the original is in `events/src/`). All four forest events (also used in Solaris) now have paintings.
- Keyed with `tools/key_object.py ... 80 145 --keep-green`. The gaps between the vines are background-coloured, so
  they clear.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 320: the Glowing Seedpod gets its painting

- The owner's **Glowing Seedpod** replaces the shared "?" pedestal for that forest event. It's a ribbed, lantern-like
  pod glowing amber, with seeds showing through, hanging from a curling stem over broad leaves, moss and roots, with
  golden spores drifting up (`assets/items/poi/events/seedpod.webp`; the original is in `events/src/`).
- The pod's glow spills over the green background as a yellow-green halo, which is as green as the real leaves:
  - The full despill turned the halo gold but the leaves olive.
  - `--keep-green` kept the leaves but left a lime ring.
- New `tools/key_object.py` option `--despill-circle=x,y,r` (with `--keep-green`, in source pixels) applies the full
  despill inside a circle around the glow, blending back over its outer fifth. Here it was `40 150 --keep-green
  --despill-circle=1124,905,400`, giving a golden halo with green leaves. The spring and ranger re-key byte for byte
  the same.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 319: the Wounded Ranger gets her painting

- The owner's **Wounded Ranger** replaces the shared "?" pedestal for that forest event. She is a hooded ranger in a
  green cloak with her arm in a sling, resting against the trees on a round mossy clearing ringed by roots. Her bow
  and quiver lean beside her, with a stone-ringed campfire, her pack and waterskin, mushrooms and fireflies around
  (`assets/items/poi/events/ranger.webp`; the original is in `events/src/`).
- The owner replaced a first version, whose tree trunk ran off the top of the image, with this one, which fits the
  frame.
- Keyed with `tools/key_object.py ... 80 145 --keep-green`, so the foliage, cloak and moss keep their greens.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 318: the Moonlit Spring gets its painting

- The owner's **Moonlit Spring** replaces the shared "?" pedestal for that forest event. It's a deep blue pool with
  moonlight on the water, three lily pads (one with a white flower) and drifting motes of light, ringed by mossy
  roots, grey stones and ferns (`assets/items/poi/events/spring.webp`; the original is in `events/src/`). Solaris
  borrows the forest events, so it shows there too.
- `tools/key_object.py` changes:
  - New `--keep-green` option for art with real greens (moss, leaves, lily pads). It despills only the see-through
    edge, as in Round 311, instead of capping green everywhere, which would turn them grey. Used here with the fade
    at 80–145.
  - The keep-enclosed-green rule now judges each patch by its median colour and needs at least 200px, with the
    median more than 60 from the background. Thin slivers of background between roots and ferns, darkened by
    blended edges, now clear instead of showing as bright green flecks. The vending machine's display light is
    still kept (924px, 83 away), and that painting re-keys byte for byte the same.
  - The Lost Courier was re-keyed with the current tool. It loses a 40px speck by its holographic tag; no visible
    change.
- Checked over four grounds; `tests/event-art.test.cjs` covers it, Solaris included.

## Round 317: the Lost Courier gets its painting

- The owner's **Lost Courier** replaces the shared "?" pedestal for that Neon Aftermath event: a crashed four-rotor
  delivery drone with a red eye and a smoking bent rotor, beside a parcel sealed with glowing cyan tape under a
  holographic shipping tag, on a slab of cracked asphalt with screws, wires and a snapped antenna
  (`assets/items/poi/events/courier.webp`; the original is in `events/src/`). All four Neon Aftermath events now have
  paintings.
- `tools/key_object.py` fix: the drone's rotor rings enclose patches of background. Round 316's rule (keep green
  that the background can't reach) would have filled them in. Now a patch stays opaque only when its average colour
  is more than 40 away from the background's. The rotor holes are within 12, so they clear; the vending machine's
  display light is 84 away, so it stays, and that painting re-keys byte for byte the same.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 316: the Busted Vending Machine gets its painting; the keying script joins the repo

- The owner's **Busted Vending Machine** replaces the shared "?" pedestal for that Neon Aftermath event. It's a dented,
  graffiti-covered machine with pink and cyan neon trim and cracked glass over red and blue potions. One bottle hangs
  out of the slot, a coin slot sparks, and coins and a crushed can lie on its cracked curb
  (`assets/items/poi/events/vending.webp`; the original is in `events/src/`).
- The keyer used for Rounds 307–316 now lives in the repo as `tools/key_object.py`. It:
  - fades out greenness;
  - caps green at the larger of red and blue (despill);
  - trims and scales to 256px;
  - writes a preview over four grounds.
- New in the keyer: green patches the background can't reach stay opaque in their own colour. That keeps the
  machine's small green display light from being punched out.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 315: the Street Medic gets its painting

- The owner's **Street Medic** replaces the shared "?" pedestal for that Neon Aftermath event: a burned-out kiosk with
  a glowing teal cross sign, a patched awning, a folding cot, potions and first-aid kits on a crate, and a hanging
  lantern (`EVENT_ART` in `assets/cardsmith.js`, `assets/items/poi/events/medic.webp`; the original is in `events/src/`).
- Keyed with green capped at the larger of red and blue (as in Round 312). The fade also starts lower than usual
  (30–110) so the lantern's half-green glow turns see-through instead of an olive disc.
- Checked over four grounds; `tests/event-art.test.cjs` covers it.

## Round 314: events get their own paintings, starting with the Abandoned Terminal

- Every event used to share one "?" pedestal (`event.webp`). Events can now have a painting each:
  - The paintings live in `assets/items/poi/events/<id>.webp`, with originals in `events/src/`.
  - `EVENT_ART` in `assets/cardsmith.js` lists the event ids that have one.
  - The painting follows the event, not the world, so Solaris's forest events will pick theirs up too.
  - Events without one keep `event.webp`.
- First one, from the owner: the **Abandoned Terminal** (Neon Aftermath). It's a cracked CRT on a rusty stand with a
  red padlock on screen, sparking wires, a dangling keyboard, a toppled stool and pink and cyan rim light.
- Keyed like Round 312 (green capped at the larger of red and blue everywhere).
- Checked over four grounds. In Chromium the map node draws it.
- New `tests/event-art.test.cjs` checks that:
  - the terminal uses its painting in any world;
  - other events and the city lore terminal are unchanged;
  - every listed event is a real event with a WebP image.

## Round 313: the Vespera Cardsmith gets its painting

- The owner's **storm-pier forge** replaces the ⚒ glyph at Vespera's Cardsmith: a weathered pier with barnacled posts,
  a torn dark tarp, a trident lightning rod sending a violet bolt into a wet slate-blue anvil, three glowing violet
  cards, a coil of rope and a lantern (`WORLD_POI_ART.vespera.cardsmith`, `assets/items/poi/vespera-cardsmith.webp`;
  the original is kept in `src/`).
- Keyed like Round 312 (green capped at the larger of red and blue everywhere, since nothing in it is green).
- Checked over four grounds and decoded in Chromium; `tests/city-cardsmith-art.test.cjs` covers it.
- Every world's Cardsmith now has a painting. The Vespera Storm Glyph is the last lore stone still drawn as a glyph.

## Round 312: the Chronospire Cardsmith gets its painting

- The owner's **clockwork forge** replaces the ⚒ glyph at Chronospire's Cardsmith: a bronze furnace with gears and a
  pendulum, an anvil with a clock face, glowing amber cards and cogs orbiting in a ring of golden sand, and an
  hourglass, all on a marble-and-bronze gear platform (`WORLD_POI_ART.chronospire.cardsmith`,
  `assets/items/poi/chronospire-cardsmith.webp`; the original is kept in `src/`).
- Keyed as usual (greenness fading between 90 and 170). The sand ring's glow had picked up the green background and
  looked lime over light ground, so green is now capped at the larger of red and blue across the whole painting
  (nothing in it is meant to be green). The ring reads gold, and the teal patina stays.
- Checked over four grounds and decoded in Chromium; `tests/city-cardsmith-art.test.cjs` covers it.
- Cardsmiths with paintings: every world but Vespera.

## Round 311: the Elaris Elder Stone and the Chronospire inscription get their paintings

- Two more lore stones from the owner replace their glyphs:
  - Elaris: the **Elder Stone**, a grey standing stone with a moss cap, glowing teal spiral and leaf runes, pale roots,
    ferns, blue mushrooms and fireflies (`WORLD_POI_ART.wilds.lore`, `assets/items/poi/wilds-lore.webp`).
  - Chronospire: the **Chrono Inscription**, a bronze plaque with a clock face and amber runes on a fluted marble
    pedestal with gears, under a floating hourglass and drifting sand (`WORLD_POI_ART.chronospire.lore`,
    `assets/items/poi/chronospire-lore.webp`).
  - The originals are kept in `src/`.
- Both backgrounds were a slightly darker green than before (greenness about 165), so they were keyed with the fade
  between 80 and 145 instead of 90 and 170. The olive moss, ferns and teal runes keep their colour.
- A re-sent copy of the Sky Isles Wind Chime was the same painting as Round 310's, so it was not swapped.
- Checked over four grounds and decoded in Chromium; `tests/city-cardsmith-art.test.cjs` covers both.
- Lore stones with paintings: every world but Vespera (its Storm Glyph is next).

## Round 310: the Sky Isles Wind Chimes get their painting

- The owner generated the Sky Isles lore stone, the **Wind Chime**: a white marble post on a cloud, with a brass arm
  hung with glass and brass chimes, teal runes, and ribbons and a feather streaming in the wind. It replaces the ☁
  glyph at the world's five lore spots (`WORLD_POI_ART.sky.lore`, `assets/items/poi/sky-lore.webp`; the original is
  kept in `src/`).
- Keyed like Rounds 307–309 (greenness fading between 90 and 170, then despill). The keying step is now a reusable
  script for the next objects. The see-through glass chimes keep a light teal glass look.
- Checked over dark, light, sky-blue and forest grounds, and in Chromium on the map, where it is drawn at the usual
  lore-stone size. `tests/city-cardsmith-art.test.cjs` also checks it.
- Lore stones with paintings: Neon Aftermath, Solaris and the Sky Isles. Elaris, Vespera and Chronospire still use
  their glyphs.

## Round 309: the Sky Isles Cardsmith gets its painting

- The owner generated the Sky Isles Cardsmith: a floating marble-and-brass platform on a cloud, with a sail-cloth
  awning, a glowing silver anvil, a windmill-topped brass forge with a cyan flame, cards and feathers drifting in an
  updraft, and a potted fern. It replaces the ⚒ glyph in that world (`WORLD_POI_ART.sky`,
  `assets/items/poi/sky-cardsmith.webp`; the original is kept in `src/`).
- It is keyed the same way as Round 308: greenness fading between 90 and 170, then despill. The white clouds and the
  open space under the awning come out clean. Checked over dark, light and sky-blue grounds.
- `tests/city-cardsmith-art.test.cjs` also checks the Sky Isles. Vespera now stands in as the "still a glyph" world.
  Checked in Chromium on the map.
- Cardsmiths with paintings are now in Neon Aftermath, Solaris, the Sky Isles and Elaris. Vespera and Chronospire
  still use the glyph.

## Round 308: the Elaris Cardsmith gets its painting

- The owner generated the Elaris (forest) Cardsmith: a mossy tree-stump forge with a root-wrapped anvil, a stone fire
  pit with green flame, glowing cards hanging from a vine, a lantern and blue mushrooms. It replaces the ⚒ glyph in
  that world (`WORLD_POI_ART.wilds`, `assets/items/poi/wilds-cardsmith.webp`; the original is kept in `src/`).
- Keying a green-heavy painting on a green background: the art's own greens all have a "greenness" (green minus the
  larger of red and blue) of 70 or less, while the background and its blends sit at 148 or more.
  - Alpha fades between 90 and 170. This also clears the enclosed pockets between the cards and the roots, which a
    flood from the edges missed.
  - The lantern's glow was painted over the green as a lime ring. It is faded to a soft glow: bright, low-blue, lime
    pixels touching the keyed area.
  - Partly clear pixels are despilled.
  - The image was checked over dark, light and forest-green grounds.
- `tests/city-cardsmith-art.test.cjs` also checks the Elaris Cardsmith. Checked in Chromium on the map.

## Round 307: the Neon Aftermath Cardsmith gets its painting

- The owner generated the Neon Aftermath Cardsmith from the Round 290 prompt list
  (`tools/art-refresh/object-prompts.md`): a scrap-metal kiosk with a neon anvil-and-hammer sign, a cyan plasma
  forge, a glowing anvil and a fan of holographic cards. Until now this world's Cardsmith was a ⚒ glyph in a circle.
- The 2000px JPEG on bright green is keyed out softly by how much green exceeds red and blue. The green spill on the
  edges is pulled down to the larger of red and blue, so there is no green fringe on dark or light ground. It is
  trimmed and scaled to 256px tall: `assets/items/poi/city-cardsmith.webp`, with the original in
  `assets/items/poi/src/`.
- New `WORLD_POI_ART` table in `cardsmith.js`: per-world object art, one entry per world and type. City → Cardsmith is
  the first entry; the other worlds' Cardsmiths and lore stones join with one line each as their paintings arrive.
  It is drawn at the existing 56px Cardsmith sprite size.
- New `tests/city-cardsmith-art.test.cjs`:
  - the city Cardsmith uses the painting;
  - the merchant is unchanged;
  - Solaris keeps its own art;
  - the Sky Isles still has the glyph.

  Checked in Chromium on the map.

## Round 306: Vespera's Prism Thornling gets its own art

- The owner sent an eight-frame walk for Vespera's Prism Thornling (`vespThorn`): a crab-legged thornling whose stalks end
  in violet prism crystals. Until now it borrowed Neon Aftermath's Circuit Thornling, recolored with the Vespera tint.
- Like the Static Fox (Round 305), it gets its own sheet: `assets/monsters/vespera/prism-thornling.png`, with the source
  strip in `src/prism-thornling-walk8.png`.
- The source frames had the same grey background haze as the Blight Antler (Round 304). It is removed with the same
  two passes before cutting; the crystals' highlights are untouched. Frames 1, 3, 5 and 7 are then cut with one shared
  window and padded.
- New art key `prismThornling` (.8s). `vespThorn` now uses it with `tint: 'none'`. The Circuit Thornling keeps its own
  sheet.
- `SPRITE_VERSION` 306. New `tests/prism-thornling.test.cjs`. `circuit-thornling` now expects the Prism Thornling's own
  sheet. Checked in Chromium on the map and in battle (untinted).

## Round 305: Vespera's Static Fox gets its own art

- The owner sent an eight-frame walk for Vespera's Static Fox (`vespFox`): a storm-world fox in the Cinder Fox's style,
  with violet crystals and lightning veins. Until now it borrowed the Cinder Fox, recolored with the Vespera tint.
- It is the first Vespera creature with its own sheet. The source strip is
  `assets/monsters/vespera/src/static-fox-walk8.png`; the sheet is `assets/monsters/vespera/static-fox.png`. Frames 1,
  3, 5 and 7 are cut with one shared window, as in Rounds 299–304, then padded.
- New art key `staticFox` (`elaris-wildlife.js`, .8s). `vespFox` now uses it with `tint: 'none'`, so it shows in its own
  colours. Chronospire's Gearhound still borrows the Cinder Fox.
- `SPRITE_VERSION` 305. New `tests/static-fox.test.cjs`. `solaris-roster` and `cinder-fox` now expect the Static Fox's
  own sheet. Checked in Chromium on the map and in battle (untinted).

## Round 304: the Blight Antler walks and the Storm Moth flies

The owner sent eight-frame animations for two more Elaris creatures. Each is cut like Rounds 299–303: frames 1, 3, 5
and 7, one shared window, then padded. The sources are kept in `assets/monsters/elaris/src/`.

| Creature | Animation | Source | Cycle |
|---|---|---|---|
| **Blight Antler** (`elarisAntler`, art `forestStag`) | a mossy stag with green crystals and purple-corrupted antlers walks | `blight-antler-walk8.png` | 1.2s → .8s |
| **Storm Moth** (`elarisMoth`, art `forestMoth`) | a violet and cyan moth flies with coordinated wingbeats and trailing streamers | `storm-moth-flight8.png` | .7s → .8s |

**Cleaning the stag:** the stag's source frames carried a semi-transparent grey fill between the antler tines, left over
from removing the generator's background. It showed as a pale halo on the map. Before cutting, that grey is removed in
two passes:
1. a flood fill in from the empty background, through faint low-saturation pixels;
2. any remaining grey patch of 40+ pixels (pockets enclosed by the drips).

The crystals' small highlights and the purple drips are untouched. An earlier per-pixel pass punched holes in them and
was dropped.

Both sheets are shared art, so Vespera's Rimeglass Stag and Tempest Moth and Chronospire's Pendulum Stag and Tick Moth
use them too, still recolored. They were checked in Chromium.

`SPRITE_VERSION` 304. New `tests/forest-anim.test.cjs`.

## Round 303: the Cinder Fox walks

- The owner sent an eight-frame walk for Elaris's Cinder Fox (`elarisFox`): a charcoal fox with ember crystals and a
  curled bushy tail. The source strip is `assets/monsters/elaris/src/cinder-fox-walk8.png`.
- Frames 1, 3, 5 and 7 are cut with one shared window, as in Rounds 299–302, then padded. The result replaces
  `assets/monsters/elaris/cinder-fox.png`. The sheet is now 2064×688; the forest sheets were 2172×724, and the layout
  check accepts both.
- The cycle is .8s (the owner's 800ms), down from .95s.
- The sheet is the shared `forestFox` art, so Vespera's Static Fox (blue hue) and Chronospire's Gearhound (bronze
  sepia) walk with it too, still recolored. Both were checked in Chromium.
- `SPRITE_VERSION` 303. New `tests/cinder-fox.test.cjs`.
- Test fix: in about 1 journey in 20, the patrol `pacing` and `round76` fight in Neon Aftermath's room 1,5 is a Round 298
  Wanted rogue, whose +40 XP broke the exact-XP check. Both tests now clear `b.wanted`, as they already clear the bounty.

## Round 302: the Sky Isles bosses move

The owner sent eight-frame animations for the Sky Isles' two mini-bosses and its final boss. Each is cut like Rounds
299–301: frames 1, 3, 5 and 7, one shared window sized to the widest pose, then padded. The eight-frame strips are kept
in `assets/monsters/sky/src/`.

| Boss | Animation | Source | Cycle |
|---|---|---|---|
| The Stormbell Warden (`stormbellWarden`) | walks: hammer held low, folded rear panels, a gently swinging chest bell | `stormbell-warden-walk8.png` | 1.4s → .8s |
| The Featherfall Matriarch (`featherMatriarch`) | flies: articulated wingbeats, tucked talons, trailing tailfeathers | `featherfall-matriarch-flight8.png` | 1.4s → .8s |
| The Zenith Roc (`zenithRoc`) | flies: wingbeats around a steady sun core | `zenith-roc-flight8.png` (832px frames) | 1.2s → .8s |

The new cycles match the owner's 800ms. The Zenith Roc keeps its `big` size.

`SPRITE_VERSION` 302. New `tests/sky-bosses-anim.test.cjs`. All three were checked in Chromium on the map and in
battle.

## Round 301: the Thunderhorn Ram walks

- The owner sent an eight-frame walk for the Sky Isles' Thunderhorn Ram (`skyRam`), a mechanical ram with articulated
  legs and steady curled horns. The source strip is `assets/monsters/sky/src/thunderhorn-ram-walk8.png`.
- Frames 1, 3, 5 and 7 are cut with one shared window, as in Rounds 299 and 300, so the body and horns stay still while
  the legs step. The hooves sit near the frame's bottom. The result replaces `assets/monsters/sky/thunderhorn-ram.png`
  and is padded.
- The cycle is .8s (the owner's 800ms), down from 1.1s.
- `SPRITE_VERSION` 301. New `tests/thunderhorn-ram.test.cjs`. Checked in Chromium on the map (paired with a Gale
  Harpy) and in battle.

## Round 300: the Gale Harpy flies

- The owner sent an eight-frame flight for the Sky Isles' Gale Harpy (`skyHarpy`): two articulated wing-arms, tucked
  talons, a steady body. The source strip is `assets/monsters/sky/src/gale-harpy-flight8.png`.
- Frames 1, 3, 5 and 7 (wings up, spread, down, rising) are cut with one shared window, as in Rounds 272 and 299.
  The window is sized to the widest wingspan (frame 3), so the body stays the same size in every frame and the talons
  sit near the bottom. The result replaces `assets/monsters/sky/gale-harpy.png` and is padded.
- The cycle stays .8s, which matches the owner's 800ms.
- `SPRITE_VERSION` 300. New `tests/gale-harpy.test.cjs`. Checked in Chromium on the map and in battle.

## Round 299: the Rain Drone hovers

- The owner sent an eight-frame hover for the Sky Isles' Rain Drone (`skyWisp`), with spinning rotors and a swaying
  cable. The source strip is `assets/monsters/sky/src/rain-drone-hover8.png`.
- The frames were already aligned (upper body at x352, base at y600), so frames 1, 3, 5 and 7 are cut with one shared
  window, as in Round 272, so the body doesn't jitter.
- The window places the drone like the old sheet: about 484px wide, its cable near the frame's bottom. The result
  replaces `assets/monsters/sky/rain-drone.png` and is padded.
- The cycle is .8s (the owner's 800ms), down from 1.2s.
- `SPRITE_VERSION` 299. New `tests/rain-drone.test.cjs`. Checked in Chromium on the map and in battle.

## Round 298: Neon Aftermath Nights (a content pack for the first world)

The owner asked for more content in Neon Aftermath, to expand to other worlds if they like it. `assets/city-nights.js`
(loaded after `quests.js`) adds three things to the city only. They are placed from the journey's seed, one thing per
room, like the Cardsmith.

- **The Wanted Board** (📋, in the Afterlight Refuge) names three rogues hiding among the city's patrols, one each in
  a near, a middle and a far room. The board gives where each was last seen.
  - Each rogue is a tougher, named version of the patrol it replaces: ×1.5 health and ×1.15 attack, counted as an
    elite.
  - On the street it glows red with "☠ WANTED · Name".
  - The rewards:

    | Rogue | Reward |
    |---|---|
    | Glitchjaw, the Wire-Eater | ◇30 + 40 XP |
    | Mother Static, of the Scrap Gangs | ◇40 + 50 XP |
    | The Chrome Widow | ◇60 + 60 XP + an Upgrade Crystal |

  - A rogue you have brought in becomes an ordinary patrol again.
- **The Blackout.** Three breaker boxes (⚡) stand alone in rooms near, middle and far across the city; they are
  taken out of the points-of-interest pool.
  - Throw all three to power the **Afterlight Vault** (🔒/🔓) in the Refuge.
  - The vault pays once: ◇50, an Upgrade Crystal and a city card for your collection.
  - Its label shows the grid's progress ("0/3 power").
- **Four more street events:**

  | Event | Choices |
  |---|---|
  | 🕹 Arcade Cabinet | gamble ◇3 for ◇12, or pry the coin box |
  | 🏍 Drone Racers | back a drone, or help for a Surge Rite blessing |
  | 📺 Glitched Billboard | train your deck, or strip its wiring |
  | 💀 Gang Toll | pay for a potion, or fight for their takings |

  The city's three event rooms now draw from eight events, so journeys differ more.

No difficulty rules change. The rogues are optional, and HP carry-over and card loss work as before (CLAUDE.md,
"Intended design"). Checked in Chromium: the board, a rogue on the street and in battle, a breaker, the vault and the
map. `playtest-walk` reaches every new item in Neon Aftermath (77 item routes, no problems).

Tests:
- `tests/city-nights.test.cjs`:
  - placement and room-sharing rules, and reachability;
  - one marked patrol per rogue room;
  - a rogue fight is named and tougher, pays once and is then cleared;
  - the vault is locked until three breakers are thrown, then pays once;
  - the eight events run;
  - saves are kept and validated;
  - nothing appears in other worlds.
- `tests/playtest-walk.cjs` now walks to the new items too.

## Round 297: gameplay playtest; intended design recorded

The owner asked for a playtest looking for gameplay improvements. The Difficulty lab (8 builds, careful play,
tempers, traits and boss twists on) measured fight length and the HP left after wins in every world, and win rates by
starting HP.

| Starting HP | Neon Aftermath (regular fights) | Vespera (regular fights) |
|---|---|---|
| 100% | 63% | 75% |
| 75% | 50% | 58% |
| 50% | 6% | 44% |
| 30% | 2% | 29% |

A regular win leaves about 54–75% HP. Some boss and mini-boss fights run long: Vespera mini-bosses about 23 turns and
its boss about 18, the Elaris boss about 15, Chronospire mini-bosses about 15.

The owner confirmed all of these are intended:
- HP carries over with scarce healing;
- the long boss fights;
- card loss on defeat;
- flat potions;
- the ◇500 Soulbind;
- Solaris using the forest's events.

CLAUDE.md now lists them under "Intended design" so later sessions don't propose changing them. No game code
changed.

## Round 296: a stat breakdown on the Character page; exploration in the quest log

The owner said the Character page didn't need all its extra info, just a breakdown of the boosts from talents and gear:
damage, armor penetration, health, armor and so on. They also asked for the quests to show exploration details and the
objects found. Both are in `ui-clarity.js`, with styles in `layout-polish.css`.

- **Character page.** The four boxes (Experience, Battle loadout, Card upgrades, Exploration relics) and the
  Aetherlink notice are replaced by a slim XP bar and one table.
  - Each row gives a stat's total and where it comes from, as coloured tags: Base, Levels, Talents (purple), Gear
    (green), Aetherlink (blue), World (amber, for Armor scaling).
  - Rows: max health, armor, attack damage, elemental damage, armor pierce, Block bonus, critical chance (with crit
    damage), weakness bonus, energy, opening hand, deck size and copies, potion heal.
  - The numbers come from the game's own formulas (`scaledRank`, `gearStat`, `deviceBonus`, `talentRank`,
    `talentMatrix`), so they match what fights use.
  - Under the table, **Gear rules in effect** lists each worn piece's Round 284 rule.
  - On phones each row wraps its sources under the stat.
- **Quest log.** Each world's tab has an exploration panel.
  - For the world you're in: the completion percentage with a bar, and the counts for:
    - rooms explored;
    - hidden chests;
    - gear and relics;
    - points of interest found and used;
    - lore read;
    - Nexus Waypoints.
  - It also notes the +35 Shards reward for 100%.
  - Other worlds' tabs show the rooms visited, or "100% explored" once claimed.

Tests: `tests/ui-clarity.test.cjs` checks:
- the breakdown table replaces the boxes;
- with the Ember Gloves worn, Attack damage shows "Gear +1" and the Kindle rule is listed;
- the quest log shows "Exploration · N%" with rooms and chests.

Also: `tests/bounty-plan.test.cjs` (Round 286) sometimes picked an elite patrol, whose bounty correctly pays +15 XP, while
it expected +8. It now makes the fight's enemy a regular one before checking.

## Round 295: straight talent lines; no Character portrait; calmer shake; Aetherlink inside Gear

The owner asked for the lines between talents to be straight, with no curves. `renderTalentConnectors()` in
`index.html` drew each link as a curve. It now draws:
- a single vertical line when a talent sits right below the one it needs;
- otherwise straight down, straight across at the midpoint, then straight down into the talent.

The corners are square (`stroke-linejoin: miter`, in `layout-polish.css`). The lines are still measured from the
tiles, so they follow any layout. All 44 links across Surge, Disruption and Resolve were checked in Chromium.

The owner also asked, during this round:

- **"Remove the image at the top of the character page"**: the portrait is gone (the Round 294 hero strip with it).
  The page opens on your name and level, then the stats. It is 1,714px tall at level 14, down from about 2,440px
  before Round 294.
- **"Only have the screen shake on big hits"**: in `juice.js`, an ordinary hit you take no longer shakes the screen.
  A hit of 25%+ of your max HP still gives the big shake and red flash, and a big hit you deal still gives the
  light shake. Phase 2 keeps its flash and sound but no longer shakes.
- **"Where is the aether link? Let's combine it with gear"**: the Aetherlink Gauntlet is now a section of the Gear
  screen, under your gear.
  - It has the gauntlet painting, the sockets and the crystal collection. Its separate Return button is gone, since
    Gear has Close and the ✕.
  - Anything that opened the Aetherlink (and socketing a crystal, which redraws the screen) now shows the Gear
    screen at the same scroll position.
  - The Round 292 "⌚ Aetherlink Gauntlet" button is gone.

Tests: `tests/ui-clarity.test.cjs` checks:
- the talent lines contain no curve commands;
- there is no portrait;
- the Aetherlink section is inside Gear, with its sockets and no Return button, and `showDevice()` shows Gear;
- a 2-HP hit doesn't shake the screen and a 30% hit does.

## Round 294: friendlier menus; a shorter Character page

The owner asked to improve the menus' look and usability, and said the Character page was much too long. Changes are in
`ui-clarity.js` and at the end of `layout-polish.css`.

- **A ✕ on every top-bar screen** (Map, Deck, Character, Gear, Quests, Menu, Aetherlink). It stays in the top-right
  corner while you scroll, so a long screen closes without scrolling to its Close button. Escape still works.
- **One heading size** on every screen. Gear and Quests used a bigger h1.
- **Character page** (desktop 2,441px → 1,802px; phone 2,627px → 2,080px):
  - The 200px portrait banner is now a 130px hero strip with your name and level on it.
  - The four stat boxes (Experience, Battle loadout, Card upgrades, Relics) sit in one row: two on tablets, two on
    phones.
  - Talent tiles are 74×88 instead of 86×116, and the tree's rows fit the tiles instead of a fixed 116px with
    40px gaps. The connector lines are measured, so they are redrawn after the hero strip moves the tree.
- **Deck screen** (desktop 2,097px → 1,932px; phone 6,255px → 3,265px):
  - Under each card, only buttons you can press stay, in one compact row. The greyed-out notices ("Soulbound
    protected", "Auto-upgrade · 0/100 uses") repeated what the card shows. A greyed "+ Add" still says the deck is
    full.
  - On phones, cards show two to a row, and the three favorite decks sit side by side.

Tests: `tests/ui-clarity.test.cjs` checks:
- every top-bar screen's ✕ closes it;
- the Character hero strip, the 4-column stat row, smaller tiles and a page under 2,000px;
- no greyed notice buttons under deck cards.

## Round 293: a slimmer battle screen

The owner said to go ahead with the three Round 292 suggestions (`ui-clarity.js`, `layout-polish.css`):

- **The top encounter bar is gone.** It only repeated the enemy's name ("⚔ Ember Jackal"), which the enemy panel
  shows.
  - Its element badge (🌪 Air, 🔥 Fire…) moves into the enemy panel beside the trait and twist chips.
  - On phones, where a pair's panel is narrow, the badge shrinks to its icon at the end of the name line; its
    bubble still explains it.
  - If anything else ever sits in that bar, the bar stays.
- **"Next turn" / "Turn after" forecasts are one line each:** a small label, the move, "· N dmg", then its chips.
  They were about 90px tall and are now 38px on desktop.
- **Pitch buttons are slim:** 26px instead of about 38px, with the same text and tooltip.

On desktop the hand now sits about 80px higher.

Tests: `tests/ui-clarity.test.cjs` adds three checks:
- the bar folds and the Crown Sentinel's 🌪 Air badge is in its panel;
- each forecast is under 50px;
- Pitch is at most 30px.

`tests/battle-header.test.cjs` (Round 225) now checks the new arrangement: the top line folds away, the element
chip is in the enemy panel, and a fight with no element has no badge. It still checks the log chip.

## Round 292: a simpler, clearer interface

The owner asked to make everything simpler and clearer. This round removes clutter and makes the next action obvious
(`assets/ui-clarity.js`, styles at the end of `layout-polish.css`):

- **Six top-bar buttons instead of eight:** Map, Deck, Character, Gear, Quests, Menu. On phones that is two rows
  instead of three.
  - **Save** moved into the Menu as **💾 Save now**, with a note that the journey saves by itself. Checked: walk
    through a door, reload, and you are in the new room without saving.
  - The **Aetherlink Gauntlet** (a wrist device) opens from the Gear screen.
  - The old buttons stay in the page, hidden (`.nav-folded`).
- **End turn glows** when nothing in your hand or side deck can be played: no card you can afford, and no side card
  you have the Aether for. Its tooltip says so.
- **No "Your hand" heading** in battle; the cards say it. The heading is visually hidden rather than removed, because
  other scripts place panels beside it.
- **Phone battle bar:** two rows instead of three, so End turn no longer sits alone on its own row.
  - The level/XP pill goes; it's on the map HUD and the victory screen.
  - Character becomes a 👤 icon.
- **The movement hint** ("Click a path to move…" / "Tap a path…") goes once you have visited three rooms. It was
  partly covered by the arrow pad on phones.

Tests: `tests/ui-clarity.test.cjs` (Chromium: the six buttons, Save now really saves, Gear opens the Aetherlink, End turn
glows only with nothing playable, no heading, the hint goes after three rooms, phones hide the XP pill).
`tests/browser-playtest.cjs` now saves through the Menu.

## Round 291: playtest fixes (card names, copies badge, phone pair HP, boss names, map text)

The owner asked for a bug playtest. This round played the game in Chromium, battles included, with real clicks and
taps:
- a new journey through the tutorial and the starting-deck pick;
- an autoplayer that taps patrols, plays cards and presses End turn, takes victory and loot screens, and walks
  doors (4 wins, 6 rooms and a level-up in Neon Aftermath, with no page errors, stuck screens or
  "NaN"/"undefined" text);
- boss fights with twists, Phase 2 and the swipe discard;
- every nav screen at 1280×800 and 390×844, saving and reloading, export and import, and every compendium section
  including the Difficulty lab;
- the phone two-step play (tap a card, then "Play …").

Fixed:
- **Card names were hard to read.** They were a gradient fading into the frame: dark orange on the gold
  "At risk" frame, dark purple on the Soulbound purple. Names now use a light fill (cream on gold, pale lavender on
  Soulbound) with a dark outline (`layout-polish.css`).
- **The ×N copies badge covered the energy cost** on the Deck screen. It now hangs on the card's right edge beside
  the art.
- **On phones, a pair's leader had no health bar.** Its panel is about 95px wide and the Armor badge squeezed the
  bar to 0px. Under 560px the badge keeps its shield and number (the word "Armor" goes) and the bar keeps at
  least 44px.
- **Tempered bosses read "🔥 Fierce The Crown Sentinel".** The 16 bosses named "The …" now read "🔥 The Fierce
  Crown Sentinel" (`enemy-temper.js`). The battle chips strip either form.
- **"1 areas explored"** on the map now says "1 area explored".

Checked and fine:
- Static field charges +1 on the first card exactly as shown.
- Every door crossing works when tapped (a tap near an edge carries its exit).
- Phone touch taps on patrols start fights.

Noted, not changed:
- The new Hack cards (Packet Sniff, Ghost Protocol) still have placeholder drawings.
- The compendium's boss dossiers don't yet mention the Round 283 twists.

Tests: `tests/playtest-fixes.test.cjs` (Chromium: name fill, badge clear of the cost, phone pair health bar). It
fails on the old stylesheet. `tests/enemy-temper.test.cjs` checks the "The Fierce …" names.

## Round 290: full playtest outside battle; sure heals wait until you're hurt

The owner asked for a test of everything except battle, including pathing and using every object, and a list of
objects that still need images, with prompts.

- **Pathing:** `tests/playtest-walk.cjs` ran across all six worlds. Every door was crossed from every arrival
  spot, and every item was reached by tap route.

  | World | Rooms | Arrivals | Crossings | Item routes |
  |---|---|---|---|---|
  | Neon Aftermath | 54 | 137 | 387 | 63 |
  | Solaris | 51 | 131 | 374 | 64 |
  | Sky Isles | 51 | 131 | 375 | 63 |
  | Elaris | 51 | 131 | 375 | 59 |
  | Vespera | 51 | 131 | 375 | 60 |
  | Chronospire | 54 | 137 | 387 | 64 |

  It found no problems, no pop-ups when walking past, and no page or menu errors.
- **Every object used:** a Playwright script stepped onto all 153 interactables in all six worlds and pressed each
  button of each menu, one at a time from the same save. That covers shrines, campfires, caches, sealed caches,
  lore stones, every event, hidden chests, gear pieces, the merchant and its wares, the Cardsmith (upgrade and
  Soulbind checked separately), Nexus Waypoints and quest offers. Every one did what its label says, with no
  page errors.
- **Fix:** an event's sure heal could be picked at full health, which used up the event for nothing. The Street
  Medic also took ◇6 for it. A sure heal ("· heal N HP", not a gamble) is now greyed out at full HP with
  "(full HP)", as the Campfire's Rest already was (`eventHealWasted()` in `exploration.js`). This affects the Street
  Medic, Moonlit Spring, Storm Shelter, Updraft Well and Paradox Pool. Test: `tests/event-heal.test.cjs`.
- **Images needed:** `tools/art-refresh/object-prompts.md` lists them with prompts.
  - No image yet (drawn as an emoji): the Cardsmith in five worlds, and the lore stones of the Sky Isles, Elaris,
    Vespera and Chronospire.
  - Sharing one placeholder: all 20 events.
  - Optional world variants: chests, the merchant and portals.
- Noted, not changed: Solaris (the desert) uses the forest's four events.

## Round 289: a quest log for each world

The owner asked for a separate quest log per world, so you don't have to sift through another world's quests.

- The Quests screen opens on the world you are in (marked ◉). It lists only that world's active quests, its finished
  ones (for example "Finished: ⚔ Hunt · ⚑ Mini-boss"), and how many are still to pick up there.
- A tab for each world where you have quests switches to that world's log. Each tab shows a badge with its number of
  active quests.
- Progress already counted only kills in the quest's own world; that is unchanged.

Tests: `tests/quests.test.cjs` checks that a Solaris quest stays out of the city log, shows on the Solaris tab, and
that there is one tab per world with quests. Checked in Chromium.

## Round 288: win-rate targets 20% lower

The owner asked to lower the win-rate targets across the board by 20%. This round reads that as relative: the Round
263 Solaris benchmark of about 72% on regular fights and 41% on bosses becomes about **58% and 33%**, for the
average build in the Difficulty lab (smart policies, gear worn). Every world is now tuned toward those numbers.

- `BALANCE.targetHp` in `assets/expansion.js` adds health per world, one factor for regular and elite enemies and one for
  bosses and mini-bosses. `enemyStats()` applies it, so the game and the compendium agree. Attack is unchanged, so
  fights get longer rather than burstier.
  - Regular: City ×1.15, Solaris ×1.29, Sky ×1.34, Elaris ×1.13, Vespera ×1.26, Chronospire ×1.13.
  - Bosses: ×1.025–1.074.
- The Difficulty lab's target bands are 20% lower as well: mini-bosses 27–40%, bosses 18–29%, City bosses 27–40%.
- CLAUDE.md now gives the new targets.

Lab, average build, smart policies (regular fights carry about ±4 of noise at this sample size):

| World | Regular before | Regular after | Bosses before | Bosses after |
|---|---|---|---|---|
| City | 67 | ~56 | 46 | 32 |
| Solaris | 72 | ~60 | 35 | 32 |
| Sky Isles | 76 | 59 | 37 | 32 |
| Elaris | 67 | 58 | 36 | 31 |
| Vespera | 86 | 57 | 42 | 33 |
| Chronospire | 74 | ~58 | 39 | 33 |

## Round 287: quests

The owner asked for XP quests picked up at the existing interactables, with a Quests tab (`assets/quests.js`):

- In each world, three points of interest also give a quest. Lore stones never do. A ❗ floats over a giver until
  you take its quest. Its menu shows the quest and its reward beside its usual choice, with a **📜 Take quest**
  button. A used point of interest still opens when you walk to it while it has a quest to give.
- The three quests:
  - **Hunt:** defeat 10 enemies in this world. +60 XP.
  - **Mini-boss:** defeat one of the world's unbeaten mini-bosses. +80 XP and a world card at +1.
  - **Boss:** defeat the world's final boss. +120 XP and a world card at +1.
- Kills count from when you take the quest. A finished quest pays at once, on the victory screen. Its card goes
  into your collection, not your deck. A boss quest is not offered once that boss is beaten.
- The **Quests** button (beside Gear) lists active quests with progress bars. It also says how many are still to
  pick up in this world and how many you have finished.
- Quests are saved (`state.quests`), and imports check them.

Tests: `tests/quests.test.cjs`.

Also (owner report): when a doubled-up patrol turned around, its partner jumped from one side of the leader to the
other in a single frame. The partner now walks round to its new side over 0.7s (a CSS transition on `.pair-ghost`;
off with reduced motion). In Chromium the largest step was 212px in one frame before the fix and 34px per 50ms
after it. `tests/enemy-pairs.test.cjs` checks for the transition.

## Round 286: bounties you can plan for

Each patrol's bounty is now decided before the fight, so you can choose fights (and decks) for them
(`assets/bounty-plan.js`):

- The bounty shows in the patrol's name on the map (`·★Combo`), and its tooltip gives the goal and the reward.
- A spawn keeps its bounty until you fight it. After that it rolls a new one (seeded, `state.bountyGen`).
- Three new kinds join Swift, Untouched, Self-reliant and Overkill:
  - **Bare-knuckle:** win without gaining Block from a card.
  - **Combo:** play 4+ cards in one turn.
  - **Exploit:** hit its elemental weakness twice. Only enemies with an element get this one.
- A completed bounty now also pays XP: +8 regular, +15 elite, +25 boss, scaled down for enemies below your level like battle XP. This is on top of its Shards.
- The battle chip shows ◇Shards +XP and marks the bounty done or missed for every kind.

Tests: `tests/bounty-plan.test.cjs`.

## Round 285: combat feel and sound

Battles now react to what happens (`assets/juice.js`, loaded after `battle-chips.js`; it changes no rules):

- Damage, healing and Block float up from the health bar they hit: red −N, green +N, blue +N 🛡.
- A big hit on the enemy (15% of its health, at least 12) gives a small shake. Losing a quarter of your health
  in one hit gives a big shake and a red flash. A Hack crash flashes cyan, a counter light blue, and a boss's
  Phase 2 orange.
- Short sounds are made in the browser (Web Audio, no sound files): hit, heavy hit, getting hurt, Block,
  healing, Hack crash, Phase 2, victory and defeat.
- The 🔊 button in the battle bar mutes them. The choice is remembered in this browser (`aethercede-sound`).
  With reduced motion turned on, there is no shake and the numbers fade faster.

Tests: `tests/juice.test.cjs` (a fight plays through with the effects on, every sound runs, and the mute switch is
remembered). Checked in Chromium: the numbers appear over the right bar and no page errors.

## Round 284: gear that changes the rules

The owner asked for gear that changes how you play, not only bigger numbers. Every one of the 12 pieces keeps its
boost and now also has a rule while worn (`assets/gear-rules.js`, loaded after `armor-scale.js`). The rule shows
with the boost on the Gear screen, in the pickup toast and in the map tooltip. In battle each one logs (and so gets a
chip) when it fires.

| Piece | Rule |
|---|---|
| Ember Gloves | 🔥 Kindle: your first attack each turn also Burns for 2 |
| Briarstep Boots | 🌿 Briar Guard: when your Block stops an enemy hit completely, it takes 3 |
| Sunwoven Shirt | ☀ Sunwell: healing past max HP becomes Block |
| Scarab Belt | 🪲 Scarab Swarm: the first 0-energy card each turn draws a card |
| Galeweave Pants | 🪶 Gale Rhythm: your 4th card each turn gets +4 damage (or +4 Block) |
| Cloudstep Boots | ☁ Cloudstep: the first enemy hit of each fight is halved |
| Thornhide Gloves | 🩸 Thirst: attacks heal 1 HP (up to 4 a fight) |
| Mossweave Pants | 🌱 Moss Mend: heal 1 at the start of each turn (up to 6 a fight) |
| Stormglass Belt | ⚡ Stormglass: every 7th card in a fight deals 6 more (or +6 Block) |
| Tempest Gloves | 🌩 Arc Chain: elemental attacks strike again for 3 |
| Timeworn Shirt | ⏳ Second Chance: once a fight, a single hit from above half health to 0 leaves you at 1 HP |
| Hourglass Belt | ⌛ Saved Moment: up to 1 unspent energy carries over |

Balance (Difficulty lab, smart policies, bosses). The first drafts were far too strong late: Chronospire bosses went
from 39% to 96%. Per-piece runs showed the Stormglass ×2 and an unconditional Second Chance did most of it, with
per-turn healing next. Those were cut to the versions above. Bosses then get a little more health while you wear
gear (`GEAR_RULE_BOSS_HP`: City ×1.14, Solaris ×1.1, Sky ×1.025, Elaris ×1.045, Vespera ×1.1, Chronospire ×1.1),
so the rules feel like an edge without undoing the Round 283 tuning.

| World | Before (R283) | Rules, no HP change | Final |
|---|---|---|---|
| City | 41 | 56 | ~46 |
| Solaris | 34 | 45 | ~35 |
| Sky Isles | 35 | 39 | 37 |
| Elaris | 34 | 41 | 36 |
| Vespera | 38 | 51 | ~42 |
| Chronospire | 39 | 55 | 39 |

Tests: `tests/gear-rules.test.cjs` (every rule, its limits, and nothing without gear).

## Round 283: boss twists; energy colours; Aether in the side deck

- **Boss twists** (owner: "bosses with their own twist"). New `assets/boss-twists.js` (after `enemy-traits.js`).
  - Every boss has a named signature twist, shown as a chip by its name with a countdown ("· in 2", "· NOW"); its
    bubble explains it.
  - Each twist fires on turns that are a multiple of its period, which shortens by 1 in Phase 2.

  | Kind | What it does | Bosses |
  |---|---|---|
  | Aegis (every 3rd turn) | Block equal to 8% of its max HP | Lunar Enforcer (Moonguard), Featherfall Matriarch (Featherfall), Arc Sentinel (Arc Shield) |
  | Countdown (every 4th) | That hit deals twice its base attack (or its own hit, if bigger); break it by dealing 10% of its max HP that turn | Crown Sentinel (Judgement), Noon Toller (Noon Bell), Tempest Colossus (Tempest) |
  | Roots (every 3rd) | A card in your hand cannot be played that turn (greyed, 🌿 ROOTED) | Thorn Warden (Strangling Roots), Bloom Tyrant (Bramble Bind) |
  | Undertow (every 3rd) | A card is pulled from your hand back onto your draw pile | Cistern Warden, Tidebound Warden (Riptide), Clockwarden (Unwind) |
  | Surcharge (every 3rd) | Your most expensive card in hand costs 1 more | Stormbell Warden, Gale Sovereign (Crosswind) |
  | Eclipse (every 3rd) | Block from cards is halved | Sun Pharaoh, Chronarch (Time Eclipse) |
  | Mirror (every 4th) | The first card that damages it bounces 30% back to you | Zenith Roc (Mirror Dive), Resonant Phantom (Resonance) |
  | Rewind (once) | At half health it heals 15% and sheds your Poison and Burn | Paradox Twin |

  - **Phase 2.** At half health every boss enters Phase 2: a log line, a toast, and the twist comes more often. Below a
    third of its health a final boss goes into Overdrive: its guard turns become strikes.
  - **Tuning.** The first version was far too harsh in the Difficulty lab: Crown Sentinel 4%, Thorn Warden 0%, Arc
    Sentinel 5%. Changes:
    - The countdown blow no longer stacks on charged and heavy hits.
    - Shields went from 12% to 8%.
    - Roots went from every other turn (2 cards in Phase 2) to every third turn, 1 card.
    - Overdrive moved from half health to a third.
  - **Boss health.** Then each boss's health was re-tuned toward about 40% (`BOSS_TWIST_HP`, applied over the older
    per-boss values). A player who breaks countdowns and plays around roots does better than the lab's bot, which
    does not plan for them.
  - **Tests.** The harness turns twists (and their health values) off unless `BOSS_TWISTS=1`, like traits. New
    `tests/boss-twists.test.cjs`.
- **Energy** (owner request). The count is one size ("3/3" instead of a big 3 and a small /3). The badge is green when
  full, yellow at 2, orange at 1, and dim at 0 (`assets/battle-hud.js`, `layout-polish.css`).
- **Aether** (owner request). The Aether row across the battle screen is gone. A small pill, "✦ 2/8 +3", sits in the
  side deck's title line instead; the header keeps its size, and the explanation is in the pill's tooltip. With no
  side deck panel the row stays as it was (`assets/layout-polish.js`).
- Difficulty lab, each boss with its twist (typical win % over 16 builds × 2 policies). The first column is the
  twist's first version at the old health.

  | World | Mini-boss 1 | Mini-boss 2 | Final boss |
  |---|---|---|---|
  | Neon Aftermath | Lunar Enforcer 29 → 42 | Crown Sentinel 5 → 38 | Thorn Warden 5 → 40 |
  | Solaris | Cistern Warden 27 → 35 | Noon Toller 45 → 46 | Sun Pharaoh 34 → 33 |
  | Sky Isles | Stormbell Warden 17 → 32 | Featherfall Matriarch 33 → 38 | Zenith Roc 32 → 40 |
  | Elaris | Tidebound Warden 37 → 38 | Gale Sovereign 39 → 39 | Bloom Tyrant 18 → 33 |
  | Vespera | Arc Sentinel 6 → 46 | Resonant Phantom 3 → 29 | Tempest Colossus 27 → 33 |
  | Chronospire | Clockwarden 66 → 47 | Paradox Twin 9 → 32 | Chronarch 9 → 40 |

## Round 282: the Map button opens the full map; every world walked; the Sunfeather Drake walks

- The owner: "the map often shows up like this". It was the old map: room boxes on a dark background, with no
  streets, no zoom bar and no waypoint list.
- `expansion.js` (and `combined-rooms.js`) bound the Map button to the map function of that moment
  (`$('mapBtn').onclick = showMap`). `exploration.js` (points of interest, Nexus Waypoints, completion) and
  `map-terrain.js` (street terrain, fog, zoom, the Round 276 diagonals and phone labels) wrap it later, so clicking
  Map skipped all of them. The M key calls the current `showMap()`, which is why it only happened "often".
- `layout-polish.js` now binds the Map, Deck and Character buttons to call the current function when clicked. Deck
  had already been rebound this way in Round 233; Character was unaffected but is covered for future wrappers.
- New `tests/nav-buttons.test.cjs`.
- **Every world walked.** `tests/playtest-walk.cjs` walked all five other worlds with tap routes, after Neon Aftermath in
  Round 281. Solaris, Sky Isles, Elaris and Vespera: 51 rooms each, about 375 crossings, 61-66 item routes.
  Chronospire: 54 rooms, 387 crossings, 61 item routes. Every room reached, with no problems and no page errors.
- **The Sunfeather Drake walks.** The owner sent an eight-frame grounded walk for the Sky Isles' Sunfeather Drake
  (`skyDrake`, art `skyDrakeArt`). The source strip is `assets/monsters/sky/src/sunfeather-drake-walk8.png`.
  - Anchored on the body with one foot baseline, so frames 1, 3, 5 and 7 are cut with one shared window, centred on
    the body (the drake sits right of centre). The result replaces `assets/monsters/sky/sunfeather-drake.png`.
  - `SPRITE_VERSION` 282. New `tests/sunfeather-drake.test.cjs`.

## Round 281: the Character screen; the merchant and Cardsmith say hello

- **Character screen** (owner: "fix the character screen"):
  - The talent panel (the selected talent and its Invest button) was pinned to the bottom of the screen. On opening it
    covered the Surge / Disruption / Resolve tabs, and while scrolling it hid the lowest talents. It now sits under the
    tabs and sticks to the top while the tree scrolls, so the talent you picked and its button stay in view.
  - The banner was a 132px strip centred low on the painting, which cut the hero off at the neck. It is now 200px tall
    and centred on the hero's head and shoulders.
  - "Boost locked · Weaken locked" now says what unlocks them: "Boost (learn Power Core) · Weaken (learn Signal
    Jammer)".
  - Tree rows that hold no talent are dropped from the layout. Today every row of each tree holds a talent, so the
    trees look the same.
  - Styles at the end of `assets/layout-polish.css`; layout in `talentTreeHTML` in `index.html`.
- **Greetings** (owner request). The first time you walk into a room with the Wandering Merchant or the Cardsmith,
  they greet you in a popup with a line of character and three lines on what they offer, plus "Visit now" (opens
  their shop) and "Later".
  - Once per journey for each (`state.npcMet`), never during a battle, under another menu or in God Mode.
  - New `assets/npc-greetings.js` (after `item-reach.js`) and `tests/npc-greetings.test.cjs`.
  - The test harness turns greetings off unless `NPC_GREET=1`, like tempers and traits. Otherwise a test that moves
    through every room meets the merchant, a menu opens, and every later tap route is refused (this broke
    `neon-world-pathing`). `reward-escape` marks both characters as met.

## Round 280: Pressure 10% weaker; a tougher Lunar Enforcer; the Sun Pharaoh walks

- The owner asked to reduce Pressure by 10%. `PRESSURE_STRENGTH = 0.9` in `assets/pressure.js` scales both parts
  of it.
  - **Rate:** each point taken off the enemy's attack costs 10% more damage. Per world: Neon Aftermath and Solaris
    2 → 2.2, Sky Isles 3 → 3.3, Elaris 4 → 4.4, Vespera and Chronospire 6 → 6.7.
  - **Cap:** at most 45% of the hit comes off (was half).
- The battle bubble and the tutorial give the new numbers. `pressure` test updated.
- **The Sun Pharaoh walks.** The owner sent an eight-frame walk for Solaris's final boss (`bloomTyrant`). The source
  strip is `assets/monsters/elaris/src/sun-pharaoh-walk8.png`.
  - The frames are anchored on the upper body with one foot baseline, so frames 1, 3, 5 and 7 are cut with one
    shared window, as for the Noon Toller. The result replaces `assets/monsters/elaris/sun-pharaoh.png`.
  - It walks at the owner's 0.8s; Elaris's Bloom Tyrant, drawn by the same line, keeps 1.8s.
  - `SPRITE_VERSION` 280. New `tests/sun-pharaoh.test.cjs`.
- Difficulty lab after the change, all builds averaged (win %, smart / naive). Before is Round 265's table.

  | World | Regular, before | Regular, after | Bosses, before | Bosses, after |
  |---|---|---|---|---|
  | Neon Aftermath | 69 / 31 | 67 / 27 | 38 / 7 | 37 / 6 |
  | Solaris | 76 / 28 | 63 / 29 | 42 / 9 | 42 / 8 |
  | Sky Isles | 67 / 27 | 76 / 16 | 39 / 3 | 38 / 2 |
  | Elaris | 62 / 14 | 57 / 16 | 42 / 1 | 42 / 1 |
  | Vespera | 82 / 14 | 81 / 17 | 38 / 0 | 36 / 0 |
  | Chronospire | 72 / 1 | 64 / 1 | 40 / 0 | 38 / 0 |

  Bosses moved by 0-2 points. Regular fights move about ±8 between runs, so Solaris's 63 is within the noise.
- **Lunar Enforcer** (owner: "far too easy"). With traits and the weaker Pressure, the lab (`t2`, typical of 16
  builds × 2 policies) had it at 59%, against 22% for the Crown Sentinel and 29% for the Thorn Warden.
  - `BALANCE.perEnemy.moonKnight.hp` 0.43 → 0.5 puts it at 39%. Measured: 0.48 → 44%, 0.55 → 21%, 0.65 → 13%.

## Round 279: playtest fixes

The owner asked for a playtest. A new journey was played in Chromium the way a player would: the tutorial and
deck pick, walking and fighting by clicks, the victory screens, every menu, then the same on a 390px phone (taps,
then "Play <card>"). `tests/playtest-walk.cjs city` also walked all 54 rooms: 387 crossings and 64 item routes,
with no problems and no page errors. Fixed:
- **New cards were hard to find.** After the first win the game says "open Deck to add them" and the button reads
  "Deck · 2 new", but the two cards sat at the very bottom of the collection, about 1400px down, unmarked. Cards
  gained since the Deck screen was last opened now come first, with a gold NEW ribbon, and the screen scrolls to
  them. They stay marked while you switch filters and clear when the screen closes (`assets/deck-choice.js`).
- **Messages hid behind menus.** `#game` is `position: fixed`, so it is its own stacking context, and the message
  toast's z-index only counted inside it, under the menu overlays. Messages such as "Deck Matrix currently allows
  6 cards." (clicking Add to deck with a full deck) never showed. The toast now lives on the page body, above the
  menus (`assets/layout-polish.js`).
- **The starting-deck pick said one thing and showed another.** The line read "The first copy of each card you
  pick is ◆ Soulbound", while every card showed "◇ AT RISK" until picked. An unpicked card now shows what picking
  it gives: Soulbound while no copy of it is picked yet (`assets/tutorial.js`).
- **The movement hint covered the south exit's label** on desktop. It now sits in the bottom-left corner; phones
  are unchanged.
- Spacing: a gap above the "Gear collection" and "Crystal collection" headings, and between the start screen's
  Import and God Mode buttons.
- New `tests/deck-new.test.cjs`.

## Round 278: hidden chests are easy to see; each Hack crash needs 1 more Glitch

- **Hidden chests** (owner: "the crystal in the hidden chest is not visible… I only found it by accident"). Neon
  Aftermath's chests were 20px and the tile worlds' 30px, before Round 215 halved everything you can open, so about
  10-15px on screen.
  - Every hidden chest is now 44px before that half scale, the same as points of interest.
  - A chest holding an Upgrade Crystal (`crystal-chest`, set in `renderWorld`) glows cyan and wears a ◆ crystal
    badge.
  - Styles at the end of `assets/layout-polish.css`. Checked in the browser: all three Neon Aftermath crystal chests,
    a Solaris chest and a Sky Isles crystal chest.
- **Hack** (owner: "a hack should happen at 5 hacks 1st, 2nd hack requires 6 hacks, the next 7"). Round 277 read
  "increase hack cost by 1 every time it's used" as an energy cost. The owner meant the Glitch a crash needs.
  - Round 277's energy-cost increase is removed, so Hack cards keep their printed cost.
  - The first crash needs 5 Glitch, the next 6, then 7, and so on (`hackLimit()` is 5 + crashes so far).
  - Firewall still only wipes Glitch.
  - The card text reads "⌁ Hack N: +N Glitch (crash at 5, then +1 each)". The guide's third step and the crash log
    give the next crash point. `world-mechanics` test updated.
  - Difficulty lab, Neon Aftermath (win %, smart / naive): bosses 38 / 7 as before, regular fights 72 / 32.

## Round 277: smaller cards, same picture; Hack gets pricier as you use it

- **Smaller cards** (owner: "all 3"). The picture stays 152×152, and a desktop hand card goes from 377px to 296px
  tall (about 21% shorter). A Round 277 section at the end of `assets/layout-polish.css`:
  - The ownership band is a slim strip at the top. Its label is shorter, "◆ SOULBOUND" or "◇ AT RISK", with the full
    "Soulbound · protected" / "Impermanent · at risk" as a tooltip; the Deck screen's legend still spells them out.
  - Tighter rules box: less padding, minimum height 76 → 56px, 11.5px type.
  - The footer folds down: level and mastery stay, with a thinner bar and smaller label, and the serial number is
    hidden.
  - The side deck's compact cards are untouched. `compendium.html` doesn't load this stylesheet, so the gallery
    keeps its full-size cards.
- **Nothing covers card text** (owner: "the small elemental graphics can block text").
  - The type icon in the rules box (`.kind-badge`) was pinned over the box's top-right corner and covered the end of
    the first line. It now floats beside the "ATTACK"/"DEFENSE" line and the text wraps around it.
  - Names keep clear of the cost circle: no letter spacing, and 12px names on phones, so "Featherguard" fits.
  - The smallest labels are a size larger (strip 8px, level 10px, mastery 9px).
  - New browser check `tests/card-legibility.cjs [phone]`: every card at level 3 in the hand, checked for an icon,
    cost circle or strip lying over text. 98 cards, 0 overlaps on desktop and on a 390px phone.
- **Hack** (owner: "increase hack cost by 1 every time it's used"). Every Hack card you play makes Hack cards cost
  1 more energy for the rest of the fight (`b.hackPlays`, a `stat` wrapper in `assets/world-mechanics.js`).
  - Zero Day (0) costs 1 after one Hack and 2 after two. The count resets each fight.
  - The card text reads "⌁ Hack N (crash at 5). +1 cost per Hack played." The battle tray shows "Hack cards +N cost",
    and the guide has a third step for it.
  - `world-mechanics` test extended.
- Difficulty lab, Neon Aftermath (win %, smart / naive): bosses 38 / 7 before and after; regular fights 68 / 29 → 76 / 32, within the run-to-run noise.

## Round 276: diagonal roads connect on the map; the phone map matches the desktop

- **Diagonal roads** (owner: "connect them on the map, even if they don't line up"). On the map in Solaris and the
  Sky Isles, a diagonal road showed only as a thin dashed line with a short stub at each end. Each room's map tile
  trims its streets back from the room edges, diagonal exits got no connector, and the cut room between the two
  rooms is unexplored ground that the frontier fades out.
  - Each diagonal door now gets a connector in its room's tile, from the nearest street to the door
    (`mapDiagAnchor()` in `assets/map-terrain.js`).
  - After the frontier pass, the map draws each diagonal again in the street style: street, door, the partner's
    door, the partner's street. In the Sky Isles the doors sit partway along the edges and don't line up, so the
    road bends once and still reads as one road. The minimap uses the same drawing, so it shows them too.
- **Phone map** (owner: "make sure the mobile map is the same as the desktop map"). A phone fits the map at about
  30%, but the room labels stayed full size, so they covered each other and the streets. Below 60% the labels now
  shrink with the map (`--map-label-scale`), so a phone shows the same picture as a desktop. A desktop at Fit
  (about 58%) is essentially unchanged.
- New `tests/map-diagonals.test.cjs`.

## Round 275: walk straight up to every item; deck names take every key

- **Item pads.** The owner kept hitting invisible boundaries on the way to chests and other objects.
  - Items stand just beside the traced walk mask: 12-28px off the street (Round 93), or on the ground near its edge
    (Round 212). The mask follows the painting closely and has notches and kerbs, so walking straight at an item
    often stopped short of its reach.
  - A new simulation starts on reachable ground near each item, holds the arrow keys toward it and slides along
    walls as `move()` does. It counts a near miss when you stall within 40px of the item's reach.
  - Near misses before: Elaris 36%, Vespera 41%, Neon Aftermath 9%, Chronospire 8%, Solaris 4%, Sky Isles 1%.
  - New `assets/item-reach.js` (loaded after `room-preload.js`): every chest, relic, point of interest, Nexus
    Waypoint, the merchant and the Cardsmith gets a walkable pad reaching 24px past its trigger radius (62-72px).
  - Near misses after: Neon Aftermath 3%, Elaris 6%, Vespera 9%, and lower elsewhere. What is left is mostly an
    approach from across water or a wall.
  - The pads count for player movement only: `collides()`, plus the step-back and snap checks in `neon-world.js`.
    `walkable()` and `NeonCity.blocked` are unchanged, so where items, patrols and pockets are placed stays exactly
    the same.
- **Deck names** (owner: "can't type every character"). The global key handler took W, A, S, D, the arrow keys and M
  (map) as game keys, even inside the favourite-deck name box, so those letters never reached it. `typingKey()` in
  `index.html` now skips keys typed into text boxes; `touch-controls.js` does the same.
- `neon-world-pathing`'s random walks count an item's pad as ground. New `tests/item-reach.test.cjs` covers all six worlds, the pads, a sampled approach simulation (under 14% near
  misses everywhere) and `typingKey()`. Also checked in the browser: a Vespera chest opens by holding two arrow keys,
  and a deck name with W/A/S/D/M and the arrow keys saves as typed.

## Round 274: the Noon Toller walks

- The owner sent an eight-frame walk for Solaris's mini-boss, the Noon Toller (`galeSovereign`). It holds its hammer
  in both hands. The source strip is `assets/monsters/elaris/src/noon-toller-walk8.png`.
- The owner anchored every frame on the upper body with the feet on one baseline, so frames 1, 3, 5 and 7 are cut
  with one shared window, as for the Dust Devil and Data Wisp. The result is `assets/monsters/elaris/noon-toller.png`
  (replacing the old sheet), then padded. The cycle is .8s, down from 1.2s, to match the owner's timing.
- `SPRITE_VERSION` 274. New `tests/noon-toller.test.cjs`.

## Round 273: the Data Wisp orbits

- The owner sent an eight-frame orbit for Neon Aftermath's Data Wisp (`cryptWisp`): bronze fragments circling a steady
  cyan-white core. The source strip is `assets/monsters/city/src/data-wisp-orbit8.png`.
- The owner aligned every frame on the core, so frames 1, 3, 5 and 7 are cut with one shared window, as for the Dust
  Devil (Round 272). This keeps the core still. The result is `assets/monsters/city/data-wisp.png`, then padded. It is a
  plain `WILDLIFE_ART` entry (.8s cycle) with no battle poses yet.
- Vespera's Arc Wisp and Chronospire's Rust Wisp borrow its art, so they animate too, recoloured as before.
- `SPRITE_VERSION` 273. New `tests/data-wisp.test.cjs`; `elaris-wildlife` now checks the Reactor Mauler as a still city picture.

## Round 272: the Dust Devil spins

- The owner sent an eight-frame spinning glide for Solaris's Dust Devil (`stormMoth`). It has moving sand ribbons,
  orbiting stones and a curled funnel tip. The source strip is `assets/monsters/elaris/src/dust-devil-spin8.png`.
- The owner aligned every frame on the cyan eyes, so frames 1, 3, 5 and 7 are cut with one shared window instead of
  `compose_sprite_sheet.py`, which centres each pose on its base and would make the eyes jitter. The window puts the
  funnel tip near the frame's bottom like the other creatures. The result is `assets/monsters/elaris/dust-devil.png`
  (replacing the old sheet), then padded. The cycle is .8s, up from .7s, to match the owner's timing.
- `SPRITE_VERSION` 272. New `tests/dust-devil.test.cjs`.

## Round 271: the Dune Scorpion scuttles

- The owner sent an eight-frame, right-facing scuttle for Solaris's Dune Scorpion (`blightAntler`). The source strip is
  `assets/monsters/elaris/src/dune-scorpion-walk8.png`.
- Frames 1, 3, 5 and 7 are composed into `assets/monsters/elaris/dune-scorpion.png` (replacing the old sheet), then
  padded. The cycle is .8s, down from 1.2s, to match the owner's timing.
- `SPRITE_VERSION` 271. New `tests/dune-scorpion.test.cjs`.

## Round 270: the Mirage Ibis walks

- The owner sent an eight-frame, right-facing walk for Solaris's Mirage Ibis (`drownedHeron`). It steps with folded
  wings, an upright ankh staff and a faint mirage fringe. The source strip is
  `assets/monsters/elaris/src/mirage-ibis-walk8.png`.
- Frames 1, 3, 5 and 7 are composed into `assets/monsters/elaris/mirage-ibis.png` (replacing the old sheet), then
  padded. The cycle is .8s, down from 1.4s, to match the owner's timing.
- `SPRITE_VERSION` 270. New `tests/mirage-ibis.test.cjs`.

## Round 269: the Solar Scarab walks

- The owner sent an eight-frame, right-facing walk for Solaris's Solar Scarab (`cinderFox`). It is based on the
  old four-frame sheet and keeps the sun-emblem shell and sun orb. The source strip is
  `assets/monsters/elaris/src/solar-scarab-walk8.png`.
- Frames 1, 3, 5 and 7 are composed into `assets/monsters/elaris/solar-scarab.png` (replacing the old sheet), then
  padded. The cycle is .8s, down from .95s, to match the owner's timing.
- `SPRITE_VERSION` 269. New `tests/solar-scarab.test.cjs`.

## Round 268: the Lunar Enforcer glides

- The owner sent an eight-frame levitating glide for Neon Aftermath's mini-boss, the Lunar Enforcer (`moonKnight`).
  It has a rippling holographic cape, and its polearm stays upright. The source strip is
  `assets/monsters/city/src/lunar-enforcer-glide8.png`.
- Frames 1, 3, 5 and 7 are composed into `assets/monsters/city/lunar-enforcer.png`, then padded. It is a plain
  `WILDLIFE_ART` entry (.8s cycle) with no battle poses yet.
- `SPRITE_VERSION` 268. New `tests/lunar-enforcer.test.cjs`.

## Round 267: the Thorn Warden strides

- The owner sent an eight-frame, right-facing side walk for Neon Aftermath's final boss, the Thorn Warden
  (`thornWarden`). The source strip is `assets/monsters/city/src/thorn-warden-walk8.png`.
- Frames 1, 3, 5 and 7 are composed into `assets/monsters/city/thorn-warden.png`, then padded. It is a plain
  `WILDLIFE_ART` entry (1.1s cycle) with no battle poses yet. It replaces the still `assets/monsters/thorn-warden.png`
  on the map and in battle.
- `SPRITE_VERSION` 267. New `tests/thorn-warden.test.cjs`.

## Round 266: Vespera's Armor +10%; Hack crashes at a fixed 5; the Crown Observer hovers

- The owner asked for 10% more Armor on Vespera's enemies. `ARMOR_WORLD_MULT` in `assets/enemy-armor.js` multiplies
  a world's Armor and rounds it. Vespera's regulars go from 5–8 to 6–9 and its bosses from 10–11 to 11–12. Traits
  such as Hardened still add on top. Other worlds are unchanged.
- The owner sent an eight-frame hover for Neon Aftermath's Crown Observer (`crownEye`). The source strip is
  `assets/monsters/city/src/crown-observer-glide8.png`.
- Frames 1, 3, 5 and 7 are composed into `assets/monsters/city/crown-observer.png`, then padded. It is a plain
  `WILDLIFE_ART` entry with no battle poses yet.
- Chronospire's Clockwarden borrows its art, so it animates too. The Crown Sentinel keeps its still picture.
- `SPRITE_VERSION` 266. New `tests/crown-observer.test.cjs`.
- Difficulty lab, Vespera, all builds (win %, smart / naive): regular fights 82 / 14 → 81 / 11, bosses 38 / 0 → 35 / 0.
- **⌁ Hack** (owner request): every crash needs 5 Glitch. Crashes no longer patch the enemy (the old +2 Glitch per
  crash is gone). The 🛡 Firewall affliction still wipes Glitch but no longer raises the crash point. The guide,
  logs and tray say so (`assets/world-mechanics.js`); `world-mechanics` test updated. Neon Aftermath in the lab:
  regular 69 / 31 → 68 / 29, bosses 38 / 7 → 38 / 7.

## Round 265: no two enemies fight the same way

- The owner asked that every new enemy feel different. Inside each world, no two enemies share a move
  pattern, a trait or (for regular enemies) an affliction. No enemy anywhere has the same full kit
  (pattern, trait and afflictions) as another. The code is in the new `assets/enemy-traits.js`, loaded
  after `armor-hud.js`.
- **Traits.** Every species has one trait (`SPECIES_TRAIT`). It shows as a chip by the enemy's name, and the
  chip's bubble explains it; a pair's partner shows its own. There are 20 traits:
  - Attack: 😤 Frenzy (+8% attack per attack), 💢 Wrath (+20% below half health), 📯 Rally (+30% after a
    guard or charge turn), ⚖ Punisher (+25% if you have no Block), ⚔ Twin strike (an extra 30% hit after
    Strike), 🔋 Overcharged (charged strikes +25%), 🔩 Drill (ignores your Armor).
  - Defense: 🪨 Stoneskin (Block of 12% of its attack each turn), 👻 Phasing (the first damaging card each turn
    deals −30%), 🛡 Resistant (non-elemental cards −25%), 🧱 Hardened (+50% Armor), 🧊 Brittle (each damaging
    card cracks 1 Armor until its turn ends; a weakness).
  - Sustain: 💚 Regeneration (2% a turn), 🩸 Bloodthirst (heals half the HP it takes), 💀 Undying (gets back up
    once at 20%), 🫧 Purging (halves Poison and Burn on it).
  - Disruption: 🌵 Thorns (12% of its attack back per damaging card), 🌀 Aether drain (−2 Aether per hit),
    ⚡ Static field (on odd turns the first card costs 1 more), 👁 Menacing (−1 energy on turn 1).
- **Patterns.** Every regular species has its own move cycle (`SPECIES_PATTERN`), and so do Chronospire's three
  bosses, which used the default pattern before. Other bosses keep their patterns. Neon Aftermath's patrols
  have no element, so their patterns have no charged strike.
- **Afflictions.** The Chronospire Wisp now casts Static and the Lag Wraith casts Shackle, so no two regular
  Chronospire enemies share one.
- The first trait pass was far too harsh (city bosses at 15–31% for smart play). Regeneration, Stoneskin,
  Static field, Wrath, Phasing and Twin strike were softened, and boss and regular health re-tuned
  (`BALANCE.normalHp`, `bossHp` and `miniBossHp` in `assets/expansion.js`; Sky Isles and Elaris in
  `assets/tile-worlds.js`). Solaris stays near its reference.
- Difficulty lab, all builds averaged (win %, smart / naive):

  | World | Regular, smart | Regular, naive | Bosses, smart | Bosses, naive |
  |---|---|---|---|---|
  | Neon Aftermath | 69 | 31 | 38 | 7 |
  | Solaris | 76 | 28 | 42 | 9 |
  | Sky Isles | 67 | 27 | 39 | 3 |
  | Elaris | 62 | 14 | 42 | 1 |
  | Vespera | 82 | 14 | 38 | 0 |
  | Chronospire | 72 | 1 | 40 | 0 |

  By tree on bosses: Surge 39, Disruption 47, Resolve 36, Hybrid 25. Health now: regulars city .85, Vespera .84.

- The test harness turns traits and species patterns off unless `TRAITS=1` (like tempers), so older tests keep
  their exact numbers; `useEnemyTraits(on)` switches them at runtime. New `tests/enemy-traits.test.cjs` (runs with them on). It checks that every enemy has a trait, the uniqueness rules, and how
  Thorns, Phasing, Static field, Undying, Regeneration, Frenzy and Punisher behave.

## Round 264: the Phase Shade is animated

- The owner sent an eight-frame, right-facing glide for Neon Aftermath's Phase Shade (`shade`). The source strip is
  `assets/monsters/city/src/phase-shade-glide8.png`.
- Frames 1, 3, 5 and 7 are composed into `assets/monsters/city/phase-shade.png`, then padded. It is a plain
  `WILDLIFE_ART` entry with no battle poses yet.
- The enemies that borrow its art animate too, recoloured as before: Vespera's Ion Shade and Resonant Phantom,
  and Chronospire's Lag Wraith and Paradox Twin.
- `SPRITE_VERSION` 264. New `tests/phase-shade.test.cjs`.

## Round 263: Solaris is the reference difficulty

- The owner said Solaris is the difficulty they like most. Nothing in Solaris changes.
- CLAUDE.md now records it as the reference: about 72% on regular fights and 41% on bosses for the
  average build, and 24% / 7% for the naive player (Round 262). Future tuning keeps Solaris there and
  brings the other worlds toward it.

## Round 262: Armor that matters, and fights you win by playing well

- **Owner requests:** make Armor matter (or remove it); show and feel enemy Armor, always near its health;
  hit the difficulty targets; never win a fight by just playing cards without countering, comboing or a
  Pressure-and-heal plan.
- **Your Armor grows with the world** (new `assets/armor-scale.js`). Plating's flat 1/2/4/6/8 blocked two
  thirds of a Neon Aftermath hit and about 15% of a Chronospire one.
  - Plating now gives 1/2/3/4/5 base Armor, gear adds its own, and the total is multiplied per world
    (×1 Neon Aftermath, 1.5 Solaris, 1.7 Sky Isles, 2.2 Elaris, 2 Vespera, 2.6 Chronospire).
  - Full Plating is about a quarter of a regular hit from Solaris on (5 → 13 Armor).
  - A first try at 40% everywhere made the late worlds near-certain wins (bosses 80-93%).
- **Enemy Armor, felt and seen:**
  - It is roughly doubled after Neon Aftermath (`ARMOR_BY_WORLD`, `assets/enemy-armor.js`): Solaris 2-4,
    Sky Isles 3-5, Elaris 4-7, Vespera 5-8, Chronospire 6-10; mini-bosses and bosses carry more.
  - New `assets/armor-hud.js`: the enemy's Armor shield always sits beside its health bar (0 shows dimmed).
  - Every hit Armor softens shows a 🛡 −N popup for the card just played, and the shield pulses.
    Pierce, Sunder and Breach Spike now count.
- **Charged strikes hit harder:** ×2.1 for regular enemies (was 1.8) and ×1.7 for bosses (was 1.5). An
  uncountered charged strike now hurts, which is what separates good play from bad.
- **A naive player in the Difficulty lab** (`POLICY: 'naive'`, `botTurnNaive` in `assets/sim/bot.js`): it
  plays whatever comes first in hand while it has the energy. No counter timing, Weaken, side deck, Boost,
  Chain or Follow-through order, and no planned Block or healing.
- **Re-tune:** regular-enemy health (`normalHp`; Elaris and the Sky Isles in `tile-worlds.js`) and boss and
  mini-boss health (`bossHp`, `miniBossHp`, now per world).

| World | Regular: smart / naive | Bosses: smart / naive |
|---|---|---|
| Neon Aftermath | 75% / 32% | 48% / 9% |
| Solaris | 72% / 24% | 41% / 7% |
| Sky Isles | 66% / 11% | 37% / 1% |
| Elaris | 74% / 15% | 42% / 2% |
| Vespera | 76% / 12% | 45% / 0% |
| Chronospire | 70% / 1% | 47% / 0% |

- **Reading the table.** Smart is the average of the 16 lab builds × 2 play styles, regular fights sampled.
  Trees on bosses: Surge 46%, Disruption 47%, Resolve 41%.
  - The naive player loses nearly every boss fight.
  - It still wins some regular fights early: Neon Aftermath's first levels are tutorial fights, and
    Solaris's patrols lose to raw damage a quarter of the time.
- New `tests/armor-scale.test.cjs`; `plating-armor` follows the new wording.

## Round 261: ⛓ Chain

- **The keyword.** The owner chose option 1 of the chain proposals: a shared ⛓ Chain counter with small fixed
  thresholds, in the manner of Slay the Spire's Shuriken and Follow-Up rather than Magic's open-ended Storm.
- **New `assets/chain.js`** (after `card-mechanics.js`):
  - Every card you play by hand this turn adds a link. Side cards, pitching and Suspend's automatic plays
    don't, as with Follow-through. A card that couldn't be played adds none.
  - A card with **⛓ Chain N** gets its bonus when at least N cards were played before it this turn.
  - Ready cards glow blue in hand, and a ⛓ N chip beside the turn badge shows the count (only for decks
    holding Chain cards). The count resets each turn.
  - The bonus only applies in the fight (`liveBattleCard`), so reward screens and the deck viewer show the
    printed numbers. The rules text names the bonus.
- **Existing cards with Chain:**
  - Chain Lightning: Chain 3, +1 hit.
  - Clockwork Volley: Chain 3, +2/+2/+3/+3 damage per hit.
  - Spark: Chain 3, double damage.
  - Scarab Swarm: Chain 3, +2/+2/+3/+3 Poison.
  - Arc Jab: Chain 2, +1 Aether.
- **Unchanged:** Gust Chain keeps its own 🪶 Tailwind rule (the Sky Isles' flavour), and Cinder Lance's ✸ Daze
  keeps its two-Lance rule.
- New `tests/chain.test.cjs`.

## Round 260: a small buff for Resolve

- The owner asked for a small Resolve buff after Round 259 left the tree trailing (34% on bosses, against
  44% for Surge and 43% for Disruption).
- Changes, all in Resolve's own paths (no other lab build takes them):
  - **Bulwark Doctrine:** Defense cards +2 / +4 / +6 Block (was +1 / +2 / +4).
  - **Siphon Edge:** your first attack each turn heals 2 / 4 (was 1 / 2).
  - **Fortress Protocol:** keeps up to 10 unused Block (was 6).
  - **Second Wind:** heals 15% of your max health, at least 6 (was a flat 6).
  - **Unbreakable:** start each fight with 10 Block (was 6).
- **Difficulty lab** (Resolve builds, every world): regular fights 72% → 77%, bosses 34% → 41%.
  - R·Thorns 29 → 40, R·Leech 40 → 47, R·Retain 42 → 52, R·Fortress 30 → 38.
  - Old·Resolve stays at 29% (it takes none of these talents).

## Round 259: the Disruption tree reworked

- **Request.** The owner asked to test the Disruption tree and improve it if it was lacking: its early points
  should be useful to every build, and its later talents should be about a large deck, deck cycling and
  elemental attacks.
- **Measured** with the Difficulty lab (16 builds × 2 play styles, every world, tempers on). Disruption builds
  won 31% of boss fights, against 51% for Surge and 44% for Resolve. They did worst in Neon Aftermath
  (4-13%), where Weaken took only 6-15 off one hit.
- **Lab fix.** The bot spent Weaken once, on turn 1, so Jammer Reserve's extra charges were never used. It
  now saves Weaken for a charged or heavy hit (`useWeakenNow`, `assets/sim/bot.js`).
- **Early points, useful for all builds:**
  - **Weaken** has 2 charges per encounter (Jammer Reserve adds up to 2 more).
  - Weaken takes the larger of its flat amount and 20% of the enemy's attack (+4% per Deep Interference
    rank, 40% at rank 5), so it keeps up with late enemies.
  - **Suppression Field** is 10% per rank (was 7%).
  - **Counter Weave** returns 10/20/40% of the strike a counter cancels (at least 2/4/8).
- **Deep talents.** They keep their old ids, so saved points stay where they were:
  - **Large deck:**
    - **Arsenal** (was Static Silence; needs Deck Matrix 3): attacks deal +1 damage for every 5 cards in your deck.
    - **Grand Library** (was Dominion): the first time each card is played in an encounter, its damage and Block are +25%.
  - **Deck cycling:** **Flow State** (was Surge Battery; needs Foresight): every card you draw during your
    turn adds +3 to your next attack (up to +15). The opening draw doesn't count.
  - **Elemental:**
    - **Prism Shift** (was Reflux): an elemental attack of a different element than your last one draws a
      card and gives +1 energy (once per turn per rank).
    - **Prismatic Cascade** (was Null Field): elemental attacks deal +20% for each different element used
      this encounter (up to +80%).
  - Paths shown on the tree: Weaken & Suppression, Large deck, Deck cycling, Energy, Elements & counters.
- **Lab builds.** D·Silence became D·Library, D·Counter became D·Prism, and D·Draw takes Flow State. A
  large-deck build fills its extra slots with the previous world's cards.
- **Boss HP.** Every boss and mini-boss has +12% health (`bossHp`, `miniBossHp`), because the stronger
  Weaken helps many builds.

| Tree | Regular before → after | Bosses before → after |
|---|---|---|
| Surge | 72% → 76% | 51% → 44% |
| Disruption | 66% → 78% | 31% → 43% |
| Resolve | 67% → 72% | 44% → 34% |

- **Per world:** the all-build boss average is 31-46% (it was 37-46%). Chronospire's bosses are the lowest at 31%.
- **Still to watch:**
  - D·Library is the strongest build late on (69% on bosses).
  - Resolve now trails (34% on bosses): it gains little from Weaken and pays for the boss health.
- `tests/talent-matrix.test.cjs` covers every new talent.

## Round 258: the Tunnel Borehound is animated

- The owner sent an eight-frame, right-facing walk for Neon Aftermath's Tunnel Borehound (`burrower`), on
  transparent 704×704 frames. The source strip is `assets/monsters/city/src/tunnel-borehound-walk8.png`.
- Frames 1, 3, 5 and 7 are composed into `assets/monsters/city/tunnel-borehound.png`, then padded. It is a
  plain `WILDLIFE_ART` entry: it walks on the map and in battle, with no attack or hurt poses yet.
- `SPRITE_VERSION` 258. New `tests/tunnel-borehound.test.cjs`.

## Round 257: the Briar Sentinel's new walk; the Ember Jackal faces the right way

- **Briar Sentinel.** The owner sent an eight-frame side-on walk for it (transparent, 4×2). Frames 1, 3,
  5 and 7 replace its map walk (`assets/monsters/city/briar-sentinel-walk.png`). The source is in
  `assets/monsters/city/src/briar-sentinel-walk8.webp`. Its battle poses are unchanged.
- **Ember Jackal fix.** Creature art is drawn facing right: the map flips a sprite when it walks left, and
  battle flips it to face the player. The Ember Jackal's sheets (Round 252) faced left, so it walked
  backwards and faced away from you in battle. Each frame of both sheets is now mirrored in place, so
  the frame order and poses stay the same.
- `SPRITE_VERSION` 257.

## Round 256: three favorite decks

- The owner asked for favorite decks: build several and switch with one click, with three slots on the Deck page.
- New `assets/deck-presets.js` adds a FAVORITE DECKS panel at the top of the Deck Workshop with three named slots.
  Each slot keeps a main deck and a side deck.
  - **Save current** (or **Save here** on an empty slot) stores what you are playing now.
  - **Use** switches to that deck in one click. The slot in use is outlined and marked ✓ In use.
  - **✎** renames a slot inline (Enter saves, Escape cancels, up to 18 characters).
- **Loading** leaves out cards no longer in your collection, keeps the copy limit, trims to today's deck
  and side-deck sizes, and refuses a deck that would fall below the minimum. It's not allowed during a fight.
  A toast says what was left out.
- **Saving:** stored in the save as `state.deckPresets`. New `tests/deck-presets.test.cjs`.

## Round 255: the Circuit Thornling is animated

- The owner sent an eight-frame walk for Neon Aftermath's Circuit Thornling (`thornling`), on
  transparent 704×704 frames. The sources are in `assets/monsters/city/src/` (`circuit-thornling-walk8.png`).
- Frames 1, 3, 5 and 7 are composed into `assets/monsters/city/circuit-thornling.png`, then padded.
- It is a plain `WILDLIFE_ART` entry (it scuttles on the map and in battle; there are no attack or
  hurt poses yet). Vespera's Prism Thornling borrows it, recoloured as before.
- `SPRITE_VERSION` 255. New `tests/circuit-thornling.test.cjs`.

## Round 254: effects as chips on the battle screen

- The owner asked for less text on the battle screen: every effect one or two words, with the full
  description in a pop-up bubble on hover.
- New `assets/battle-chips.js` rewrites the fight after each redraw (`compactBattle()`):
  - **Intent bubbles.**
    - "Enemy move next turn:" becomes "Next turn"; a pair's bubbles show the enemy's name, with 🎯 on
      the target.
    - Move names are short ("Charging", "Cataclysm", "Shearing strike"), with the full name in the bubble.
    - "45 damage · counter window" becomes "45 dmg" and a ◈ Counter chip.
    - Every effect line becomes a chip: afflictions, with their answers, named after the move's rider
      (`afflictionLine` tags them); ⚔ Pressure; 🗡 Swipe 9; 🌪 Shear; the 🔥 Fierce / 🛡 Hardy temper.
  - **Top line:** "⚔ name" and an element chip.
  - **Battle log:** one 📜 Log chip holding the entries.
  - **Aether:** "+3 / turn".
  - **Bounty:** "★ Swift ◇8".
  - **Mechanic trays:** the note moves into the bubble, and "How Heat works" becomes "?".
  - **Hand hints:** they become ⓘ.
  - **Titles:** title tooltips outside the cards use the same bubble.
- **The bubble.** It opens on hover or keyboard focus, and a tap opens or closes it on phones (the
  hover a tap sends is ignored). It stays on screen and closes on scroll. Card faces are unchanged.
- New `tests/battle-chips.test.cjs` (desktop and phone); `battle-header` follows the new top line and log.

## Round 253: a fair Difficulty lab, fights that vary, and a re-tune

The owner asked how an attack-only deck with Surge talents does, then for win rates nearer 40%.
Measuring it turned up a lab bug that changes every past difficulty number.

- **Lab bug, fixed.** `simFight` sized the deck before counting the bosses already beaten, so
  since deck slots began counting bosses (Rounds 163 and 233) every simulated deck was cut to 6 cards
  (plus Deck Matrix), and the 6 were the oldest cards in its list. With full decks most builds won
  90-100% of regular fights, and bosses tuned against the thin decks were far too easy or too hard.
- **Lab decks.** The later worlds now play the deck a player would hold there (`SIM_DECKS` in
  `assets/sim/lab.js`): that world's best attacks and Block, a Prismatic Counter and a heal. Solaris
  keeps Neon Aftermath's upgraded cards at the front, since its deck holds only 8.
- **Fights vary** (`assets/enemy-temper.js`). Enemy moves were fixed, so a build either beat a boss
  nearly always or almost never. Now:
  - each enemy rolls a temper when the fight starts and shows it in its name: one in four is
    🔥 Fierce (hits 20% harder, 15% less health), one in four 🛡 Hardy (25% more health, hits 15%
    softer);
  - every attack rolls up to ±15%, fixed per turn, so the intent shows the exact number;
  - Neon Aftermath's levels 1-3 stay plain, for new players.
  Tests run without these unless `TEMPER=1` (the lab scripts set it). Builds stuck at 0% or 100%
  against a boss fell from most of them to about a quarter to a half.
- **Surge trims (slight).**
  - Lethal Focus: +35% crit damage per rank (was +50%; ×2.7 at most).
  - Exploit Weakness: +20% per rank (was +30%; +90% at most).
  - Executioner Protocol: +50% (was +75%).
  - Stormcaller: the first elemental card each turn costs 1 less (it made 2-3 energy cards free).
- **Re-tune** to the lab's old targets with the fixed lab (16 builds × 2 play styles):
  - Regular fights: about 70% for the average build in every world (`normalHp`, and `normalAttack`,
    now a per-world multiplier). Neon Aftermath's levels 1-2 stay at 100%; level 4 has an entry
    ramp.
  - Bosses and mini-bosses: about 35-50% (each boss's `perEnemy` health).

| World | Regular (avg) | Mini-bosses | Final boss |
|---|---|---|---|
| Neon Aftermath | 74% | Lunar Enforcer 53%, Crown Sentinel 44% | Thorn Warden 45% |
| Solaris | 68% | Cistern Warden 35%, Noon Toller 41% | Sun Pharaoh 34% |
| Sky Isles | 70% | Stormbell Warden 48%, Featherfall Matriarch 44% | Zenith Roc 34% |
| Elaris | 70% | Tidebound Warden 41%, Gale Sovereign 36% | Bloom Tyrant 39% |
| Vespera | 71% | Arc Sentinel 40%, Resonant Phantom 38% | Tempest Colossus 43% |
| Chronospire | 64% | Clockwarden 47%, Paradox Twin 45% | Chronarch 42% |

- **The attack-only build** (attacks and heals, no Block, every point in Surge) still wins most boss
  fights (75-100%), and 54-96% of regular fights. It is not near the tipping point the variance
  works on: a full Surge tree late in the game out-races the bosses. Talent trims, a lower Pressure
  cap, and bosses that hit harder with less health each moved it little. Solaris is the exception
  (Cistern Warden 17%).
- `tests/enemy-temper.test.cjs` is new; `talent-matrix` and `card-variety` tests follow the new numbers.

## Round 252: the Ember Jackal is animated

- The owner sent two sheets for Neon Aftermath's Ember Jackal (`emberling`): four battle poses
  (stand, rearing with a hind leg up, lunging with a front paw raised, stand) and an eight-frame
  walk, both already transparent. Sources are in `assets/monsters/city/src/`.
- Composed with `tools/compose_sprite_sheet.py` into `assets/monsters/city/ember-jackal.png`. The
  walk uses frames 1, 3, 5 and 7 in `ember-jackal-walk.png`. Both are padded with
  `pad_sprite_frames.py`.
- It is a `WILDLIFE_ART` entry with `poses: { attack: 2, hurt: 1, walk }`, like the Briar Sentinel.
  The old `assets/monsters/ember-jackal.png` stays as the base fallback.
- `SPRITE_VERSION` 252. New `tests/ember-jackal.test.cjs`.
- Fixed a flaky `tests/charge-swipe.test.cjs`. It picked a random Solaris enemy, and fire enemies add
  🥵 Sunstroke on top of the swipe. It now picks one of another element.

## Round 251: the hero's new walk

- The owner sent four 3×3 sheets for the hero: walking away, left, right and toward the camera. Each
  has a standing pose and an eight-frame walk, on transparent backgrounds.
- `tools/build_hero_sheet.py` builds `assets/characters/protagonist-walk9.png`, 9×4 frames of 256px:
  rows down, left, right, up; columns standing, then the walk.
  - Each pose takes the shapes whose centre falls in its cell of the source grid, because
    neighbours touch.
  - All are drawn at one scale on one baseline, centred on the head and torso, so the body doesn't
    jitter as the legs swing.
  - The sources are kept in `assets/characters/src/`; the old generated 4×4 sheet moved to
    `unused assets/`.
- `animateHero` (`index.html`):
  - Steps through the eight walk frames (85 ms each) and shows the standing pose when idle.
  - Facing follows the way the hero actually moves, so tap-to-move routes turn him too (before,
    only the arrow and WASD keys did).
  - A tap route doesn't move him every frame, which kept restarting the gait on its first step. Now
    only a pause of 0.15 s stops it.
- New browser test `tests/hero-walk.test.cjs`.

## Round 250: Solaris's bosses at about 30%

- Owner request: bring Solaris's bosses to about 30% wins. They were 31% (Cistern Warden), 14% (Noon
  Toller) and 9% (Sun Pharaoh) typical in the Difficulty lab, with gear.
- HP multipliers (`BALANCE.perEnemy`): Noon Toller 1.35 → 1.32, Sun Pharaoh 0.96 → 0.86. The
  Cistern Warden is unchanged.
- Checked with the lab at 6 fights per build and style: Cistern Warden 30%, Noon Toller 32%, Sun
  Pharaoh 31%. The trials (4 fights) were noisy, so the final values were checked with more fights.

## Round 249: no stretched creatures on the map

- The owner saw some enemies drawn stretched. Measured in the browser, every creature on every map:
  33 of 135 were 33% too wide, square boxes for 3:4 sprite-sheet frames.
  - **Every mini-boss and final boss in the tile worlds.** Boss nodes give their sprite a square
    142px box, sized for Neon Aftermath's boss pictures. Creature bosses now get a 3:4 box (128×171)
    (`elaris-wildlife.js`).
  - **Every pair partner** (Round 247's CSS forced its sprite into the node's square). The partner
    now uses the same 3:4 box as any patrol.
- Regular patrols and Neon Aftermath's pictures were already right. The battle screen shows no
  enemy picture, so it was not affected.
- New browser test `tests/sprite-aspect.test.cjs`: no creature sprite on any map is drawn more than
  6% off its frame's shape.

## Round 248: a pair walks side by side, without overlapping

- Owner request: a group's units should stand close together but never overlap.
- The partner is drawn full size right beside the leader with a small gap (about 10px between the
  sprites), on the side the leader walks away from.
- The patrol loop turns only the leader's sprite (`--enemy-facing`); a small frame loop in
  `enemy-pairs.js` copies that onto the pair, so the partner swaps sides when the patrol turns.
- Checked in the browser: no overlap either way.

## Round 247: more pairs, walking together

- Owner request: pair the enemies so the two walk together in the room, and more pair patrols from
  the Sky Isles on.
- 70% of regular patrols from the Sky Isles on are now pairs (was half). On the map the partner
  walks with its leader as one patrol, full size, instead of a small figure on its shoulder.
- `enemy-pairs` test: it clears a Swipe's discard before switching target. With Round 246's offset
  the partner can charge on turn 1, and its Swipe's discard rightly holds back a switch.

## Round 246: a pair's charged strikes come on different turns

- The owner found it too hard to counter two charged strikes at once. The second enemy of a pair now
  runs its move pattern offset (`b.patternShift`, read by the base `enemyPlan` in
  `encounter-depth.js`), chosen when the fight starts (`staggerShift` in `enemy-pairs.js`) as the
  first offset with no shared charged-strike turn over the next dozen turns.
- So one enemy charges while the other attacks or guards, and a single Prismatic Counter can answer
  each charged strike in turn. In every pair fight in all four worlds no turn has both charged
  strikes (checked in `tests/enemy-pairs.test.cjs`).

## Round 244: enemy Armor grows with the worlds; the pair panel shows Armor

- The owner noticed enemies hardly showed Armor any more. Only Neon Aftermath's species had real
  Armor (Round 1, 0-6). Later worlds grew HP and attack instead, while cards grew to 8-16 damage, so
  their 0-2 Armor barely mattered, and the battle screen hides it at 0.
- `assets/enemy-armor.js`: every enemy after Neon Aftermath has at least its world's Armor.
  - Regular enemies range from the low to the high end of the world's range, rising toward the far
    side (`regionDistanceFrac`): Solaris 1-2, Sky Isles 2-3, Elaris 2-4, Vespera 3-5, Chronospire 4-6.
  - Elites +1; mini-bosses the high end +2; final bosses +3.
  - Solaris's bosses keep their own Armor: its cards are still small, and they were already hard.
  - A species whose own Armor is higher keeps it. Both of a pair are armored.
  - Pierce and Breach Spike now count for more.
- **HP compensation:** enemies that gained Armor have less HP, per world (`ARMOR_HP_FACTOR`):
  Solaris 95%, Sky Isles 88%, Elaris 75%, Vespera 80%, Chronospire 82%. Tuned in two Difficulty lab
  passes (with pairs at 70%). Typical wins:
  - Bosses: Zenith Roc 22%, Bloom Tyrant 38%, Tempest Colossus 19%, Chronarch 25% (target 22-36).
    The Bloom Tyrant was 53% before.
  - Regular enemies mostly 70-100%. A few late species are 33-56%: Storm Moth, Static Fox,
    Pendulum Stag.
  - Mini-bosses 47-81%, above target as after Round 240.
  - Solaris's bosses were already under target before this round (Noon Toller 14%, Sun Pharaoh 9%);
    left for the owner.
- **Fix:** the second enemy's panel in a pair fight now shows its Armor (🛡 N).
- New `tests/enemy-armor.test.cjs`.

## Round 245: a pop-up when a Swipe makes you discard

- The owner found it unclear when a Swipe happens. Now the turn after one opens with a pop-up:
  "<enemy> swiped at you", how many HP it took (and how much was blocked), and your hand to pick
  the card to discard.
- Clicking a card discards it and closes the pop-up. Closing the pop-up without picking leaves the
  choice on the battle screen as before. Pair partners' swipes open it too; the simulator's bot
  skips it (`swipePopup` in `assets/charge-swipe.js`).
- `charge-swipe` test checks the pop-up's text; checked in the browser on desktop and phone.

## Round 243: pairs of enemies from the Sky Isles on

- The owner asked for regular enemies that are harder without being boring or too hard. Of the
  options offered, they chose pairs of enemies, starting in the Sky Isles, with a new battle
  tutorial and without making the battle screen taller.
- `assets/enemy-pairs.js`:
  - **Which patrols:** half of the regular patrols in the Sky Isles, Elaris, Vespera and
    Chronospire are two enemies (`pairMateFor`; fixed per patrol and journey). The partner is a
    species from a neighbouring zone. Bosses, mini-bosses and elites never pair.
  - **On the map:** the partner stands beside the patrol, with "×2 · A + B" in its name.
  - **In battle:**
    - Both act every turn. Block and Armor protect you from both.
    - Your cards and the effects on an enemy (Burn, Poison, Weaken, Freeze, Hack, the Prismatic
      Counter) apply to your target, which you switch by clicking the other panel.
    - When one falls the other fights on. Beating both wins, with 1.5× XP.
  - **How it runs:** the target lives in the usual battle fields. The other enemy's fields wait in
    `b.pair.other` and are swapped in (`withPairMate`) to read its intent or let it act
    (`pairMateActs`: attacks, charged strikes, Block, afflictions, Swipe, Shear). It acts first at
    the end of your turn, then the turn resolves as usual.
  - **Screen:** the same height or less. The enemy panel splits in two side by side (the target
    outlined in gold), and the two intent bubbles show each enemy's next move instead of one
    enemy's next two.
  - **Tutorial:** the first pair fight opens a short guide (`state.tips.pairs`).
- **Strength:** each of the pair has part of a lone enemy's HP and attack:
  - Sky Isles 70%/78%
  - Elaris 72%/80%
  - Vespera 82%/87%
  - Chronospire 72%/80%

  Tuned with the Difficulty lab on regular encounters with every patrol a pair. Typical pair-fight
  win rates: Sky Isles 68%, Elaris 67%, Vespera 73%, Chronospire 73%, against 93-100% for single
  enemies. With half the patrols paired, regular encounters come to roughly 80-85%.
- **Known limit:** when your target dies at the end of a turn from Burn or Poison, the other enemy
  can act twice that turn.
- New `tests/enemy-pairs.test.cjs`.

## Round 242: enemies swipe while they charge

- The owner asked for something to happen during an enemy's charge-up turn, for example a swipe that
  forces a discard.
- 🗡 **Swipe** (`assets/charge-swipe.js`):
  - On a charge turn ("Gathering … energy") the enemy now swipes for 30% of its attack, rounded up.
    Block and Armor apply as usual.
  - At the start of your next turn you discard 1 card of your choice. It uses Sift's discard screen
    (any card in hand may go; nothing else can be played until you choose).
  - The intent shows it a turn ahead. Frozen or silenced enemies don't swipe.
  - Neon Aftermath's patrols have no element and never charge, so there it comes only from its
    elemental bosses. From Solaris on, every charging creature swipes.
- `cycle-card.js` labels the discard by its cause (`b.siftReason`: Sift or Swipe).
- New `tests/charge-swipe.test.cjs`.

## Round 241: Tailwind cards show their printed numbers outside the fight

- The owner reported Tailwind cards showing wrong values on the reward page and elsewhere.
- Cause: Tailwind, Growth and Discharge add their live bonus whenever a battle is loaded. The reward
  screen opens while the finished battle is still loaded, so a Gust Chain on offer added last turn's
  Tailwind to its damage.
- Fix (`liveBattleCard` in `assets/world-mechanics.js`): the live bonus applies only during a fight
  and only to that fight's own cards (hand, draw pile, discard, exhaust, or the card being played).
  Everywhere else a card shows its printed numbers (after the Round 240 boost in later worlds).
- New `tests/mech-live-values.test.cjs`.

## Round 240: attack cards +25% after Neon Aftermath

- Owner request: attack cards deal 25% more damage in every world after Neon Aftermath.
- `assets/attack-boost.js` scales each attack card's printed damage numbers (rounded) when a later
  world is configured, and puts them back in Neon Aftermath. So text, live bonuses and the damage
  dealt agree:
  - base damage;
  - Tempest Surge's damage per energy;
  - the damage in Tailwind, Follow-through, Amplify and Choose-one modes.

  Strike 6 → 8, Cleave 13 → 16, Tempest Surge 7 → 9 per energy, Gust Chain's Tailwind +2 → +3.
- Not scaled:
  - **Bulwark Bash** (it hits with your Block): the owner counts it as a defensive card.
  - **Defense cards and Skills:** Dusk Protocol's damage mode is unchanged.
  - **Block on hybrid attacks:** Silver Riposte and Lunar Edict scale their damage only.
  - **Talent, crystal and Boost bonuses:** added on top as before.
- Difficulty lab, typical win rate over 16 builds × 2 styles, before Round 237 → with Rounds
  237 and 240 (before Swipe, Round 242):
  - Mini-bosses mostly rose above their 34-50% target: Stormbell Warden 48 → 88, Tidebound Warden
    46 → 77, Gale Sovereign 40 → 59, Arc Sentinel 32 → 55, Resonant Phantom 47 → 66, Clockwarden
    36 → 63. Featherfall Matriarch 44 → 36 and Paradox Twin 41 → 47 held.
  - Final bosses: Zenith Roc 28 → 40, Bloom Tyrant 33 → 61, Tempest Colossus 41 → 30, Chronarch
    29 → 33 (target 22-36).
  - Regular enemies: 90-100% almost everywhere.

  Boss HP was not retuned; that is left to the owner.
- New `tests/attack-boost.test.cjs`.

## Round 239: Overdrive's button

- Owner request: the Overdrive button on the battle screen's encounter line is renamed
  "Overdrive - Double Value" (it was "Overdrive ×2"). It no longer sits right against the " · "
  before it: talent buttons on that line get an 8px gap (`layout-polish.css`). Echo and Overload
  get the gap too.

## Round 238: mechanic tags on the card, so the Deck screen shows them

- The owner asked for the Tailwind tag right after the card's description, because the Deck screen
  didn't show it. Round 229 drew it as a badge above the card, in battle only.
- Every world-mechanic card now carries its tag (⌁ HACK, ☀ HEAT, 🪶 TAILWIND, 🌱 GROWTH,
  ⚡ STORMCHARGE) as a small pill at the end of its rules text, wherever it is drawn: hand, Deck
  screen, rewards, merchant. Chronospire's ⏳ Suspend cards keep their own markings.
- It is added in a `cardHTML` wrapper in `assets/world-mechanics.js`. In battle a Growth card's
  pill still shows how far it has grown. The badge above the card and its spacers are gone.
- Tests: `mech-badge` checks the tag after the description in battle and in the Deck screen, on
  desktop and phone.

## Round 237: the Sky Isles push back on turtling: Shear and stronger damage over time

- **Why:** the owner found the Sky Isles too easy with a defensive build (save file at player
  level 25: Reactive Plating 5, which is 8 Armor, plus Block cards, gear and potions). The
  simulator played that save through every Sky Isles fight:
  - Regular enemies cost 0-2 HP, fights took 8-14 turns, and boss fights took 33 turns.
  - Sky Isles hits are 9-12, so 8 Armor took most of every hit before Block.
- **Options offered:** Shear, a rising storm, paying off defence, or an optional challenge. The
  owner chose Shear plus stronger statuses instead of the storm.
- 🌪 **Shear** (`assets/sky-storm.js`, Sky Isles only):
  - Every 3rd turn's attack ignores your Armor (Reactive Plating). Block from cards still stops it,
    and the intent says so.
  - While the turn resolves, the outermost `endTurn` sets `b.shearing`, and `scaledRank('plating')`
    reads 0.
  - The sim bot plans its Block for it.
- 🔥☣🩸 **Stronger damage over time, Sky Isles onward** (`assets/status-dots.js`). Armor and Block
  can't stop any of it; cleansing (Purifying Light, Static Shield) or healing answers it.
  - **Scorch** (new): Burn N for 3 turns, refreshing, not stacking (2, 2, 3, 4, 5, 6 by world).
    It uses the existing Burn, which now has a strength (`b.burnPower`, shown in the battle tags).
    A charged fire strike still burns for 2.
  - **Venom** (new): Poison +N, stacking to 3×N, until cleansed (1, 1, 2, 2, 3, 3).
  - **Bleed** now grows past Solaris: 2, 3, 4, 5, 6, 7.
  - Sky Isles enemies trade Crush and Barrage (both blunted by Armor) for these: Sunfeather Drake
    Scorch, Gale Harpy Bleed, Stormbell Warden Shackle + Scorch, Featherfall Matriarch Bleed +
    Headwind, Zenith Roc Empower + Scorch + Bleed.
  - Some enemies in Elaris, Vespera and Chronospire carry them too.
- **Effect on the owner's save:**
  - In a Sunfeather Drake fight, Scorch did 15 damage through Armor and Block, and Mend healed it
    back.
  - Gale Harpy and Thunderhorn Ram fights now cost about 13-22 HP of 59.
- The rising storm (enemy hits growing late in a fight) was built and measured, then dropped. Every
  setting killed the slow defensive deck in long boss fights.
- `tests/sky-storm.test.cjs`.

## Round 236: Sift, a deck-cycling card in every world

- The owner asked for a card in every world that cycles the deck: 0 energy, draw 1, discard 1 of
  your choice. While it was being built they added that the card just drawn is not a choice.
- **Sift** (⇄, Skill, 0 energy):
  - Draw 1 card, then discard 1 card you already held, your choice.
  - Upgrades: +1 Aether at level 1, draw 2 at level 2, both at level 3.
  - Like the Prismatic Counter, it is in every world's card rewards. New `assets/cycle-card.js`.
- **The choice:**
  - The hand waits: clicking a card you already held discards it, and the drawn card is dimmed
    and labelled "JUST DRAWN".
  - Nothing else can be played until you choose. Ending the turn ends the choice, since the hand
    is discarded anyway.
  - With nothing drawn, or only the drawn card in hand, there is no choice.
  - Discarding is not playing: no recap line, no Follow-through, no Pressure.
- It loads after `touch-controls` and `layout-polish`, so the choice owns the hand's taps in touch
  mode too, and the touch "Play" button is hidden while choosing.
- The sim bot discards the weakest card it may (`siftDefaultIndex`: junk first). The Difficulty
  lab's decks don't include Sift, so its numbers are unchanged.
- No painting yet: the card shows its ⇄ icon until art comes. The compendium's game frame is
  bumped to `round236`.
- Tests: new `tests/sift.test.cjs`; checked in the browser on desktop and phone.

## Round 235: new Sky Isles tiles with glass terraces

- The owner painted six Sky Isles tiles from the Round 232 prompts. They are in the same city,
  with grey glass terraces beside the deck where items stand. They are kept in
  `src/owner/` under readable names:
  - two corners (`corner-a`, and `corner-b` as a second variant);
  - a T painted with its branch up. Turned top to bottom it is `t-bottom-a` (the paintings are
    strictly top-down).
  - the three bridge tiles: `diag-sw-b`, `diag-se` and `diag-nw`.
- `diag-se` and `diag-nw` were painted with the deck from the top only, which is what the prompt
  asked for. The rooms beside the cut corners also need it from the right, so `corner-a`'s east arm
  is laid in with a soft edge, clear of the bridge (the paintings share one base city).
- `tools/prepare_sky_tiles.py`:
  - The old built bridges and `parts/bridge.jpg` are gone. All three bridge tiles are the owner's,
    with hand-drawn bridge outlines.
  - The trace takes the new set's near-white deck highlights.
  - Terraces (`TERRACES`) are walkable ground, joined to the deck by a short path when apart from
    it. A terrace across a deck arm (the corner's top, the T's bottom) runs to the edge, so the
    doorway stays open.
- Item squares (`tools/plazas.py`) sit on the terraces. 44 of 51 Sky Isles rooms now have one, up
  from 33. Only `t-right-a` (7 rooms; no new painting was sent for it) has none.
- The replaced paintings moved to `unused assets/assets/environment/sky/src/round204/`.
  `TILE_ART_VERSION` is 235.
- Tests: plazas, sky-diagonals, tile-worlds, item-placement, walk-past and waypoints pass. The Sky
  Isles playtest walk is clean.

## Round 234: the Briar Sentinel is animated

- The owner sent two sheets for Neon Aftermath's Briar Sentinel (`vineguard`): four battle poses
  (stand, shield up, slash with a pink trail, stand) and a six-frame walk, on black.
- Keyed off the black with a filled silhouette, so the dark armour joints stay. Small enclosed
  gaps are filled; large ones stay see-through.
  - Composed with `tools/compose_sprite_sheet.py` into `assets/monsters/city/briar-sentinel.png`.
  - The walk uses frames 2-5 (shield forward), in `briar-sentinel-walk.png`.
  - Both padded with `pad_sprite_frames.py`.
- It is a `WILDLIFE_ART` entry with `poses: { attack: 2, hurt: 1, walk }`. The Arc Sentinel and
  the Brass Sentry, which borrow its art, animate too (recoloured as before).
- The Sunwrapped Revenant's pose code (`assets/sun-revenant.js`) now serves any creature that
  lists `poses` (`posesOf()`, CSS variables for the frames and the walk sheet).
- Fixed: a `#battleModal .compact-monster` rule pinned every sprite to frame 0, so the
  attack and hurt poses never showed, not even the Revenant's.
- `SPRITE_VERSION` 234. New `tests/briar-sentinel.test.cjs`.

## Round 233: a deck slot for every boss; new cards wait for the player

- The owner asked for +1 max deck size for every boss defeated, and that newly acquired cards not
  go into the deck automatically: the player chooses.
- **Deck size:** `worldDeckBonus()` now counts every boss beaten, mini-bosses included (three per
  world, eighteen in all), not only the five bosses that open the next world.
  - With no talents or devices that is 6 at the start and 24 with every boss down.
  - The victory screen shows a "Deck slot" tile when a slot opens.
  - The old `WORLD_BOSSES` list is gone.
- **New cards wait in the collection.** None of these put cards in the deck any more:
  - battle rewards (`chooseReward`, `chooseCardReward`, the random card loot);
  - card bundles;
  - Solaris's attunement pick;
  - the worlds' arrival gifts (`mechanicGift`, Chronospire's Suspend cards);
  - new side cards (`addSideCard`).

  New deck and side-deck slots are left empty (the side deck's `fillSideDeck` is gone). The texts
  now say the cards are in the collection, to add from Deck.
- The Deck button counts the cards gained since the Deck screen was last opened
  ("Deck · 3 new", gold outline). New `assets/deck-choice.js`; it also rebinds the Deck button
  to the whole `showDeck` chain.
- The tutorial's deck line says one slot more for every boss beaten.
- The balance sim and the Difficulty lab equip the sim player's side cards themselves. Their
  numbers are unchanged: their decks are built before the beaten bosses are set.
- Tests: `world-deck` (18 bosses, +1 each, counted once; reward, gift and side card stay out of
  the deck; the badge) and `aether-deck` updated.

## Round 232: items stand in the open squares beside the road

- The owner asked that interactable objects stand only in open areas off the road (like Solaris's
  little paved yards), and for prompts where a painting has none.
- `tools/plazas.py` lists hand-checked spots on every tile painting, picked by eye over a grid,
  never on roofs, props, trees or water:
  - Solaris: paved yards and sand squares.
  - Elaris: the ruins' flagstones and clearings beside the trail.
  - Vespera: flats of rock and sand and the old stone circle.
  - Sky Isles: the terraces and the round plaza.
- The builders open each spot up to the walk mask (a disc round it and a footpath to the nearest
  road) and write each room's spots, flipped with the room, into the data (`SOLARIS_PLAZAS`,
  `TILE_WORLD_DATA[w].plazas`).
- `assets/plazas.js`:
  - `organicItemSpot()` picks the nearest open square first, for chests, gear, points of interest,
    the merchant, the Cardsmith and Nexus Waypoints. A square may be as close as 70px to a patrol
    or another item before it is passed over.
  - Patrols keep 90px out of the squares.
  - A room whose painting has no square keeps the old spot beside the road.
- Neon Aftermath already worked this way (hand-picked nooks, Round 101), so it is unchanged.
- Squares per world:
  - Solaris, Elaris and Vespera: every room has at least two.
  - Sky Isles: 33 of 51 rooms. Its plain lanes (the T, the three diagonal walkways, and the corner,
    which has only one small bay) have nothing but rooftops beside the deck.
  - Chronospire: none; its tiles are still generated stand-ins.

  Prompts for new paintings of those tiles were given to the owner.
- Tests: new `tests/plazas.test.cjs`. Items in rooms with a square stand in one, and each can be
  walked up to.

## Round 231: the last Solaris room in the new look

- The owner painted the tile asked for in Round 230: streets west, east and south with a stone
  causeway to the top-left. It is `diag-t-b-s1` and serves 5,1 (Mirage Bazaar), the far end of the
  causeway from 4,0. All 51 Solaris rooms now use the new top-down look.
- The causeway is grey stone, which the colour trace doesn't pick up, so `prepare_solaris_tiles.py`
  can outline one by hand (`CAUSEWAY`, at 800x500). Walking up from 4,0 again arrives on it.
- The old diag-t-b paintings moved to `unused assets/`.
- Tests: `solaris-landmarks` expects no old-style rooms. The Solaris playtest walk is clean.

## Round 230: two more Solaris tiles; one room left in the old style

- The owner sent four more Solaris paintings. Two fit:
  - **top-right** (streets east and south, causeway to the top-right corner) is the corner
    causeway, `diag-corner-s1`. It now serves rooms 0,4 and 8,4 (mirrored).
  - **dead-left** has a street south as well as west, so it is a corner. Turned half way round it is
    a second corner tile, `corner-s2`, for variety (corners fill 19 rooms). It also serves the
    west dead end at 4,5, where its south street runs off the map's bottom edge.
- **Builder** (`tools/build_solaris.py`):
  - When no tile fits a room exactly, an extra painted street may run off the map, as diagonal
    tiles already allowed.
  - The new look's tiles (`-s1`, `-s2`) are chosen over old ones whenever both fit.
  - No generated stand-ins once real paintings are in.
  - `prepare_solaris_tiles.py` can turn a painting half way round (`TURN`) and outlines a
    causeway to any corner (`CORNER`).
- The other two (`diag1`: a west street with a boardwalk to the bottom-right corner; `top-left`:
  streets east and south with a causeway to the top-left) fit no room. Not used.
- **Still in the old style:** the T causeway room 5,1 (streets west, east and south, causeway to
  the top-left). It is the only one; `solaris-landmarks` checks that.
- The old dead-left and diag-corner paintings move to `unused assets/`.

## Round 229: the first Nexus Waypoint is a few rooms in; mechanic badges above the cards; bigger enemies, smaller names

- **First waypoint moved** (`assets/waypoints.js`). Each world's first Nexus Waypoint used to stand in
  the room you arrive in. It is now three rooms in, in a room with nothing else in it: no point of
  interest, merchant, Cardsmith, chest, relic, event or patrol. The rooms were picked with the
  game's own checks, avoiding quiet rooms, bosses, the middle waypoint and dead ends:
  - Neon Aftermath: Blossom Grove (1,7)
  - Solaris: Sandglass Terrace (1,2)
  - Sky Isles: Moonrise Court (5,0)
  - Elaris: Emerald Thicket (6,4)
  - Vespera: Mist Marsh (1,3)
  - Chronospire: Chime Court (0,2)
- `NEXUS_POINTS[world].start` now names that room, and `.arrival` names the arrival room, which has
  no waypoint. Points of interest, the merchant and the Cardsmith skip the waypoint's room, and its
  patrols are removed. Discovering it shows the same message as the middle waypoint.
- A save that had discovered a world's old start-room waypoint keeps it, moved to the new room.
- The waypoint list now names any Solaris room (it only knew the old two).
- **Mechanic badges above the cards** (`assets/world-mechanics.js`). The 🪶 Tailwind badge (and
  every world's mechanic badge) sat on the card, over its Level row. It now sits centred above the
  card. In a hand with any badge, the other cards get an invisible spacer of the same height, so the
  hand stays level.
- **Enemies on the map are 10% larger** (their sprite scale .8 → .88, `layout-polish.css`), and **their
  name labels are smaller** (55% of the original size, was 70%; `enemy-labels.js`).
- New tests: `waypoints` (every world, three seeds: distance, an empty room, travel, old saves) and
  `mech-badge` (Chromium, desktop and phone).
- Updated tests for the new waypoint rooms: `pacing`, `rebuilt-worlds-migrate`, `room-art` (the city's
  waypoint stands on one of Blossom Grove's hand-checked spots), `solaris-patrols` (the waypoint rooms have none).

## Round 228: Solaris gets a new look (the owner's top-down golden city)

- **New tiles.** The owner's seven top-down paintings of a golden desert city (pale sandstone
  streets between terracotta roofs, palms, turquoise canals, sun-mirrors) replace Solaris's
  tiles in 47 of its 51 rooms: corner, cross (a sundial plaza), dead-top, straight (a canal
  bridge), t-bottom and t-right, plus a diagonal causeway tile.
- `tools/prepare_solaris_tiles.py` traces the streets by colour into walk masks
  (`src/masks/`), bridges arms the trace stops short of, and fills only small gaps, so the
  obelisk and fountains stay solid. The new tiles are named `-s1`, so they don't collide with
  the old tiles' hand-drawn masks.
- **Builder** (`tools/build_solaris.py`):
  - Uses a tile's own mask when it has one.
  - Lets the top-down `-s1` diagonals flip top-to-bottom too (`FLIP_DIAG_ALL`). The old ones
    had perspective.
  - Knows the new tile's shape, `diag-t-c` (streets north, east and south, causeway to the
    top-left). That one tile now serves three of the six diagonal rooms (1,3, 7,3, and 4,0,
    where its north street runs off the map).
  - Limits saved tile images to 2000px wide.
- **Landmarks retired.** The six landmark paintings (the Solar Crown and the Stronghold yards and
  four relic rooms) were in the old style, so those rooms use the new tiles (`USE_LANDMARKS =
  False`). Room names, bosses and relics are unchanged. The old tiles and landmarks move to
  `unused assets/assets/environment/solaris/src/`, and their built images are removed.
- **Still in the old style until painted:** the west dead end (4,5), the corner causeway with
  streets east and south (0,4, and mirrored at 8,4), and the T causeway with streets east, south
  and west (5,1). `tests/solaris-landmarks.test.cjs` lists exactly these four rooms.
- `node tests/playtest-walk.cjs elaris` reaches every door and item in all 51 rooms.
- Fix (Round 227's Esc): when the chest held a card choice, Esc left the screen open; it now skips the
  choice as the Skip button does, then continues. `reward-escape` covers every kind of loot.

## Round 227: Vespera gets the owner's storm coast; Esc closes the victory screens; the merchant buys potions

- **Vespera (world 5) is painted.** The owner's 15 top-down tiles of a storm-lashed glass coast (a
  pale golden sand path over dark rock, violet crystals, glowing tide pools) replace the grey
  stand-ins. The new `tools/prepare_vespera_tiles.py` traces the path by colour and bridges arms
  the trace stops short of (stepping stones at the edges, a stream ford), reusing Elaris's
  `arms()`. The piers are outlined by hand (`PIER`). Two tiles carry a pier that ends in the water
  (`corner-b`, `t-right2`): it's decoration, and those are a second corner and a second t-right.
- **Three storm-sea inlets.** Rooms 2,2, 6,2 and 6,3 are cut, and their neighbours are joined by
  piers across the water. With the five pier tiles as painted only one room could be cut, so
  `diag-c` (paths north, east and south with a pier to the top-left) is the owner's
  top-left pier tile with `t-right`'s north arm laid over it. 51 rooms; `node
  tests/playtest-walk.cjs vespera` reaches every door and item. `TILE_ART_VERSION` is 227.
- The straight tile is unused: Vespera's only straight room sits beside an inlet.
- **Esc closes the victory screens** (`assets/battle-recap.js`). It opens the loot chest first if
  it's still shut, so potions and Shards are kept. If the chest holds a card choice, Esc skips it
  as the Skip button does. Then it continues to the map. It does nothing during a fight.
- **Merchant** (`assets/exploration.js`): card upgrades are no longer sold here (they stay at
  the Cardsmith, ◇ 36 / 60 / 90). Its stock is now a side card, potions and one other ware. It
  also buys healing potions back for ◇ 10 each (`POTION_SELL_PRICE`). The merchant's potion price
  rises from ◇ 4 to ◇ 15, so buying potions to sell back loses Shards.
- Tests: new `reward-escape` (Chromium). `tile-worlds` and `crystals-touch-boss` expect 51 Vespera
  rooms; `exploration` covers the new stock and potion sales.

## Round 226: ⚔ Pressure makes decks without Block viable; a new-journey tutorial; Nano Mend

- **The problem, measured.** The owner felt Block was essential, and the Difficulty lab agreed. It
  compared each world's sim deck with the same deck with its Block and Counter cards swapped for
  its own attacks (16 builds × 2 styles). The Block-free decks fell to 0–23% against mini-bosses
  in Neon Aftermath, Solaris and Vespera (the standard decks won about 40%). One enemy hit takes
  45–72% of your HP (up to 130% for a Solaris mini-boss), and even an all-attack hand needs 4–17
  turns to kill, so a deck that doesn't block dies in about two hits.
- **⚔ Pressure** (`assets/pressure.js`). On a turn where you gain no Block from a card, every few
  damage you deal takes 1 off the enemy's attack that turn, up to half. The rate is per world,
  because late decks deal far more damage per energy: 2 in Neon Aftermath and Solaris, 3 in the
  Sky Isles, 4 in Elaris, 6 in Vespera and Chronospire (`PRESSURE_PER_BY_WORLD`, tuned with the
  lab). It counts damage from hand and side cards. Gaining Block from any card, Counters
  included, cancels it for that turn. The enemy's move shows the lower number as you play, with
  a line saying what Pressure is doing or why it isn't ("⚔ No Pressure: you gained Block this turn").
- **Re-tuned for it.** With Pressure, the standard decks won too often from the Sky Isles on, so
  boss HP went up (`BALANCE.perEnemy`): Stormbell Warden .76→.93, Featherfall Matriarch .94→1.15,
  Zenith Roc .5→.79, Tidebound Warden 1.15→1.31, Gale Sovereign (Elaris) .78→1.01, Bloom Tyrant
  (Elaris) .7→.8, Arc Sentinel .9→1.03, Tempest Colossus .63→.77, Clockwarden 1.16→1.25, Paradox
  Twin 1.28→1.46, Chronarch .62→.87. In the lab every mini-boss is now 39–49% (target 34–50%), every
  final boss 25–32% (target 22–36%; Thorn Warden 46%, target 34–50%), and regular enemies 45%+.
- **Where it lands** (typical win rate, standard deck / no Block or Counter cards):

  | | Neon Aftermath | Solaris | Sky Isles | Elaris | Vespera | Chronospire |
  |---|---|---|---|---|---|---|
  | mini-bosses | 47–49 / 16–31 | 43–47 / 0 | 42–45 / 31–47 | 44–47 / 40–41 | 40–44 / 28–31 | 39–41 / 42–72 |
  | final boss | 46 / 21 | 31 / 0 | 31 / 33 | 32 / 43 | 29 / 60 | 25 / 55 |

  From the Sky Isles on, a deck without Block is as good as one with it, or better against the
  last bosses. Neon Aftermath's mini-bosses and Solaris's still need Block: they hit for 65–130%
  of your HP and have about 540 HP, and Solaris's Siphon heals them from every hit you take. Those
  fights teach Block, as the starting deck and tutorial do.
- **Nano Mend** (new, `assets/cards.js`): 1 energy, heal 7 (9 / 11 / 14 at higher levels), not
  Exhaust, so unlike Bloom of Life it can be used every time you draw it. Its picture is a
  recoloured stand-in of Bloom of Life's (`refreshedCardArt`) until the owner paints one.
- **New-journey tutorial** (`assets/tutorial.js`). "Begin new journey" and the main menu's "New
  journey" open six short pages on what Neon Aftermath teaches (exploring and the boss gate,
  battles and intents, Block and Pressure, Aether and the side deck, ⌁ Hack, Soulbound and
  Impermanent cards and talents). You then pick the 6 cards your journey starts with, from Ember
  Blade ×3, Crystal Ward ×3, Silver Riposte, Starlit Focus, Bloom of Life and Nano Mend. The first
  copy of each picked card is ◆ Soulbound, and the cards show it as you pick. Escape doesn't skip
  the tutorial, and continuing a journey saved mid-tutorial reopens the pick. `newGame()` is
  unchanged (tests and the lab still get the old starter deck).
- Tests: new `pressure`, `tutorial` (Chromium, desktop and phone). `stagger` marks its turns as
  guarded so it measures the daze alone; `card-art` lists Nano Mend. Pressure is in the harness
  and sim script lists.

## Round 225: Elaris gets the owner's forest, and one line tops the battle screen

- **Elaris (world 4) is painted.** The owner's 11 top-down forest tiles replace the grey
  stand-ins. All 11 share one base forest (the ruins and trees sit in the same places), so the new
  `tools/prepare_wilds_tiles.py` lifts a path arm or a stretch of plain forest from one tile into
  another with a soft seam, making the shapes that weren't painted:
  - `t-bottom-a`: the cross with its north arm grown over.
  - The boardwalk tiles: north and east paths (`diag-a`/`diag-b`, as painted); with a south arm
    added (`diag-c`); with south instead of north (`diag-d`); and `diag-e` (the owner's diag-se:
    a path north and a boardwalk to the bottom-right).
  - The owner's "t-bottom" runs its side path on, under a tree, to the right edge, so it is a
    second t-right (`t-right-b`).
- **Three forest lakes.** Rooms 2,0, 2,3 and 6,3 are cut, and their neighbours are joined by
  boardwalks across the water (`cut`, and the world's own `dshapes` in `build_tile_world.py`). A
  lake blocks the side path on its own side, and these are the only cuts whose neighbours keep
  clear of their lakes. 51 rooms.
- **A path round the fountain.** The owner asked for one: the cross now has a ring of path painted
  round its fountain, in the paths' own colour and grain, under the standing stones. The ring is
  walkable; the fountain isn't.
- **Walk masks** are traced by the path's golden tan. Arms that run on under a tree are bridged to
  the edge and in to the room's middle (some junctions are painted as moss). The boardwalks are
  outlined by hand (`BOARDWALK`), and only pieces joined to an exit are kept.
  `node tests/playtest-walk.cjs wilds` reaches every door and item in all 51 rooms;
  `PLAYTEST_DETAIL=1` now lists each problem it finds.
- The two straight tiles are kept but unused: Elaris's only straight room sits beside a lake. The
  one corner painting covers 18 rooms, so a second corner would add the most variety.
- `TILE_ART_VERSION` is now 225. The owner's originals are in `assets/environment/wilds/src/owner/`.
- **Battle screen:** the encounter ("Encounter: Storm Moth") moved from the log line into the top
  line, beside the element: "Encounter: Storm Moth · Element: air · reserve Prismatic Counter". A
  fight with no element still gets the top line. The log line above the Aether panel shows only
  moves, and is hidden until the first one (`assets/layout-polish.js`).
- A point of interest whose only spot 150px clear of patrols was under the HUD or minimap (Elaris's
  north-and-west corner rooms) now stands up to 90px from a patrol instead (`assets/neon-world.js`).
- New tests: `elaris-tiles` (lakes, boardwalk doors, one connected path per tile, the fountain
  ring) and `battle-header` (Chromium, desktop and phone). `tile-worlds` expects 51 Elaris rooms.

## Round 224: cybernetic robot creatures for the Sky Isles

- The owner's new sheets turn every Sky Isles creature into a cybernetic robot in the sky city's
  white, chrome, cyan and gold: the Sunfeather Drake, Rain Drone, Gale Harpy, Thunderhorn Ram,
  the Stormbell Warden and the Featherfall Matriarch (mini-bosses) and the Zenith Roc (boss).
- Gemini drew 4 to 8 poses per image in two rows rather than four in one, so the new
  `tools/compose_sprite_sheet.py` builds the sheet: key the image with `cut_sprite_sheet.py`, then
  pick four poses by box. Each pose takes the pieces that lie mostly inside its box (a neighbour's
  wing tip is left out). All four are drawn at one scale, standing on one baseline, over their feet,
  in 3:4 frames. Only the single widest pose (spread wings) may shrink on its own, so wide
  creatures aren't small in every frame. `--ground-line` clears the thin ground lines Gemini
  painted under the Roc's and the Matriarch's feet. Poses used:
  - Drake: wings up, wings low, fire breath, wings raised.
  - Drone: hover, tilt, water jet, recoil in mist.
  - Harpy: hover, wings wide, wind slash, hover.
  - Ram: stand, rear, lightning charge, stamp.
  - Warden: the top row (stand, hammer raised, strike with lightning, lower). Its bottom row ran
    off the image.
  - Matriarch and Roc: their four poses.
- `SPRITE_VERSION` is now 224 (and `elaris-wildlife.js?v=round224`), so browsers fetch the new
  sheets. New `tests/sky-sprites.test.cjs` checks each sheet is four 3:4 frames with clear sides.

## Round 223: the new Zenith Roc, and sprite padding drops stray wing tips

- A Zenith Roc sheet had one frame's wing crossing into the next frame's cell, which leaves a
  sliver at that frame's edge while the creature animates. `tools/pad_sprite_frames.py` now clears
  small pieces (under 4% of the frame's creature) that touch a frame's left or right edge
  (`drop_strays`). Re-running it on every installed sheet changes none of them.
- **The new Zenith Roc**: the owner's armoured silver eagle with an orbiting sun sphere that powers
  up across the frames (a sun burst and a holographic ring under it in frame 3). Cut from its
  green background and padded; frame 2's wing tip, which crossed into frame 3, is gone.
  `SPRITE_VERSION` is now 223, so browsers fetch it. Checked in the Eye of the Sky.

## Round 222: the Rain Drone replaces the Cloud Wisp

- The owner disliked the Cloud Wisp. Their new sheet, a white weather drone with a cyan lens,
  four rotors and a water tank spraying rain, takes its place as the **Rain Drone** (same id
  `skyWisp`, so saves carry over; water element, ☔). The sheet is `assets/monsters/sky/rain-drone.png`;
  the old one moved to `unused assets/`.
- **Green-background sheets.** The Sky City is full of magenta, so new sheets come on flat green.
  `tools/cut_sprite_sheet.py` now keys green the same way it keys magenta, and pulls leftover
  green out of the edges (cyan, white and gold keep their colour). The magenta sheets still come
  out byte-for-byte the same. Then `pad_sprite_frames.py` leaves the usual gutter.
- The compendium's Headwind note names the Rain Drone. `tile-worlds`, `elaris-wildlife` and
  `sky-diagonals` pass, and the drone was checked in a Sky Isles room.

## Round 221: two more painted Sky City diagonals

- The owner painted two more diagonal pieces (in `src/diagonal-owner/`):
  - `diag-nw.jpg`: deck from the top and right edges, plus a bridge to the top-left. It replaces
    the built `diag-nw` in rooms 1,5, 7,5 and 7,0 (mirrored to fit; the Sky Isles flip both ways).
  - `diag-sw-b.jpg`: deck from the top and left edges, plus a bridge to the bottom-right. That is
    the `diag-sw` shape mirrored, so it is stored mirrored as a second `diag-sw` version, and the
    builder chose it for Sunbeam Arch (2,4). Round 220's `diag-sw` painting fits the same room
    and stays as the alternative.
- Each bridge's glass outline is added by hand (`OWNER_BRIDGE`) and must reach the image edge,
  or the builder finds no diagonal door.
- Only `diag-se` is still built by the tool, in rooms 8,1 and 8,4.
- `TILE_ART_VERSION` is now 221. `sky-diagonals`, `tile-worlds` and `item-placement` pass.
  `playtest-walk sky`: 51 rooms, 375 crossings, no problems.

## Round 220: the owner's painted diagonal in the Sky Isles

- The owner painted a Sky City diagonal piece: deck from the top and right edges, and a glass
  bridge to the bottom-left. It replaces the built `diag-sw` tile in Sunbeam Arch (2,4).
  - Owner diagonals live in `src/diagonal-owner/` and override the built ones
    (`owner_diagonals()` in `tools/prepare_sky_tiles.py`).
  - The bridge glass is darker than the deck, so its outline is added by hand (`OWNER_BRIDGE`).
- The other diagonal rooms need a bridge to a different corner, so they keep the built pieces.
- `TILE_ART_VERSION` is now 219, so browsers fetch the new painting.
- `sky-diagonals`, `tile-worlds` and `item-placement` pass. `playtest-walk sky`: 51 rooms, 375
  crossings, no problems.

## Round 219: a slimmer last-moves line and Aether panel

- The owner asked for the "Encounter / last moves" line and the Aether panel to be smaller, with
  smaller text. Both are now about 20px tall (from about 33px and 37px): 11px text, 2px padding,
  and smaller Aether pips (`assets/layout-polish.css`). Checked in the browser.

## Round 218: diagonal crossings land beside the door; Edge Calibration +1 per rank

- **Diagonal crossings landed at the wrong edge.** Taking Ember Crossing's diagonal road into
  Radiant Causeway (Solaris) put you at the bottom of the room instead of on its diagonal road at
  the top-left. Every diagonal crossing, in Solaris and the Sky Isles, did the same.
  - Cause: after any room change, the organic engine moved you to the door matching the opposite
    straight edge. A diagonal direction has no straight opposite, so it fell back to a default
    door and replaced the diagonal arrival.
  - Fix: that step now only runs for straight exits (`assets/organic-paths.js`). Diagonals keep
    their own arrival beside the partner's diagonal door.
  - `solaris-diagonals` and `sky-diagonals` now also check that you arrive within 160px of the
    partner's diagonal door. Before, they only checked that you landed on a road, which is how
    this slipped through.
- **Edge Calibration: +1 damage per rank** (+1 / +2 / +3 / +4 / +5), as the owner asked. It was
  rank ÷ 2 rounded up (+1 / +1 / +2 / +2 / +3). `attackBonus()` in `index.html`. Its description
  now reads "Attacks deal +1 damage per rank (+5 at rank 5)", and `talent-matrix` checks both.

## Round 217: Edge Calibration says what each rank gives

- The owner flagged Edge Calibration's text. It read "+1 damage to every Attack at ranks 1, 3
  and 5", which sounds like +1 at every rank (or a flat +1). In fact it adds rank ÷ 2 rounded up:
  +1 / +1 / +2 / +2 / +3 damage at ranks 1–5 (`attackBonus()`). The description now says exactly
  that, in the same style as the other talents: "Attacks deal +1 / +1 / +2 / +2 / +3 damage
  (ranks 1-5)." No change to how it plays.

## Round 216: half-height you / enemy boxes in battle

- The owner asked for the two health boxes at half their size, with the bars along the bottom.
  Each box is now two rows:
  - Top row: the name, small Block / Armor badges (the shield and crystal shrink from about 34px
    to about 20px), and the debuffs, right-aligned.
  - Bottom row: a slim 16px health bar across the box.
- Tighter padding and slightly smaller text throughout (`assets/layout-polish.css`).
- Desktop: the boxes went from 157px to about 52px tall (the whole battle screen from 901px to
  841px). Phones: from 143px to about 89px. Checked in the browser at both widths, with Block,
  Armor and debuffs showing, and no page errors.

## Round 215: half-size items, and a tighter battle screen

- **Items at half size.** Points of interest, chests, gear and the merchant (everything you can
  open or pick up) are drawn at 50% of their old size, around the same centre. Their name
  labels stay full size and sit just under the picture. Portals keep their size. One CSS rule in
  `assets/layout-polish.css` (`scale:.5`, with the label scaled back up). Placement, reach and tap
  routes are unchanged. Checked with close-ups in four worlds.
- **Tighter battle screen.** Less padding and smaller gaps between every part: the panel's own
  padding, your and the enemy's boxes, the debuff strips, the enemy-move boxes, the last moves,
  the Aether panel, the Turn / energy bar, "Your hand" and the cards. On desktop the screen went
  from 988px to 901px tall; phones tighten too. Checked in the browser at both widths.

## Round 214: the element line at the top of the battle screen, End turn beside the energy

- The owner asked for "Element: earth · reserve Prismatic Counter" at the very top of the battle
  screen. In Round 211 it had moved under the Aether panel; it now leads the battle screen
  (`assets/layout-polish.js`). Everything else keeps the Round 211 order: you and the enemy, the
  enemy's moves, the last moves, Aether, the Turn / energy / level bar, then your hand. Checked
  in the browser.
- **End turn** moved from the battle footer to the right end of the Turn / energy / level bar.
  On narrow phones the bar wraps, so it sits right-aligned on its own line. Checked in the
  browser at desktop and phone widths: the button ends the turn, with no page errors.

## Round 213: the Cardsmith asks before it upgrades or binds

- Clicking a card at the Cardsmith used to spend the Shards at once. Both actions now open a
  confirmation first: the card, the question ("Upgrade Ember Blade to level 1 for ◇ 36?" or
  "Make … Soulbound for ◇ 500? It will never be lost."), your Shards, and **Upgrade** /
  **Make Soulbound** or **Cancel**. Cancel goes back to the Cardsmith with nothing changed
  (`cardsmithConfirm`, `askUpgrade` and `askSoulbind` in `assets/cardsmith.js`).
- The Cardsmith's upgrade note now says the card keeps its progress toward the next level (Round
  212), instead of "Its mastery starts fresh".
- `tests/cardsmith.test.cjs` checks that asking changes nothing, Cancel keeps the card as it was,
  and Yes upgrades or binds. Checked in the browser too.

## Round 212: items stand on open ground, and paid upgrades keep progress

- **Items no longer sit on buildings in Solaris and the Sky Isles.** Items (points of interest,
  chests, gear, the merchant, waypoints, the Cardsmith) are placed just off the walkable path,
  12–28px from it. In these two painted worlds everything off the road or deck is buildings, so
  many landed on roofs and walls. There, `organicItemSpot` now picks walkable, reachable ground
  22–40px inside its edge (`ITEM_IN`, `itemsOnGround()` in `assets/organic-paths.js`). The
  pictures are about 50px wide, so they stay fully on the ground beside the lane, clear of doors
  and patrols as before. Neon Aftermath keeps its hand-checked spots, and the other worlds keep
  the off-path rule.
  - Checked with close-up crops in both worlds. `playtest-walk` for both: every room, door and
    item route works, and walking past triggers no pop-ups.
  - `item-placement` and `playtest-walk` now expect on-ground items in these two worlds.
- **Paid upgrades keep a card's progress.** Raising an Impermanent card a level at the Cardsmith,
  or with the merchant's upgrade pack, used to reset its progress toward the next automatic
  upgrade to 0. It is now kept. (It is always below the threshold, or the card would already
  have levelled.) The Cardsmith's upgrade moved into `cardsmithUpgrade(c)`. Tests in `cardsmith`
  and `exploration`.

## Round 211: battle page tidy-up and a final-turn recap on the victory screens

Four requests from the owner:

- **Final turn on the victory screens** (new `assets/battle-recap.js`, loaded after
  `layout-polish.js`). The fight ends as the last card lands, so the finishing move was never
  seen. The victory screens (loot chest, card choice) now open with a "Final turn" box: each card
  played on your last turn, what it did (damage dealt, Block gained) and which one finished the
  enemy. A win by damage over time or a side card names that instead.
- **The last moves above the Aether panel.** The battle log line (`#combatLog`, the "·"-joined
  last moves) moved from the bottom of the page to just above the Aether panel, in a small box.
- **The element line and the Turn / energy / level bar under the Aether panel**, in that order.
- **No enemy picture on the battle page.** The enemy's name, health, debuffs and moves stay.
- The moves are in `assets/layout-polish.js`'s battle wrapper, the styles in `layout-polish.css`.
  Checked in the browser at desktop and phone widths, with no page errors.
- Tests: new `tests/battle-recap.test.cjs` (cards and what each did, only the final turn, a
  damage-over-time win, names escaped).

## Round 210: the Prismatic Counter drops in every world

- The owner asked for it everywhere. Since Round 178 it had been in Solaris's reward pool only.
  (An older pool list also named Vespera and Chronospire, but `world-cards.js` replaced it.)
  It is now in every world's pool, including Neon Aftermath, Sky Isles and Elaris. It is the
  one card allowed in more than one pool (`assets/world-cards.js`).
- No other change: it can still be lost in a defeat like any Impermanent card.
- `tests/world-cards.test.cjs` lets the counter be shared and checks it is in every pool.
  `world-cards.js` cache tag is now round210.

## Round 209: smaller enemies on the map

- Asked to make all enemies 20% smaller: every enemy on the map is now drawn at 80% of its old
  size. That covers Neon Aftermath's monsters, the creature sheets, mini-bosses and bosses. One
  rule in `assets/layout-polish.css` scales the `.monster-sprite` inside each `.enemy-node`
  around its feet, so enemies stand in the same spot and their labels stay under them. CSS
  `scale` stacks with the sprite's left/right facing flip. Positions, collisions and fights are
  unchanged, and so are battle portraits.
- Checked in the browser: sprites measure 80% of before (131→105px, 168→134px, 104→83px), with
  no page errors.

## Round 208: no stale Sky Isles paintings from the browser cache

- The owner saw the map "reverted to an older state". `main` had the Sky City art (checked), but
  Round 204 repainted the Sky Isles under the same file names (`corner-a.webp` and so on). The
  game loaded those without a version, so a browser could keep showing the old marble islands.
- Tile-world paintings now load through `tileWorldArtSrc(id, name)` in `assets/tile-worlds.js`,
  which adds `?v=TILE_ART_VERSION` (204). The room preloader uses the same URL, so it still
  shares the painter's cached image. Bump `TILE_ART_VERSION` whenever tile art changes. Checked
  in the browser: rooms request `sky/cross-a.webp?v=204`.

## Round 207: the concept-lab cards drop one world later

- Neon Aftermath already had plenty of cards, so each pair from Round 206 moved up a world
  (`MECH_CARDS` in `assets/card-mechanics.js`):
  - Cinder Capacitor and Dusk Protocol: Neon Aftermath → Solaris.
  - Crystal Aegis and Tidal Decision: Elaris → Vespera.
  - Wardbreaker Step and Afterimage Ward: Vespera → Chronospire.
- Each is still in exactly one world's reward pool (`tests/card-mechanics.test.cjs`). Copies
  already found stay in your collection.
- Asked to remove the blank-image Reversal cards: this game has none left. Round 188 removed the
  four single-element Reversal cards (saves holding one load it as a Prismatic Counter), and a
  browser pass over the compendium found no broken images and no "Reversal" text. They are
  still in `achubu/Cardbound`'s copy of the game, which Claude doesn't change.

## Round 206: six cards from the Cardbound concept lab

`achubu/Cardbound` added a review-only "card concept lab" (`assets/concepts/cards.json`): 16
text-only cards across 8 mechanics borrowed from Magic, Hearthstone and Flesh and Blood. I
picked the three mechanics that fit this game without new screens and add a real decision:

- **⤳ Follow-through** (Wardbreaker Step, Afterimage Ward; Vespera). A bonus if the card you
  played just before this one, this turn, was a Defense (or an Attack). It makes the order you
  play cards matter. Side cards, pitching and Suspend's automatic plays don't count. A card whose
  bonus is ready glows gold in your hand.
- **⚡ Amplify** (Cinder Capacitor, Neon Aftermath; Crystal Aegis, Elaris). A second button plays
  the card for one more energy with a bonus. That competes with banking unspent energy as
  Aether.
- **◇ Choose one** (Dusk Protocol, Neon Aftermath; Tidal Decision, Elaris). One button per mode,
  and only that mode resolves; clicking the card plays the first. Tidal Decision exhausts either
  way.

Not taken: Cycle, Foresee and Reprise (they need new screens for reordering or playing from the
discard pile), Prepared (only works with the Retain talent), and Improvise (temporary generated
cards; the concept notes flag its risks).

- The numbers start from the concept lab's: each mode or base sits just under the dedicated card
  of its role, and the bonus is what makes the card worth a slot. Each card drops in one world's
  reward pool only.
- How it works (`assets/card-mechanics.js`, loaded after `stagger.js`): a `stat` wrapper reads
  the battle's `amplifyUid`, `modePick` and `chain` (the last card played by hand this turn), so
  costs, damage and Block resolve through the usual card effects. `playCardWith(i, choice)`
  plays with Amplify or a mode chosen.
- Placeholder art for all four levels comes from `tools/generate_world_card_art.py`, until the
  owner paints them. The compendium shows them (its frame's tag is now round206).
- Found while testing: a new helper shared its name with `world-mechanics.js`'s `addBonus` and
  replaced it, breaking Tailwind. It is now `mechAddBonus`, and I checked every new name for
  clashes.
- Tests: new `tests/card-mechanics.test.cjs` (pools, rules text, Follow-through after the right
  and wrong kind, the turn reset, Suspend not counting, Amplify cost, damage and Block, and both
  modes). `card-variety` counts 58 world cards. Checked in the browser too.

## Round 205: Accelerate's last two paintings from achubu/Cardbound

- Checked `achubu/Cardbound` (head defe3cb, 2026-10-20) for images we don't have. The only new
  ones are Accelerate levels 2 and 3. Its other differing files are the creature sheets before
  Round 200's padding, and old PNGs we already replaced or keep in `unused assets/`.
- `assets/cards/level2/accelerate.webp` and `level3/accelerate.webp` are in, so Accelerate now
  has all four stages (`refreshedCardArt`). Every refreshed card now has its full set. Cache tag
  `cards.js?v=round205` in `index.html` and `compendium.html`. `tests/card-art.test.cjs` updated.

## Round 204: the Sky Isles become a floating city

The owner didn't like the island look and asked for a dense, vibrant, futuristic sky city with
very little empty sky, and seamless connections without clearly marked roads. New prompts asked
for top-down tiles where you walk on one continuous pale glass deck that flows between packed
neon buildings and meets each open edge around its middle.

- **The owner's tiles** (2624x1632): corner, cross, straight, T to the right, T downward, and
  dead-ends from below and to the right. Each shape's openings are consistent (top x 357–442,
  bottom 324–448, sides y 207–291 on the 800x500 room), so neighbouring rooms line up.
- **Diagonals.** The generator's one diagonal came out as a top exit plus a bridge to the
  bottom-right corner, which fits no room. So `tools/prepare_sky_tiles.py` (rewritten for the
  city) builds the three diagonal pieces. Each is the corner tile with that painted bridge laid
  from its middle to the corner (a strip of the bridge turned to point at the corner, mirrored
  past its clean stretch) and the cross tile's fountain plaza pasted over the joint. The source
  is kept in `src/parts/bridge.jpg`.
- **Walk masks** are traced from the deck's pale cyan (its grid lines a stronger cyan). On the
  diagonal pieces the plaza and bridge are added as laid out, because the fountain's colours and
  the rims would otherwise hole or split the traced deck.
- **Lighter paintings.** The city art is dense, so the builder's new `max_width` (2000 for the
  Sky Isles) keeps each painting about 500 KB instead of 800 KB. That's still 2.5× the 800px room.
- The loading and backdrop colour is now the city's deep purple, and the arrival line mentions
  glass decks between the towers.
- The marble island set moved to `unused assets/assets/environment/sky/`.
- Same map as Round 197: 51 rooms, the same three cut rooms and diagonal links.
  `node tests/playtest-walk.cjs sky`: 51 rooms, 375 crossings, no problems. `sky-diagonals`,
  `tile-worlds`, `item-placement`, `walk-past` and `crystals-touch-boss` pass.
  Cache tags for `sky-data.js`, `tile-worlds.js` and `room-preload.js` are now round204.

## Round 203: Nexus Waypoints in world order

- The waypoint list (Aetherlink and the map) showed worlds in the order they were added to the
  code: Neon Aftermath, Solaris, Vespera, Chronospire, Sky Isles, Elaris. It now follows the
  travel order (`WORLD_ORDER`), with each world's start waypoint before its mid-world one
  (`nexusRegions()` in `assets/exploration.js`).
- `tests/god-mode.test.cjs` (which unlocks every waypoint) checks the list and the buttons are
  in world order.

## Round 202: far fewer side cards

The owner found far too many side cards dropping. About 6–7 came per world, around 40 over a
run: every boss and mini-boss, 5% of other fights, the lore and world-completion rewards, and a
50% event. Now:

- Final bosses still always drop one (the Sun Pharaoh's 30% Stasis chance is kept).
- Mini-bosses: 25% (they already give gear). Regular and elite enemies: 2% (was 5%).
  (`SIDE_DROP_MINI` and `SIDE_DROP_REGULAR` in `assets/aether-deck.js`.)
- Reading all five lore finds: 25 Shards instead of 15 Shards and a side card.
- Exploring a world fully: 35 Shards instead of 20 Shards and a side card.
- The supply-cache event's side card: 25% (was 50%).
- Unchanged: the merchant's side card (you choose and pay) and the ranger event (costs a potion).

That's about 2 per world. The Deck Workshop note, the map's completion hint and the compendium
now say so. Tests in `aether-deck` (rates for regulars, elites, mini-bosses and final bosses),
`exploration`, `round76` and `poi-rewards` were updated.

## Round 201: smooth edges on the creatures

- The creature sprite sheets (Solaris, the Sky Isles, the forest animals and their recoloured
  copies in Vespera and Chronospire) were drawn with `image-rendering: pixelated`. That suits
  tiny pixel art drawn bigger, but these sheets are paintings about 2000px wide drawn at
  90–150px. Nearest-pixel scaling then just drops pixels, which gave jagged outlines. They now
  scale smoothly (`assets/elaris-wildlife.js` for rooms and battles, `assets/battle-hud.css` for
  the battle portrait). City enemies already scaled smoothly.
- Sprite sheet URLs carry `?v=SPRITE_VERSION` (now 200, in `elaris-wildlife.js`; also used by
  `encounter-depth.js` and `sun-revenant.js`), so browsers fetch Round 200's re-cut sheets rather
  than cached ones. Bump it when sheets change.

## Round 200: no more line through the Cistern Warden

- **The line was a cutout mistake, not in the owner's art.** In Round 196, `tools/cut_sprite_sheet.py`
  learnt to erase the thin dark lines some generated sheets draw round and between their frames
  (any column dark in 85% of its height). The Cistern Warden's dark body made two columns look
  like such a line, so they were erased right through him in his second frame. A frame line now
  also needs background just beside it (8px each side, the sheet's edge counting as background).
  Checked against every source sheet: only the warden's false line is dropped, and every real
  frame line is still found. The warden was cut again from the owner's image.
- **A clear gutter between frames.** The game scales sheets down. With smoothing, a pixel or two
  of the next frame shows at a frame's side, so art touching a frame's edge flickered as a thin
  line while creatures animated. Most sheets, including the old forest ones, had art within a
  few pixels of an edge. The new `tools/pad_sprite_frames.py` shrinks each frame of a sheet by
  the same amount (2–5%) about its bottom-centre, leaving at least 14px clear at the sides and
  top. Sheet sizes are unchanged, and two sheets that already had room were left alone.

## Round 199: the Gear screen lists only gear you have found

- The Gear collection used to list all 12 pieces, with "Undiscovered …" placeholders for the
  ones you didn't have. It now shows only the gear you own. With nothing found yet it says
  "No gear found yet. Each mini-boss guards a piece." The HUD objective still names each world's
  two pieces and who guards them (`assets/gear.js`).
- `tests/gear.test.cjs` checks that unfound gear isn't listed and that an empty collection says
  so. `gear.js` cache tag is now round199.

## Round 198: God Mode

A main-menu option (also on the start screen) for trying the game out, from `assets/god-mode.js`
(loaded last).

- **Any card wins.** Playing any card, from the hand or the side deck, wins the fight at once,
  bosses included, with the usual rewards. Cards you couldn't afford can be clicked too. The
  card's own effect is skipped.
- **Every Nexus Waypoint** in every world is unlocked, so you can travel anywhere straight away.
- **Every map is revealed**: each world's rooms all count as visited.
- **Nothing is saved.** On entering, the journey is saved where it stands. After that, writes to
  the game's save and material keys are ignored, and export and import are off. Leaving God
  Mode reloads the page, and reloading rolls back to that save. Started from the start screen,
  God Mode plays a fresh journey that is never stored. A ⚡ GOD MODE badge shows while it is on.
- Tests: new `tests/god-mode.test.cjs` (cards don't win without it; any card wins with it, a boss
  counts; all waypoints and maps are open, including after a waypoint trip to another world;
  nothing reaches the save; export is off; the save is the pre-God journey). In the browser:
  storage is byte-for-byte unchanged through a God session, and leaving or reloading resumes
  the journey from before.
- Also fixed two tests after Round 197's new Sky Isles map:
  - `tests/crystals-touch-boss.test.cjs` still expected 54 Sky Isles rooms (51 now).
  - `tests/walk-past.test.cjs` picks the Sky Isles shrine room, then loops through every world. Its
    closing redraw ran in Chronospire, where that room (7,1) doesn't exist. It now goes back to
    the Sky Isles first.
- All five other worlds' walks (`tests/playtest-walk.cjs`) are clean after Round 197's gear
  placement change.

## Round 197: the Sky Isles are painted, with diagonal walkways

The Sky Isles now use the owner's top-down tiles instead of stand-ins, and three edge rooms are
cut so the map is less rectangular (51 rooms, as in Solaris).

- **The owner's tiles** (2624x1632, `assets/environment/sky/src/`): two crosses, the corner,
  straight, T to the right and T downward, and four dead-ends to the right. They are strictly
  top-down with every walkway leaving its edge at the exact middle, so they flip both ways.
- **Made from them** by the new `tools/prepare_sky_tiles.py` (no dead-end-from-below or diagonal
  tiles came back from the generator):
  - `dead-bottom-a/b/c`: three of the dead-right paintings turned a quarter turn, cropped round
    the lookout and scaled back up. Their sources are kept in `src/rotate/`.
  - `src/diagonal/diag-se/nw/sw`: the corner tile with a third walkway from its bend to that
    corner of the image. The walkway is a strip of the straight tile turned to point at the
    corner, so its stones and rim match, and the cross tile's round plaza is laid over the joint.
  - Walk masks for every tile, traced by colour: the marble and its rim are warm grey, clouds
    white-blue and islands green. An opening drops island cliffs and props, padded so it does not
    eat the room edges. Some walkways start at an island's edge rather than the image's (the left
    arm of the T and cross tiles), so each exit also gets a walkway-wide strip across the grass to
    its edge.
- **Corner cuts and diagonals in tile worlds** (`tools/build_tile_world.py`):
  - A world may list `cut` rooms. As in Solaris, the two rooms beside each cut are joined by a
    diagonal exit, and each diagonal door (where the painted walkway leaves the room) goes into
    the data's `diag` table.
  - The Sky Isles cut 8,0 and 8,5 (two corners) and 2,5 (a notch in the bottom edge). Of all the
    choices, these need the fewest diagonal paintings (three).
  - `top_down` worlds may flip diagonal tiles both ways.
- **Engine.** `assets/solaris.js`'s diagonal doors read the active world's table
  (`worldDiagTable()`: `SOLARIS_DIAG` in Solaris, `TILE_WORLD_DATA[world].diag` in a tile world).
  Entering, arriving clear of the door, the ↗ labels and tap routes all work as in Solaris.
- **Saves.** A save standing in a cut room resumes at Windgate Landing, and cut rooms leave the
  visited lists (`dropCutRooms` in `assets/tile-worlds.js`). Without this, such a save would have
  failed to load ("Invalid room").
- **Gear kept clear of its guard.** In a corner tile the only open ground near the requested spot
  is beside the bend, where the mini-boss stands. When a relic lands within 60px of a patrol it
  is placed again, at least 90px (else 70px) away (`assets/neon-world.js`). Relics elsewhere don't
  move.
- The corner painting is used in 18 rooms. A second version would cut down the repetition.
- Tests: new `tests/sky-diagonals.test.cjs` (51 rooms, no stand-ins, three links both ways that
  arrive on the walkway, the save migration, Solaris keeping its own doors). `tile-worlds` expects
  51 Sky rooms. `node tests/playtest-walk.cjs sky`: 51 rooms, 375 crossings, no problems.
  Cache tags for `solaris.js`, `sky-data.js`, `tile-worlds.js` and `neon-world.js` are now round197.

## Round 196: the Sky Isles creatures get their own art

- **Seven new sheets** in `assets/monsters/sky/`, from the owner's prompts: the Sunfeather Drake,
  Cloud Wisp, Gale Harpy and Thunderhorn Ram, the Stormbell Warden and Featherfall Matriarch
  mini-bosses, and the Zenith Roc final boss. They replace the forest animals that the Sky
  Isles drew with a blue hue shift (`SKY_TINT`, now gone).
- **How they are wired:** `tile-worlds.js` adds art-only keys to `WILDLIFE_ART` (`skyDrakeArt`
  and so on) with `tint: 'none'`. In `elaris-wildlife.js`, a sheet name with a folder
  (`sky/zenith-roc`) is read from that folder under `assets/monsters/`. `big: true` draws the
  Zenith Roc in the larger boss box that the Bloom Tyrant uses.
- **Cutout tool:** some of these sheets had thin dark lines round and between the frames.
  `tools/cut_sprite_sheet.py` paints any line that is dark along 85% of a row or column as
  background, and reads the background colour a few pixels inside the edge. The Solaris magenta
  sheets were re-cut with this version, so the tool still reproduces every file.
- `tests/tile-worlds.test.cjs` now checks that all seven Sky Isles enemies use their own
  untinted sheets of four 3:4 frames, and that the Roc gets the boss box. Cache tags for
  `elaris-wildlife.js` and `tile-worlds.js` are now round196.

## Round 195: the rest of the Solaris roster gets its own art

Every Solaris enemy now has the owner's own sheet; none borrow forest art any more.

- **New sheets** in `assets/monsters/elaris/`, cut from the owner's magenta-background sheets
  with `tools/cut_sprite_sheet.py`:
  - `mirage-ibis.png`: the Mirage Ibis (`drownedHeron`), a Thoth-style ibis with an ankh staff
    and a heat-haze shimmer.
  - `dune-scorpion.png`: the Dune Scorpion (`blightAntler`), with a glowing copper stinger.
  - `cistern-warden.png`: the Cistern Warden mini-boss (`tidewardenElaris`), a brass golem with
    water sloshing in its tank.
  - `noon-toller.png`: the Noon Toller mini-boss (`galeSovereign`), a bell-headed knight with a
    hammer. Its cycle went from .7s (the moth's flutter) to 1.2s, to suit a heavy walk.
  - `sun-pharaoh.png`: the Sun Pharaoh final boss (`bloomTyrant`), whose sun halo grows across
    the frames. `encounter-depth.js` now gives it this sheet; `forestTyrant` keeps the old Bloom
    Tyrant sheet for the Sky Isles, Elaris, Vespera and Chronospire bosses.
  - `dust-devil.png` was re-cut from the owner's sharper copy of the same sheet.
- **Tool changes:**
  - The magenta key reads the background colour from the sheet's border, so purple-magenta
    backgrounds (the ibis) work too.
  - Despill only touches magenta-ish pixels (red and blue both above green). Gold, orange glows,
    the Pharaoh's blue stripes and the golem's water keep their colour.
  - `--no-floor` removes the painted stone floor tile the golem and the knight stood on: in the
    bottom sixth of the sheet, cool and magenta pixels go, while brass, dust and sand stay.
  - Specks under 12 pixels are dropped.
  - All the magenta sheets were cut with the final version, so the tool reproduces every file.
- The sheets are 2064x688 (four 516x688 frames) and 170 to 285 KB each.
- Tests: `elaris-wildlife` checks all thirteen sheets and which species uses each (the forest
  keys keep the old sheets); `solaris-roster` checks the Pharaoh's sheet; `rebalance` now expects
  the mini-bosses' own sheets. `ELARIS-ART.md` marks every planned sheet as in. Cache tags for
  `elaris-wildlife.js` and `encounter-depth.js` are now round195.

## Round 194: the Dust Devil gets its own sprite sheet

- **New art.** The owner's 4-frame Dust Devil sheet (a sand tornado with glowing eyes and
  orbiting rocks) is now `assets/monsters/elaris/dust-devil.png`, used by `stormMoth` (Dust
  Devil, Solaris). The Noon Toller and the other worlds keep the moth sheet for now.
- **Magenta backgrounds.** This sheet was drawn on flat magenta, and saved as a JPEG.
  `tools/cut_sprite_sheet.py` now chroma-keys magenta sheets. JPEG blur mixes magenta into
  outlines and the thin dust rings, so red and blue are capped against green to take the pink
  back out, and soft edge pixels take the colour of the nearest solid pixel.
- **Frame shape.** The sheet was 2000x496 (square frames). The game draws sprites in 3:4 boxes,
  so the tool pads short sheets to 3:4 with the creature standing near the bottom, as the other
  sheets do.
- Colour under fully transparent pixels is now blanked before the 256-colour palette is made,
  so the palette goes to the creature. The scarab sheet was re-cut with the updated tool.
- `tests/elaris-wildlife.test.cjs` checks the Dust Devil sheet, and that the moth sheet stays for
  the other worlds. `elaris-wildlife.js` cache tag is now round194.

## Round 193: the Solar Scarab gets its own sprite sheet

- **New art.** The owner's 4-frame Solar Scarab sheet (a brass beetle rolling a sun-ball) is now
  `assets/monsters/elaris/solar-scarab.png`, and `cinderFox` (Solar Scarab, Solaris) uses it in
  rooms and battles. Vespera and Chronospire still use the fox sheet through `forestFox`.
- **Cutting the background.** The sheet came on a fake checkerboard with a soft white glow
  round the creature. Keying out the near-white background left a grey halo, and it punched
  holes in the bright centre of the sun-ball. `tools/cut_sprite_sheet.py` instead keeps the
  creature's coloured and dark pixels, fills holes (so the ball stays solid), feathers the edge
  by about a pixel, and saves a 256-colour PNG (180 KB instead of 1 MB). Use it for the
  next Solaris sheets.
- `tests/elaris-wildlife.test.cjs` accepts any sheet of four equal upright frames (the owner's
  sheets are 2000x667, the forest ones 2172x724), and checks that the scarab has its own sheet
  and that the fox sheet stays for the other worlds. `elaris-wildlife.js` cache tag is now round193.

## Round 192: Solaris diagonals, no flash of old room art, glowing items

- **Solaris corners cut, with diagonal roads.** The owner asked for a less rectangular map.
  - Rooms 0,3 Copper Wells, 8,3 Radiant Crossing and 5,0 Halo Court are gone (Solaris now has
    51 rooms). All three were corner rooms on the outer edge, with nothing in them.
  - The two rooms beside each cut are joined by a diagonal road: 0,4 ↔ 1,3, 7,3 ↔ 8,4, and
    4,0 ↔ 5,1.
  - Those six rooms use the owner's new diagonal paintings in
    `assets/environment/solaris/src/diagonal/`: `diag-corner-a`, `diag-t-a` (two versions)
    and `diag-t-b` (two versions). Only side-to-side flips are used.
  - Room 4,0 takes a mirrored `diag-t-a`, whose extra north road runs off the top of the map as a
    painted dead end, so no `diag-corner-b` painting was needed.
- **How the diagonal doors work.**
  - `tools/build_solaris.py` cuts the rooms (`CUT`), links the neighbours, picks diagonal tiles
    (`DSHAPES`), and writes each diagonal door, the spot where the painted road leaves the room,
    to `SOLARIS_DIAG` in `assets/solaris-data.js`.
  - In `assets/solaris.js`, walking into a diagonal door (within 36px) takes you to the partner
    room. You arrive a short way along its diagonal road, clear of its door, so you never bounce
    straight back. It reuses the corner-exit code from `assets/diagonals.js`.
  - Diagonal exit labels (↗ ↖ ↘ ↙ plus the room name) sit at their doors; tapping one walks you
    through.
  - Where a diagonal leaves through the same edge as a straight exit (rooms 1,3 and 7,3), the
    straight door ignores that stretch (`organicDoorExcluded`, a new hook in
    `assets/organic-paths.js`).
  - The map draws the diagonal links on its own.
  - Enemy levels are re-spread by walking distance, and the Solar Crown stays at 18.
  - Old saves standing in a removed room resume at Dawnfire Gate (the existing check on Solaris
    room keys).
- **No more flash of old art on entering a room** (new `assets/room-preload.js`). A room's ground
  was first drawn with the old district or forest art, and its own painting replaced it once the
  image loaded, so on a first visit the old art showed for a moment. Two fixes:
  - While the painting loads, the room now shows its world's plain ground colour.
  - The paintings of the rooms next to you start loading as soon as you arrive, so they are
    usually ready before you walk in.
  - This covers Solaris, the tile worlds and Neon Aftermath's repainted rooms.
- **Items glow.** Points of interest (data terminals, shrines, caches and so on), map chests and
  relic/gear markers now have a white rim and a slow pulsing glow: cyan in Neon Aftermath, warm
  gold elsewhere. Point-of-interest art is drawn at 52px (was 44). Used ones are greyed at 80%
  opacity (was 45%), so they stay readable. With reduced motion the glow is steady.
  (`assets/layout-polish.css`.)
- **No dotted footpaths.** The footpath lines from the street to each item in Neon Aftermath's
  painted rooms (Round 101) are no longer drawn. The paths are still walkable in the mask.
- Tests: new `tests/solaris-diagonals.test.cjs`. `expansion` updated for 51 Solaris rooms.
  `tests/playtest-walk.cjs` now also walks diagonal doors; for Solaris: 51 rooms, 374
  crossings, no problems, no page errors.

## Round 191: four new Solaris road paintings

- The owner painted four new Solaris road tiles. They are added to the kit in
  `assets/environment/solaris/src/`, and `tools/build_solaris.py` now spreads 11 rooms over them:

  | Tile | Shape (exits as painted) | Rooms |
  |---|---|---|
  | `t-right-b` | north, east, south: market quarter with striped awnings | 8,1 · 1,4 · 3,4 · 7,4 |
  | `corner-c` | north, east: brick-paved road through walled courtyards | 2,0 · 6,0 · 3,3 · 6,3 |
  | `t-bottom-c` | east, south, west, with a short stub north (the cliffs close the top) | 4,4 · 1,5 · 3,5 |
  | `dead-top-b` | north, ending in a ring plaza | 3,2 |

  Before this, one T-junction painting covered 10 rooms and the two corner paintings 8 each.
- The images arrived 16:9 (2000x1116 and 2752x1536). Each is cropped to the kit's 16:10 around
  its vertical road, so the roads still leave at the middle of each edge.
- `corner-c` is laid in bricks with grout lines, which the colour tracer cannot read (it came out
  patchy, and the two halves did not meet). Its walk area is drawn by hand in `MANUAL`. The
  stone rings in the middle of `dead-top-b` and `t-bottom-c` are added to the traced roads in
  `EXTRA`.
- Checked:
  - Solaris, organic-path, item-placement, relic, gear and exploration tests pass.
  - `tests/playtest-walk.cjs elaris`: all 54 rooms, 386 crossings and 68 item routes, with no
    problems and no page errors.
  - Screenshots of the new rooms in the game.

## Round 190: Chronospire card paintings from achubu/Cardbound

- Checked `achubu/Cardbound` again (commit eb48d8d, "Expand Chronospire card illustrations").
  It added 24 paintings for all seven Chronospire Suspend cards:
  - Chrono Spike, Clockwork Volley, Delayed Bulwark, Future Sight, Rewind Mend and Temporal
    Barrage now have paintings at all four levels.
  - Accelerate has levels 0 and 1; level 1 is reused at levels 2 and 3, as in Cardbound.
- `refreshedCardArt` now lists 110 paintings. The placeholder PNGs these replace moved to
  `unused assets/assets/cards/`. `cards.js?v=` tag bumped to round190.
- Cardbound's other new commit adds a "card concept lab" to its compendium. That is code, not
  art, so it was not taken (this repo only takes images from Cardbound).
- `card-art` test: Accelerate is now its example of a card with fewer paintings than levels.

## Round 189: Cinder Lance chains into a daze

- Cinder Lance (1 energy, Fire, drops in Solaris) was a weaker Sunflare. Now play two Cinder Lances
  in the same turn and the enemy is dazed: its attack that turn deals 50% less damage. It works on
  every enemy, bosses included, and an enemy can be dazed at most once every 3 turns. The intent
  bubble shows the lower number. A "✸ Chain" tray in battle shows the count and the recovery
  turns (new `assets/stagger.js`). The card is now 6/7/9/11 damage with Burn 2 (Burn 3 at level 3);
  it was 5/7/9/11 with Burn 2.
- Designs tried in the Difficulty lab first (sim only):
  - Stun on any 3 attacks in a turn: Chronospire bosses went from 30-49% to 88-100%.
  - Stun on every 3rd copy played in a fight: one copy was enough, because the same card counts
    again each time it is reshuffled. It took the Featherfall Matriarch from 47% to 100%.
  - The owner's version, two copies in one turn, needs more than one copy in hand at once.
- The daze strength was swept with decks that carry three Cinder Lances. Boss win rates averaged
  over Solaris to Chronospire: 0% (no daze) 19, 25% 25, 50% 32, 75% 35, against 37 for normal
  decks. 50% makes the three-Lance build nearly as good as a normal deck. 75% makes the Zenith Roc,
  the Featherfall Matriarch and the Tempest Colossus too easy with it (55-66%). In Solaris (7-card
  decks) and Chronospire it stays weaker than a normal deck at any strength: the three slots cost
  more than the daze gives.
- Normal decks are unchanged (they hold at most one Cinder Lance, which never chains).
- Tests: new `tests/stagger.test.cjs`. `talent-matrix` updated for Cinder Lance's new 6 base
  damage. The compendium's mechanics list explains the chain.

## Round 188: the unused Reversal cards are gone

- The four single-element counters (Fire, Water, Earth and Air Reversal, `counter_<element>`) were
  left over from before the Prismatic Counter. No drop, reward pool or starting deck used them, but
  they still showed in the compendium's card gallery. They are removed from `defs`, and their art
  moved to `unused assets/assets/cards/`. The compendium now lists 90 cards.
- Old saves that still hold one still load. `validateImport` checks every card id, so it now runs
  `normalizeElementalCards` first. That turns the Reversals into one Prismatic Counter (keeping the
  copy in the deck), including cards inside a battle in progress. The "Elemental counters
  combined" message still shows.
- Tests: new `tests/retired-cards.test.cjs`. `expansion` and `combat-balance` now use the
  Prismatic Counter, or a hand-made old card for the migration check.
- On phones up to 480px wide, the Character screen's talent tree used to run about 76px past
  the edge and needed a sideways swipe. Its nodes are now smaller, so a five-path branch fits
  (`assets/layout-polish.css`).
- Bug hunt, nothing else found:
  - a random-play battle fuzzer: about 25,000 actions in short fights across all six worlds,
    plus about 90,000 in long fights with a near-unkillable player;
  - `tests/playtest-walk.cjs` for all six worlds: every room, about 2,300 crossings, every item
    reachable, no page errors;
  - a 390x844 sweep of every menu and battle screen in every world, looking for anything
    wider than the screen.

## Round 187: playtest fixes for phones, desktop and the Hack gift

From a browser playtest at 1280x800, 390x844 and 360x640 (items 1-6 of the playtest report).

- **The Hack gift (bug from Round 185).** The starting deck is full (6/6), so Packet Sniff and
  Ghost Protocol go to the collection; the log used to say "now in your deck". The log and the
  arrival screens now say where the cards went (`giftPlacement`). Neon Aftermath's gift also
  marked the Hack guide as seen, so it never opened. Now the "New mechanic: Hack" screen opens
  once you leave the reward screen (`state.pendingMechIntro`, shown by a `finishBattle` wrapper).
  `mechanicGift` returns `{ placed }`, or false if the world's gift was already given.
- **Mechanic guides on phones (bug from Round 185).** The "How it works" box now goes below the
  hand instead of above it, so the cards stay on screen. Only one guide opens by itself at a time.
  The trays are one compact row on phones.
- **Phones, the map.** The room now fills the space between the HUD and the controls, at least
  380 room pixels wide, instead of sitting in the top half with a 300px black band below it. The
  HUD is shorter and no longer covers the room. On short phones the part of the room that does not
  fit is clipped instead of drawing under the HUD. New `assets/layout-polish.js` replaces
  `updateAreaCamera`; it measures the HUD and menu row and re-measures when they change size.
- **Phones, battles.** The side deck folds into one row above the hand ("Show" / "Hide"). The
  enemy-move boxes show one line of their affliction (tap a box for the rest). The "Your hand"
  header is hidden and the card art is a little shorter. At 390x844 the hand now starts at y=400
  (was 451, with the side column taking a third of the width) and whole cards fit above the
  footer. The enemy portrait is larger.
- **Desktop.** The room sits below the top menu row, so the menu no longer covers the north exit
  label (Saltwind Docks in the start room). "Art credits" moved from the top row into the main menu.
- **Desktop.** The on-screen arrow pad only shows in touch mode.
- Styles: new `assets/layout-polish.css`, loaded last. Tap-to-move was re-checked at all three sizes.
- Tests: new `tests/layout-polish.test.cjs`. Screen placement (guide below the hand, folding
  side deck, no gap under the room) was checked with Playwright screenshots.

## Round 186: 23 more paintings from achubu/Cardbound

- Checked `achubu/Cardbound` again (commit f3495b8, "Complete tracked card art upgrades").
  It added 23 card paintings; all are wired in (`refreshedCardArt` in `assets/cards.js`):
  - Level 1, 2 and 3 paintings for seven cards that had only their level-0 painting: Arc
    Bulwark, Lunar Edict, Mirrorguard, Phantom Resonance, Prism Lance, Sovereign Gale and
    Tidebound. Their art now changes as they level up, like the other refreshed cards.
  - Real art for two Chronospire Suspend cards, Temporal Barrage and Clockwork Volley. Cardbound
    painted only level 0 and uses it at every level; so does this game. Their placeholder PNGs
    moved to `unused assets/assets/cards/`.
- There were no other new images (no new monsters, rooms, items or side cards).
- The 20 world-mechanic cards from Round 185 have no Cardbound art yet and keep their placeholders.
- `cards.js?v=` tag bumped to round186. `card-art` test updated (86 refreshed paintings; Temporal
  Barrage is now its example of a card with one painting).
- Fixed a flaky `crystals-touch-boss` test caused by Round 185. It fights a random Solaris enemy,
  and when that was the Solar Scarab, the new Sunstroke affliction cost 2 HP on a charging turn
  that the test expects to cost nothing. The test is about counters, so it now clears that
  fight's afflictions.

## Round 185: a card mechanic for every world

Every world now has its own card mechanic, like Chronospire's ⏳ Suspend (new
`assets/world-mechanics.js`, loaded after `world-cards.js`):

| World | Mechanic | How it works | Cards | Works against it |
|---|---|---|---|---|
| Neon Aftermath | ⌁ Hack | Hack cards add Glitch to the enemy. At 5 it crashes and skips its next action; each crash patches it (+2 to the next limit). | Packet Sniff, Logic Bomb, Ghost Protocol, Zero Day | 🛡 Firewall (Crown Observer, Crown Sentinel): wipes Glitch, +1 to the limit |
| Solaris | ☀ Heat | Heat cards build Heat (max 6, lasts between turns). Your next attack sears for 2 per Heat (Noon Blaze: 3) and spends it. | Sunstoke, Scorching Sands, Heatwave, Noon Blaze | 🥵 Sunstroke (Solar Scarab, Noon Toller): lose your Heat and 1 HP for each; with none, lose 2-4 HP |
| Sky Isles | 🪶 Tailwind | Every card played adds 1 Tailwind this turn. Tailwind cards get a bonus per card already played (up to 4). | Gust Chain, Slipstream, Wind Wall, Skydive | 🌬 Headwind (Cloud Wisp, Featherfall Matriarch): your first 2 cards next turn add none |
| Elaris | 🌱 Growth | Growth cards grow each time you play them in a fight (up to 4 times). | Sapling Strike, Barkskin, Bloom Mend, Ancient Oak | 🍂 Blight (Storm Moth, Gale Sovereign): your most-grown card withers; with none, lose HP |
| Vespera | ⚡ Stormcharge | Stored charge (max 20, lasts between turns) strikes back, ignoring Armor, when an enemy attack lands. Lightning Rod lets it out now. | Static Coil, Capacitor Spark, Thunderhead, Lightning Rod | ⏚ Dampen (Arc Wisp, Resonant Phantom): half the charge drains; with none, −1 Aether |
| Chronospire | ⏳ Suspend | unchanged (`assets/chronospire.js`) | | ⟲ Rewind |

- The 4 cards of each mechanic join that world's reward pool (`VARIETY_POOLS`, `NEW_CARD_WORLD`).
- Arriving in a world through its portal gives two of them and opens a "New mechanic" screen with
  a 3-step guide (`mechanicGift`). In Neon Aftermath, Packet Sniff and Ghost Protocol come with
  your first win. A save that loads inside a world it has not had the gift for gets it then. The
  cards go into the deck only when it has room; otherwise they wait in the collection.
- In battle, a tray above the hand shows the mechanic's count (Glitch, Heat, Tailwind, Growth,
  Stormcharge) with a "How it works" guide that opens by itself the first time you hold one of its
  cards. The cards carry a badge (Growth cards show how much they have grown). Tailwind and Growth
  change the numbers on the card face live.
- Rules text explains each keyword. Compendium → Mechanics has an entry for each.
- Placeholder art for the 20 cards (`tools/generate_world_card_art.py`; it now writes only
  missing files, because painting is not deterministic; `--force` repaints all of them).

Balance (Difficulty lab, gear worn):
- The lab's decks get the two arrival cards at the end, as the game does (they join only if the
  deck has room). Putting them first pushed Rootbind and Riposte out of the 7-card Solaris deck and
  dropped the Cistern Warden from 44% to 0%.
- The mechanic afflictions replaced one rider on five mini-bosses, and three of them got easier.
  Re-tuned health: Crown Sentinel ×1.29 → ×1.45 (53% → 43%), Resonant Phantom ×1.25 → ×1.7
  (60% → about 41%), Noon Toller ×1.22 → ×1.35 (53% → 44%). The Featherfall Matriarch and the
  Gale Sovereign stayed on target. Every other fight in all six worlds stayed on target too.
- The Node sim (`tests/talent-sim.cjs`) now loads `sun-revenant.js`. Without it the Sun Pharaoh's
  Entomb was undefined and the Node report stopped at that fight. The browser lab already loaded it.

Tests: new `tests/world-mechanics.test.cjs`. `expansion` (the first-win gift is marked taken
before the reward-choice check) and `card-variety` (52 world reward cards) updated.

## Round 184: playtest fixes for pathing and things beside the path

- Owner request: playtest for bad pathing, poor placement of interactable items, and bugs.
- **New `tests/playtest-walk.cjs`** (Playwright, run on demand):
  - In every world it walks the hero with the game's own tap-to-move routes
    (`setTouchDestination` + `move()`) through every door, from every spot where the hero
    actually arrives.
  - From each arrival it tap-routes to every item in the room, and checks placement:
    overlaps, patrols, the portal, and the HUD panel or minimap on a 1280×800 screen.
  - It opens every menu in every world.
  - Each run covers 6 × 54 rooms, about 820 arrivals, 2,321 door crossings and about 390 item
    routes.
- **Found and fixed:**
  - **Walking past something stopped a tap route.** A point of interest, the merchant, a
    Nexus Waypoint or the Cardsmith opens when you come within 40px. Items stand 12-28px off
    the path, so any tap route along that path opened them and cancelled the route; you had to
    close the menu and tap again. On a phone this hit about 70 crossings per world.
    - Now a tap route only opens what was tapped: `touchPassingBy()` and `touchTapped()` in
      `touch-controls.js`, checked in `exploration.js` and `cardsmith.js`.
    - Walking with the keys still opens what you walk into.
  - **Used points of interest popped up every time** you walked past ("You have already used
    this."). They now show a short note instead; tap one to look again.
  - **Items under the HUD or the minimap:**
    - Seen in Neon Aftermath: the start Nexus at 658,383, and lore and campfires at 102-179,
      117-120.
    - Seen in Solaris: a cache at 140,166.
    - Fix: new `screenCovered(x, y)` in `organic-paths.js` (top-left 225×180, bottom-right
      from 650,350). `organicItemSpot()` avoids those areas when a room has another spot, and
      Neon Aftermath's painted spots skip them.
    - In a Neon Aftermath room whose only painted spots are covered, the point of interest goes
      to another room. The Nexus keeps its place if there is no other spot.
  - **Two Neon Aftermath chests had a patrol standing on them:** Billboard Steps 5,4 (18px)
    and Pagoda Court 3,7 (16px), so reaching them started a fight. A painted chest spot is now
    used only when no patrol stands within 70px; otherwise the chest keeps the patrol-clear spot
    beside the street.
- **After the fixes, three runs with different seeds:** every room in every world was visited,
  every door crossed, every item reached, with no walk-past popups, no placement problems, no
  page errors and no menu errors.
- **Not covered by the walk:** patrols move and collide only in the animation loop, which the
  walker doesn't run, so walking into patrols isn't exercised. Combat is covered by the other
  suites and the Difficulty lab.
- New `tests/walk-past.test.cjs`: tap routes, used points of interest, and HUD, minimap and
  patrol clearance over three seeds in all six worlds.
- Cache tags bumped to `?v=round184`.

## Round 183: every boss re-tuned with gear worn

- The Round 182 report showed that, with gear worn, every mini-boss and final boss from
  Solaris on was too easy. It also showed Neon Aftermath's two mini-bosses the wrong way
  round: the Lunar Enforcer won 8%, the Crown Sentinel 100%.
- Owner request: Neon Aftermath's three bosses at about **40%**. Everything else keeps the
  usual targets: mini-bosses about 42%, final bosses about 29%.
- **How:** each boss's health (`BALANCE.perEnemy`) was bisected in the Difficulty lab: real
  battles in the browser, gear worn, 16 builds × 2 styles × 6 fights.
- **Cistern Warden:** its win rate barely moved with health (still 51% at 4.5×), because its
  base attack (11) is the weakest of any boss at its level. It gets **health 2.4× and +7
  attack** (538 HP, 37 attack), which wins 44%.

  | Boss | Health | Wins with gear |
  |---|---|---|
  | Lunar Enforcer | .73 → .55 | 8% → 40% |
  | Crown Sentinel | .72 → 1.29 | 100% → 40% |
  | Thorn Warden | .95 → .75 | 31% → 41% |
  | Cistern Warden | 1.4 → 2.4, +7 attack | 92% → 44% |
  | Noon Toller | .82 → 1.22 | 73% → 42% |
  | Sun Pharaoh | .77 → .96 | 51% → 31% |
  | Stormbell Warden | .65 → .76 | 52% → 42% |
  | Featherfall Matriarch | .78 → .94 | 72% → 42% |
  | Zenith Roc | .42 → .50 | 59% → 31% |
  | Tidebound Warden | .91 → 1.15 | 87% → 41% |
  | Gale Sovereign | .65 → .78 | 64% → 43% |
  | Bloom Tyrant | .58 → .70 | 58% → 29% |
  | Arc Sentinel | .72 → .90 | 66% → 42% |
  | Resonant Phantom | .99 → 1.25 | 72% → 42% |
  | Tempest Colossus | .45 → .63 | 49% → 28% |
  | Clockwarden | .85 → 1.16 | 84% → 42% |
  | Paradox Twin | .93 → 1.28 | 83% → 43% |
  | Chronarch | .47 → .62 | 60% → 29% |

- **Result:** a full lab run puts **all 80 encounters on target**. `DIFFICULTY-REPORT.md` is
  regenerated from that run.
- The lab judges the Thorn Warden against 34-50%, through the new `SIM_TARGET_BY_WORLD` in
  `assets/sim/lab.js`.
- `tests/balance-sim.cjs` still plays without gear, so it now reads these bosses as hard. Tune
  bosses with the lab, which wears gear like a player does.
- Cache tags bumped to `?v=round183`.

## Round 182: the Difficulty lab, and a difficulty report for every enemy

- Owner request: test the whole game and break down the difficulty of every enemy, each
  fought at the player's own level, with all the items available by then, and with the talent
  trees used up to that level. Owner request: run it from the compendium whenever wanted.
- **Compendium → Difficulty lab** (new section and nav link):
  - Pick a world or all worlds, and how many fights per build and style. Press **Run**.
  - It plays real battles in the compendium's hidden game frame and fills a table: each
    enemy's HP and attack at that level, typical win rate, best and worst build, average
    turns, HP left when won, gear worn, and a verdict against the targets.
  - **Copy results** gives tab-separated rows for a spreadsheet.
  - All six worlds at 6 fights take about 100 s.
  - While it runs, saving, drawing and storage writes in the frame are switched off, and
    every `aethercede-` key is restored afterwards. A journey in another tab is never
    touched; a planted save stayed byte-identical in the browser check.
- **Shared code:**
  - `assets/sim/bot.js`: the sim's bot, moved out of `tests/talent-sim.cjs`.
  - `assets/sim/lab.js`: the 16 builds, decks, earlier bosses and side cards, moved out of
    `tests/balance-sim.cjs`. It also holds `simEncounters()` (every encounter, with the gear
    available by then) and `simEncounterRun()` (all builds and styles, one step at a time).
  - The balance sim reads its settings from `lab.js`, and gives identical results (Lunar
    Enforcer check before and after).
  - The game itself does not load these files.
  - `tests/talent-sim.cjs` also loads `gear.js`. Gear does nothing unless a piece is owned.
- **New `tests/difficulty-report.cjs [fights] [world]`:** the same lab from the command line.
- **The report:** `DIFFICULTY-REPORT.md` lists all 83 encounters, 15,936 battles at 6 fights
  per build and style. 17 are off target:
  - **Neon Aftermath's mini-bosses are swapped in difficulty.** The Lunar Enforcer (Lv 5)
    wins 8% (too hard) and the Crown Sentinel (Lv 7) 100% (too easy). This was already so
    before this session (8223aab, Round 170) and does not depend on gear (98% without it).
  - **With gear worn, every mini-boss and final boss from Solaris on reads too easy:**
    - Mini-bosses: 52-92%.
    - Final bosses: the Sun Pharaoh 51%, Zenith Roc 59%, Bloom Tyrant 58%, Tempest Colossus
      49%, Chronarch 60%.
    - These were tuned in Rounds 177 and 181 without gear (about 42% and 29%), so the gear
      boosts roughly double the boss win rates.
    - Regular fights are all on target.
- New `tests/difficulty-lab.test.cjs`: every world's encounters and their gear, and one
  encounter run end to end.

## Round 181: mini-boss balance after the Vespera and Chronospire rebuild

- On the new maps the Arc Sentinel and the Clockwarden stand 2 levels higher than before
  (41 and 50). In the fair-level sim that made them slightly easy (53% and 55% wins; target
  34-50%). Chronospire's level 53 regular fights (the Thunder Mauler's zone) read slightly
  hard at 24%.
- Measured with `tests/balance-sim.cjs` (12 fights per build and style):

  | Enemy | Health | Wins |
  |---|---|---|
  | Arc Sentinel | .69 / .74 / .79 | 53% / 37% / 32% |
  | Clockwarden | .82 / .88 / .94 | 55% / 34% / 30% |
  | Thunder Mauler | .88 | level 53 regular fights 38% |

- Set to **Arc Sentinel .72** and **Clockwarden .85**, between the measured points (about
  42% expected), and **Thunder Mauler .88**.

## Round 180: 46 refreshed paintings from achubu/Cardbound

- Pulled the card art we were missing from `achubu/Cardbound` (its 2026-10-17 art refresh).
  No other files in its `assets/` were new to us, and its card definitions match ours.
  - **36 card paintings** (512 × 512 WebP). Complete four-stage sets for Rootbind, Static,
    Storm Battery, Tempest Surge, Tidecall and Verdant Pact; the missing stages for Static
    Shield (1), Thornlash (3) and Wildfire (0, 2, 3); and base paintings for Arc Bulwark,
    Lunar Edict, Mirrorguard, Phantom Resonance, Prism Lance, Sovereign Gale and Tidebound.
    Stages not painted yet reuse the nearest painted stage, as before.
  - **All 10 side-deck cards:** `sideArtPath()` (`aether-deck.js`) now points at `.webp`.
- `refreshedCardArt` (`cards.js`) lists 63 painted stages across 21 cards; 13 cards have all
  four stages.
- The 52 replaced card PNGs and 10 side-card PNGs moved to `unused assets/assets/cards/`,
  under their old paths.
- `assets/cards/art-refresh.md` and `tools/art-refresh/prompts.json` were synced from
  Cardbound. Still to come there: levels 1-3 for the seven single-stage cards, and the
  Chronospire set.
- Cache tags bumped to `?v=round180` in `index.html` and `compendium.html`.
- `card-art` checks every painting is wired in and every side card uses its painting.

## Round 179: Vespera and Chronospire are tile worlds too

- Owner request: every world is built like Solaris. Vespera and Chronospire are rebuilt from
  road tiles with `tools/build_tile_world.py vespera|chronospire`:
  - **Vespera** uses Neon Aftermath's layout as it is: start 0,1, mini-bosses 5,3 and 8,5,
    the Tempest Colossus at 8,0.
  - **Chronospire** uses it turned on its side, a tall 6×9 spire: start 1,0, mini-bosses 3,5
    and 5,8, the Chronarch at 0,8.
  - Each has 54 rooms. Rosters, levels (37-45 and 46-54) and gear stay the same.
  - The builder now handles turned layouts, grids of any size, and a new `straight-h`
    (east-west) tile shape.
- **Placeholder tiles:** `tools/paint_placeholder_tiles.py` paints both new styles:
  - Vespera: wet flagstone causeways over dark storm shallows with glowing crystals and rain.
  - Chronospire: brass floor plates through clockwork gears.
  - Each world's own rain and clockwork overlays still play over them.
- **Rooms swapped in place:** `tile-worlds.js` replaces the room tables (`VESPERA_ROOM_DATA`,
  `CHRONO_ROOM_DATA`) in place. Quiet rooms, Nexus Waypoints, boss rooms and chests come from
  the new maps; each chest is in the dead end nearest a mini-boss room.
- **Old saves:** a save on the old Vespera or Chronospire map resumes at the new start; level,
  deck, gear and boss kills stay. That world's waypoints, chests, cooldowns and used points of
  interest are forgotten. The migration runs once, and every save carries the mark
  (`tileWorlds: 179`).
- **Retired:** Vespera's three joined districts (Stormglass Reach, Prism Bazaar, Stormforge
  Foundry) were the last joined districts in the game. Their paintings, along with old Elaris's
  emerald and sunpetal, moved to `unused assets/assets/environment/areas/`.
- **Chronospire's mini-bosses get their own cards:**
  - The Clockwarden drops **Gearward Bulwark** (15 Block, draw 1).
  - The Paradox Twin drops **Paradox Edge** (16 Pierce damage, draw 1).
  - Every mini-boss in the game now has a unique card.
- **Tests:**
  - `tile-worlds` covers all four tile worlds, the full portal chain and the 6×9 spire.
  - New `rebuilt-worlds-migrate`.
  - `organic-paths` now checks every tile world's doors, arrivals and patrols on the engine.
  - Updated for the new maps: `chronospire`, `crystals-touch-boss`, `pacing`, `rebalance`,
    `area-art` and `combined-rooms`.
  - Fix: a Round 175 edit had put a `//` comment in the middle of a line in the `chronospire`
    test, which disabled its "no talent multiplier" check. It runs again.
- **Balance check** on the new maps (sim, 8 fights): Vespera's regular fights are 32-96%, the
  Resonant Phantom 43% and the Tempest Colossus 30%. Chronospire's Paradox Twin is 44% and the
  Chronarch 31%. The Arc Sentinel (53%) and the Clockwarden (55%) now sit 2 levels higher and
  read slightly easy, so their adjustment follows in the next round.

## Round 178: every world drops its own cards

- Owner request: each world has its own set of unique card drops. Chest and elite card
  rewards (choose 1 of 3) come from `VARIETY_POOLS[world]`, and no card is now in two worlds'
  pools. New `assets/world-cards.js` (after `tile-worlds.js`):

  | World | Reward cards |
  |---|---|
  | Neon Aftermath | Cleave, Riposte, Bastion, Mend, Spark, Shatter, Arc Jab, Bulwark Bash, Overclock, Static Shield, Breach Spike |
  | Solaris | Cinder Lance, Venom Bloom, Gale Cut, Prismatic Counter, **Sunflare**, **Sand Veil**, **Scarab Swarm**, **Oasis Draught**, **Solar Lance** |
  | Sky Isles | Chain Lightning, Storm Battery, Tempest Surge, **Skyfall**, **Featherguard**, **Updraft**, **Thunderclap**, **Cloudburst** |
  | Elaris | Thornlash, Wildfire, Rootbind, Tidecall, Verdant Pact (the forest cards, moved from Solaris), **Elder Root**, **Spore Cloud**, **Briar Wall** |
  | Vespera | Mirrorguard, Prism Lance, **Crystal Shard**, **Crystal Ward**, **Riptide**, **Squall Step** |
  | Chronospire | its seven Suspend cards |

- The 17 new reward cards use existing effects only:
  - Sunflare: fire, Burn.
  - Sand Veil: Block + draw.
  - Scarab Swarm: 3 hits + Poison.
  - Oasis Draught: heal + Block.
  - Solar Lance: fire, Pierce.
  - Skyfall: air, draw.
  - Featherguard: Block + a card next turn.
  - Updraft: draw + Aether.
  - Thunderclap: lightning, halves the next enemy attack.
  - Cloudburst: water, 2 hits + heal.
  - Elder Root: earth, Poison.
  - Spore Cloud: Poison + draw.
  - Briar Wall: Block + Bind.
  - Crystal Shard: lightning, Pierce.
  - Crystal Ward: Block + halves the next enemy attack.
  - Riptide: water, draw.
  - Squall Step: Block + Aether.
- **Mini-boss cards:**
  - Elaris's Tidebound Warden and Gale Sovereign drop Tidebound Aegis and Sovereign Gale again.
  - Solaris's Cistern Warden drops **Cistern Aegis**.
  - Solaris's Noon Toller drops **Noon Peal**.
  - The Sky Isles' Stormbell Warden drops **Stormbell Toll**.
  - The Featherfall Matriarch drops **Featherfall Grace**.
  - A drop you already received stays received (`miniDrops` keeps the mini-boss ids).
- **Art:** new `tools/generate_world_card_art.py` paints placeholders for all 21 new cards at
  all 4 levels, with the existing card pipeline and a motif per card.
- Compendium and `cards.js` cache tags bumped. `tests/balance-sim.cjs` still uses its Round 177
  decks for the new worlds (the cards a player carries in), so its numbers are unchanged.
- New `tests/world-cards.test.cjs` checks:
  - No card is in two pools, and offers come only from the current world.
  - Forest cards drop in Elaris, every new mini-boss has its own card, and new cards play as
    written.
  - Every new card has art at all four levels.
- `card-variety` now counts 32 world reward cards.

## Round 177: balance for worlds 3 to 6

- Tuned with `tests/balance-sim.cjs` (16 talent builds × 2 play styles, fair-fight levels).
  Targets: regular fights about 75% wins on average, mini-bosses about 42%, final bosses
  about 29%. Each world's health multiplier was bisected first, then each boss's own
  health.

  | World | `regionHp` | Mini-bosses (hp) | Final boss (hp) | Sim result: regular / minis / boss |
  |---|---|---|---|---|
  | Sky Isles | 2.35 → **2.2** | Stormbell Warden .65, Featherfall Matriarch .78 | Zenith Roc .42 | 58-91% / 42%, 41% / 31% |
  | Elaris | 3.3 → **2.22** | Tidebound Warden .91, Gale Sovereign .65 | Bloom Tyrant .58 | 50-92% / 42%, 48% / 28% |
  | Vespera | 2.35 → **3.02** | Arc Sentinel .69, Resonant Phantom .99 | Tempest Colossus .45 | 45-92% / 42%, 43% / 30% |
  | Chronospire | 3.3 → **3.36** | Clockwarden .82, Paradox Twin .93 | Chronarch .47 | 41-100% / 40%, 42% / 31% |

- Why it moved:
  - At their new levels (+18), Vespera and Chronospire had become too easy: the player has
    18 more levels of talents by then.
  - Elaris on Chronospire's old values was too hard, because Chronospire's numbers assumed
    Suspend cards.
- The sim does not wear gear yet, so real fights are a little easier than these numbers.

## Round 176: gear, two pieces per world that open its boss room

- Owner request: each world has only two items, and both are needed to unlock its boss room.
  Each item is worn and gives a small boost (Armor, attack, health, armor piercing,
  elemental attack, one free cleanse). Items get placeholder graphics and a separate
  **Gear** screen like the Aetherlink.
- **The rule, in every world:** each mini-boss guards one gear piece in its room. You can
  take it once the mini-boss is beaten. Every door into the final boss room is sealed
  (`requires: 'gate:<world>'`) until you hold both pieces, or once that boss is already
  beaten, so old saves aren't locked out.
- **The 12 pieces** (`GEAR` in the new `assets/gear.js`), across 5 slots:

  | World | First mini-boss | Second mini-boss |
  |---|---|---|
  | Neon Aftermath | Ember Gloves (gloves): +1 attack | Briarstep Boots (boots): +1 Armor |
  | Solaris | Sunwoven Shirt (shirt): +5 max HP | Scarab Belt (belt): Pierce 1 |
  | Sky Isles | Galeweave Pants (pants): +1 elemental | Cloudstep Boots (boots): 1 free cleanse |
  | Elaris | Thornhide Gloves (gloves): +2 attack | Mossweave Pants (pants): +2 Armor |
  | Vespera | Stormglass Belt (belt): Pierce 2 | Tempest Gloves (gloves): +2 elemental |
  | Chronospire | Timeworn Shirt (shirt): +12 max HP | Hourglass Belt (belt): 1 free cleanse |

  - Attack and elemental add to card damage, through the talent damage hook.
  - Pierce ignores enemy Armor.
  - Armor stacks with Reactive Plating.
  - A free cleanse is a **✚ Gear cleanse** button in battle: one Purifying Light per fight.
- **Gear screen:** a new **Gear** button sits beside Aetherlink. It shows five slots (boots,
  shirt, pants, belt, gloves), each with a picker, plus the whole collection: undiscovered
  pieces say which world guards them. A piece goes on when you pick it up if its slot is
  empty. Gear can't be changed mid-fight.
- **Art:** new `tools/paint_gear_icons.py` paints a placeholder icon per piece in its world's
  colours (`assets/items/gear/<id>.png`). On the map a piece shows its icon. Owner art with
  the same file names replaces them.
- **Neon Aftermath:**
  - The relic gates are gone. Only the Warden's Crown is sealed.
  - The Ember Sigil is now the Ember Gloves, still in the Moon Temple.
  - The Briarstep Boots moved to the Crown Sentinel's Scrap Fortress.
  - The Moon Lens is retired.
  - The hidden Upgrade Crystal (owner request) is now a crystal chest at 4,4, the dead end in
    the middle of the north edge. A save that already took it finds that chest open.
  - Gear ids stay in `state.relics`, so old saves keep the Ember Sigil and the Boots as their
    gear.
- **Chests moved out of the mini-boss rooms** to nearby rooms, under their old ids, so opened
  chests stay opened:

  | World | Moves |
  |---|---|
  | Neon Aftermath | 8,9 → 5,4 |
  | Solaris | 5,2 → 3,2, 8,0 → 8,2 |
  | Vespera | 1,5 → 2,5, 11,2 → 10,2 |
  | Chronospire | 0,3 → 1,3, 6,6 → 6,5 |
  | Sky Isles | 5,3 and 0,3 |
  | Elaris | 5,2 and 0,2 |

- The objective names the missing pieces and their guardians until both are found.
- **Fixes:**
  - The exploration map's completion counted every relic you carried from other worlds,
    and could go past 100%. It now counts only this world's.
  - The Safe tag on the map uses each world's real start room.
- **Tests:**
  - New `tests/gear.test.cjs`.
  - `relic-quest` now plays the gear chain in all six worlds.
  - Updated: `neon-world`, `room-art`, `rebalance`, `expansion`, `chronospire` (doors into the
    boss room are `{to, requires}` objects) and `solaris-roster`.

## Round 175: the Sky Isles and Elaris join the journey (worlds 3 and 4)

- **Six worlds**, in travel order: Neon Aftermath, Solaris, **Sky Isles** (`sky`), **Elaris**
  (`wilds`), Vespera, Chronospire. Each final boss room's portal leads to the next world's
  start, and each start leads back. Solaris's Solar Crown now opens to the Sky Isles, and
  Vespera's start returns to Elaris.
- **Vespera and Chronospire move up two worlds:** their rooms are 18 levels higher (Vespera
  37-45, Chronospire 46-54).
- **New `assets/tile-worlds.js`** (after `chronospire.js`; data in `assets/sky-data.js` and
  `assets/wilds-data.js` from Round 174) does the following:
  - Runs Solaris's painted-world engine once per world: walk mask, loose crossings and the
    flipped tile per room.
  - Sets up both rosters, rooms, portals, quiet rooms, Nexus Waypoints, lore, events and the
    objective.
- **Sky Isles roster** (sprites borrowed and tinted sky-blue until art arrives):

  | Enemy | Element | Affliction |
  |---|---|---|
  | Sunfeather Drake | fire | Crush |
  | Cloud Wisp | water | Static |
  | Gale Harpy | air | Barrage |
  | Thunderhorn Ram | earth | Rend |
  | The Stormbell Warden (mini-boss, Stormbell Tower) | air | Shackle + Static |
  | The Featherfall Matriarch (mini-boss, Featherfall Roost) | water | Siphon + Fog |
  | **The Zenith Roc** (final boss, The Eye of the Sky) | air/fire | Empower, Barrage, Enfeeble |

  - Events: Updraft Well, Abandoned Aerie, Singing Chimes, Starwell.
  - Lore: Wind Chimes.
- **Elaris roster:** the forest creatures come home under their original names and sprites,
  untinted:
  - Cinder Fox, Blight Antler, Drowned Heron, Storm Moth.
  - The Tidebound Warden (Drowned Weir) and The Gale Sovereign (Stormwing Canopy).
  - **The Bloom Tyrant** (Elderbloom Sanctuary).
  - They have their own ids (`elarisFox`, `tideboundWarden`, `elarisTyrant`, ...), so
    Solaris's renamed desert roster keeps its ids.
  - Events: the forest set (Moonlit Spring, Wounded Ranger, Glowing Seedpod, Vines).
  - Lore: Elder Stones.
- **World registry in `expansion.js`:** `WORLD_ORDER`, `WORLD_NAMES`, `TILE_REGIONS`,
  `regionStartRoom()`, `regionTierTypes()` and `WORLD_BOSS_ROOMS`. Portals, start rooms,
  spawns, chests, saves, distances, titles and the exploration map read these instead of
  per-world `if` chains. `regionIndex()` (`aether-deck.js`) is the world's place in
  `WORLD_ORDER`. Affliction strength and side-card tiers follow it, and Dispel damage grows
  4 + 3 per world.
- **Deck slots:** the Zenith Roc and the Bloom Tyrant each add a deck slot (`WORLD_BOSSES`).
- **Balance:** this round ships starting values. The Sky Isles take Vespera's old
  multipliers and Elaris takes Chronospire's. `tests/balance-sim.cjs` now covers all six
  worlds (`ONLY_REGIONS=sky,wilds`), and the tuned values follow in the next round.
- **Card rewards** in the new worlds borrow Vespera's and Solaris's pools until Round 177
  gives every world its own.
- **Compendium:** lists both new worlds and the new levels.
- **Tests:**
  - New `tests/tile-worlds.test.cjs`: world order, 54 rooms each, enemies on paths, bosses,
    quiet rooms, the tiles ship, levels, the portal chain, rosters and art.
  - `region-rooms-load` covers all six worlds.
  - `chronospire` and `crystals-touch-boss` are updated for the new order.

## Round 174: tile kits for worlds 3 and 4 (Sky Isles and Elaris)

- Owner plan: six worlds in order: Neon Aftermath, Solaris, a new sky world, Elaris (the
  forest, with the old forest creatures), then Vespera and Chronospire. Elaris and every later
  world are built like Solaris, from road-shaped tiles flipped to fit each room.
- New `tools/build_tile_world.py sky|wilds`: Solaris's builder generalised. It reuses the
  tracer and flips from `tools/build_solaris.py`, so Solaris's output does not change. Each
  world turns Neon Aftermath's 54-room layout a different way, so the three tile worlds have
  different maps:

  | World | Region id | Map | Start | Mini-bosses | Final boss | Levels |
  |---|---|---|---|---|---|---|
  | Solaris | `elaris` | flipped top-to-bottom | 0,0 | 5,2 / 8,0 | 8,5 | 10-18 |
  | Sky Isles | `sky` | flipped left-to-right | 8,1 | 3,3 / 0,5 | 0,0 | 19-27 |
  | Elaris | `wilds` | turned half way round | 8,4 | 3,2 / 0,0 | 0,5 | 28-36 |

  The region id `elaris` stays with Solaris so saves carry over; the forest world is `wilds`.
  The builder writes `assets/<world>-data.js` (`TILE_WORLD_DATA.<world>`: walk mask, tile plan,
  rooms, the start/boss/mini-boss rooms and the placeholder list) and the room tiles as `.webp`.
- New `tools/paint_placeholder_tiles.py sky|wilds` paints a stand-in for each of the 7 road
  shapes the layout needs (cross, corner, t-bottom, t-right, straight, dead-bottom,
  dead-right): marble walkways on grassy islands over clouds for the sky, and dirt trails
  under tree canopy for Elaris. It also writes each tile's exact walk area to
  `src/masks/<name>.png`, so the stand-ins need no colour tracing. Owner paintings
  (e.g. `src/cross-a.jpg`) replace them; delete the `-ph` tile then.
- The new data is not loaded by the game yet (next round).

## Round 173: saves in every Chronospire room load

- **Bug:** a save made in 6 of Chronospire's 34 rooms would not load: `9,4`, `9,5`, `9,6`,
  `6,6` (Paradox Twin), `8,6` and `8,7` (the Chronarch). `validateImport` checked
  Chronospire rooms against Solaris's room list, so those rooms failed with "Invalid room"
  and "Continue" reported no save.
- **Fix:** new `regionRoomKeys(region)` in `expansion.js` returns each world's own room list.
  The worlds planned next will extend it.
- New `tests/region-rooms-load.test.cjs` validates a save in every room of every world.

## Round 172: Solaris enemies fit the desert city

- Owner request: rename and rework the Solaris enemies to fit a sun-scorched brass desert
  city. The owner will send new art later. Ids are unchanged, so saves, boss kills and
  mid-fight saves carry over.

  | Was | Now | Change |
  |---|---|---|
  | Cinder Fox | **Solar Scarab** ☼ | fire, Barrage |
  | Drowned Heron | **Mirage Ibis** | water, Siphon |
  | Blight Antler | **Dune Scorpion** | earth, Enfeeble |
  | Storm Moth | **Dust Devil** | air, Mind Fog |
  | The Tidebound Warden | **The Cistern Warden** | mini-boss, Scrapwall Stronghold |
  | The Gale Sovereign | **The Noon Toller** 🔔 | mini-boss, Temple of the Noon Bell |
  | The Bloom Tyrant | **The Sun Pharaoh** ☉ | final boss, Solar Crown |

- **The Sun Pharaoh** shifts between sun and sand (fire/earth, was earth/air). It now uses
  Entomb, the Revenant's linen wrap, in place of Lacerate (Entomb, Empower, Rend).
- Solaris Sun Dial lore, the Solaris objective and the compendium texts use the new names.
- **Art:** the new enemies still show the old forest sheets for now. `ELARIS-ART.md` lists
  the planned file for each one (`solar-scarab.png`, `mirage-ibis.png`, `dune-scorpion.png`,
  `dust-devil.png`, `cistern-warden.png`, `noon-toller.png`, `sun-pharaoh.png`). Vespera
  and Chronospire used to borrow the Solaris ids for their recolored sprites. They now
  borrow art-only keys (`forestFox`, `forestHeron`, `forestStag`, `forestMoth`,
  `forestTyrant`), so new Solaris art won't change them.
- Unchanged: the mini-boss card drops (Tidebound Aegis, Sovereign Gale) and the Stormglass
  Covenant keep their names.
- New `tests/solaris-roster.test.cjs`. Cache tags bumped to `?v=round172`.

## Round 171: resuming a journey keeps your place in Neon Aftermath

- **Bug:** after a refresh, "Continue saved journey" put you back at the
  Afterlight Refuge with the map wiped back to one room. Level, deck, relics
  and boss kills stayed.
- **Cause:** `expansion.js` bound the start button straight to its own
  `newGame`, so the wrappers added later never ran from the button. One of
  them, in `neon-world.js`, marks new games with `cityWorld: 1`. Without that
  mark, every load ran the Round 91 old-city migration, which resets city
  exploration. The aether-deck and exploration `newGame` wrappers were skipped
  too; loads filled in what they set up.
- **Fix:** the start and resume buttons now call the current `newGame` and
  `load`. `neon-world.js` also adds the mark on every save, because a game in
  progress is always on the current map. A save that was made without the
  mark still resets one more time on its next load, then keeps its place.
- New `tests/resume-progress.test.cjs`. Cache tags bumped to `?v=round171`.

## Round 170: the Revenant walks

- The owner's 4-frame walk loop for the Sunwrapped Revenant (contact, passing, contact, passing) is
  keyed off magenta into `assets/monsters/elaris/sun-revenant-walk.png`. Each frame is anchored on
  its legs and set on a shared foot line. Map patrols loop it every 1.1s and flip it when they turn.
  Battle keeps the pose sheet: stand and sway, club swing and recoil.
- The walk sheet ships with the game, so it is wired in directly instead of being probed at load.
- The keyer now also removes magenta specks of 4 pixels or more trapped inside the figure.

## Round 169: the Sunwrapped Revenant, a tech mummy for Solaris

- New Solaris patrol enemy, the **Sunwrapped Revenant** ☥: 50 HP, 9 attack, earth (its charged
  strike poisons). It joins the Solaris wildlife pool (`assets/sun-revenant.js`, loaded after
  `battle-hud`), and the compendium lists it.
- **Entomb**, a new affliction and its signature move: when it lands, the strongest card in your
  next hand is wrapped in linen and can't be played that turn. The card shows "☥ ENTOMBED".
  Purifying Light unwraps it, and Null Anchor prevents it.
- **Art:** the owner's 4-pose sheet, keyed off magenta (`assets/monsters/elaris/sun-revenant.png`).
  The poses are separate stances, not a loop, so the Revenant stands with a breathing sway, swings
  its club when it hits you and recoils when you hit it. If `sun-revenant-walk.png` is added, map
  patrols walk with it instead.
- Also: the compendium's Solaris blurb now describes the desert city.
- New `tests/sun-revenant.test.cjs`; `elaris-wildlife` now expects five Solaris species.

## Round 168: one thing per room

- No room holds two things any more. Waypoints, the Cardsmith, the merchant, points of
  interest (lore, shrines, campfires, caches, sealed vaults, events), relics and hidden chests
  each get their own room.
- **The Cardsmith** used to stand beside the middle Nexus Waypoint. It now has its own room about
  halfway into each world, not in or next to the waypoint's room (`cardsmithRoom` in
  `assets/cardsmith.js`). Points of interest and the merchant skip that room.

  | World | Cardsmith room |
  |---|---|
  | Neon Aftermath | 2,7 Carousel Green |
  | Solaris | 0,4 Ember Terrace |
  | Vespera | 6,5 Ion Marsh Shoals |
  | Chronospire | 6,2 Hourglass Walk |

- **Neon Aftermath's Moon Temple** held both the Ember Sigil and a crystal chest. The chest moved
  to Pagoda Court (3,7), a dead end in the same district, so it is now an off-path find instead of
  being locked behind the Lunar Enforcer.
- Portals are exits, not items, so a start room's waypoint still sits beside the return portal.
- New `tests/one-per-room.test.cjs` checks every world over 5 seeds and 4 merchant moves.
  `cardsmith` and `rebalance` tests are updated; the boss-locked chest test now uses the Crown
  Sentinel's Scrap Fortress.

## Round 167: last Solaris stand-in replaced

- The owner's `sol-dead-top` (road from the top into a turnaround circle) is the dead end for the
  4 rooms that only open north (2,2 3,2 8,2 6,5), unflipped. New shape `dead-top` in
  `tools/build_solaris.py`, with a hand-drawn walk area. Its sand alley below the circle stops short
  of the bottom edge, since no room connects there.
- Solaris now has no stand-in tiles (`SOLARIS_PLACEHOLDERS` is empty). Still to come: the start
  camp and the upright corner, T-junction and observatory paintings.

## Round 166: Solaris crossroads and west dead end

- The owner's `sol-cross-a` (sun-dial roundabout) and `sol-cross-b` (mirror towers) replace the
  crossroads stand-in in 8 rooms, 4 each. `sol-dead-left` (collapsed solar tower) is the room that
  only opens west (4,5). New shape `dead-left` in `tools/build_solaris.py`; the `cross-ph` and
  `dead-right-ph` stand-ins are gone.
- The tracer misses the round plazas, so `EXTRA` adds the roundabout and the dead end's plaza to
  the traced roads.
- `sol-start` in this upload is the colonnade avenue again, so it isn't used. The start camp
  (right and bottom exits) is still to come. The north dead end is the last stand-in.

## Round 165: fewer upside-down Solaris rooms

- `tools/build_solaris.py` now flips a tile top to bottom only when no unflipped or mirrored
  option fits the room, since that flip turns painted buildings upside down. That takes the
  T-junction (`t-right-a`) and straight tiles off the flipped list. The corners, the
  `t-bottom` T-junctions, the north dead end and the observatory still need the flip until
  upright paintings arrive; prompts for those went to the owner.

## Round 164: Solaris landmark rooms and the colonnade straight

- Six of the owner's landmark paintings are now one-off rooms (`assets/environment/solaris/src/landmarks/`):

  | Room | Painting | Notes |
  |---|---|---|
  | 8,5 The Solar Crown | `sol-boss` (arena stronghold) | Bloom Tyrant |
  | 5,2 Scrapwall Stronghold | `sol-miniboss` | Tidebound Warden; was "Temple of the Noon Bell" |
  | 8,0 Temple of the Noon Bell | `sol-relic-ember` (sun temple, brazier) | Gale Sovereign; was "Mirror Fortress" |
  | 0,2 Statue Garden | `sol-relic-boots` | |
  | 6,2 Shattered Array | `sol-relic-crystal` | mirrored left to right |
  | 5,5 Brass Observatory | `sol-relic-lens` | flipped top to bottom (this room only opens north) |

  Each painting went to a room whose exits fit it, preferring no top-to-bottom flip, which turns
  buildings upside down. The two mini-boss room names were swapped to match their new art.
- The colonnade avenue paintings are the real `straight` tiles (`straight-a`, `straight-b`), so
  `straight-ph` is gone. The north dead ends are now cut from the real straight.
- These paintings use textured paving and sand plazas the colour tracer can't follow, so
  `tools/build_solaris.py` has hand-drawn walk areas (`MANUAL`) for them, and a `LANDMARKS` table
  that pins each painting to its room and checks the exits fit.
- Still placeholders: the crossroads (8 rooms), the north dead end (4 rooms) and the west dead end
  (1 room).
- New `tests/solaris-landmarks.test.cjs`.

## Round 163: deck size grows with each world conquered

- Max deck size no longer gets a flat +4 outside Neon Aftermath. Instead it grows by +1, for
  good, each time you beat a world boss that opens the next world: the Thorn Warden (Solaris),
  the Bloom Tyrant (Vespera) and the Storm Tyrant (Chronospire). With no talents or devices that
  is 6 in the city, then 7, 8 and 9 (`worldDeckBonus` in `index.html`).
- A save whose deck is now over the limit is trimmed to fit when it loads (`fitDeckToLimit`); the
  extra cards stay in the collection. Without this the deck-limit check would block every fight.
- Talents: removed the unused `talentScale()` and the "boosted" wording around the stepped values.
  Talents give the same fixed amounts in every world (Plating 1/2/4/6/8 and so on, as in the
  talent descriptions).
- New `tests/world-deck.test.cjs`; `expansion` and `chronospire` tests updated.

## Round 162: fewer patrols in Solaris

- Solaris rooms with two or more regular patrols now spawn one fewer than the shared distance
  formula (`areaPatrolCount`) gives: middle rooms 2→1, far rooms 3→2. Rooms that had a single
  patrol keep it, so no ordinary room is left empty. Mini-boss and boss rooms (`5,2`, `8,0`,
  `8,5`) keep their boss. Across the 54 rooms the regular patrols drop from 96 to 58
  (`roomSpawns` in `assets/expansion.js`). Other worlds are unchanged.
- New `tests/solaris-patrols.test.cjs` checks the count room by room, the bosses, and that the
  city still uses the full count.

## Round 161: armed counters are shown like Frozen

- When a Prismatic Counter is armed, the enemy's status strip shows "⛨ Next fire strike
  countered" (with the element it answers; hover for the effect), the same way Frozen shows
  (`assets/battle-hud.js`). The enemy-move bubble for that charged strike reads "countered · no
  damage" instead of its damage (`assets/aether-deck.js`).

## Round 644: bosses respawn after ten minutes

Owner: "everything should be hard but beatable, you should need to grind for gear and cards to beat harder enemies, is that
the case?", then "enemies should respawn, so should bosses" and "boss respawn timer should be like 10 minutes".

- Regular patrols already came back (3 room moves after a win). Bosses and mini-bosses never did, so nothing tough could be
  farmed. Now a beaten boss or mini-boss returns `BOSS_RESPAWN_MS` (10 minutes, real time) after its defeat
  (`state.bossBackAt`, `spawnAvailable` in `assets/expansion.js`).
- `state.bosses` still means "beaten at least once", so portals, the gear gate, deck slots, quests and the side-deck unlock
  are unchanged. A rematch (`b.rematch`) gives XP, the loot chest roll, the boss Soulbound roll and the helmet if you
  still lack it; first-kill rewards stay one-time (the mini-boss's Upgrade Crystal, its unique card, the covenant gifts).
- A boss that has come back never starts a fight the moment you enter its room (the portal back from the next world lands
  you in the old boss room): a rematch starts only after 1.5 s in the room (`REMATCH_ARRIVAL_MS`).
- `tests/world1-build-test.cjs` takes `LVUP=<n>`, `NOGEAR=1` and `CARDLV=<n>`. What moves world 1's late fights (combined
  decks, average win %):

  | | Thorn Warden | Reactor Mauler |
  |---|---|---|
  | as played (gear, card level 1) | 32 | 58 |
  | no gear | 7 | 58 (no gear yet there) |
  | cards at level 0 / 2 | 4 / 83 | 23 / 93 |
  | +1 / +2 / +3 player levels | 35 / 46 / 57 | 65 / 68 / 72 |

  Gear and card upgrades are the big levers; levels help less. Gear itself is fixed (two pieces a world plus a helmet), so
  grinding means XP, card drops and Cardsmith upgrades.
- `tests/boss-respawn.test.cjs`.

## Round 645: gear is a drop; boss doors open with switches, quests and a puzzle

Owner: "make the gear an item drop instead of showing it in the room with the boss", then "lets remove gear as a requirement to
open rooms and add doors that need to be open by switches or a relevant new quest"; asked which, "Mix of switches, new quests,
maybe an in world puzzle?".

- **Gear drops.** Each mini-boss drops its world's gear piece when first beaten (`rooms[k].gearDrop`, `grantGear` in
  `assets/gear.js`), worn at once when the slot is empty, with a line on the victory screen. Nothing lies in the room any more;
  a rematch (Round 644) drops nothing more. Saves whose mini-boss was beaten but whose piece still lay there get it on entering
  the world.
- **Gear opens no door.** Each boss door has a lock instead (`assets/boss-doors.js`, `BOSS_DOOR_LOCKS`):

  | World | Door | Lock |
  |---|---|---|
  | Neon Aftermath | the Thorn Warden's | the three Blackout breakers |
  | Solaris | the boss's | quest: three Sun-Seal Shards |
  | Sky Isles | the boss's | puzzle: the Wind Lock |
  | Elaris | the boss's | the three Spirit Lanterns |
  | Vespera | the boss's | quest: three Tide Key Fragments |
  | Chronospire | wing 1 boss (was the Clockwarden's gear) | puzzle: the Gear Lock |
  | Chronospire | wing 2 boss (was the Paradox Twin's gear) | quest: three Hour Hands |

  - Switches: the world's existing three switches now open the boss door as well as the vault.
  - Quest: walking into the sealed door tells its story and offers the quest; three pieces then appear in rooms of their own
    (near, mid-way and far, among rooms you can reach before that door). The quest shows on the Quests screen and in the objective.
  - Puzzle: a rune lock stands alone in the nearest free room to the door. Four runes in a ring; pressing one flips it and the
    next. It starts a few presses from solved (always solvable); light all four.
  - A boss already beaten keeps its door open; saves whose door their gear had opened keep it open (`restoreGame`).
- The lock rooms are picked after every other object system has placed its own (an early version picked them inside the POI
  placement and moved quest NPCs onto a merchant and a lore stone on the Sky Isles; the walk caught it).
- `tests/boss-doors.test.cjs` (new); `tests/relic-quest.test.cjs` rewritten for the drops; `chrono-gen` and `neon-world` tests
  updated (the Chronospire's chain is breaker 1 → Gear Lock → boss 1 → breaker 2 → Hour Hands → boss 2 → breaker 3 → boss).
- Checked in the browser: Sky Isles and Chronospire walks clean (same as main, minus the two gear pieces), the Wind Lock's menu
  and the Solaris door quest.
- The objective names the boss behind the sealed door; the city's start room keeps its "Head east into the city." Saves are
  written unchanged on load unless a door needs keeping open (`save-roundtrip`). Tests updated: `neon-world`,
  `neon-world-migrate` (an old save whose Lunar Enforcer was beaten gets its Ember Gloves), `rebalance`. Full suite run:
  `sprite-audit`, `sprite-aspect` and `wearable-tool` fail on main too (art checks), nothing else fails.

## Round 646: one prompt for every world's sealed doors

Owner: "lets get a single prompt to generate doors for every world at once, we want them to look nice and look like part of the
world at the seam". `tools/art-refresh/door-prompts.md`: one prompt, a 6 x 4 sheet on magenta (Elaris's art is green): per world
a gate across the road at the room's edge, front (north and south doors) and side (east and west doors), sealed and open, with
pillars on the kerbs and nothing drawn under them so the street shows through. Notes on checking and cutting the sheet. Waiting
on the owner's sheet; today only the Chronospire draws a gate.

## Round 647: gates on every locked door, from the owner's sheet

Owner sent a 6x3 gate sheet (front sealed, front open, side sealed per world): "just use the 3rd row for doors on the sides for
now, that's the look im going for" (read as the third column, the narrow side-on gates).

- `tools/cut_gate_sheet.py` cuts the sheet: the magenta is unmixed from edge pixels (no pink fringe, none trapped inside), each
  piece trimmed to its solid pixels, saved as `assets/items/poi/<world>-gate-<front-sealed|front-open|side-sealed>.webp`.
- `assets/boss-doors.js`: `doorRoadAt(key, dir)` finds the road at a doorway (the street cells on the room's edge in the
  generated worlds plus a kerb each side; the 100px door stub in the Chronospire); `doorGateBox` scales a front gate by one
  factor so the gap between its pillars (`GATE_OPEN`, measured on the sheet) is that road, centred on it, standing on the south
  edge or just inside the north one; a side gate is the side-on piece, as long as the road is wide, on the east or west edge,
  drawn only while sealed. The sealed/open picture follows `doorLocked`.
- The exit's name label ("LOCKED · Warden's Crown") moves just off its gate, into the room, so the lock shows.
- The Chronospire's own Round 642 gate (`chronoGateBox`) is gone; its two pictures moved to `unused assets/items/poi/`.
- Tests: `tests/door-gates.test.cjs` (every world: a road at each gated door, pictures exist, never stretched, front gates fit
  the road and keep their pillars when open, side gates on the edge and only while sealed) replaces `chrono-gates.test.cjs`.
  boss-doors, chrono-gen, neon-world, relic-quest, save-roundtrip and review-fixes pass; `SEED=9` city playtest walk clean.

## Round 648: opened gates turn grey and faded

Owner: "greyscale it when open and reduce opacity". An opened boss door keeps its gate, drawn greyscale at 45% opacity
(`GATE_OPEN_FADE` in `assets/boss-doors.js`): the front-open piece on north/south doors, and now the side piece on east/west
doors too (before, an open side door showed nothing). `tests/door-gates.test.cjs` updated; checked by screenshot in all six worlds.

## Round 649: only the side gates fade when open

Owner: "oh no i only wanted that for the side profile doors". An opened north/south door shows its open gate in full colour again
(as in Round 647); only an opened east/west door's side gate is greyscale at 45% opacity.

## Round 650: a simpler gate prompt

Owner: "make a new simpler prompt that will show open and closed doors, gemini got confused lets try again". A shorter
6 x 4 sheet prompt in `tools/art-refresh/door-prompts.md` (front closed, front open, side closed, side open), each world's gate
described once, with a one-row fallback. No game change.

## Round 651: the second gate sheet

The owner's sheet from the Round 650 prompt came back as seven pieces a row: the closed front gate, the open front gate as two
halves, a side-view pillar with its seal, the doors edge-on (a thin bar) and plain pillars. `tools/cut_gate_sheet.py` (rewritten;
the Round 647 cutter and pieces are in `unused assets/items/poi/gate-sheet-647/`) finds the pieces by the magenta between them and
assembles four pictures per world: front-sealed; front-open (the two halves where the closed gate's outer pillars stand, both front
pictures one size with level feet); side-sealed (a pillar on each kerb, 1.8 pillar heights apart, the doors edge-on behind and
between them); side-open (the plain pillars alone). It prints `GATE_PICS`, `GATE_OPEN` and `GATE_SIDE` for `assets/boss-doors.js`.
A side door's lower pillar stands on the road's lower kerb and its upper pillar on the upper kerb; an opened side door shows its own
picture, so Rounds 648-649's grey fade is gone. The owner liked the city, desert and sky side pieces; the forest, storm coast and
clockwork side pieces (their edge-on doors carry caps that repeat) are to be redone. `tests/door-gates.test.cjs` updated.

## Round 652: clean side doors in the forest, on the coast and in the Chronospire

Owner: the city, desert and sky side gates look good, "we need to re prompt the rest"; Gemini kept adding pillars, so "can you
create these yourself in canva". Canva's pieces were unusable (bars about 30 times taller than wide, a line a pixel or two thick in
the game, and only small previews could be downloaded). The real fault was the stacking: Elaris's, Vespera's and the Chronospire's
edge-on doors carry end caps, which repeated in the gap. For those three (`ONE_LEAF` in `tools/cut_gate_sheet.py`) the side gate
now uses one copy of the door, scaled by one factor so both caps sit behind the pillars; the other three are unchanged.
`GATE_ART_VERSION` 652.

## Round 653: one-picture prompts for the three edge-on doors

Owner: "give me prompts that you think will get you what you need 1 at a time". Three prompts in
`tools/art-refresh/door-prompts.md`, one picture each: the closed door seen edge-on for the forest, the storm coast and the
clockwork tower (the only pieces still wanted), each a plain upright strip about six times taller than wide, flat ends, its lock
halfway up, nothing else. No game change.

## Round 654: the owner's edge-on doors for the forest, coast and clockwork side gates

The owner's three pictures from the Round 653 prompts (one clean edge-on door each, flat ends, the lock halfway up) are keyed and
trimmed into `tools/art-refresh/gates/<world>-door-edge.png`; `tools/cut_gate_sheet.py` uses them (`DOORS`) in place of the sheet's
capped bars for Elaris, Vespera and the Chronospire, one door scaled by one factor between the two pillars. City, Solaris and Sky
Isles side gates unchanged. `GATE_ART_VERSION` 654.

## Round 655: a slower walk

Owner: "can we slow down both the up and down and horizontal walk animation speed". The hero takes one step of the 8-step walk
every HERO_STEP_PX he moves (Round 632); both step lengths are about 30% longer, sideways 9 -> 12px and up/down 13 -> 17px, so the
legs cycle more slowly while he moves at the same speed (175px/s): a full stride is 0.55s sideways (was 0.41s) and 0.78s up or
down (was 0.59s). `tests/hero-walk.test.cjs` passes.

## Round 656: a narrower HUD panel with tracked quests; found cards in full colour

Owner: "reduce the size of this area horizontally and add an option to track quests in this area below". The HUD panel is 260px
wide (was 330px). `assets/quest-tracker.js` (after `boss-doors`): each active quest on the Quests screen has a Track button
(`questTrack`, up to `QUEST_TRACK_MAX` = 3, the oldest dropped for a fourth); a newly taken quest is tracked while there is room;
tracked quests show under the panel with their progress (another world's dimmed and named); finished quests fall off. Stored in
`state.quests.tracked`. Quest rows carry `data-quest-id`. `tests/quest-tracker.test.cjs`; checked in the browser.

Owner: "why do cards you find show up greyed out sometimes as reward?" Cards already given to you (a loot chest's card, a boss's
card, a chest's or point of interest's cards) are drawn as unclickable cards, and every unclickable card was greyed like one you
can't afford. In `#randomReward`, `#poiRewards` and `#chestCardHost` they now show in full colour with a "✓ Yours" tag
(`assets/pickups.js`).

## Round 657: gear shows on the victory screen as a card-sized tile

Owner: "gear should show up next to cards when aquired as loot, put a card sized border around it and place the gear front facing
graphic inside". Each piece a battle gives (a mini-boss's piece, a boss's or an elite's helm: `b.gearWon` in `assets/gear.js`)
shows as a tile the size of a card, bordered in its quality colour (the Gear screen's colours), with its slot, name, front view,
what it does, and whether it is worn or in your bags. Beside the loot cards once the chest is open; before that, in a row of its
own above the Open Chest button (`#gearReward`). The front view is the worn look's idle, facing-the-camera frame
(`tools/gear_front_art.py` cuts `assets/items/gear-front/<look>.png`; the old placeholder icon where an item has no look), scaled
by one factor to fill its box. Owner: "we will probably need to generate new images without the cuts for loot": these frames are
stand-ins (the pants' cut edges and the gloves' two separate hands show), prompts follow.

Owner's rules for the hero looks, written into `CHATGPT-NOTES.md`: shoulder pads sit on top of the shoulder (`cyber-chest`'s sit a
little low), and no jagged edges anywhere (`cyber-pants`).

## Round 658: jobs for ChatGPT: loot pictures for all gear, every look as good as the chest

Owner: "the chest armor looks very good in game, all the other pieces need to look as nice" and "add a note to have chatgpt create
loot based uncropped images for all gear". Two jobs at the top of `CHATGPT-NOTES.md`: (A) one clean, uncropped loot picture per
look (11), 512px on transparent, saved in `assets/items/gear-loot/<look>.png`; (B) redraw the pants, boots, gloves, belt and six
helms to `cyber-chest`'s standard, keeping the shoulder-pad and no-jagged-edge rules. `assets/gear.js`: a look listed in
`GEAR_LOOT_PICS` (empty for now) is shown on the victory screen's gear tile from its loot picture instead of the cut-out front
frame.

## Round 659: gloves become gauntlets (note for ChatGPT)

Owner: "maybe future gloves should be gauntlets that incorporate the aetherlink in their design and cover both arms fully up to the
shirt sleeve, that way nothing needs to be cut jaggedly just overlaid". Written into `CHATGPT-NOTES.md` under Job B: every gloves
look (cyber-gloves when redrawn) is a pair of gauntlets covering each forearm and hand up to the sleeve's hem, the Aetherlink built
into its arm's gauntlet, drawn purely as an overlay so nothing of the hero is cut; its loot picture shows the pair. Owner: "we would essentially be replacing
the entirety of each arm with the new designs": the gauntlet covers every pixel of the hero's arm below the sleeve, in every frame.
No game change.

## Round 660: Solaris's rivers laid after the roads; bridges reach the kerbs

Owner: "this area doesn't have proper edges between tiles", "your solaris edges are no good, why aren't they working like other
worlds?", "fix the edge not touching the bridge there ... find a fix that permanently fixes this procedurally".

- **Why Solaris was different.** Elaris's lakes and Vespera's inlets are placed after the roads (Round 552): water is kept only
  where every road over it is a straight crossing a bridge can carry. Round 514's Solaris rivers were laid blind from the seed, so
  roads cut them off with no bridge, ran along them and met them at junctions, and the water and bank met the paving in straight cuts.
- **Now** (`GEN_THEMES.solaris.rivers`): each river's course is chosen row by row (the branch column by column) through the room
  plans' roads, within a column of the last row, kept off roads that run along it, junctions beside it and corners it would only
  graze, with no sideways step where a road crosses; it still winds after Round 514's curves where the roads allow. A step keeps
  the water joined (no string of pools). Up to four courses are tried from the seed; the first whose every crossing passes
  Elaris's rule is kept (`riverCache.bad` counts the rest). Seeds 1, 2, 5, 6, 9, 21, 77 and 4242: no bad crossing.
- **Bridges reach the kerb, in every world** (`genBridgeFit`, `genBridgeInset`). The street's kerb leaves off one whole cell past the
  water (the span's box), but a bridge had to land only 20px onto each bank, and its end picture starts a few px in on the kerb's rows
  (rounded pylons), so a sliver of road edge showed with neither. A bridge now lands at least that cell (25px), and its east-west
  pieces are laid out further by the inset read from the picture's own alpha on the kerb rows, so any new bridge art meets its kerb.
- Tried and dropped: the city's sea wall on Solaris's banks (its 100px coast blocks paved the narrow rivers over) and a grid wall laid
  per 50px river cell (a staircase on every diagonal).
- `tests/solaris-rivers.test.cjs` (new): every crossing bridgeable and one joined river on four seeds. `tests/sky-isles.test.cjs`: the
  landing is a cell. Playtest walk: Solaris seeds 77, 9, 1, and the Sky Isles, Elaris, Vespera and the city on 77: every door and
  item reached (the city's one "item on the path" has no river or bridge in it). Solaris-gen, gen-theme-contract, sky-bridges,
  wilds-gen, city-layout, coast-wall, sprite-overlap, item-placement, city-buildings pass. Seam check, Solaris 77: 36 cut stretches
  (26 before); they are buildings and props at room edges on lots that moved with the rivers, the same kind as before.

## Round 661: ChatGPT's gear loot pictures and three battle-pose sheets

ChatGPT's PRs #458-466, reviewed (owner: "check on gpt"). Claude can't merge them, so the accepted files come in here and every PR
is closed with a note.

- **Loot pictures** (#458, Round 658's Job A): eleven clean, uncropped 512px pictures in `assets/items/gear-loot/`, listed in
  `GEAR_LOOT_PICS`; all 18 gear items now show one on the victory screen's gear tile instead of the cut-out front frame.
- **Battle poses**: the Zenith Roc (#461), the Hollow Hour (#465; its walk sheet's fourth frame, 100px off-centre, re-centred) and the
  Cistern Warden (#466), wired as `poses: { attack: 1, hurt: 3, walk: ... }` (`zenithRocArt` in `tile-worlds.js`, `hollowHourArt` and
  `tidewardenElaris` in `elaris-wildlife.js`); `SPRITE_VERSION` 661; `tools/enemy_sizes.py` re-run (no change). Checked in the
  browser: the battle art reads the pose sheets and every file loads.
- **Sent back** (`CHATGPT-NOTES.md`, Round 661): the Sun Pharaoh, Mainspring Colossus, Bloom Tyrant, Phase Shade and Arc Sentinel
  sheets draw the creature smaller in its attack and hurt frames (Arc Sentinel's hurt frame about half size), and the Phase Shade's
  was built on the old, unused sheet.

## Round 662: no leaving cards after a battle; boss gates clear of other art, no road above a north gate

- **No "Skip reward" / "Leave the cards"** (owner: "a user can always scrap it for shards so that makes no sense"): the battle
  reward, the chest's three cards and an enemy's card drop now only offer taking a card. Removed from `index.html`,
  `assets/card-variety.js`, `assets/enemy-drops.js` and Esc in `assets/battle-recap.js`.
- **Front gates keep clear of other graphics** (owner: "door must not overlap with other graphics", then "it needs to have spacing
  between it and the surrounding graphics"): `doorGateBox` (`assets/boss-doors.js`) keeps the gate's picture `GATE_GAP` (6px) from
  every sprite of the room (`doorGateSprites`: `citySpriteBoxes` without kerbs and rims, which the pillars stand on). The gate keeps its
  place and shrinks by one factor (never below `GATE_MIN_SCALE`, 0.7) until it is clear; only if even that overlaps does the full-size
  gate move out past the room's edge (at most 3/4 of its height). Never distorted or moved sideways.
- **A north gate's top is the room's edge, and no road shows above it** (owner: "i want the road not to be visible behind it at the
  top, that can be a rule"): `GATE_TOP[world]` is how far down the closed gate's top the road would show between its outer pillars
  (the lowest first solid row over the road; see-through slits and glass aside), now printed by `tools/cut_gate_sheet.py`. Every
  north gate, the Chronospire's stub gates too, is raised at least that far past the edge; the edge cuts it off.
- `tests/door-gates.test.cjs`: south gates stand on or past the edge; north gates are raised past it by `GATE_TOP`; a smaller gate is
  clear of every sprite by `GATE_GAP`, a moved one unless the shift reached its cap; a gate moves no further than it must.

## Round 663: one contract for every generated world; the card reward shown, not chosen; quest givers near their targets; radiant boss gear; Aetherlink and helm options in Gear

- **One contract for every generated world** (owner: "make sure all world generation is procedural ... creating a new world should
  be simple, the next time we do it, i don't want to run into any edge issues or collision issues that we see in other worlds"):
  `tests/gen-world-contract.test.cjs` reads the worlds from `GEN_REGIONS` (every region whose generator is live), so a new world is
  checked the day it is switched on, on several seeds (`SEEDS`, default 77 and 9). It checks:
  - objects keep `CITY_ITEM_GAP` from every sprite and from each other, and stand on walkable, reachable ground off the street;
  - doors land on walkable ground;
  - every yard and park side has a border;
  - trees stand inside their parks;
  - no street clutter sits over a building;
  - every street over water or sky is under a bridge, and bridge decks don't overlap;
  - cars and street furniture keep clear of bridges and of each other.

  Before this, most of these rules were tested on the city only. All five generated worlds pass on seeds 77, 9, 1, 2, 21 and 4242.
- **One list of a room's objects**: `roomObjects(key)` in the new `assets/room-objects.js` collects every system that places an
  object: points of interest, chests, relics, the merchant, the Cardsmith, the city's night objects, world relays, quest NPCs, boss-door
  pieces and the portal. A new kind of object is added there once and is then held to every rule. `roomFits(key, type)` (with
  `cityCleanSpot` in `assets/city-gen.js`) says whether a room has a spot that breaks no rule. The Cardsmith and the merchant now take
  the first room in their order that fits. Before, on seed 77 the Cardsmith had to stand on a street in the city.
- **Street furniture measured by its pictures**: `cityFurnitureAspect` reads each theme's own lamp, traffic-light and sign widths
  (`furnitureAspect`), so the boxes hold the real pictures (checked in `tests/gen-theme-contract.test.cjs`).
  - Furniture and parked cars keep `CITY_BRIDGE_CLEAR` from bridges by their picture boxes. Before, a foot-point margin let tall lamps
    reach onto Sky Isles bridges.
  - Each bridge also records its bare deck (`box.deck`), for the overlap check.
- **The card reward is shown, not chosen** (owner: "remove the extra step of selecting a card reward, just show it, then the player
  can close the reward page with esc or the button"): a regular win's chest shows the one card it gives (the enemy's own card, Round
  380, or one of the world's loot cards), already in your collection, with Continue (or Esc).
- **Quest givers near their quests** (owner: "when possible, the quest npc should be placed within 3 rooms of the quest objective"):
  `questNpcRooms` (`assets/quest-npcs.js`) puts each NPC whose quest has a place (a mini-boss, the boss, a species' patrol) in the
  nearest free quiet room within `QUEST_NPC_REACH` (3) rooms of it. The room must be reachable from the start without passing a sealed
  door. The rest fill the quiet rooms as before. Distances on seed 77 are 0-2 rooms in every world. The Chronospire's mini-bosses are
  behind its sealed doors, so its givers stay near the start.
- **Radiant gear** (owner: "bosses should have a chance to drop a recolored version of gear with a cool glow effect and slightly
  boosted stats"): every piece has a radiant copy (`assets/radiant-gear.js`, id + `Radiant`).
  - About a quarter stronger (at least +1), one quality step up, with the same slot, world and rule.
  - Drawn violet-steel with a pulsing cyan glow on the hero (a canvas filter on its look), in the Gear screen and on its icons.
  - A mini-boss or final boss fought again (Round 644) drops the radiant copy of the piece it guards 15% of the time
    (`RADIANT_GEAR_ODDS`), once you own the plain piece. A first win never does.
  - Radiant copies are never door pieces (`gearOf`) or a world's helm drop.
- **The Aetherlink has its own tab in Gear** (owner: "i dont see a place to use my aetherlink crystals, add the aetherlink to the gear
  section"). It was already part of the Gear screen (Round 295), but below the bags, out of sight. The screen now opens with two tabs,
  🛡 Equipment and ⌚ Aetherlink, and the Aetherlink tab shows how many crystals wait for a socket. Socketing a crystal stays on its tab.
- **Show helm** (owner: "add a show/hide helm option in gear for players that dont want the helm visible while equipped and prefer to
  see the characters face"): a checkbox under the hero in Gear (`setHelmShown`, `state.hideHelm`). The helm stays worn and its
  stats count; only its look isn't drawn.
- The Gear screen's hint no longer says the two pieces open the boss door (Round 645 gave the doors their own locks).
- Fixed `tests/rebalance.test.cjs` for Round 661's Cistern Warden battle sheet. Tests updated for the one-card reward. New tests:
  `tests/gen-world-contract.test.cjs`, `tests/radiant-gear.test.cjs` and a quest-giver distance check in `tests/quest-npcs.test.cjs`.

## Round 664: worlds built from their own data; the failing art tests fixed

- **A world's theme plans its own rooms** (the second half of the Round 663 review: "creating a new world should be simple ... i
  don't want to run into any edge issues or collision issues"). The Sky Isles, Elaris and Vespera each carried their own copy of the
  room hooks (`exits`, `extraLinks`, `bossRooms`, `landing`, `keys`, `startKey`, `span`, `mains`, `alley`, `hole`), each naming its
  world inside. A new world made by copying one and missing a hook would have quietly planned the other world's rooms.
  - They are now one factory, `genTileRooms(id)` (`assets/chrono-gen.js`), which reads only `TILE_WORLD_DATA[id]`; the start
    room comes from `roles.start` (it matched in all three).
  - Each world gets fresh caches. `genTileExtraLinks`'s cache is kept per layout, because `tile-worlds.js` swaps tables in place.
  - Every world's layout is unchanged: the same streets, lots and exits on seeds 77 and 9.
- **No hand-written world lists in the generator** (`assets/city-gen.js`). `GEN_REGIONS` says where each world's rooms come from
  (`rooms: 'city' | 'solaris' | 'tile'`), and the code asks it (`genOpenRegion`, `genTileRegion`, `genLiveKey`) instead of naming worlds
  in five places. Switching a new world on is one line there.
- **Contract rule 8**: `tests/gen-world-contract.test.cjs` checks that every live world's theme plans its own world (its keys, start,
  boss rooms and extra links from its own data) and shares no cache with another. Giving Vespera the forest's hooks fails it.
- **`tools/new-world-checklist.md`**: the steps and checks for adding a world.
- `tests/sky-bridges.cjs` read the Sky Isles' room list whatever world it was given (`WORLD=vespera` checked Vespera's piers in the
  Sky Isles' rooms); it reads the world's own rooms now.
- **The three art tests that had been failing on `main`:**
  - `tests/sprite-aspect.test.cjs` measured every sheet as 4 frames. The Ember Jackal's walk has 12 (`walk-twelve`, Round 358), so
    it looked stretched to the test while the game drew it right. The test now reads the frame count.
  - `tests/sprite-audit.test.cjs` flagged the Riot Sentinel's battle sheet (Round 661) for magenta at its edges. That magenta is its
    glowing blade and see-through hex shield, checked by eye, so the sheet is on the audit's allow list.
  - `tests/wearable-tool.test.cjs` failed because Round 638 gave the hero a new left walk while the legacy Gear Studio tool's base
    sheet, default layers and fitted looks were all made on the hero before it. The tool now keeps that earlier hero
    (`tools/art-refresh/wearable/hero-pre638.png`). The game is not affected: it draws looks with `tools/hero_look_add.py` on
    today's hero and never reads the old base sheet.
- `tests/combat-balance.test.cjs`'s one failure in Round 663 did not come back in 12 runs; it happened while the reward code was
  being edited during a run.

## Round 665: Patch, the Refuge's hacker, gives the first Hack cards and explains Hack

Owner: "add a quest NPC that introduces the character to neon city and also is the source of the first hack cards instead of getting
them in battle, have the NPC explain how hack works".

- **`assets/hack-guide.js`** (after `boss-doors`): Patch, the Afterlight Refuge's hacker, stands alone in the third quiet room from
  the start (`hackGuideRoom()`: the first two hold the Wanted Board and the Afterlight Vault), with the gold quest mark until you
  have talked to her. The objective sends a new journey to her first.
- The first talk tells you where you are (Neon Aftermath, the Refuge, the Wardens, the Thorn Warden at the gate, the people with a
  gold mark), hands over **Packet Sniff and Ghost Protocol** into the collection and explains Hack in her voice (Glitch, the crash,
  each crash needing one more Glitch, Firewall), with the Hack guide panel under it. Later talks repeat the explanation and give
  nothing. The first win no longer gives the Hack cards (`world-mechanics.js`); saves that already have them keep them.
- Her room is listed in `roomObjects` (`guide`), so no other object shares it; the city's quest givers start one quiet room later
  (`quest-npcs.js`) and the boss-door quest pieces skip her room (`boss-doors.js`).
- **Her picture** is the owner's, `assets/characters/npcs/city/hacker.webp` (keyed with `tools/key_object.py --max=300
  --clear-enclosed`, 164x300 like the city cast; `HACK_GUIDE_ART`). The owner turned down a first Canva draft with rainbow hair ("we want a conservative look for our characters"); the redraw
  (natural dark hair, dark greys, small cyan accents) is the look to use. The rule and a complete one-picture prompt for her are in
  `tools/art-refresh/quest-npc-prompts.md`.
- `.claude/settings.json` allows the Canva tools, so cloud sessions stop asking before each Canva call (a session reads it from
  the committed file, not `settings.local.json`).
- Tests: `tests/hack-guide.test.cjs` (her room, alone, walkable, the gift once, the explanation, the objective, walking up to her);
  `world-mechanics` and `layout-polish` now expect no Hack cards from the first win.
- **Full-size Canva pictures:** the Canva connector only shows a small preview of a generated image. A design of the picture's own
  shape (2:3, `Pinterest Pin`) exported as PNG gives the full 1024x1536 picture; `tools/canva_fetch.py` downloads the export's pages
  and keeps the one with the picture (a first try with a page of the wrong shape cut the picture to 1024x1325, which `--expect`
  now catches). Checked on Patch: the export matches the owner's upload to within Canva's ~1% fill zoom.
- `tests/review-fixes.test.cjs`: a new journey's objective names Patch first, then the exit.

## Round 666: objects open on touch; painted gear icons made in Canva

- **Owner: "make it so that you interact with an object when you touch it's edge".** `INTERACT_GAP` (`assets/item-reach.js`) is 0:
  an object opens the moment the hero's body meets its picture (before, 10px short of it). Measured first: in all six worlds
  (228 objects, seed 77) every object has ground the hero can stand on touching its picture, so nothing became unreachable.
  `tests/interact-reach.test.cjs` checks the gap and that every object in the city and Elaris can be touched; the browser walk
  (`tests/playtest-walk.cjs`, city, Elaris and Solaris) reached every object by tapping it, with no pop-ups from walking past.
- **Owner: "try to make something you need in canva and implement it yourself".** The 18 gear icons in the Gear screen's slots,
  bags and tooltips were flat placeholders (`tools/paint_gear_icons.py`). Now:
  - the 12 body pieces are painted: two Canva sheets of six (3x2 on green, one complete prompt each), fetched at full size
    (`tools/canva_fetch.py`) and cut by the new **`tools/cut_gear_icons.py`** (splits each row at its emptiest column, keys with
    `tools/key_object.py`, scales by one factor onto the 128x128 icon square);
  - the 6 helms' icons are made from their existing loot pictures (`assets/items/gear-loot/`);
  - icon paths carry `GEAR_ICON_VERSION`, so browsers fetch the new pictures; `tests/gear-icons.test.cjs`.
- Canva note: the `Postcard (Landscape)` design is not 3:2 (it exported at 1536x1187); the picture was padded with green, not
  cropped, which `tools/canva_fetch.py --expect` flagged and the cutter handles.
- **Owner: "shorten patch's intro and show a small version of the two cards she gives you".** Her talk is three short lines (the city,
  the gift, how Hack works) instead of five long ones, and the Hack guide panel under it is gone (the battle tray keeps it). Packet
  Sniff and Ghost Protocol show under her lines as the game's own cards at 60% size (`hackGuideCards`, `zoom: .6`), on every talk.
  Checked by screenshot at desktop and phone widths; `tests/hack-guide.test.cjs` checks the two small cards and the length.
- Owner kept Patch two rooms from the start (asked: the first room stays empty).
- **Owner: "lets remove the puzzles from the locked doors, i did not enjoy the way they work".** The Sky Isles' Wind Lock and the
  Chronospire's Gear Lock (rune rings) are gone: both doors are quests for three pieces now, like Solaris's and Vespera's (three
  Compass Needles across the isles; three Gear Cogs in the spire's first wing). A door its puzzle already opened stays open.
  `tests/boss-doors.test.cjs` checks no door has a puzzle; `tests/chrono-gen.test.cjs` reads the new lock name.
- The harness's own check that a journey holds one Counter card failed twice under load ("2 !== 1", once in combat-balance, once in
  defeat-report) and never alone. Rewards don't give one (swept); its message now lists the cards held, so the next failure shows
  where the second comes from. save-stable ran past its 300s only under a four-at-a-time run; alone it passes.

## Round 667: every world's own shrine, campfire and caches; relay objects at their proper size

Owner: "look for blurry or mis-sized objects or ones that don't fit the theme or colour scheme". An audit of every map object's
picture against the size it is drawn at, per world, found:

- **Off theme:** only the city had its own shrine, campfire, supply cache and sealed cache. The other five worlds used the shared,
  city-looking pictures. Each now has its own set, painted in Canva (one 2x2 sheet per world) and listed in `WORLD_POI_ART`
  (`assets/cardsmith.js`):
  - Solaris: sandstone and gold.
  - Sky Isles: white marble, steel and blue (no pink).
  - Elaris: mossy standing stone, a vine-wrapped chest. Its first sealed chest came with stray text painted on it and was
    redrawn.
  - Vespera: storm-iron, chains, a blue lock.
  - Chronospire: brass clockwork.
- **Mis-sized:** the worlds' relay switches and vaults (Sun Mirror, Wind Vane, Spirit Lantern, Lightning Rod; Sun Vault, Gale
  Strongbox, Heart Hollow, Storm Strongroom) had no entry in `CITY_ITEM_PX`, so they were drawn at the generic 42px. They now
  have the city breaker's (60) and vault's (92) sizes. Placement reads the same table, so the bigger pictures still keep clear of
  sprites.
- **Blurry:** nothing badly. The merchants are drawn at about 0.9 of their picture's pixels on a 2x screen.
- **Chronospire:** its sizes are mixed rather than small (campfire 56 vs the city's 46, merchant 76 vs 96). They are left as they
  are until it moves onto the city's generator, which brings the shared size table.

New tool: `tools/cut_object_sheet.py` cuts a grid of objects on green, `KEY=magenta`, or `KEY=auto` (any flat colour, read from
the border, with that colour taken back out of the edges).

Also:
- `.claude/settings.json` lists every Canva tool by name as well as `mcp__Canva`, since the owner was still being asked.
- New test: `tests/world-objects.test.cjs`.

## Round 668: the Chronospire's new art set, part 1 (buildings and ground textures, made in Canva)

Owner: "chronospire probably needs a new set of buildings and textures and objects"; "go ahead with your canva work". This is
the first half of the art for moving the Chronospire onto the city's generator (Round 642's prompts, adapted to Canva).
Nothing loads it yet: the theme code comes once the set is complete.

- **32 buildings** in `assets/environment/chronospire-gen/props/building-<quarter>/`, eight each for the clock market, homes,
  foundry and observatory quarters. Canva makes 1024px pictures, so each sheet holds four buildings (2x2) and each building is
  about 450px, as sharp as the other worlds' (480px) rather than half that from a 4x4 sheet. The first try drew them head-on;
  the prompt now asks for a view from high above with the roof filling the top half, as the other worlds' buildings are drawn.
  Sizes in `building-px.json`; `bell-tower` and `observatory` became `chrono-…` (the size table is shared by every world).
- **7 seamless textures** in `surfaces/` (brass road plates, slate sidewalk, inlaid plaza, iron yard, brass market floor, violet
  gravel, the gear chasm). The machinery ground and the chasm lip were too busy and will be redrawn.
- Tools: `tools/cut_texture_sheet.py` (tiles from a sheet, edges cross-faded so they wrap, 512px), `GRID=2` for
  `tools/cut_building_sheet.py`, `tools/degreen_props.py` (leftover keying green to cyan).
- Canva lessons in CLAUDE.md: the plain `Instagram Post` format came back 4:5 and once stretched the picture, and one design
  turned a sheet into a poster with a title; use `Instagram Post (Square)` and a brief that adds nothing.

## Round 669: the Chronospire's new art set, part 2 (landmarks, street kit, yards, ruins and gardens, made in Canva)

All of it waits in `assets/environment/chronospire-gen/props/` for the move onto the generator (`GEN_THEMES.chronospire`);
nothing in the game loads it yet.

- **Landmarks and street kit** (one 4x4 sheet): clock tower, great hourglass, gear monument, timekeeper statue; steam carriage
  and gear cart (the Chronospire's cars); copper and amber trees; rooftop kit (steam vent, chimney, gear post, clock vane);
  lamp, signpost, clock-post (its traffic light).
- **Yards and clutter** (one 4x4 sheet): eight yard pieces (crate stack, spare gears, cable drum, steam engine, clock stall,
  crystal stall, barrel taps, watch rack) and nine clutter pieces (cog pile, gear bench, hourglass, barrel, broken clock,
  crystal cluster, bent pipe, brass scrap, bollard).
- **Ruins**: nine, by quarter. **Gardens**: eight walkable gardens, two a quarter (the owner preferred the tilted ones; the
  flat redraws are not used).
- `tools/cut_object_sheet.py` now finds pieces on the whole sheet and gives each to the cell holding its middle: six cuts had
  carried a sliver of the object above them.
- `tools/degreen_props.py` saves losslessly: a lossy re-save brought keying green back along cyan edges.
- `tests/chrono-art.test.cjs`: every slot has its pictures, each a clean cut-out with no keying green, none a copy.

## Round 670: one scale rule for every world (sizes in hero heights, tested)

Owner: "Make sure you check the scale on all the objects, we don't want things out of whack in comparison to each other and
the npcs" and "That should be part of your algorithm".

- `GEN_SCALE` (`assets/chrono-gen.js`): every kind of thing a generated world draws has a size range in hero heights (the hero
  is `GEN_SCALE_HERO`, 60px): ground bits, knee-high things, plants, lanterns, waist-high things, things a person stands at,
  loads, containers, cars, lamps, lights, signs, trees, landmarks, the big objects (waypoint, portal, vaults), people and the two
  vendors. `GEN_SCALE_RULES` gives each yard piece, clutter piece and object its class by its name; `genScaleList()` lists every
  picture the world in use draws with its longer side as drawn.
- `tests/scale.test.cjs`: in every live world, each picture (and each landmark as placed, room by room) has a class and lies in
  its range. New art with no class, or drawn too large or too small beside the hero, fails.
- `tools/scale-sheet.cjs [world]`: each world's pictures at their game size in rows beside the hero and a quest NPC, with a line
  at the hero's height, for checking by eye.
- Found and fixed: the city's vending machine was drawn at 46px, shorter than the hero; now 58px, about as tall as the hero, like
  the Sky Isles' vending machine.
- For the owner to decide: **trees** are drawn 31-62px across (2.6 x a radius of 12-24px), so the largest is the hero's height
  and the smallest half of it. **Cars** are 62px long, about one hero, where a real car is two to three people long (Round 442
  set them). Both ranges in `GEN_SCALE` hold today's sizes until the owner chooses.

## Round 671: trees taller than the hero

Owner, on Round 670's two open sizes: "Go with your gut on those sizes".

- **Trees**: a radius of 20-40px (`CITY_TREE_R`), drawn 52-104px, about 0.9 to 1.7 hero heights; before, 12-24px, so the
  largest tree was only the hero's height and a small pine half of it. A canopy still stands wholly inside its park (Round 489),
  so a narrow park gets a smaller tree, or none rather than one under 20px. There are fewer trees a park (one per 9000 px² of park,
  three to six at most), and a tree that would crowd one already there is left out. Palms round an oasis pool grow the same way.
  `GEN_SCALE.tree` is now 0.8-1.8.
- **Cars stay at 61px**: the owner set that size in Round 442 ("reduce car size 15%"), so it is kept.

## Round 672: the Chronospire on the generator, as a preview (edges made, the whole new art set in use)

Owner: "Go ahead" (with the Chronospire's move onto the city's generator, Round 642's plan).

- **Edges** (one Canva sheet): `curb/brass-kerb`, `yard-edge/iron-railing` (see-through between its bars), `park-edge/crystal-rim`,
  `bridge-edge/gear-rail`, `waterfront-edge/chasm-lip`. New `tools/cut_edge_strips.py`: it measures each strip's own repeat and cuts
  a whole number of repeats from its middle, so a strip joins end to end exactly (a cross-fade left ghosted doubles of posts and
  gems), and keys the background out by its own colour (no mint fringe).
- **`GEN_THEMES.clockwork`** (`assets/chrono-gen.js`): the Chronospire's own generated room map on the city's generator, with the
  Round 668-672 art: 32 buildings in four quarters (market, homes, foundry, observatory, read through `slotDir` as the generator's
  market/homes/tech/garden), the eight gardens, nine ruins, landmarks, cars, trees, lamps, yard pieces and clutter, all sized by the
  scale rule. Its id is not `chronospire`, which still names the old generator the world plays on.
  - Main roads for its taller map (8 x 11 rooms): three rows and three columns from the seed.
  - **Gear chasms** take the place of the sea: up to six pits in the blocks between the roads, never under a road or within a cell
    of one (no catwalk bridges are drawn yet), clear of the start and boss rooms' middles, each ringed by the riveted chasm lip the
    way the Sky Isles' islands end at their rail (`skyEdge`). The chasm texture's contrast was raised so its gears show.
  - `genTileRooms(id, themeId)`: a world's room hooks can serve a theme with another id.
  - `THEME=clockwork node tests/city-atlas.cjs` paints it (the atlas now reads a theme's `tileWorld`, so any tile world works).
- Not played yet: the Chronospire's locks, breakers and objects still run on the old generator. Next: the catwalk bridges, then
  switching it on (`GEN_REGIONS`) and checking it with the world contract and the browser walk.

## Round 673: the Chronospire is played on the city's generator, with catwalk bridges over its chasms

Owner: "Go ahead" (the Chronospire's move onto the city's generator, Round 642's plan; Round 672 was the preview).

- **Catwalk bridges** (Canva, `chronospire-gen-prompts.md` prompt 8, `src/bridge-sheet.jpeg`): every pylon and lamp stands upright.
  The sheet's own cut pieces don't line up (its east-west middle has a lamp hanging below the deck), so the new
  `tools/cut_chrono_bridges.py` cuts the six pieces from the two whole bridges, where a line of pixels matches the one a repeat further
  on. The middle piece is exactly one repeat, so it tiles with no seam. Measurements go in `GEN_THEMES.clockwork`: `bridgeDeck`,
  `bridgePieces`, `bridgeV`, and `bridgeTrim` (a short crossing trims only plain deck; the landings and pylons stay whole).
- **Chasms a road crosses:** Vespera's lake placement is now one function, `genLakeSet(id, seed, o)`. Vespera's inlets come out the
  same as before. The Chronospire uses it for three chasms that roads cross on the bridges (`crossOnly`: a chasm no road crosses is
  not kept). Its Round 672 pits follow, two cells clear of the crossed chasms.
- **Live:**
  - `GEN_REGIONS.chronospire` (theme `clockwork`, rooms `'tile'`) and the `GEN_CHRONO_LIVE` switch. The room map, room names, roles,
    locked doors, breakers and objects are all unchanged (`chronoGraph`, `chrono-locks.js`); each room's streets, buildings and
    chasms now come from the city's generator.
  - Fix: the tile worlds' painter chose the theme by the region's id (`genWith(id, ...)`), which only worked while every theme
    shared its region's name. It now uses `GEN_REGIONS[id].theme`.
  - The Map screen, minimap and room preloader no longer go to the old Chronospire's own drawing while the new one is live.
    `MAP_LOOK.clockwork` uses the same colours as before.
- **Tests:**
  - `tests/chrono-gen.test.cjs` checks the old Round 377-385 generator, so it switches `GEN_CHRONO_LIVE` off, as the tile-built
    Solaris and Vespera checks already do.
  - `SEEDS=77,9,1,2 tests/gen-world-contract.test.cjs` now covers the Chronospire.
  - `SEED=77/9/1/2 node tests/playtest-walk.cjs chronospire`: every door and item reached, no problems or page errors.
- Removed a stray `undefined/` folder of gate test pictures that a script had written into the repo.

## Round 674: the relay switches and vaults follow the objects' placement rule

Round 673's run of the world contract on four seeds (`SEEDS=77,9,1,2`) found three objects overlapping a sprite: Elaris's Heartwood
Hollow (seeds 1 and 2) and Vespera's Stormlocked Strongroom (seed 2). The previous version had the same failures, so Round 673
didn't cause them. The cause: `worldRelayItems` (the Round 345 switches and vaults) was the one object list that never went through
`cityFixSpot`. A vault is 92px, but its spot was checked as if it were a 56px chest. It now goes through the rule like the city's
night events. `SEED=2` walk tests of Elaris and Vespera: every door and item reached, no problems.

## Round 675: no old world showing while a room loads (teleports)

Owner: "Other worlds show older versions when loading, maybe check them all when you can ... You can see it when you teleport."

- **Cause:** a room's ground canvas is first drawn with its world's old painted art (Round 192). The generator then waits for
  its textures before painting over it. Round 192 meant the canvas to go to the world's plain loading colour while waiting
  (`blankWhileLoading`, room-preload.js), but that wrapper sits inside the generator's own hooks (city-gen.js loads later), so it
  never ran for a generated world. On a first visit, mostly after a teleport, the old painting showed for a moment. Screenshots
  every few frames after a teleport caught it in the Sky Isles and the Chronospire (an old forest painting).
- **Fix:** `paintChronoRoom`, the one painter every generated world goes through, blanks the canvas to the loading colour itself
  while it waits, unless the canvas already shows this room (`canvas.chronoShown`).
- The Sky Isles' loading colour was purple (`#2a1f4a`); it is now steel blue (`#1c2a3e`), owner rule Round 583.
- New `tests/teleport-flash.cjs` (browser, needs the server): it teleports into every world in `GEN_REGIONS` and reads the ground
  canvas straight away. The canvas must show the room or the loading colour. It fails in all six worlds on the old code.

## Round 796: Solaris's yard pieces from Gemini

Owner uploaded Gemini's yard-pieces sheet (prompt: `tools/art-refresh/solaris-future/texture-prompts.md`, section 5), drawn
front-on like the buildings. Cut with `COLS=3 ROWS=3 tools/cut_object_sheet.py` into `props/cargo/`
(`sheet-12-yard-pieces-gemini.jpg`): caravan yards take the cargo pod, hover cart, crate stack, hover bikes, water tank and
drone pad; market yards the solar stall, fabric rack and water pump (`yardSets`, sizes in `cargoSize`). `GEN_SCALE_RULES` gives
the pod, bikes and tank the load class and the pump the stand class. Yards had been bare since Round 795 removed the pixel pieces.
The Canva yard props were dropped (softer than Gemini's art).

## Round 795: Solaris's ruins, gardens and clutter from Gemini; the less sharp pictures removed

Owner: "Give me another prompt for things you need from Gemini" (prompt in `tools/art-refresh/solaris-future/texture-prompts.md`,
section 4), then three sheets back, then "Remove any images that aren't as sharp as the Gemini ones in solaris".

- Sheet 3 (`sheet-10-ruins-gardens-gemini.jpg`, front-on like the buildings) cut with `COLS=4 ROWS=5 tools/cut_object_sheet.py`:
  eight ruins, two per quarter (`ruinpic-*`: broken-flats, half-tower, gutted-solar-lab, fallen-relay, burnt-bazaar, caved-food-hall,
  cracked-greenhouse, broken-waterworks), eight walkable gardens (`parkpic-*`) and four street pieces (`clutter`: palm-planter,
  solar-bench, water-kiosk, recycle-pod; sizes in `clutterH`, proportions in `CITY_FURNITURE_ASPECT`). Sizes in
  `CITY_BUILDING_PX_SOL_RP`, half the cut size as before.
- Sheet 4 (`sheet-11-ruins-gardens-gemini-b.jpg`): only its four flat gardens (knot-garden, sundial-plaza, star-mosaic, lily-pond).
  Its ruins and street pieces, and the first sheet's ruins, are drawn at an angle and would not match the front-on buildings.
- Removed as less sharp than the Gemini art (Round 516's pixel props): the banner, every caravan and market yard piece (tent,
  cart, crates, camel, straw, stall, rug rack, well; yards are open floor until sharp pieces exist), rocks, dry shrub, cactus,
  and the old ruins, gardens, jars, pottery, bones and potted palm. Also the generated-building walls, roofs, shop fronts and
  rooftop kit, which nothing drew since every Solaris building is a picture (`spriteWorld`), and three unused textures.

## Round 794: Solaris's ground, roads and edges in the buildings' colours

Owner: "Think our texture tiles for ground and road and edges don't go well with the buildings, we need the color scheme to go
well and really pop", then "give me a texture prompt for Gemini to make it all at once" (the prompt is
`tools/art-refresh/solaris-future/texture-prompts.md`, section 3). The owner's Gemini sheet
(`tools/art-refresh/solaris-future/sheet-9-textures-gemini.jpg`: nine tiles over five strips) was split at the green band and cut
with `tools/cut_texture_sheet.py` and `tools/cut_edge_strips.py`. Solaris now has: ivory slab paving for the open ground and
sidewalks, a caramel-bronze resin road, a teal and gold mosaic for squares, sandstone with steel plates for cargo yards, saffron and
ivory checks for market yards, golden sand on the river banks, new turquoise river water and an ivory pebble garden path; an ivory
kerb with cyan lights, teal glass rails round yards and down the bridges, and a sandstone rim with turquoise caps round gardens.
The rails' glass came mint green and was recoloured teal (green over red and blue moved into blue), which also cleared the green
fringe. The theme's brown tints over road and ground are lighter (`roadDim` .16 to .05, ground and paving .06 to .02). The old
earth, threshing floor, mud-brick wall, stone rim and parapet pictures are deleted. The river's-edge strip is not used yet (Solaris's
banks are soft sand). Checked: solaris-gen, gen-theme-contract, city-surfaces, sprites-page, scale, city-buildings, the seam check
(6 stretches, 27 before), `SEED=9 playtest-walk elaris` (51 rooms, no problems) and an atlas render.

## Round 793: Solaris's monuments are futuristic

Continuing the owner's "keep working on improving Solaris": the pyramid, obelisk, sphinx and fountain landmarks are replaced by
four Canva monuments (`tools/art-refresh/solaris-future/sheet-7-landmarks.png`, cut with `tools/cut_object_sheet.py` at 512px):
a sun clock (a curved steel gnomon in a ring of solar panels), a solar spire with gold fins on a stepped plinth, a sun fountain
plaza with a floating golden sun, and a skyport beacon tower. Their widths and aspects are in the theme's `landmarkPx` and
`landmarkAspect` (never drawn wider than half the picture); the broad ones (sun clock, fountain) take the big squares as the
pyramid and sphinx did. `tests/solaris-gen.test.cjs` now looks for the sun clock, solar spire and sun fountain. Checked:
solaris-gen, scale, sprites-page, gen-theme-contract, key-green and an atlas render. Still old-style: ruins, yards and their
props, gardens, bridges and enemies.

## Round 792: Solaris's ground and roads swap textures

Owner: "In solaris swap the ground and road textures please." The open ground (the top-down painter's `pavement-old`) is now the
sandstone paving that was the roads' (`surfaces/sidewalk/sidewalk`), and the roads (`road-wet`) are the packed earth that was the
ground (`surfaces/sidewalk/packed-earth`); each picture keeps the size it was drawn at (0.35 and 0.4). Only Solaris changes.
Checked: gen-theme-contract, solaris-gen, city-surfaces, the seam check (27 stretches, 29 before) and an atlas render.

## Round 791: helmets keep one size while the hero walks north

Owner: "The helmet seems to pulse or change size when walking north." `tools/helm_back_fit.py` (Round 676) scaled each back frame
by its own factor, the smallest that still covered that frame's head, so five helmets changed width by up to 9px between the
nine frames of the walk north (the Chronoguard 57-66px). It now takes one factor for the whole back row, the largest any frame
needs, so the helmet keeps its size (and still covers the head in every frame); all five refitted and stamped, the hair erase
re-run. The side and front rows were already one size per row (`helm_side_fit.py`). New `tests/helm-steady.test.cjs`: every
helmet's size changes by at most 2px within a facing. It also found the Neon Helm's side frames 0-2 drawn 4px narrower than 3-8
(two of ChatGPT's sheets at two sizes over the same head); his drawing goes in unedited, so it is sent back to him
(`CHATGPT-TASK.md`) and listed in the test as the one known exception until his redraw comes in.

## Round 790: Solaris's buildings are futuristic

The owner asked to keep improving Solaris (it looked less realistic and less futuristic than Neon Aftermath). Every Solaris
building picture is replaced by the 24 Canva buildings of `tools/art-refresh/solaris-future/` sheets 1-6 (three floors,
sandstone, ivory, steel and teal glass, solar roofs, sun-sails, rooftop pools): five or six a quarter, homes, tech, market and
garden. The old mud-brick, thatch, pyramid and obelisk buildings are deleted (19 pictures). Sizes in `CITY_BUILDING_PX` are half
the cut size; the four slim towers of sheet 6 are drawn 200px tall like the rest. Sheet 6 was made because sheets 1-5 had one
slim building per quarter, and on seed 1 32 narrow lots took another quarter's picture (`tests/city-buildings.test.cjs` allows
10%); with it, 6. Checked: city-buildings, solaris-gen, scale, sprites-page, key-green, gen-theme-contract, gen-world-contract,
`SEED=9 playtest-walk elaris` (51 rooms, no problems) and an atlas render. Still old-style, next: ground, yards, ruins,
landmarks, bridges and enemies.

## Round 789: the north and south walk plays 30% faster

- Owner: "Speed up the animation of moving north and south by 30 percent".
- `index.html`: `HERO_STEP_PX_VERTICAL` is 17/1.3 px (about 13.1, from 17): the walk's frames follow the ground covered, so
  walking up or down the screen now turns frames 30% faster at the same walking speed. Left and right are unchanged (12 px).
- `tests/hero-walk.test.cjs` checks the step.

## Round 788: God Mode opens every locked door and gives every gear piece

- Owner: "Allow God mode to bypass all locked doors and give the player access to all gear".
- `assets/god-mode.js`: while God Mode is on, `doorLocked` is false, `bossDoorOpen` and `gateOpen` are true, and `hasRelic`
  answers yes to every door token (`gate:<world>`, `chrono:<token>`), so the boss gates, the Chronospire's sealed doors and
  their drawn gates are all open; other relics are answered as before.
- `godFill` puts every gear piece (door pieces, helmets, radiant copies: 36) in the bags; nothing is put on. As before, none of
  it is saved, and leaving God Mode rolls back.
- The menu, start-screen toast and badge say so. `tests/god-mode.test.cjs`: a gate locked before God Mode opens and is walked
  through, the Chronospire's and every boss door are open, and every piece is owned.
- Solaris: the market sheet (sheet 4) exported from Canva at full size into `tools/art-refresh/solaris-future/`.

## Round 787: ChatGPT's Cyber Chest in all 36 frames; Cyber Pants front and sides; chest pieces lined up on the head and legs

- ChatGPT uploaded his generated pictures as they came (PRs #632, #633; both closed, their files are in): the Cyber Pants side
  and back (gen-3..6) and the Cyber Chest (gen-1..6).
- `tools/sheet_register.py`: `register(..., band=)` fits a frame on the rows outside the piece's band. The chest covers the shirt,
  so fitting on the head and shirt (Round 786) refused every chest frame; the head and legs line it up.
- `tools/build_sheet_look.py`: sheets.json `"_near": 3` (the chest): a warm pixel (skin, khaki, the brown belt) whose colour the
  game's frame has within 3 px is his redrawn hero, not the piece, and a loose part mostly of such colours is dropped; the erase
  takes nothing below the band and no outline slivers. Without it the chest carried the belt, the trousers' top and arm edges a
  pixel off, which showed as khaki over the Cyber Pants. The piece's own greys and navy are never judged this way (a first try
  that judged every colour turned the armour bluish).
- A partly drawn row is left out with a note instead of stopping the build.
- Cyber Pants: front and both sides in (rows 0-2); the back row waits: in his sheet 5 the knee plates show from behind in three
  frames (he flagged it; the owner: "that needs to be fixed"). Sent back in CHATGPT-TASK.md with a prompt
  (`tools/gear-sheets/cyber-pants/sent-back/gen-5.png`).
- Cyber Chest: new look `assets/characters/looks/cyber-chest/` (shirt slot, `sunwovenShirt`, `timewornShirt`), all 36 frames;
  off the loot-only list `GEAR_LOOT_ITEMS`. Checked worn with the pants in every frame. `tests/chest-look.test.cjs`.
- Owner: the back of his head is a flatter oval than the front (44-48px to the collar against 52-56px); it is the same in every
  back frame, so it stays ("if it's consistent that's fine").
- Solaris: homes (sheet 2) and solar works (sheet 3) exported from Canva at full size into `tools/art-refresh/solaris-future/`.

## Round 786: ChatGPT's gear pictures are taken as he generates them

Owner, with a screenshot of ChatGPT's side sheet (clean): "No his are perfect", "It's on your end", "Fix that for other gear as well
if you find the issue, that tool is no good". The cause: our tasks asked for each sheet back at the input's exact size, every frame
where it was. A generator can't place pixels on a grid, so the picture was keyed and laid over the input sheet, and wherever the key
took his dark graphite away the input's khaki showed (Round 785).
- `tools/sheet_register.py`: lines up a frame of a generated picture (any size, a shaded magenta background) with the game's frame:
  one scale and a shift per frame, fitted on the head and shirt; nothing is pasted onto the input.
- `tools/build_sheet_look.py` reads `gen-<n>.png` first (`piece_lined`: what he drew within the look's `"_band"` in sheets.json,
  holes filled so a far leg is taken whole; erase only within the band); `out-<n>.png` on the grid still works (boots, front pants).
  A frame that doesn't line up (error over 12 on the head and shirt) stops the build.
- Bands: pants and pants-over-boots [200, 512], chest [100, 310], gloves [170, 370], belt [215, 305].
- Every queued task (pants, pants over boots, chest, gloves, belt) now asks for `gen-<n>.png`, the generated picture as it is;
  the pants' side and back need no redrawing, only the four pictures he already made. `tools/gear-sheets/README.md`'s checks
  and its stale section on the deleted `gear_sheet_lift.py` are rewritten.
- Checked the gear already in: the boots and front pants hold no pasted patches (a few stray pixels a frame at most).
- `tests/sheet-register.test.cjs`: his front pants scaled 1.27x onto a shaded background line up again (scale 0.788, error under
  5) and give the same piece as drawn in place (IoU over 0.9).

## Round 785: Cyber Pants side and back: files sent back; task wording fixed

Owner: "Gpt finished some work but is out of credits". ChatGPT's PR #629 brought pants sheets 3-6 (side and back, 18 frames).
In seven frames the files hold patches of the input sheet's old khaki trousers (the far leg in side 5, 6, 7, 9; the hips in back 1
and 3; an ankle in back 2), identical to the input pixel for pixel (600-2000 such pixels a frame). Owner: "I didn't see that when he
generated it", "It's probably one of your cutting tools". Checked: the files reviewed are byte-for-byte his commit's and no tool of
ours writes `out-*.png`; but our task told him to "lay each result over its input" as a check, which read literally merges the
picture onto the input and leaves it showing through. That wording is replaced in every queued task with a side-by-side comparison
and "never save a merged picture". A row goes in only when all nine frames are right, so his sheets are kept in
`tools/gear-sheets/cyber-pants/sent-back/` (the builder doesn't read them) with a labelled review, and he is asked for the
generated images as they are. The front row stays in the game. PR #629 closed.

## Round 784: Cyber Pants front row in; overlapping gear

Owner: "Check in gpt again". ChatGPT's PR #627 brought Cyber Pants sheets 1 and 2 (all nine front frames). Only the trousers
changed (rows 245-475 of each cell), the hips are whole where the arms swing (`hero_join_review.py`), and no khaki is left. They
go in unedited with `tools/build_sheet_look.py cyber-pants` (front row only, look.json `rows: [0]`; the builder now skips sheets
not drawn yet). PR #627 closed.

Worn with the Cyber Boots, a tan strip showed at the ankles: ChatGPT drew the boots under the old khaki hem, so those khaki pixels
are part of the boots overlay. His art isn't repainted (Round 757), so:
- `heroWearPairs` (`assets/hero-wear.js`): a look with `for`/`with` (a piece drawn on the hero already wearing another) replaces
  its piece and is drawn right after the other; a look with `clash` is left off while the clashing look is worn and no pair is
  drawn. Radiant copies pair as their plain looks. The Cyber Pants clash with the Cyber Boots: worn together, the boots show and the
  pants wait for the pair.
- `build_sheet_look.py` reads `"_on": "<look>"` in `sheets.json` (input frames are that look's own out cells, rearranged; the
  piece is what changed on top of them) and sets `with`; `hero_look_add.py` carries `for`/`with`/`clash` into the registry and
  checks them.
- `tools/gear-sheets/cyber-pants-booted/in-1..6.png`: the hero in ChatGPT's boots, in the pants sheets' order; queued for
  ChatGPT in CHATGPT-TASK.md right after pants sheets 3-6, with a complete prompt.
- `tests/look-pairs.test.cjs`; `tests/look-stamp.test.cjs` now looks for the boots' own registry entry.

## Round 783: ChatGPT's next gear queued

Owner: "Check on gpt after and give him more work". ChatGPT has not sent pants yet (only old `codex/cyber-pants-*` branches fitted
to an earlier hero). After the pants, CHATGPT-TASK.md now queues the Cyber Chest and the Cyber Gloves, each with complete prompts
and its own six input sheets in `tools/gear-sheets/<look>/` (`in-1..6.png`, `sheets.json`), copies of the pants' sheets, which
match the game's frames exactly.

## Round 782: card art archived, not deleted

Owner: "You can delete art that has been replaced unless it's card art, archive that", and "You can use archived card art as
placeholder art as needed while we generate new graphics".

- The 331 card pictures Round 780 deleted are back in `unused assets/cards/` (Round 677's originals and replaced paintings)
  and `unused assets/assets/cards/` (older level art).
- The rule in CLAUDE.md and `unused assets/README.md`: other replaced graphics are deleted; card art is archived, and may be
  copied into `assets/` as a stand-in while new art is made. Every card has art today (`tests/card-art.test.cjs`), so none
  is in use as a stand-in yet.

## Round 781: the boots finished; the pants next; Solaris's new look started

- ChatGPT's back-view boots (PR #623: `out-5.png`, `out-6.png`, the frame list) are in: `tools/build_sheet_look.py cyber-boots`
  now builds all four rows, so the boots are worn in all 36 frames exactly as he drew them. The back sole is a lighter
  orange-brown than the front's (noted for the owner). PR #620 (a side reference for the withdrawn Round 778 task) is not used;
  both closed.
- ChatGPT's next task (`CHATGPT-TASK.md`): the Cyber Pants on today's hero, six sheets of the game's own frames
  (`tools/gear-sheets/cyber-pants/in-1..6.png`, `sheets.json`), matched to his loot picture.
- Solaris (owner: not realistic or futuristic enough, not alive; daylight; bridges must join the roads seamlessly and be more
  futuristic): the plan and every prompt are in `tools/art-refresh/solaris-future/prompts.md`. A test sheet of four high-tech
  desert buildings (`sheet-1-buildings.png`) was tried in the game at the right scale. Bridges will be drawn as the road itself
  carried across the river with a futuristic railing down each side (`cityBridgeDraw`'s plain mode; seamless by construction),
  once the railing picture is made. Canva's image quota ran out after two sheets; the rest waits for it to reset.

## Round 780: old graphics deleted

Owner: "Delete old graphics if we don't use them". `unused assets/` held about 400 MB of pictures the game no longer loads (old
card art, old room and district paintings, old hero and gear sheets, old copies). All of it was deleted (git history keeps it)
except what tools and tests read: the original hero `characters/protagonist-walk9-r695.png` (`base_hero_check.py`,
`hero_hips_check.py`) and the Sky Isles originals `environment/sky-gen-pink/` (`recolor_sky.py`). From now on, graphics the game
stops using are deleted, not archived (CLAUDE.md, the folder's README). Round 779 had already deleted the gear looks and tools
cut for earlier heroes. Tests: base-hero-check, sky-art, area-art, card-art, sprites-page.

## Round 779: gear drawn on today's hero only; the boots from ChatGPT's own frames

Owner: "The boots look horrible from the side", then "I checked gpt images and they are perfect so this is on you", "Review all of
your code that involves gear to make sure this can't happen again" and "Delete old graphics if we don't use them".

- The cause was Claude's: the game drew `looks/cyber-boots/overlay.png` from Round 709, lifted from a ChatGPT sheet drawn on the
  earlier simple hero and never rebuilt when the hero was redrawn (Rounds 734-770). In the side and back views it sat off his
  feet, with brown shoes showing. The same was true of the pants (one leg), chest, gloves and both belts. Round 778's rejection of
  ChatGPT's side boots was wrong and is withdrawn in `CHATGPT-TASK.md`/`CHATGPT-NOTES.md`.
- `tools/build_sheet_look.py`: builds a look from ChatGPT's frames drawn on the game's own walk frames (384x512 cells,
  `tools/gear-sheets/<look>/sheets.json` maps each to its game cell). It refuses any frame that isn't the one the game draws today.
  The boots now come from his front sheets (out-1, out-2) and side sheets (out-3, out-4), as drawn; the right row is the left
  mirrored; the back row stays empty (`rows: [0, 1, 2]`) until he draws it (in-5, in-6 made; his next task).
- So it can't happen again: every look carries the hero sheet it was fitted to (look.json `hero`, `hero_look_add.py --stamp`).
  The registry leaves out any look fitted to another sheet and `--check` fails on it (`tests/look-stamp.test.cjs`). The helmet
  tools (`helm_back_fit.py`, `build_drawn_look.py`) stamp what they fit; the six helmets were checked by eye on today's hero and stamped.
- Deleted (unused or cut for an earlier hero): the pants, chest, gloves, cyber belt, Stormglass belt and Aetherlink looks; the old
  front pictures `assets/items/gear-front/` (every piece has a loot picture; `GEAR_LOOT_ITEMS` keeps them for pieces with no
  worn look); the old fitting tools `fit_gear_look`, `gear_place`, `gear_sheet_lift`, `build_base_hero`, `armor_frames`,
  `gear_front_art` with their tests and inputs (`tools/gear-art/`, `tools/gear-place/`, `tools/gear-fits/boots/`, the 36-frame
  cyber-boots sheets); `unused assets/characters/protagonist-walk9-r709.png`.
- Tests: look-stamp, hero-wear (harness and browser), helmets, drawn-look, base-hero-check, gear-page, wearable-tool,
  hero-wear-renderer, sprites-page.

## Round 778: side boots rejected; one side drawing first

Owner: "The boots look horrible from the side". Compared with the front boot (`review/r778-front-vs-side.png`), ChatGPT's side
boots from Round 777 have small scales instead of large smooth gunmetal plates, are nearly black, long and flat, with a black sole
instead of the dark brown one and smeared lights. `CHATGPT-TASK.md` now asks first for one side view of the boot alone
(`side-ref.png`) for the owner to approve, then the side frames matched to it. The Round 777 `out-3.png`/`out-4.png` stay in the
folder only as the rejected attempt; nothing goes in the game.

## Round 777: ChatGPT's side boots kept; two frames sent back

ChatGPT's PR #617 redrew the side boots (`tools/gear-sheets/cyber-boots/out-4.png`, left walk 1-3; `out-3.png`, left idle and
walk 4-8) as the front boot turned to the side, as Round 775 asked. Seven of the nine frames are clean; in left walk 1 and 3
the back foot still shows some of the old brown shoe (close-up `review/r777-side-brown.png`). Kept as drawn (Round 757: his
frames are never patched) and sent back: `CHATGPT-TASK.md` asks for those two boots finished; the back view's nine frames come
next. The boots go into the game when all frames are right. PR #617 closed.

## Round 776: playtest and code review

Owner: "Can you play test the game for bugs or review the game code and make sure everything is well organized".

- Played: `tests/playtest-walk.cjs` on seeds 5 and 31 walked every door and object in all six worlds (no problems, no page
  errors); `SEED=12 tests/world1-campaign.cjs` played 88 fights (no errors); `tests/browser-playtest.cjs` on desktop and phone
  found nothing once the script itself was brought up to date.
- `tests/browser-playtest.cjs`: goes through the new-journey guide (skip, pick cards, start); the menu's close button is
  `#closeMenu` or `#menuModal .menu-x`; it plays a card it can afford (on a phone every card can be selected by design, and Play
  is what is disabled).
- The whole suite (200 files) passed but for one flaky check: `tests/expansion.test.cjs` expected exactly one Counter card after
  reaching Solaris, but the Thorn Warden's random reward is sometimes a Counter too (Counter is in every world's pool). It now
  checks that arriving gives one more.
- Removed `assets/kerb-spots.js` and `tools/kerb_spots.py` (Round 358's kerb spots; nothing has loaded them since the city went
  generated). `assets/organic-areas.js` is also unused by the game now (each world deletes its old areas) but its tests still
  load it, so it stays for now.
- Review found no clashing globals and no missing asset paths.

## Round 775: ChatGPT's side boots sent back

- Owner: the side boots look weird; they asked ChatGPT to change them. `CHATGPT-TASK.md` no longer asks him to match them:
  he redraws the three side frames of `out-2.png` as the front boot turned to the side (`in-4.png`, the bottom row of
  `in-2.png`, to `out-4.png`), then the side standing frame and steps 4-8 (`in-3.png`) against that. The front half of
  `out-2.png` stays. Close-up for him: `tools/gear-sheets/cyber-boots/review/r775-front-vs-side.png`.

## Round 774: ChatGPT's second Cyber Boots sheet kept; the next six frames set

- ChatGPT's PR #613 (`tools/gear-sheets/cyber-boots/out-2.png`): the boots on the front walk's steps 6-8 and the left walk's
  steps 1-3. Checked: only the feet changed (rows 379-499 of each 512px frame), no brown shoe left, each boot follows its foot.
  The side boots are about 30% lighter than the front ones (median (80,72,66) against (56,48,46)); accepted as side light,
  and the remaining side frames must match them. PR #613 closed.
- Next task (`CHATGPT-TASK.md`): `tools/gear-sheets/cyber-boots/in-3.png`, the left-facing standing frame and steps 4-8. Then
  the back view (the right-facing row is the left mirrored); the boots go into the game when every frame has them.

## Round 773: ChatGPT's first Cyber Boots kept; the next six frames set

- ChatGPT's PR #609 (`tools/gear-sheets/cyber-boots/out-1.png`): the boots on six of his front frames (standing, walk 1-5).
  Checked: only the feet changed (rows 373-495 of each 512px frame), one graphite boot design in all six, each following its
  foot, the trouser hems over them, no brown shoe left. Kept for when every frame has boots (six in the game would leave brown
  shoes on the other steps). PR #609 closed.
- Next task (`CHATGPT-TASK.md`): `tools/gear-sheets/cyber-boots/in-2.png`, the front walk's steps 6-8 and the left walk's
  steps 1-3 (his own frames from `tools/hero-sheets/walk753/`).

## Round 772: the older helmets cover the chin, and their fronts are fitted like the Neon Helm

- Owner: "make sure they cover the chin" and "front view of other helmets needs to be similar to the black one as well".
- `tools/helm_side_fit.py` now fits the front row too, and its rule is the Neon Helm (ChatGPT's, drawn on the hero): in every
  frame a helmet must cover everything of the hero that the Neon Helm covers there (the chin included; only the dark outline
  is left out), at the smallest size that does with a move of at most 6px, one size per row. The hair test is no longer used
  for this: the face's shaded skin and chin read as hair, which is how Round 771 left chins showing.
- Fixed: the move found for a scaled helmet was applied before scaling, so helmets landed short of it (Round 771 too).
- Fronts are now 1.06-1.12 x the head (were 1.14-1.23; the Neon Helm 0.96), sides 1.12-1.39 (the Neon Helm 1.10): these side
  drawings are wide front to back and open underneath, so covering the chin needs them that size. The backs were refitted to
  the new fronts (`helm_back_fit.py`), and each erase rebuilt. `--check` requires the coverage and at most 1.3 x the Neon
  Helm's width.

## Round 771: the older helmets fitted to the head from the side

- Owner: "only the black helmet is good in the side view, the rest are too long or off". Measured: from the side the five
  older helmets (Chronoguard, Galecrest, Stormcaller, Sunforged, Thornward) were about 1.43 x as wide as the hero's head and
  reached 8-13px further down; the Neon Helm, which ChatGPT drew on the hero, is about 1.05 x.
- New `tools/helm_side_fit.py` (as `helm_back_fit.py` does for the back): each side frame is scaled by one factor (never
  distorted) about the top middle of the head; one size for the whole side row (a size per frame flickers, Round 704),
  the smallest that covers each frame's head skin with a move of at most 6px; the facing-right row is its mirror. The helmets
  are now 1.04-1.14 x the head (scaled by 0.735-0.805). Originals kept in `tools/art-refresh/helm-side-fit/`; the side rows
  of each erase are cleared and the hair erase rebuilt. `--check` runs in `tests/helmets.test.cjs`.
- `tools/helm_hair_erase.py` also hides small scraps of the hero (under 25px) cut off beside a helmet.

## Round 770: the back walk and back standing frame in the game; the walk is finished; no hair outside helmets

- ChatGPT's PR #607 came in unedited (only keyed off magenta and halved, as ever): front frame 8 redrawn whole (frames 1-7
  byte for byte as before), and the back walk (`out-back.png`) and back standing frame (`out-back-idle.png`) redrawn as the same
  young man as the front. Checked before it went in: hair (182,122,65) against the front's (180,119,64), trousers (172,134,85)
  against (172,133,86), back heads 33-37px from the top and soles at 494 against the front's 34 and 494, head width 105 against
  109; `tools/hero_join_review.py` found no cuts. All 36 hero frames are now ChatGPT's drawings. Sprite `?v=round770`,
  `HERO_WEAR_VERSION = '770'`; the Neon Helm rebuilt (its frames follow the new heads).
- The back view's fuller hair showed above the five older helmets. New `tools/helm_hair_erase.py`: for each helmet look, the
  hero's hair outside the helmet (down to 80% of its height) and anything above the helmet's top row go into the look's
  `erase.png` (with the dark outline round them), joined to any erase it had; `--check` fails if hair shows. Run by
  `tools/helm_back_fit.py` and `tools/build_drawn_look.py` after their rebuilds; `tests/helmets.test.cjs` runs the check.
- `tests/base-hero-check.test.cjs`: the back row (frames 28-36) joins the redrawn frames exempt from the pose report, and the
  head-top steadiness check covers all four walk rows.
- ChatGPT's next task (`CHATGPT-TASK.md`): the Cyber Boots on six of his front frames (`tools/gear-sheets/cyber-boots/in-1.png`).
  PR #607 closed.

## Round 769: ChatGPT's front hips and level side walk in the game; the back walk sent back

Owner: "Check gpt". ChatGPT's PR #605 sent three sheets. Checked with `tools/hero_join_review.py`, measured, and laid beside the
front view:

- **Front walk (`out-front.png`)**: frames 1-7 redrawn whole: both hips round with their outline, no jagged arm seams. Frame 8
  was kept as it was and still has its cut hip and a magenta gap by the hand (sent back).
- **Left walk (`out-left.png`)**: frames 4-6 now stand at their partners' height (hair top 39-40 against 38-39 at 512px; they
  were 48-50), so the limp is gone; frames 1-3, 7, 8 pixel for pixel as before.
- **Back walk (`out-back.png`)**: clean, alternating, the front's size, but not the same man: copper spiky hair, lighter
  trousers and a smoother style with thin outlines. Not used; kept as `tools/hero-sheets/walk753/back-draft-r769.png` for his redo.
  The standing back frame (`out-back-idle.png`) wasn't sent.

The front and left sheets went in unedited (`tools/build_new_base_hero.py`; sprite `?v=round769`, `HERO_WEAR_VERSION` 769).

- **The Neon Helm follows the head.** It was drawn on the earlier frames, so in side frames 4-6 (and their mirrors) it sat 4-6px
  below the raised head. `tools/build_drawn_look.py` now moves each frame's piece and erase, in whole pixels, by how far the
  head moved between the frame ChatGPT drew on and the game's frame (moves under 2px are the two measures' soft edges and are
  left), and clips the erase to the hero. Rebuilt (v10): frames 14-16 and 23-25 moved up 4-6px; no hair shows on any redrawn
  frame. `tests/drawn-look.test.cjs`: along each row the helmet's top keeps within 3px of the same height over the hero's.
- **`tests/base-hero-check.test.cjs`**: the redrawn walks are no longer held to the original hero's head height (the original
  dipped 5-7px in side frames 4-6, the limp); instead the head must stay level along each walk row within 4px (a step's bob).
- **ChatGPT's next task** (`CHATGPT-TASK.md`): front frame 8 whole; the back walk redrawn as the front's man (hair colour and
  shape, trouser colour, outline weight, measured); the standing back frame. Review pictures `review/r769-*.png`; lesson in
  `CHATGPT-NOTES.md`. PR #605 closed.

## Round 768: the full suite again; helmet backs refitted, the placement report's test updated

A full run of `tests/*.test.cjs` while ChatGPT is away found three failures:

- **`helmets`**: since Round 762's redrawn front walk the hero's front head measures slightly differently, so five helmet looks (Chronoguard, Galecrest, Stormcaller, Sunforged, Thornward) read as wider from behind than from the front. `python3 tools/helm_back_fit.py` refits their back rows from the kept originals, each frame by one factor (never distorted); `--check` passes. The Neon Helm (ChatGPT's drawn look) is untouched.
- **`placement-report`**: it pinned seed 1's city 4,5 waypoint as a placement that needed the edge gap relaxed. Since the fitted squares (Round 697) every object on seeds 1, 2, 3, 9 and 77 finds a spot that breaks no rule, so the report is empty. The test now checks that, and still exercises the logging by covering the whole screen with the HUD so one object can only stand by letting the HUD and margin give way.
- **`aether-deck`**: its known rare flake (two Counter cards); passed three runs in a row.

## Round 767: Brass Ward's painting

The other Chronospire duel basic, Brass Ward (`assets/duel-boss.js`), gets its Canva base painting once the design cooldown lifted: a brass tower shield with cog bosses, clock hands glancing off it. Same pipeline as Round 766; `assets/cards/level0/brassWard.webp`, listed in `refreshedCardArt` and `canvaBase`; `cards.js?v=round767`.

## Round 766: Cog Strike's painting

While ChatGPT is away, the Chronospire duel basic Cog Strike (`assets/duel-boss.js`), which showed a placeholder symbol, gets its base painting from Canva: an armoured clockwork arm smashing a brass cog in a clock tower. Same pipeline as Round 761 (Instagram Post (Square) page, PNG export at 1024, `tools/canva_fetch.py --expect=1024x1024`, 512px WebP in `assets/cards/level0/cogStrike.webp`), listed in `refreshedCardArt` and the test's `canvaBase`; `cards.js?v=round766`. Brass Ward's painting is generated and waits for Canva's design cooldown.

## Round 765: the back view to match the front

Owner: "The character looks very different from the front vs from the back can you check on that and make them the same size and
shape", then "Assign everything to gpt to fix". Measured on the sheet: the same height (228-231px), but from behind the head is
about 20% narrower (43-47px against 53-54), the hair short and tight against the front's full swept hair, the shirt a lighter,
purpler blue ((59, 53, 94) against (45, 46, 79)) and the build slimmer. Under the Round 757 rule ChatGPT redraws it: Task 3 (the
back walk) no longer waits for the side review and now asks for the front's head, hair, shirt colour and build, with the front
standing frame as a second reference (`tools/hero-sheets/walk753/ref-front-idle.png`), and Task 3b redraws the standing back frame
(`in-back-idle.png` → `out-back-idle.png`). `tools/build_walk_redo.py` puts a redrawn `out-<view>-idle.png` in column 0;
`tests/walk-redo.test.cjs` checks the idle pictures are one 384x512 cell. Comparison: `review/r765-front-vs-back.png`.

## Round 764: the arm-swing cuts, fixed at their cause

Owner: "There are always cuts around where the arm swings, we need that fixed permanently". The cause is the instruction ChatGPT
was given: keep the old head and body pixel for pixel and redraw only the arms and legs, so whatever the old arm covered (hip,
trouser side, waistband, sleeve) was left cut. `CHATGPT-TASK.md` now opens with a standing rule: each frame is one whole drawing,
anything a moving limb uncovers is redrawn with its outline, and nothing is erased, cut or pasted; the Task 2/3 prompts say the
same. `tools/hero_join_review.py` makes close-ups of the arm-swing band of every frame, checked by eye on every sheet before it
goes in. (An automatic cut detector was tried and dropped: it flagged soft edges and missed the hip.)

## Round 763: walk check; hips and a limp sent back to ChatGPT

Owner: "Check them all for fluid natural walk animation" and "Top left still has a cut hip area". Found, all in ChatGPT's files:
the front walk's right hip (left of the picture) is a straight cut with no outline in frames 1-7; the left walk's frames 4-6 are
about 10px shorter than their partners 8, 1, 2 (measured head tops 48-50 vs 36-39 at 512px), so the hero dips like a limp. The
front walk is otherwise steady (head within 4px, alternating arms and legs, a gentle sway). The back walk (still the old one)
mixes two drawings and its feet don't alternate steadily; that goes into Task 3. `CHATGPT-TASK.md` has the fixes with pictures
in `tools/hero-sheets/walk753/review/r763-*.png`.

## Round 762: ChatGPT's front and left walks in the game

ChatGPT's PR #595 (second commit, 1475568) fixed the last flaws: front frames 3, 4 and 6 (hip and waistband) and left frames 4
and 8 (the knee lowered to a walking step); every other frame is unchanged pixel for pixel. `tools/hero-sheets/walk753/out-front.png`
and `out-left.png` are his files, built into the hero sheet unedited (keyed and halved); the right walk is the left mirrored.
Sprite `?v=round762`, `HERO_WEAR_VERSION` '762'. `tests/base-hero-check.test.cjs` exempts the redrawn side walk frames (11-18,
20-27) from the old poses, as it does the front (head height still checked). The back view (Task 3) waits for the owner's review.

## Round 761: Steadfast Second's painting

Canva's cooldown lifted, so the Chronarch counter card Steadfast Second (`assets/counter-cards.js`) has its painting: an armoured
clockwork knight raising a sun shield against a burst of time-sparks. Generated in Canva (kept private), exported at 1024 and
saved as `assets/cards/level0/steadfastSecond.webp` (512px); listed in `refreshedCardArt` and the card-art test,
`cards.js?v=round761`.

## Round 760: ChatGPT's PR #595 reviewed

ChatGPT repaired the front walk's joins and drew the left walk (PR #595, branch `art/r759-front-joins-left-walk`). Front frames
1, 2, 5, 7, 8 are clean; 3, 4 and 6 still have pink specks or a hip cut flat with no outline. The left walk alternates properly
but frames 4 and 8 lift the knee like climbing a stair. Under the Round 757 rule (his frames go in unedited) nothing is brought
in yet: `CHATGPT-TASK.md` asks for those five frames, with close-ups in `tools/hero-sheets/walk753/review/r760-*.png`, and
both sheets in one new PR. PR #595 stays open until that arrives.

## Round 759: front walk joins sent back to ChatGPT

The owner saw a cut at the hero's waist. It is in ChatGPT's own file (PR #591, untouched): a magenta notch at the hip in front
frame 4. Checking every frame at full size found flaws at the joins in all but frame 8 (waistband lines 4-6, a flat-cut
shoulder in 5, ragged sleeve hems 1-3, 5-7). Owner: "Have him fix any and all frames that are like that one". `CHATGPT-TASK.md`
now asks for that first, with pictures in `tools/hero-sheets/walk753/review/`; `CHATGPT-NOTES.md` Round 759 has the lesson.

## Round 758: every pixel ChatGPT drew kept in the hero sheet

Owner: "His characters are perfect missing nothing, your 36 frames are choppy and missing pieces of the character". The keying
in `tools/build_new_base_hero.py` treated anything within 150 of magenta as partly see-through and dropped bits under 40px, so
250-1200 of ChatGPT's edge pixels per frame were lost (20,536 over the sheet). It now clears only near-pure magenta (`LO, HI = 20,
60`) and drops only specks under 8px: 13 drawn pixels lost in all, with no magenta fringe (checked on a dark background). In the
game the hero was also drawn with `image-rendering:pixelated`, which shrinks the 256px cell to 84px by skipping pixels; it is now
`auto` (smoothed). `HERO_WEAR_VERSION` '758', sprite `?v=round758`. `tests/base-hero-check.test.cjs` allows a back walk frame's
measured centre to move up to 3px (the soft edges kept widen its outline).

## Round 757: ChatGPT's front walk in the game, unedited

ChatGPT's redo of the front walk (PR #591, the original head and body kept, arms and legs redrawn so they alternate) is
`tools/hero-sheets/walk753/out-front.png` and is built into the hero sheet. The owner called it "almost perfect" and asked for a
clean-up. Claude tried filling a magenta line at the waistband and restoring outlines, but the owner said: "Let's only use gpt
graphics, you are cutting them and adjusting them in ways that's making them look bad". So the frames go in as ChatGPT drew them:
only the magenta background is keyed out and each frame is halved to the game's 256px cell. The clean-up tool was dropped, and
CLAUDE.md records the rule. The waistband line in frames 4-6 stays (it shows as a thin gap), and ChatGPT is told to join parts
cleanly in the side view, its next task (`CHATGPT-TASK.md`). `tests/base-hero-check.test.cjs` no longer measures the redrawn front
walk frames against the old hero's poses (head height still checked).

## Round 756: four more Chronospire card paintings

Canva's last Chronospire sheet finished after a long wait: Fixed Moment (raindrops and a leaf held in a golden sphere), Causal Lock
(a padlock of gears bound by chains of light), Borrowed Hour (a hand holding a pocket watch spilling sand) and Hourglass Shard (a
glowing shard of hourglass glass held like a dagger). Cut with `tools/cut_card_sheet.py` into `assets/cards/level0/`, listed in
`refreshedCardArt` and the card-art test's `canvaBase`; `cards.js?v=round756`. Steadfast Second is the last one left.

## Round 755: the front walk sent back to ChatGPT

ChatGPT's front walk (PR #588) got the arms and legs alternating, but the owner turned it down: "lots of size issues and parts cut
off, scale issues" (frames 3 and 7 a slimmer man with a smaller head, near feet and fists enlarged, parts clipped, frames 5-8 flipped
copies of 1-4). `CHATGPT-TASK.md` now asks for the arms and legs alone to be redrawn over the frames given, with the head and body
unchanged, one fixed size with no perspective, every part whole and all eight frames drawn; `CHATGPT-NOTES.md` Round 755 records it.
PR #588 is closed; nothing from it is used.

## Round 754: a small task file for ChatGPT (owner: "we need to fix the connection")

ChatGPT could not read `CHATGPT-NOTES.md` from GitHub any more; the last hand-off it saw was Round 750. The file had grown to
144 KB over 31 rounds. Now:

- `CHATGPT-TASK.md` (11 KB) holds only the task in hand, the walk redraw's Task 1 with its full prompt, with raw links to itself
  and to the picture to attach.
- `CHATGPT-NOTES.md` keeps Rounds 750-753 (17 KB) and points to the task file; Rounds 747 and older are in
  `CHATGPT-NOTES-ARCHIVE.md`, unchanged.
- `tests/chatgpt-notes-size.test.cjs` keeps both files small (20 KB and 40 KB).

## Round 753: the hero's walk to be redrawn so arms and legs alternate (owner)

The owner asked whether the arms and legs alternate as a person's do when walking. They don't: in the front view frame 3 puts the
right arm forward with the right leg and the forward leg flips from frame to frame; in the back view frame 7 pairs the left arm
with the left leg and frame 3 has a misshapen left elbow (owner: "Frame 3 had a weird elbow"); in the side view frames 1 and 5 have
nearly the same arms, so the near arm never swings forward. The owner chose a redraw by ChatGPT over reordering frames.

- `tools/build_walk_redo.py --inputs` writes three reference sheets, `tools/hero-sheets/walk753/in-{front,left,back}.png`: each
  view's eight walk frames together (4x2, 384x512 cells cut from the 512px frames ChatGPT drew), so a whole step cycle is drawn in
  one picture.
- `tools/build_new_base_hero.py` uses a redrawn `out-<view>.png` wherever one exists; a redrawn left view is mirrored into the
  right row. With none handed back yet, the sheet is unchanged (checked pixel for pixel).
- `CHATGPT-NOTES.md` Round 753: the Cyber Boots are on hold; three complete prompts that describe the eight-frame cycle step by
  step (opposite arm and leg, contact, down, passing, up, mirrored for 5-8).
- The Neon Helm was drawn on the old walk frames, so once the new walk is in, it is redrawn on those frames before the boots.
- `tests/walk-redo.test.cjs`: the sheets' size and that every frame is filled.

## Round 752: the Neon Helm in the game; Cyber Boots next for ChatGPT

Owner: "yes" (put the Neon Helm in the game) "and give gpt next task". `tools/build_drawn_look.py <look>` builds a worn look from
ChatGPT's drawn sheets: in each 512px frame the piece is the largest part that changed against the frames it was drawn on (holes
filled), keyed off magenta as the hero is and halved into the 256px cell; the right row is the left row mirrored. It also writes
`erase.png`, the hero's pixels ChatGPT cleared (hair outside the helmet), which the game now clears destination-out just before that
look's overlay (`assets/hero-wear.js`, `erase` in the registry from `tools/hero_look_add.py`; `HERO_WEAR_VERSION` '752'). A drawn look
is marked `"drawn": true` and `tools/helm_back_fit.py` leaves it as drawn. The Neon Helm (`neonVisor`) is the first: checked in the
browser on the composed sheet (front, side, back: no hair showing). `tests/drawn-look.test.cjs`. ChatGPT's next piece is the Cyber
Boots, task 1 (front frames 1-6), in `CHATGPT-NOTES.md` Round 752.

Why lift the piece rather than use ChatGPT's whole frames (owner asked): the game wears pieces in any combination (helmet, boots,
chest, ...), so each piece is a layer over one base hero; whole frames would need a drawing for every combination.

## Round 751: Neon Helm task 5 in; all frames drawn

ChatGPT's last Neon Helm task (back frames 7-9, branch `art/r750-neon-helm-final`, PR #583) is in
`tools/gear-sheets/neon-helm/out-5.png`, review in `review/task5.png`. Checked against `in-5.png`: one piece per frame round the head
only, no hair left outside the helmet, the empty bottom row untouched. With tasks 1-5 the helm is drawn on every front, left and back
frame; the right-facing row is the left row mirrored, as the game does for the hero.

## Round 750: Neon Helm tasks 3 and 4 signed off and cleaned; task 5 set

Owner: "seems good to me but clean up anytime you see wrong". Cleaned: the hero's hair outline left showing just behind the side
helmet's back edge (79-105px a frame in task 3, 0-5px in task 4) is cleared to magenta, and a few one-pixel specks round the helmet
are put back to the hero. Task 5, the last (back frames 7-9, the Round 743 arm redraw's last three), has its guide
`tools/gear-sheets/neon-helm/in-5.png` and its prompt in `CHATGPT-NOTES.md` Round 750.

## Round 749: Neon Helm task 3 redrawn, task 4 in

ChatGPT's branch `art/r747-neon-helm-side-rear` (PR #580): task 3 (left walk 4-9) redrawn from the bare hero and task 4 (back frames
1-6, on `in-4.png`) added, in `tools/gear-sheets/neon-helm/out-3.png` and `out-4.png`. Checked against the inputs: in every frame the
only change is one piece around the head (rows 21-152 of 512); neck, collar, shoulders and back are the hero's own pixels. Reviews for
the owner's sign-off in `review/task3.png` and `review/task4.png`. Three back frames (7-9) are left.

## Round 748: four Chronospire cards painted

Canva base art (one 2x2 sheet, cut by `tools/cut_card_sheet.py`) for Stopped Clock (a frozen, cracked brass clock face), Paradox
Collapse (two mirrored ghostly figures breaking into shards of light), Hollow Toll (a bronze bell in an empty tower) and End of Time
(a clock tower falling into a void). Wired in `refreshedCardArt` and `canvaBase`; `cards.js?v=round748`. One sheet is left:
fixedMoment, causalLock, borrowedHour, hourglassShard, then steadfastSecond.

## Round 747: Neon Helm task 3 sent back to ChatGPT

Owner: "neck has strange stuff on it too", "I think he may need to remake the frames". Task 3 is to be redrawn: `CHATGPT-NOTES.md`
Round 747 lists what went wrong (shirt notch, ragged throat and collar, specks on the neck) and gives a redo prompt that keeps
everything below the helmet's edge pixel for pixel. `out-3.png` stays in the repo only until the redraw replaces it; the owner has
not signed it off.

## Round 746: Neon Helm task 3 rebuilt from the base

Owner: "helmets look good but the chest and shoulder area does not". Besides the notch, ChatGPT had redrawn the throat and
collar as a ragged patch, and Round 745's repair left a step at the back of the shoulder. `out-3.png` is now rebuilt from the base
hero (`tools/hero-sheets/r712/out-3.png`) with only ChatGPT's helmet laid on it (the largest changed piece that isn't skin or
magenta, holes filled); the base's hair and face above the neck guard are cleared to magenta, and the cut gets a dark outline. Chest,
collar, throat and shoulders are the base's own pixels. `review/task3.png` redone.

## Round 745: Neon Helm task 3 in; task 4 set

ChatGPT's Neon Helm task 3 (left walk frames 4-9, branch `art/neon-helm-task3`, PR #574) is in
`tools/gear-sheets/neon-helm/out-3.png`. Its helmets match task 2's side view, but in all six frames the paste had cut a square
notch out of the back of the shirt behind the neck (127-450px a frame); those pixels were put back from the hero sheet
(`tools/hero-sheets/r712/out-3.png`; only magenta below the head, never hair). Review for the owner's sign-off:
`review/task3.png` (base above, helm below). The right-facing row needs no task (the game mirrors the left row), so task 4 is the
first six back frames: `tools/gear-sheets/neon-helm/in-4.png` is built from the frames the game draws (task 5's back frame 1, the
Round 743 arm redraws for 2-9). `CHATGPT-NOTES.md` Round 745 has the notch mistake and the task 4 prompt.

## Round 744: leftover key green cleared

Owner: "I saw some uncut green background in our graphics", "on a building in Solaris for sure". The cutters key the green
background from the outside in, so pockets trapped inside a picture (between columns, under awnings, behind railings) stayed
opaque bright green.

- `tools/clear_key_green.py`: finds pockets of the flat key green (high green, almost no red or blue; plants and blue-green
  glows fall outside it), makes them transparent and takes the green spill off the 2px round them. `--check` lists,
  `--review` draws before/after. Opaque pictures (textures, card art) are skipped.
- Cleared 33 pictures: ten Solaris buildings (spice shop, terrace house, well house, relay house, sun temple, domed bathhouse,
  oasis house, cistern house, observatory, thatch hut) and 23 city buildings and park pictures (battery depot, karaoke bar,
  tenement, hydro farm, tattoo parlour, walk-up flats, micro tower, pod block, noodle bar, shanty block, container block,
  robotics workshop, data relay, roof-garden block, food court, shrine hall, cyber repair, lantern court, boarding house, tea
  house, bamboo grove, shrine garden, veg garden). Every before/after pair was checked by eye.
- Left alone: the city shrine (`assets/items/poi/city-shrine.webp`), whose crystal stands in a green glow (`KEEP`).
- `tests/key-green.test.cjs` checks `assets/environment`, `assets/items` and `assets/monsters`; the Textures page manifest
  was rebuilt.

## Round 743: the hero's left arm swings when he walks away; Neon Helm task 2 in

ChatGPT's back-view arm redraw (`tools/hero-sheets/r712/arm-a-out.png`, `arm-b-out.png`, branch `art/r737-rear-left-arm`, PR #571) is in: `tools/build_new_base_hero.py` puts it in the back row's walk frames (`ARM_REDRAW`), so the left arm now swings opposite the right instead of hanging still (owner: "when the character walks up, his left arm doesn't move"). Owner: "clean up any artifacts around the arm and character": the faint outline of the old hand ChatGPT left on the magenta (358px) and hairline dark spurs (17px) are painted out of the source files themselves, and the whole 36-frame sheet was checked: no loose pieces, no faint pixels away from the body, no magenta fringe. `HERO_WEAR_VERSION` '743', sprite `?v=round743`; `tests/base-hero-check.test.cjs` lets frames 28-36 differ in outline only (no head, foot or centre move). Neon Helm task 2 (front 7-9, left 1-3) is in `tools/gear-sheets/neon-helm/out-2.png`, review in `review/task2.png`; `CHATGPT-NOTES.md` Round 743 has task 3 and the leftover-outline mistake.

## Round 742: card art (arcBreaker, dampeningField, mainspringSnap, spannerInTheWorks)

Canva base art for Vespera's last two counters (Arc Breaker, Dampening Field) and two Chronospire cards (Mainspring Snap, Spanner in the Works): one private 2x2 sheet, exported at 1024px and cut in quarters into `assets/cards/level0/`. Listed in `refreshedCardArt` and `canvaBase`; `cards.js?v=round742`. Every Vespera card now has art; the Chronospire's nine others are next.

## Round 741: Vespera card art (phantomChorus, arcOverload, groundWire, eyeOfTheStorm)

Canva base art for the Resonant Phantom's and the Arc Sentinel's finishers (Phantom Chorus, Arc Overload) and two Storm Tyrant counters (Ground Wire, Eye of the Storm): one private 2x2 sheet, exported at 1024px and cut in quarters into `assets/cards/level0/`. Listed in `refreshedCardArt` and `canvaBase`; `cards.js?v=round741`. The sheet took two tries (Canva errored once, then was slow).

## Round 740: Neon Helm task 1 signed off; task 2 for ChatGPT

The owner signed off on Neon Helm task 1 ("Look good"). ChatGPT's hand-back is copied into `tools/gear-sheets/neon-helm/out-1.png`. `CHATGPT-NOTES.md` Round 740 has the complete task 2 prompt (front frames 7-9, left frames 1-3), with the signed-off task 1 attached so the helmet matches.

## Round 739: Neon Helm task 1 review

ChatGPT handed back Neon Helm task 1 (branch `art/r735-neon-helm-task1`, the six front frames of the new base hero wearing the helm). Only the head changed in every frame; the close-up for the owner's sign-off is `tools/gear-sheets/neon-helm/review/task1.png` (base above, helm below). The hand-back comes in once the owner signs off; a few dark specks at the jaw (frames 2, 4, 5) are to be cleaned when the helm is lifted.

## Round 738: Vespera card art (calmEye, tempestFall, squallJab, breakwaterWard)

Four more cards that had only placeholder symbols get Canva base art: one 2x2 sheet, kept private in the owner's Canva, exported at 1024px (`tools/canva_fetch.py`) and cut in quarters (`tools/cut_card_sheet.py`) into `assets/cards/level0/`. Listed in `refreshedCardArt` and the card-art test's `canvaBase`; `cards.js?v=round738`.

## Round 737: walking away, the hero's left arm is to swing

- Owner: "when the character walks up, his left arm doesn't move." In every back-view walk frame the hero's left arm hangs
  still while the right swings: the original hero held that arm still because it wore the Aetherlink gauntlet, and ChatGPT's
  base hero kept the pose. The front and side views swing both arms.
- ChatGPT is asked to redraw only that arm, swinging opposite to the right arm in step with the legs, in two tasks
  (`CHATGPT-NOTES.md`, Round 737): `arm-a-in.png` (back frames 4-9) and `arm-b-in.png` (back frames 2-3), in
  `tools/hero-sheets/r712/`. `tools/build_new_base_hero.py` uses `arm-a-out.png` / `arm-b-out.png` in place of those frames
  once they exist (`ARM_REDRAW`); until then the sheet is unchanged.

## Round 736: four more Elaris card paintings

- Canva painted Drowning Tide and three Elaris counter cards (Root Cutter, Seed of Defiance, Mooring Spike) on one square
  sheet, cut in quarters with `tools/cut_card_sheet.py` into `assets/cards/level0/`; each checked by eye. Listed in
  `refreshedCardArt` and the card-art test's `canvaBase`; `cards.js?v=round736`.

## Round 735: the hero's back view is complete; the warped version left out

- ChatGPT drew task 6 (back frames 4-9) twice. The first version (`art/task6-back-walk-review`) is clean and in pose
  (outline overlap 0.86-0.89 with the guide, slimmer only where the old pouch and gauntlet were); it is now
  `tools/hero-sheets/r712/out-6.png`, and the game's sheet is rebuilt from it: all 36 frames drawn, no stand-ins.
- The second version (`art/r734-final-rear-poses`, "fit rear walk frames 4-9 to the full pose silhouettes") was **warped**:
  stretched to fill the old hero's outline, trousers bulging where the pouch hung and the left arm swollen where the
  gauntlet was. Owner: "Find what warped the character and let's remove that". The cause was Claude's Round 734 note to
  ChatGPT ("the whole outline has to match"): the guide's outline includes the old gear. The note is corrected, and Round 735
  in `CHATGPT-NOTES.md` says to match the pose but never warp a drawing to an outline. The warped frames are not used.
- Every frame now keeps the original's pose (`tools/base_hero_check.py`); only back frames 28-30 dip below the overlap mark,
  being slimmer without the gear, with no head, foot or centre moved (`tests/base-hero-check.test.cjs`).
- Helmets: their back views are refitted to the new head (`tools/helm_back_fit.py`, measuring the game's hero again). The new
  head is narrower from behind (less bushy hair), so a back can't come down to the front's proportion without uncovering the
  head; `--check` now passes a back the fit can make no narrower, and still fails one it could.
- Owner: every gear piece is drawn as part of the character, six frames at a time for each piece. ChatGPT's first gear task
  is the Neon Helm on the new hero's task 1 frames (`CHATGPT-NOTES.md`, Round 735), handed back as
  `tools/gear-sheets/neon-helm/out-1.png`; Claude lifts the piece onto the game's hero once frames are signed off.

## Round 734: the new base hero is in the game

- Owner: "Gpt is done, put the new base character sheet in game". The game's hero sheet
  (`assets/characters/protagonist-walk9.png`) is now ChatGPT's new base hero: plain navy tee, khaki trousers, brown shoes,
  nothing on the wrists, no belt or pouch. `tools/build_new_base_hero.py` builds it from the task sheets
  (`tools/hero-sheets/r712/out-*.png`): each 512px frame keyed off magenta, the magenta fringe taken out (despill at the edge
  and of trapped purple), halved back into its 256px cell in place. The original hero is kept in
  `unused assets/characters/protagonist-walk9-r695.png`.
- ChatGPT drew tasks 4 and 5 (branches `art/task4-right-walk-review`, `art/task5-right-back-review`), but its right-facing
  frames strayed from the guide (silhouette overlap 0.68-0.91 against it; the head/feet/centre review missed it). The original's
  right row is its left row mirrored, so the right row is the signed-off left frames mirrored (Round 733's `out-4.png` and
  `out-5-top.png`); ChatGPT's back frames 1-3 (task 5's bottom row) are used as drawn.
- ChatGPT has not drawn task 6 (back frames 4-9) yet. Until it does, those six frames repeat the drawn back frames 2 and 3
  in the order closest to the original's silhouettes (`BACK_STANDIN`), so walking away from the camera is a simpler step.
- Front, left and right frames keep the original's poses (`tools/base_hero_check.py`, now measured against the kept
  original); `tests/base-hero-check.test.cjs` checks that and that the builder reproduces the game's sheet.
- Helmets were fitted to the original's head; the new hero's back-view hair is less bushy, so `tools/helm_back_fit.py`
  measures against the original until the back row is final (they look the same on both). Hero sprite `?v=round734`,
  `HERO_WEAR_VERSION` 734.

## Round 733: hero tasks 2 and 3 signed off; the right-facing frames mirrored from the left

- The owner signed off all twelve frames of ChatGPT's base-hero tasks 2 and 3 ("They all look good";
  `tools/hero-sheets/r712/signoff.json`). With task 1, the front and left views (18 frames) are done.
- The original hero's right-facing row is his left-facing row mirrored (silhouette overlap 1.00 and 94-95% of pixels
  the same in all nine columns), so ChatGPT is not asked to draw it: task 4 (`out-4.png`, right frames 1-6) and the top
  row of task 5 (`out-5-top.png`, right frames 7-9) are the signed-off left frames mirrored. Task 4's review
  (`review-4.png`) has every frame's head, feet and centre within 1px of the guide.
- ChatGPT's next task is the back view only: task 6 (`in-6.png`, back frames 4-9), then the bottom row of `in-5.png`
  (back frames 1-3). Prompt in `CHATGPT-NOTES.md`, Round 733.

## Round 732: base-hero tasks 2 and 3 in for review; four more card paintings

- ChatGPT delivered task 2 (front frames 7-9, left frames 1-3; `art/r718-task2-review`) and, unasked, task 3 (left frames 4-9;
  `art/task3-left-walk-review`): `tools/hero-sheets/r712/out-2.png`, `out-3.png`. `tools/hero_task_review.py` drew `review-2.png` and
  `review-3.png`: every frame's head, feet and centre are within 1px of the guide, with no belt, pouch, wristbands or gauntlet and crisp
  hems. The owner signs off frame by frame (`signoff.json`) before anything is kept.
- Grounding Rod and Plucking Hook (Sky Isles counter cards, blue and steel) and Sovereign's Tempest and Tyrant's Bloom (Elaris) have
  paintings (one Canva sheet, `tools/cut_card_sheet.py`); `cards.js?v=round732`; `tests/card-art.test.cjs` checks them.

## Round 731: the original hero is back in the game

Owner: "Put the clean 36 frame main character back in please when you can".

- The game draws the original 36-frame hero again (`assets/characters/protagonist-walk9.png`, the sheet from before Round 698,
  which was kept as `unused assets/characters/protagonist-walk9-r695.png`). The simple hero with the Aetherlink gauntlet (Rounds 698-709)
  is kept as `unused assets/characters/protagonist-walk9-r709.png`. `HERO_WEAR_VERSION` and the CSS sheet's `?v=` are 731, so browsers fetch it.
- The gear is still drawn on the simple hero, so `tools/gear_sheet_lift.py` and `tools/gear_place.py` lift and place against the kept
  copy, and `tools/build_base_hero.py` writes it (it would otherwise overwrite the restored sheet). The live cyber-boots sit right on the
  original hero in all 36 frames; the chest and trousers were first fitted to this body.
- The new base hero (ChatGPT's Round 715 job, task 2 pending) is unaffected.
- Tests: base-hero-check (the simple hero still keeps the original's poses; the kept copy exists), beltless-check, hero-wear (harness
  and browser), hero-wear-renderer, hero-walk, helmets, gear, gear-page, gear-sheet, gear-sheet-lift, gear-place, radiant-gear, scale.

## Round 730: four more Sky Isles paintings

- Matriarch's Dive, Zenith Strike and the counter cards Smoked Glass and Roc Snare (Sky Isles) have paintings (one Canva sheet, `tools/cut_card_sheet.py`), all blue and cool steel.
- `cards.js?v=round730`; `tests/card-art.test.cjs` checks the four are paintings.

## Round 729: Bell Silencer and three Sky Isles paintings

- Bell Silencer (Solaris's last counter card), Bell of Thunder, Gale Jab and Cloud Guard (Sky Isles) have paintings (one Canva sheet, `tools/cut_card_sheet.py`); the Sky Isles ones are blue and cool steel.
- `cards.js?v=round729`; `tests/card-art.test.cjs` checks the four are paintings.

## Round 728: Solaris's finisher and counter-card paintings

- Cistern Flood (the Cistern Warden's finisher) and the counter cards Noonshade Veil, Sunpiercer and Anchor Chain have paintings (one Canva sheet, `tools/cut_card_sheet.py`).
- `cards.js?v=round728`; `tests/card-art.test.cjs` checks the four are paintings.

## Round 727: the last Aetherbloom paintings and Elaris's duel basics

- Sapwell Bloom and Rootward Anchor (the last two Aetherbloom cards) and Bramble Strike and Moss Guard (Elaris's duel basics) have paintings (one Canva sheet, `tools/cut_card_sheet.py`). All six Aetherbloom cards are now painted.
- `cards.js?v=round727`; `tests/card-art.test.cjs` checks the four are paintings; `tests/hybrid-card-face.cjs` still finds nothing covered.

## Round 726: four Aetherbloom card paintings

- Owner: paint the Aetherbloom cards too. Thornbreaker, Heartwood Aegis, Mossward Purge and Bramble Mirror have paintings (one Canva sheet, `tools/cut_card_sheet.py`); Sapwell Bloom and Rootward Anchor go on a later Elaris sheet.
- `cards.js?v=round726`; `tests/card-art.test.cjs` checks the four are paintings; `tests/hybrid-card-face.cjs` still finds nothing on the card covered.

## Round 725: Neon Aftermath's last duel-card paintings

- Tide Ward, Eclipse Tide and Lunar Rally (the Lunar Enforcer's) and Static Verdict (the Crown Sentinel's) have paintings (one Canva sheet, `tools/cut_card_sheet.py`). Every Neon Aftermath card is now painted.
- `cards.js?v=round725`; `tests/card-art.test.cjs` checks the four are paintings.

## Round 724: Solaris's first duel-card paintings

- Dune Jab, Sandstone Ward, High Noon and Pharaoh's Eclipse have paintings (one Canva sheet, cut by `tools/cut_card_sheet.py`).
- `tools/cut_card_sheet.py` also finds white dividers: a near-white row or column in the middle of the sheet is the line, taken whole.
- `cards.js?v=round724`; `tests/card-art.test.cjs` checks the four are paintings.

## Round 723: Canva art for Neon Aftermath's four counter cards

Crownbreaker, Insulated Cloak, Nightbreaker and Silver Mirror now have paintings (`refreshedCardArt` stage 0,
`cards.js?v=round723`), cut with `tools/cut_card_sheet.py`. Every Neon Aftermath duel and counter card is now painted.
59 to go (worlds 2-6).

## Round 722: Canva art for the Crown Sentinel's four duel cards

Sentinel Aegis, Sentinel Repair, Judgement Bolt and Final Judgement now have paintings (`refreshedCardArt` stage 0,
`cards.js?v=round722`), cut with `tools/cut_card_sheet.py`. 63 to go.

## Round 721: Canva art for four Neon Aftermath duel cards; the cutter handles banded dividers

Canva's pause lifted (an hourly check-in the owner asked for). Night Baton, Gauntlet Blow, Crown Edict and Crown Ward now have
paintings (`refreshedCardArt` stage 0; `cards.js?v=round721`). This sheet's divider was a pale band between two thin black
lines, and `tools/cut_card_sheet.py` took only one of the lines, leaving the band on a card's edge: it now cuts out everything
between the dark rows/columns within 16px of the darkest one. Round 719's Lunar Enforcer sheet was re-cut with it (no band
there; its edges moved a pixel or two). 67 to go.

## Round 720: duel balance check; the Thorn Warden and the Tidebound Warden back in range

Owner: yes to a balance check of every duel boss. Lab: `DUEL=1 COUNTERS=1 TEMPER=1 node tests/difficulty-report.cjs`, bosses and
mini-bosses only, against the owner's duel target from Round 681 (an average build wins about 25-30%; the best 60-75%).
Typical win rates, 6 fights per build and style:

| World | Mini-boss | Mini-boss | Boss |
|---|---|---|---|
| Neon Aftermath | Lunar Enforcer 25% | Crown Sentinel 30% | Thorn Warden **16%** |
| Solaris | Cistern Warden 27% | Noon Toller 29% | Sun Pharaoh 26% |
| Sky Isles | Stormbell Warden 26% | Featherfall Matriarch 26% | Zenith Roc 26% |
| Elaris | Tidebound Warden **22%** | Gale Sovereign 31% | Bloom Tyrant 24% |
| Vespera | Arc Sentinel 26% | Resonant Phantom 23% | Tempest Colossus 29% |
| Chronospire | Clockwarden 24% | Paradox Twin 25% | Chronarch 27% |

Repeat runs move a boss by about 5 points, so only clear outliers were changed:
- **Thorn Warden** health 0.565 → 0.51 of normal (he had dropped from 29% when Round 700 gave bosses three-card hands, and was
  left there): 26% at 16 fights per build (0.48 gave 34%).
- **Tidebound Warden** 0.62 → 0.59: 27%.
- Resonant Phantom stays at 0.39 (23%, then 35% and 33% at 0.37-0.38: noise).

Still open (for the owner): the best build against most bosses wins 80-100%, above the 60-75% asked for in Round 681.
`duel-boss.js?v=round720`.

## Round 719: real art for the Lunar Enforcer's duel cards (Canva); a sheet cutter

Owner: "Card art". Canva's pause on saving designs had lifted, so the Lunar Enforcer's sheet (painted in Round 708's session)
was saved at full size: Tide Cleaver, Moon Shackle, Crescent Guard and Tidal Surge now have paintings (`refreshedCardArt`,
stage 0; `cards.js?v=round719`). New `tools/cut_card_sheet.py sheet.png id1 id2 id3 id4` cuts a 2x2 sheet at its dividing
lines (the near-black rows and columns near the middle; the first try also took the dark painting beside a line) into 512px
WebPs. `tests/card-art.test.cjs` lists the eight. 71 to go.

## Round 718: task 1 of the new base hero signed off; task 2 for ChatGPT

- The owner signed off all six frames of task 1 ("they all look good"): `tools/hero-sheets/r712/signoff.json`.
- `tools/hero_task_review.py`'s verdict was measuring the new drawing's trousers against the old hero's legs, which is the wrong
  test for a new drawing (he is drawn a little more solid, 1-3px a side at game size). It now checks only the pose against the
  guide: the top of the head, the feet and the centre, each within 4px at 2x (2px in the game); it also shows the waistline's
  row. All six frames of task 1 pass (head 0/-1, feet -1/-2, centre -1 to -4). `review-1.png` regenerated.
- `CHATGPT-NOTES.md` Round 718: task 2 (`in-2.png`: front frames 7-9 and left frames 1-3), with `out-1.png` attached as the
  reference for who he is, and a complete prompt.

## Round 717: ChatGPT's base-hero task 1 is in for the owner's review

ChatGPT pushed task 1 (`art/r715-task1-review`): six new front-facing frames, `tools/hero-sheets/r712/out-1.png`.
`tools/hero_task_review.py 1` drew `review-1.png` for the owner. What it does well: no belt, pouch, wristbands or Aetherlink,
plain clothes in one colour each, crisp sleeve hems, waistline, trouser hems and shoe tops, and every pose, head and foot in
the guide's place. What the measure flags: the trousers sit a little wider than the original's legs at the hips and thighs
(228-425px of trouser past the original's outline per frame, about 1-3px each side at game size; worst in frames 3 and 6),
and he is drawn more muscular than the original. The owner signs off frame by frame before anything is kept.

## Round 716: no Aetherlink on the base hero

Owner: "No aetherlink either" and "We will add that separately as well". The Round 715 prompt and task in `CHATGPT-NOTES.md`
now name the glowing blue Aetherlink gauntlet among what is left out: the base hero has nothing on his wrists, and the
Aetherlink is added later as its own piece, like the gear.

## Round 715: starting from scratch: a new base hero with clean divisions between his clothes

Owner: "we are starting from scratch, just base hero 36 frames no belt no pouch, clean divisions between his clothing so we
can easily generate replacement gear". `CHATGPT-NOTES.md` Round 715 replaces Round 713's edit task: ChatGPT draws a new hero
in today's 36 poses (the six-frame images in `tools/hero-sheets/r712/` are now pose guides only), dressed in a plain navy tee
tucked into plain khaki trousers with no belt, loops or pouch, plain dark brown shoes and bare wrists (no wristbands; the
Aetherlink becomes a separate piece later), each garment one solid colour with a clear outline, and the sleeve hem,
waistline, trouser hem and top of the shoe crisp in every frame, so each gear slot has its own area. Task 1 only, front frames
1-6, with its complete prompt; the owner signs off frame by frame on the numbered review (`tools/hero_task_review.py`, whose
verdict no longer counts changes outside the waist, as the whole figure is new).

## Round 714: the owner reviews each base-hero task numbered 1 to 6 and signs off on each frame

Owner: "I'll also need to review them numbered 1 to 6" and "I'll need to sign off on each". New
**`tools/hero_task_review.py <task>`** draws the review picture for one ChatGPT task: frames numbered 1-6, the original above
the edit (whole figure and the waist enlarged), the legs against the original, pixels changed outside the waist, Claude's
verdict and the owner's sign-off (`tools/hero-sheets/r712/signoff.json`). Only frames the owner signed off go into the new
hero; redos come back as tasks of their own, numbered the same way. `CHATGPT-NOTES.md` Round 713 says so, and asks ChatGPT to
add no numbers or labels to its images.

## Round 713: the new base hero is ChatGPT's, one small task at a time

Owner: "Just give gpt small tasks and let's review 1 to 6 frames at a time". `CHATGPT-NOTES.md` Round 713 gives ChatGPT task 1
only (`tools/hero-sheets/r712/in-1.png`, the front view's frames 0-5) with its complete prompt: take away the belt, pouch,
cable and wristbands, continue the tee and trousers, change nothing else; hand back `out-1.png`. Claude keeps its pixels only
where those were, checks the rest is untouched, measures the legs (`tools/hero_hips_check.py`), reviews every frame up close,
and sends back passes and redos before task 2. Canva was tried for this batch but its credit cooldown stopped the download;
the scheduled retry was cancelled. The boots stay on hold.

## Round 712: the simple hero's hips are measured against the original's; a new base hero, six frames at a time

Owner, on the simple hero (Round 696): "that's not clean it's screwed up", then "Can we try to generate a new 36 frame sprite
6 frames at a time with no pouch and belt". Compared with the original hero, the simple hero's trousers bulge 100-580px past
the original's legs in every direction and its hips change size from frame to frame. New **`tools/hero_hips_check.py`**
measures each frame's trousers below the waist against the original's legs (the parts the original's belt, pouch and gauntlet
hide are not judged): the original passes 36 of 36, the simple hero 18. `--guides` draws the original's leg outline over a
sheet's frames in the reference-grid layout. The new hero is made from the original by taking the belt, pouch, cable and
wristbands away in Canva, six frames to an image (`tools/hero-sheets/README.md`, inputs in `tools/hero-sheets/r712/`). The
boots wait for it (Round 711's note to ChatGPT is on hold).

## Round 711: boots only, until all 36 frames are right; a frame-by-frame review for ChatGPT

Owner: "we are only working on the boots for now, and let's work it until we have 36 perfect frames". A close look at the
lifted boots on the plain hero: the planted frames are very good, but where a foot is lifted or passing behind the other
ChatGPT lost the foot (front 4, 7 and 8 a dark blob from below; left and right 3 and 7 a boot too big, tilted and stuck
on), and the back view never settled on one design (toe lights seen from behind, a tall striped shaft, a violet tint).
`tools/gear-sheets/cyber-boots/review/frames-r711.png` marks every frame ok or REDO (16 of 36: front 4, 7, 8; left 3, 7;
right 3, 7; the whole back row). `CHATGPT-NOTES.md` Round 711: redo only those, starting from its own sheets and leaving the
good frames exactly as they are; sizes from a planted boot; the back view's heel in the front's graphite. The other looks
wait. The live boots stay as they are until the fixed sheets come in.

## Round 710: the gear-sheet prompt asks for the same light and detail, and the art is checked at game size

The owner shared a summary of advice on AI-made gear for 2D sprites. Most of it is the Round 707 method already (the base
sheet as the reference, one piece swapped, poses kept). Two points were missing from `tools/gear-sheets/README.md`: the prompt
now asks for the same light, shading, level of detail and outline thickness as the hero, and the checks include looking at
game size (84px for a 256px frame) for stray pixels and detail that turns to noise. Inpainting (the generator allowed to
change only the piece's area) is the fallback if a sheet ever moves the rest of the hero.

## Round 709: ChatGPT's 36-frame cyber-boots are the live boots; the Aetherlink cuff refitted

ChatGPT answered Round 707's hand-off: the hero wearing the cyber-boots in all 36 frames (PR #534,
`tools/gear-sheets/cyber-boots/`), drawn over the reference grids with every pixel outside the feet left exactly as it was,
and a refitted Aetherlink cuff for every direction (PR #535: `looks/aetherlink/overlay.png`, the rebuilt hero sheet and
reference grids, a before/after in `tools/art-refresh/reviews/aetherlink/`). `tools/build_base_hero.py` rebuilds the new hero
sheet byte for byte, and `--check` passes.

**`tools/gear_sheet_lift.py`** lifts a piece from the sheets: each reference grid is rebuilt from today's hero sheet, and what
ChatGPT changed below the knee line is the piece. Around the part it replaces (`--cover foot`: shoe and bare ankle) any
change is taken, even a dark grey sole over the old dark brown one; one- to three-pixel slivers of the old shoe's outline are
filled from the nearest boot pixel; magenta is taken out of the edges; nothing over the gauntlet; pixels ChatGPT left alone
(the trousers falling over the boot tops) are not taken, so the boots go under the trousers. The result is the live
`cyber-boots` (v9): a boot drawn for each pose, nothing of the old shoe showing in any frame (Round 706's placed boots left
16 pixels). `HERO_WEAR_VERSION` 709. `tests/gear-sheet-lift.test.cjs` (re-lift equals the live overlay, all 36 frames, foot
covered, nothing above the knee, on the gauntlet or on the trousers, no magenta, nothing at a cell's edge);
`tests/gear-place.test.cjs` keeps checking the placing tool on its saved boots placement, no longer against the live look.
`tools/gear-sheets/README.md` has the steps; `CHATGPT-NOTES.md` Round 709 thanks it and lists three small things to avoid.
PRs #534 and #535 closed; #526 (the eleven other looks refitted the Round 698 way) stays open until the sheets replace it.

## Round 708: real art for the Thorn Warden's duel cards (Canva), the first of 79

79 cards (every boss's duel cards and the counter cards) still showed the generated stand-ins. Canva now paints them four
to a square sheet (one complete prompt per sheet, 2x2, thin black lines between, detailed pixel art, no text), exported at
1024 and cut in quarters at the dividing lines into 512px WebPs (`assets/cards/level0/<id>.webp`). First sheet: Warden's
Bloom, Thorn Jab, Bark Wall and Thicket's Wrath, listed in `refreshedCardArt` with stage 0 (their levels 1-3 show the
base). `cards.js?v=round708`. `tests/card-art.test.cjs` keeps a list of these and checks each is a painting. 75 to go.

## Round 707: a task for ChatGPT: draw the hero wearing each piece in all 36 frames

Owner: "Maybe we need to generate all 36 frames of the character with each piece of gear on and overlay the head as necessary",
then "Can't you just give it a note and I'll tell it to check". `tools/gear-sheets/` holds the hand-off: the game's hero as four
reference grids (one per direction, nine frames in a 3x3 grid on magenta, 1024x1024, since an image generator can't draw the
2304x1024 sheet), the full prompt, where the drawings go and the checks. Only the piece will be lifted from each drawing and laid
on the game's hero (the drawn head, hands and gauntlet are never used, a helmet's head excepted), so the hero stays the same and
pieces still mix. `cyber-boots` first, as a trial against Round 706's placed boots. CHATGPT-NOTES.md Round 707 tells ChatGPT. The
tool that brings the drawings in is written when the first set arrives.

## Round 706: boots laid on the hero's soles, bent to his feet, cut at the trouser hem

Owner, in turn: "Are you able to distort instead of resize", "Match the soles of the shoe and then distort it to fit",
"Can we cut the shoe at the edge of the pants". `tools/gear_place.py` now runs, in order:
- `--soles` (`match_soles`): each boot takes its own shoe (the pairing of boots and shoe blobs that covers most, nearest
  when a boot covers none, so two boots never land on one foot) and is turned and moved so its sole lies on the hero's:
  the line along the underside, through his dark sole, toe and heel ends left out. Side views match slope and middle
  (turn at most 15 degrees); front and back views only the height and middle, since a sole seen end-on is a curve.
- `--fit` with a small `--shift`/`--reach` to nudge it over what is left.
- `--warp N` (`fit_warp`, `warp_layer`): each boot is bent to the hero's foot grown by N pixels: seen from the foot's
  centre, pushed out or pulled in by a factor every 5 degrees (smoothed, 0.85-1.3), one smooth field resampled once.
  The boot's own top is never pulled in.
- `--under pants` (`UNDER`, `under_mask`, `under_cut`): the boot is cut along the hero's trousers and everything above
  each leg's hem within 12 columns (no sliver beside the leg), never on the foot; scraps under 5px across or 120px are dropped.
The target is the foot (`COVER` `foot`: the shoe and the bare ankle below the hem). Live cyber-boots v8: 16 foot pixels
show in all 36 frames (at most 11 in one, against 66 for Round 704's), nothing on the trousers past a 2px seam at the hem.
They now read as boots under the trouser legs. `tests/gear-place.test.cjs` checks the cut, the bend and the cover.

## Round 705: gear can be stretched and leaned; the boots stay as they are

Owner: "Can you distort or transform the boot and other gear to fit?" `tools/gear_place.py` now takes, per part, `sx`
(stretch across), `sy` (stretch along) and `skew` (lean, in degrees, about the anchor), each one smooth transform of the
whole clean picture resampled once, so the edges stay crisp (Round 703's jagged edges came from tracing outlines pixel by
pixel, not from transforming). `--stretch lo:hi:step/leans` searches them while fitting (a bigger picture costs a little),
`--shift` and `--frames` limit the search. A free fit of the boots with stretch 0.85-1.15 and leans of -8/0/8 was tried and
not used: it gave each frame its own shape (one boot squat, the next tall, the next wide), which flickers as he walks, and left
more of the shoe showing (154 pixels against 66), because the boots already cover the shoe at one size per direction. Stretching
is for the pieces that must follow a limb (trousers, sleeves, gloves), next. Round 704's count was 66 shoe pixels showing, not
74. `tests/gear-place.test.cjs` checks a stretched, leaned picture keeps its anchor and a crisp edge.

## Round 704: the boots are resized, not cut

Owner: "Can you resize the shoes instead of cutting them to fit?" The Round 703 boots were never cut (no `cut` polygons),
but they were drawn bigger than the shoe needed. `tools/gear_place.py` can now size a part (`size`, one factor for both
sides) and fit with `--resize lo:hi:step` (the smallest size that covers wins) and `--reach` (how far it may turn). A
size picked frame by frame varied between feet and steps (it would flicker), so the boots take one size per direction
instead: front 0.466, back 0.461, side 0.418, 14-28% smaller than before, then refitted at that size. A candidate whose
drawn pixels would leave the 256px cell is never chosen (the frame's edge would cut it). Frame 36's raised foot uses the
`back-lift` picture on its own shoe. 74 shoe pixels show across all 36 frames (at most 17 in one); `tests/gear-place.test.cjs`
now also checks one size per view, nothing cut, and no frame touching the cell's edge. Live cyber-boots v7.

## Round 703: gear is placed whole and turned, not traced; new cyber-boots

The owner, on the jagged edges: "we just want to make the gear, turn it and cut as needed, we aren't going for precise edits
just overlays that can cover the entire arm or leg"; "the gear just needs to cover the base image, not be a perfect fit over it";
"the pants can go over the shoe or the shoe can go over the pants, whichever is easier".
- Why it was jagged: `tools/fit_gear_look.py` stretched each picture into a hand-traced outline of the hero's own body part in
  every frame and smeared edge colours outward to fill it.
- **`tools/gear_place.py`** replaces it. A piece is a few clean pictures, one per view. In each of the 36 frames each part is
  drawn whole, turned about an anchor, at one size per view (never stretched), with optional cut polygons where something is
  in front, and never over the gauntlet. `--fit <target>` moves, turns and picks each part's picture so it covers the hero's
  own part, found by colour (`COVER`; thin lines of the colour, such as the trousers' outline, are ignored); it searches every
  shift within 14px for each angle with one correlation. `--seed-from` starts a placement from an old fit profile.
- **The cyber-boots are its first look**: ChatGPT's six boot pictures, one size for front and back and a smaller one for the
  side (its picture is drawn longer), boots over the pants (the game's slot order). The hero's shoe shows in 44 pixels
  across all 36 frames (it was smeared and traced before). Placement in `tools/gear-place/cyber-boots.json`.
- `tests/gear-place.test.cjs`: the saved placement re-renders the live boots exactly, the shoe is covered, the gauntlet is
  untouched, the pictures are crisp. `CHATGPT-NOTES.md` Round 703 tells ChatGPT to hand in only clean view pictures.

## Round 702: every gear look reviewed frame by frame; notes for ChatGPT

The owner: ChatGPT "keeps generating things at bad angles or filling it with random textures". Claude rendered all twelve
looks of PR #526 (and the gauntlet) in all 36 frames, each worn on the hero and alone on magenta, and measured them
(review sheets in `tools/art-refresh/reviews/gear-r702/`). The findings, with frame numbers, are in `CHATGPT-NOTES.md`
Round 702. In short:
- **Angles:** every helmet's side view is pitched 10-18 degrees nose-down (stormcaller 5) while the head is level, and is a
  three-quarter view rather than a profile; each helmet row is one picture slid along; side-view belts lose their strap; some
  boots in the walk and back rows are flat panels or stacked blocks.
- **Textures:** the gloves have no fingers (a drooping smear, 32% part-transparent pixels, purple keying left); the stormglass
  belt's back is a blurred purple slab; the pants are patched with the hero's khaki on the back leg; old outlines are left as
  dark lines on the chest, pants and boots; pinholes and loose specks on every helmet; keying green on the chest's edges.
- Correction: Round 701 counted chronoguard-helm's green eye glow as keying green; it is meant to be there.
Nothing comes into the game this round: PR #526 stays open for ChatGPT to fix on its branch.

## Round 701: duel card art, and ChatGPT's gear refits reviewed

**Card art.** Canva paintings (private to the owner's account) for Thorn Carapace, Warden's Crush and Withering Thorn, on top of
Pruning Shears, Thornproof Bark, Briar Lash and Strangle Roots: 7 of the 59 new cards. Each finished picture is now copied to all
four upgrade levels (`assets/cards/level0-3/<id>.webp`), so an upgraded copy no longer falls back to the placeholder. Full-size
originals in `tools/art-refresh/new-cards-686/full/`; subjects in `subjects.tsv`. `tests/card-art.test.cjs` passes.

**ChatGPT's PRs** (owner: "Check on gpt"):
- #526, the twelve gear looks refitted to the Round 698 hero: better (no look touches the gauntlet; skin showing under the full
  cyber kit below the neck 860 → 340 pixels; the chest now covers the tee sleeves), but not yet the perfect fit asked for: the
  gloves are smeared (17,318 part-transparent pixels), keying green is left in cyber-chest (150) and chronoguard-helm (639), and
  skin shows at the wrists and elbows. Left open for fixes; details in `CHATGPT-NOTES.md`, Round 701.
- #523, a graphite cuirass, belt and shoes: closed. They cover the Aetherlink gauntlet and no item uses them.

## Round 700: every boss duels, three-card hands, no announcements, Veto and Glimpse

Owner: "Have bosses only draw 3 cards per turn from the deck and apply the new boss battle system to every boss in the game";
"Bosses shouldn't announce anything, everything should be shown on the cards in his hand"; "The player has to decide what to do
with that info"; "Boss cards don't need to match player cards in damage or block"; "We will have a crystal that eliminates one
card choice from the bosses hand as the one he will play, another will show his next hand of cards"; "These are aether link
crystals"; "They need to be created and added to the battle screen as an option when available"; "One time per battle".

**Three-card hands** (`assets/duel-boss.js`, `DUEL_HAND`): a duel boss draws a fresh hand of three each turn, plays one, and
discards the rest (a card that draws gives him one more next turn; a revealed finisher stays in his hand until played). The three
city bosses' ramp is halved (Thorn Warden 0.25, Lunar Enforcer and Crown Sentinel 0.2): with fresh hands he cycles his deck faster.
City lab, 5-card hand vs 3: Lunar Enforcer 25% / 25%, Crown Sentinel 22% / 30%, Thorn Warden 19% / 16%.

**Every boss and mini-boss duels.** The 17 bosses of worlds 2-6 get decks (`DUEL_DECKS`: two basics of their world's own, ten new
cards in all, `DUEL_WORLD_BASICS`, plus the world's cards and their own mini-boss cards) and a finisher each (`DUEL_FINISHERS`, 17
new cards: a heavy blow, its countdown on the card). 27 new cards, with placeholder art for now (`tools/generate_world_card_art.py`).
Deck cards never make the `elemental` move: played from a hand it landed unannounced at about twice a plain hit (the first lab run
had the Cistern Warden at 0%). Each boss's health and card damage are tuned in `DUEL_HP` / `DUEL_DMG` (owner: a boss's cards
needn't match the player's numbers). Duels turn off scheduled afflictions and boss twists, so a ⚑ counter card's ward now breaks
the boss's finisher instead of his twist (`assets/counter-cards.js`).

**No announcements** (owner): no forecast bubbles for a duel boss, no "up to N damage" line, no log lines for his deck, his
reshuffle or his finisher. His hand shows each card's damage, Block, heal, draw and affliction, and the finisher's countdown; the
player reads them and decides.

**⛔ Veto and 🔮 Glimpse** (`assets/aetherlink-abilities.js`): two new Aetherlink ability crystals, slotted like Foresight and
Disrupt, once per fight each from the battle screen's Aetherlink panel, only against a boss playing cards (`duelOnly`; elsewhere the
panel says where they work). Veto: pick a card in his hand; he can't play it this turn (it stays there, crossed out). Glimpse: his
next hand shows under his hand, in the order he draws it. Neither says what he will play. They come the way the others do (a world
boss's first defeat, a quarter of elite crystals).

**Lab** (`DUEL=1 COUNTERS=1 node tests/difficulty-report.cjs 6 <world>`, typical win rate; owner's duel target about 25-30%):
Solaris: Cistern Warden 27%, Noon Toller 29%, Sun Pharaoh 26%. Sky Isles: Stormbell Warden 26%, Featherfall Matriarch 26%,
Zenith Roc 26%. Elaris: Tidebound Warden 22%, Gale Sovereign 31%, Bloom Tyrant 24%. Vespera: Arc Sentinel 26%, Resonant Phantom
23%, Tempest Colossus 29%. Chronospire: Clockwarden 24%, Paradox Twin 25%, Chronarch 27%. (Before tuning, at the old health and
damage: 0% to 20%.) The best builds win 83-100% against each.
The lab's lists hold three bosses per world; the Mainspring Colossus and the Hollow Hour use the defaults (0.55 health, 0.85
damage). The lab's script list has no Scorch or Venom (`status-dots.js`), so those riders are skipped there; the game has them.

Tests: `duel-boss`, `duel-minis` (hand of three), `duel-finisher` (every boss duels, fought in its own world; no announcements;
the ward breaks the finisher), `aetherlink-abilities` (Veto and Glimpse), `boss-tactics` (sets `NO_DUEL`), `counter-cards`,
`boss-loss` and the battle suites pass. New card art from Canva so far: Strangle Roots and Thorn Carapace.

## Round 699: you can't walk through NPCs or objects

Owner: "Make sure the player can't walk through NPC or intractable objects." Until now only the walk mask stopped you, so the hero
walked straight over chests, the merchant, quest NPCs and every other object.

- `assets/item-reach.js`: every object and NPC in a room (`roomObjects(key)`: chests, relics, points of interest, waypoints, the
  merchant, the Cardsmith, quest NPCs, Patch, switches, quest pieces) is solid at its base, the lower 40% of its picture
  (`OBJECT_SOLID_H`), 18% in from each side (`OBJECT_SOLID_INSET`). `collides()` now also asks `objectBlocks()`, which tests the
  hero's feet (`heroFeetBox`). The base sits inside the picture, so its edge, where it opens (`nearObject`), is always reached
  first, from every side. Portals stay open (you step into one). A hero already standing in a base (an old save, a door landing)
  can walk out of it but not further in.
- Tap routes go round the bases too: `findTouchPath` reads its grid through `solidGridMask`, which closes every grid point where
  the hero's feet would touch one. A tap on an object ends at the open point nearest it, beside the picture, where it opens.
- Tests: new `tests/object-solid.test.cjs` walks at every object in all six worlds from four sides (city 114, Solaris 111, Sky
  Isles 122, Elaris 107, Vespera 109, Chronospire 116): nothing walked through, every one reachable. `neon-world-pathing` now
  passes a route to an object when it ends where the object opens. `item-reach`, `interact-reach`, `neon-world`,
  `organic-paths`, `quest-npcs`, `hack-guide`, `exploration`, `city-nights`, `world-relays` and `boss-doors` pass, as do the
  browser walks `SEED=77 node tests/playtest-walk.cjs city` (94 item routes) and `elaris` (73), with no problems.

## Round 698: the new simple hero is in the game; all gear to be refitted to it

The owner, on ChatGPT's Round 696 hero (PR #520): "Put in fix later", then "Make sure gpt makes all new gear that perfectly
overlays and accounts for angles".

- **The hero the game draws** (`assets/characters/protagonist-walk9.png`) is now the simple hero
  (`assets/characters/protagonist-walk9-simple.png`: plain navy tee, khaki trousers, dark shoes, no belt, pouch, cable or
  wristbands) with the Aetherlink gauntlet (`assets/characters/looks/aetherlink/overlay.png`) over it. **`tools/build_base_hero.py`**
  builds it, and `--check` says whether the sheet on disk is up to date. The old hero is in
  `unused assets/characters/protagonist-walk9-r695.png`. `HERO_WEAR_VERSION` and the CSS sheet's `?v=` are now 698.
- **Checks:** `tools/base_hero_check.py` passes the new sheet against the old one: every frame keeps its pose (head top and
  feet within 2px, centre within 3px, silhouettes overlap at least 85%). `tests/base-hero-check.test.cjs` now also runs the
  build check and that comparison.
- **Gear:** the twelve looks still draw. Helmets and belts sit nearly right. The pants and chest piece were fitted to the old,
  slimmer body, so khaki and the tee show at their edges
  (`tools/art-refresh/reviews/simple-hero-r696/gear-on-new-hero.png`). The boots profile is pinned to the old sheet's hash, so
  `tools/fit_gear_look.py` stops until it is re-traced. That is on purpose.
- **ChatGPT's job** (`CHATGPT-NOTES.md`, Round 698; `tools/gear-fits/README.md`): refit every look to the new hero. A look must
  cover all it should in all 36 frames, with nothing of the hero showing past its edge. Nothing extra and no cuts unless
  something is in front (Round 692). It follows each frame's angle: true side views, the back row from behind, tilting with
  the foot and swinging with the limb. It never covers the gauntlet. Each hand-off comes with numbered 4x reviews.
- **Fix later** (owner): the front face reads grumpier, the hair is still full (the brief asked for it close to the head), and
  frame 1's hand bends into the trouser leg.
- Card art: Briar Lash's Canva picture (full size in `tools/art-refresh/new-cards-686/full/`, 512px in `assets/cards/level0/`).
- Tests: base-hero-check, beltless-check, hero-wear (harness and browser), hero-wear-renderer, gear, gear-sheet, gear-page.

## Round 697: Neon Aftermath's object squares fit today's objects

Codex's generator review suggested reserving the objects' places before anything else crowds them; the owner said "let's try it
in neon city first".

- **Why objects fell off their squares:** the city's squares were 100px (4 cells), but objects are now up to 96px (the merchant),
  and each spot sat 50px from the square's back, so the bigger pictures reached into buildings, kerbs and lamps and `cityFixSpot`
  moved them away.
- **City squares are 125px** (`GEN_THEMES.city.squareCells: 5`) and, with `squareFit`, each spot is set so the biggest object's
  picture (`CITY_ITEM_PX`, its box as `cityItemBox` draws it, plus `CITY_ITEM_GAP`) stands inside its square.
- **Patrols keep 90px from the squares** (`roomSpawns` wrapper in `assets/city-gen.js`; bosses stay put): an object keeps 70px from
  patrols, so a patrol beside a square used to push its object out.
- **City only.** Every other theme inherits from the city through Solaris, so Solaris now sets `squareCells: undefined,
  squareFit: false`, and the patrol rule reads the current world's theme (`GEN_THEMES[genTheme()].squareFit`). A first version
  leaked into the other worlds and failed `exploration` (an Elaris cache 74px from a patrol); fixed before merging.
- **Measured** (objects off their square / relaxed placements, seeds 1, 2, 9, 21, 77, 4242): **37 / 4 before, 17 / 0 after.**
  Those left choose their own spot (portal, lore stones, caches) and don't look for squares yet.
- **Side effect:** bigger squares reshuffle the buildings in every city room, so existing journeys see the city rearranged.
- Tests: exploration, gen-world-contract, gen-theme-contract, item-placement, item-reach, item-size, solaris-gen, wilds-gen,
  sky-isles, one-object, quest-npcs, sprite-overlap, world-objects, worldgen-codex, city-layout, city-buildings, city-fill,
  city-furniture, city-nights, coast-wall, boss-respawn, neon-world, neon-world-pathing.

## Round 696: a new base hero made for gear

Owner: "Let's have it design a character sprite that is very simple to overlay, so there isn't any extra stuff hanging off to
cut around" and "But it will still need to be the same or similar male character." The beltless job (Rounds 693-695) is
replaced by a bigger one for ChatGPT (`CHATGPT-NOTES.md`, Round 696): the same man on exactly today's 36 poses, in a plain
fitted T-shirt, plain trousers and plain shoes, hair close to the head, with no belt, pouch, cable, wristbands or gauntlet
(`protagonist-walk9-simple.png`); the Aetherlink gauntlet comes separately as a look drawn on him always
(`looks/aetherlink/overlay.png`). Keeping the poses keeps today's helmets, gloves and boots fitting. New
`tools/base_hero_check.py` fails a frame whose head or feet move more than 2px, whose centre moves more than 3px, or whose
silhouette overlaps today's less than 0.85, and draws a review of all 36 frames; `tests/base-hero-check.test.cjs`.

## Round 695: the hero loses the pouch for good

Owner: "We need a new sheet with no pouch so it is easy to just add a belt to every frame, and pants will be easier." The
beltless job (Rounds 693-694) now asks ChatGPT for two files: the beltless, pouchless hero
(`protagonist-walk9-beltless.png`) and the default look for an empty belt slot, today's brown belt strip and buckle alone
(`looks/brown-belt/overlay.png`). The pouch and its cable are retired: an unbelted hero will wear the plain brown belt. Then
the belts and the cyber trousers are redrawn on the beltless hero, one piece per PR. Claude wires the new sheet in when it
arrives.

## Round 694: the beltless job's hard part

Owner: "The belt alone should be easy but there's also that pouch and stuff." Added to the Round 693 job in
`CHATGPT-NOTES.md`: the pouch and cable cover a hand-sized patch of hip and thigh, so paint it once on each facing's standing
frame and carry it through the walk, copy seams and shading from an uncovered patch (the other hip, or a frame where the limb
has swung clear), erase the cable to transparent where it hangs outside the leg, and send clean facings first if one lags.

## Round 693: a new beltless hero, asked of ChatGPT

Owner: "The biggest issue is that belt so if we need to start from scratch with a new beltless set of 36 maybe we should?"
Every belt look is drawn over the hero's own brown belt and holster, which show round it. The Round 559 beltless sheet was
checked and can't be used (the left-facing row is from an older hero; brown smudges and belt pieces left elsewhere). ChatGPT
is asked (`CHATGPT-NOTES.md`, Round 693) for `assets/characters/protagonist-walk9-beltless.png`: today's hero with only the
belt, holster and its cable taken away. New `tools/beltless_check.py` fails any pixel changed outside each cell's belt band
and draws a 3x review of all 36 frames; `tests/beltless-check.test.cjs`. When the sheet arrives, the brown belt becomes the
belt slot's default look, so an unbelted hero looks as now.

## Round 692: the owner's rule for drawing gear

Owner: "It seems like he adds stuff that isn't necessary, have him just make the boots and only remove parts when there's
actually an object in front of them." Written into `CHATGPT-NOTES.md` (Round 692, replacing Round 691's cuff advice) and into
the fitting guide `tools/gear-fits/README.md`: draw the whole piece in every frame with nothing extra, and cut it only where a
leg, boot, arm, hand or hem is really in front of it. It applies to every gear piece. Frame 26 is still waiting on ChatGPT. No
code changed.

## Round 691: boot frame 26 sent back

Owner: "Boots are much better but check frame 26." In that frame (facing right, back heel lifting) the back boot's fit mask is
cut square: a grey slab covers the back trouser hem beside the shin, a thin line of the old brown shoe shows between the two
boots, and the back boot is drawn flat where the foot points down. It is the mask, not the angle (a steeper angle alone was
tried and left the slab). Sent to ChatGPT in `CHATGPT-NOTES.md` with a 5x picture in
`tools/art-refresh/reviews/cyber-boots-r691/`. No code changed.

## Round 690: ChatGPT's refitted boots and loot-matched helmets

Owner: "Check on gpt". ChatGPT answered Round 689 with five PRs (#507-512).
- **Cyber boots** (#512): refitted over every one of the hero's 36 feet, each boot at its own shoe's angle, with no brown shoe
  left showing. Built by ChatGPT's new `tools/fit_gear_look.py` from six boot masters (`tools/gear-art/cyber-boots/`) and a
  36-pose fit profile (`tools/gear-fits/boots/`, guide in its README); Claude rebuilt it and got the same overlay byte for byte.
  The look's version is 5.
- **Helmets, gauntlets and the Stormglass Belt** (#509): the six helmets' front views, the gauntlets' wrists and the belt's
  buckle and flask matched to their loot pictures; the Sunforged Helm's side and back views cleaned.
- **Not taken:** the cyber belt from #508 (arms brought in front of the pouch, but the hero's brown holster shows round it in
  frames 10 and 26; sent back in `CHATGPT-NOTES.md`), and the earlier boot attempts #507, #508 and #511, replaced by #512.

## Round 689: the cyber boots sent back for a redraw

Owner, after reviewing ChatGPT's gear frame by frame: "The boots have issues they are not aligned with the feet angle in most
frames and are cut wrong in others." The problems, with frame numbers, are written for ChatGPT in `CHATGPT-NOTES.md`
(Round 689): the boot is one level shape on feet that tilt through the stride (side views), and the old shoe shows past the
boot in the front views 5 and 9 and the back views 32-36. The look stays in the game until the redraw arrives. No code changed.

## Round 688: ChatGPT's gear looks and fourteen boss battle sheets

Owner: "Check on gpt when done". ChatGPT's eleven open art PRs were reviewed; what passed is in this round.

- **Worn gear** (PRs #485, #486, #489, #491, #492, #502, #503, #504, one stacked chain): the cyber boots fitted to all 36 hero
  poses, the six helmets redrawn in all four facings, the belt, chest and trousers matched to their loot pictures (pockets and
  knee plates), the graphite gauntlets from fingertips to sleeves with the Aetherlink kept clear, and **the Stormglass Belt's
  own look and loot picture** (`assets/characters/looks/stormglass-belt/`, in `GEAR_LOOT_PICS`; the cyber belt no longer
  covers it). Checked by eye on the whole 36-frame sheet: nothing drifts, clips or covers the Aetherlink.
- **Battle poses for fourteen bosses** (PRs #501 and #488: stand, strike, stand, recoil, each kept at its standing scale and
  baseline): the Chronarch, Clockwarden, Mainspring Colossus, Paradox Twin, Arc Sentinel, Noon Toller, Tidebound Warden,
  Gale Sovereign, Featherfall Matriarch, Stormbell Warden, Phase Shade, the Sun Pharaoh and the Bloom Tyrant, and a revised
  Hollow Hour. Each creature's art now lists `poses: { attack: 1, hurt: 3, walk: <its old sheet> }`, so the map keeps its
  walk and battles use the new sheet. The Sun Pharaoh and the Bloom Tyrant were drawn by a special case in
  `encounter-depth.js`; they now have `WILDLIFE_ART` entries with their poses, and the special case steps aside for them.
- Fix (`assets/sun-revenant.js`): a **big** creature with poses (`big: true` adds a `bloom-tyrant` class after
  `wildlife-sprite`) never got its pose classes, because the code looked for `wildlife-sprite"`. It now matches the class
  wherever it stands. This also mends the Tempest Colossus's and the Hollow Hour's poses.
- Clean-up before wiring: the Bloom Tyrant's recoil frame touched the top of its cell (padded, 0.948 scale, same baseline,
  `tools/pad_sprite_frames.py`); a stray speck under the Arc Sentinel's strike frame removed. `tools/sprite_audit.py` allows
  the battle sheets the same deliberate effects as their walk sheets (Phase Shade's glitch blocks, the Paradox Twin's orbiting
  gears, the Bloom Tyrant's violet blossoms). WebP copies written (`tools/sprite_webp.py`), `assets/enemy-sizes.css` and the
  sprites manifest rebuilt, `SPRITE_VERSION` 688.
- **Closed without change: #487** (the far forearm's shading): its hero sheet is byte for byte the one already in the game.

## Round 687: bosses that think, duel finishers, boss basics and a slimmer duel panel

Owner chose four of the boss-fun review's suggestions: "Do only 1 2 3 4".

- **A turning point in every duel** (`assets/duel-boss.js`). At half health a duel boss reveals its finisher face up:
  Thicket's Wrath (Thorn Warden: a heavy blow with 🩸 Bleed), Eclipse Tide (Lunar Enforcer: a charged water strike with ✂ Rend),
  Final Judgement (Crown Sentinel: its biggest heavy blow). It can't be played for two turns, then it must be (it alone, shown
  exactly in the intent). It is played once and never reshuffled; a stunned boss keeps it for later; a snatch (Silver Mirror,
  Insulated Cloak) throws it away for good. The panel marks it in orange with its countdown. (`DUEL_BOSSES[..].finisher`,
  `duelCheckFinisher`, `duelPlayable`.)
- **Boss basics.** The duel decks no longer hold the player's Strike and Guard (they showed as Ember Blade and Crystal Ward with
  the hero's art). Each boss has its own: Thorn Jab and Bark Wall, Night Baton and Tide Ward, Gauntlet Blow and Crown Ward
  (`basic: true`; never a gift). Placeholder art for the nine new cards (`tools/generate_world_card_art.py`).
- **The duel panel is a strip above your hand**, across the whole battle screen, with small side-by-side cards (art, name,
  effect), so your hand keeps its one row at 1400x900; on a phone the strip scrolls sideways.
- **Non-duel bosses choose their moves by rules** (`assets/boss-tactics.js`, loaded right after `encounter-depth.js`): after
  gathering energy they always unleash the charged strike; below half health they brace (guard) unless they guarded in their
  last three moves; when you are at 35% HP or less they go for the kill (a strike instead of a turn spent guarding or
  charging); otherwise the next move of their own pattern, never the same move three times running. A move is decided once,
  when first forecast, so "Next turn" and "Turn after" stay true. The battle log says when a rule chose the move (🎯 / 🛡).
  Duel bosses and pairs keep their own rules. Thinking bosses start with 95% of their health (`TACTICS_HP`), which keeps the
  lab's win rates near where they were (8 bosses, 64 fights each: 37% on average before, 41% after; Tempest Colossus 39% → 30%,
  Sun Pharaoh 45% → 52%). Fights stay as long (median turns unchanged). The harness turns it off unless `TACTICS=1`.
- Lab, duels with the finisher (8 fights per build and policy): Thorn Warden 19% (Pruning Shears 92%, Thornproof Bark 79%),
  Lunar Enforcer 27% (Nightbreaker 57%, Silver Mirror 72%), Crown Sentinel 26% (Crownbreaker 57%, Insulated Cloak 90%).
- Tests: `tests/duel-finisher.test.cjs`, `tests/boss-tactics.test.cjs`; `tests/duel-boss.test.cjs` uses the new basics.
- `tests/review-fixes.test.cjs` checked each talent picture's path with its `?v=678` tag still on, so it failed since Round 678;
  it now checks the file itself.

## Round 686: the Lunar Enforcer and the Crown Sentinel fight as card duels

Owner: "Also apply the new battle system to the other bosses in world 1".

- `DUEL_BOSSES` (`assets/duel-boss.js`) has Neon Aftermath's two mini-bosses. Each has its own deck of 14 cards and a face-up
  hand of five, and plays one card a turn, like the Thorn Warden.
  - **Lunar Enforcer**: Tide Cleaver (✂ Rend), Moon Shackle (⛓ Shackle), Crescent Guard (Block, draws), Tidal Surge (a
    charged water strike), Lunar Rally (heals, draws), plus Strikes and Guards.
  - **Crown Sentinel**: Crown Edict (▲ Empower), Static Verdict (≈ Static Flood), Sentinel Aegis (big Block), Judgement Bolt
    (a heavy hit), Sentinel Repair (heals, draws two), plus Strikes and Guards.
  - Each card is a card players can own. Beating the boss gives one of its own cards, never a Strike or a Guard; a duel
    boss's `gifts` now default to that.
- A card whose kind the boss's usual move pattern lacks still makes that move: the engine sets the pattern to that one kind
  for that turn, then restores it.
- Duel wording no longer says "he" or "his" (the panel, the shuffle and heal lines).
- Counters, in `assets/counter-cards.js` as loot in Neon Aftermath:
  - Lunar Enforcer: Silver Mirror (sap 20, snatch) and Nightbreaker (sap 25, double).
  - Crown Sentinel: Crownbreaker (stun, double) and Insulated Cloak (sap 25, snatch).
  - New effect `snatch`: in a duel, the boss discards the strongest card in its hand.
- Lab (`DUEL=1 COUNTERS=1`, 16 builds x 2 policies, 16 fights each). Owner's duel target: typical about 25-30%, the best
  builds about 60-75%; with a counter, over 50%.
  | Boss | Duel, no counter | With a counter |
  |---|---|---|
  | Lunar Enforcer | 30% (best 81%) | Nightbreaker 61%, Silver Mirror 79% |
  | Crown Sentinel | 24% (best 88%) | Crownbreaker 62%, Insulated Cloak 88% |
  Before the duels these fights were 72% and 89% in the lab with twists on. The best-build figures are the top of 32 runs
  of 16 fights each, so they read high.
  The Crown Sentinel's first deck was at 1%, so Static Verdict became a plain hit rather than a charged strike, and its HP
  factor is 0.62. The Crownbreaker's first strip (Armor gone all fight) made 96-99%.
- Fix: Ground Wire's pictures from Round 685 were 1024px; now 512px like every card (`tools/card_art_webp.py --check`).
- Placeholder art for the 14 new cards. Tests:
  - `tests/duel-minis.test.cjs`: both duels start; every card makes its own move with the pattern restored; one card a
    turn; gifts; snatch; stun skips the Sentinel's card.
  - `tests/counter-cards.test.cjs` now also needs a counter for each city mini-boss.

## Round 685: counter cards for every boss of worlds 2-6

Owner: "a card or 2 or 3 in the game that do this for each bosses, but not always the same card"; "with counter cards we
want win to be above 50%".

- `assets/counter-cards.js` (after `aetherlink-abilities`): 22 counter cards (`COUNTER_DEFS`), one to three for each of the
  17 bosses and mini-bosses of Solaris, the Sky Isles, Elaris, Vespera and the Chronospire, each its own card with its own
  mix. Each is loot in its boss's world (`VARIETY_POOLS`, `COUNTER_CARDS`). Against the boss it names (`counterTo`) it also
  does its ⚑ effects, **once a fight** (its first play; `b.counterDone`):
  - ward: breaks the boss's twist for the fight (`bossTwist` returns null);
  - sap N: it deals N% less for the rest of the fight;
  - strip: its Block and Armor go to 0;
  - double: the hit deals double;
  - stun: it skips a move;
  - halve: its next move is halved;
  - draw and energy.
  The card says it: "⚑ The Sun Pharaoh, once a fight: breaks its Eclipse; it deals 25% less all fight."
- Lab (`BOSS_TWISTS=1 COUNTERS=1` in `tests/talent-sim.cjs`; 16 builds x 2 policies, 10 fights each). Typical win rate
  without a counter → with one: every counter between 58% and 91% (bases 7-64%). Examples:
  | Boss | Base | With its counter |
  |---|---|---|
  | Mainspring Colossus | 8% | Spanner in the Works 70% |
  | Clockwarden | 7% | Fixed Moment 69% |
  | Elaris Tyrant | 27% | Root Cutter 65%, Seed of Defiance 61% |
  | Storm Tyrant | 40% | Eye of the Storm 88%, Ground Wire 72% |
  | Galesovereign (Elaris) | 33% | Calm Eye 91% |
  Effects that fired on every play reached 95-100% in long fights, hence once a fight.
- The sim bot plays a counter as soon as it can against its boss (`assets/sim/bot.js`). The Thorn Warden's counters,
  measured that way: Pruning Shears 92%, Thornproof Bark 80%.
- Fix: duel-boss.js doubled the damage of any card with `counterTo` on every play and gave it Pruning Shears' rules
  text; both are now Pruning Shears' only.
- A counter never takes another card's id (the first draft's Lightning Rod overwrote Vespera's; now Ground Wire). The
  loader skips a taken id.
- Placeholder art for the 22 (`tools/generate_world_card_art.py`); real art is next.
- Tests: `tests/counter-cards.test.cjs` covers:
  - every boss of worlds 2-6 has a counter, as loot, with ⚑ text, a name of its own and no clashes;
  - ward + sap lasts the fight; halve; double + strip; the second play is the plain card; stun; energy.
  `tests/counter-card-face.cjs` (browser) checks that the text fits on every counter at three widths.

## Round 684: the Aetherlink in battle (ability crystals)

Owner: "we are going to add battle abilities to the aetherlink such as, see enemies next move, make enemy discard a card, etc,
these can only be acquired through aether crystals, otherwise the gauntlet has no in battle ability"; "work on adding the
aetherlink to the battle screen, to unlock when you find your first crystal with ability".

- **New `assets/aetherlink-abilities.js`** (after `boss-loss`).
  - **Ability crystals** are a second kind of Aetherlink crystal (`CRYSTALS[type].ability`; the old Capacity, Assault and Aegis
    crystals are unchanged).
  - You slot one in a socket like any crystal, so it competes with the stat crystals for the gauntlet's sockets.
  - Each slotted one gives one use of its ability per fight.
- **👁 Foresight: see the enemy's next move.**
  - Against a boss playing cards (the Thorn Warden), it names the card he will play this turn, and he plays it. The next-turn
    forecast shows that card.
  - Against anyone else, whose move is already shown, the move you saw coming lands 25% softer.
- **✖ Disrupt: make the enemy discard a card.**
  - Against a card-playing boss, you choose the card from his hand.
  - Against anyone else, its next move loses half its damage and its affliction.
- **The battle screen's Aetherlink panel** (`#linkPanel`, above your hand) exists only once you own an ability crystal
  (`aetherlinkBattleUnlocked`). Before that, the gauntlet has no battle ability.
  - It shows one button per slotted ability, greyed once used.
  - If no ability crystal is slotted, it says to slot one between fights.
- **Where they come from:**
  - The first defeat of each world boss gives one: the Thorn Warden Foresight, the Bloom Tyrant Disrupt, later bosses one at
    random (`ABILITY_BOSS_GIFT`, `state.device.abilityGifts`).
  - A quarter of the crystals elites drop are ability crystals (`ELITE_ABILITY_SHARE`).
- Their picture is the old crystal art in a new colour until they get their own.
- **Tests:**
  - New `tests/aetherlink-abilities.test.cjs`: locked before the first crystal; the Warden's gift only on his first defeat;
    Foresight names and fixes his card, once per fight; Disrupt's chosen discard; ordinary enemies softened.
  - New `tests/aetherlink-panel.cjs` (browser): no panel before; buttons, Foresight's line, Disrupt's pick list, used buttons
    greyed; on screen at 1400px and 390px.
  - The Gear screen's Aetherlink tab lists and slots the new crystals.

## Round 683: counter cards for the Thorn Warden

Owner: "we want there to be cards that make boss fights easy to win, preferably not 100% but if a player finds a perfect counter,
they should be rewarded ... a card or 2 or 3 in the game that do this for each bosses, but not always the same card ... with
counter cards we want win to be above 50%".

- **Counter cards** (`counterTo: '<boss id>'`, in `assets/duel-boss.js`). The card face says what it does to its boss (⚑).
  They are loot in the boss's own world (`COUNTER_CARDS`, added to `VARIETY_POOLS`), so quests, the vault, hidden chests and
  battle rewards can give them.
  - **✂ Pruning Shears** (1⚡ Attack, 6/7/9/11): strips the enemy's Block before the hit. Against the Thorn Warden: double
    damage, and his reshuffle ramp goes back to nothing.
  - **🛡 Thornproof Bark** (1⚡ Defense, Block 7/8/10/12): against the Thorn Warden, the card he plays next deals half damage
    and can't halve your Block (Warden's Crush) or Blight you.
- **Difficulty lab** (32 build/style pairs × 20 fights, one copy of the counter added to the deck), average win rate against the
  Thorn Warden:

  | Deck | Average win rate | Best | Worst |
  |---|---|---|---|
  | No counter | 27% | | |
  | Pruning Shears | 69% | 100% | 5% |
  | Thornproof Bark | 57% | 90% | 0% |

  - Two Pruning Shears did no better than one, as the extra copy pushes a stronger card out of a full deck.
  - Before Pruning Shears got its double damage, stripping Block and ending the ramp alone gave 43%.
- Tests: `tests/duel-boss.test.cjs` covers Block stripped, ramp reset, double damage through Armor, half damage, no Block split,
  loot pools and the card text. Browser: both card faces fit with no overflow.
- Next: one to three counters for each of the other 19 bosses, world by world.

## Round 682: Withering Thorn (a counter to healing builds); choose the card you lose after a boss defeat

Owner: "add the counter if its a card"; "on boss fights let players choose the card they lose on defeat".

- **Withering Thorn** (1⚡ Attack, 5/6/8/10 damage, 🥀 Blight 2/2/3/3), a sixth card of the Thorn Warden's own.
  - Blight halves healing for N turns, on either side of the table:
    - his copy: the HP you gain during your turn, over what you had when it began, is halved when you end it;
    - yours: what the enemy heals during its turn is halved.
  - His copy takes the place of two Ember Blades (deck still 17), hits at 0.9, and is the card he prefers the more you lean on
    healing (`duelHealers`: Siphon Edge, Second Wind, healing cards in your deck).
  - Before this card, a Siphon Edge (Leech) build racing him won about 83% of fights. With it, about 73-80%.
- **Balance** (difficulty lab, 40 fights per build and style; Thorn Warden at 56.5% of his HP): 27% average; the defensive
  builds at 63-80% (Siphon Edge 80%, the old Resolve build 78%); the attack-only builds low. The owner is fine with a good build or
  card beating him more often.
- **New `assets/boss-loss.js`** (after `duel-boss`): after losing to a boss or mini-boss, the defeat screen asks which of your
  active deck's Impermanent cards you lose (identical copies shown once). The random loss still happens first, so closing the
  page keeps it; choosing another card puts that one back and takes the chosen one (`bossLossPick`). Other losses stay random.
- Tests: `tests/duel-boss.test.cjs` (Blight on both sides, its rules text), new `tests/boss-loss.test.cjs`; browser: the choice
  screen at 1400px and 390px, clicking a card shows the usual loss report with that card.

## Round 681: the Thorn Warden fights as a card player (a test of the duel battle system)

Owner: "can we make the boss fight mechanics more complex in world 1 to start as a test of a new battle system i want to
implement? ... i want the boss fights to resemble a real 1 on 1 card battle between two human players ... just 1 boss for the
test, boss draws cards you can see them but you dont know which he will play ... the card the boss drops will also be one from
his deck ... the stats dont need to be the same, his copy can be more powerful if necessary ... get it only to 25-30% ... it can
be higher with a good build ... best player should be at like 60-75%".

- **New `assets/duel-boss.js`** (after `room-objects`, before `god-mode`). `DUEL_BOSSES.thornWarden` is his deck of 17 cards:
  - 4 Ember Blade, 2 Sundering Arc, 2 Crystal Ward;
  - his five own cards, which players can own too: **Briar Lash** (1⚡ attack + Poison), **Strangle Roots** (1⚡ Block + Bind),
    **Thorn Carapace** (2⚡ big Block), **Warden's Crush** (2⚡ heavy hit) and **Warden's Bloom** (1⚡ heal + draw).
  - New card art was made with `tools/generate_world_card_art.py`, which now takes card ids to draw only those.
- **How it plays:**
  - He starts with five cards in hand. His hand is shown face up above yours (`#duelPanel`: art, name, what each does).
  - The forecast says "Plays one of N cards" and the most damage he could deal. You don't know which card he plays.
  - When you end your turn he plays one card, logs it, puts it in his discard pile and draws back up. Warden's Bloom draws one
    more.
  - When his deck runs out he reshuffles his discard pile.
- **His copies are stronger than yours** (owner: allowed). Each card is one of his usual moves (attack, heavy, guard, charge),
  steered through the existing engine (`b.patternShift`), so Pressure, Armor, tempers and stagger all still apply.
  - On top of that each card has a multiplier, Block (× his attack, from next turn), healing (× his max HP), extra draw and an
    affliction.
  - Afflictions only apply once the side deck is open (Round 637 lock), so the first fight has none.
  - In a duel there are no scheduled afflictions and no boss twist: his cards are the twist.
- **Against stalling:**
  - Each reshuffle makes his cards hit 50% harder (`ramp`), logged when it happens.
  - Warden's Crush halves your Block before it lands (`split`).
  - These narrow the gap between defensive builds, which outlasted him every time, and attack builds, which lost.
- **His choice** (`duelChoose`):
  - A lethal hit comes first.
  - Otherwise he weighs the damage that gets through your Block and plating, the affliction, Block (more when he is hurt) and
    healing, with a little randomness.
- **Reward:** beating him adds one of his own five cards to your collection, one you don't own yet if possible, as a line on the
  victory screen. This is on top of the usual rewards.
- **Balance** (difficulty lab, with gear, 32 build/style pairs × 30 fights; Thorn Warden at 58% of his HP):
  - 29% average (target 25-30%);
  - the strong builds 60-73%, except Siphon Edge (Leech) racing at about 83%;
  - the attack-only builds 0-20%;
  - before this round: 67% average, and the best build won every time.
- **Tests:**
  - The test harness keeps the duel off unless `DUEL=1`, so older tests keep their exact numbers. The lab's sim loads it with
    `DUEL=1`.
  - New `tests/duel-boss.test.cjs`: hand of five; hidden plan with "up to" damage; one card played and redrawn; Block, heal and
    extra draw; a lethal choice; named plans; the reshuffle ramp; Block halving; no afflictions before the side deck; the reward
    comes from his deck.
  - New `tests/duel-panel.cjs` (browser): his hand fits on screen with no cut text at 1400px and on a 390px phone, where it is
    one row of five.

## Round 680: Aetherbloom cards (energy and Aether) in Elaris

Owner: "lets introduce cards that use both aether and energy and are more powerful than existing cards or combine aspects of
standard cards with those of side deck cards", in the fourth world (Elaris, the forest). They should show the Aether cost only in
the corner ("it shows in the corner as card cost"), and nothing on a card may be covered.

- **Six new cards** (`assets/hybrid-cards.js`, loaded after `enemy-drops`). Each costs energy and Aether (`aetherCost`) and does a
  standard card's job a little better than Elaris's own cards, plus one side-deck effect:

  | Card | Cost | Does | Side-deck part |
  |---|---|---|---|
  | Thornbreaker | 2 + ◆2 | 14/16/19/22 damage, Poison 3-5 | Dispel: strips Empower and Barrier first, so the hit lands in full |
  | Heartwood Aegis | 1 + ◆2 | 11/13/15/18 Block | Aegis: Rend can't cut your Block this turn |
  | Mossward Purge | 1 + ◆2 | draw 2-3 (Block at levels 1 and 3) | Purify: cleanse debuffs, purge Static (before the draw) |
  | Bramble Mirror | 2 + ◆3 | 8/9/11/13 Block | Mirror: the next damaging action is mirrored |
  | Sapwell Bloom | 1 + ◆2 | heal 7-12, Block 4-7 | Restore: cleanse Bleed |
  | Rootward Anchor | 1 + ◆2 | 9-14 damage, 🌱 grows | Anchor: prevent the next affliction |

- **Paying:** the energy as usual; the Aether is taken when the card leaves the hand (refunded if something stopped it). Without
  enough Aether the card isn't played, and a toast says what it costs. End turn glows when the only cards left can't be paid
  for. The simulation bot only plays cards it can pay for.
- **Card face:** a purple ◆N badge under the energy cost. The rules text doesn't repeat it. A hybrid card's name keeps
  two lines of room beside the badge, and a long one-word name is a little smaller on narrow screens.
  `tests/hybrid-card-face.cjs` (browser) checks that the badge never overlaps the name, art, cost, ownership bar or text, at
  1400px, 1024px and on a 390px phone.
- **Where they come from:** Elaris's loot pool (`VARIETY_POOLS.wilds`, `worldLootPool`): its quests, vault and hidden chests.
  They are not enemy drops.
- **Art:** placeholder paintings from `tools/generate_world_card_art.py`, saved as 512px WebPs, until real paintings replace
  them. That tool writes every missing PNG, and since Round 677 that means every card; keep only the cards you added.
- Tests: `tests/hybrid-cards.test.cjs` (costs, refusal, each effect, the pool, End turn) and `tests/hybrid-card-face.cjs`.
  `card-variety` now counts 65 world reward cards. card-art, card-mechanics, battle-chips, ui-clarity, world-mechanics,
  aether-deck, side-unlock, quests, chest-popup, loot-art, difficulty-lab and expansion pass.

## Round 679: the old Chronospire generator retired; a calmer road; no tilted gardens

Owner: "retire the old chrono generator", "calmer road texture as well", then "the angled gardens/parks are also no good,
lets go back to the other style".

- **Old generator out.** The Chronospire has played on the shared generator (theme `clockwork`) since Round 673; its first
  generator (Round 377-385) stayed behind a switch. Gone now:
  - `GEN_CHRONO_LIVE` and `GEN_THEMES.chronospire`;
  - its scenery tables (`CHRONO_BUILDINGS`, `CHRONO_DISTRICTS`, `CHRONO_LANDMARKS`, ...);
  - its own room plans, walk mask and squares table (`chronoPlan`, `chronoWalk`, `chronoRoomOf`);
  - every fallback to it in the painter, the Map tile, `map-terrain.js`, `room-preload.js`, `boss-doors.js` (the 100px door
    stub) and `tile-worlds.js`.
  - `GEN` now defaults to the city's theme.
  - Its art (`assets/environment/chronospire/gen/`) is in `unused assets/`; `tools/prepare_chrono_gen.py` and
    `tests/chrono-gen.test.cjs` are removed.
  - Kept: the Chronospire's room map (`chronoGraph`, `chronoApplyGraph`, `chronoEnsure`, the save migration), its locks, and
    the shared engine (`chronoRoomPlan`, `chronoRoomProps`, `paintChronoRoom`, `chronoMapTile`).
- **Calmer road.** The brass-and-slate checkerboard (`surfaces/road/brass-plates`) keeps its plates and rivets, but the brass
  ones are a dark bronze near the slate's brightness (`tools/calm_texture.py src 1 1.35 out`). The loud original is
  `unused assets/environment/chronospire-gen/surfaces/road/brass-plates-loud.webp`. The theme's art version is now `679`.
- **No tilted gardens.** The Chronospire's eight garden pictures (`parkpic-*`, Round 669) are no longer placed. Those lots
  are the generated parks again (violet gravel, crystal rim, copper and amber trees). The pictures are in `unused assets/`.
- Tests: `chrono-art` no longer expects garden pictures; `playtest-walk` checks doors with `genPlan`.
  `SEED=9 playtest-walk chronospire`: 54 rooms, no problems, no page errors. All 48 suites that touch the Chronospire pass.

## Round 678: seal-piece paintings, one icon per talent, creature sheets as WebP

Owner, after the Round 677 art review: "do all 4" (then, of the card redraws: "Oh no I like those they are fine card images",
so the old card paintings stay as they are).

- **Seal pieces** (the Sun-Seal Shard, Compass Needle, Tide Key Fragment, Gear Cog and Hour Hand a sealed boss door's quest
  sends you after) showed as emoji on the map; each now has its own painting (Canva, private), `assets/items/poi/pieces/<art>.webp`
  (`BOSS_DOOR_LOCKS` pieces carry `art`, and a `poiArt` wrapper in `assets/boss-doors.js` draws it). Canva painted the asked-for
  flat green as soft greens and a teal, which `tools/key_object.py` misses, so `tools/key_flat_bg.py` keys a picture by distance
  from its own border colour. Originals in `assets/items/poi/pieces/src/`. `tests/boss-doors.test.cjs` checks all five.
- **Talent icons**: the 51 talents shared seven pictures. 37 now have their own icon (Canva, 200px, the old icons' bronze-frame
  style; offence red-orange, control violet-cyan, defence teal-gold), `assets/talents/icons/<id>.webp`, listed in `TALENT_ICONS`
  (`assets/talent-matrix.js`, a `talentArt` wrapper); the other 14 keep their shared picture until theirs is drawn (Canva's credit
  cooldown stopped the batch). `tests/talent-icons.test.cjs` keeps the list and the files in step.
- **Creature sheets** load as WebP copies (quality 90, transparency exact): the 89 sheets the game loads went from 68MB to 22MB.
  The PNGs stay the source every sprite tool and creature test reads; `python3 tools/sprite_webp.py` writes the copies (run it
  after adding or re-cutting a sheet) and `tests/sprite-webp.test.cjs` fails when one is missing or out of step.

## Round 677: every card's art loads as a small WebP

Owner: "go ahead and review the entire game for art that can be improved by you". The review's first fix: 17 cards
(Strike, Guard, Focus, Cleave, Riposte, Bastion, Mend, Spark, Shatter, Phoenix, Verdict, Glacial, Cinder, Venom, Gale,
Counter, Stormglass) still loaded their first paintings as 1024-2048px PNGs of 1-3MB each,
124MB for the four levels, where every refreshed card loads a 512px WebP of about 100KB. `tools/card_art_webp.py` writes each one's
WebP (one factor for both sides; the same picture, compared side by side at card size) and moves the originals, with the 124
card pictures the game no longer loaded, to `unused assets/cards/`. `cardArtPath` now always returns the WebP. The card art the game
loads went from 166MB to 45MB. `cards.js?v=round677`. `tests/card-art.test.cjs` runs `card_art_webp.py --check`.

## Round 676: helmets no longer look too wide from behind

Owner: "the back view of the helmet makes it look too wide on the character can you check that?"

- **Measured** on the hero sheet (helmet width over the head's own width, hair included, median over each row's nine frames):
  from the front the five world helms are 1.067 x the head and the Neon Visor 1.000 x; from behind they were 1.138 x and
  1.069 x. A helmet was about 7% wider from behind than from the front, and with no face or visor to break it up the back
  reads as a wide dome.
- **New `tools/helm_back_fit.py`:** it fits every helmet look's back row (the fourth) to its front's proportion. Each frame is
  scaled by one factor, both sides alike (never distorted), kept on its neck rim and centred where it was. A frame's factor goes
  back up if any part of the head under the old helmet would be left fully uncovered. All six helmets: 0.92-0.94. It reads
  from the original back rows kept in `tools/art-refresh/helm-back-fit/`, so it can be run again, and a helmet added later is
  fitted from its own overlay. It raises each look's art version (`look.json` "v") so browsers fetch the new picture, then
  rebuilds `assets/hero-wear-looks.js`.
- `--check` (run by `tests/helmets.test.cjs`) fails a helmet whose back is more than 3% wider over the head than its front.
  **Run `python3 tools/helm_back_fit.py` after adding a helmet look.**
- Tests: helmets, hero-wear, hero-walk, hero-wear-renderer; `tools/hero_look_add.py --check` passes.
