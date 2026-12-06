# Gallery South Wall R71B — Production-Mesh Lintel-Rim Raycast Audit & Local Fix

## Scope
Focused audit and smallest local geometric fix for the R70B `+Z` structural rim (`z = -70.00 m`) above the Key Room exit lintel (`y = -1.50 m`), keeping the canonical `1.00 × 2.00 × 0.30 m` slab body (`z ∈ [-70.30, -70.00]`), the `6 cm` recessed carved relief panel (`z = -70.06`), and open/half/shut controls intact. No changes to lighting, sound, `references/`, `world/layout.json`, `main`, or the canonical camera.

## Production-Mesh Raycast Audit (Player Eye Height `y = -1.85 m`)
Rays cast from 8 eye-height cameras (4 Key Room, 4 Gallery) across a `21 × 79` interior doorway-width target grid (`x ∈ [-0.495, 0.495]`, `y ∈ [-3.45, +0.45]`, `z = -70.00`) against production `bk_keyroom_shell` and `bk_keyroom_doorframes` from `public/assets/bridge_keyroom/keyroom.glb`.

### R70B Baseline (unclamped `+Z` rim, `polygonOffset (2, 2)`)
| State | Camera (`y = -1.85 m`) | Exposed Double-Face Rays | Exposed `y` Range | Concealed Coplanar Rays (`bk_keyroom_doorframes`) | Concealed `y` Range | Clean Visible Rim Rays |
| --- | --- | ---: | --- | ---: | --- | ---: |
| open | `keyroom_close_center` `[0, -1.85, -67.80]` | 80 | `[-1.00, -0.05]` | 74 | `[-1.50, -1.05]` | 57 (above ceiling) |
| open | `keyroom_mid_center` `[0, -1.85, -65.50]` | 84 | `[-1.05, -0.05]` | 70 | `[-1.50, -1.10]` | 57 (above ceiling) |
| open | `keyroom_close_left` `[-0.75, -1.85, -67.80]` | 80 | `[-1.00, -0.05]` | 74 | `[-1.50, -1.05]` | 57 (above ceiling) |
| open | `keyroom_close_right` `[0.75, -1.85, -67.80]` | 80 | `[-1.00, -0.05]` | 74 | `[-1.50, -1.05]` | 57 (above ceiling) |
| half | `keyroom_close_center` `[0, -1.85, -67.80]` | 78 | `[-1.00, -0.50]` | 40 | `[-1.50, -1.05]` | 114 |
| half | `keyroom_mid_center` `[0, -1.85, -65.50]` | 82 | `[-1.05, -0.50]` | 36 | `[-1.50, -1.10]` | 114 |
| half | `keyroom_close_left` `[-0.75, -1.85, -67.80]` | 78 | `[-1.00, -0.50]` | 40 | `[-1.50, -1.05]` | 94 |
| half | `keyroom_close_right` `[0.75, -1.85, -67.80]` | 78 | `[-1.00, -0.50]` | 40 | `[-1.50, -1.05]` | 94 |
| shut | All 4 Key Room cameras | 0 | — | 21 | `[-1.50, -1.50]` | 151–190 |
| open/half/shut | All 4 Gallery cameras | 0 | — | 0 | — | 0 |

**Finding:** On the Key Room side in `open` and `half`, `78–84` rays hit exposed coplanar double faces (`+Z` structural rim coplanar with `bk_keyroom_shell` at `z = -70.00`) above the `bk_keyroom_doorframes` lintel moulding (`y ∈ [-1.05, -0.05]`). An additional `36–74` coplanar rays (`y ∈ [-1.50, -1.05]`) are concealed behind `bk_keyroom_doorframes`. On the Gallery side, `0` exposed and `0` concealed coplanar rays occur in all states because the `+Z` rim sits behind the `30 cm` slab body (`z = -70.30`).

### R71B Result (`syncExitSlabRimToLintel`, `polygonOffset` removed)
| State | Camera (`y = -1.85 m`) | Exposed Double-Face Rays | Concealed Coplanar Rays (`y = -1.50` seam) | Clean Visible Rim Rays |
| --- | --- | ---: | ---: | ---: |
| open | All 4 Key Room cameras | 0 | 0 | 0 |
| half | `keyroom_close_center` / `keyroom_mid_center` | 0 | 4 (`[-1.50, -1.50]`, occluded by doorframe) | 114 |
| half | `keyroom_close_left` / `keyroom_close_right` | 0 | 4 (`[-1.50, -1.50]`, occluded by doorframe) | 94 |
| shut | `keyroom_close_center` / `keyroom_mid_center` | 0 | 21 (`[-1.50, -1.50]`, occluded by doorframe) | 190 |
| shut | `keyroom_close_left` / `keyroom_close_right` | 0 | 21 (`[-1.50, -1.50]`, occluded by doorframe) | 151 |
| open/half/shut | All 4 Gallery cameras | 0 | 0 | 0 |

## Smallest Local Correction
1. `src/world/keyroom/exitSlab.ts`: Removed `polygonOffset` from `buildExitSlabMesh`; recorded `rimStartVertex` and `rimBaseY` on `geo.userData`; exported `syncExitSlabRimToLintel(mesh, slabCenterY, lintelY)` clamping only the 16 `+Z` perimeter rim vertices to `worldY <= lintelY` (`-1.50 m`) while keeping the full canonical `1.00 × 2.00 × 0.30 m` slab body (`z ∈ [-70.30, -70.00]`) and recessed relief panel (`z = -70.06`) intact.
2. `src/world/mechanisms/mechanismLoader.ts`: Wired `syncExitSlabRimToLintel` into both `slab.mesh.onBeforeRender` and `syncCallbacks` (`mountGildedDoors` now returns `{ count, sync }`, using `lintelY = cfg.spec.openCenterY - cfg.spec.height / 2 = -1.50`).
3. `src/world/mechanisms/mechanismLoader.test.ts`: Added travel-loop unit check verifying every `+Z` rim vertex stays `<= -1.5 + 1e-5` across all `keyRoomDoorDropProgress` values (`0..1..0`).

