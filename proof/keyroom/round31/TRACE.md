# Round 31: the extra inspection lamp after a staged view, traced and guarded

Branch `agent/keyroom-inspect-lamp-r31`, pushed `ecfab6694ecbf1c3f7f02cef6e4cf6a75c8d7ce4` (the fix is
`3dd69e3b8a58a7644cfe7e39928480c226957429`; main `2d275ded` merged), on Round 30's `047993e7`. Node only: nothing
drawn, no build, no render, no capture. Every reading is MEASURED through the real Engine handlers (`still`,
`setDiagnostic`, `frame`, `step`, `stepBlockoutLive`, `drawLive`, `reset`, `setHandsMounted`, `setCamera`) with
0 GPU draws, unless marked. Raw readings: `probe-old.txt` (Round 30's engine), `probe-new.txt` (fixed),
`probe-old-new.diff`; the probe itself: `scripts/zzprobe31.test.ts.txt`.

## The two lights of the one torch

- The torch's own flame light (`torch_carried_light`, on the torch): in a holder as built (`#ffae54`, 16 m, 1.65);
  in a mounted hand the carried look of `config/look.json` (`#ff9838`, 11.5 m, 2).
- The stand-in light (`phase3_carried_torch_light`, in the scene, placed from the camera): the carried look, for
  views where no hand is drawn. `kit/04-LOOK.md` (the two stills of the look sample): "The walker's hands and tools
  are not drawn in them. The carried light is placed for each still at that still's own camera".

One page flag (`carriedTorchActive`) asks for a carried light; with a mount it is the torch's own light, without a
mount it was the stand-in, wherever the camera stood.

## Question: an intentional setting within the view, or a transfer into normal play?

Both, and they are separable.

**Within the view: intentional.** 22 stills ask for the stand-in at a camera set for them (T7): `gallery.look`,
`gallery.test`, `scorpion.test`, `scorpion.fit`, `burial.mask.close`, `burial.mummy.close`, the eleven king stills,
`mechanisms.keyroom`, `pillars.s04`, `treasury.s05`, `corridors.pillars`, `corridors.gallery`. In each the staged
state keeps the torch unlit in its crate at the camp, its own light is off, and the stand-in is the one light:
16.53 at the stills' tick 120, `#ff9838`, 11.5 m, decay 2, within 1.74 m of the eye. `hands.test` mounts the
torch: its own light with the carried look, stand-in off. The other stills ask for none.

**Out of the view: transferred, by three real ways.**

| way out of the inspection | Round 30's engine | fixed |
| --- | --- | --- |
| T2/T7 a still, then the film's `frame(i)` (the frame leaves the view's camera; it did not end the request) | stand-in burns 0.71 m from the walker's eye in every frame, beside the holder's flame: 2 lights. Frame 0: flame 1.04 m, stand-in 0.71 m from the eye. Frame 1768: the stand-in burns outside at z +28.9, the torch 139 m behind. All 22 stills, and `hands.test` once its mount is off | 1 light, the holder's flame; each frame equal to a cold page |
| T11 a still, a film frame, then a camera set by hand beside the holder | 2 lights, the flame 1.26 m and the stand-in 0.72 m from that camera; a cold page: 1 | 1; equal to a cold page |
| T8 a still earlier, `reset()`, then a mount asked for and taken off at the walker's own eye | the stand-in burns at the eye over a torch lying unlit in its crate; a cold page: none (the light was never made) | none; equal to a cold page |

**Not a way out (the view is not left): unchanged.**

- T1 the page with `view=gallery.look`, then the live loop (`stepBlockoutLive` + `drawLive`): the camera stays the
  view's; the walker moves unseen at the camp; the stand-in stays the view's light. Same before and after.
- T9 the stand-ins audit's own sequence (`tools/standins-audit-stop1.mjs`: a still, `setHandsMounted` off and on,
  `setCamera`): stand-in with hands off, the torch's own light with hands on, one light each time. Same before and
  after.
