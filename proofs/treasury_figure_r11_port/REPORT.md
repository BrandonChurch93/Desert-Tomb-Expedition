# Treasury Fallen Figure R11 — In-Walk Port Comparison vs Installed (`main` `bc11f3d0`)

Smallest reproducible port on `agent/treasury-figure-r11-port` (`09070fb20bfc1b1ff20d91b87b1e964a2466b913`): 2-file diff replacing only `public/assets/pillars_treasury/treasury_fallen_figure.glb` (`1135124` bytes, sha256 `cff3c1c8...`) and `public/assets/pillars_treasury/treasury_fallen_figure_rough.glb` (`547576` bytes, sha256 `3eecd8f4...`). Zero edits to proxy, loader (`fallenFigureAsset.ts`), scripts, rear-wall, or jar trials.

## Plain Visual Assessment at Normal Display Size (Approach, Pass, Look-Back)
- **Weight & Drapery — Visibly better**: Installed (`bc11f3d0`) reads as a rigid plank-straight figure with thin vertical organ-pipe flutes to a scalloped hem. R11's slumped hips, bent knees, and 2–3 broad curved folds sweeping from the compressed knee toward the hem read as visibly heavier and more natural across Approach, Pass, and Look-Back, with cleaner wheel clearance (`12.24 cm` vs `3.94 cm`) and crown clearance (`17.27 cm` vs `10.10 cm`).
- **Hem & Footing — Visibly better**: R11's hem is broad and quiet (no scalloped pipe-ends), and both soles sit settled (`+0.080 mm`, `19` sole verts) with clearer toe separation and a wider stance.
- **Face — Slightly worse on Approach, unchanged on Pass/Look-Back**: R11's steeper downward head slump puts the face slightly deeper in shadow from the Approach doorway angle compared with Installed's upright face; on Pass and Look-Back, face and beard read clearly.
- **Broad Collar & Supporting Shoulder — Worse in rough (`Pass` and `Look-Back`)**: Installed's broad collar shows clearer concentric relief and softer shoulder integration. R11's collar reads puffier/smoother under direct torchlight, the chest-side sleeve cap reads more squared-off on Look-Back, two small flat-shaded quad facets appear on the upper-mid skirt/abdomen in rough Look-Back, and the wheel-side supporting arm remains tucked tight against the flank.

## Metrics (`origin/main` `bc11f3d0`, identical tick, carried torch, zero tool overlays)
| Variant | Figure Tris | Room Tris | Floor Gap | Wall Gap | Crown Top-10cm | Wheel Clear |
|---|---:|---:|---:|---:|---:|---:|
| Installed (`bc11f3d0` rough) | 13,000 | 30,951 | +0.083 mm (25 v) | +0.051 mm (24 v) | 10.10 cm | 3.94 cm |
| R11 Port (rough) | 12,999 | 30,950 | +0.080 mm (19 v) | +0.081 mm (5 v) | 17.27 cm | 12.24 cm |
| R11 Port (film) | 32,158 | 50,109 | +0.080 mm (19 v) | +0.081 mm (5 v) | 17.44 cm | 12.22 cm |

- Treasury Vitest suite on `agent/treasury-figure-r11-port`: `6` files / `35` tests passed; chest pickup (`pry_treasury_chest` -> `take_treasury_jewel`) verified.
- Attached `S05.png` sha256 verified: `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6` (exact match).
- Unmarked silent motion proof: `r11_port_vs_installed_inwalk_silent.mp4` (`1296x396`, `48` frames, `4.0 s`, H.264, zero audio, zero tool overlays).
