# Whole-character recheck — November 29, 2026

The earlier helmet/glove/coverage fixes still pass. A fresh inspection of the complete character on a pale background found additional faint specks inherited from the underlying source head plane. Helmet-only connected-component checks could not see those pixels.

## Fix and preservation scope

`base_cleanup.py` derives a prepared render base from the pinned source. It clears 48 detached core pixels plus faint head fringe outside the connected body and its one-pixel antialiasing ring (14,663 eligible head-plane pixels in total). It cannot clear protected original identity pixels. Every protected face, neck and hand pixel and every opaque body pixel remain byte-identical; the source base file itself is untouched. One protected original facial-edge AA pixel is intentionally retained when the helm is absent. This is preservation of the original face, not a new stray from the armor.

The six corrected armor overlays remain byte-identical to the previous correction pass. Their manifests now bind them to the prepared render base. Only the base preparation, integration metadata, complete-character checks and derived previews change in this pass.

| File | SHA-256 | Use |
| --- | --- | --- |
| `layered-master/assembled-base/hero-underlayer.png` | `ce4669535fb2ac50cf56bb59fdde34181ff94accebf35f846aa67d9b5b8f2280` | Pinned source for anatomy and authoring |
| `cyber-set-v2/fitted/hero-base.png` | `c1b1dbc025480b4b4c4c5d16be8739f8e65657d9b65557fdc69c9d778ac1f813` | Prepared runtime/render character base for all equipment states |

## Graphics for Claude

Run `python3 tools/art-refresh/wearable/cyber-set-v2/base_cleanup.py /tmp/prepared-hero` to obtain the finished full PNG, four row PNGs, cleanup mask and checksum record. The normal `build_set.py` command also writes these to `fitted/`. The four prepared 2304×256 row PNGs are committed as usable graphics; the full 2304×1024 PNG is generated automatically without image generation or manual retouching. Load this prepared PNG in-game, including when nothing is equipped, and use the six existing corrected overlays in the documented order. There are no per-slot legacy cleanup patches.

## Verification

- Twelve regression tests pass, including preservation/round-trip of the cleaned base, rejection of an altered prepared base, and a faint stray added to a non-helmet overlay that is rejected in the full composite.
- Every one of 64 equipment combinations is checked across all 36 frames: 2,304 complete-character checks. No unprotected detached pixels remain at alpha >32; protected original facial AA is retained.
- Original face/neck/hand locks, body pixels and pose/frame positions are preserved. The front helmet remains 54×59 pixels across the walk; all four per-view registrations remain fixed.
- Gear coverage and 9,922 gear contact pixel samples still pass independently of the underlying base.
- Updated [neck closeups](after/neck-closeups.png), [head proofs](after/helmet-motion.png), [wrist proofs](after/wrist-closeups.png), full-frame strips, slot previews and walk loops have been reviewed locally.

This supersedes the earlier handoff's instruction to use the unprepared source base directly. Runtime code, runtime assets, uploaded maps, movement and round numbers have not been changed. Claude still owns integration and live-game testing.
