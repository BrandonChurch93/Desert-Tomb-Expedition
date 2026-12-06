# Key Room round 29: final

Work branch `agent/keyroom-integ-r27-carry`, pushed `1e5c610e8a1557eb1666361f453aabb5b1855e2f` (remote equal). Tests only, no runtime change. Proofs, text: `agent/keyroom-look-proofs-r29` `52d10774df436dc873db4c6ecc9a0f2fd10ed563`, `proof/keyroom/round29/TRACE.md`.

Feasible (MEASURED): the real `frame()`, `step()`, `drawLive()`, `still()`, `setHandsMounted()` run in node, nothing drawn. Boundary replaced: `Engine.init()` (WebGL2 canvas), renderer, `sampler.draw()`. No browser. The source-text test is replaced by 10 behavioural tests; with the old pin put back (working tree only, restored) 6 fail.

Normal playback, fresh page (MEASURED):
- frame 0, after lift: torch lit in holder, mesh drawn there, flame light on; nothing on a hand mount
- frame 450, return: mask alone held; nothing mounted; torch 34.40 m behind.

Disagreements recorded, not fixed:
- inward (`step()`): inventory lit torch `other_hand`; engine mounts nothing, draws no torch, hands or light
- mask `main_hand`: drawn in no hand
- the holder torch's flame light is hidden if the page drew anything before (walked page: before lift, frame 0). New with the R28 candidate; frames 0 to 183. R28's "gain the flame light" holds on a fresh page only
- an earlier `gallery.look` still leaves the stand-in light on; `hands.test` its mount
- known edge: mount after a frame, one live tick: torch mesh on the hand mount, 110.92 m from the eye.

Inspection apart: mount on, torch in left hand; off, frame reads as before.

Gates: typecheck exit 0; keyroom tests 32 of 32. Not run, by brief: build, dist-check, full `npm test`, render.

Not reached: a picture. `kit/04-LOOK.md` 3 consulted; S07 not reopened.
