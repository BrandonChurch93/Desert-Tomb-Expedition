# Treasury Fallen Figure — Round 7 Narrow Verification & Contact Audit

## Scope & Controls
- Base commit verified: `origin/main` @ `bcfa363d` (latest shared loader `src/world/treasury/fallenFigureAsset.ts` with `dustFallenGold` directional-dust finish).
- Preserved untouched: R4 (`aa66fd91`, `84b2eea9`, `a4064bae`), R5 (`d77cef05`, `24e86b02`, `85e3e994`), R6 (`c2cbda46`, `4089e95b`, `65183030`) GLBs and trial originals. No mesh edits, no room/light/texture changes, no install onto `main`.
- References: `kit/sheets/treasury.md`, `kit/04-LOOK.md`, verified S05 key (`references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png`, sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`).

## 1. Resolution of `12.81 cm` Rough vs `3.04 cm` Film Crown-to-Wall Clearance
- **Verdict: 100% measurement-selection difference — ZERO crown rays lost on `r6_slump_rough_13k.glb`. No mesh change warranted.**
- `build_treasury_figure_r6.py` measured `local_gltf_pts.y >= 1.38`, which includes the rear rim of the **crown band** around the occiput (`3.040 cm` from `z = -42.25 m`).
- `build_treasury_figure_r6_rough.py` measured `world_pts.y >= -2.18`, which under the slumped tilt selects only the elevated **sun-crown rays** (`12.809 cm` from `z = -42.25 m`).
- Under identical selections on `r6_slump_film.glb` (`31,822` tris) vs `r6_slump_rough_13k.glb` (`13,000` tris):
  - Blender `world y >= -2.30` (full crown band + rays): `3.040 cm` vs `3.040 cm` (`0.000 mm` diff).
  - Blender `world y >= -2.18` (elevated sun rays): `12.809 cm` vs `12.809 cm` (`0.000 mm` diff).
  - Head+crown Hausdorff (`y >= -2.28`): mean `0.216 mm`, `p99 = 3.183 mm`, max `4.267 mm`; highest ray tip (`max_y = -2.0504 m`) and leftmost ray tip (`min_x = 9.1169 m`) match to `0.000 mm`.
  - Live Three.js `figureContact()` (`top - 0.10 m`): `10.0277 cm` (film) vs `10.0277 cm` (rough) — identical to 16 decimal places. Visually indistinguishable in `plate_1_crown_film_vs_rough_dusted_and_low.png`.

## 2. Support Contact Audit (Part-by-Part in Blender & Live Three.js on `origin/main`)

| Variant | Blender Wall Contact Part (`+0.08 mm` solved) | Blender Wall Patch (`<= 3 mm` / `<= 10 mm`) | Blender Bare `basemesh` Wall Min | Live Three.js `backGap` (`origin/main`) | Live Three.js `soleGap` (`origin/main`) | Live Three.js `crownClearance` (`top-10cm`) | Live Three.js `nearestWheelVertex` |
|---|---|---|---|---:|---:|---:|---:|
| `r5_rough_ctrl` (`origin/main`) | Upper-back robe | — | — | `+0.05 mm` | `+0.08 mm` | `10.10 cm` | `3.94 cm` |
| `r6_slump_film` (31,822 tris) | `REG_robe_upper_back_collar` | 9 v (`5.12 × 5.05 cm`) / 29 v (`11.98 × 8.81 cm`) | `42.74 mm` | `-26.86 mm` | `+1.75 mm` | `10.03 cm` | `7.92 cm` |
| `r6_slump_rough` (13,000 tris) | `REG_robe_upper_back_collar` | 9 v (`5.12 × 5.05 cm`) / 29 v (`11.98 × 8.81 cm`) | `42.74 mm` | `-26.86 mm` | `+1.75 mm` | `10.03 cm` | `7.92 cm` |
| `r6_twist_film` (31,822 tris) | `REG_robe_upper_back_collar` | 12 v (`7.23 × 5.47 cm`) / 28 v (`12.47 × 8.07 cm`) | `40.72 mm` | `-27.65 mm` | `-0.22 mm` | `8.82 cm` | `5.02 cm` |

- **Anatomical wall bearing**: In both `r6_slump` and `r6_twist`, the load is carried by a real, multi-vertex **upper-back / scapula draped-robe bearing patch** (`5.12–7.23 cm × 5.05–5.47 cm` within `3 mm`), NOT hair, NOT beard (`20.1 cm` clear), NOT crown band (`3.04–3.07 cm` clear), and NOT an isolated vertex. Bare `basemesh` sits `4.07–4.27 cm` off the wall because under-robe back skin is culled and the lateral deltoid sits forward of the posterior scapula curve.
- **CRITICAL LIVE-THREE.JS CATCH**: `build_treasury_figure_r6.py` inverted `m_loader` using Blender's extrinsic `XYZ` (`Rz @ Ry @ Rx`), whereas Three.js `Euler(-0.22, -0.12, 0.32, 'XYZ')` is intrinsic `XYZ` (`Rx @ Ry @ Rz`). On the latest shared loader (`origin/main` @ `bcfa363d`), this residual rotation mismatch pushes the upper-back robe **`-2.69 cm` (`r6_slump`) / `-2.77 cm` (`r6_twist`) INTO the north carved wall** and lifts `r6_slump`'s right sole `+1.75 mm`.

## 3. Latest Shared Loader, Rough Cost & Interactive Chest (`origin/main` @ `bcfa363d`)
- `npx vitest run src/world/treasury/fallenFigureAsset.test.ts src/world/pillarsTreasury/blenderAssets.test.ts`: **15/15 passed**.
- `node tools/treasury-exhibit-check.mjs` (rough tier):
  - `closed`: `30,951` tris (`+4,049` headroom vs `35,000`), `14` draw calls, `19` batches, `shell: true`.
  - `open` (`pry_treasury_chest`): `30,951` tris, `14` calls, `open: true`.
  - `taken` (`take_treasury_jewel`): `28,891` tris, `12` calls, `open: true`, `taken: true`.

## 4. Drop-In Recommendation & Weak Points (Do Not Install Yet)
- **Recommendation: HOLD drop-in installation of the current R6 GLBs until a minimal intrinsic-Euler re-bake (1-line fix in `bake_compatible_and_export` using `Rx @ Ry @ Rz` matching `THREE.Euler('XYZ')`) + chest/toe protection tweak on `rough_13k` is authorized.** Keep `origin/main`'s R5 GLBs (`+0.05 mm` wall / `+0.08 mm` floor) live in the meantime.
- **Weak points to address before install**:
  1. **Live Three.js `-2.69 cm` wall penetration & `+1.75 mm` sole lift** from Blender-extrinsic vs Three.js-intrinsic `XYZ` Euler inversion in `bake_compatible_and_export`.
  2. **Close-range `rough_13k` faceting on chest/collar (`-2.72 < y < -2.42`) and toes** visible in `plate_1` and `plate_2` (unprotected band between head and skirt pleat groups).
  3. **Stepped shoulder-cape / deltoid edge** visible at close range on both film and rough (`plate_1`).
  4. **Elevated left foot** in `r6_slump` (right heel carries full floor load while left foot clears the floor due to `+27.5°` lateral roll).
