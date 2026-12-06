# Gallery Weathering R54B — Final Report (Default Playable Walker)

- **Timestamp**: 2026-12-06 ~05:18 AM MST (`America/Boise`)
- **Base (`origin/main`)**: `02f650f4`
- **Clean 1-file Runtime Candidate Branch**: `agent/gallery-r54b-rough-seam` @ `76075361290f1ef8f2b7072f674a8d60f55fe5d0`
  - **Files changed (strictly 1)**: `src/world/gallery/polish.ts` (+32/-3)
  - **Zero** changes to `index.ts`, `loader.ts`, `main.ts`, `engine.ts`, `.glb`, textures, `manifest.json`, lights, exposure, reflections, or tier selection.
- **Preserved Prior Branches (untouched)**:
  - R53B film-only candidate: `agent/gallery-r53b-seam-main` @ `d662c4e771a977582495db8540bb6836c9816a75`
  - R53B proofs + R52B/R53B negatives: `agent/gallery-r53b-proofs` @ `3ea67e323433142036ecd8e9416d33f15ae4dfc6`
- **Verified Reference Hashes (exact SHA-256)**:
  - `LOOK.png`: `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`
  - `04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`
- **Verification Gates (on `agent/gallery-r54b-rough-seam` @ `76075361290f1ef8f2b7072f674a8d60f55fe5d0`)**:
  - `npm run typecheck`: PASS (0 errors)
  - `npx vitest run src/world/gallery/ tools/gallery-output-manifest.test.mjs`: PASS (11 files, 61/61 tests, including `plinthContact.test.ts`)
  - `npm run build`: PASS
  - Free disk verified (`2.0–2.2 GB` free on `/`); single render process at a time; no sound, no paid calls, no deployment, no `main` push.

## 1. Verified Playable (`rough`) Shader / Material / Geometry Path

Inspected `src/main.ts`, `src/core/engine.ts`, `src/world/gallery/index.ts`, `src/world/gallery/architecture/loader.ts`, and `src/world/gallery/polish.ts`:
- Default playable walker runs in `tier = 'rough'` (`samples: 1`, no film-only per-gold reflection cubemap retakes, no multi-sample jitter accumulation).
- In browser runtime, `loadGalleryArchitecture(...)` loads the **same** `arch_floor`, `arch_sand`, and `arch_plinth` geometry and materials in both `rough` and `film`, and runs `applyGalleryGrounding(material, polishUniforms, 'floor' | 'plinth')` in **both** tiers.
- Therefore, the default playable walker already executes the 16-plinth contact loop on `floor`/`sand` and the grounding shader on `plinth` in `rough`.
- **Conclusion on the film seam in play**: The branchless 4-sided local seam contact shade in `polish.ts` **is** the right, minimal, zero-geometry local solution for default `rough` play. It requires **no** extra collar geometry, **no** extra textures, **no** extra lights, **no** full-screen filter, **no** tier switch to `film`, and **no** film-only reflections. Removing the `uNearContactOn` film gate and using branchless `step()`/`mix()` makes it a single-file change (`src/world/gallery/polish.ts`) that works natively in `rough`.

## 2. Real Triangle Count, Draw Calls, and Repeatable Render Cost (Default `rough` Path)

Measured via `openSession({ tier: 'rough', scene: 'blockout' })` at `1280x720` on the same machine (software SwiftShader WebGL; **no claim is made about headset frame rate**):

| Metric | Unchanged Playable `rough` (`02f650f4`) | Treated Playable `rough` (`76075361290f1ef8f2b7072f674a8d60f55fe5d0`) | Delta |
| --- | ---: | ---: | ---: |
| `tier` / `samples` | `rough` / `1` | `rough` / `1` | `0` |
| `look` `trianglesASample` | `1,138,724` | `1,138,724` | `0` |
| `look` `drawCallsASample` (`drawCalls`) | `251` (`1075`) | `251` (`1075`) | `0` |
| `near_left` `trianglesASample` | `566,326` | `566,326` | `0` |
| `near_left` `drawCallsASample` (`drawCalls`) | `183` (`186`) | `183` (`186`) | `0` |
| `far_bay` `trianglesASample` | `761,336` | `761,336` | `0` |
| `far_bay` `drawCallsASample` (`drawCalls`) | `181` (`184`) | `181` (`184`) | `0` |
| 10-draw `near_left` median (SwiftShader CPU) | `2166.66 ms` | `2229.17 ms` | `+62.51 ms (+2.88%)` |
| 10-draw `near_left` mean (min..max) | `2196.98 ms` (`2137.66..2290.07`) | `2252.16 ms` (`2206.58..2360.70`) | `+55.18 ms (+2.51%)` |

## 3. A/B/Ref Visual Checks & Exact Color Differences (Unchanged `rough` vs Treated `rough`)

Unmarked 3-way strips (`unchanged playable rough | treated playable rough | R53B film reference`, `3840x720`, `1280x720` per panel) are archived in `r54b/comparisons/r54b_3way_*.png`:
- **`near_left` & `near_right`**: Removes the black floor wedge under `Left-1` and grounds both near plinths cleanly into the curved sand drift in default playable `rough`, matching the R53B film reference's seating while preserving normal `rough` lighting/reflections.
- **Oblique rear checks (`back_left`, `back_right`)**: Clean sand-hugging contact crease along the back and aisle faces; zero dark line across bare stone.
- **Full continuous approach (`r54b/media/r54b_rough_seam_walk165.mp4`, `r54b_rough_seam_walk_strip.png`)**: 16 continuous frames (`854x480`, 6 fps, silent, lit LOOK/S08 state in `rough`) walking from `z = -71.50` past both near bases to `z = -76.70`; both bases stay solidly seated throughout with zero popping, floating, or black wedge.
- **Far bay & normal light/exposure controls (exact `1280x720` RGB diff, unchanged `rough` vs treated `rough`)**:
  - `far_bay` (full): `mean_abs = 0.002276`, `max = 6`, `>2 = 0.0017%` (`99.9983%` identical)
  - `look` ceiling/stars (`y 0..220`): `mean_abs = 0.002612`, `max = 2`, `>2 = 0.0000%`
  - `look` kings/gold/fire (`y 220..460`): `mean_abs = 0.004701`, `>2 = 0.0013%` (4 drifting dust-mote pixels only)
