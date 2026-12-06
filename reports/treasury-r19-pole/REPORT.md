# Treasury R19 — Genuine Desktop Visibility Test & Pole-Shading-Only Linen Cap Fix

- **Branch:** `agent/treasury-r19-pole` (branched off `agent/treasury-r18-cap` `@ 1e48d45f`, merged with `origin/main` `@ 9cb5c2e9`)
- **Scope:** Status 174+ follow-up on the tied linen offering jar caps (`src/world/treasury/clayJars.ts`, `buildTiedJarClothAndCordR7`). No R18 resend/install, no geometry/UV/lighting changes combined, no changes under `references/`.
- **Look & Reference Alignment:** Checked against the approved treasury reference (`Treasury-reference.png`, S05) and `kit/04-LOOK.md` (warm torchlit golden-amber sandstone vault, matte hand-woven ancient flax linen, terracotta clay bodies, untouched neighboring dark-red twin-handled jar, hero stacked chests, and room sconce reach).

## Executive Verdict

1. **Visibility under genuine desktop inputs (R18 baseline — preserved failure):** Yes. Walking from Camp through the Canyon, Tomb Front Door, Entry Ramp, and Hall of Pillars into the Treasury strictly with real desktop keyboard (`KeyW`, `ShiftLeft`, `KeyE`) and mouse-drag look (`?mode=live`, `eyeHeightM = 1.65 m` -> `eyeY = -1.85 m`, desktop pitch clamp `±1.35 rad`, zero teleport, zero autopilot), the residual dark radial star on the linen cap of `amphora_fg` (`[8.894, -3.05, -38.575]`) and its companions (`amphora_mid`, `amphora_rear`) is clearly visible on both `rough` and `film` tiers:
   - Approach walking-lane glance (`1.314 m` rough / `1.325 m` film, `-30.2°` to `-30.4°`).
   - Closest collider-limited walking-height glance (`0.478 m` rough / `0.475 m` film, `-58.2°` to `-58.3°`).
   - Return glance after visiting the hero chest (`1.382 m` rough / `1.051 m` film, `-29.1°` to `-36.2°`).
2. **Single pole-shading-only treatment (R19):** Eliminates the dark radial star completely across all three tied offering jars on both `rough` and `film` tiers on approach, close inspection, and return. The woven flax linen cap now reads as continuous stretched ancient fabric with soft hollow sag over the mouth and natural pinched skirt folds below the cord.
3. **Unchanged controls:** Geometry (`position`, `index`), UVs (`uv`), clay bodies/feet, hemp cord, hero chest reveal/empty states, neighboring dark-red jar, and room lighting are preserved unchanged.

## Genuine Desktop Route (R19) vs Recorded Autopilot Route (R18)

| Aspect | Recorded Autopilot Route (R18) | Genuine Desktop Input Route (R19) |
| --- | --- | --- |
| App mode & input | `?mode=walk` fixed-tick autopilot + synthetic camera pitch | `?mode=live` real Playwright `KeyW`/`ShiftLeft`/`KeyE` + `page.mouse` drag (`document.exitPointerLock()` after `mouseup`) |
| Traversal origin | Fixed autopilot ticks inside Treasury | Full live walk from Camp `[25.556, -1.2, 55.011]` -> tools & torch -> Canyon -> Tomb Door -> Entry Ramp -> Pillars -> Treasury |
| Closest approach to `amphora_fg` | `1.485 m` aisle pass (`1.56 m` glance frame) | `0.475–0.480 m` horizontal distance against jar collider (`bodyWidthM = 0.4 m`, jar half-width `0.275 m`) |
| Approach lane glance | `1.56 m` (aisle) | `1.222–1.325 m` at `-30.2°` to `-31.5°` pitch, `eyeY = -1.85 m` |
| Close walking-height glance | Not reached by autopilot | `0.475–0.480 m` at `-58.0°` to `-58.3°` pitch, `eyeY = -1.85 m` |
| Return glance (after chest) | `1.922 m` closest (`2.03 m` glance frame) | `1.002–1.396 m` at `-28.9°` to `-37.5°` pitch, `eyeY = -1.85 m` |

Because the recorded autopilot stayed in the center aisle (`1.485–2.03 m`), it understated how prominently a real desktop player sees the linen cap when walking up to the offering jars (`0.475 m`) or glancing down on the approach lane (`1.22–1.33 m`) and return (`1.00–1.40 m`).

