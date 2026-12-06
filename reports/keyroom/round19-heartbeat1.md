# Key room, round 19, heartbeat 1

Brief saved. Originals: S07 sha256 4e7c0154122c232e3361e5a06c20de399add2f492cb4e5c5cf517011d827afcb, `kit/04-LOOK.md` 5c907eba…c96d; both blobs equal main 48221df3's. The sheet is my branch's.

Gameplay film: the engine's own autopilot walks the whole route tick by tick; nothing set by hand; the cameras of `keyroom.fit` and `keyroom.test` stand as they are. Previews of four moments, both views, follow on the proof branch.

MEASURED by code, real walk (`reports/keyroom/round19-slab-travel.txt`):
- Ceiling slab: drawn underside equals the layout's at rest (-0.500), 0.7 m (-1.200), lowest legal state (0.750 m, -1.250), after a jam (held), after the set-back (-0.500). Drawn top stands 0.680 m over the layout's top. Lowest drawn tip hangs 0.096 m under the hit test's tip.
- Door slabs: drawn only up or shut (flip at progress 0.35, `src/scenes/blockout.ts` 1297) while the solid slides. Worst gap: entry 1.43 m, far 1.30 m.

Unreachable, and why:
- 0.7 m and the lowest legal state in the engine: its only gameplay driver jams 4.67 s after the key, at 0.175 m. The walk in code reaches both.
- S07's own state (key on the pedestal, slab down, way in open): the mechanism drops both slabs with the key. Both cameras stand in the entry slab's slot (fit 0.017 m before its face, test inside it).
- Gameplay light is the engine's `default`, not the test views' `dark`.

Next: door travel (unit side written; the caller's line lies outside my folder), wheel patina. Not reached: film stills, checks.
