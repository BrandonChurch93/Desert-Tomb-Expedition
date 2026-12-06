# Treasury R15 — Locked-Baseline Isolation of Earthenware Jars & Linen

## Immutable Branches & Commits (No Merges from `main`)
- Locked production `origin/main` base for ALL FOUR sets (including shortened sconce `45132084`): `a4468e49b4bc790e9e4477708dc44c3e2182414e`
- Code-only minimal patch branch: `agent/treasury-r15-jars-code` `@ 11690b1a5d29f415391130ad9f95e7fe8d87c6ea`
  - Touches ONLY 5 files (`src/world/treasury/clayJars.ts`, `src/world/treasury/clayJars.test.ts`, `src/world/treasury/geometry.ts`, `src/world/treasury/materials.ts`, `src/world/treasury/textures.ts`), with zero proof files and zero changes to lights, fallen figure, puzzle, camera, walk, or sound.
- Proof-only branch: `agent/treasury-r15-jars-proofs` (this branch; zero code changes, all 4 sets preserved cleanly under `reports/treasury-r15-jars/`).
- Preserved rejected versions:
  - Set 1 (`vessel_only`, `set-1-vessel-only-{rough,film}/`): preserved as rejected-alone (upgraded ovoid vessels with legacy rigid cylinder cap; legacy cap still reads as a flat lampshade lid and clips `amphora_rear`'s ovoid rim).
  - Set 2 (`cloth_only`, `set-2-cloth-only-{rough,film}/`): preserved as rejected-alone (draped woven flax linen + braided hemp cord on legacy 7-point orange amphorae; legacy torus handles and wider shoulder poke through the draped skirt).
  - R6 alternative control (`lugged_amphora_limewash`) also remains preserved in `clayJars.ts` and verified by `clayJars.test.ts`.

## Verified Reference Inputs
- `Treasury-reference.png` (S05): SHA-256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`
- `04-LOOK.md`: SHA-256 `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`

## Identical-Light, Identical-Baseline Control Proof (All 4 Sets)
Every single control view where the 3 foreground earthenware jars are out of frame is **bit-for-bit identical** across all 4 sets (`set-0-untouched`, `set-1-vessel-only`, `set-2-cloth-only`, `set-3-combined`) at both `rough` and `film`:
- `rough`: `hall_control` (`e543256137a1`), `turn_away` (`93a023594fd7`), `chest_revealed` (`358e18f3068c`), `chest_empty` (`b018008309bc`).
- `film`: `hall_control` (`fa1a6b68597f`), `turn_away` (`b1a829a00fd1`), `chest_revealed` (`f77102329c06`), `chest_empty` (`d081e29e9fe6`).

## Views Compared Across All Four Sets (`rough` & `film`, 72 Unmarked PNGs)
1. `hall_control` (`pillars.s04`): Hall when jars are out of frame (bit-identical across all 4 sets).
2. `s05` (`treasury.s05`): Approved S05 still.
3. `entry` (`tick 9246`, walker `x = 5.386, z = -39.758, yaw = -1.483`): Actual doorway entry into Area 4a; all three foreground vessels are genuinely visible lower-right without steering.
4. `pass_first` (`tick 9296`, walker `x = 6.466, z = -39.852, yaw = -1.483`): First normal-speed pass at ordinary eye height.
5. `approach_look` (`tick 9332`, walker `x = 7.243, z = -39.92`, eye height `y = -1.90` looking toward `[9.35, -2.72, -38.22]`): Freely looking player approaching the jars and chests under the live carried torch, showing full floor-to-cloth silhouette of all three jars.
6. `near_jars` (`tick 9352`, walker `x = 7.674, z = -39.958`, camera `[7.65, -2.18, -39.55]` -> `[9.35, -2.72, -38.22]`): Close look at the 3 earthenware vessels and linen covers under the exact same live carried torch.
7. `turn_away` (`tick 10196`, walker `x = 8.568, z = -40.93, yaw = 1.078`): Actual player turning away on the return leg after jewel pickup (bit-identical zero-bleed control).
8. `chest_revealed` (`tick 9464`) & `chest_empty` (`tick 9764`): Chest interaction controls (bit-identical across all 4 sets).

## Side-by-Side Comparison Findings (Locked `a4468e49` Lighting)
- Set 0 (`untouched`): Faceted 7-point orange clay lathe, thick black cartoon crack lines, floating twin torus handles, and rigid flat beige `CylinderGeometry` cap.
- Set 1 (`vessel_only`, rejected-alone): Hand-turned handleless ovoid vessels (`hand_turned_ovoid_r7`) with warm sandstone-ochre / terracotta-blush / ash-buff kiln-fired clay PBR and sculpted dusty-sand foot collars flush on the real floor (`y = -3.500 m`, `gapMm = 0.0`). Fixes clay form/surface and grounding, but the untouched rigid cylinder cap still reads as a flat lampshade lid and clips `amphora_rear`'s ovoid rim.
- Set 2 (`cloth_only`, rejected-alone): 4-corner gravity-draped pleated woven flax-linen cover + 3-turn braided hemp cord, reef knot, and hanging tails on the untouched legacy amphorae. Fixes cloth material/drape, but the legacy orange cracked body remains mismatched and the legacy torus handles + wider shoulder poke through the draped cloth skirt.
- Set 3 (`combined`, selected on `agent/treasury-r15-jars-code` `@ 11690b1a`): Pairs the hand-turned ovoid vessels and sculpted dusty-sand foot collars with the tailored draped woven flax-linen covers and braided hemp cord. All three jars sit flush on the real floor (`-3.500 m`, `gapMm = 0.0`), the cloth reads as matte woven flax linen with pleated overhang and knotted braided cord with zero cloth-through-vessel clipping (`minClothClearanceMm > 0`), and both `rough` and `film` tiers hold cleanly across entry, eye-height pass, freely looking approach, close look, and S05.

## Verification
- Code branch `agent/treasury-r15-jars-code` (`11690b1a5d29f415391130ad9f95e7fe8d87c6ea`):
  - `npm run typecheck`: passed with zero errors.
  - `npx vitest run src/world/treasury/`: 7/7 test files, 29/29 tests passed (`clayJars.test.ts` confirms `gapMm = 0.0` on both code floor and `treasury.glb` floor `-3.500 m` plus zero cloth clipping; `sconceReach.test.ts` confirms shortened sconce behavior unchanged).
- Proof manifest: `reports/treasury-r15-jars/r15-manifest.json` (72 unmarked PNGs with exact byte sizes and SHA-256 hashes).
