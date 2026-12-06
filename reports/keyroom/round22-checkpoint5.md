# Key room look, round 22, checkpoint 5 (04:44 MT, Dec 6)

**The return, standing in the far doorway** (trial `3d2a114a` unchanged, walker z -70.088, eye 1.65 m, 2720x1530, MEASURED; the round's two renders):
- without the carried light `bf5c3a99…`, with it `9dfc6cee…`;
- from there the far doorway's own sides are out of the picture; what draws near-white is the dressed frame round the entry doorway, across the room;
- that frame, left side: median L 92.1 without the carried light, 92.4 with; right side 84.1 to 86.6, with 84.6 to 87.2. The wall beside it: 58.0 left, 38.7 right;
- so the carried light adds under 1 L there: it is not the cause. Which thing the frame is: UNKNOWN until I read it by ray (next).
- No baseline of this pose: two-render limit.

**Patch `4ee1d73d` gates** (own branch): typecheck 0 / clean build 0 / dist-check PASS / `npm test` running by itself.

**Costs** (`gallery.look`, film, 1280x720, four stills, one run each, MEASURED): baseline 83.4, 56.3, 55.1, 55.3 s; patch 83.9, 55.7, 55.5, 55.5 s; draws a still 8943 in both. The ordering itself: 0.95 microseconds a capture.
At that size the frames are baseline `0be7e354` four times, patch `1f2b02ae` four times; which pixels differ is UNKNOWN (frames not kept).

**Proofs** (ls-remote equal): `agent/keyroom-look-proofs-r22` `240230e403c7aa75824cf15252044eef68bb2d97`: both stills, side by sides unmarked, diagnostic frames and records.

**Not reached**: the frame's name; `npm test` result; the 1280 difference.