## Verification Gates
- `TMPDIR=/dev/shm ./node_modules/.bin/tsc --noEmit`: PASS (0 errors).
- `TMPDIR=/dev/shm ./node_modules/.bin/vitest run src/world/gallery/southWall.test.ts src/world/mechanisms/mechanismLoader.test.ts src/world/blockout.test.ts src/world/out-of-reach.test.ts`: PASS (4 files, 26 tests).

## Full-Game Unmarked Stills & Exact Harness Boundary
- **What IS the full game:** All 8 stills were rendered by the unmodified `Engine` (`scene: 'blockout'`, `mode: 'capture'`, `tier: 'preview'` 4 samples, `1280×720`, real production `keyroom.glb`, real Gallery bay assets, real lighting/fog/torches, and R71B `exitSlab.ts` + `mechanismLoader.ts`) in headless Playwright Chromium (`SwiftShader` WebGL) served via Vite (`127.0.0.1:4179`).
- **What is NOT live gameplay:**
  - `r71b_gallery_test.png` (`S08` canonical Gallery) and `r71b_keyroom_test_s07.png` (`S07` canonical Key Room, door shut) were captured through the unmodified `index.html?mode=capture&scene=blockout` `window.__DTE__` capture API (`dte.still('gallery.test')` / `dte.still('keyroom.test')`).
  - The 6 matched doorway state stills (`r71b_keyroom_{open,half,shut}.png` and `r71b_gallery_{open,half,shut}.png`) instantiated the unmodified `Engine` in-page (`new Engine(cfg, { seed: 1922, preset: 'heavy-test', mode: 'capture', tier: 'preview', scene: 'blockout' })`), set `walkSim.state.mechanisms.keyRoomDoorDropProgress` directly to `0.0` (`pivotY = -0.50`), `0.5` (`pivotY = -1.50`), and `1.0` (`pivotY = -2.50`) with `keyRoomWallTorchesLit = [true, true]`, `keyRoomCeilingDropM = 0`, `roomCullingEnabled = false`, `setHandsMounted(false)`, and positioned the camera via `engine.setCamera(...)` at player eye height `y = -1.85 m` (`vfov = 55°`):
    - Key Room side: `pos = [0, -1.85, -67.80]`, `lookAt = [0, -1.55, -70.00]`, `vfov = 55°`
    - Gallery side: `pos = [0, -1.85, -72.80]`, `lookAt = [0, -1.85, -70.15]`, `vfov = 55°`
  - Render hardware is software WebGL (`SwiftShader`, `preview` tier 4 samples), not Quest 3 XR hardware.

### Artifact Manifest (Unmarked Stills)
| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `r71b_gallery_test.png` | 1218782 | `ee1e2f09eee1aa93fe1a206f0b3baa627db10e99f4308748f7da375984bc7c02` |
| `r71b_keyroom_test_s07.png` | 902992 | `3dc176b58a530013b6da4635e2b7b9260afc424ed56333f9d8ac93fde40f73ef` |
| `r71b_keyroom_open.png` | 631061 | `f2ae8d1d66a5f9e0a3bf70d3f375c1853b12cbf03adace6533d6464f79d690cb` |
| `r71b_keyroom_half.png` | 571663 | `b3dc8351916da860647efbeedf51d746774884da230027a9f28407640923c3b7` |
| `r71b_keyroom_shut.png` | 567392 | `46fec6eb338efa8f50c22f7a1ad8c92b4626747a54dd488ae886fc0fa3dd9f0c` |
| `r71b_gallery_open.png` | 452487 | `19985dbf6c456193b4be449900be64e5db30684f48bf9a73e2906e6694b20f71` |
| `r71b_gallery_half.png` | 396474 | `5e728bc86424753a834b32261e7d727c04309c50defef582873582262d679226` |
| `r71b_gallery_shut.png` | 357810 | `97a728b7176e6f7fcb55e8821500a03b4109f01c17b846d81e87c6c109daf5fc` |

## Visual Inspection Summary (Unmarked, against `kit/04-LOOK.md` & `gallery.test`)
- `r71b_gallery_test.png`: Matches approved `S08` Gallery target with warm sandstone corbel housing, unbroken north/south bands, and zero clipping or lighting drift.
- `r71b_keyroom_test_s07.png`: Canonical `S07` Key Room shut view shows flush `6 cm` stone rim framing the recessed carved relief panel (`z = -70.06`) with zero z-fighting.
- `r71b_keyroom_open.png` / `r71b_keyroom_half.png` / `r71b_keyroom_shut.png`: Zero exposed double faces or z-fighting above the lintel in all three states; `bk_keyroom_shell` masonry is completely clean above the doorframe; half-open (`pivotY = -1.50`) cleanly reveals the recessed carved relief and flush perimeter rim descending inside the opening; shut (`pivotY = -2.50`) seals cleanly with the ringed disc relief intact.
- `r71b_gallery_open.png` / `r71b_gallery_half.png` / `r71b_gallery_shut.png`: Overhead corbeled sandstone housing conceals the raised slab in open, and the `30 cm` limestone slab descends cleanly through half to shut with zero gaps or coplanar artifacts.
