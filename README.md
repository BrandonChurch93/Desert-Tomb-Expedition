# Hands R28 — Upper-Palm Cord Crossing Quantification & Minimal Lower-Pivot Clearance

## Immutable Branches & Exact Revisions
- **R27 baseline (unchanged):** `agent/hands-r27-ring-triangle-contact` @ `c9142b08d552744a5a967a199ce1f7dd40bdb6fd`
- **R28 minimal palm-side fix:** `agent/hands-r28-palm-cord-clear` @ `549ab96fd81dbf29e5517b1aa6de3d653cd86694` (1 file changed vs R27: `src/core/engine.ts:544,550`, +2/-2 lines in `syncDesktopHeldHands()` for `toolId === 'prybar'` only; `src/hands/loader.ts` and all finger poses untouched)
- **R28 proofs (code & mesh measurements only):** `agent/hands-r28-palm-cord-clear-proofs`

## 1. Isolation & Greatest Actual Crossing Depth on R27 (`c9142b08`)
- Checking all `14,656` deformed triangles of `explorer_hand_skin_right` against all `4,176` triangles of `hero_prybar`:
  - Only **`12` triangles** pierce the prybar (`36` triangle-pair intersections), all `12` belonging to rigid `hand_r` upper palm (`97.8%–100.0%` `hand_r` skin weight; no separate metacarpal bone exists in the MPFB skeleton) at `[+9.5..+13.2, +15.4..+26.4, -9.3..-4.6] mm`.
  - Dense barycentric sampling (`N = 24`, `325` samples/triangle) + 3-ray parity inside/outside test measured a **greatest actual crossing depth of `0.3546 mm`** (`triIdx = 12551`, edge lengths `5.65 / 3.77 / 4.25 mm` chord-clipping across the helical cord ridge at `[11.74, 20.65, -5.68] mm`, while all `3` vertices remain outside the cord with `minSigned3dMm = +0.189 mm`).
- A naive pure translation away from the palm (`0.45 mm` along `(-0.90, 0, +0.44)`) fails because ring and pinky sit on the opposite side (`-X, +Z`), pushing total piercing triangles up from `12` to `26` (`21` ring, `5` pinky).

## 2. Independent Full-Mesh Regression: R27 Unchanged vs R28 Minimal Lower-Pivot Fix
Pivoting `0.63 deg` away from the upper palm about the lower grip (`Y = -20 mm`, where ring and pinky sit) updates `restPos` from `(-0.0005, 0.0008, 0.002)` to `(-0.00072, 0.00078, 0.00203)` and `restQuat` from `Euler(-0.1926, -0.3573, 0.1118)` to `Euler(-0.1875, -0.3567, 0.1235)`:

| Region | R27 Unchanged (`c9142b08`) | R28 Lower-Pivot Fix (`549ab96fd81dbf29e5517b1aa6de3d653cd86694`) |
| --- | --- | --- |
| **Palm** | `+0.189 mm` (`0` inside, **`12` piercing tris / `36` pairs**, max depth **`0.3546 mm`**; `13` <=1mm, `31` <=2mm) | **`+0.629 mm` (`0` inside, `0` piercing tris / `0` pairs, max depth `0.0000 mm`**; `7` <=1mm, `27` <=2mm) |
| **Ring** | `+0.205 mm` (`0` inside, `0` piercing tris; `4` <=0.5mm, `8` <=1mm, `14` <=2mm) | **`+0.084 mm` (`0` inside, `0` piercing tris; `5` <=0.5mm, `8` <=1mm, `14` <=2mm)** |
| **Pinky** | `+0.483 mm` (`0` inside, `0` piercing tris; `1` <=0.5mm, `3` <=1mm, `21` <=2mm) | **`+0.476 mm` (`0` inside, `0` piercing tris; `1` <=0.5mm, `3` <=1mm, `18` <=2mm)** |
| **Thumb** | `+0.329 mm` (`0` inside, `0` piercing tris; `5` <=1mm, `20` <=2mm) | `+0.639 mm` (`0` inside, `0` piercing tris; `3` <=1mm, `9` <=2mm) |
| **Index** | `+1.035 mm` (`0` inside, `0` piercing tris; `10` <=2mm) | `+1.273 mm` (`0` inside, `0` piercing tris; `6` <=2mm) |
| **Middle** | `+1.199 mm` (`0` inside, `0` piercing tris; `3` <=2mm) | `+1.023 mm` (`0` inside, `0` piercing tris; `3` <=2mm) |
| **Entire Hand (`14,656 x 4,176` tris)** | `12` piercing tris / `36` pairs / `0.3546 mm` max depth | **`0` piercing tris / `0` pairs / `0.0000 mm` max depth** |

- **Working fingers, other tools & XR/performer:** `src/hands/loader.ts` is untouched; `torch`, `disc`, `brush`, `relaxed`, and XR/performer `prybar` have `0.000000 mm` delta.
