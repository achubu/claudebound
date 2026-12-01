# Four-step hero handoff — Round 594 art contract

This folder follows the new instructions at the top of CHATGPT-NOTES.md, replacing the bald underlayer / default-layer approach. Only authoring art and tools change; Claude owns integration and live tests.

## Flat files for Claude

- `hero.png`: 1280×1024 RGBA, original blond hero with polo, khakis, brown shoes, utility belt/pouch, wristband and anatomical LEFT-arm Aetherlink.
- `hero-beltless.png`: the same actor, grid and poses; only the reviewed waist/pouch area differs. No belt, buckle, pouch or hanging keychain. Other pixels, heads and feet are identical.
- `down-walk.gif`, `left-walk.gif`, `right-walk.gif`, `up-walk.gif`: four-frame walk previews at 84px, 250ms/frame (one second per complete walk cycle).

Rows: down, left, right, up. Five 256px columns: idle, contact A, passing A, contact B, passing B. Ground line is y=247 in every cell. Original head/face/neck artwork is reused, with zero horizontal head motion and a two-pixel passing-pose bob. Left-facing limb art was corrected with image generation and registered to the original identity; directions were not mirrored. Other walking directions reuse registered original poses.

Choose `hero.png` when no belt item is worn; choose `hero-beltless.png` when one is worn. Draw equipped overlays in order pants → boots → shirt → belt → gloves → helmet. Each item will be one `overlay.png` and a one-line `manifest.json`. Do not import the authoring/review files as runtime layers. No `cleaned.png`, clear patches, default layers or hidden actor are required by this handoff.

The reference main commit is cc515133aae1768ff89909a0348b6ee2d7f88ddc. Historical source art is pinned in `SOURCE-ART.json`; it remains reproducible if legacy runtime files are retired.

## Review and rebuild

The full-size row strips and 84px contact sheets are review artifacts. `validation.json` records grid, original head identity, ground line, source hand preservation and the absence of changes outside the belt-edit region. Numeric checks supplement visual review; they do not prove live integration or anatomical measurements hidden by clothing.

```
python tools/art-refresh/wearable/hero-four-step/build_hero.py /tmp/hero-four-step
python tools/art-refresh/wearable/hero-four-step/make_beltless.py /tmp/hero-four-step
python tools/art-refresh/wearable/hero-four-step/validate_base.py /tmp/hero-four-step
```

Python, Pillow, NumPy and SciPy are offline authoring dependencies. The generated source art uses the built-in image generator; the actual edited sources are in `sources/`. No CLI image API or external key was used. See PROMPTS.md for the prompts and edit sequence.
