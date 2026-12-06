# Key room look, round 22, checkpoint 1 (03:37 MT, Dec 6)

Brief saved. Nothing merged; R21 branches stand.

**Checks first (MEASURED)**
- S07: `config/showcase.json` `keys.S07.sha256` = `4e7c0154…afcb`; the approved file and your attached copy both hash to it. Attached guide = `kit/04-LOOK.md` (`5c907eba…c96d`).
- Disk: 214 MB free at the start; 68 working copies of pictures already in git removed (207 MB); 410 MB free.

**Freshness test (MEASURED)**
A git-ignored copy of `tools/still-fresh.test.mjs` (same sessions, capture order, assertions) runs inside the whole suite in the real test's place and keeps every frame.
- Baseline `fd455a75`, suite run 1: FAILS without the doorway material. One pixel, x 91 y 21 of 128x72: fresh engine [35,10,3], reused [34,10,3]. The reused engine's three stills equal each other; a second still in the fresh engine equals its first. Two engines differ; view order does not matter.
- Baseline run 2 and trial `3d2a114a` run 1: all frames equal within the run.
- Trial frame against baseline frame: 9 scattered pixels, each one step of 255 lower, though `gallery.look` stands at z -71.277 looking toward z -81.217 and the doorway wall (z -70.2) is behind it.

So R21's "baseline 608 of 608" was one lucky run. Both builds fail at times; the trial also shifts last-digit values far from its wall. Cause UNKNOWN.

**Running**: trial suite run 2; then wall fire read on against off; then what differs between two engines, by code.

**Not reached**: cause; fix; return trip with the carried torch.
