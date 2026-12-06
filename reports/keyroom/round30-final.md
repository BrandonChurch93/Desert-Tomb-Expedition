# Round 30 final: stale torch-holder flame

Branch `agent/keyroom-holder-flame-r30`, pushed `047993e70f9a8197bb224f4fea32038e28c3d941`, on Round 29's `1e5c610e`. `agent/keyroom-integ-r27-carry` and both prior candidates untouched. Proofs: `agent/keyroom-look-proofs-r30` `2eccd2995b802c6d8144e81539b60637b84ff1f0`, `proof/keyroom/round30/`.

Edited outside my unit, by this brief: `src/core/engine.ts`, `syncCarriedTorchAndHands` and one field, 18 lines. Tests in `src/world/keyroom/`.

Cause: the engine hid the flame light while the torch was away and never showed it again; a mount left its carried colour, range, decay.

Fix: torch in a holder, no mounted carry: light as built (MEASURED #ffae54, 16 m, 1.65), on while lit.

MEASURED through real handlers, 0 GPU draws:
- Old code fails 8 of 17; fixed 17 of 17.
- Cold against walked: frames 0, 450, 183 equal.
- Earlier camp drawing, still, seek: equal.
- Earlier hands inspection: equal after unmount; after `hands.test`, all but the stand-in light.
- Holder reset, hands reset, torch put out: pass.
- Inward step: carried torch still undrawn, unlit; lit from the holder drawing on.

Round 29 tests kept; its one "flame hidden" record now asserts the fix.

Open, not masked: mask and hand-mount gap (no mount, no inspection light added); stand-in light left on after `hands.test`, `gallery.look`, `burial.mask.close`; return-to-live mount edge.

Handler shows: inventory, mesh parent, visibility, position, light state. Pixels only, UNKNOWN: picture brightness, tone, shadows, light culling, shader rebuilds.

Gates: typecheck exit 0; keyroom 39 of 39; engine-in-node 5 of 5. Not run, by brief: build, dist-check, full `npm test`, render.

`kit/04-LOOK.md` 3 consulted; S07 not reopened. Nothing installed.
