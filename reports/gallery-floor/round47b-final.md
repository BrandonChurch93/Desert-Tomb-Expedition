# Round 47B — Final Report: Rough-Tier Attribution, Cheaper Rough-Only Floor+Sand LOD & 3-Way Plinth-Motion Comparison

- **Completed**: `12:25 AM MST` (24 min elapsed from `12:01 AM MST`; well within 120-min limit `2:01 AM MST`)
- **Delivery branch**: `agent/gallery-r47b-rough-floor` (branched from `agent/gallery-r46b-floor-sand` @ `1db93390`)
- **Assets & code commit**: `9ce37c28`
- **Immutable proof branch**: `agent/gallery-r47b-proofs-pass1` @ `59a6d660` (15 matched unmarked originals + 5 unmarked 3-way composites + `MANIFEST.txt`)
- **Separate recipe branch**: `agent/blender-gallery-r47b` @ `0609c4a5` (`pipeline/blender/gallery/recipes/r47b_rough_floor_sand_build.py`, branched from `agent/blender-gallery-r46b` @ `ef086e5f`; kept untracked on `agent/gallery-r47b-rough-floor`)
- **Preserved branches (all untouched)**:
  - `agent/gallery-r46b-floor-sand` @ `1db93390` (all five R46 trials preserved; Trial 5 assets @ `6e76ff53`)
  - `agent/gallery-r46b-proofs-t1` @ `19a94328`, `agent/gallery-r46b-proofs-t2-t3` @ `cec6d082`, `agent/gallery-r46b-proofs-t4-t5` @ `a0be41f6`
  - `agent/blender-gallery-r46b` @ `ef086e5f`
  - `agent/gallery-r45b-sill` @ `4a662be0` (separate limestone sill on `origin/main` `48221df3`)
- **Scope discipline**: Full Film Trial 5 (`floor.glb`, `sand.glb`, and all PBR maps), beams, sill, paint, lights, and kings are untouched. No writes to `main`, no audio, no paid calls.

## 1. Rough-Tier Pass Attribution (`still('gallery.look')`, `1280x720`, 1 sample, `shadowMap.enabled = false`)

Measured directly with read-only `Engine.renderAttribution('gallery.look')` (wrapping `WebGLRenderer.render` per pass without altering rendering):

| Pass Group | Shared Baseline (`origin/main` `48221df3`) | Film Trial 5 (`6e76ff53`, full floor+sand `62,336` tris) | R47B Rough (`9ce37c28`, rough floor+sand `8,608` tris) | Delta (R47B Rough vs Trial 5) |
|---|---|---|---|---|
| `reflection_cubemap` (6 faces @ `256x256`) | `784` draws / `2,416,331` tris | `784` draws / `2,780,003` tris (`69.6%`) | `784` draws / `2,457,635` tris (`68.0%`) | `0` draws / **`-322,368` tris** (`6 × 53,728`) |
| `camera_sample_0` (`1280x720`, 1 sample) | `253` draws / `1,151,650` tris | `253` draws / `1,212,262` tris (`30.4%`) | `253` draws / `1,158,534` tris (`32.0%`) | `0` draws / **`-53,728` tris** (`+6,884` / `+0.60%` vs main) |
| `post_or_sum` (PMREM + post + screen) | `30` draws / `267` tris | `30` draws / `267` tris | `30` draws / `267` tris | `0` draws / `0` tris |
| `pmrem_or_lightmap` (setup) | `23` draws / `46` tris | `23` draws / `46` tris | `23` draws / `46` tris | `0` draws / `0` tris |
| `shadows` (`shadowMap.enabled = false`) | `0` draws / `0` tris | `0` draws / `0` tris | `0` draws / `0` tris | `0` |
| `multisampling` (`1` rough vs `16` film) | `0` extra samples | `0` extra samples | `0` extra samples | `0` |
| **Total submitted (`still('gallery.look')`)** | **`1,090` draws / `3,568,294` tris** | **`1,090` draws / `3,992,578` tris** | **`1,090` draws / `3,616,482` tris** | **`0` draws / `-376,096` tris/frame** |

