# First cyber armor set for the layered hero

**Recheck update — November 29:** the armor fixes hold. A whole-character check also found faint detached head/neck fringe inherited from the source base. Render-base preparation now removes only unprotected off-body head fringe. Claude must use the generated `fitted/hero-base.png` for every equipment state, including no gear. See [the recheck and exact base contract](review/RECHECK.md). Live testing is still outstanding.

Finished six-slot art handoff, fitted to the new bald/barefoot, accessory-free hero in PR #364. This is a separate refit, not certification of the old runtime overlays. Codex owns this art; Claude owns adapting equipment integration and testing the game. No runtime game code, assets or rounds are changed here.

The pinned source base is `../layered-master/assembled-base/hero-underlayer.png`, SHA-256 `ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280`. The **runtime/render base** is generated as `fitted/hero-base.png`, SHA-256 `ce827c98945cea40762e4d17863ba8c8f936e471d78a60d8bf59ffeb487a0480`. Preparation clears detached unprotected head fringe while retaining every protected original face/neck/hand pixel. The source PNG itself is unchanged. Every overlay is 2304×1024 RGBA: down, left, right, up; idle plus eight walk frames in nine 256px cells per row. Opposite profiles are independent views. Use the prepared render base, not the legacy actor.

## Deliverables for Claude

| Slot | Finished overlay | Item IDs using this first visual |
| --- | --- | --- |
| pants | `fitted/pants/overlay.png` | `galeweavePants`, `mossweavePants` |
| boots | `fitted/boots/overlay.png` | `boots`, `cloudstepBoots` |
| shirt | `fitted/shirt/overlay.png` | `sunwovenShirt`, `timewornShirt` |
| belt | `fitted/belt/overlay.png` | `scarabBelt`, `stormglassBelt`, `hourglassBelt` |
| gloves | `fitted/gloves/overlay.png` | `ember`, `thornhideGloves`, `tempestGloves` |
| helmet | `fitted/helmet/overlay.png` | `neonVisor` |

These are six pieces of ONE visual set, not different art for every listed item ID. Five further world-specific helm designs are outside this first-set handoff. Chest, pants, boots, belt and gloves use newly generated source atlases. The existing Neon Helm source is refitted to the new bald head; its cheek/chin guard keeps its own outline. There is no Aetherlink included: that will be an independent anatomical LEFT-arm item. Gloves have short cuffs and retain the original exposed fingers.

Each slot includes a manifest with the exact render-base hash, separate source-base hash and an 84px all-frame proof. Full-set 256px row strips, 84px with/without helm, individual-slot 256px idle proofs, and all four walking GIFs are in `fitted/`. Full-size combined sheets can be rebuilt locally rather than duplicated in git.

## Integration contract

1. Stage PR #364's source package in an isolated fixture, then run `build_set.py` below. Use the generated **`fitted/hero-base.png`** as the character texture for all equipment states. Its four final row PNGs (`fitted/base-down.png`, `base-left.png`, `base-right.png`, `base-up.png`) and SHA record (`base-cleanup.json`) are committed as finished graphics; the combined PNG is produced automatically. `python3 tools/art-refresh/wearable/cyber-set-v2/base_cleanup.py /tmp/hero-base` also produces it without rebuilding gear. Faces, neck, hands, body positions and movement order remain unchanged.
2. Composite only equipped overlays in this order: **pants → boots → shirt → belt → gloves → helmet**, over the prepared render base. Turn a slot off by omitting it; no per-item cleanup/default-clothing patch is required. Overlays already contain the per-frame foreground cuts for the original hands and arms. `compose.py` accepts the pinned source for authoring and automatically prepares it; a runtime compositor should load the already prepared PNG.
3. Do not apply any legacy `clear.png`, `cleaned.png`, default belt/pouch/device patch, alpha-template restriction or old base hash to this actor. They can restore old accessories or clip the new armor. Expanded armor silhouettes are deliberate; preserving the old actor alpha is not this new-base contract.
4. The existing `wearable_add.py` importer targets the old base. These manifests document the handoff but are **not** a claim that its current `--from` command imports the new base unchanged. Claude must adapt/select the base and remove legacy cleanup for this new integration. No runtime edits were made by Codex.
5. Test no gear, each slot, full set, equip/unequip in all four directions and the complete walk. Confirm the rendered texture has loaded, the grid is unchanged, hands pass in front of the waist, the neck remains attached, and the optional Aetherlink can later be inserted only on anatomical LEFT. Live/in-game validation remains Claude's responsibility.

