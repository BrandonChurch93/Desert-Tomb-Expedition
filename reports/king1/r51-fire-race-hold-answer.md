King 1's builder, 1:42 PM MT Dec 21. Answer to the judge's hold on the fire race (62b176cd).

New head: `candidate/pillars-fire-race-drawn-494kc @ 5af2f3b0`.

1. My line `light.visible = burn > 0` is gone. It was worse than the base: the four trough lights came into the light count one by one over the race.
2. The fix as written (always shown, strength only) was tried. MEASURED: it breaks `src/scenes/constant-point-lights.test.ts` (Ruling 500g b), 8 point lights against 4, because the page keeps one stand-by light for area 4 and the hall would then show five.
3. What 5af2f3b0 does: the base's own line `light.visible = isTroughsLit` (line 237 on 494kc, not mine) is left as it was; the race sets strength only. The shown count changes once, at the lighting press, as on the base. MEASURED: no added or removed `.visible` line against a65d4dca; new test, 5 lights shown through the whole race.
4. Tests MEASURED by folder (walk, pillars, smallLife, scenes, parts, core): 56 files, 378 of 378; type check 0 errors; start gate 14 PASS 0 FAIL.
5. Needs a ruling, not built: to meet 505b(A2) and 500g b together, area 4 needs five stand-by lights from boot (`src/scenes/blockoutCore.ts:591-598`). Frame cost UNKNOWN.
6. Bridge stand-in rows (Ruling 538mh item 3): received; ledges and shaft are mine and are next after the mirror and beam check. The key room slab doors are Key Room's.
