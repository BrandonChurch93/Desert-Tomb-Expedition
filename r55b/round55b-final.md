# Gallery Weathering R55B — Final Report (Playable Cost & Distance LOD)

- **Timestamp**: 2026-12-06 ~05:33 AM MST (`America/Boise`)
- **Base (`origin/main`)**: `c9dd9c93`
- **Clean Reversible Candidate Branch**: `agent/gallery-r55b-rough-opt` @ `8822a12b1caa410a4d88758e4870d5131fc98e23`
  - **Files changed (4)**: `src/world/gallery/kings/roughLod.ts` (new), `src/world/gallery/kings/roughLod.test.ts` (new), `src/world/gallery/kings/loader.ts`, `src/world/gallery/index.ts`.
  - **Zero** changes to source `.glb` sculpts, textures, lighting, dust, camera, adjacent rooms, or `film` tier.
- **Proofs, Failures & Media Branch**: `agent/gallery-r55b-proofs`
- **Verified Reference Hashes (exact SHA-256)**:
  - `LOOK.png`: `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`
  - `04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`
- **Verification Gates (on `agent/gallery-r55b-rough-opt` @ `8822a12b1caa410a4d88758e4870d5131fc98e23`)**:
  - `npm run typecheck`: PASS (0 errors)
  - `npx vitest run src/world/gallery/ tools/gallery-output-manifest.test.mjs`: PASS (14 files, 68/68 tests, including `roughLod.test.ts`)
  - `npm run build`: PASS
  - Disk free verified (`1.9–2.0 GB` free on `/`); single render process at a time; no `main` push, no `bpy` merge, no sound, no paid calls, no deployment.

## 1. Triangle Excess Profiling on `origin/main` (`c9dd9c93`)

Measured main-pass triangles (`trianglesASample`, strictly `renderer.render(scene, cam)`, excluding auxiliary `envCapture` cubemap retakes) at `gallery.look` in default playable `rough` (`samples: 1`):
- **Total main-pass `trianglesASample`**: `1,138,724` (`drawCallsASample = 251`; auxiliary `envCapture` cubemap retake adds `824` draw calls on the initial lit frame, `3` on subsequent steady frames).
- **Figures dominate overwhelmingly (~77.4% of main-pass triangles)**:
  - **16 Gallery Kings**: `~881,042` triangles total:
    - Near/Mid Bays 1–4 (8 kings): `~441,260` tris (`king_left1` 45,608; `king7` 108,906; `king6` 48,200; `king2` 42,464; `king3` 44,130; `king4` 54,544; `king8` 57,592; `king5` 39,816).
    - Far Bays 5–8 (8 cloned MPFB kings at `18–29 m` in dark unlit far bays): `~439,782` tris (`king7_right5` 108,906; `king8_right7` 57,592; `king4_left8` 54,544; `king6_left5` 48,200; `king3_left7` 44,130; `king3_right8` 44,130; `king2_right6` 42,464; `king5_left6` 39,816).
- **All Gallery Architecture combined is only ~7.6% (`86,978` triangles)**:
  - `pillar`: `54,720` (`3,040 x 18`), `beam`: `17,416` (`8,708 x 2`), `torch`: `9,344` (`584 x 16`), `plinth_broken`: `2,020`, `sand`: `1,722`, `cobweb`: `960`, `plinth`: `450`, rest `< 350`.
- **Remaining ~15.0% (`~170,704` triangles)**: Gallery procedural fire/rubble/dust + adjacent visible Burial Chamber through far doorway + hands.

## 2. Clean Reversible Candidate: Gallery-Local `rough`-Only Distance LOD

Because figures dominate by 10x over architecture, we implemented a small, reversible, gallery-local `rough`-only runtime distance LOD (`src/world/gallery/kings/roughLod.ts`):
- Builds one cached, UV-island-preserving vertex-clustered `BufferGeometry` per shared king source geometry in memory (zero `.glb` edits).
- Active **only** in `tier === 'rough'`; `film` tier always restores 100% full original sculpts (verified: `film` `trianglesASample = 1,138,724`, unchanged).
- Bay 1 (`left_1`, `right_1`) is **pinned full** at all distances; hysteresis (`farSwitchM = 15.5 m`, `nearSwitchM = 14.0 m`, `cellSizeM = 0.032 m`) keeps Bays 1–4 100% full at `gallery.look` and upgrades every far king to 100% full detail 4 bays before the player reaches it.

### Before vs After Cost & Visual Fidelity (`origin/main` `c9dd9c93` vs `8822a12b1caa410a4d88758e4870d5131fc98e23`, `1280x720`, `rough`)

| View | Base Tris | Candidate Tris | Delta Tris | Draw Calls | Pixel `mean_abs` | `% px > 2` | `% px > 8` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `look` (`rough`) | `1,138,724` | `830,810` | `-307,914 (-27.04%)` | `251 -> 251` | `0.001922` | `0.0245%` | `0.0109%` |
| `mid` (`z=-78.0`) | `866,396` | `682,987` | `-183,409 (-21.17%)` | `206 -> 206` | `0.004997` | `0.0557%` | `0.0280%` |
| `far` (`z=-80.5`) | `761,336` | `625,743` | `-135,593 (-17.81%)` | `181 -> 181` | `0.005743` | `0.0842%` | `0.0363%` |
| `near_left` | `566,326` | `441,363` | `-124,963 (-22.07%)` | `183 -> 183` | `0.003014` | `0.0436%` | `0.0135%` |
| `near_right` | — | — | — | — | `0.001819` | `0.0203%` | `0.0097%` |
| `look` (`film`) | `1,138,724` | `1,138,724` | `0 (0.00%)` | `251 -> 251` | full sculpts | protected | protected |

- **Repeatable 10-draw `gallery.look` render cost (SwiftShader CPU, `1280x720`, no headset FPS claim)**:
  - Unchanged `rough`: mean `2403.79 ms`, median `2371.74 ms` (`2352.83..2548.01`)
  - Candidate `rough`: mean `2365.33 ms` (`-38.46 ms / -1.60%`), median `2355.47 ms` (`2244.57..2492.83`).
- **Mid-walk transitions in both directions (live clock, NO clock freeze)**:
  - `r55b/media/r55b_cand_rough_walk_fwd_back.mp4` & `r55b_cand_rough_walk_strip.png` (20 frames, `tick 126..240`, forward `z=-71.5 -> -82.0` and back `z=-82.0 -> -71.5`): smooth, symmetric triangle transitions (`823,964 -> 616,361 -> 823,964`), zero visible pop, live dust and flames advancing naturally.

## 3. Useful Failed Trial (Rejected): Aggressive Coarse LOD (`cell=0.095 m`, `far=7.5 m`)

Archived unmarked in `r55b/failures/r55b_pair_fail_{look,mid}.png`:
- Cuts `look` triangles to `462,504` (`-59.4%`) and `mid` to `367,883` (`-57.5%`), **but visibly fails art quality**:
  - `look`: `mean_abs = 0.835603` (435x worse), `>8 = 2.4774%`, `max = 215`.
  - `mid`: `mean_abs = 0.860012` (172x worse), `>8 = 1.9376%`, `max = 203`.
  - **Visible defect**: coarse `0.095 m` clustering splits UV1 lightmap seams on lit mid-bay kings (King 6, King 3, King 4, King 5), drawing visible dark cracks down their torsos and faces. Rejected in favor of the conservative `0.032 m / 15.5 m` candidate.
