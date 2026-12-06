# Hands R25 — Actual Deformed Skin-to-Cord Surface Contact Audit & Single Correction

## Immutable Branches & Exact Revisions
- **R22 (unchanged baseline):** `agent/hands-r22-install-risks-fix` @ `827b62da15b705a7ea6b5e87d988c47b9cb93ede`
- **R24 (unchanged bone-fit branch):** `agent/hands-r24-prybar-grip` @ `b1958254ba291ad36e629f730a2a67e6079342d1`
- **R25 (single surface-solved correction):** `agent/hands-r25-prybar-surface-fit` @ `0d6edb52209c00282a5b2dadeb4b3e8d74f7107f` (1 file changed vs R24: `src/core/engine.ts`, +2/-2 lines)
- **Proof branch:** `agent/hands-r25-surface-contact-proofs`

## Measurement Method (Actual Deformed Surface, Not Bone Centers)
- Every vertex of the visible right-hand `SkinnedMesh` (`explorer_hand_skin_right`, `7,834` vertices, `17` bones) is deformed via Three.js `applyBoneTransform(i, v)` into world space and transformed into `hero_prybar` local space, then classified by dominant skin weight into `thumb`, `index`, `middle`, `ring`, `pinky`, and `palm`.
- The actual `hero_prybar` cord-wrap surface (`2,289` sampled vertices across `Y ∈ [-94.0, +74.2] mm`, true surface radius `R ∈ [11.00, 14.22] mm`) is binned into a `32 x 36` `(Y, theta)` surface radius map.
- Signed surface-to-surface clearance = `(r_skin - R_cord(y, theta)) * 1000` (mm): positive = real air gap; negative = real skin-into-cord intersection.
- All three builds were tested under identical genuine desktop conditions with the installed lit left torch visible as a control: (1) genuine `KeyE` pickup at camp map table, (2) sustained `KeyW` carry across the camp/expedition, and (3) genuine `ArrowLeft` turn. All runs had `0` console/page errors and identical `pickup` / `carry` / `turn` surface-contact stability.

## Side-by-Side Deformed Skin-to-Cord Surface Contact Results
| Skin Region | Unchanged R22 (`827b62da`) | Unchanged R24 (`b1958254`) | R25 Single Surface Fix (`0d6edb52`) |
| --- | --- | --- | --- |
| **Thumb** | `+11.42 mm` GAP (`0` within 2 mm) | `-6.44 mm` INTERSECTION (`80` verts) | **`+0.09 mm` (`0` intersecting, `39` within 2 mm)** |
| **Index** | `-8.84 mm` INTERSECTION (`123` verts) | `-8.23 mm` INTERSECTION (`207` verts) | **`+0.39 mm` (`0` intersecting, `21` within 2 mm)** |
| **Middle** | `-8.86 mm` INTERSECTION (`87` verts) | `-6.42 mm` INTERSECTION (`83` verts) | **`+0.91 mm` (`0` intersecting, `10` within 2 mm)** |
| **Ring** | `-12.02 mm` INTERSECTION (`245` verts) | `-2.89 mm` INTERSECTION (`42` verts) | **`-1.13 mm` (`8` verts, `23` within 2 mm)** |
| **Pinky** | `-12.40 mm` INTERSECTION (`289` verts) | `-2.22 mm` INTERSECTION (`92` verts) | **`-1.17 mm` (`16` verts, `44` within 2 mm)** |
| **Palm** | `+13.88 mm` GAP (`0` within 2 mm) | `-3.23 mm` INTERSECTION (`104` verts) | **`-0.60 mm` (`9` verts, `48` within 2 mm)** |
| **Summary** | `744` intersecting verts, `12.40 mm` max pen, `+13.88 mm` max gap | `608` intersecting verts, `8.23 mm` max pen (thumb-index web) | **`33` micro-contact verts (max `1.17 mm`, inside cord ridge relief), max gap `+0.91 mm`** |
