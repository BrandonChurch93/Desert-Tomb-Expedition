# Round 47B — Heartbeat #1 (Pass 1: Attribution, Rough-Only Floor+Sand LOD & 3-Way Motion Check)

- **Timestamp**: `12:18 AM MST` (within 20-min heartbeat window from `12:01 AM MST`; 120-min limit `2:01 AM MST`)
- **Branch**: `agent/gallery-r47b-rough-floor` (branched from `agent/gallery-r46b-floor-sand` @ `1db93390`)
- **Assets / code commit**: `9ce37c28`
- **Pass 1 proof branch**: `agent/gallery-r47b-proofs-pass1` @ `59a6d660` (all 15 matched unmarked originals + 5 unmarked 3-way side-by-side composites + `MANIFEST.txt`)
- **Preserved branches (untouched)**:
  - `agent/gallery-r46b-floor-sand` @ `1db93390` (all 5 R46B trials preserved; Trial 5 assets @ `6e76ff53`)
  - `agent/gallery-r46b-proofs-t1` @ `19a94328`, `agent/gallery-r46b-proofs-t2-t3` @ `cec6d082`, `agent/gallery-r46b-proofs-t4-t5` @ `a0be41f6`
  - `agent/blender-gallery-r46b` @ `ef086e5f`
  - `agent/gallery-r45b-sill` @ `4a662be0` (separate limestone sill on `origin/main` `48221df3`)
- **Scope discipline**: Only rough-only `floor_rough.glb` + `sand_rough.glb`, manifest update, tier-selection wiring in `loader.ts`/`index.ts`, and read-only `renderAttribution` diagnostic in `engine.ts`/`interface.ts`. Full Film Trial 5 (`floor.glb`, `sand.glb`), beams, sill, paint, lights, and kings are untouched.

## 1. Rough-Tier Pass Attribution (`still('gallery.look')`, `1280x720`, 1 sample, `shadowMap.enabled = false`)

| Pass Group | Shared Baseline (`origin/main` `48221df3`) | Film Trial 5 (`6e76ff53`, full floor+sand `62,336` tris) | R47B Rough (`9ce37c28`, rough floor+sand `8,608` tris) |
|---|---|---|---|
| `reflection_cubemap` (6 faces @ `256x256`) | `784` draws / `2,416,331` tris | `784` draws / `2,780,003` tris (69.6%) | `784` draws / `2,457,635` tris (`-322,368` tris vs T5) |
| `camera_sample_0` (`1280x720`, 1 sample) | `253` draws / `1,151,650` tris | `253` draws / `1,212,262` tris (30.4%) | `253` draws / `1,158,534` tris (`-53,728` tris vs T5; `+6,884` / `+0.60%` vs main) |
| `post_or_sum` (PMREM + post + screen) | `30` draws / `267` tris | `30` draws / `267` tris | `30` draws / `267` tris |
| `pmrem_or_lightmap` (setup) | `23` draws / `46` tris | `23` draws / `46` tris | `23` draws / `46` tris |
| `shadows` (`shadowMap.enabled = false`) | `0` draws / `0` tris | `0` draws / `0` tris | `0` draws / `0` tris |
| `multisampling` (`1` rough vs `16` film) | `0` extra samples | `0` extra samples | `0` extra samples |
| **Total submitted (`still('gallery.look')`)** | **`1,090` draws / `3,568,294` tris** | **`1,090` draws / `3,992,578` tris** | **`1,090` draws / `3,616,482` tris (`-376,096` tris/frame vs T5)** |

## 2. Unit & Top-Geometry Attribution of `camera_sample_0`

- **Dominant units (Trial 5 `camera_sample_0`, `1,206,588` attributed vs `1,212,262` actual = 99.5%)**:
  - `area_7_gallery`: `1,102,144` tris (`91.3%`)
  - `area_8_burial`: `45,382` tris (`3.8%`)
  - `area_6_keyroom`: `18,416` tris (`1.5%`)
  - `area_4_pillars`: `13,352` tris (`1.1%`)
  - `exterior_desert_horizon`: `9,744` tris (`0.8%`)
  - `area_5_bridge`: `5,296` tris (`0.4%`)
