# Pillar Hall R2 — Separate Art Pass Final Report

- **Base**: `agent/pillars-r2-horizon-cull` @ `51739d5539e2592ad8f413f82775eef9dd31b924` (off `origin/main` @ `0fa3eb60`)
- **Branch**: `agent/pillars-r2-art`
- **Reference**: `references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png` (sha256 `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999`)
- **Preserved R1 Finals (untouched, not rerun)**:
  - `pillars-r1-final-s04-film.png` (`2720x1530`, sha256 `c512641779f332b9e6ebb5033f113bce75536b5e93e540bfb88445195b4837eb`)
  - `pillars-r1-final-regular-film.png` (`2720x1530`, sha256 `de292e33bea647e08660c7ab720c40457e0d5dfdb3251b4419b9da2fd44e4fe8`)

## Limited Source & Asset Manifest (vs `origin/main` @ `0fa3eb60`)

Only Hall of Pillars files and the single-line `'camp'` room culling gate are touched (zero global exposure, reference, or unrelated room edits):
1. `src/scenes/blockout.ts` — mounts `exterior_desert_horizon` under existing Area 1 `'camp'` room group (`51739d55`).
2. `src/world/pillars/geometry.ts` — R1 door/seal/mirror geometry + R2 large-block weathered sandstone trough curbs (`tileSize = 8.0`) and bay-segmented fire-trough flames with dark pauses beside the 4 column plinths.
3. `src/world/pillars/materials.ts` — R2 pale-gold / cream-white flame core (`0xfffef2` / `0xffe08a`) with reduced orange outer halo (`opacity: 0.22`).
4. `src/world/pillars/softFx.ts` — sharper tongue crest & tighter side falloff for natural dark gaps between flame tongues.
5. `src/world/pillars/spec.ts` — warmer pale-gold trough firelight (`troughLightColor: 0xffc278`, same 5 lights total, zero global exposure edits).
6. `src/world/pillars/textures.ts` — irregular per-row slab widths and narrower joints (`0.015` / `0.019`) on procedural sandstone floor / curb material.
7. `src/world/pillars/index.ts` — R1 pillars unit wiring (preserving walking, mirror actions, and `setEscapeNight`).
8. `public/assets/pillars_treasury/hall_pillars_albedo.png` (`3,272,576 B`, sha256 `9953d2582b2fc309fc51acdf229dd60d7fa14f91ea528a25b701fe251fa63ad6`) — irregular variable-row/variable-width ancient sandstone flagstones with narrower dust-filled joints (`1.45 px` nominal vs R1's `3.2 px`), subtle hairline cracks, windblown sand film, and fine dark desert pebble grit.
9. `public/assets/pillars_treasury/hall_pillars_normal.png` (`4,511,366 B`, sha256 `417db828b70a68912557de465816d8c6afba5c0c880e451e3fa1452604202946`)
10. `public/assets/pillars_treasury/hall_pillars_orm.png` (`2,649,459 B`, sha256 `edfe9f7e491e75fe265b45725e92a6a99a7c18e1e7eca042da6957181edda6c8`)
11. `public/assets/pillars_treasury/manifest.json` — updated `hall_pillars` texture byte/MB/sha256 entries only (`totals.textureMb = 21.616`).
12. `reports/pillars/round2-art.md` (and `reports/pillars/round2-horizon-cull.md` inherited from `51739d55`).

## Final `2720x1530` `film` Stills (Seed = 42, Code `c628d101c5df`)

- `pillars.s04`: `r2-art-final-pillars.s04-film.png` (`2720x1530`, 16 samples, 142.49 s) — file sha256 `7dd7a8d332659686bbf7077f8748e6cf9b3355d52e1f7bc33141d22b427512c6`, pixels sha256 `b6ec4c83e586a80e1e0f932ec5e384bfb67dcb0a20cb0981bfadc5425356c1a8`.
- `corridors.pillars`: `r2-art-final-corridors.pillars-film.png` (`2720x1530`, 16 samples, 58.65 s) — file sha256 `3fce571d6d06deff7a5e1e1c8f326f646f007ddc8d5f09760705309d5dc99fde`, pixels sha256 `660596d66cd6977018d3e549dc6061f49b635005848d67d34aa8e7cab5905266`.
- Unmarked side-by-side comparisons (no grids/lines):
  - `r2-art-final-vs-r1-vs-s04.png` (left: preserved R1 final, center: R2 Art final, right: approved `S04`)
  - `r2-art-final-corridors-vs-r1.png` (left: preserved R1 regular final, right: R2 Art final `corridors.pillars`)

## Project-Wide Rough Total Verification (`config/showcase.json` `budgets.rough`: `<= 200,000` tris, `<= 100` draw calls, `<= 256 MB` textures)

1. **Code-built scene (`roomCulling.test.ts`)**:
   - All 9 rooms unculled: `origin/main` (`0fa3eb60`) `284` meshes / `149,668` tris -> `agent/pillars-r2-art` `289` meshes / `150,304` tris (**+5 meshes / +636 tris**; under `200,000` tris).
   - Room-culled `pillars, far door shut` (`[front, ramp, pillars, treasury, bridge]`): `origin/main` `149` meshes / `74,329` tris / `149` draw calls -> `agent/pillars-r2-art` `154` meshes / `74,965` tris / `154` draw calls. Note honestly that the shared project-wide draw call count across the 5 visible rooms is already `149` on `origin/main` (above the `100` rough target); this branch adds `+5` local meshes (`pillars` unit stays well within its local 35-draw-call / 16k-tri budget, `pillars.test.ts` PASS).
2. **Full browser scene with loaded Blender GLBs (`rough` tier, `window.__DTE__.info().stats`)**:
   - Whole-world loaded assets across all 9 rooms: `235,782` tris, `491` meshes, `49.818 MB` textures (well under `256 MB` budget), `42` lights.

## Checks

- `npm run typecheck`: PASS
- `npx vitest run src/scene/roomCulling.test.ts src/world/pillars/pillars.test.ts src/world/pillarsTreasury/blenderAssets.test.ts src/world/exterior/horizonLoader.test.ts`: 44/44 PASS
- `npm run walk`: PASS (all full-route, set-back, door-seal, mirror, and escape checks passed)
- Global exposure edits: None. Reference edits: None. R1 branches/proofs: Preserved untouched.