Key pass finding: `reflection_cubemap` (6 cube faces at `256x256`) accounts for **71.9% of draws (`784 / 1,090`) and 68.0–69.6% of submitted triangles** on a cold `still('gallery.look')` rough capture. Cutting rough-only floor+sand by `53,728` tris saves `7 × 53,728 = 376,096` submitted triangles per frame across the 6 reflection faces plus the camera sample.

## 2. Unit, Sub-Unit & Top-Geometry Attribution of `camera_sample_0`

Scene-walk attribution of `camera_sample_0` on Trial 5 (`1,206,588` attributed vs `1,212,262` WebGL actual = `99.5%` match):

### Top Units (`camera_sample_0`, Trial 5)
| Unit | Draws | Triangles | Share of Sample |
|---|---:|---:|---:|
| `area_7_gallery` | `270` | `1,102,144` | `91.3%` |
| `area_8_burial` | `21` | `45,382` | `3.8%` |
| `area_6_keyroom` | `7` | `18,416` | `1.5%` |
| `area_4_pillars` | `6` | `13,352` | `1.1%` |
| `exterior_desert_horizon` | `1` | `9,744` | `0.8%` |
| `desert-tomb-blockout` (root) | `5` | `9,652` | `0.8%` |
| `area_5_bridge` | `4` | `5,296` | `0.4%` |
| `corridors_built` | `1` | `1,380` | `0.1%` |

### Sub-Units inside `area_7_gallery`
- **`gallery_in_work_kings`**: `16` draws / **`846,554` tris (`70.2%` of `camera_sample_0`)** — **dominant triangle unit**.
- **`gallery_architecture`**: `67` draws / `160,974` tris in Trial 5 (`13.3%`, of which Trial 5 `arch_floor` `32,768` + `arch_sand` `29,568` = `62,336` = `5.17%`), reduced to **`107,246` tris (`9.26%`)** in R47B Rough (`arch_floor` `4,096` + `arch_sand` `4,512` = **`8,608` tris = `0.74%`** of `camera_sample_0`).
- **`gallery_bay_left_1_built`**: `6` draws / `45,608` tris (`3.8%`).
- **`gallery_fire_and_air`**: **`147` draws (`46%` of sample draws)** / `33,012` tris (`2.7%`) — **dominant draw-call unit**.

### Top Geometries in `camera_sample_0` (Trial 5 vs R47B Rough)
| Geometry | Sub-Unit | Instances / Meshes | Triangles |
|---|---|---:|---:|
| `king7` (2 meshes) | `gallery_in_work_kings` | 2 | `217,812` |
| `king3_form` (3 meshes) | `gallery_in_work_kings` | 3 | `132,390` |
| `king8` (2 meshes) | `gallery_in_work_kings` | 2 | `115,184` |
| `king4` (2 meshes) | `gallery_in_work_kings` | 2 | `109,088` |
| `king6` (2 meshes) | `gallery_in_work_kings` | 2 | `96,400` |
| `king_right2` | `gallery_in_work_kings` | 1 | `84,928` |
| `king5` | `gallery_in_work_kings` | 1 | `79,632` |
| `arch_pillar` (`InstancedMesh`) | `gallery_architecture` | 18 | `54,720` |
| `king_left1_1` | `gallery_in_work_kings` | 1 | `37,248` |
| `arch_floor` (Trial 5 film -> **R47B rough**) | `gallery_architecture` | 1 | `32,768` -> **`4,096`** (`-87.5%`) |
| `arch_sand` (Trial 5 film -> **R47B rough**) | `gallery_architecture` | 1 | `29,568` -> **`4,512`** (`-84.7%`) |

**Cost conclusion**: Other units (`gallery_in_work_kings` at `70.2%` of camera triangles; `gallery_fire_and_air` at `46%` of camera draws; `reflection_cubemap` at `68–70%` of total frame triangles) dominate rough-tier cost. We report their exact measured cost rather than stripping visible stone courses, sand toes, or walked floor height to mask it.

