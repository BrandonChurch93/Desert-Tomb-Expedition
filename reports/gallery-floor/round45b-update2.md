# Round 45B — 20-Minute Progress Checkpoint (10:37 PM MST)

- Combined branch: `agent/gallery-weathering-r20` @ `7fb65a62` (merged with `origin/main` `5fa7c86c`)
- Recipe branch: `agent/blender-gallery-bay1` @ `cccf3e4` (`pipeline/blender/gallery/recipes/r45b_build.py` + `RECIPE.md` with full before/after costs)
- Part 1 immutable proof branch: `agent/gallery-weathering-r45b-proofs-part1` @ `064d6e9` (baseline + beam + pillar films + native corner closes)

## Floor/Sand Under-200k Rebuild Results (`7fb65a62`)
- **Placed live architecture triangles**: `86,972` (`origin/main`) -> `295,631` (Round 44B) -> **`177,961`** (`-117,670` tris / `-39.8%` vs 44B, **`22,039` tris below the `200,000` limit**; `node tools/gallery-architecture-inventory.mjs` PASS; `architecture.test.ts` 12/12 + `gallery-output-manifest.test.mjs` 3/3 = **15/15 PASS**).
- **Missing-UV1 plinth stays off main**: `plinth.glb` (`30 tris × 15 = 450`, WITH `TEXCOORD_1`) restored from `origin/main`; all 13 GLBs verified with `TEXCOORD_1 = True`; all map dimensions match `placement.json` (`floor` `2048×1024`, `sand` `1024×1024`).
- **Root-cause fix for bright-column bands**: `floor.glb` `TEXCOORD_1` restored to `origin/main`'s true lightmap orientation (`u1` along `-Z`, `v1` along `-X`), completely eliminating the 90°-rotated bright-column bands.
- **Irregular paving & side drifts**: `floor.glb` (`60,200` tris) rebuilt with 9 irregular variable-length courses (`1.12–1.95 m`) × 4–6 variable-width slabs (`1.05–2.35 m`), softly chipped weathered sandstone edges, crisp thin joints with pale sand, and matte-honed roughness (`174–250`); `sand.glb` (`40,320` tris) rebuilt with central crack cone `(0, +2.35)` + raised irregular asymmetric wind-blown drifts around plinths and walls.
- **Film still (`7fb65a62`, `gallery.look --tier film`, 2720×1530, `194.08 s`)**: `file sha256 e823a51ceab7e6da412ab49053bb9c5dc1dffd71fc2495ceb0be665e855868fd`, `pixels sha256 d022bfee21b9de826ea931fb31a38fb573bed7e37df9af056a1dde06a96ad210` — visually inspected side-by-side against `LOOK` (`R2 1B`) and `dedc068e` baseline.

## Remaining Before Final Sign-off
1. Capture true same-exposure threshold close-up before/after (`origin/main` vs `agent/gallery-r45b-sill` `37ffe824`) via `window.__DTE__.setCamera`.
2. Run full verification gates (`typecheck`, `vitest`, `build`, `dist-check`, solo `still-fresh.test.mjs`).
3. Push all final Round 45B proofs onto immutable proof branch `agent/gallery-weathering-r45b-proofs-final`, archive `reports/gallery-floor/round45b-final.md`, and send `"final"` report.
