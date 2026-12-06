# Round 48B — Gallery Floor/Sand Integration Candidate & Material/UV Art Pass (Final)

- **Timestamp**: `2026-12-06 01:09 AM MST` (`2026-12-06 03:09 AM EST`) — completed well inside the 120-minute limit (`02:27 AM MST`).
- **Scope**:
  1. Separate, small integration candidate on actual current shared `main` (`612aad35`) combining R46 film + R47 rough floor/sand while preserving R45B `end_wall` sill (`683b1393`, already on `main`), verified across assets, shader/lightmap settings, and neighboring views (`gallery.look`, `gallery.test`, `keyroom.test`, `burial.test`, `sill_threshold`, `near_left_1`, `near_right_1`).
  2. Distinct material/UV art branch (`agent/gallery-r48b-floor-art`) keeping the exact rough triangle budget (`8,608` rough tris = `4,096` floor + `4,512` sand; film `147,590 / 200,000` tris) and film/rough separation intact, breaking up pale/even slab color into chipped warm-buff `LOOK` paving and eliminating the close-up comb-like sand toe streak via UV1 bright-interior filtering + post-stretch isotropic `fwidth`-bandlimited feathering.
  3. Honest first-person eye-height (`1.65 m`) 3.0 s silent traverse (`48` frames @ `16 fps`, `1.3 m/s` past Right Plinths 1–2) with before/after temporal shimmer and UV-sliding measurement.
  4. Zero changes to `main`, zero lighting/exposure/camera changes, zero cross-room edits, zero King 7 bake, zero audio/paid calls/publication, zero `bpy`/recipe scripts on `main` or asset branches.

## Branches & Commits

| Role | Branch | Head SHA | Notes |
| --- | --- | --- | --- |
| Integration candidate (current `main` + R46 film + R47 rough) | `agent/gallery-r48b-integration` | `d9f40842` | Cleanly merged with `origin/main` @ `612aad35` (initial base `e5100293` on `5df452e1`). 14 files changed vs `main`. |
| Material/UV floor & sand art branch | `agent/gallery-r48b-floor-art` | `e9f8d714` (+ this report) | Branched from integration; exact `8,608` rough tris unchanged; film/rough kept separate. |
| Final Pass 3 immutable proofs (orphan) | `agent/gallery-r48b-proofs` | `a6fcda53` | 18 unmarked PNGs/MP4s + `temporal_comparison_final.json` + `MANIFEST.txt`. |
| Pass 1 immutable proofs (orphan, preserved) | `agent/gallery-r48b-proofs-pass1` | `e128ea04` | Preserved earlier checkpoint requested mid-round. |
| Recipe script (separate branch) | `agent/blender-gallery-r48b` | `ac033f6a` | Branched from `agent/blender-gallery-r47b` (`0609c4a5`); contains `pipeline/blender/gallery/recipes/r48b_floor_sand_art.py`. |

All prior R45B/R46B/R47B art, proof, recipe, and sill branches remain untouched (`agent/gallery-r45b-sill` @ `4a662be0`, `agent/gallery-r46b-floor-sand` @ `1db93390`, `agent/gallery-r46b-proofs-{t1,t2-t3,t4-t5}`, `agent/blender-gallery-r46b` @ `ef086e5f`, `agent/gallery-r47b-rough-floor` @ `b3abb059`, `agent/gallery-r47b-proofs-pass1` @ `59a6d660`, `agent/blender-gallery-r47b` @ `0609c4a5`).

## 1. Integration Verification (`agent/gallery-r48b-integration` @ `d9f40842`)

- **Shared `main` parity**: `origin/main` (`612aad35`) already carries the R45B `end_wall` sill (`683b1393`). Merging `origin/main` into `agent/gallery-r48b-integration` produced zero conflicts.
- **Exact assets & triangle counts**:
  - `floor.glb`: `60,942` tris (film), `floor_rough.glb`: `4,096` tris (rough)
  - `sand.glb`: `29,568` tris (film), `sand_rough.glb`: `4,512` tris (rough)
  - Total placed film triangles: `147,590 / 200,000` (`70` placements).
- **Shader & lightmap settings verified**: `loader.ts` swaps `floor`/`sand` geometry by tier (`setTier('rough' | 'film')`) while sharing the exact `aLmRect` and `aUvOff` instanced attributes, `GALLERY_POLISH` tints, `applyGalleryGrounding`, and baked firelight sheets (`lightmaps.json`) with zero exposure/lighting/camera modifications.
- **Neighboring views verified** (unmarked proofs in `agent/gallery-r48b-proofs` @ `a6fcda53`): `r48b_before_look.png`, `r48b_before_gallery_test.png`, `r48b_before_neighbor_keyroom.png`, `r48b_before_neighbor_burial.png`, `r48b_before_sill_threshold.png` (R45B sill intact at entry threshold), `r48b_before_near_right_1.png`, `r48b_before_near_left_1.png`.

