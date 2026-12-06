# Blade Bridge (Area 5) · Round 2: Pendulum Support Chains Silhouette & Forged-Iron Finish

## 1. Scope, Arrival Verification & Independence from R1
- **Branch**: `agent/bridge-r2` branched cleanly from `origin/main` (`de24d5d3`), completely independent of `agent/bridge-r1` (`02a86c52`, preserved immutable).
- **Verified inputs**:
  - Target `S06` (`out/work/bridge-r1/S06-target.png`, SHA-256 `01a5a84319ea81bbf8e620e6fcf8f3f5eab170c94be68bfdd831253580c2ea44`).
  - `kit/04-LOOK.md` (SHA-256 `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`).
  - `kit/sheets/bridge.md` (`11,493` bytes).
- **Untouched invariants**: Zero changes to blade finish (R1), traps, pendulum timing/swing/drop, injury, path, gameplay, audio, pose, picture files, or global lighting.

## 2. Three-Candidate Comparison Against `S06` (Approach, Crossing, Return & Free Camera)
All three candidates were evaluated on the unchanged `origin/main` build (`main-baseline`) across the player-eye expedition cameras (`entry-dark`, `entry-lit`, `mid-span-free-up`, `crossing`, `return-escape`), uncut silent passes (`pass-crossing`, `pass-return`), and the strictly separate `film-s06` (`bridge.test`) shot:

1. **Support chains (`bridge_pendulum_chains_*`) — CHOSEN**:
   - **Visibility**: Prominent across **every** expedition view — ordinary approach (`entry-lit`), freely oriented mid-span look-up (`mid-span-free-up`), moving crossing (`crossing`, passing within `< 1 m` of the player's eyes), return escape (`return-escape`, where the far doorway is behind the player), dark entry control (`entry-dark`), and `film-s06`.
   - **Mismatch vs `S06`**: On `main`, `buildBladeChainsGeometry` uses ship-anchor-sized 6-sided hexagonal links (`linkRadius = 0.048`, `linkTube = 0.019`, `stretchY = 1.65`, `TorusGeometry(..., 4, 6)` -> `13.4 cm` wide × `19.6 cm` tall hexagons with `3.8 cm` thick bars) paired with near-black glossy `forgedIron` (`color 0x544b42`, `roughness 0.44`, `envMapIntensity 1.20 * f`). In `crossing`, a single link fills ~25% of frame height like a shiny black vinyl hexagon; in `entry-lit`, `mid-span-free-up`, `return-escape`, and `film-s06`, the 8 oversized hexagonal ladders dominate the upper frame instead of `S06`'s slender, finely linked dark wrought-iron oval chains.
2. **Blade suspension (ceiling anchor plates & blade-top shackles) — NOT CHOSEN**:
   - Ceiling anchor plates (`y = 4.5 m`) sit above the vertical frustum on ordinary approach, crossing, return, and `film-s06` (visible only when pitching steeply upward in `mid-span-free-up`, where they already seat cleanly against the ceiling). Blade-side shackle lugs are merged into `bladeMesh` (`bladeBronze`), which belongs to R1's blade finish.
3. **Far doorway surround (`bridge_far_door_gilded`) — NOT CHOSEN**:
   - Visible on approach, crossing, and `film-s06`, but completely behind the player during `return-escape`. It also shares `materials.hammeredGold` with the flanking gilded pillars, and its settled open doorway and sculpted sun disc are closer to `S06` in silhouette than the massively oversized hexagonal chains.

## 3. Single Local Improvement (`chains-fix`) vs Clearest Failed Trial (`chains-reject`)
- **Chosen local improvement (`chains-fix`)**:
  - `src/world/bridge/geometry.ts` (`buildBladeChainsGeometry` only): Resized each link to slender forged oval proportions matching `S06` (`linkRadius = 0.028`, `linkTube = 0.0078`, `stretchY = 2.20` -> `7.2 cm` wide × `13.9 cm` tall, `1.56 cm` bar diameter — 47% narrower and 59% thinner bar than `main`), increased interlocking density to `60` links per `6.96 m` chain (`effectiveLinks = Math.round(totalLen / (linkRadius * stretchY * 1.88))`), and switched link topology from `(4, 6)` hexagons to `(3, 8)` smooth 8-segment oval rings (`48` tris/link -> `23,040` total chain tris; `film` total `34,702 <= 35,000` budget ceiling).
  - `src/world/bridge/materials.ts` & `src/world/bridge/textures.ts` (`forgedIron` only): Tuned oxidized wrought iron from crushed-black glossy plastic to matte-satin warm oxidized iron (`color: 0x7a6e62`, `roughness: 0.62`, `metalness: 0.78`, `envMapIntensity: 0.85 * f`; base albedo `[68, 60, 54]` with subtle hammer-scale patina). In `entry-dark` (`f = 0`), `envMapIntensity` drops cleanly to `0`, preserving `SP5`/`SP14`.
  - **Measured locality (`chains-fix` vs `main-baseline`)**: `film-s06` `2.92%` pixels changed (`meanDiff = 1.80`), `mid-span-free-up` `4.82%` pixels changed (`meanDiff = 2.09`), identical draw calls (`661 / 190 / 547 / 179 / 1087 / 207`).
- **Clearest failed trial (`chains-reject`, discarded)**:
  - Over-thinned bright chrome-wire chains (`linkRadius = 0.015`, `linkTube = 0.0038`, `stretchY = 2.60`, `color: 0xe6eaf0`, `roughness: 0.14`, `metalness: 0.98`, `envMapIntensity: 2.80 * f`).
  - **Why it failed**: Breaks up into stippled sub-pixel dashed wire across `entry-lit` and `film-s06`, glares like polished silver jewelry chain during `crossing` (clashing with `S06`'s dark forged iron), and exceeds the `35,000` triangle unit budget (`> 35,328` chain tris alone).

## 4. Verification
- `npm run typecheck`: PASS (`0` errors).
- `npx vitest run src/world/bridge/bridge.test.ts src/scenes/blockout.test.ts --maxWorkers=1`: PASS (`13/13` tests — deterministic build/update, `rough`/`preview`/`film` triangle & draw-call budgets, layout bounds, R29 portable deck, pendulum swing/drop, pillar door, door-seal tomb gate).
- `npm run walk`: PASS (`24,532` ticks, `408.87 s`, all 12 set-backs, door-seal gate, pillar door, and every escape control green).
- Browser console/page errors: `0` across all 3 capture builds (`main-baseline`, `chains-fix`, `chains-reject`).

## 5. Evidence Index (Immutable Orphan Branch `agent/bridge-r2-proof`)
- `evidence/bridge-r2/main-baseline/`: 5 player-eye PNGs (`entry-dark`, `entry-lit`, `mid-span-free-up`, `crossing`, `return-escape`), separate `film-s06.png`, uncut silent `pass-crossing.mp4` & `pass-return.mp4`, and `main-baseline-metrics.json`.
- `evidence/bridge-r2/chains-fix/`: 5 player-eye PNGs, separate `film-s06.png`, uncut silent `pass-crossing.mp4` & `pass-return.mp4`, and `chains-fix-metrics.json`.
- `evidence/bridge-r2/chains-reject/`: 5 player-eye PNGs, separate `film-s06.png`, and `chains-reject-metrics.json`.
