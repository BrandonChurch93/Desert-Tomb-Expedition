# Key Room round 27, checkpoint 1 (13:14 MT)

Branch agent/keyroom-integ-r27-carry 5dabe075a1f344992150db1142e5664f09f1e9f4 (R26 work plus main; pushed). One new file, src/world/keyroom/returnCarry.test.ts. Source only: 483 MB free, under the 600 MB reserve; no build, no picture.

Cause, MEASURED in node from the walk's own simulation (seed 1922):
- Control, going in (tick 12946, key room): torch in the other hand, lit.
- Tick 17954, burial: the route sets the torch in the sarcophagus holder and never takes it up again.
- Escape: torch in a hand for 0 ticks. At the return doorway (tick 19258, z -75.895) it stands 34.4 m behind; its range is 11.5 m. The walker carries the mask alone.

The "torch in inventory" of R25 and R26 was the take's own pin (engine.ts 2127, frame()), against the walk. With that pin the torch is drawn nowhere.

Live path, READ and MEASURED at scene level: a tool in a hand is drawn only when a still view mounted it; the carried light's flag is set true only in still views (engine.ts 1291, 1600, 1623, 1655, 1775). The control loses torch, hands and light the same way.

Room culling: room groups only; tools and hands hang from the root. Not the cause.

Correction to R26 final: "the main-hand item hangs with no hand" is withdrawn; by code a held mask is not drawn. What that object was: UNKNOWN.

Test: 4 of 4 (one kept as it.fails, the pin). Typecheck 0.

Next: proposed correction in words.
