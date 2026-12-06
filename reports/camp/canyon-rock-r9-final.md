# final

Canyon R9: is rock 6's cut corner a real gain for a walker who carries a thing, lets it go and takes it back? Over ~250 words (about 1000). Unit state: **staging in code**, not wired. Rows stay `stand-in`. R8 and its patch are kept as they were; nothing applied to main; the resolver is not broadened.

Candidate branch `agent/canyon-rock-r9-candidate` (from R8's `b6859de5`). It adds one test file, `src/world/camp/rockDrop.test.ts` (8 tests), and this report. Text simulation only: the existing `stepLiveTicks`, `dropHeldLive` and `interactLive`, the pry bar carried in the main hand. Places from the drawn rocks in `public/assets/camp/tomb_front_hero.glb` and from `world/layout.json`.

## Answer

MEASURED: a gain on the two ordinary cases tested, with one small thing worse (below). No thing became unrecoverable in any case run.

## Box, outline, control (all MEASURED)

| Case | Installed box | R8 outline |
|---|---|---|
| Desktop, W held from the camp side, starts −0.84..−0.40, let go after 30 to 120 ticks (72 cases) | lands under drawn rock 71 | lands under drawn rock 22; none the other way round |
| Same, one press to take it back | 72 of 72 | 72 of 72 |
| Hand held low (0.3 m over the sand) in the cut corner, 120 places | all "out of reach"; back on the belt after 8 s | all lie on the sand; all taken back by the hand |
| Hand low in the rest of rock 6, 1775 places | out of reach, back on the belt | the same |
| Hand at riding height over the rock, 500 places | — | the same, place for place |
| Desktop press from a place both allow, 16 facings | — | the same |

Control, rock 7 across the route (its like corner): W held 36 cases and low hand 128 places, box and outline identical.

## Only intended free sand?

- Body: 934 places opened, 0 closed; each within the body's radius of the cut corner (farthest 0.1992 m); least air to drawn rock 0.0055 m. Yes.
- Hand: the 120 cut-corner places; none under drawn rock (nearest 0.0154 m). Yes.
- Desktop let-go: no. From the opened places the press reaches a pocket in the middle of rock 6 that the box's walker could not: 8 places on a 1 cm net (x −1.08..−1.03, z 11.13..11.16), under drawn rock whose top is 0.46 m above the thing. Nothing else newly reached; nothing lost.

## Can a thing be lost in or behind stone?

- Every thing left on the ground was taken back: by one press (72 + 72 walks, 3808 let-gos from the opened places, 16 facings) or by the hand (120).
- Every thing marked out of reach was back on the belt after `messages.returnSeconds` (8 s).
- In the pocket the thing is taken back by one press from where he stands, and its words "Pick up your pry bar." stand at −0.488, above the rock's top (−0.657).
- Behind stone: at rock 7, 24 of 36 let-gos land on the sand beyond the rock, box and outline alike, all taken back by one press.

## One collider per solid

264 colliders = 264 layout solids, rock 6 alone outlined. `src/scenes/blockout.test.ts` untouched; it holds on the clean tree and with R8's patch applied for the run. With the patch applied, the resolver itself gives the same 20 measured lines as the test's wrapper (byte for byte).

## What went worse, plainly

- The 8-place pocket above: stone newly reachable by the desktop let-go. Cause STATED: the existing desktop let-go puts the thing 0.75 m ahead with no check for solids; the outline only moves where he can stand.
- 94 of the 120 cut-corner hand places lie nearer drawn rock than the pry bar's own half width (0.13 m). UNKNOWN how a pry bar lying there looks against the rock.
- In the cut corner a thing let go low no longer comes back to the belt by itself; the walker reaches down for it, as on any open sand.
- Existing under both, not changed by this round: a hand over the rock's top leaves the thing on the floor under drawn rock at 341 of 408 places. STATED from the code: a hand takes it back only by going into the drawn rock.
- The desktop comparison holds W straight; a walker who steers round the box's corner was not modelled.

## Reference and look guide

No picture opened this round. STATED from R8's viewing: the approved SR2 02 Tomb Front shows a clear sand lane between irregular boulders. `kit/04-LOOK.md` has no line on a thing lying by a rock; `kit/02-SUBJECT.md` line 344 gives the out-of-reach rule used here.

## Gates

| Gate | Exit | Reading |
|---|---|---|
| `npx vitest run src/world/camp/rockDrop.test.ts` | 0 | 8 tests |
| `npx vitest run src`, clean tree | 0 | 80 files, 546 tests |
| `npx tsc --noEmit`, clean tree | 0 | |
| `rockDrop.test.ts` + `blockout.test.ts`, R8 patch applied, `R9_WIRED=1` | 0 | 14 tests |
| `npx tsc --noEmit`, patch applied | 0 | |

Patch reverted after the run; tree clean.

## Not reached

- No browser, no render, no headset; hands are places given to the drop code, not a tracked session.
- Only the pry bar; only the desktop press and one hand.
- R8's 844 sweeps not re-run. Whole test run, build, `npm run world` not run.
- UNKNOWN whether the pocket matters to Brandon; no fix offered for the desktop let-go.

## Evidence

Proof branch `agent/front-quality-r1-proof` at `2422ba92f5baa5d5cc8b3f9a213c3042c1c753f3`, under `proof/canyon_r9/`:

| Path | Bytes | sha256 |
|---|---|---|
| `logs/vitest_rockDrop.txt` | 6217 | `73c013c83512f61cf4206f54c928a22f0fc612ec2d770071ed3f8eb6f0c27e98` |
| `logs/vitest_src_clean.txt` | 46912 | `89fad291f301cead5faad5f87a7040d3076b44d0e0d52619188a7a0524e8401e` |
| `logs/vitest_wired.txt` | 7195 | `ef80f02760c55fb3a51727c9e695f6af4c0e897fa81538c28252396fab85dbde` |
| `measures/r9_lines.txt` | 2843 | `bfb186a4127afb629f6d712476282385de8c37e6f02d1c43713fe54da79026ad` |
| `measures/r9_lines_wired.txt` | 2843 | `bfb186a4127afb629f6d712476282385de8c37e6f02d1c43713fe54da79026ad` |
| `records/brief-canyon_r9-01.md` | 1958 | `885c7292686fb56fa279847258ed201e7e59624d5f2e929691cd71bfacda16eb` |

Manifest: 807 bytes, sha256 `db1839b678cff00caeec9a3794f216486b70fb52a849a72d144c54bb78c2e666`.
