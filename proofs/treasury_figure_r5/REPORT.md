# Treasury Fallen Figure — Round 5 Rough-Only Mesh & Loaded-Room Budget Proof

## Summary & Preserved Branches
- **R4 branches preserved untouched**:
  - `agent/treasury-figure-r4-install` (`aa66fd91`)
  - `agent/treasury-figure-r4-art` (`84b2eea9`)
  - `agent/treasury-figure-r4-proofs` (`a4064bae`)
- **R5 branches**:
  - `agent/treasury-figure-r5-rough` (`d77cef05`): clean rough-install branch (zero `bpy` files, zero licence lines, zero room/chest/jars/lights changes). Loads `public/assets/pillars_treasury/treasury_fallen_figure_rough.glb` on `tier === 'rough'` (with safe fallback to full GLB then original stand-in) while keeping `preview`/`film` on the **byte-identical** R4 full-detail film GLB.
  - `agent/treasury-figure-r5-art` (`24e86b02`): feature-preserving Blender `4.5.17 LTS` decimation pipeline (`pipeline/blender/treasury/build_treasury_figure_r5_rough.py`) + promoted rough GLB.
  - `agent/treasury-figure-r5-proofs`: immutable proof bundle with all 3 trial GLBs (`16k`, `13k`, `10k`), raw metrics JSONs, and unmarked side-by-side comparison plates across S05 fixed, at-the-floor, and passing-the-shoulder (real walker height `y = -1.85 m`).

## Byte-Identical Film Provenance & References
- **R4 full-detail film GLB (byte-identical)**: `public/assets/pillars_treasury/treasury_fallen_figure.glb` (`1,136,996` B, `31,822` tris, `1` mesh, `1` draw call, `COLOR_0`, sha256 `4e72a8ec0d697201b0fb9f6f7370dc905db89609044db2bcd186e4b922031f11`).
- **Promoted R5 rough GLB**: `public/assets/pillars_treasury/treasury_fallen_figure_rough.glb` (`549,336` B, `13,000` tris, `1` mesh, `1` draw call, `COLOR_0`, sha256 `1fb4eb680c9ea9082b14d9392d61357dc0afb806c35ec804d55cdd0347b70b5a`).
- **MPFB provenance**: MPFB v2.0.18 CC0 (`mpfb2-v2.0.18.tar.gz`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`), Blender `4.5.17 LTS`, external MakeHuman asset packs: `none`.
- **Verified S05 key & look bible**: `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (`7,027,206` B, sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`) and `kit/04-LOOK.md`.

## Actual Loaded-Room Totals vs Treasury Unit Rough Limits
From `src/world/treasury/spec.ts`: `TREASURY_BUDGET.unitMaxTriangles = 35,000`, `unitMaxDrawCalls = 35`, `maxTriangles = 200,000`.
Measured live via `tools/treasury-exhibit-check.mjs` (loaded Area 4a room shell + interactive chest/jewel + jars + wheel + lights, zero changes to chest, jars, room, or lights):
- Base loaded room without fallen figure: **`17,951` tris** (`13` draw calls, `18` batches), leaving **`17,049` tris** rough headroom for the fallen figure.

| Variant | Figure Tris | Reduction | Exhibit Loaded Room Tris | Headroom vs 35,000 | Live `rough` Room Tris | BVH Shell Overlaps | Floor Gap (`<= 3 mm` verts) | Wall Gap (`<= 3 mm` verts) | Crown Gap | Wheel Clearance | File Size | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| R4 Film (byte-identical) | 31,822 | 0.00% | 49,773 | -14,773 (OVER) | 49,987 (`film`) | 0 | +0.08 mm (25) | +0.05 mm (24) | +2.03 cm | +3.94 cm | 1,136,996 B | `4e72a8ec0d697201b0fb9f6f7370dc905db89609044db2bcd186e4b922031f11` |
| `rough_16k` trial | 15,599 | -50.98% | 33,550 | +1,450 | 32,692 | 0 | +0.08 mm (25) | +0.05 mm (12) | +2.03 cm | +3.94 cm | 641,952 B | `66e2b5cc6c836a4c6f82befac2b4f43923e8eb54a4dcedeaa4c52206c9483ef1` |
| **`rough_13k` [PROMOTED]** | **13,000** | **-59.15%** | **30,951** | **+4,049** | **30,093** | **0** | **+0.08 mm (25)** | **+0.05 mm (12)** | **+2.03 cm** | **+3.94 cm** | **549,336 B** | **`1fb4eb680c9ea9082b14d9392d61357dc0afb806c35ec804d55cdd0347b70b5a`** |
| `rough_10k` trial | 9,800 | -69.20% | 27,751 | +7,249 | 26,893 | 0 | +0.08 mm (25) | +0.05 mm (12) | +2.34 cm | +3.90 cm | 436,628 B | `c27cbf185e62986dfc19cd66c4f0f151e980d1718264f8314438cf42ab703045` |

## Visual & Structural Selection Rationale
- **`rough_13k` (`13,000` tris) promoted**: Visually indistinguishable from R4 Film (`31,822` tris) in S05 fixed view (`plate_1_s05_fixed.png`), at the floor (`plate_2_at_the_floor.png`), and passing the shoulder at real walker height `y = -1.85 m` (`plate_3_passing_shoulder.png`). Preserves silhouette, facial planes, beard, all 13 crown rays, three concentric broad-collar tiers, articulated fingers, crisp vertical skirt pleats, planted right sole (`+0.08 mm`), and upper-back wall contact (`+0.05 mm`), while leaving **`+4,049` tris headroom** under the `35,000` unit rough limit (`14` draw calls, `19` batches; `treasury-exhibit-check.mjs` closed/open/taken stages all pass with chest & jewel interactive).
- **`rough_10k` (`9,800` tris) kept as trial**: Begins to flatten the three concentric broad-collar tiers and introduces a mild shading pinch on the left skirt pleat at close range.
- **`rough_16k` (`15,599` tris) kept as trial**: Virtually identical to `rough_13k` at walker height while leaving only `+1,450` tris headroom.

## Automated Checks
- `npx vitest run src/world/treasury/fallenFigureAsset.test.ts src/world/treasury/treasury.test.ts`: **10/10 passed** (verifying `rough` loads `_rough.glb` once, `film` loads byte-identical `.glb` once, safe fallback chain, single dispose, and chest/jewel intact).
- `npm run build`: **passed** (`dist/` built cleanly).
- `node tools/treasury-exhibit-check.mjs out/work/treasury_figure_r5/exhibit_r5`: **passed** (`closed: 30,951 tris / 14 calls`, `open: 30,951 tris / 14 calls`, `taken: 28,891 tris / 12 calls`, `0` missing requests, `0` console/page errors).
