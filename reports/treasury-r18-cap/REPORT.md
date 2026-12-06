# Treasury R18: Non-Teleport Cap-Pinch Visibility Probe & Single Cloth UV Correction

- **Branch:** `agent/treasury-r18-cap` (branched from R17 `63ee7a60aa59d915a1f2e43de49c56db35c36650`, merged `origin/main` `9cb5c2e918a0f2727cfc088f86805d75da88e106`; zero lighting changes, zero `references/` edits, zero audio/full film/deploy/main push).
- **Write budget checked:** `5.6G` free (`78%` used on `/`; existing tree used directly with 16 lightweight PNGs in `reports/treasury-r18-cap/media/`).
- **Code modified:** `src/world/treasury/clayJars.ts` (`buildTiedJarClothAndCordR7` UV computation only — zero geometry, vertex-color, lighting, or material changes).
- **Verification:** `npm run typecheck` clean; `npx vitest run src/world/treasury/` **30 / 30 passed** (7 test files).

---

## 1. Non-Teleport Visibility Probe (Normal Approach, Glance Down, Return)

Using `out/work/r18_visibility_probe.mjs` on unchanged R17 (`63ee7a60`) with `mode=autopilot` (zero teleport — walking continuously from tick 0 through the Pillars hall, stopping outside the treasury doorway at `tick 9200`, `x = 4.39 m`, then crossing the doorway with the live carried torch):

- **Outside doorway (`tick 9200`, `pos = [4.39, -1.90, -39.75]`):** `r17_baseline_film/r18_base_film_outside_door.png` & `r17_baseline_rough/r18_base_rough_outside_door.png` confirm continuous entry from outside the room.
- **Natural entry (`tick 9336`, `dist = 2.07 m` from `amphora_fg`):** Unmodified autopilot view heading toward the chest.
- **Approach glance-down (`tick 9424`, `eye = [9.23, -1.90, -40.09]`, `dist = 1.56 m`, normal `58°` FOV):** Strictly from the walker's actual walkable eye position (closest pass `1.485 m` at `tick 9400`).
- **Return glance-down (`tick 10161`, `eye = [9.24, -1.90, -40.57]`, `dist = 2.03 m`, normal `58°` FOV):** After chest reveal and jewel pickup, walking back out past the jars (closest return pass `1.922 m`).

**Visibility verdict:** **YES — the top-cap center pinch is visible during a normal approach glance-down (`1.56 m`) on both `rough` and `film` (on `amphora_fg` and `amphora_mid`) and faintly visible on return (`2.03 m`).**

---

## 2. Single Cloth UV Correction vs Unchanged R17

In unchanged R17 (`clayJars.ts` line 1411), `uvRad = s * 0.95` used uniform row index `s = row / totalRows`. On the cap, `row = 1` sits at ~30% of the physical mouth radius (`~35 mm`) while `s = 1/20 = 0.05` covered only `2.4%` of UV space — stretching the linen weave and `bumpMap` derivatives radially by ~6x at the center pole.

**Single UV correction (`src/world/treasury/clayJars.ts`):**
- Replaced `uvRad = s * 0.95` with true physical surface arc-length `colArcLen[col]` accumulated along each radial column (`Math.hypot(dx, dy, dz)`) divided by `clothSpanM = 0.86`, mapping `u = 0.5 + Math.cos(theta) * uvDist`, `v = 0.5 + Math.sin(theta) * uvDist`.
- Keeps `1:1` isotropic woven flax thread density across the cap center, rim rollover, neck, and skirt with zero geometry or lighting changes.

**Measured & visual comparison (unchanged R17 `r17_baseline_*` retained as failed views vs `uv_fix_*`):**

| Tier | View | Max Channel Diff | Pixels > 5 | Pixels > 15 | Visual Result |
| --- | --- | ---: | ---: | ---: | --- |
| `rough` | `approach_glance_down` (`1.56 m`) | 23 | 7,110 | 156 | Radial linen weave stretch on cap center eliminated; even flax grain across top cap. |
| `rough` | `return_glance_down` (`2.03 m`) | 22 | 3,997 | 81 | Consistent isotropic weave on return pass. |
| `film` | `approach_glance_down` (`1.56 m`) | 23 | 6,876 | 143 | Radial weave/bump-map stretch around pole removed cleanly. |
| `film` | `return_glance_down` (`2.03 m`) | 21 | 3,846 | 69 | Consistent isotropic weave on return pass. |

**Honest residual observation:** After removing the UV texture stretch, a faint radial shading star still appears right at the exact pole (`rCap = 0`) when glancing directly at `amphora_fg`'s top cap. Code inspection confirms this remaining faint spoke is **vertex-color / pole-fan shading** (`(ridgePleat - 0.35) * 0.14` and `radialFlute` meeting at a single pole vertex in `capRows`), not UV distortion. Left untouched to keep R18 strictly a single cloth UV correction.

---

## 3. Neighboring Procedural Jar Distinction & Controls

- **Neighboring jar distinction:** The three R17/R18 offering jars (`amphora_fg`, `amphora_mid`, `amphora_rear`) are built procedurally in `src/world/treasury/clayJars.ts`. The smaller dark-red twin-handled jar beside the left chest (visible at bottom-left of `approach_glance_down` and `return_glance_down`) is a separate prop from the room shell asset outside `clayJars.ts` and is untouched.
- **Controls verified (`rough` control check against R17 `63ee7a60`):**
  - `hall_control` (`pillars.s04`): `e543256137a1` — **bit-identical**.
  - `chest_reveal` (`tick 9461`): `358e18f3068c` — **bit-identical**.
  - `chest_empty` (`tick 9767`): `b018008309bc` — **bit-identical**.
  - `floor_contact` (`tick 9335`, lower 600 px across all 3 jar feet and floor slab): `maxD = 0`, `0` changed pixels — **bit-identical**.

---

## 4. Immutable Proof Paths (Branch `agent/treasury-r18-cap`)

- Retained unchanged-R17 failed baseline views:
  - `reports/treasury-r18-cap/media/r17_baseline_rough/` (`r18_base_rough_outside_door.png`, `entry_natural.png`, `approach_glance_down.png`, `return_glance_down.png`)
  - `reports/treasury-r18-cap/media/r17_baseline_film/` (`r18_base_film_outside_door.png`, `entry_natural.png`, `approach_glance_down.png`, `return_glance_down.png`)
- UV-corrected comparison views:
  - `reports/treasury-r18-cap/media/uv_fix_rough/` (`r18_uv_rough_outside_door.png`, `entry_natural.png`, `approach_glance_down.png`, `return_glance_down.png`)
  - `reports/treasury-r18-cap/media/uv_fix_film/` (`r18_uv_film_outside_door.png`, `entry_natural.png`, `approach_glance_down.png`, `return_glance_down.png`)
- Full SHA-256 manifest: `reports/treasury-r18-cap/r18-manifest.json`
