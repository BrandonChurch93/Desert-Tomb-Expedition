# Gallery Weathering — Round 52B Final Report

- **Date / Time**: 2026-12-06, completed at `04:42 AM MST` (well inside the 120-minute `06:13 AM MST` limit).
- **Base build**: `agent/gallery-r51b-half-cool` @ `ecad7b31` (`half_cool` worn cream limestone, installed paving/sand, statues, meshes, and all lights **100% fixed**).
- **R52B branch (held for lead; not pushed to `main`)**: `agent/gallery-r52b-contact-shade`.
- **Proofs archive branch**: `agent/gallery-r52b-proofs` (`r52b/MANIFEST.txt` with SHA-256 hashes).

---

## 1. Preflight & Code Measurements

1. **Disk & reference hashes**: `3.2 GB` free on `/`. Attached `LOOK.png` (`fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`) and `04-LOOK.md` (`5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`) matched repo originals exactly.
2. **Plinth & sand seam measurements by code** (zero mesh changes):
   - `plinth.glb`, `plinth_near_l.glb`, and `plinth_near_r.glb` all span `[-0.8, -0.35, -0.6]` to `[+0.8, +0.35, +0.6]` (`1.6 × 0.7 × 1.2 m`), placed at `[±3.45, -3.15, -75.4]` -> world `y ∈ [-3.50, -2.80]`, matching `uPoolPlinth`'s `1.6 × 1.2 m` rectangle to `0.000 m`.
   - Intersecting `sand.glb` triangles against the `Left-1` and `Right-1` plinth faces revealed that the **actual sand-to-stone seam climbs well above `y = -3.50`**:
     - Front face (`z = -74.80`): `Left-1` rises from `0.166 m` (`|x| = 2.65`, aisle corner) linearly to `0.400 m` (`|x| = 4.25`, wall); `Right-1` rises from `0.115 m` to `0.385 m`.
     - Aisle face (`|x| = 2.65`): peaks near `z = -75.6` at `0.274 m` (`Left-1`) / `0.282 m` (`Right-1`).

---

## 2. Root-Cause Proof & Progression (Failures + Improvement)

We tested four states cleanly in `src/world/gallery/polish.ts` and `src/world/gallery/architecture/loader.ts` (strictly local to the two near film plinths `z > -76.0`, gated by `uNearContactOn = (tier === 'film' ? 1 : 0)`):

1. **`unchanged` (`ecad7b31` baseline — Failure #1: detached bright rim over dark halo)**:
   - `floorBlock` darkens floor/sand around the `1.6 × 1.2 m` footprint to `keep = 0.22` over `reach = 0.34 m` (compounded by `galleryFore ≈ 0.76` -> `~17%` light at the seam), while `plinthBlock` shades only the top around the king and leaves the lower plinth side at `100%` — a ~6× brightness cliff across the seam that reads as a floating stone block over a dark drop-shadow.
2. **`shade_off` (Diagnostic — Failure #2: weightless / pasted stone)**:
   - Setting `nearFloorContactKeep = 1.0`, `nearPlinthFootKeep = 1.0` removes the dark detached smudge, proving the one-sided `0.22 / 0.34 m` floor halo caused the floating read, but leaves the stone block weightless with no contact crease.
3. **`cand1` (Flat `y = -3.50` foot shade — Partial Failure)**:
   - Tightening floor contact (`0.38 / 0.16 m`) and adding a flat `y = -3.50` plinth foot shade (`0.28 / 0.24 m`) removed the wide halo and helped the low aisle corner, **but** because `sand.glb` climbs `0.12–0.40 m` up the front face, the flat `-3.50` exponential decayed to `~80%` brightness before reaching the visible sloping sand-to-stone seam.
4. **`cand2` (`best_fit` — Seam-Following Joined Contact Crease — Improvement)**:
   - Uses the measured sand-drift seam height `seamH = mix(0.14, 0.39, seamX) + 0.10 * seamZ * (1.0 - seamX)` above floor `-3.50` on `plinth_near` (`nearPlinthFootKeep = 0.26, nearPlinthFootReachM = 0.12 m`, applied to both direct and indirect diffuse), paired with a matching tight floor/sand crease (`nearFloorContactKeep = 0.32, nearFloorContactReachM = 0.14 m`).
   - Both stone and sand/floor dip together into the same tight `12–14 cm` contact crease right along the real sloping sand-to-stone intersection line; the upper chipped `half_cool` limestone rim stays crisp and untouched.

---

## 3. Controls, Walk & Automated Checks

- **`rough` invariance (`r52b_sbs_rough_unchanged_vs_best.png`)**: `mean_abs_diff = 0.000000`, `max_abs_diff = 0`, `pct_changed = 0.0000%` — **100% bit-exact unchanged**.
- **`far_bay` invariance (`r52b_sbs_far_bay_unchanged_vs_best.png`)**: `mean_abs_diff = 0.003186`, `max_abs_diff = 2` (env-capture LSB rounding only) — **unchanged**.
- **Short continuous walk (`1.65 m` eye height, silent, `tier: 'film'`)**: `r52b_best_walk165.mp4` (`854x480`, 16 frames @ 6 fps, `555,848 B`) + `r52b_best_walk_strip.png` visually verified — both near plinths sit solidly in the sand drift with smooth parallax and zero flicker.
- **Automated checks**: `npm run typecheck` PASS, `npx vitest run src/world/gallery/ tools/gallery-output-manifest.test.mjs` **55/55 PASS**, `npm run build` PASS (`code 19288e11bd14`).
- **Scope**: Only `src/world/gallery/polish.ts`, `src/world/gallery/architecture/loader.ts`, and `reports/gallery-floor/round52b-final.md` changed vs `ecad7b31`. Zero mesh, texture, statue, lighting, or `main` changes; all R48B–R51B branches preserved untouched.