- **Dominant sub-units inside `area_7_gallery`**:
  - **`gallery_in_work_kings`**: `16` draws / **`846,554` tris (`70.2%` of sample)** — `king7` (`217,812`), `king3_form` (`132,390`), `king8` (`115,184`), `king4` (`109,088`), `king6` (`96,400`), `king_right2` (`84,928`), `king5` (`79,632`), `king_left1_1` (`37,248`). **Kings dominate rough triangle cost — we report their measured cost rather than cutting visible floor features to mask it.**
  - **`gallery_architecture`**: `67` draws / `160,974` tris in Trial 5 (`13.3%`, of which `arch_floor` `32,768` + `arch_sand` `29,568` = `62,336` = `5.17%`), reduced to `8,608` tris (`0.74%` of sample: `arch_floor` `4,096` + `arch_sand` `4,512`) in R47B rough.
  - **`gallery_bay_left_1_built`**: `6` draws / `45,608` tris (`3.8%`).
  - **`gallery_fire_and_air`**: **`147` draws (`46%` of sample draws)** / `33,012` tris (`2.7%`).

## 3. 3-Way Fixed + Motion Comparison (`origin/main` vs Film Trial 5 vs R47B Rough)

- **Views captured** (all matched `1280x720`, rough tier, unmarked):
  - `look` (`gallery.look`): MAIN `1,151,650`, T5 `1,212,262`, ROUGH `1,158,534` tris (`253` draws)
  - `near_left_1` (`p=[-0.60,-2.05,-72.8], lookAt=[-2.55,-3.25,-76.4], vfov=58`): MAIN `914,702`, T5 `975,314`, ROUGH `921,586` tris (`215` draws)
  - `near_left_2` (`p=[-0.95,-2.05,-76.4], lookAt=[-2.45,-3.25,-80.4], vfov=58`): MAIN `867,324`, T5 `927,936`, ROUGH `874,208` tris (`203` draws)
  - `near_right_1` (`p=[+0.60,-2.05,-72.8], lookAt=[+2.55,-3.25,-76.4], vfov=58`): MAIN `1,034,976`, T5 `1,095,588`, ROUGH `1,041,860` tris (`215` draws)
  - `near_right_2` (`p=[+0.95,-2.05,-76.4], lookAt=[+2.45,-3.25,-80.4], vfov=58`): MAIN `919,178`, T5 `979,790`, ROUGH `926,062` tris (`203` draws)
- **Visual findings (inspected directly)**:
  - Film Trial 5 (`62,336` tris) and R47B Rough (`8,608` tris, `-86.2%`) are nearly indistinguishable (`MAE = 2.36–4.68 / 255`): stone courses, sand toes, and walked floor height (`Y min=-0.0097, med=-0.0003, max=0.0096 m`) are preserved.
  - **Dark crescents through motion (honest finding)**: Zero pitch-black wedges (`<12` is `0.00%–0.03%`, identical to `origin/main`) return beneath any plinth. However, in close-up motion (`near_left_2`, `near_right_2`), a narrow **dark-brown feathered fringe** along the outermost 15 cm sand-to-floor toe lip is visible in both Film Trial 5 and R47B Rough (absent in `origin/main`).
- **Next step (Pass 2)**: Test raising the rough-only `sand_rough.glb` UV1 lit-interior threshold (`min3 > 12` -> `min3 > 70`) and keeping toe normals gently upward (`nrm_y >= 0.96`) to see if the rough toe fringe clears completely without touching Film Trial 5, then run all 6 validation gates, archive the recipe separately on `agent/blender-gallery-r47b`, and deliver `"final"`.
