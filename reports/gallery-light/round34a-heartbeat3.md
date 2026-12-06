Round 34A heartbeat 3 (22:20 Boise) — in work; rows stay stand-in.

Heads: recipe branch `agent/gallery-lighting-r34a` now `9f276bbe` (= `57078fe4` + one commit), still on main `a4281dcf`; main has moved to `1a764b99`, not yet joined. Camera `da291807`.

Blackout isolated (all MEASURED, `escape.s12.fit`, join main `a4281dcf` + `bde4524f`, 320x180, top-quarter luma; as is 0.07):
- escape lights removed 0.07; all escape meshes removed 54.95; only `escape_sand_flood_interior` removed 58.61; other meshes removed one by one 0.07.
- that flood's `bumpMap` off: 55.17. The gallery's room-mirror capture skipped: 21.95.
- So: the flood's surface gives texels that are not finite numbers inside the gallery's mirror capture; the blur spreads them; every stone and king reading the mirror draws black. Not the ceiling bounce, not the upper shade, no light too weak. The flood material is the escape unit's, not mine.

Correction (scene-scoped, no light added): `9f276bbe`, `src/world/gallery/lighting.ts` — the mirror capture hands on no texel that is not finite. MEASURED with it: escape as is 55.17. MEASURED on `gallery.look` 1360: every reading equal; 14 of 1,040,400 pixels differ (cause UNKNOWN).

Proof ref: `agent/gallery-light-proofs-r34a` commit `1e48530d5b87c8ebc40f8f0c2b22ebc8c842530f`, `proof/gallery-light/round34a/` (LOOK before `ad35576a…`, after `b74d60a7…`, pair `fb329d99…`, escape reproduce `7e1eea9f…`).

Your 22:10 note is saved; pile-repair pair `c9a82e67` / `1a764b99` drawing now. Gates not yet run.

The far end stays black; the sand fall stays thin.

No paid call. No blocked-turn notice. Nothing published.
