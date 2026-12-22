# Candidate: the 4 second gutter fire in the Blade Bridge room (area 5)

Branch `candidate/bridge-gutter-run-494kc`. King 1's builder, Dec 21, 2026, Mountain Time.
Lead's order after 12:40 PM, item 6(b); it also answers item 6(e).

## What it stacks on

One line of candidates, each on the one before:
`origin/join/candidate-494kc @ d4721a34` + Treasury `696ee4d3`, then mirrors `943b5e15`, then small scorpions
`e83862bb`, then this. It goes in after the small scorpions candidate.

## What the table and the layout ask

- `src/walk/STATE-TABLE.md` line 187: "Near oil basin, left-wall oil gutter, and both far-ledge fire bowls burning",
  open point 14 "gutter fire speed; layout estimate 4 s". Line 196: "Fire runs along left-wall oil gutter and
  far-ledge floor channel to light both far fire bowls."
- `world/layout.json` line 3514: "fire runs along the left wall to the two bowls 4 s. CHOSEN."

Before this candidate the far bowls were lit in the same tick as the basin (MEASURED on 494kc).

## What is built

- State: `bridgeGutterFireProgress` (0 at the basin, 1 at the far bowls). Once the basin is lit it rises to 1 in
  4 s, and the far bowls light when it arrives. The fire keeps running through a set-back and through the pull of
  the chain. A view staged with the bowls already lit shows the run whole.
- Drawing flags: the basin's fire at once; the gutter's one drawn flame (it stands 0.506 of the way along) when
  the fire reaches it, about 2.0 s; the two bowls at 4 s. A flame front moving along the gutter is not drawn.
- The scorpion on the far ledge now runs when the bowls take fire, 4 s after the basin (rule unchanged).

## The line that lights the far bowls by hand (item 6(e))

1. `src/walk/live-step.ts:380`: the press within 3.5 m of the basin with a burning torch gives `light_bridge_oil`.
2. `src/walk/simulation.ts:717-719`: that action lights the basin.
3. `src/scenes/mechanisms.ts:519-526`: the run; line 524 lights the far bowls when it ends.

## Hook lines in shared files (all mine, minimal)

- `src/scenes/mechanisms.ts`: 47-48 (field), 404 (start value), 492-493 (the 4 s number), 519-526 (the run).
- `src/walk/simulation.ts`: 717 (comment); the line that lit the bowls at once is taken out.
- `src/scenes/blockoutCore.ts`: 76 (import), 2758-2761 (the bridge fires' flags now come from
  `bridgeFiresLitFlags` in `src/world/bridge/spec.ts`; 4 flags for the unit's 4 fires, the old list had 8).

Own area: `src/world/bridge/spec.ts` (`BRIDGE_GUTTER_FLAME_AT`, `bridgeFiresLitFlags`),
`src/walk/hand-play-areas456.test.ts`.

## Tests (MEASURED, by folder, two workers, not the whole repo)

- `src/walk/hand-play-areas456.test.ts`: 31 of 31. New: the run reads its 4 s from `world/layout.json`, is
  timed tick by tick (240 ticks, within one tick), the gutter flame between 1.9 and 2.2 s, no run while unlit;
  the run through a fall and a chain pull; the staged view.
- `src/walk`, `src/world/bridge`, `src/world/pillars`, `src/perform`, `src/scenes`, `src/world/smallLife`,
  `src/parts`, `src/world/escape`: 54 files, 346 of 346.
- `src/core`, `src/hands`, `src/world/pillarsTreasury`, `src/world/treasury`: 62 files, 266 of 266.
- `npx tsc --noEmit`: 0 errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.

## Not checked

- The drawn result in a browser: UNKNOWN.
- The scripted performer sets the basin and the bowls lit together in its own staged views
  (`src/core/engine.ts`); that path is not changed.
- Sounds: wait for the sound pass.
