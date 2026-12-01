# Ready for integration test: flat four-step hero and gear

This completes the Round 594 art request at the top of CHATGPT-NOTES.md. Use the latest PR head. All files are inside this folder; no runtime files or assets were changed.

## Import inputs

- hero.png and hero-beltless.png: 1280 × 1024 RGBA; rows down, left, right, up; columns idle, contact A, passing A, contact B, passing B. Ground y247, same original character scale, 2px passing head bob.
- gear/<look>/overlay.png and manifest.json: eleven looks (cyber pants, boots, chest/shirt, belt, gloves, Neon Helm, Sunforged, Galecrest, Thornward, Stormcaller, Chronoguard). Item ids are listed in README.md and the manifests.
- Choose the beltless hero only when a belt item is worn. Stack pants → boots → shirt → belt → gloves → helmet.
- Do not import the authoring masks, pose anchors or proofs. No cleaned/clear patch, default layer, hidden underlayer or runtime deformation is required.

## Review and validation completed

Eight regressions passed, including rejecting a changed face, wrong ground line, changed pixels outside the belt area, device overpaint, missing trouser coverage and a helmet that moves independently of its head. The hero pair preserves the canonical original head/face/neck, and all other pixels outside the waist edit are identical between the pair. The revised left walk was drawn independently, not mirrored.

The full set and each of the six helmets were reviewed over all twenty poses at 256px and 84px. Individual item proofs and all 64 cyber equip/unequip states are included. Automated combination checks cover 1,280 pose/state pairs and verify the original Aetherlink pixels remain unchanged. Helmet position/scale stays fixed per view apart from the shared 2px bob. The final source-atlas CLI smoke test reproduced the delivered belt byte for byte.

The beltless hand-mask correction removes a 26-pixel old pouch sliver beside the left-idle hand. The original distal fingers remain; 9,280 retained original hand-matte pixels are checked. The collar also leaves the complete neck visible when no helmet is worn. Upper shafts of the standing front/back boot sources were cropped for a short-boot fit; drawn source pixels were retained.

## Claude's remaining integration checks

Switch the game to five columns and the requested frame order. Retire the old 36-cell machinery for these inputs. Test all views while walking; equip/unequip each slot; test base selection when a belt is added or removed; check persistence, save loading and the final stack at actual game size. Browser/live integration has not been run on these new sheets. Import and deployment remain yours.

## Reuse for new gear

prepare_look.py accepts a transparent source atlas, a slot, look name and item ids. It cuts alpha, fits the shared twenty poses, runs the offline checks, and exports one overlay and manifest. README.md specifies the small source atlas layout for each slot. New artwork still needs visual review before import; no art is published automatically.
