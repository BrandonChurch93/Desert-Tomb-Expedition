Gallery R41A heartbeat 1, 07:53 Boise. In work; rows stay stand-in.

Head: agent/gallery-clock-r41a-work 68274d3b, from main f83ab78e (nothing else joined). Camera da291807. R40A branches untouched.

The fix (engine.ts +14 lines, blockout.ts +11, no scene step in play): ordinary play keeps the walk's own tick in seconds and hands it to the gallery unit alone. It is cleared by every reset, so by every still, and is not used while the clock is stepped or a session presents.

MEASURED, real app in ordinary play, rough 640x360, software rendering:
- LOOK eye: gallery time equals walk tick / 60 at 25 of 25 samples. Ten of eleven time programs move, all the gallery's; the eleventh, another room's, stays at 0. In the 40A trial all eleven moved.
- Frames withheld 6 s: tick and gallery time hold, then 4 ticks at release.
- Camp, walker's own eye: idle pictures 8 s apart differ by 0 pixels, as main (40A trial: 252 to 277).
- Scene-side regression, three tests, ran green.

STATED: no byte-exact ignored copy of Look Pick or 04-LOOK.md lay in my workspace; I made them from the tracked files, sha256 equal.

UNKNOWN yet: played page against fresh page (running), recorded and sought frames, film, escape, autopilot, walker inside the gallery, cost alone on the machine, headset.

Next: browser regression, then the controls.

No paid call. No blocked-turn notice. Nothing published.
