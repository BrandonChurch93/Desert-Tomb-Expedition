# Gallery Weathering R53B — Final Report

- **Timestamp**: 2026-12-06 ~05:05 AM MST (`America/Boise`)
- **Base (`origin/main`)**: `fc16811d` (verified clean, includes `plinthContact.test.ts`)
- **Clean 2-file Runtime Candidate Branch**: `agent/gallery-r53b-seam-main` @ `d662c4e771a977582495db8540bb6836c9816a75`
  - **Files changed (strictly 2)**: `src/world/gallery/polish.ts` (+45/-3), `src/world/gallery/index.ts` (+5/-1)
  - **Zero** changes to `loader.ts`, `.glb`, textures, `manifest.json`, paving, lighting, kings, fire, dust, camera, or positions.
- **Proofs & Media Branch**: `agent/gallery-r53b-proofs`
- **Preserved Reference Hashes (exact SHA-256 verified)**:
  - `LOOK.png`: `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`
  - `04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`
- **Verification Gates (on `agent/gallery-r53b-seam-main` @ `d662c4e7`)**:
  - `npm run typecheck`: PASS (0 errors)
  - `npx vitest run src/world/gallery/ tools/gallery-output-manifest.test.mjs`: PASS (11 files, 61/61 tests, including all 6 tests in `plinthContact.test.ts`)
  - `npm run build`: PASS
  - Disk free space checked throughout (`2.2 GB` free on `/`); single render process at a time; no sound, no paid calls, no deployment, no `main` push, no Blender branch merge.

## 1. Narrowest Improvement Recommendation

Keep **`seam_alone_on_main`** (`agent/gallery-r53b-seam-main` @ `d662c4e7`, strictly 2 runtime files):
- **Current stone (`origin/main` @ `fc16811d`)**: `Left-1` has the wide black floor wedge caused by the `0.34 m` floor-contact dark band meeting unshaded plinth sides; `Right-1` is softer because the sand slope is higher.
- **`half_cool_alone` (R51B @ `ecad7b31`)**: Cools the near stone to worn cream limestone, but **leaves the black floor wedge under `Left-1` intact** (and slightly increases stone-to-shadow contrast).
- **`seam_alone_on_main` (R53B @ `d662c4e7`)**: **Narrowest improvement.** Independently of any uninstalled base meshes or `half_cool` material changes, tightening the near-bay floor contact (`keep 0.22 -> 0.32`, `reach 0.34 -> 0.14 m`) and pairing it with a 4-sided local sand-seam plinth-foot crease (`keep 0.26`, `reach 0.12 m`) removes the black wedge under `Left-1`, grounds both near bases convincingly into the sand, survives a continuous approach walk (`r53b_seam_main_walk165.mp4`), and survives oblique look-backs from behind both bases (`back_left`, `back_right`) with zero dark line through bare stone.
- **`shade_plus_half_cool` (R52B @ `73df9605`)**: Combines the seam crease with R51B's cooler limestone albedo; not required to solve the grounding/black-wedge defect and adds extra material/color scope beyond the narrowest 2-file fix.

## 2. Playable Walker Visibility Finding (Explicit Report)

- **Confirmed**: `src/main.ts` (`repair('tier', q.get('tier'), TIERS, 'rough')`) and `src/core/engine.ts` (`tier: TierName = 'rough'`) default the playable walker to **`rough`** tier.
- Because `uNearContactOn` is gated to `tier === 'film' ? 1 : 0` (so `rough` stays bit-exact unchanged), **this film-only pair IS invisible to the default playable walker** unless the walker is launched with `?tier=film` (or a future decision explicitly enables it in `rough`).

## 3. Four-Sided Real `sand.glb` Height Audit & Local Fix

Measured real `sand.glb` triangle surface height (`y_sand - y_floor`, `y_floor = -3.70`) along all four sides of `Left-1` (`x in [-4.25, -2.65]`, `z in [-76.00, -74.80]`) and `Right-1` (`x in [2.65, 4.25]`, `z in [-76.00, -74.80]`):

- **Front (`z = -74.80`)**: R52B 1D linear estimate `mix(0.16, 0.39, seamX)` had `max|err| = 0.034 m` (L) / `0.025 m` (R).
- **Back (`z = -76.00`)**: R52B under-estimated real sand height by `0.02–0.082 m` (`est 0.16..0.39` vs real `0.18..0.47`). It did not draw a dark line through bare stone above sand, but weakened the back crease.
- **Aisle (`|x| = 2.65`)**: Real sand bows gently higher at mid-depth (`z = -75.40`), giving R52B `max|err| = 0.044 m` (L) / `0.065 m` (R).
- **Wall (`|x| = 4.25`)**: Real sand rises up to `0.56 m` at mid-depth (`z = -75.40`), giving R52B `max|err| = 0.06–0.173 m`.

**Local R53B 4-sided fix (in `polish.ts`)**:
```glsl
float seamX = clamp( ( abs( vGalleryPoolPos.x ) - 2.65 ) / 1.60, 0.0, 1.0 );
float seamZ = clamp( ( -74.80 - vGalleryPoolPos.z ) / 1.20, 0.0, 1.0 );
float seamMid = 4.0 * seamZ * ( 1.0 - seamZ );
float seamH = mix( 0.14, 0.39, seamX ) + 0.065 * seamZ + 0.105 * seamMid;
```
This tracks real `sand.glb` height within `<= 0.03 m` along all four sides, never rises above the stone-sand boundary on the back face, and is confirmed clean in the oblique `back_left` and `back_right` renders.

