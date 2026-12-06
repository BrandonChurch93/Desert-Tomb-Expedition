Round 35A, final 1/4, in work: order of frames. Take escape.walk, rough, 640x360, blockout, capture page, seed 1922; frames 177, 360, 720; each state in six isolated processes (fresh three times, forward, backward, repeat); decoded RGB against the fresh draw of the same state.

MEASURED:
- Baseline, shared main 426fe304: 177 drawn after 720 and 360 differs in 50,037 pixels, up to 26/255. 360 gives four pictures in five draws: after 177, 37,702 pixels up to 33/255; the worst, 57,074 pixels up to 44/255. 720 equal in all five.
- Bounds-only, 6f9bc3c5: the same pictures as the baseline in all fifteen draws.
- Mirror plus bounds, 81abf164: 0 pixels differ in all fifteen draws.
- Complete, 540672f7: 0 pixels differ in all fifteen; pictures equal mirror plus bounds and the baseline's fresh draws (177 4350f647, 360 b2871a9c, 720 d13f5daf).
- 24 processes, no error, no off-origin request, every page ready first.

First changing subsystem, MEASURED earlier this round by switches on 48221df3: the room mirror's render target, kept from the first frame drawn. Second: the kings' light sum, read one frame late. Third: the escape debris' bounding spheres, kept from the first frame. Material normal: no non-finite value in the room capture at 177 or 360. Particles and frame sampling: no run points to them.

STATED from the code, not separated by a switch: a room retake flushes every king's light sum first, so on a capture page the kings' order has nothing left to change.

No paid call. No blocked-turn notice. Nothing published.
