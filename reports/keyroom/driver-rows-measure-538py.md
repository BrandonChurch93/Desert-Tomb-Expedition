# 538py item 2: the two `world` driver rows, measured

Key Room, Tue Dec 22, 7:44 AM MT. Head: 69th, `a26c783b`. No edit in `src/`. Figures MEASURED.

(a) Where drawn. One hand-driven walk of the whole game: 11,450 ticks, 2,013 frames drawn. Neither mesh exists until Escape's files are ready (here tick 3,157, Tomb Front). From then both are drawn in every frame, sections 1 to 9, to the end.
- Staged map driver: works ticks 3,165 to 3,904, then drawn 7,546 ticks (125.8 s) more. It leaves only on dispose.
- Warm-up driver: waits 4,299 ticks, works ticks 7,464 to 8,482, then drawn 2,968 ticks more. Its lid-open job never began (eye z -109.935, needs -110.0), so it never left.

(b) Pixels: 0. Door 3, walker's eye: 0 of 230,400; 18 other walk checks: 0. In all 19 the two are the only flagged rows drawn in any unit. Fixed views, capture mode: 50 of 50, neither mesh in the scene.

(c) Unit Escape. Warm-up: `283e8565` (538ax), `src/world/escape/escapePointLightBudget.ts`, join 494er. Staged: `c6fa7ac9` (538jo 3.1), `src/world/escape/stagedMapUpload.ts`, join 494in. `attachInPassWarmup` (`src/world/escape/index.ts`) mounts both on the blockout root, hence `world`.

Cure, drafted: both workers run from the scene's before-render hook; the meshes never join the scene.

Aside, not mine: camp start, tick 44, 2 flagged rows drawn, 816 pixels, not named.

Proof: `agent/keyroom-play-proofs-r34` @ `9c7e1de4`, `r48/`. Gates not run: no code change. Not reached: headset hands; Quest 3 UNKNOWN. Door 4 job comes next.