## 3. Cheaper Rough-Only Floor+Sand Design (`9ce37c28`)

- **Full Film Trial 5 preserved intact**: `floor.glb` (`32,768` tris, `866,000` B) and `sand.glb` (`29,568` tris, `791,036` B) stay untouched for `film` and `preview` tiers.
- **Rough-only LODs added**:
  - `floor_rough.glb`: `NX=32, NZ=64` -> `4,096` tris (`2,145` verts, `111,564` B), sampling Trial 5's exact deterministic walked heightfield (`Y min=-0.0097, med=-0.0003, max=0.0096 m`, `mean nrm Y=0.9999`), sharing Trial 5's stone-course albedo/normal/roughness PBR maps and UV1 lightmap layout.
  - `sand_rough.glb`: `NX=14, NZ=72` per side ribbon + `NR=10, NA=24` center cone -> `4,512` tris (`2,465` verts, `126,856` B, `mean nrm Y=0.9873`), preserving Trial 5's exact asymmetric sand-toe silhouette, envelope, and `loader.ts:126` lit-interior UV1 projection.
- **Tier switching (`loader.ts` + `index.ts`)**: `loadGalleryArchitecture` loads both film and rough geometries for `floor` and `sand` and exposes `setTier(tier)`. `gallery/index.ts` swaps to `floor_rough.glb` + `sand_rough.glb` when `tier === 'rough'` and full Trial 5 `floor.glb` + `sand.glb` on `film`/`preview`.

## 4. 3-Way Fixed & Plinth-Motion Comparison (`origin/main` vs Film Trial 5 vs R47B Rough)

All 15 matched originals (`1280x720`, rough tier, unmarked) and 5 unmarked 3-way side-by-side comparisons (left = `origin/main` `48221df3`, middle = Film Trial 5 `6e76ff53`, right = R47B Rough `9ce37c28`) are pushed on `agent/gallery-r47b-proofs-pass1` @ `59a6d660`.

| View | Camera Pose (`p`, `lookAt`, `vfov=58`) | Draws | Tris (`main` / `T5` / `rough`) | T5 vs Rough MAE (`/255`) | Lower-Half `<12` (`main` / `T5` / `rough`) | Lower-Half `p1` Luma (`main` / `T5` / `rough`) |
|---|---|---:|---|---:|---|---|
| `look` | `gallery.look` | `253` | `1,151,650` / `1,212,262` / `1,158,534` | **`1.48`** | `0.00%` / `0.00%` / `0.00%` | `64.5` / `64.5` / `64.5` |
| `near_left_1` | `p=[-0.60,-2.05,-72.8], lookAt=[-2.55,-3.25,-76.4]` | `215` | `914,702` / `975,314` / `921,586` | **`2.08`** | `0.00%` / `0.00%` / `0.00%` | `80.8` / `75.8` / `75.5` |
| `near_left_2` | `p=[-0.95,-2.05,-76.4], lookAt=[-2.45,-3.25,-80.4]` | `203` | `867,324` / `927,936` / `874,208` | **`2.36`** | `0.00%` / `0.00%` / `0.00%` | `85.8` / `89.2` / `88.2` |
| `near_right_1` | `p=[+0.60,-2.05,-72.8], lookAt=[+2.55,-3.25,-76.4]` | `215` | `1,034,976` / `1,095,588` / `1,041,860` | **`2.21`** | `0.00%` / `0.00%` / `0.00%` | `77.8` / `74.5` / `74.5` |
| `near_right_2` | `p=[+0.95,-2.05,-76.4], lookAt=[+2.45,-3.25,-80.4]` | `203` | `919,178` / `979,790` / `926,062` | **`2.62`** | `0.00%` / `0.00%` / `0.00%` | `86.5` / `85.2` / `84.2` |