- T3 a still, then the walk by `step()` under the view (the page with `mode=autopilot`): the camera stays the
  view's. When the unseen torch is set in the door seal holder (tick 4508) or the sarcophagus holder (tick 20712)
  both lights are on, the flame 72.45 m and 39.02 m from the view's camera and the stand-in 0.77 m from it: further apart than both ranges together (27.5 m). Recorded as it stands
  in a test; not changed, so the view itself stays as asked.

## From a fresh walk into holder use (T6)

No stand-in is ever made. Lights for the torch: 0 in the crate, 0 carried unlit, 0 carried lit (the open
hand-mount issue; nothing is put on to cover it), 1 in the door seal holder (ticks 4388 to 5531), 0 carried again,
1 in the sarcophagus holder (from tick 20592). Never 2. The same walk after a still and a `reset()` reads alike.

## Fix (engine-fix.diff: `src/core/engine.ts`, 7 insertions, 1 deletion)

1. `frame()`: the film's own frame ends the request unless a deliberate hands mount is on, as `reset()` and the
   other views end it.
2. `syncCarriedTorchAndHands()`: the stand-in burns only at a staged camera (one set for a view or by hand). At
   the walker's own eye the one torch lights from where it is: a holder, or a mounted hand.

No strength, colour, range or decay is changed; no view, mount, camera, art or sound is touched.

## Evidence that the inspection and ordinary behaviour are intact

`probe-old-new.diff`: of 499 lines of readings the only lines that differ are the frames after a still (the flag,
the stand-in, the count 2 to 1), T8c (1 to 0), T11b (2 to 1), and the parked place of the stand-in while it is out.
Every reading taken inside a view, the audit sequence, the fresh walk and the hands inspection is identical.

Tests (`src/world/keyroom/takeFrameHandler.test.ts`, 24): old engine 5 fail, fixed 24 pass.
The 5: the three ways out above, and Round 29's and Round 30's two "recorded as it stands" records of this lamp,
which now assert it gone. The 19 that pass on both include: inside the views as asked (22 stills, 5 plain stills,
`hands.test`), the audit sequence, the fresh walk, and the T3 record.

## Left as it stands

- T3 above (a view held while the walk runs unseen).
- An unlit flame light keeps the colour, range and decay last written to it; they are written again whenever it
  is lit (Round 30), so nothing drawn depends on them. The comparisons leave them out while the light is out.
- T10: a mount asked for and taken off with the torch in a holder leaves the torch mesh at the world origin and
  its light out until the next live tick places it (1 tick). The family of Round 29's return-to-live edge.
- The mask and the carried torch that no hand shows (open; not masked).

## Through the handler, and what only pixels can say

Read: the request flag, the camera in use, inventory, mesh parent and place, each light's visibility, strength,
colour, range, decay and place, the count of lights burning for the torch, 0 GPU draws.
UNKNOWN without pixels: how much brighter and warmer the old film frames were drawn with the second light, and
whether any picture already made was drawn after a still on the same page.

## Gates

- Typecheck (`npx tsc --noEmit -p .`): exit 0, on the fix and again after merging main `2d275ded`.
- `src/world/keyroom`: 46 of 46; the two older engine-in-node tests: 5 of 5 (`vitest-keyroom.log`).
- `npm test` by itself, once (`npm-test.log`): exit 1; 100 of 101 files, 688 of 689 tests. The one:
  `tools/still-fresh.test.mjs` timed out at 300 s. It is a browser capture at the film tier; the run built `dist`
  (385 MB) and free disk fell to 0.1 GB while it ran. UNKNOWN whether it passes on this change: it made no
  picture. On Round 23's record the untouched test timed out at 300 s twice on this machine. What it draws (a still
  after other stills) reads identically before and after through the handlers (`probe-old-new.diff`). Not run
  again alone: the brief rules out a capture on the blocked machine, and the disk has no room for the build.
  `dist` is removed (470 MB free again). Running the whole suite here was my mistake: it builds and captures.
- Not run: clean build, dist-check, render, any capture of my own.
