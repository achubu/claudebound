# Corrected gear handoff — November 29, 2026

**Follow-up recheck:** the armor corrections below still pass. Inherited source-base fringe was subsequently cleaned in the render base, with protected identity unchanged. Use [RECHECK.md](RECHECK.md) for the current base hash and final integration instructions; do not load the unprepared source PNG directly in-game.

All four findings in the earlier review have been addressed. The six overlays are ready for Claude's isolated integration test against the exact new base specified in the parent README. This is local art approval; no runtime integration or live publication occurred.

| Finding | Correction | Evidence |
| --- | --- | --- |
| Helmet swells/shifts while walking | Each independent direction is assembled once, then only translated by the pinned head delta | All nine cells have identical head-normalized RGBA per row; dimensions are front 54×59, left 54×64, right 52×59, back 52×58 |
| Detached helmet pixels | Connected head anatomy excludes stray source fragments; fitted outline retains one connected opaque item | Zero detached components across all 36 helmets at alpha >32, with diagonal connectivity included |
| Gloves ignore wrist rotation | Shells are transformed in wrist-local coordinates using the original elbow/wrist direction, then clipped to original palm regions | Both anatomical wrists reviewed in every visible pose; a synthetic cuff/knuckle color test follows a 155° wrist instead of staying upright |
| Numeric checks can pass missing gear | Coverage is recomputed from pinned base planes, palm matte and rig, with all six slots checked; gear contact neighborhoods inspect overlay alpha | A one-pixel-per-frame helmet is rejected; deleting a boot pixel while zeroing its exported mask is also rejected; 9,922 gear contact pixel samples checked |

The stricter independent requirements also exposed five missed shirt pixels and near-opaque belt-core alpha (252–254). Those pixels are now fully covered. Pants and boots remain byte-identical to their previous delivered overlays. The new base PNG remains byte-identical, with its protected original face/neck/finger pixels and positions unchanged. No Aetherlink is added.

Visual approval is now enforced: the normal validator fails if the overlay hashes differ from the inspected record or its status is unapproved. `--allow-unreviewed` is explicitly for art preparation and reports `handoff_ready: false`. Numeric validation alone no longer returns a successful handoff for changed art.

## Reproductions

```sh
python3 tools/art-refresh/wearable/cyber-set-v2/build_set.py /tmp/cyber-check
python3 tools/art-refresh/wearable/cyber-set-v2/validate.py /tmp/cyber-check
python3 -m unittest discover -s tools/art-refresh/wearable/cyber-set-v2 -p 'test_*.py'
python3 tools/art-refresh/wearable/cyber-set-v2/review/audit.py
python3 tools/art-refresh/wearable/cyber-set-v2/review/proofs.py
```

Nine regression tests pass. The default full validation checks all 64 equipment combinations for identity/foreground preservation, checks coverage on gear itself, and enforces visual approval. Every rebuilt PNG/GIF deliverable matches the delivered version. Light/dark [helmet proofs](after/helmet-motion.png), [both-wrist proofs](after/wrist-closeups.png), full-size row strips, all-frame 84px proofs and walking GIFs are provided.

Claude should use the updated overlays in this PR, follow the existing new-base compositing contract, and test equip/unequip and walk playback in-game. The historical before-proofs remain in this folder for comparison.
