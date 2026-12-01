# Side-view hero and armor corrections for Claude

Ready for integration testing against main `90a760328a06d6500298ec89ddf08035766544dd` (the Dec 1 notes). The import inputs are in `handoff/`:

- `hero.png` and `hero-beltless.png`: **only row 1, column 4 changes**. It is a narrow passing pose: 63px foot span; planted shoe ends at y247, lifted shoe at y228. Every other cell is pixel-identical to the in-game sheet. The original first 140 pixel rows in the corrected cell, including face/hair/neck/torso, and the full device/hand rectangle remain pixel-identical.
- `gear/cyber-pants/overlay.png`: all five columns of rows 1 and 2 redone. Each leg uses one complete drawn hip-to-ankle source with a continuous cubic deformation, without thigh/shin rectangles or hard join planes. The curved pelvis shell stays consistent across poses and covers the default utility overhang on the normal hero as well as fitting the beltless hero. Front/back rows are pixel-identical to the previous delivery.
- `gear/cyber-boots/overlay.png`: all ten side-view cells refitted to actual shoe pigment and the existing dark sole. The raised left-column-2 boot sits on the raised foot. No rectangular foot window becomes a delivered silhouette. Front/back rows are pixel-identical to the previous delivery.
- The other nine `gear/<look>/` folders contain the current accepted chest, belt, gloves and six helms, with the **current look names and item ids**. Their anchors did not move: retaining the exact upper body/arms/head makes the correct refit an identity transform. Those nine overlays retain their accepted pixels; the new column-4 outfit was checked with each of the six helms.

Every folder contains one 1280 × 1024 RGBA overlay and a one-line `{look,slot,items}` manifest. No cleaned/clear patches, default layers or underlayer. Source art and fitting masks are offline authoring concerns only.

## Checks performed

`handoff/validation.json` contains exact changed-cell lists and output SHA-256 values. All **11 actual `hero_look_add.py` imports said `added`**, and the final whole-fixture `--check` passed. Those commands ran on an isolated scratch copy with the current item definitions, registry and accepted looks; no runtime files in the working repository were modified.

Four regression tests cover the delivered scope, rejecting an edit in an accepted cell, rejecting the returned wide passing pose, and rejecting a boot shifted beside its foot. The boot placement checks distinguish brown shoe surfaces from thick dark soles. They supplement visual review and are not a claim of live game testing.

The ten side-view cells were reviewed at 256px and 84px with pants alone and boots alone on the normal hero, then with the whole outfit on the beltless hero. The proof files and walk GIFs are in `handoff/proofs/`. The before/after hero proof has the old row above and the corrected row below.

## Claude: import

1. Copy `handoff/hero.png` and `handoff/hero-beltless.png` into the in-game hero directory.
2. For each folder in `handoff/gear/`, run `python3 tools/hero_look_add.py <folder> --name <folder-name>`. The importer test log records the exact names/items.
3. Run `python3 tools/hero_look_add.py --check`, remove the temporary left-walk `HERO_WALK` stopgap, and run your movement/equip/unequip/save-load tests.

The PR makes no game-code, runtime-asset, movement, map or round-number changes. Claude owns integration, removal of the stopgap and live testing.

## Rebuild

```
python tools/art-refresh/wearable/side-view-corrections/build.py /tmp/side-view-corrections
python tools/art-refresh/wearable/side-view-corrections/verify.py /tmp/side-view-corrections
python -m unittest discover -s tools/art-refresh/wearable/side-view-corrections -p 'test_*.py'
```

The source main commit is pinned. The two approved passing-pose cells are in `sources/`; the complete already-drawn directional armor sources are the pinned `hero-four-step/sources/native-cyber/` images. Dependencies: Python, Pillow, NumPy and SciPy. The old strip/rectangle fitter is not used for the repaired side legs. Numeric checks do not replace reviewing a new art source at both sizes.