### Visual Findings (Direct Inspection)
- **Visual parity**: Film Trial 5 (`62,336` tris) and R47B Rough (`8,608` tris, `-86.2%`) are nearly indistinguishable across fixed `gallery.look` and all four close-up plinth-motion poses (`MAE = 1.48–2.62 / 255`), preserving the stone courses, worn bevel joints, asymmetric sand toes, and walked height.
- **Dark crescents through motion (honest finding)**: **No pitch-black crescents or wedges return** under any near-left or near-right plinth as the camera moves (`<12` luma is `0.00%` in all five views, matching `origin/main`; `darker-than-main` pixels with `luma < 45` and `delta > 25` are `0.00%` in all five views; lower-half `p1` luma is `74.5–89.2 / 255`). In close-up motion (`near_left_2`, `near_right_2`), a narrow, soft warm-brown contact shade (`p1 ~ 84–89 / 255`) is visible along the outermost feathered sand-to-floor toe transition over the recessed stone joints in both Film Trial 5 and R47B Rough where `origin/main` is flatter and brighter.

## 5. Validation Gates (All 6 PASS)

1. `node tools/gallery-architecture-inventory.mjs` -> **PASS** (`147,584 placed triangles; limit 200,000; 70 placements`)
2. `npm run typecheck` -> **PASS**
3. `npx vitest run src/world/gallery/architecture/architecture.test.ts tools/gallery-output-manifest.test.mjs` -> **PASS** (`15 / 15` tests)
4. `npm run build` -> **PASS** (`29.4 s`, `code c2ee6b32f38a`)
5. `npm run dist-check` -> **PASS** (`380 files`, `0` forbidden strings, `0` disallowed hosts)
6. `npx vitest run tools/still-fresh.test.mjs` (solo) -> **PASS** (`1 / 1` test, pixel-for-pixel match)

## 6. Source Manifest (`agent/gallery-r47b-rough-floor` @ `9ce37c28` + `agent/blender-gallery-r47b` @ `0609c4a5`)

| File | Branch | Size (Bytes) | SHA-256 |
|---|---|---:|---|
| `public/assets/gallery/architecture/floor_rough.glb` | `agent/gallery-r47b-rough-floor` | `111,564` | `c392ca9fe57d0d2e800861bc0f57c674971d1550bb4e75b5e2bd8c792006ed84` |
| `public/assets/gallery/architecture/sand_rough.glb` | `agent/gallery-r47b-rough-floor` | `126,856` | `79de32448077f7306345341e84f1c6a3a1b8b57bfc9b5a0a24011a8c3829bab6` |
| `public/assets/gallery/architecture/manifest.json` | `agent/gallery-r47b-rough-floor` | `15,342` | `f1eb8778de0807792721ede0d15917a87fdeffbd07d2ee0b295f5225f4c2a885` |
| `public/assets/gallery/architecture/floor.glb` (Trial 5 film, untouched) | `agent/gallery-r47b-rough-floor` | `866,000` | `83fd9bd6cdeb552ecc6e62391b00af03072b340b4d27aa46c64ed09cf86b7c9d` |
| `public/assets/gallery/architecture/sand.glb` (Trial 5 film, untouched) | `agent/gallery-r47b-rough-floor` | `791,036` | `ab8006a94ce2e42461fe3075f40f735169d45afdb70d1ff334178e03648eacdc` |
| `src/world/gallery/architecture/loader.ts` | `agent/gallery-r47b-rough-floor` | `31,299` | `f8d211e9dc1c8fc04a89c49b7afcc9feca42f79107a0d3b4f474f0f0be1a733d` |
| `src/world/gallery/index.ts` | `agent/gallery-r47b-rough-floor` | `13,029` | `085a67e1ce2d293ca869e3df1ccd4be5478097f20e0ff47da828616ea1e264ce` |
| `src/core/engine.ts` | `agent/gallery-r47b-rough-floor` | `127,141` | `e69f1e9186329f278b2018f31ee4dfdca02b1ace57d87c069fbcb837b51dceeb` |
| `src/capture/interface.ts` | `agent/gallery-r47b-rough-floor` | `5,711` | `6bf42cc9ca0ff598a7ef50406c061203d6ac3ce6ed4dc879c4fbde0363316a3b` |
| `pipeline/blender/gallery/recipes/r47b_rough_floor_sand_build.py` | `agent/blender-gallery-r47b` | `13,341` | `9784bd570a8ea653844e9b4fa41b19dc68179857243e6c46b624d77be2b4a97b` |

