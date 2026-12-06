# final

Canyon R12: why the pry bar of round 11's candidate lay nearer than 0.10 m ahead in 307 let-gos at the canyon mouth. A check only: one new test file, `src/world/camp/deskTravel.test.ts`. The candidate (`deskLanding.ts`), the unapplied patch, rounds 8 to 11 and the earlier proof are untouched. Nothing is installed. This report is over 250 words: 1169 words.

## Answer

None of the 307 starts in a solid and none fails to settle (MEASURED). They are short because the travel is counted from the walker's middle, and his body (0.20 m to a side) already stands at or near a solid: touching it head on, the bar (0.13 m to a side) has 0.07 m to go before it touches a cliff, and 0.01 m before it is within the 0.06 m clearance of a loose rock.

| Of the 307 (installed boxes) | Count |
|---|---|
| bad initial overlap: at his own middle the bar touches a solid or is inside a loose rock's clearance | 0 |
| failed settling: the candidate's place is not the furthest allowed place on the way, to its centimetre step | 0 |
| near-solid stop: the bar's own width has under 0.10 m to go before it touches | 179 |
| held by clearance: own width had 0.110 to 0.750 m to go, a loose rock's clearance holds it nearer | 128 |

With round 8's outline of rock 6: 303 = 0 + 0 + 175 + 128 (MEASURED).

- Near-solid stops, by what the bar meets: right cliff 95, left cliff 1, rock 7 54, rock 6 21, rock 8 5, rock 5 3 (MEASURED).
- Held by clearance, by the rock that holds: rock 6 65, rock 5 29, rock 7 23, rock 8 11; the bar lies 0.060 to 0.670 m short of where its own width would touch (MEASURED).
- His body's edge to the nearest solid: touching (under 0.005 m) 174, under 0.055 m 114, under 0.105 m 19 (MEASURED).
- Where the installed rule put these 307 bars: in a solid 256; free but thrown through a solid on the way 49; free with a free way, inside a loose rock's clearance 2 (MEASURED).
- At his own middle the bar's edge is 0.070 to 0.157 m from the nearest solid and at least 0.010 m outside a loose rock's clearance (MEASURED).

## Walked live, W held

- Ordinary let-go on clear floor, from the canyon side walking in (stood (0.125, 11.950)) and from the court side walking out (stood (0.125, 10.050)): the bar lies 0.750 m ahead, equal to the installed place bit for bit; on its way its edge comes no nearer a solid than 0.395 m; one press takes it back (MEASURED). These are also the clear-floor control.
- W held into rock 6, rock 5 and rock 7 (rock 7 from either side): body touching; bar 0.000 or 0.010 m ahead; own width could go 0.070 m; one press takes it back (MEASURED). With the outline, the walker aimed at rock 6 at x -0.60 slides round the cut corner and his let-go lies 0.750 m ahead as installed.
- Pushed into six corners of the mouth (rock 5 and 6, rock 6 and 8, rock 7 and the right cliff from either side, rock 5 and the left cliff, rock 8 and the left cliff): the body comes to rest touching, not in a solid to four decimals (least -0.0000 m); the bar at his middle is 0.070 m from a solid; it lies 0.010 m ahead with its edge 0.061 to 0.063 m from the nearest solid; one press takes it back (MEASURED).

## Correction

None tried: no defect of either named kind was reproduced (MEASURED for the cases above; UNKNOWN beyond them). Not built, only named: the short travel follows from two numbers, the body's 0.20 m and the bar's 0.13 m plus 0.06 m clearance.

## How it was asked

The logs of round 11 hold only the count, so the let-gos had to be named again. The whole net was not walked: only standing places within 0.40 m of a solid, 173 of 429 places and 2768 of 6864 let-gos (outline 170 of 439, 2720 of 7024). No nearer let-go can come from further off (STATED, from 0.13 + 0.06 + 0.10 m); the counts 307 and 303 came out as in round 11 (MEASURED). Each let-go is read by the test's own plan arithmetic a millimetre at a time, not by the resolver.

## What went worse, plainly

- 2768 and 2720 let-gos of round 11's sweep were asked again.
- 95 of the 307 come from one column of the net, x 1.05, where the body stands exactly touching the right cliff (20 standing places); at x -1.05 the net has 1 standing place. Why the two sides differ: UNKNOWN. The count 307 says as much about the net's edge as about the candidate.
- 22 let-gos lie a whole centimetre short of the furthest allowed place because a step falls on the very edge of what is allowed; head on against a rock the bar lies 0.000 or 0.010 m ahead by the last bit of the arithmetic. Not corrected.
- The line between "near-solid stop" and "held by clearance" (own width under 0.105 m to go) is my choice; 85 of the 179 near-solid stops also lose more than a centimetre to the clearance, at most 0.091 m.
- All 307 lie with the bar's middle inside the walker's own plan circle (under 0.10 m ahead, body 0.20 m). How that reads on screen: UNKNOWN.
- My first run counted 327: it took round 11's whole net (z 9.6 to 13.0) instead of the mouth (z 9.9 to 12.6). The proof manifest's first line first said round 11; a second proof commit corrects it.

## Not reached

- No picture, render, browser or headset: the host is unchanged and nothing is installed, so no view was eligible. This is code evidence, not a picture.
- The court rocks 1 to 4, the tomb door and the open sand were not asked again.
- The round 11 patch was not applied for this round; the test asks the candidate directly.
- Tools other than the pry bar; areas other than area 2.

## Gates (clean tree, at `cb3e1602`), exit codes

- `npx vitest run src/world/camp/deskTravel.test.ts`: 0 (3 tests, 2.4 s)
- `npx tsc --noEmit`: 0
- `npx vitest run src`: 0 (82 files, 559 tests)

## Evidence

Proof branch `agent/front-quality-r1-proof` at `a3c4c1570d5c4e1b510aabae200fff77f821c10a`, `proof/canyon_r12/`:

- `MANIFEST.sha256.txt`, 862 bytes, sha256 `3012edf5bc9cfba09371fbcdbb84dbdb58729d53d8664421be36badc23c22d3e`
- `r12_lines.txt`, 15215 bytes, sha256 `944dcbf14ade506abdd99f68ec34fc99b6d1e5d55a711f790eb9aea30d1093a1` (the 48 lines the test prints)
- `vitest_deskTravel.txt`, 16562 bytes, sha256 `2f2e4d67b5211665a361e4892e646909dbd1df8dbc5d72b90ec758ed88631a36`
- `vitest_src.txt`, 75071 bytes, sha256 `de37c91a5ccd5d072b809d993d6b664002ba378f91863c974963562d5db99178`
- `tsc.txt`, 0 bytes; the three `.exit` files, 2 bytes each

Candidate branch `agent/canyon-rock-r12-candidate`, made from round 11's tip `a388ea45`; the test is at `cb3e1602`. Rows stay `stand-in`; the candidate stays staging in code.
