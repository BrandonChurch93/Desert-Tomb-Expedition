# Hands R27 — Exact Deformed Ring-Fingertip Triangle vs Local Cord Surface Contact & Minimal Correction

## Immutable Branches & Exact Revisions
- **R26 baseline (unchanged):** `agent/hands-r26-fingertip-pose-fit` @ `72074b5cc08133d4c376485611b19c9d42d6d61d`
- **R27 minimal ring-only fix:** `agent/hands-r27-ring-triangle-contact` @ `c9142b08d552744a5a967a199ce1f7dd40bdb6fd` (1 file changed vs R26: `src/hands/loader.ts:316`, +1/-1 line: `prybarCurlWeights[2]` `0.90 -> 0.875`)
- **R27 proofs (code & mesh measurements only):** `agent/hands-r27-ring-triangle-contact-proofs`

## 1. Contact vs Penetration on R26 Baseline (`ring_03_r` vs Local Cord Triangles)
Using exact 3D deformed-triangle vs local-cord-triangle intersection (Möller–Trumbore across all `1,780` grip-zone cord triangles) and 3-ray parity signed distance to the actual closed `hero_prybar` mesh (`4,176` tris):
- **R26 (`wRing = 0.90`):** The `32x36` max-radius radial envelope reported `-1.13 mm` and `8` intersecting vertices. In true 3D triangle geometry, **`6` of those `8` vertices are false positives** resting cleanly outside the actual cord inside a helical valley, while **`2` vertices** genuinely penetrate by `-0.027 mm` (`ring_03_r`, `[-9.18, -15.38, 10.49] mm`) and **`12` deformed `ring_03_r` triangles pierce `20` cord-triangle pairs**.
- **Edge-piercing regime (`wRing = 0.895..0.880`):** Vertex-only signed distance already turns positive (`+0.026..+0.161 mm`, `0` inside vertices), yet `2` deformed ring triangles still have edges piercing a cord ridge (`4..6` triangle-pair intersections).

## 2. Smallest Ring-Only Correction (`prybarCurlWeights[2]`: `0.90 -> 0.875`, `-0.005 rad` = `-0.29 deg`)
| Region | R26 True 3D (`72074b5c`) | R27 True 3D (`c9142b08d552744a5a967a199ce1f7dd40bdb6fd`) | Radial Envelope (R27) |
| --- | --- | --- | --- |
| **Ring** | `-0.027 mm` (`2` inside, **`12` piercing tris / `20` pairs**; `8` <=1mm, `15` <=2mm) | **`+0.205 mm` (`0` inside, `0` piercing tris / `0` pairs; `4` <=0.5mm, `8` <=1mm, `14` <=2mm)** | `-0.848 mm` (`6` false-pos neg verts) |
| **Pinky** | `+0.483 mm` (`0` inside, `0` piercing tris; `21` <=2mm) | `+0.483 mm` (`0` inside, `0` piercing tris; `21` <=2mm) | `+0.009 mm` (`0` neg) |
| **Middle** | `+1.198 mm` (`0` inside, `0` piercing tris; `3` <=2mm) | `+1.199 mm` (`0` inside, `0` piercing tris; `3` <=2mm) | `+0.910 mm` (`0` neg) |
| **Index** | `+1.035 mm` (`0` inside, `0` piercing tris; `10` <=2mm) | `+1.035 mm` (`0` inside, `0` piercing tris; `10` <=2mm) | `+0.393 mm` (`0` neg) |
| **Thumb** | `+0.329 mm` (`0` inside, `0` piercing tris; `20` <=2mm) | `+0.329 mm` (`0` inside, `0` piercing tris; `20` <=2mm) | `+0.092 mm` (`0` neg) |
| **Palm** | `+0.189 mm` (`0` inside, `12` chord-clipping tris / `36` pairs; `31` <=2mm) | `+0.189 mm` (`0` inside, `12` chord-clipping tris / `36` pairs; `31` <=2mm) | `-0.601 mm` (`9` neg) |

- **Other tools & performer/XR invariance:** `0.000000 mm` max vertex delta on `torch`, `disc`, `brush`, `relaxed`, and `prybar` with `curlBias = 0`.

## 3. Limitations of the Radial Envelope (`32x36` max-radius `rGrid`)
1. **Helical ridge-crest inflation (false-positive penetrations):** Each `5.94 mm Y x 10 deg` cell takes `max(r)`, inflating cord valleys out to the tallest crest in the cell by up to `+1.55 mm` on `ring` (`+1.82 mm` on `thumb`). At `wRing = 0.875`, the radial envelope still flags `-0.848 mm` / `6` negative vertices even though true 3D clearance is `+0.205 mm` with `0` piercing triangles. Optimizing against the radial envelope would have forced `wRing <= 0.80` (`+0.868 mm` gap, `0` verts within `0.5 mm`), destroying grip purchase.
2. **Radial-only projection distortion:** Measuring `r_skin - R_cord(y, theta)` ignores the axial (`Y`) component of distance to helical cord ridges.
3. **Blindness to edge/interior triangle piercing (false negatives):** Both radial-envelope and vertex-only signed distance miss deformed triangles whose vertices are outside the cord while an edge/interior chords through a ridge (observed on `ring` at `wRing = 0.895..0.880` and on `palm`).