## 7. Picture Manifest (`agent/gallery-r47b-proofs-pass1` @ `59a6d660`, all unmarked)

| File | Size (Bytes) | SHA-256 |
|---|---:|---|
| `r47b_3way_look.png` | `3,423,400` | `36d08c788c846a4c7e0221d588eaa0d1114015b061c4990d2843f1303cd73ed7` |
| `r47b_3way_near_left_1.png` | `3,245,847` | `f2566c0cfe35a4b9325dfec7fac3aab775b5839fb5b185a426d316403890b477` |
| `r47b_3way_near_left_2.png` | `3,129,545` | `6be7614ec4e00a8c24794df1d8d70ac0e8d8e5fd903559e4b78078ac3b338d7e` |
| `r47b_3way_near_right_1.png` | `3,181,533` | `78f1cb2dfe1fd59e302f4903f92809ffa265c278152dc9cf024a27ccdbfaac89` |
| `r47b_3way_near_right_2.png` | `3,076,131` | `aec4318185688a42c77261406fb7a1b220b43126190b3fedebd39fc8d005a6d8` |
| `r47b_main_look.png` | `1,446,456` | `c106ceb5825aea600be10f0201cb7edb770a1cdc552e3425a5dda988bdc8817e` |
| `r47b_main_near_left_1.png` | `1,422,747` | `450616bb916e2816510abfa3eb5cdca5e111f9fc1b0c0af4e73c5a452453b5b3` |
| `r47b_main_near_left_2.png` | `1,341,010` | `29df3c3853edd391c4c2ebaa8a81174f127365ca1cd03ff2e636d478783b8ff7` |
| `r47b_main_near_right_1.png` | `1,365,352` | `9b1db2c955b2f422151612169a3b4e6a0645a1e7f315114f8f7d94772a0763a3` |
| `r47b_main_near_right_2.png` | `1,317,612` | `9ad82b2469e153004f37a907d7292888a5f5be29ca6f789712a554af1de43c93` |
| `r47b_rough_look.png` | `1,416,353` | `c8a675e1542b84f48fc3b67e7026134b344b8004db9631f85d76a84fbe918ebb` |
| `r47b_rough_near_left_1.png` | `1,291,592` | `14f8677c2cb74491c6c7fee2b4a90fec0a5fee96e9122e7120d733a83ecb2d8a` |
| `r47b_rough_near_left_2.png` | `1,278,585` | `7af9f2b01e159c002359d9a237614dc3eeef9cfaffd98a9bb2f4e592044cfea6` |
| `r47b_rough_near_right_1.png` | `1,291,129` | `55def3f51b3de7cc2a154a950758d730fdcf7a7c7dacf8bb031353af95345624` |
| `r47b_rough_near_right_2.png` | `1,279,928` | `15cf203befff604debfb577202538cd5d8bd0ec209f68809440d1a93e279570e` |
| `r47b_trial5_film_look.png` | `1,358,514` | `ff8046cffb75988c3e7c7e8661352df6dc495140602e61aa0e302bba2319162c` |
| `r47b_trial5_film_near_left_1.png` | `1,222,222` | `ccd4151e06bec2a3a76597e4ca0abf12f7f6b82f4db51db9c84ce12ca2234176` |
| `r47b_trial5_film_near_left_2.png` | `1,200,894` | `90b0e6a196ad8ce6c41997a6188a99a8494cce8aaac9045a59874fe5bb3a3c5f` |
| `r47b_trial5_film_near_right_1.png` | `1,205,474` | `b4a648193859da8444351217f29db94e54ad93ad12689b4764e88c749b052852` |
| `r47b_trial5_film_near_right_2.png` | `1,202,462` | `18fe1c2641f06f8da3182db6de9f04baa1aedf5e4e6f850d8d7d9fa1dfeb3f18` |
