# check-in 1, canyon R6 (written 09:58 MT; received 09:46 MT; limit 11:46 MT)

Not final. About 330 words. Brief saved word for word: `out/work/canyon_r6/brief-canyon_r6-01.md`.

## which rock (UNKNOWN from the mail; STATED reading)

No record of the burial trial's snag reached me, so I measure all eight "Loose rock … at the canyon mouth" of Area 2 (`world/layout.json`). Rocks 5, 6, 7, 8 stand inside the 2.5 m slot where it opens on the court (z 10.4–11.7); rock 6 is the largest and nearest the route's middle. If the lead names the rock, I will lead with it.

## drawn footprint against real collision (MEASURED, from the page's scene and `world/layout.json`)

- Collision: each rock is an upright layout box (`src/scenes/colliders.ts`); it stops the walker's round body (radius 0.2 m). All eight reach the body's band, the 0.18 m one too.
- Drawn: one mesh `front_loose_rocks` (640 triangles). Each drawn rock is centred on its box within 0.01 m and lies inside it. Drawn in the band but outside every box: 0.022 m² in all.
- They do not agree in shape: the boxes cover 3.59 m², the drawn rocks 1.92 m². Standing against a box, the air between the body and the nearest drawn rock is 0.10 m in the middle case and up to 0.32 m at a box corner. Rock 6: 0.18 m middle, 0.30 m largest.
- The lane left to the walker's centre across the slot at z 10.8–11.0: x −0.20 to 0.48 (0.68 m) by the boxes; 0.90–1.08 m by the drawn rocks. The route's middle, x 0, is 0.20 m from the box side of the lane.
- Older main (`1f795b53`, build `787af9e4252e`) and my branch (build `57d1f4d48d94`): the drawn rocks' height map is the same at every point. STATED by diff: `origin/main 9cb5c2e9` differs from older main in nothing under `src/world/front`, `src/walk`, `world`; `src/scenes/blockout.ts` and `src/core/engine.ts` differ.

## running now

Two renders: real keys, live page, older main and my branch. The walker is run from the camp into the slot, then W alone is held along 15 lanes of constant x, in and out, walking and running; where it stops short is written down with the walker's own unmarked picture.

## not reached yet

Keyboard result; the two R5 ground views in daylight against S02 and `kit/04-LOOK.md`; whether a contact fix is needed. No fix made.

## what went worse, plainly

A whole-repository fetch (my mistake: no branch named) filled the disk; I removed git's own half-written pack and nothing else. 188 MB free; a build does not fit as things stand.

## evidence, `agent/front-quality-r1-proof` at `72578438`, `proof/canyon_r6/`

| path | bytes | sha256 |
|---|---|---|
| `measures/footprint_rc_start.txt` | 1970 | `be1f1d3745227f7db1b8e18e08c5e243db0f56451a7163fcd10171a2b922d3de` |
| `measures/walker_zone_rc_start.txt` | 1771 | `063d5cdfc0197e2075713089359d101bf67347011cf6d79e87cae1b2275ab995` |
| `records/scan_rc_start.json` | 515415 | `baba200322a39a85949606b36ee6f332fea40e2823bfa4e957aa3017aed1d8c7` |
| `records/scan_main_start.json` | 515417 | `586a9aa95b34dfb3b43c6bbabe318fe74db847448d90bd3719b604a87e3ca593` |
