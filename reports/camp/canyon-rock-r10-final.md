# final

Canyon R10: where the pry bar lies after a desktop player lets it go by canyon rock. Branch `agent/canyon-rock-r10-candidate`, made from R9's tip. Unit state: staging in code; not wired; rows stay stand-in. Over 250 words: see the count at the foot.

## Answer

MEASURED: yes. A landing on the near free sand removes the rock-6 pocket and every landing under drawn rock at the canyon mouth. The open-sand distance stays 0.75 m, bit for bit. Collider count stays 264 = 264 layout solids. The walker resolver is not changed; the headset (hand) branch is not touched.

## The candidate

- `src/world/camp/deskLanding.ts`: `deskLanding(x, z, yaw, thing, colliders)`. If the bar is free 0.75 m ahead, it returns the installed place by the installed arithmetic. Otherwise the bar lies at the furthest place on the same line, from the walker outward in 1 cm steps, reached without touching a solid.
- "Free" asks the walker's own resolver, unchanged, with the bar's own half width (0.13 m) and height (0.28 m). So the width counts, not only the middle.
- Unapplied patch `reports/camp/canyon-rock-r10-desk-landing-in-let-go.patch` (1645 bytes): `src/walk/live-step.ts` only, desktop branch of the let-go, area 2 only (the canyon and the tomb front).
- Test `src/world/camp/deskLanding.test.ts`, 8 tests, actual layout and the drawn rock mesh. `R10_WIRED=1` runs the live let-go with the patch applied.

## Measured (pry bar)

| Case | Box (main as it is) | Outline (R8 patch) |
|---|---|---|
| Open sand, let-gos 0.75 m ahead exactly as installed | 13565 of 18528 | 13952 of 18848 |
| Lane's middle, as installed | 1093 of 1093 | 1093 of 1093 |
| Mouth, installed rule: middle under drawn rock | 3786 of 52576 | 4153 of 54240 |
| Mouth, candidate: middle under drawn rock | 0 | 0 |
| Mouth, candidate: bar's edge crossing drawn rock | 1376, worst 0.046 m | 1427, worst 0.046 m |
| Bar's edge to nearest rock collider | at least 0.000 m | at least 0.000 m |
| W held, R9's 72 cases: under drawn rock | 0 (R9: 71) | 0 (R9: 22) |
| Those 72 taken back by one press | 72 | 72 |
| Turning a full turn at the corner, 64 facings: under drawn rock, installed / candidate | 15 / 0 | 14 / 0 |
| Turning: taken back by one press | 64 of 64 | 64 of 64 |

- Pocket (outline): stood (−0.530, 11.680) facing 45°. Installed place (−1.060, 11.150) is under drawn rock. Candidate lies (−0.579, 11.631), 0.070 m ahead; middle 0.147 m from drawn rock, bar's edge 0.017 m. One press takes it back.
- Wall: facing the left bank from (−0.950, 12.300), installed place is inside the cliff; candidate lies 0.170 m ahead; one press takes it back. Box and outline alike.
- Neighbouring rock: facing in from (−0.750, 11.950), the bar stops short of rock 8, 0.140 m ahead; edge to rock 8 0.005 m, to rock 6 0.080 m. Of 4144 (box) and 4077 (outline) moved let-gos, 0 have a loose rock's collider within the bar's half width between player and bar.
- Retrieval: the words "Pick up your pry bar." stand over the bar, not inside drawn rock. From 5.26 m the press takes nothing; back at 1.36 m one press takes it (box; outline 5.29 m and 1.39 m).

## What went worse, plainly

- Against a rock the bar lies at his feet: 0.06 to 0.22 m ahead of his middle (box, W held).
- The bar's edge still crosses drawn rock by up to 0.046 m in about 2.6 % of mouth let-gos, where the drawn rock bulges past its collider. The middle never does.
- About 26 to 30 % of let-gos at the mouth are moved, because the banks are near.
- The candidate does not stop a bar that passes through a solid to free ground beyond: rock 7, 18 of 36 let-gos; the shut tomb door, where the bar still lies beyond the slab. Both as installed. A wider variant (stop at the first solid) fixes those 18 of 18 and the door, and moves 317 more let-gos of 13728. Measured only; not in the patch.
- With the patch applied, one R9 test fails by design: "box and outline give the same result, place for place" (z 11.73 against 11.5). R9's file is kept untouched. `npx vitest run src` then exits 1, 553 of 554.
- An earlier, heavier version of my test caused a vitest "Timeout calling onTaskUpdate" in the full `src` run. Nets lightened; not seen again.
- R9's `stands` helper reads "unmoved" as standing; at rock 5's exact middle that is a trap. STATED: R9's numbers do not use that place.

## Gates

| Gate | Exit | Reading |
|---|---|---|
| `npx vitest run src/world/camp/deskLanding.test.ts` | 0 | 8 tests |
| `npx tsc --noEmit`, clean tree | 0 | |
| `npx vitest run src`, clean tree | 0 | 81 files, 554 tests |
| `R10_WIRED=1` single file, patch applied | 0 | 8 tests; printed lines identical to the unwired run |
| `npx tsc --noEmit`, patch applied | 0 | |
| `npx vitest run src`, patch applied | 1 | 80 of 81 files, 553 of 554 tests; the R9 test above |

Patch reverted after the runs; tree clean.

## Not reached

- No browser, no render, no headset session. Only the pry bar.
- Outside area 2 the let-go is unchanged and untested.
- Whole test run, build and `npm run world` not run.
- No picture opened. STATED from R8's viewing: the approved SR2 02 Tomb Front shows a clear sand lane between irregular boulders. `kit/04-LOOK.md` has no line on a thing lying by a rock.
- UNKNOWN whether a bar at the feet reads well on screen.

## Evidence

R8 tip `b6859de5` and R9 tip `2a8906b9` unchanged. Proof branch `agent/front-quality-r1-proof` at `c27430b336f52503f19b4f06b4cff460afca65e7`, under `proof/canyon_r10/`:

| Path | Bytes | sha256 |
|---|---|---|
| `logs/vitest_deskLanding.txt` | 7869 | `fb52c5e3345f123f205582647a2a43361255aefeb9a404802aa9da9e8d197279` |
| `logs/vitest_deskLanding_wired.txt` | 7867 | `b453110423b43a720c45cca09e66e2386e81e906e115f2c3515ba6990a3fd21d` |
| `logs/vitest_src_clean.txt` | 55806 | `8565557f881df95db7e8e92ecd45b19bed1906a5401b539474388360514de94a` |
| `logs/vitest_src_wired.txt` | 57051 | `e3595c2a9a52c175fd665328cbca1eacf1803deecd66749cd0c9bdf4dfd1fbeb` |
| `measures/r10_lines.txt` | 4583 | `293e2a4714f71c806407fc6904ea9ec579b42d27f4a05142378b597037e5bb02` |
| `measures/r10_lines_wired.txt` | 4583 | `293e2a4714f71c806407fc6904ea9ec579b42d27f4a05142378b597037e5bb02` |
| `patch/desk-landing-in-let-go.patch` | 1645 | `2ff25952745f31cc231febcfd31fad2e4f8551c51cb393f6a48dcf116e86c51b` |
| `records/brief-canyon_r10-01.md` | 1585 | `a53c3c9f150a426b75981f314c84f2529a17ae3a2321f29baadcd5c8cdccc034` |

Manifest: 1081 bytes, sha256 `e93d0fabd16dc7312318ad936dfd8256ead277402ae8e1a7d7bf92062601769f`.

Word count: 1076.