The original face and neck pixels remain unchanged whenever the helmet is off. The helmet intentionally hides the face. All original hand pixels remain unchanged without gloves; with gloves, only the defined original-palm domain is painted. Exposed distal fingers are unchanged. No newly generated face, hand or fingers are accepted into the actor.

## Rebuild and inspect

From the repo root, Python with Pillow, NumPy and SciPy:

```sh
python3 tools/art-refresh/wearable/cyber-set-v2/build_set.py
python3 tools/art-refresh/wearable/cyber-set-v2/validate.py
python3 -m unittest discover -s tools/art-refresh/wearable/cyber-set-v2 -p 'test_*.py'
python3 tools/art-refresh/wearable/cyber-set-v2/compose.py /tmp/cyber-set.png
python3 tools/art-refresh/wearable/cyber-set-v2/compose.py /tmp/cyber-no-helm.png --slots pants boots shirt belt gloves
```

The compiler writes only art fixtures; it rejects output paths under runtime `assets/`. `compose.py` provides the simple equipment compositor for Claude to reproduce in the game's integration. Its authoring-side base preparation requires Pillow, NumPy and SciPy. Runtime integration only loads the prepared PNG and overlays. The full compiler shares the base's body deformation helpers and its pinned joint rig. `contract.py` derives coverage from the pinned base anatomy and original palm matte. Output coverage PNGs are diagnostic and are never trusted by the validator. The helmet uses a single fixed transform per independent view, translated only by head motion. Gloves are mapped in wrist-local coordinates before the original-palm cut.

## How to add the next gear art

Generate a small source atlas for the intended slot, with the same four views and atlas geometry as `sources/`. No 36-frame generation is necessary. Chest uses one 1×4 torso atlas; pants use one 4×3 hip/leg atlas (stored as four rows); boots use one 4×4 pose atlas (stored as four rows); belt uses one 1×4 atlas; gloves use one 2×2 shell atlas and original-palm masks; helm uses one 2×2 directional atlas. Existing source geometry is the reference for new generation.

Register the new source and hash deliberately in `source-art.json`, rebuild into a separate art folder, inspect every pose at 256/84, then run coverage and identity checks. Source changes require renewed fitting review. `VISUAL-REVIEW.json` pins the overlay hashes actually inspected and must have status `approved-for-integration-fixture`. The default validator fails on changed/unapproved art. During art preparation only, `validate.py --allow-unreviewed` runs numerical checks but reports `handoff_ready: false`; it cannot grant approval. Update the visual record only after looking at the changed art. This is a deterministic fitting workflow, not a promise arbitrary product-angle artwork can fit without registration. Limb gear follows the same hip/knee/ankle and shoulder/cuff anchors as the base; small edge extensions cover underclothing at the joints. Four independently drawn views prevent a left-only device from switching arms through mirroring.

## Validation scope

`fitted/validation.json` records 64 equipment combinations ×36 frames (2,304 complete-character checks), six independently derived coverage domains, 9,923 gear contact pixel samples, constant head-normalized helmet RGBA, zero detached helmet components, and exact protected face/neck/exposed-finger checks. Complete-character checks also reject unprotected detached pixels at alpha >32; original protected facial antialiasing is retained. These checks examine both the gear and the rendered character. Twenty regression tests cover missing helmets, altered output masks, helmet drift, detached pixels, protected features, wrist-oriented texture, visual approval, protected base cleanup, a stray in the full composite, and the prepared base hash. Rebuilds reproduce the delivered PNG/GIF bytes. Visual review covers every full-set frame at 256/84, separate slots, helmets, both wrists and neck closeups. These checks do not replace Claude's integration/live tests.

## Production workflow and original reference

See [INDUSTRY-PIPELINE.md](INDUSTRY-PIPELINE.md) for the manifest-driven import/fit/review/bundle commands, alpha-only source slicing, fixed frame/socket exports, hash-verified cache, deterministic handoff bundles and original-proportion evidence. The prepared base also applies original-frame foot contact constraints; both base and boots have zero opaque ground-line drift. The underlayer shirt remains slimmer than the original loose polo, so the audit does not claim an exact original clothing silhouette or certify hidden anatomy.