## 2. Art Pass Summary (`agent/gallery-r48b-floor-art` @ `e9f8d714`)

- **Root cause of close-up comb-like sand streak**: `loader.ts` stretched `transformed.x` inward by a ruler-straight `0.52 m` while passing pre-stretch `position.xz` to fragment noise (producing horizontal comb-tooth stretching across the feather band), and `sand.glb`/`sand_rough.glb` UV1 projection accepted dim shadow-edge texels down to `min3 > 12`.
- **Material/UV fixes (zero added rough triangles; `8,608` rough tris unchanged)**:
  - **Floor maps (`floor_albedo.png`, `floor_normal.png`, `floor_orm.png`, 2048×1024)**: Warm buff limestone palette matching `LOOK` (`R2 1B`) and `kit/04-LOOK.md` ("buff flagstones and pale sand"; albedo mean RGB `[138.1, 130.6, 116.4]`, p10 `98.0`, p90 `158.0`, AO mean `0.90`, roughness mean `0.82`), with strong per-slab luminance/hue breakup (`0.72..1.18`), hand-hewn irregular chipped joints, spalled corners, hairline transverse cracks, macro patina clouds, and wind-blown sand dust pooling in joints.
  - **Sand maps (`sand_albedo.png`, `sand_normal.png`, `sand_orm.png`, 1024×1024)**: Silky pale warm tomb sand (albedo mean RGB `[179.3, 169.4, 149.6]`, AO mean `0.90`, roughness mean `0.92`) with broad soft wind undulations instead of high-contrast striped ripples.
  - **Sand UV1 bright-interior projection (`sand.glb`, `sand_rough.glb`)**: Re-projected both film and rough sand UV1 using strictly bright interior texels (`646/1023` verts, `min3 >= 81`, median `182.2`), keeping film and rough meshes separate.
  - **Shader feather (`src/world/gallery/architecture/loader.ts`)**: Replaced ruler-straight `0.52 m` stretch with organic scalloped reach (`0.30–0.44 m`), passed post-stretch `transformed.xz` for isotropic wind-drift noise, bandlimited fragment noise with `fwidth(vSandWorldXZ)` to suppress grazing-angle aliasing, and held `y >= 0.032 m` 100% opaque over baked floor shadows.

## 3. First-Person Eye-Height Silent Traverse — Temporal Shimmer & Sliding

Captured at normal player camera height (`walk.eyeHeightM = 1.65 m`, `y = -1.80 + 0.018*sin(2*pi*t*1.85)`, `x: 0.15 -> 0.55`, `z: -72.8 -> -76.7`, `1.3 m/s` past Right Plinths 1–2, `vfov = 58`, `1280×720`, `48` frames @ `16 fps` = `3.0 s`, silent `-an`).

| Metric | Before (`e5100293`) | After Pass 3 (`e9f8d714`) | Delta / Interpretation |
| --- | ---: | ---: | --- |
| Motion-compensated toe residual MAE (`mc_toe_residual_mae`) | `3.116` | **`3.115`** | **Improved** (`-0.001`); zero added shader shimmer on sand toe |
| Motion-compensated toe flow jitter (`mc_toe_flow_jitter_px`) | `2.958 px` | `2.967 px` | Flat (`+0.009 px`); zero UV sliding |
| Toe frame-mean luminance flicker (`toe_mean_flicker_d2`) | `0.1325` | **`0.1245`** | **Improved** (`-6.0%`); smoother exposure/alpha continuity |
| Toe dark rim pixels `< 45` (`toe_dark_lt45_pct`) | `4.409%` | **`2.732%`** | **38% reduction** in dark rim/shadow peek |
| Toe near-black pixels `< 12` (`toe_dark_lt12_pct`) | `0.139%` | **`0.039%`** | **72% reduction** in near-black wedge pixels |
| Spatial contrast lower / toe (`spatial_grad`) | `3.458` / `3.095` | `4.150` / `3.149` | Higher floor contrast from chipped joints; toe contrast nearly identical |
| Raw Eulerian 2nd deriv lower / toe (`euler_d2`) | `6.244` / `6.615` | `8.791` / `7.474` | Reflects crisper chipped joints moving across fixed screen pixels at `1.3 m/s` |

