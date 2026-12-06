# Gallery R64B — Right 1 Angular Sand Edge Fix (Final Report & Methodology)

- **Timestamp**: `2026-12-06 10:16 AM MT`
- **Code branch**: `agent/gallery-r64b-right-sand` @ `78c5d481f5ed3106f17d296453cd6392cc10d882` (branched off `origin/main` @ `9cb5c2e9`)
- **Immutable proofs branch**: `agent/gallery-r64b-proofs`
- **R63B D status**: `agent/gallery-r63b-occluded-save` (`a8f39551`) remains a candidate, untouched and uninstalled.
- **Approved references verified (unchanged)**:
  - `LOOK` (`references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`) — `sha256: fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`
  - `S08` (`references/approved/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png`) — `sha256: 52c5393d00997e1df23b66484790e74402c8ab1b3ca3eeb3439ec668a621d4ea`
  - `kit/04-LOOK.md` — `sha256: 5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`

## 1. Root-Cause Isolation on `origin/main` (`9cb5c2e9`)

Measuring `public/assets/gallery/architecture/sand.glb` (world offset `[0, -3.5, -87.35]`) against `world/layout.json` and the Right 1 plinth (`[3.45, -3.15, -75.4]`, front-aisle corner at `(2.65, -74.80)`) in code revealed a two-part fault in ordinary play (`tier = 'rough'`):

1. **Self-folding backface-culled triangles from `applySandEdgeFeather` (7 flipped triangles in Right 1)**:
   - In `src/world/gallery/architecture/loader.ts`, `applySandEdgeFeather` slides low sand vertices inward toward the wall by `0.52 * (1 - smoothstep(0.0, 0.055, ly))` using raw vertex height `ly`.
   - Along Right 1's sand skirt, the native `sand.glb` grid has non-monotonic column-3 furrow dips behind column-2 ridges:
     - `wz = -73.47..-74.28`: `v554` (`wx = 2.598, ly = 0.0127`) slides `-0.43 m` inward past `v559` (`wx = 2.441, ly = 0.0367`).
     - `wz = -76.90..-77.39`: `v604` (`wx = 2.440, ly = 0.0143`) slides `-0.41 m` inward past `v597` (`wx = 2.269, ly = 0.0370`).
   - Because `d(tx)/d(wx)` goes negative, **7 triangles fold over themselves and become backface-culled**, exposing sharp polygonal sawtooth tears right along the sunlit aisle edge of Right 1.
2. **Coarse V-notch at the Right 1 front-aisle plinth corner `(2.65, -74.80)`**:
   - The native mesh drops into a low, faceted triangular trough right where the sand bank wraps around the front-aisle corner of the Right 1 plinth, reading as an angular step from both standing and eye-height passing angles.

## 2. Comparison with Best Earlier Sand Treatment (`R61B` @ `ccb31ba3`)

Capturing `origin/agent/gallery-r61b-right-sand-subdiv` (`ccb31ba3`) on the exact same Right 1 eye-height angles (`right1_eye_approach`, `right1_eye_side`, `right1_eye_passing`) showed that R61B's coarse subdivision softened the corner slightly, **but left the `applySandEdgeFeather` self-folding sawtooth tears intact** because the shader still drove the inward slide from non-monotonic raw vertex height `ly`.

## 3. Art Change Implemented (`agent/gallery-r64b-right-sand` @ `78c5d481`)

Four gallery-only files changed:
- `src/world/gallery/architecture/right1SandEdge.ts` (new):
  - Performs a **conformal 2-pass Red-Green local subdivision** strictly inside Right 1's world region (Pass 1: `wx in [1.65..3.85], wz in [-77.70..-73.20]`; Pass 2: `wx in [2.35..3.22], wz in [-75.25..-74.45]`), producing zero T-junctions and adding `+541` triangles (`+0.047%`, `+0` draw calls) in `rough`.
  - Applies a monotonic height floor to eliminate the column-3 furrow dips behind column-2 ridges.
  - Smoothly fills the Right 1 front-aisle plinth corner V-trough around `(2.65, -74.80)`.
  - Computes a strictly decaying per-vertex `aSandLip = 1.0 - smoothstep(0.0, 0.42, distFromEdge)` (`-1.0` everywhere outside Right 1) so `d(tx)/d(wx) >= 1` across the entire Right 1 skirt, reducing flipped/folded triangles from **7 to 0**.
  - Leaves every vertex, normal, and attribute outside Right 1 bit-for-bit untouched.
