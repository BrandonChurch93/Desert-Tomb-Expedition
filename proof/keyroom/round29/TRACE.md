# Key Room round 29: the real take-frame handler, headless (trace, text only)

Work branch `agent/keyroom-integ-r27-carry`, test commit `075cc33a`, head `1e5c610e8a1557eb1666361f453aabb5b1855e2f` (main `fd68798f` merged: `kit/PROGRESS.md` only). Tests only: no runtime code, camera, light, setting or reference changed. Branch-only code evidence, not visual proof: nothing was drawn, no build, no browser.

## Can the real handler run headlessly? Yes (MEASURED)
- `src/world/keyroom/takeFrameHandler.test.ts` builds the engine with its real constructor and runs the real `reset()`, `step()`, `drawLive()`, `loadTake('escape.walk')`, `frame(index)`, `still(view)`, `setHandsMounted()` and `stepBlockoutLive()` over the real `BlockoutScene`, in node.
- The exact boundary, the only things replaced: `Engine.init()` is not called (it asks the SDK's `World.create` for a WebGL2 canvas; its lines that need no GPU are done by hand), `engine.renderer` is a stand-in that draws nothing (0 draws asked of it), and `engine.sampler.draw()` makes no picture. At that place the test reads the scene, after the handler's own syncs, camera placement, carried-torch and hands sync, and the room culling the renderer would ask for.
- No browser and no new renderer were needed. The repository already tests the engine this way (`src/core/fitViews.test.ts`, `src/core/performer-prop-placement.test.ts`).
- The Round 28 test that matched the source text of `frame()` is removed; behaviour holds it now.
- The test has teeth (`red-old-pin.log`): with Round 27's six pin lines put back in the working tree only, 6 of 10 tests fail; the file was restored byte for byte (sha256 equal) and never committed.

## Readings (MEASURED, `readings.txt`)
Normal film playback, fresh page, no mount:
- frame 0, after the lift (tick 18358): inventory torch `rides_at`, lit, `holder_sarcophagus`; mask `main_hand`. Hand mount: none, hands not drawn, nothing on a hand mount. Holder: the torch mesh drawn at the holder (0.00 m), 1.12 m from the eye, flame light on (10.00).
- frame 450, key room return (tick 19258, z -75.895): the mask alone in a hand; nothing mounted; torch at its holder, 34.40 m behind.
- Seven frames asked in a mixed order each leave the walk's own tools in the engine (copied, not shared); frame 0 reads the same again.

Before the lift (the take holds no such frame; the film's inward frames come from `step()` and `drawLive()`):
- key room going in (tick 15693, z -67.2): inventory lit torch `other_hand`. Actual: no mount, no hands, torch mesh not drawn, flame light off, stand-in light off. The inventory and the hand mount disagree here (the hands worker's path; recorded, not fixed).
- the tick before the lift (20995): torch lit in `holder_sarcophagus`, both hands free, mesh drawn at the holder.

## Disagreements recorded as they stand (not fixed: runtime code is closed this round)
1. The mask: inventory `main_hand` through the whole take; the mask mesh is drawn in no hand, and no hands are drawn.
2. The holder torch's flame light depends on what the page drew before. On the walked page it is hidden (intensity 10.03, light not visible) before the lift, at the lift and in frame 0 of the take; on a fresh page it is on. Cause (STATED from the code): `syncCarriedTorchAndHands` hides the flame light whenever the torch is neither mounted nor in a world holder, and nothing shows it again when the torch is set in a holder (`torchAsset.update` sets the intensity only). A camp drawing or `still('keyroom.test')` before the frame does the same.
   - This dependence is new with the Round 28 candidate: with the old pin a fresh page's frame 0 had the flame light off too (MEASURED in `red-old-pin.log`, the assertion at line 317). It touches the frames whose eye is within 11.5 m of the holder: snapshots 18358 to 18725, frames 0 to 183.
   - So Round 28's sentence "368 snapshots gain the torch and its flame light" holds for the mesh always, and for the light only on a page that drew nothing else before.
   - `tools/determinism.mjs` and `tools/stress.mjs` open a page, load the take and ask frames only (STATED from reading them), so their pages read "on" throughout.
3. An inspection still earlier on the page leaks into later take frames: `still('gallery.look')` (and `burial.mask.close`) leaves the stand-in carried light burning at the eye; `still('hands.test')` leaves the hands mount, and the frame then keeps the torch in the hand until `setHandsMounted(false)`. Both existed before Round 28 (STATED: `frame()` never cleared them).
4. The known edge: after frame 450, `setHandsMounted(true)` and one live tick: inventory torch `rides_at` in `holder_sarcophagus`; the torch mesh is a child of the left hand's mount, drawn, 110.92 m from the eye and 144.09 m from the holder (the holder's world numbers set inside the mount).

## Deliberate inspection, held apart
- `setHandsMounted(true)`, frame 0: inventory torch `other_hand`, lit, no holder; torch and pry bar meshes on the hand mounts, hands drawn, torch 0.67 m from the eye, flame light on (15.15).
- `setHandsMounted(false)`, frame 0: the reading equals the one before the mount, field for field.

## The kit
- `kit/04-LOOK.md`, 3. The light: "One flame, carried in the hand or set in an iron holder, and it lights from where it is." Items 2 and the inward reading fall short of this row in the engine as it stands. S07 (the heights in the key room) was not reopened: no picture was made to set beside it.

## A follow-up, proposed only (runtime; not done)
- Show the flame light when the lit torch stands in a world holder, and clear the stand-in carried light in `frame()` unless a mount is on. Each is a few lines in `src/core/engine.ts`; the tests above name the present readings and would be turned with them.

## Gates
- Typecheck exit 0 at the head. `npx vitest run src/world/keyroom`: 4 files, 32 of 32. Not run, by the brief: build, dist-check, the full suite, any render.