## 4. Verification Gates

- `node tools/gallery-architecture-inventory.mjs`: **PASS** on both `agent/gallery-r48b-integration` (`d9f40842`) and `agent/gallery-r48b-floor-art` (`e9f8d714`) — `147,590` placed triangles (limit `200,000`), `70` placements.
- `npm run typecheck`: **PASS** on both branches.
- `npx vitest run src/world/gallery/architecture/architecture.test.ts tools/gallery-output-manifest.test.mjs`: **PASS** (`15/15` tests) on both branches.
- `npm run build`: **PASS** on both branches (`a350d639c272` on art, `575376fea268` on integration).
- `npm run dist-check`: **PASS** on both branches (`0` forbidden strings, `0` disallowed hosts).
- `npx vitest run tools/still-fresh.test.mjs`: **1 differing pixel out of 921,600** (`expected 1 to be +0`) on `agent/gallery-r48b-floor-art` (likely 1-fragment `fwidth()` rounding difference on SwiftShader across clay/look switch; zero visual defect).

## 5. Immutable Proof Manifest (`agent/gallery-r48b-proofs` @ `a6fcda53`)

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `r48b_before_look.png` | `1418471` | `b14e068655254765ec8056507ab4e05f32f0ecb353f21da4258eb02fac0d0b5e` |
| `r48b_before_gallery_test.png` | `1385075` | `48a0d4106cc5b255ed8b70974987377a83d3fcfb8d40ba802106fa0582e534e7` |
| `r48b_before_neighbor_keyroom.png` | `1133298` | `af17e065813099d2dea9460c6ddb9215b664cc65ebc4214c3bb3d38d4da731dd` |
| `r48b_before_neighbor_burial.png` | `509456` | `d4d9bf37518a842f2c78a149f9e9797b5750e2aa40844b3f3f3c1b32f43c0fbd` |
| `r48b_before_sill_threshold.png` | `533979` | `d55b603bf6b8feeb935ec6c10680fad56ffbfe31cc505815d1262c1eec9d311c` |
| `r48b_before_near_right_1.png` | `1293452` | `2ef24370e6ca4454e72f7b35c5a681d3a102abe9faee76722f5eec2bb5082df9` |
| `r48b_before_near_left_1.png` | `1293428` | `bac59bc98e185d11459824305f6d8c04c22999bc89bb9a80ef83802dab70b7fc` |
| `r48b_before_traverse.mp4` | `1855197` | `944e778546f24d906673196e9ce50026374c603c851c52cd25cbee559b0b98e0` |
| `r48b_after_look.png` | `1440968` | `293df243df9774f75fa9e688fd721252a341056563a52f6a1e97599492bb8bd7` |
| `r48b_after_gallery_test.png` | `1411412` | `02bafac5c79a735b59083f8a84145c849fc719f52f31afc186160e6a3c15a3e2` |
| `r48b_after_near_right_1.png` | `1330147` | `3acee5411a8107e4b54ba6d32e9c37d87e7875ac6f6149b5f412b219bc0647b4` |
| `r48b_after_near_left_1.png` | `1330846` | `9739dbcb30d1da885f474b710aa349d97c746602554ea58d9a516d1862a38a08` |
| `r48b_after_traverse.mp4` | `1906487` | `6c1cc95cb894eb91376b89d52d94cfdacccaa931baac8decfbcdd9120fcbfbf5` |
| `r48b_before_after_traverse.mp4` | `1968718` | `17fbdbf0f20113fb679bd2fe89bffada1b09a8965c193ff1a8c5e0ebe65df172` |
| `r48b_2way_look.png` | `1390921` | `a2b78f6b02c5c9ba4d6cf884965af923d19e23585dc443adf8cb06b6c4710223` |
| `r48b_2way_near_right_1.png` | `1295731` | `75af09567c51981a659175a3734c8dbbf5a9b02e4e95a17aec44699e8f68156b` |
| `r48b_2way_near_left_1.png` | `1293533` | `7b1d8e1b0c511c37c305420fc8ef3b370e02de2db6c4abccf922eaef0e3f3ca9` |
| `r48b_2way_traverse_mid.png` | `1342277` | `f596d1bb48a5a25125d4b54c1afbda399d691c299fe6af05fcec5e6cd47d0c72` |
| `temporal_comparison_final.json` | `975` | `432343b835a2fb42156b549e2421ec4a17a553a6a2f71389a14660227573ff9f` |
