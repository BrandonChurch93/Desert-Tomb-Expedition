# final

Canyon R11: the desktop pry bar let-go in area 2, thrown through a solid or lying against drawn rock. Branch `agent/canyon-rock-r11-candidate`, made from R10's tip. Unit state: staging in code; not wired; nothing installed; rows stay stand-in. Over 250 words: see the count at the foot.

## Answer

MEASURED: both are closed at the places tested. The bar now stops short of the first solid on its way and lies on the near side with its whole width. Its edge crosses no drawn loose rock. A let-go with nothing in its way still lies 0.75 m ahead, bit for bit. Colliders 264 = 264; walker resolver, headset branch, light and art untouched.

## The candidate

- `src/world/camp/deskLanding.ts` (75 lines): the bar goes out along the line he faces in 1 cm steps. With its own bounds (half width 0.13 m, height 0.28 m) it may touch no solid on the way. Where it lies, its edge also keeps 0.06 m from the loose rocks.
- Why 0.06 m: MEASURED, the drawn loose rocks 1 to 8 stand out at most 0.0573 m past their solids (rock 3).
- Unapplied patch `reports/camp/canyon-rock-r11-desk-landing-in-let-go.patch` (1711 bytes): `src/walk/live-step.ts` only, desktop branch, area 2, pry bar only. R10's patch took any held thing; this one is narrower.
- Tests: `deskLanding.test.ts` (10 tests), `rockDrop.test.ts` (R9's, 8 tests).

## Measured

| Case | Installed rule | R10 | R11 |
|---|---|---|---|
| Rock 7, walking in, 216 let-gos: thrown through | 66 | 38 | 0 |
| Rock 7, walking out, 216 let-gos: thrown through | 66 | 38 | 0 |
| Shut tomb door, 91 let-gos: in or beyond the slab | 79 | not counted | 0 |
| Mouth (box), 6864 let-gos: bar's edge crossing drawn rock | 938 | 184, worst 0.045 m | 0 |
| Mouth (box): bar's middle under drawn rock | 482 | 0 | 0 |
| Court, rocks 1 to 4, 6944 let-gos: edge crossing drawn rock | 496 | not counted | 0 |
| A loose rock's solid in the bar's way, 9264 let-gos | not counted | 134 | 0 |

- Finite bounds: at rock 7 the bar's edge keeps at least 0.060 m from the solid, both ways. At the door its edge is at least 0.000 m from the slab's face. Least gap from the bar's edge to drawn rock: 0.014 m at the mouth, 0.029 m in the court.
- Unobstructed throws: 6403 of 9264 let-gos lie exactly as installed; 1040 of 1040 in the lane's middle. At rock 7, 79 and 85 let-gos facing away lie as installed. With the door open, 57 of 91 go through the doorway as installed.
- Retrieval: one press takes the bar back in 216 of 216 and 216 of 216 at rock 7, 91 of 91 at the door, 72 of 72 W-held cases, 64 of 64 turning at the corner. From 5.2 m the press takes nothing; back at 1.3 m it does.
- Outline (R8) list: the same results; its counts are in the measured lines.

## R9 coverage

R9's desktop-press test is kept and still strict as installed: 16 of 16 the same under box and outline. With R11's let-go on the tree a difference is allowed only when explained: same line, outline's bar further ahead, the box's cut-away corner in the way. MEASURED: 11 the same, 5 explained. The test reads which let-go is live from the let-go itself. R9's file is changed on this branch only; R9's tip is untouched.

## Regressions and residuals, plainly

- Pressed against a loose rock the bar lies under him: 0.00 to 0.16 m ahead of his middle. 307 of 6864 mouth let-gos lie nearer than 0.10 m. The words then stand at eye height over it. UNKNOWN how that reads on screen.
- 202 of 9264 let-gos that touch nothing at the bar's own width are shortened by the clearance alone, by up to 0.67 m.
- 1296 of 9264 that R10 already moved lie nearer him than in R10.
- The clearance is kept from loose rocks only, picked by name. Cliffs, walls, the door and the statues get the bar's own width; drawn cliff and statue against their solids not measured.
- R10 error found: its tomb door test stood the body at the canyon's floor height. It reported a stop at z 0.490; the live walker stops at z 0.540, on the socket ring. Corrected here.
- Net cut from 32 to 16 facings to keep the test file near 12 s.
- A clearance from every solid was tried first: about twice as many shortened let-gos (MEASURED in tries of this round; their logs were not kept).

## Gates

| Gate | Exit | Reading |
|---|---|---|
| `npx vitest run src/world/camp/deskLanding.test.ts` | 0 | 10 tests |
| `npx tsc --noEmit`, clean tree | 0 | |
| `npx vitest run src`, clean tree | 0 | 81 files, 556 tests |
| `R11_WIRED=1` single file, patch applied | 0 | 10 tests; lines identical to the unwired run |
| `rockDrop.test.ts`, patch applied | 0 | 8 tests |
| `npx tsc --noEmit`, patch applied | 0 | |
| `npx vitest run src`, patch applied | 0 | 81 files, 556 tests |

Patch reverted after the runs; tree clean. R10's one failing R9 test now holds.

## Not reached

- No browser, render or headset. Only the pry bar. Outside area 2 untested.
- Whole test run, build and `npm run world` not run.
- No picture opened. `kit/04-LOOK.md` items 12 and 13 (things held, floating words) are not changed by this.
- The court net uses the box list only, 20 cm apart.

## Evidence

R8 `b6859de5`, R9 `2a8906b9`, R10 `63dcdefe` tips unchanged; R10's proof kept. Proof branch `agent/front-quality-r1-proof` at `64f3c05cf0099b5e9bdc696bbdfb739fff725b02`, under `proof/canyon_r11/`:

| Path | Bytes | sha256 |
|---|---|---|
| `logs/vitest_deskLanding.txt` | 11024 | `ebf8b2a19e5166106cc2beab3a8c5b51efec3c29b14ec4d2ebda6f58fa070152` |
| `logs/vitest_deskLanding_wired.txt` | 11023 | `2f2e5dd2d09eb4d7013fadabc3231f4b2b9015ad29f267ac792922ef6b9e9bbb` |
| `logs/vitest_rockDrop_wired.txt` | 6056 | `ea4ad665aeaf17dca51036bf6e53fb9fbeaed8543ed02f03340a6fdf93ef5e2c` |
| `logs/vitest_src_clean.txt` | 58808 | `618564fbbce45962f11782fa5b8bc8b259c7e7f5936df5acb399e0067ddcaa98` |
| `logs/vitest_src_wired.txt` | 58474 | `167eef2152850d572e2f596379aa012d37d5393c7a90f186c9f587d0f88b0f97` |
| `measures/r11_lines.txt` | 7065 | `57f09972a020cc2f6f7772d5d55b8a8e8fc55ef96943bd3a46630132461c898b` |
| `measures/r11_lines_wired.txt` | 7065 | `57f09972a020cc2f6f7772d5d55b8a8e8fc55ef96943bd3a46630132461c898b` |
| `measures/r9_lines_installed.txt` | 3047 | `f3eb822bd6bfc51d69d2e3260c0b6a6b093cb6123ec8d2b3ba5338a05b840190` |
| `measures/r9_lines_wired.txt` | 2682 | `cde697428c89e126fc43fc153fbbbc0d31e1adf3a90bb39b6ebd923c8cc6e679` |
| `patch/desk-landing-in-let-go.patch` | 1711 | `400a8b1cbeeea83c54dc9891904a87ed7d8a08ea44a8b72f3979b273cfaba63d` |
| `records/brief-canyon_r11-01.md` | 1479 | `1214bac2faf5825f6b7de552ede9de5d1431d26ef8ad85fb7b7b4619971dba43` |

Manifest: 1454 bytes, sha256 `4d0016c1a4e8d292da9ac648d812d63c4d95f09c3654bae607fde10b37c616b0`.

Word count: 1079.