- `src/world/gallery/architecture/loader.ts`:
  - Extends `applySandEdgeFeather` with `aSandLip` and uniform `uRight1SandFix`, preserving the original `0.52 m` inward slide and `0.036 / 0.046` opacity cutoff so dark baked floor shadows remain 100% covered.
  - Swaps `arch_sand` between `sandRoughGeom` (`uRight1SandFix = 1`) for non-film tiers and the untouched native `sandFilmGeom` (`uRight1SandFix = 0`) for `tier === 'film'` via `setTier(tier)`.
- `src/world/gallery/index.ts`:
  - Tracks `currentTier`, applies `loaded.setTier(currentTier)` on architecture load, and forwards `setTier(tier)` to `builtArch?.setTier(tier)`.
- `src/world/gallery/architecture/right1SandEdge.test.ts` (new):
  - Unit test proving the legacy height-driven feather flips triangles on the column-3 furrow dip, `buildRight1SandEdgeGeometry` reduces flipped count to `0`, Left 1 (`wx < 0`) is bit-for-bit untouched with `aSandLip = -1`, and Right 1's corner trough is smoothly raised.

## 4. Documented Rejected Intermediate Take (`r64b_v1` Bad Picture)

In our first iteration (`r64b_v1`), we reduced the inward slide from `0.52 m` to `0.42 m` and raised the alpha fade cutoff from `0.036/0.046` to `0.050/0.062`. Inspecting `r64b_v1/right1_eye_side.png` side-by-side immediately exposed a **dark baked-floor-shadow fringe** peeking out underneath the shortened sand skirt. We kept `r64b_v1` in the immutable proofs as the documented bad take (`compare_bad_v1_vs_v2.png`) and corrected `r64b_v2` to keep the original `0.52 m` slide and `0.036/0.046` alpha cutoff while using the fold-free monotonic `aSandLip`.

## 5. Verification, Pixel Diffs & Controls (`r64b_v2` vs `origin/main` `9cb5c2e9`)

- **Typecheck & Tests**: `npm run typecheck` PASS; `npx vitest run src/world/gallery/` PASS (**13/13 files, 64/64 tests**).
- **Triangle & Draw-Call Delta**:
  - `rough`: `+541` triangles (`+0.047%`), `+0` draw calls.
  - `film`: `+0` triangles (`1,138,724`), `+0` draw calls (`251`).
- **Pixel Diffs (`r64b_v2` vs `origin/main` @ `9cb5c2e9`)**:
  - `standing_look_film` (untouched film control): `mean = 0.000014`, `max = 11`, `0.000% > 5`
  - `left1_eye_side` (opposite base preserved): `mean = 0.001378`, `max = 2`, `0.000% > 5`
  - `left1_eye_passing` (opposite base preserved): `mean = 0.001056`, `max = 2`, `0.000% > 5`
  - `right1_eye_side` (target fault fixed): `mean = 2.809`, `20.287% > 5`
  - `right1_eye_passing` (target fault fixed): `mean = 2.730`, `20.371% > 5`
  - `right1_eye_approach` (target fault fixed): `mean = 1.599`, `12.193% > 5`
  - `standing_look_rough` (standing look clean): `mean = 0.573`, `3.173% > 5`
- **Silent Eye-Height Clips (`ffprobe` verified)**:
  - `right1_eye_clip.mp4`: `960x540`, `h264`, `18 fps`, `36 frames` (`2.0 s`), `0` audio streams, `1,423,292` bytes. 6-frame motion strip visually inspected: smooth sand edge along the full eye-height pass with zero popping, folding, or dark fringe.
  - `left1_eye_clip.mp4`: `960x540`, `h264`, `18 fps`, `36 frames` (`2.0 s`), `0` audio streams, `1,440,778` bytes. Opposite base visually preserved throughout the pass.

## 6. Immutable Original Proofs Inventory (`agent/gallery-r64b-proofs`)

