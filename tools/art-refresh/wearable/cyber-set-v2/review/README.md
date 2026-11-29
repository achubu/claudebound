# Review of the first cyber set — November 29, 2026

**Resolved in the correction pass:** the findings below describe the earlier commit. Current artwork and checks are covered by [CORRECTIONS.md](CORRECTIONS.md), with new [helmet](after/helmet-motion.png) and [wrist](after/wrist-closeups.png) proofs. `audit.py` now verifies the corrections and rejects the historical missing-helmet reproduction.

Reviewed commit `bc1a43c9f56b5e305ab823e2a6ca9d67e950ca6d`, PR #365. **Hold integration pending art corrections.** The earlier finished-art statement was too strong. This review changes documentation and adds evidence only; it does not fix the overlays or change runtime files.

## Findings, in priority order

1. **Helmet size and horizontal alignment change during walking.** `build_set.py` lines 175–181 measure a fresh bounding box from the head plane in every frame, then resize the same helmet to that box. The front-row target widths are **54, 58, 57, 69, 70, 71, 69, 54, 64 pixels**. Height stays 59; this is horizontal deformation, not head bob. The head-normalized left anchor also moves from 106 in idle to 97 in frame 5. The left-facing target widths vary 53–62 pixels. The result visibly swells and shifts sideways through the walk. Use a stable direction-specific source transform, translated by `head_delta`, with an independently cleaned coverage mask. [Head-motion-normalized proof](helmet-pulse.png).

2. **The numerical checks cannot establish that the helmet or armor joins fit.** `validate.py` lines 38 and 42–54 inspect the fully composed character, with the opaque base still underneath. The base can satisfy those assertions when gear pixels are missing. Lines 26–28 check only pants/boots/shirt against masks written by the same builder; there is no independent helmet coverage test. In an isolated copied fixture, replacing the helmet with **one opaque pixel per frame** still returns all **64 combinations**, **504 joint samples**, and `uncovered_underlayer_pixels: 0`. The visual hash guard correctly changes to pending, so this is not a claim it silently grants visual approval. It demonstrates that the successful numerical counts do not prove complete head coverage or proper armor seams. Add independent per-slot coverage/contact tests; joint checks should inspect the relevant gear layers, not just base alpha. Treat visual-review status as a release gate, not merely informational JSON.

3. **Glove art is not registered to wrist rotation.** `build_set.py` lines 163–170 resize each shell into an axis-aligned palm bounding box. The elbow/wrist axis is used only to derive a missing palm mask; it does not transform the glove texture. For example, the near left-view wrist direction changes from 94.5° in idle to 157.6° in frame 8, while the texture is still placed upright in its new rectangle. Cuff/knuckle details stretch and change placement as the wrist swings; the right-view frame 4 also shows a displaced-looking opening near the cuff. Use wrist/knuckle attachment points and the arm angle to place the shell before clipping to the preserved original palm/finger mask. The generated palm-facing atlas cell is currently unused. [Enlarged glove proof](glove-orientation.png).

4. **Detached opaque pixels remain around the helmet silhouette.** An 8-connected component check at alpha >32 finds **14 detached single pixels and two detached two-pixel components**. Examples in cell-local coordinates: front frame 3 `(96,67)` and `(154,67)`; front frame 4 `(100,68)`; front frame 5 `(97,68)`; left frame 2 `(138,23)`. The sampled single-pixel alpha is 255, so these are not just nearly transparent antialiasing. They appear as specks around the cheek/neck/head edges and can flicker on different backgrounds. Clean the source/coverage matte before fitting; do not simply delete pixels that are necessary to cover remaining base artifacts. Recheck over light and dark backgrounds.

## Checks that passed

- All four existing regression tests pass in the fresh checkout.
- Rebuilding from committed sources reproduced all **27 committed PNG/GIF deliverables** compared (the separately authored presentation preview is excluded from this build comparison).
- The existing original-face/neck and exposed-finger checks still pass. These findings do not show identity drift in the original protected features.
- Separate foot-depth inspection did not reproduce a rear-boot/foreground-leg overlap defect in the current set; that possible concern is not a finding.
- No live-game test was performed; Claude owns that integration.

## Recommended correction order

Fix helmet scale/registration and clean its matte first, then wrist-oriented gloves. Strengthen independent coverage and joint checks, rebuild all previews, and repeat every-frame visual review before handing the set over as finished. Existing item IDs and the exact new-base dependency remain as documented in the parent README.

Reproduce the measured helmet dimensions, detached-pixel counts and missing-helmet fixture with `python3 tools/art-refresh/wearable/cyber-set-v2/review/audit.py`. The mutation happens in a temporary copied fixture and never changes the delivered art.
