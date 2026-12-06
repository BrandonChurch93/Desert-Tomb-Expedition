# canyon rock R7 — check-in 1 (13:19 MT)

No render this round: 169 MB free on disk (the brief asks for 600 MB), so the work is from source and geometry.

## Nearest stop off the middle (installed boxes, ordinary live step, body radius 0.2 m)

- MEASURED: W held straight in from z 12.6, every whole centimetre of the slot's width (211 starts): starts x −0.39 to 0.64 pass (104), all else stop. Running gives the same. Walking out from z 9.6 gives the same 104.
- MEASURED: the nearest stop is on the left, start x −0.40, at (−0.40, 11.80): the canyon-side face of rock 6's box, at its corner nearest the middle. The right one is start x 0.65 at (0.65, 11.20), rock 7.
- MEASURED: the middle (x 0) passes both ways, walking and running, with no sideways push at all.

## Collider against the drawn rock at that stop

- MEASURED: at (−0.40, 11.80) the body stands 0.186 m clear of the nearest drawn finished rock (mesh `front_loose_rocks_hero` read from `public/assets/camp/tomb_front_hero.glb`, the part that reaches the body). At the right stop the air is 0.044 m; further along rock 6's face (start −0.8) under 0.06 m.
- MEASURED (R6 map, reused): the drawn rock keeps inside the line x + z = 10.86 from z 11.26 to 11.60; the box's corner is at (−0.40, 11.60). So the box holds a three-cornered piece of empty air, legs 0.34 m.

## The one adjustment (staging in code, not wired into the page)

- `src/world/camp/rockContact.ts`, `cutRockCorner()`: rock 6's one box becomes three boxes filling the same box less that corner. The resolver is not changed; no other collider is touched.
- MEASURED: walking in, starts x −0.84 to −0.40 stopped before and pass after (149 of 211 pass); they slide along the cut and leave at x −0.20, the lane the installed corner already gives. The nearest left stop is then start −0.85 at (−0.85, 11.92), rock 8, air 0.061 m.
- MEASURED: along the cut the body's least air to drawn rock is 0.0004 m (never inside). Deepest entry into drawn rock anywhere on the 422 sweeps: −0.0462 m installed, −0.0462 m adjusted.
- MEASURED: right side, middle and all outward sweeps are the installed sweeps tick for tick (within 1e-9 m), walking and running. Pressed at rock 6's middle from every free side of 32, walking and running, the walker never gets inside the cut box.

## Gates

- `npx vitest run src/world/camp/rockContact.test.ts`: 9 passed, exit 0.
- `npx tsc --noEmit`: exit 0.

## Not reached yet

Full test suite; the wiring as an unapplied patch (one line in `src/scenes/blockout.ts`, outside my paths); evidence on the proof branch; the outward twin corner (air 0.111 m at (−0.40, 10.60)) is noted, not adjusted.

Rows stay stand-in. Nothing promoted.
