# Key Room job 5, re-cut on King 1's head (Dec 21, 3:38 PM MT)

Branch `agent/keyroom-standin-rows-r41` @ `07745dbd`, cut from King 1's `candidate/bridge-stand-in-rows-494kc` @ `a85ee10e` (494lo). It replaces r38 @ `dcfad72b`. Proofs: `agent/keyroom-play-proofs-r34` @ `186a5129`, `job5/`.

Edits, Key Room only: `src/world/keyroom/index.ts` 1395–1398 (the pedestal pin drawn with the built iron maps) and the 5 tests in `src/world/keyroom/standinRows.test.ts`, which read King 1's `visibleStandInCount`. No edit to `src/parts/register.ts`.

MEASURED on this head, headless Chromium, walker placed in the room by state edit (inspection, not hand play):
- Fires out: 0 flagged meshes showing; 0 rows with `visibleStandInCount` above 0.
- Both wall torches lit: 1 flagged mesh showing, `keyroom_dust_motes`, which has no part row. The lit flames are the built ones; the code flames stay hidden. So under the counting rule the Key Room has 1 visible stand-in, not 0: the motes. That is item 4, next.
- Before the made models load: MEASURED by code, a player cannot reach the room. The Hall of Pillars far door holds him until the group is ready, and ready waits for the Key Room's made models (`src/scenes/blockoutCore.ts` 1305, 2947).

Gates green: typecheck; keyroom, bridge_keyroom and parts tests, 62; blockout 9; start gate; build; dist-check. Not run: walk and perform (no play code changed).

Not reached: the motes' part row and made version (item 4).
