# Treasury Graphics Round 2 — Trial 2: Clay Jars, Weathered Linen Covers & Braided Hemp Cords

Branch: `agent/treasury-r1`  
Reference: `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`)  
Scope: Isolated clay amphorae, draped linen covers, and neck binding cords only. Zero global lighting, route, framing, hero chest/cloth/jewel, figure, or mask changes.

## What Changed

1. **Weathered clay jar surface (`clayAmphora` in `src/world/treasury/textures.ts` & `materials.ts`)**:
   - Enriched mottled dusty sandstone-ochre and kiln-fired ochre-terracotta tonal variation, pronounced potter's wheel horizontal striations, base/shoulder grime, and branching weathered crack networks readable at walker height.
   - Raised `bumpScale` (`0.032 -> 0.068`, `roughness: 0.94`) and enabled `vertexColors: true`.
2. **Organic hand-thrown clay geometry & tonal variety (`src/world/treasury/geometry.ts`)**:
   - Added subtle wheel-throwing rib undulations (`Math.sin(vy * 36)`) alongside hand-built wall irregularity, foot/skirt contact AO vertex colors, and per-jar clay tonal variety (front jar dusty pale sandstone-ochre, mid jar warmer mottled terracotta, rear jar cool dusty clay) matching S05.
   - Extended `mergeGeometryParts` to preserve optional `color` attributes (defaulting to white `1,1,1` for parts without vertex colors).
3. **Weathered woven taupe linen covers & braided hemp cords (`jarLinen` in `textures.ts`, `linenCloth` in `materials.ts`, `buildDrapedJarCloth` in `geometry.ts`)**:
   - Added dedicated `jarLinen` procedural PBR weave (dusty weathered taupe-buff linen with visible warp/weft grain and mottled dust/grime) so the covers no longer read as pale smooth plastic.
   - Added vertex-colored pleat crease shading, neck-cinch AO, and hem dust shading to `buildDrapedJarCloth`, and widened skirt shoulder clearance (`baseRadius = neckR + 0.009 + flare * 0.178`) to eliminate shoulder poke-through.
   - Wrapped 3 prominent vertex-colored warm braided hemp twine turns (`neckR + 0.022`, `tube = 0.0095`, 0 extra draw calls) around each cinched jar neck.

## Verification

- `npm run typecheck`: PASS
- `npx vitest run src/world/treasury/treasury.test.ts src/world/pillarsTreasury/blenderAssets.test.ts`: 13/13 PASS across `rough`, `preview`, and `film` tiers (budgets respected).
- Unmarked proofs (`preview` tier, `1280x720`, exact matched `tick = 2`):
  - `reports/treasury-r2/r2_trial2_walker.png` — sha256 `6eea3470d11b02a500cd273caabd7f87c050b6c58c31a3e151b4089907dd1b7d`
  - `reports/treasury-r2/r2_trial2_jars_close.png` — sha256 `4c39b22bf76b42f574a7b7a58783f28a0ff6b839f739106086b2d8849b36bde0`
  - `reports/treasury-r2/r2_trial2_s05.png` — sha256 `ef0a56704243c70448588acb97e7ca8a23b7c70771e22422b5d55421914580b8`