## 4. Exact Color Differences for Unchanged Controls (`current_main` `fc16811d` vs `seam_alone_on_main` `d662c4e7`)

All stills are matched `1280x720` RGB (`0..255` per channel):

| Control / Region | `mean_abs` | `max_abs` | `% px > 0` | `% px > 2` | `mean dRGB (R, G, B)` | Notes |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| `rough_look` (full `1280x720`) | `0.000157` | `167` | `0.0002%` | `0.0002%` | `(+0.0002, +0.0002, +0.0001)` | 2 pixels out of 921,600 (drifting dust mote); `uNearContactOn = 0` |
| `far_bay` (full `1280x720`) | `0.002446` | `3` | `0.6770%` | `0.0001%` | `(+0.0045, +0.0019, +0.0005)` | 1 pixel `>2` out of 921,600; distant bases unchanged |
| `look` ceiling/stars (`y 0..220`) | `0.006571` | `5` | `1.4588%` | `0.0210%` | `(+0.0109, +0.0059, +0.0028)` | Film bloom tail only |
| `look` kings/gold/fire (`y 220..460`) | `0.023785` | `8` | `4.4460%` | `0.1136%` | `(+0.0338, +0.0228, +0.0119)` | Kings, warm gold, fire unchanged (film bloom tail only) |
| `look` center aisle (`y 500..720, x 360..920`) | `0.475019` | `13` | `33.6656%` | `6.8506%` | `(+0.4793, +0.5428, +0.4030)` | Expected lifting of the old `0.34 m` near-plinth floor-contact dark halo (`exp(-d/0.34)` tail) |

## 5. Four-Way & Negative Experiments Summary (`1280x720` vs `current_main` `fc16811d`)

| View | Variant | `mean_abs` | `max_abs` | `% px > 2` | `mean dRGB` | Visual Verdict |
| --- | --- | ---: | ---: | ---: | --- | --- |
| `near_left` | `half_cool_alone` (R51B) | `0.5495` | `128` | `5.80%` | `(-0.99, -0.33, +0.27)` | Cooler stone; black wedge remains |
| `near_left` | `seam_alone_on_main` (R53B) | `1.7649` | `97` | `20.72%` | `(+1.17, +0.76, +0.36)` | **PASS (narrowest)**: black wedge gone, stone seated in sand |
| `near_left` | `shade_plus_half_cool` (R52B) | `2.1063` | `118` | `22.03%` | `(+0.36, +0.56, +0.66)` | Grounded + cooler stone; wider scope than 2-file main port |
| `near_left` | NEG `shade_off` (R52B) | `2.2904` | `95` | `22.16%` | `(+1.70, +1.44, +1.14)` | **FAIL**: removes black wedge but plinth floats |
| `near_left` | NEG `flat_y_m350` (R52B) | `1.9898` | `112` | `21.91%` | `(+0.43, +0.58, +0.67)` | **FAIL**: flat crease dives under sand on sloping outer half |
| `near_right` | `half_cool_alone` (R51B) | `0.5198` | `59` | `5.79%` | `(-0.95, -0.28, +0.26)` | Cooler stone; wider dark floor halo remains |
| `near_right` | `seam_alone_on_main` (R53B) | `1.7292` | `101` | `20.37%` | `(+0.98, +0.58, +0.26)` | **PASS (narrowest)**: crisp sand-stone seam along curved drift |
| `near_right` | `shade_plus_half_cool` (R52B) | `2.0479` | `102` | `21.69%` | `(+0.21, +0.43, +0.54)` | Grounded + cooler stone |
| `near_right` | NEG `shade_off` (R52B) | `2.1708` | `95` | `21.79%` | `(+1.70, +1.33, +1.00)` | **FAIL**: stone floats on sand |
| `near_right` | NEG `flat_y_m350` (R52B) | `1.8990` | `71` | `21.57%` | `(+0.35, +0.48, +0.56)` | **FAIL**: flat crease misses rising outer sand |

## 6. Continuous Approach Walk & Oblique Look-Back

- **Oblique look-back (`r53b_pair_back_left.png`, `r53b_pair_back_right.png`)**: Cameras placed behind the near plinths (`z = -78.55`, looking back toward `z = -75.55`). Both `Left-1` and `Right-1` show a soft, seam-hugging contact crease with zero dark line across bare stone.
- **Continuous approach walk (`r53b/media/r53b_seam_main_walk165.mp4`, `r53b/media/r53b_seam_main_walk_strip.png`)**: 16 continuous frames (`854x480`, 6 fps, silent, `tier: 'film'`, `z = -71.50` to `-76.70`, natural walking bob) advancing past both near bases. Both bases stay grounded throughout the approach with zero popping, swimming, floating, or dark wedge. (Note: `openSession` in blockout without `still('gallery.look')` runs with torches unlit, further validating the indirect contact crease under ambient lighting.)
