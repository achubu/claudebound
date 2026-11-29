# Production workflow comparison and implementation

This pipeline now applies documented Spine, Godot and Aseprite practices to the existing baked 36-frame format. It does not require migrating the live game to those applications or adding a skeletal runtime. Claude still owns integration. These are documented production patterns, not a claim that one universal industry standard exists.

## Practices and concrete changes

| Documented practice | Previous weakness | Implemented change |
| --- | --- | --- |
| Reuse animation with replaceable attachments on a shared rig | New gear required editing fixed filenames and scripts | `pipeline.py new/fit` accepts a versioned item manifest and one source atlas, reuses the existing rig and writes all 36 frames plus integration metadata |
| Keep attachments in bone/object coordinates | Upright glove textures and per-frame head bounding boxes distorted gear | Fixed per-view helmets, wrist-local glove mapping, immutable original-reference contact constraints and named anatomical arm sockets |
| Keep slot draw order separate from body animation | Integration depended on informal instructions | `frames.json` exports all fixed 256×256 frame rectangles, eight walk loops, timing, sockets, grid/base/profile hashes and explicit slot order |
| Record source regions/pivot conventions and automate sprite-sheet export | Color-key cleanup could delete red/gold gear; crop decisions were implicit | New imports use alpha-only cropping, preserve all colors and disconnected source details, and record exact source rectangles plus top-centre pivot conventions. The calibrated fitting profile supplies the anatomical attachment transforms |
| Preserve an original reference and a setup pose | Identity checks were being treated as proof of full proportions | `proportions.py` compares every frame with the pinned original, saves visible garment cross-sections and original/base/equipped comparisons, and explicitly separates clothing silhouette from hidden anatomy |
| Keep deterministic, reviewable build artifacts | Repeated builds could overwrite work or leave stale previews | Candidate builds use a temporary directory and atomic promotion. Existing outputs are reused only when the input/profile fingerprint and every built artifact hash match; otherwise a new version is required |
| Separate technical validation from art approval | A numerical pass could be mistaken for finished art | New candidates always start unreviewed; `bundle` requires a matching explicit review. Current-set export also requires matching original-reference evidence. ZIP entries have fixed timestamps and checksums |

## Original-proportion findings

Original reference SHA-256: `5c0e6e4f834f317f193e33202700ae7dbb94e0570a5c2924d48c0a079400fb42`.

Protected original face/neck/hand pixels remain exact. The comparison found that opaque foot contact was up to four pixels lower than the original in 17 frames. `ground-reference.json` now records the original contact line for each frame. The base and foot/boot layers use the same ankle-hinged correction: the ankle and everything above it remain fixed, while the foot region reaches the original contact line. Complete-character validation checks the line for all 64 equipment combinations. Both prepared-base and equipped contact differences are now zero pixels.

The underlayer's shirt is visibly slimmer than the original loose polo. In the front idle comparison, the blue-cloth waist cross-section is 48 pixels in the original and 37 in the underlayer. The left idle comparison is 36 versus 28. This is a garment-silhouette measurement, not a hidden waist/bone measurement. Hair, shoes, pouch and wrist accessories were intentionally removed. The comparison therefore does **not** certify every original anatomical proportion or claim an identical clothing outline. The report and bundle carry that limitation explicitly. See [all-frame reports and images](review/proportions/proportions.json) and [idle comparison](review/proportions/idle-comparison.png).

## Add a gear variation without changing fitter code

Start with a transparent atlas matching the slot's source layout and viewing angles. Preserve the canonical part shapes and their proportions; an arbitrary isometric product picture cannot supply the missing side/sole views. The layouts are chest 1×4, pants 4×3, boots 4×4, belt 1×4, glove shells 2×2 and helmet 2×2. Use the existing source atlases as generation references. Each complete atlas is one source image, rather than 36 independently generated frames.

```sh
python3 tools/art-refresh/wearable/cyber-set-v2/pipeline.py new \
  --slot belt --atlas /tmp/new-belt.png --look new-belt \
  --items scarabBelt --out /tmp/new-belt-source
python3 tools/art-refresh/wearable/cyber-set-v2/pipeline.py fit \
  /tmp/new-belt-source/item.json --out /tmp/new-belt-v1
```

The result contains the candidate slot overlay/manifest, peer-slot fixture for combination testing, prepared base and row images, sources/slices, 36-frame/socket metadata and all-frame proofs. It is marked `handoff_ready: false` until reviewed. Original source and fitting-profile hashes are binding. A changed source, layout, rig or fitter cannot silently reuse a cached candidate.

After actually inspecting every pose, joint, background edge and reference comparison, record the review and export. `approve` records an explicit reviewer action; it cannot inspect the image on its own.

```sh
python3 tools/art-refresh/wearable/cyber-set-v2/pipeline.py approve \
  /tmp/new-belt-v1 --reviewed --note 'Reviewed all 36 poses, joints and reference comparisons'
python3 tools/art-refresh/wearable/cyber-set-v2/pipeline.py bundle \
  /tmp/new-belt-v1.zip --candidate /tmp/new-belt-v1
```

For the approved current set: `pipeline.py bundle /tmp/Cyber-Armor-Integration.zip`. The bundle contains the ready prepared base PNG, six overlays/manifests, frame/animation/socket metadata, validation, original-reference report, instructions and entry checksums. It does not alter the live game or publish assets.

## Sources

- [Spine skins](https://en.esotericsoftware.com/spine-skins): reuse animations with different attachments and mix skins.
- [Spine slots](https://en.esotericsoftware.com/spine-slots/): slots control attachment visibility and draw order separately from bones.
- [Godot cutout animation](https://docs.godotengine.org/en/stable/tutorials/animation/cutout_animation.html): reusable parts, pivots/deformation and selective cel animation for complex hands and feet. The current page notes that parts of its UI guidance may be outdated; this comparison uses the general technique, not version-specific menu instructions.
- [Aseprite slices](https://aseprite.org/docs/slices/): named bounds, pivots and JSON export.
- [Aseprite CLI](https://aseprite.org/docs/cli/): batch export of sprite sheets and metadata.

The fitting/profile, reference-audit and release-gate choices above are our implementation decisions based on these patterns. `frames.json` is Aseprite-style frame data with our socket extensions; it is not a native Spine skeleton export.

## Verification of the workflow

Twenty regression tests pass. A real existing belt atlas was registered, fitted into a complete candidate, built again through the verified-cache path, visually reviewed and exported as an integration fixture. Unreviewed export was rejected. Repeated current-set bundle exports produced identical bytes and every archived entry matched its checksum. Validation now reuses decoded PNG snapshots across all 64 combinations instead of decoding each sheet repeatedly. These tests verify the offline workflow; they are not live-game tests.

The tested authoring library versions are pinned in `requirements.txt`, and `build-environment.json` records the observed Python/image-compression toolchain. These are offline art dependencies, not additions to the live game.
