# New assembled hero underlayer

Finished 36-frame artwork: [hero-underlayer.png](hero-underlayer.png). Four rows (down, left, right, up), nine 256px cells each (idle then eight walking frames), 2304×1024 RGBA. The new body is bald and barefoot, with no belt, pouch, watch or Aetherlink. Original facial features, retained finger pixels and neck attachments stay at their original coordinates.

## Validation completed before handoff

All 36 frames reviewed at 256px and 84px. The independent validator checked 1,827 centreline samples across sleeve, elbow, wrist and ankle joins, with zero missing samples. Separate eye/nose/mouth rectangles and the raw identity/neck/finger matte had zero original-RGBA differences. No cyan device-core pixels remained in the bare-arm region. Details: [validation.json](validation.json).

Precision scope: protected original features and positions are exact. The scalp/forehead/temples exposed by removing hair, accessory-covered wrist areas and body clothing are new art. This is not a claim every original face-skin pixel or every body silhouette is unchanged.

## Claude integration

This is a base replacement for an isolated integration fixture, not a wearable overlay. Runtime files, source actor assets, movement code and round numbers have not changed. Claude owns integration and live testing; Codex owns further art and gear refitting.

Legacy clear/default-cloth patches target the previous base and can bring old belt/pouch/device pixels back. They require deliberate refitting/calibration for this new actor. Existing armor is not certified to fit the changed body until reviewed. The Aetherlink remains an optional future layer on anatomical LEFT arm only. The original actor stays available in assets for fallback/comparison.

New torso and modular trouser source art are saved in ../sources/. The five earlier source atlases remain there too. They were generated with the built-in image tool and assembled on the original actor grid; generated faces/hands were not accepted as substitutes for protected original features.

The interrupted package is now recovered. The renderer rebuilds the delivered PNG byte-for-byte, and the eight committed planes also recompose it byte-for-byte without the original source actor. `rig.json`, identity locks, individual walk GIFs, `review-84.png`, and `layers/` are included. Runtime integration and current armor refitting remain separate work.

## Rebuild and verify

From the repository root (Pillow, NumPy, SciPy):

```
python3 tools/art-refresh/wearable/layered-master/fit_heads.py /tmp/hero-heads
python3 tools/art-refresh/wearable/layered-master/fit_feet.py /tmp/hero-heads /tmp/hero-feet
python3 tools/art-refresh/wearable/layered-master/assemble_actor.py /tmp/hero-heads /tmp/hero-feet /tmp/hero-rebuilt
python3 tools/art-refresh/wearable/layered-master/validate_assembly.py /tmp/hero-rebuilt /tmp/hero-heads
```

Both the full build and the standalone layer composition must produce SHA-256 `ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280`.

For just the packaged planes (Pillow and NumPy; no original hero file or source atlases):

```
python3 compose_layers.py . /tmp/recomposed.png
```

Create the portable archive from the repo with `python3 tools/art-refresh/wearable/layered-master/make_package.py /tmp/Hero-Underlayer-Package.zip`. The archive has fixed entry timestamps and a per-file size/SHA-256 manifest. Package creation verifies every entry.

The renderer exports per-frame anatomical arm L/R and hip/knee/ankle points in `rig.json`. Far arms are below hips/torso; near arms and hands are above. Sleeves overlap skin by 4.5 pixels. Continuous texture meshes carry arm and trouser-leg art through each bend. Gear can share those attachment points and overlap broadly. Symmetric leg pieces currently use screen-position tracks; asymmetric leg gear needs explicit anatomical assignment. Use the executable renderer/rig as authoritative; RENDERER-RECOVERY.json is the historical recovery record.

Original hero SHA-256: 5c0e6e4f834f317f193e33202700ae7dbb94e0570a5c2924d48c0a079400fb42

Finished PNG SHA-256: ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280