## Root Cause & Pole-Shading-Only Treatment

In `src/world/treasury/clayJars.ts` (`buildTiedJarClothAndCordR7`), R18 fixed the UV parameterization (`v = arcLength / totalArcLength`), leaving two purely shading-side causes of the dark radial star at the `row = 0` (`rCap = 0`, `f = 0`) cap center:

1. **Per-vertex cap ambient occlusion (`creaseAO`):** At `f = 0`, `lerp(0.70, 0.98, smoothstep(0.0, 0.90, f)) + (ridgePleat - 0.35) * 0.14` darkened the cap center to `0.70` and applied unattenuated azimuthal `ridgePleat` variation directly onto the coincident `row = 0` pole vertices, creating alternating dark/light wedge spokes radiating from the center.
2. **Unaveraged pole vertex normals:** `clothGeom.computeVertexNormals()` computed separate per-wedge normals for the `cols + 1` coincident `row = 0` pole vertices, creating radial normal discontinuities across the triangles meeting at the pole.

**Single pole-shading-only change (`src/world/treasury/clayJars.ts`):**
- Lifted inner-cap `creaseAO` floor from `0.70` to `0.92` and attenuated the azimuthal `ridgePleat` AO term by `smoothstep(0.25, 0.95, f)` so all coincident `row = 0` pole vertices share one smooth center shade while outer rim/skirt pleats remain identical.
- After `clothGeom.computeVertexNormals()`, averaged the `cols` unique `row = 0` pole vertex normals into one shared normalized unit normal written to `col = 0..cols`.
- **Untouched:** Vertex `position` buffer, `index` buffer, `uv` buffer, cloth texture/normal/roughness maps, clay jar meshes/materials, cord meshes/materials, chests, neighboring jar, and all lights.

## Side-by-Side Comparison (Fixed R18 UVs vs Pole-Shading-Only)

All stills are `1280x720`, unmarked, captured via genuine desktop inputs (`?mode=live`) at `eyeY = -1.85 m`. Exact byte counts and full SHA-256 hashes are in `reports/treasury-r19-pole/r19-manifest.json`.

### `film` Tier (Primary Visual Check)

- **Approach lane glance (`1.325 m` / `1.222 m`, `-30.2°` / `-31.5°`):**
  - R18 baseline (preserved failure): `reports/treasury-r19-pole/media/r18_baseline_film/r19_base_film_approach_lane_glance.png` (`dd4d3b511517`) — dark radial star clearly visible on `amphora_fg` and `amphora_mid` caps; neighboring dark-red twin-handled jar visible on the right.
  - Pole-shading-only: `reports/treasury-r19-pole/media/pole_shading_film/r19_pole_film_approach_lane_glance.png` (`2c92db77be24`) — dark radial star completely eliminated; caps read as continuous warm woven linen; neighboring dark-red jar and chests unchanged.
- **Closest collider-limited walking glance (`0.475 m`, `-58.3°`):**
  - R18 baseline (preserved failure): `reports/treasury-r19-pole/media/r18_baseline_film/r19_base_film_approach_close_glance.png` (`b7173d8df93d`) — unmistakable dark spoke star at the center of `amphora_fg` and `amphora_mid` caps.
  - Pole-shading-only: `reports/treasury-r19-pole/media/pole_shading_film/r19_pole_film_approach_close_glance.png` (`e460f9d39a3f`) — clean continuous flax weave across the full cap crown with soft natural sag, zero radial star, unchanged cord and pinched skirt folds.
- **Return glance down (`1.051 m` / `1.002 m`, `-36.2°` / `-37.5°`):**
  - R18 baseline (preserved failure): `reports/treasury-r19-pole/media/r18_baseline_film/r19_base_film_return_glance_down.png` (`a6944b753fd4`) — dark radial star visible on `amphora_fg` and `amphora_mid` during return from chest.
  - Pole-shading-only: `reports/treasury-r19-pole/media/pole_shading_film/r19_pole_film_return_glance_down.png` (`10a46df33958`) — dark radial star completely gone across all three jars on the return path.

### `rough` Tier

