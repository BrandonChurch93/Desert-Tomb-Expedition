# final

Canyon rock R7, 13:04–13:33 MT. Over 250 words; the first three sections carry the answer.

## Nearest stop off the middle (installed)

- MEASURED: ordinary live step (`stepLiveTicks` → `resolveHorizontalCollision`), body radius 0.2 m, body height the eye height, W held straight from 211 starts one centimetre apart, wall to wall. Starts x −0.39 to 0.64 pass (104); the rest stop. Walking, running, in and out give the same 104.
- MEASURED: the nearest stop is left, start x −0.40, body at (−0.40, 11.80): the canyon-side face of rock 6's box at its corner nearest the middle. Right: start 0.65, body at (0.65, 11.20), rock 7. Middle: passes both ways with no sideways push.

## Collider against the drawn rock there

- MEASURED: at the left stop the body is 0.186 m clear of the drawn finished rock (`front_loose_rocks_hero` read from `public/assets/camp/tomb_front_hero.glb`, the part that reaches the body, sampled about 0.01 m apart). At the right stop 0.044 m; along rock 6's face at starts −0.6 / −0.7: 0.086 / 0.053 m.
- MEASURED: the drawn rock keeps inside the line x + z = 10.86 from z 11.26 to 11.60; the box corner is at (−0.40, 11.60). The box holds an empty three-cornered piece with legs of 0.34 m. That piece is the stop.

## The one adjustment: cut that corner (staging in code, not wired)

- `src/world/camp/rockContact.ts`, `cutRockCorner()`: rock 6's one box becomes three boxes filling the same box less the corner. Resolver unchanged; every other collider is the same object.
- MEASURED, failed before / passes after: walking in, starts −0.84 to −0.40 stop on the installed boxes and pass on the adjusted ones (149 of 211), leaving at x −0.20. Nearest left stop is then start −0.85, body at (−0.85, 11.92), rock 8, air 0.061 m.
- MEASURED, body against drawn rock: least air while touching the cut 0.0004 m over 1954 ticks; on a one-centimetre net the cut opens 934 places, least air there 0.0055 m, none further than 0.33 m from the old corner, none closed. Deepest entry into drawn rock on all 422 sweeps: −0.0462 m installed, −0.0462 m adjusted.

## Opposite side and middle: no escape

- MEASURED: right side and middle walking in (starts −0.19 to 1.05), far left (−1.05 to −0.85) and every outward sweep are the installed sweeps tick for tick, within 1e-9 m, walking and running. Starts −0.39 to −0.20 pass before and after and leave at the same x.
- MEASURED: places the body can reach from the middle, wall to wall, z 9.8–12.6: 42577 installed, 43511 adjusted; the gain is the 934 opened places; no place open-but-unreached before is reached now; none lost; widest |x| in the slot 1.05 both.
- MEASURED: pressed at rock 6's middle from every free side of 32, walking and running, the walker never gets inside the cut box and ends where the installed boxes end it except on the cut's side.
- MEASURED, one difference outside the reachable places: a body set down inside the left cliff's own solid at (−1.9, 11.2) is held at (−1.6, 11.2) by the installed boxes and thrown to (−1.05, 11.92), into the canyon, by the adjusted ones. The body cannot reach that start (reach ends at |x| 1.05); the test leaves out starts that lie inside a solid.

## Wiring: offered, not applied

- `reports/camp/canyon-rock-r7-wire-cut-corner.patch` (1967 bytes): one line in `src/scenes/blockout.ts` and one test line in `src/scenes/blockout.test.ts`. Both are outside my paths.
- MEASURED: the first line alone fails `blockout.test.ts:75`, which wants one collider per layout solid (266 against 264). The patch changes that line to count solids by id and expect two more boxes. Whether that rule may bend is the lead's call.

## Gates

- `npx vitest run src/world/camp/rockContact.test.ts`: 11 passed, exit 0.
- `npx vitest run src` (clean tree): 78 files, 528 tests passed, exit 0.
- `npx vitest run src` with the patch applied, then reverted: 78 files, 527 passed, exit 0 (run before the eleventh test was added).
- `npx tsc --noEmit`: exit 0 clean, exit 0 with the patch.
- `npx vitest run` (everything): exit 1, not a valid reading; see below.

## Kept fixed

No render. No change to layout, resolver, walker, light, camera, fog, art, kit, config or references. Nothing drawn changes. Rows stay stand-in; nothing promoted.

## Not reached

- No picture compared: 169 MB free against the 600 MB the brief asks. `kit/04-LOOK.md` has no line on loose rocks' edges (searched), so it gave nothing to measure against.
- Not tried on the live page with real keys.
- The court-side twin corner (walking out, start −0.40 stops at (−0.40, 10.60), air 0.111 m) is noted, not adjusted.
- Tests under `tools/`, `tests/` and `parts/` have no valid reading this round.

## What went worse, plainly

- The whole-suite run started a build that wrote 157 MB into `dist` and filled the disk (13 MB left); 49 of 97 files failed for want of space. I removed that partial `dist` (git-ignored, all of it written by that run; there was no `dist` before by the disk's arithmetic, which I did not check beforehand). Free space is back to 169 MB.
- My first guesses were off and the test corrected them: right stop 0.65 not 0.66; the cut frees starts down to −0.84, not −0.73, because rock 8's corner turns the body onto the cut.
- R6 said start −0.4 passes; exactly at −0.40 it stops. It is a knife edge.
- Check-in 1's heading says 13:19; it was pushed at 13:18.

## Evidence

Proof branch `agent/front-quality-r1-proof` at `50e8f25e02e1b8e097a2ed920534654941bc9f99`, `proof/canyon_r7/`:

- `MANIFEST.sha256.txt` 1063 bytes `8e80acc1cc0c7472cce8eec9632f9e054f3e29b740e8ef283ead00ecb8bcfde8`
- `measures/numbers.txt` 1291 `bbc7d1f7dcc863c0cb3e69ab6045a7a76c8954fe9f5bc3a26950d9e78ea6ddf3`
- `measures/outline_rock6.txt` 2766 `9b83b1c7225ffe6943180076e54fd6749c0454be1a060eeb95fdcb7329279e68`
- `logs/vitest_rockContact.txt` 2596 `f1d571352399704e202483be6e60db74c633c6db04228693dafa76404225069f`
- `logs/vitest_src_clean.txt` 36813 `69d1af47f485655484478082302b4161160cedd5742dc49e162901cfe9780f12`
- `logs/vitest_src_wired.txt` 36514 `2b50435f62ca4cab79fdce0e2bbb93ceab8ac1f913af66f6f0c2d3a307b1d565`
- `logs/vitest_full_clean_disk_full.txt` 47417 `75bec0758fb10dc4f57b4082ff96cc34d515ffee31822b47bc9082d8cc7bdd3c`
- `patch/wire-cut-corner.patch` 1967 `951cbd1b03436b08d1351ebc35237667990c10564a562415134bd2973a67925c`
