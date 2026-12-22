# Candidate: the fire race of the Hall of Pillars, drawn

Branch `candidate/pillars-fire-race-drawn-494kc`. King 1's builder, Dec 21, 2026, Mountain Time.
Lead's order after 12:40 PM, item 6(d).

## What it stacks on

One line of candidates, each on the one before, all merged up to `join/candidate-494kj @ 8887e721`:
Treasury `696ee4d3`, mirrors `c707be7e`, small scorpions `6d842fa1`, gutter run `a65d4dca`,
key message proof `9f7bf10f`, then this.

## What was wrong (MEASURED by reading the code)

The state `pillarsOilFireProgress` rose from 0 to 1 over 6 s after the walker lit the trough
(`src/scenes/mechanisms.ts:510-511`), but nothing drawn read it: `src/scenes/blockoutCore.ts` called
`setTroughsLit(m.pillarsOilLit)` only, so every flame, sconce and trough light of the hall came on in the same
frame as the press. The kit asks for a race: `kit/02-SUBJECT.md` line 94, "Fire races round the whole room from
the point of lighting"; `world/layout.json` area 4, "fire runs round the hall 6 s. CHOSEN."

## What is built

- `src/world/pillars/spec.ts`: `PILLARS_FIRE_RACE`, `PILLARS_FIRE_RACE_LENGTH_M` (49.65 m),
  `pillarsFireRaceAlong(x, z)`, `pillarsFireRaceBurn(progress, along)`, `pillarsFireRaceReached(progress, x, z)`.
  The path, builder's choice, logged: from the point of lighting (the entry end of the left trough, where the
  live press is) down the left trough 22.2 m to the far door, 5.1 m across by the two far bowls, and 22.35 m back
  up the right trough, over the 1.4 m treasury gap, to the entry. One even speed, 8.3 m each second.
- `src/world/pillars/index.ts`: `setTroughFireProgress(progress)` and `getTroughFireDrawn()`. Each flame card,
  each wall sconce flame and each of the four trough lights is drawn at no size until the fire reaches its place,
  then stands up over 4 percent of the run (0.23 s). A unit never told the progress draws every fire, as before.
  The oil beds' glow rises with the progress as one (one material).
- `src/world/smallLife/scatter.ts`: the hall's small scorpions now run when this same fire reaches them (one
  function for the fire and for them). Order was 1, 2, 3, 4 by distance down the hall; it is now 1, 3, 4, 2.

## The trough lights and the two light rulings (after the judge's hold, 1:37 PM)

- First head `62b176cd` wrote `light.visible = burn > 0` on each trough light: held by the judge under Ruling
  505b(A2). It was worse than the base: the four lights came into the page's light count one by one over the race.
- This head writes no new `.visible` on a light. The base's own line `light.visible = isTroughsLit`
  (`src/world/pillars/index.ts`, line 237 at `a65d4dca`, the same on 494kc) is left as it was, and the race only
  sets each light's strength. So the count of shown lights changes once, at the lighting press, as on the base.
- The judge's fix as written (always shown, strength only) was tried and MEASURED: it breaks
  `src/scenes/constant-point-lights.test.ts` (Ruling 500g b), 8 point lights against 4 expected when the hall is
  shown, because the page keeps one stand-by light for area 4 and the hall would then bring five. To meet both
  rulings the page needs five stand-by lights for area 4 from the start (`src/scenes/blockoutCore.ts:591-598`):
  four more point lights in every lit surface from boot. Frame cost UNKNOWN. Not built: it needs a ruling.

## Hook lines in shared files (Ruling 538ma: mine, minimal, listed)

- `src/scenes/blockoutCore.ts:2735`: `this.pillarsUnit.setTroughFireProgress(m.pillarsOilFireProgress);`
- `src/core/engine.ts:2174`: `s.mechanisms.pillarsOilFireProgress = 1;` in the staged view `corridors.pillars`,
  which sets the troughs lit with no tick; without it that staged view would draw no fire.

## What the tests show (MEASURED)

New file `src/world/pillars/fireRace.test.ts`, 6 tests. The last one makes a live press at the hall's entry
(`interactLive`, answer `light_pillars_oil`), runs live ticks, gives the built unit the same two calls as
`blockoutCore.ts`, and reads the size of every flame card out of the drawn mesh and the four lights each tick:

| What | When after the press |
|---|---|
| First flame of the left trough (z -30.0) | 0.07 s |
| Left near trough light | 0.58 s |
| Last flame of the left trough (z -51.0) | 2.50 s |
| Left far bowl light | 2.57 s |
| Right far bowl light | 3.17 s |
| First flame of the right trough (z -51.1) | 3.23 s |
| Right near trough light | 5.22 s |
| Last flame of the right trough (z -29.9) | 5.70 s |
| `pillarsOilFireProgress` at 1 | 6.00 s |

40 cards (18 left, 18 right, 4 sconces); each stands up within 0.06 s of its place on the path; none goes out
again; core and outer cards agree. Small scorpions run at 0.45 s (1), 1.48 s (3), 3.65 s (4), 5.03 s (2).

- By folder, two workers: `src/walk src/world/pillars src/world/smallLife src/world/bridge src/scenes src/perform src/parts src/world/escape src/world/treasury src/core src/hands`: 118 files, 627 of 627 at the first head; after the light fix `src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core`: 56 files, 378 of 378.
- `npx tsc --noEmit`: 0 errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.

## Not checked

- The drawn race in a browser or a headset, and the frame cost: UNKNOWN. The one call in `blockoutCore.ts` is
  read and type-checked, not run in a test (that file needs a page).
- How the fire looks crossing the far end, where no oil is drawn: UNKNOWN. No look work was done.
- Sounds: left for the sound pass.
