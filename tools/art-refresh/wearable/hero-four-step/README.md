# Four-step hero handoff — Round 594 art contract

This folder follows the new instructions at the top of CHATGPT-NOTES.md, replacing the bald underlayer / default-layer approach. Only authoring art and tools change; Claude owns integration and live tests.

## Flat files for Claude

- `hero.png`: 1280×1024 RGBA, original blond hero with polo, khakis, brown shoes, utility belt/pouch, wristband and anatomical LEFT-arm Aetherlink.
- `hero-beltless.png`: the same actor, grid and poses; only the reviewed waist/pouch area differs. No belt, buckle, pouch or hanging keychain. Other pixels, heads and feet are identical.
- `down-walk.gif`, `left-walk.gif`, `right-walk.gif`, `up-walk.gif`: four-frame walk previews at 84px, 250ms/frame (one second per complete walk cycle).

Rows: down, left, right, up. Five 256px columns: idle, contact A, passing A, contact B, passing B. Ground line is y=247 in every cell. Original head/face/neck artwork is reused, with zero horizontal head motion and a two-pixel passing-pose bob. Left-facing limb art was corrected with image generation and registered to the original identity; directions were not mirrored. Other walking directions reuse registered original poses.

Choose `hero.png` when no belt item is worn; choose `hero-beltless.png` when one is worn. Draw equipped overlays in order pants → boots → shirt → belt → gloves → helmet. Each item is one `overlay.png` and a one-line `manifest.json`. Do not import the authoring/review files as runtime layers. No `cleaned.png`, clear patches, default layers or hidden actor are required by this handoff.

The reference main commit is cc515133aae1768ff89909a0348b6ee2d7f88ddc. Historical source art is pinned in `SOURCE-ART.json`; it remains reproducible if legacy runtime files are retired.

## Review and rebuild

The full-size row strips and 84px contact sheets are review artifacts. `validation.json` records grid, original head identity, ground line, source hand preservation and the absence of changes outside the belt-edit region. Numeric checks supplement visual review; they do not prove live integration or anatomical measurements hidden by clothing.

```
python tools/art-refresh/wearable/hero-four-step/build_hero.py /tmp/hero-four-step
python tools/art-refresh/wearable/hero-four-step/make_beltless.py /tmp/hero-four-step
python tools/art-refresh/wearable/hero-four-step/validate_base.py /tmp/hero-four-step
```

Python, Pillow, NumPy and SciPy are offline authoring dependencies. The generated source art uses the built-in image generator; the actual edited sources are in `sources/`. No CLI image API or external key was used. See PROMPTS.md for the prompts and edit sequence.

## Armor and helmets ready for Claude's integration test

`gear/` contains eleven fitted looks. Every look has exactly the runtime inputs `overlay.png` and a one-line `manifest.json`. Review PNGs beside them are not runtime inputs. There are no clear patches, cleaned sheets, default layers or alternate body layers.

| Folder | Slot | Item ids |
| --- | --- | --- |
| pants | pants | galeweavePants, mossweavePants |
| boots | boots | boots, cloudstepBoots |
| shirt | shirt | sunwovenShirt, timewornShirt |
| belt | belt | scarabBelt, stormglassBelt, hourglassBelt |
| gloves | gloves | ember, thornhideGloves, tempestGloves |
| neon-helm | helmet | neonVisor |
| sunforged | helmet | sunforgedHelm |
| galecrest | helmet | galecrestHelm |
| thornward | helmet | thornwardHelm |
| stormcaller | helmet | stormcallerHelm |
| chronoguard | helmet | chronoguardHelm |

The cyber chest includes its sleeves and collar. Trousers reach the shoe seam when boots are absent. The rear belt has its own plated/cyan detail. Gloves are short fingerless shells: the original distal fingers remain visible. All six helms cover the original hair and retain their own cheek/neck outlines. Every directional helmet is fitted once, then moves only with the same 2px head bob.

The updated beltless sheet also preserves the complete Aetherlink casing edge. A 26-pixel pouch sliver was removed from the historical left-idle hand ROI; it was leather beside the hand, not fingers. The corrected mask retains 9,280 original hand-matte pixels across the 16 original-limb cells. Four left-walk cells use the independently generated limb art, with the original head/face/neck reapplied.

Offline checks cover 20 poses per look, 120 helmet poses and all 64 cyber equip/unequip combinations on all 20 poses. `gear/validation.json` records the result. Full-resolution row strips, game-size walk GIFs, individual-slot proofs, helmet proofs and the combination sheet accompany the art. Review counts are not a claim that live integration has been tested.

Claude: take the **latest** hero pair in this PR, not the earlier beltless blob. Use the normal hero unless the belt slot is equipped; use the beltless hero when it is. Stack pants, boots, shirt, belt, gloves, helmet. The old 36-cell importer/checker does not validate this new five-column contract. Integration, browser checks, equip/unequip persistence and deployment remain yours. This PR changes only the authoring/handoff folder.

## Repeatable new-item preparation

Draw one transparent atlas with independent views. Uniform cells, generous empty margins, one part per cell, no labels or hero body. Use these layouts:

| Slot | Atlas rows × columns | Contents |
| --- | --- | --- |
| shirt or belt | 1 × 4 | down, left, right, up |
| helmet | 2 × 2 | down, left, right, up in reading order |
| gloves | 2 × 2 | down, up, left, right in reading order; short shell only |
| pants | 4 × 3 | rows down/left/right/up; pelvis, screen-left leg strip, screen-right leg strip |
| boots | 4 × 4 | rows down/left/right/up; four foot poses matching the included source atlas |

Keep the same source-part orientation and relative silhouette as the pinned examples. Pants strips run hip to ankle with the knee at 52% of source height. Boot source poses are the calibrated reference poses, not a generic walking strip. Each view is independently drawn; never mirror an asymmetric arm or device. The compiler automatically trims alpha, fits the shared pose landmarks, covers original clothes, protects hands/Aetherlink and exports the twenty cells. A visual check is still required for a newly drawn item, particularly at sleeves, knees, wrists, neck and ankles.

Example (offline, no runtime or asset writes):

```
python tools/art-refresh/wearable/hero-four-step/prepare_look.py /tmp/new-belt-atlas.png --slot belt --look new-belt --items newBeltId --output /tmp/new-belt
```

Only `/tmp/new-belt/overlay.png` and its manifest are needed for integration. The preview is for review. This compiles ordinary drawn source pixels; no runtime fitting engine is needed.

Rebuild the complete set and its proofs:

```
python tools/art-refresh/wearable/hero-four-step/fit_gear.py /tmp/flat-gear
python tools/art-refresh/wearable/hero-four-step/validate_gear.py /tmp/flat-gear
python tools/art-refresh/wearable/hero-four-step/review_gear.py /tmp/flat-gear
python -m unittest discover -s tools/art-refresh/wearable/hero-four-step -p 'test_*.py'
```
