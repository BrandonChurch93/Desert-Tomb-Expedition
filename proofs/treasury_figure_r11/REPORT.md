# Treasury Fallen Figure R11 — Broad-Fold Drapery Variation

Independent drapery variation preserving `main` (R5), R8, R9 (`fbfca385`/`bbf313e6`), and R10 (`aed4b450`/`a0538ca7`) untouched.

## What Changed (Lower-Robe Drapery Only)
- Zero change to hip, hand, body pose, gold finish (`dustFallenGold`), torch/light, crown, chest, room, heel/floor (`+0.080 mm`, `19` sole verts), wall (`+0.081 mm`), or wheel clearance (`12.24 cm` rough / `12.22 cm` film).
- Kept R10's flexed-knee compression and broken upper-thigh flutes, and sculpted three broad curved Gaussian ridges separated by two deep rounded shadow valleys sweeping diagonally from the bent knee toward a quiet weighted hem so 2–3 broad folds read clearly at `1.65 m` player walking distance without returning to ruler-straight pipes.

## Live-Loader Verification (`origin/main` `30b4333f`, identical torch)
| Variant | Figure Tris | Room Tris | Headroom vs 35k | Floor Gap | Wall Gap | Crown Top-10cm | Wheel Clear |
|---|---:|---:|---:|---:|---:|---:|---:|
| R9 Control (rough) | 12,999 | 30,950 | +4,050 | +0.080 mm (19 v) | +0.079 mm (14 v) | 17.14 cm | 12.25 cm |
| R10 Cloth (rough) | 12,999 | 30,950 | +4,050 | +0.080 mm (19 v) | +0.081 mm (5 v) | 17.24 cm | 12.24 cm |
| R11 Broad Folds (rough) | 12,999 | 30,950 | +4,050 | +0.080 mm (19 v) | +0.081 mm (5 v) | 17.27 cm | 12.24 cm |
| R11 Broad Folds (film) | 32,158 | 50,109 | film | +0.080 mm (19 v) | +0.081 mm (5 v) | 17.44 cm | 12.22 cm |

- BVH overlaps: `0` on both R11 film and R11 rough.
- Chest/jewel interaction (`pry_treasury_chest` -> `take_treasury_jewel`): verified on `r11_rough` (`30,950` -> `28,890` tris).
- Attached `S05.png` verified against `config.keys.S05.sha256`: exact match `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`.
- Exact in-place byte lengths and SHA-256 hashes for every proof file and GLB are recorded in `MANIFEST.json`.