- **Approach lane glance (`1.314 m` / `1.298 m`, `-30.4°` / `-30.7°`):**
  - R18 baseline: `reports/treasury-r19-pole/media/r18_baseline_rough/r19_base_rough_approach_lane_glance.png` (`f74bbdb1bec8`)
  - Pole-shading-only: `reports/treasury-r19-pole/media/pole_shading_rough/r19_pole_rough_approach_lane_glance.png` (`6e76197b2e29`)
- **Closest collider-limited walking glance (`0.478 m` / `0.480 m`, `-58.2°` / `-58.0°`):**
  - R18 baseline: `reports/treasury-r19-pole/media/r18_baseline_rough/r19_base_rough_approach_close_glance.png` (`55f12be87060`)
  - Pole-shading-only: `reports/treasury-r19-pole/media/pole_shading_rough/r19_pole_rough_approach_close_glance.png` (`d105d4f9575b`)
- **Return glance down (`1.382 m` / `1.396 m`, `-29.1°` / `-28.9°`):**
  - R18 baseline: `reports/treasury-r19-pole/media/r18_baseline_rough/r19_base_rough_return_glance_down.png` (`cad0f4071b4e`)
  - Pole-shading-only: `reports/treasury-r19-pole/media/pole_shading_rough/r19_pole_rough_return_glance_down.png` (`615ae64101bc`)

## Unchanged Controls & Automated Checks

### Deterministic Fixed-Tick Controls (`out/work/r17_capture.mjs`)

- **Room-light / Hall of Pillars control (`pillars.s04`, `rough`):** `reports/treasury-r19-pole/media/controls_rough/r19_ctrl_rough_hall_control.png` — SHA-256 `e543256137a1`, **bit-identical** to R17 & R18.
- **Hero chest reveal (`tick 9461`, `opened=true, jewelTaken=false`):**
  - `rough`: `reports/treasury-r19-pole/media/controls_rough/r19_ctrl_rough_chest_reveal.png` — SHA-256 `358e18f3068c`, **bit-identical** to R17 & R18.
  - `film`: `reports/treasury-r19-pole/media/controls_film/r19_ctrl_film_chest_reveal.png` — SHA-256 `f77102329c06`, **bit-identical** to R17 & R18.
- **Hero chest empty (`tick 9767`, `opened=true, jewelTaken=true`):**
  - `rough`: `reports/treasury-r19-pole/media/controls_rough/r19_ctrl_rough_chest_empty.png` — SHA-256 `b018008309bc`, **bit-identical** to R17 & R18.
  - `film`: `reports/treasury-r19-pole/media/controls_film/r19_ctrl_film_chest_empty.png` — SHA-256 `d081e29e9fe6`, **bit-identical** to R17 & R18.
- **Clay jar bodies, feet & floor contact (`tick 9335`):**
  - `rough`: `reports/treasury-r19-pole/media/controls_rough/r19_ctrl_rough_floor_contact.png` (`e7e1d3052e59`) — lower 600 px across all 3 clay jar bodies, feet, and floor slab **bit-identical** (`maxD = 0`, `meanD = 0.000000`) to R17 `fold_rough`.
  - `film`: `reports/treasury-r19-pole/media/controls_film/r19_ctrl_film_floor_contact.png` (`643f76b431bf`) — lower 600 px **bit-identical** (`maxD = 0`, `meanD = 0.000000`) to R17 `fold_film`.
- **S05 hero composition & neighboring jar / chest live controls:**
  - `reports/treasury-r19-pole/media/controls_film/r19_ctrl_film_s05.png` (`b8c24cc8af7d`) and `reports/treasury-r19-pole/media/controls_rough/r19_ctrl_rough_s05.png` (`6059c406482d`) match approved `Treasury-reference.png` and `kit/04-LOOK.md`.
  - Live desktop chest control (`r19_pole_film_chest_control.png`) and approach-lane neighboring dark-red jar (`r19_pole_film_approach_lane_glance.png`) confirm zero collateral change.

### Build, Typecheck & Unit Tests

- `npm run typecheck`: PASS (`tsc --noEmit`, 0 errors).
- `npx vitest run src/world/treasury/`: PASS (`7/7` test files, `30/30` tests including `clayJars.test.ts`, `sconceReach.test.ts`, `treasury.test.ts`, `chestArt.test.ts`, `fallenFigureAsset.test.ts`, `fallenFigureContact.test.ts`, `shellTier.test.ts`).
- `npm run build`: PASS (`dist/` code stamp `e4b63acbe142`).
