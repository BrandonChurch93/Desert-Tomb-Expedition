# Round 31 final: the extra inspection lamp

Branch `agent/keyroom-inspect-lamp-r31`, pushed `ecfab6694ecbf1c3f7f02cef6e4cf6a75c8d7ce4` (fix `3dd69e3b`, main `2d275ded` merged), on Round 30's `047993e7`. Proofs: `agent/keyroom-look-proofs-r31` `38b95c91791abc0f024e4b832863e50aad97d84e`, `proof/keyroom/round31/`.

MEASURED through real handlers, 0 GPU draws:
- Within a view: intentional. 22 stills ask for the stand-in at their own camera; torch unlit in its crate; one light.
- Transferred: `frame()` kept the request. After such a still every take frame held the stand-in 0.71 m from the eye beside the holder's flame: two lights.
- Same lamp after a camera set by hand, and after a mount taken off at the walker's eye.
- Fresh walk into holder use: never two.

Fix, `src/core/engine.ts` (outside my unit), 7 lines added, 1 removed: `frame()` ends the request unless mounted; the stand-in burns only at a staged camera. No strength or colour changed.

Old code fails 5 of 24; fixed 24 of 24. Stills, `hands.test`, the audit sequence, fresh walk: readings identical before and after.

Left, recorded: a view held while the walk runs unseen keeps its lamp; the mask/hand-mount gap.

Gates: typecheck 0; keyroom 46 of 46. `npm test` alone: exit 1, 688 of 689; `tools/still-fresh.test.mjs` timed out at 300 s, UNKNOWN on this change. My mistake: that run built `dist` and tried a capture; `dist` removed, not rerun. No build, dist-check, render.

Pixels only, UNKNOWN: how the second light drew.

`kit/04-LOOK.md` lines 47, 50, 64 used. S07's `keyroom.test` asks no stand-in: unchanged; target not reopened. Nothing installed.