| Path on `agent/gallery-r64b-proofs` | Bytes | SHA-256 |
|---|---:|---|
| `main_baseline/standing_look_rough.png` | 1,448,301 | `0e547b1d7fc7b513515846f65dba297f7c6d9f082639ebc861c327fdccb39516` |
| `main_baseline/standing_look_film.png` | 1,389,499 | `6b5be1f85bd87609c5b8ed6d8a3d1d97e2af347ec2c8e05d751a9893bfdffc17` |
| `main_baseline/right1_eye_approach.png` | 1,493,238 | `3561a7e529f268bcca9982401ca4b16f8570f04cee640e7ab50da8eb1751f932` |
| `main_baseline/right1_eye_side.png` | 1,646,375 | `e27f58f258e0a952fe83932182041dd1724a79afd4a6c435502b0abf3bd8d8a1` |
| `main_baseline/right1_eye_passing.png` | 1,551,608 | `7b12d2aea420cd7101ff370c969912432dcdd64ac2d485a1cc59db93dab59e68` |
| `main_baseline/left1_eye_side.png` | 1,693,220 | `0a92208b0fd0725be88f89250653633fd1f8a0f2b342252f7efde107d874fb37` |
| `r61b_best_earlier/right1_eye_approach.png` | 1,505,383 | `5e2b86c4b55cad258b3c3282a03df27f52e2e7470c858b00b756a2a303f7f34e` |
| `r61b_best_earlier/right1_eye_side.png` | 1,656,801 | `5e0bf14000a149347ead5c4d0b1adc120b15ea4d72c3e339fe60faf337a47bcf` |
| `r61b_best_earlier/right1_eye_passing.png` | 1,560,312 | `29b111b22f91d135e4931f70e7ba5b6924f6dfc2d46607e30e461fa01722c322` |
| `r64b_v1_bad_take/standing_look_rough.png` | 1,455,368 | `01edf596cbf52d910ef8d3e9fc800fadfa01783e70380111f66208efc57ecc33` |
| `r64b_v1_bad_take/right1_eye_side.png` | 1,627,328 | `26106809c1fd1446141bf976fd6c17478f03eaea6e429b2a2d0443d9b517d154` |
| `r64b_v2_final/standing_look_rough.png` | 1,454,339 | `da4a715aa1e21b920021f43eace60382c7543c6a441ba46655008398475357c0` |
| `r64b_v2_final/standing_look_film.png` | 1,389,494 | `c744dba056eba81b491522093d30dda1ac8d7da229b5de5007ef6065ef355975` |
| `r64b_v2_final/keyroom_threshold.png` | 1,092,248 | `626eb0f6ae78d924a59855d1c9212c10e32ca15adcd1e933b9c24ed3ad365992` |
| `r64b_v2_final/right1_eye_approach.png` | 1,500,982 | `3828643fc97b9231dc482d3bec665a54077d077d54fed7d40ee1961df35f83aa` |
| `r64b_v2_final/right1_eye_side.png` | 1,646,251 | `f670a36fff2f8ccbd08b5f64b8427d83994cee59726837da788e88ac32333a5c` |
| `r64b_v2_final/right1_eye_passing.png` | 1,553,241 | `c45cd44a76c70d332f13139814abd146410c58a41e9967ab9f69a4f16f14f60f` |
| `r64b_v2_final/right1_eye_lookback.png` | 1,259,545 | `12718270eebae987fec91bf14fa4f4162e41d0dfe76181a97279d8f0b3590f4e` |
| `r64b_v2_final/left1_eye_side.png` | 1,693,228 | `bb7b3c52ed51dc9b7412af3853184036887f954baa8c7689fcd8d00109c64283` |
| `r64b_v2_final/left1_eye_passing.png` | 1,581,879 | `d8c09747f2817bd98387eba2ec38654c1ae400d8d78db38bb4522a98edc988c0` |
| `r64b_v2_final/right1_eye_clip.mp4` | 1,423,292 | `45c178b576f59bbdfabb5ecc63cf5c13a1b954a7304a105d6600513cf8f612d8` |
| `r64b_v2_final/left1_eye_clip.mp4` | 1,440,778 | `45ddb1fb08c68136af47fbb2ff8631385061868685d10ec2935a984d69f61717` |
| `comparisons/compare_main_r61b_r64b_v2.png` | 2,154,651 | `638eea73c44cb4d036ef0f0be9a36a40f4067b97ab2f7a90440f60c08e21a53c` |
| `comparisons/compare_bad_v1_vs_v2.png` | 888,156 | `618105371ff9801a9179602b9131f819526596fbeb8d2e817248680be33cc34e` |
| `comparisons/compare_standing_vs_LOOK_S08.png` | 1,168,617 | `f5fe324bab27290dd80e961216c0d004b133bc32a0382b78f2f5f08ae961bb46` |
| `comparisons/compare_controls_left1_threshold.png` | 702,041 | `42dc119c610108301ec48959817cebb5e7727573f17cd9db5643c5e5cad0b448` |
| `comparisons/right1_clip_6frame_strip.png` | 1,251,823 | `43236e50bcdb1f4e7f022188467718bb60aa3c022b9fe1a8bef3a44ae579df43` |
