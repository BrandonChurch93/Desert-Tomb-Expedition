# Treasury Fallen Figure — R12 Collar/Shoulder-Only Trial on R11

## Scope & Control
- **Preserved untouched**: `main`, `agent/treasury-figure-r11-art` (`e62469c1`), `agent/treasury-figure-r11-proofs` (`2e6b8451`), `agent/treasury-figure-r11-port` (`09070fb2`), `agent/treasury-figure-r11-port-proofs` (`e921e8ee`).
- **Art branch**: `agent/treasury-figure-r12-art` (`6bcda1e0f82a069aa72ba5b3fbdeeda576703d8a`) — `pipeline/blender/treasury/build_treasury_figure_r12.py`.
- **Proof branch**: `agent/treasury-figure-r12-proofs`.
- **Original reference verified**: `S05.png` sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6` (exact match).
- **Change scope**: Collar and shoulder silhouette only, using the installed R4/R5 collar as the control. R11's seated weight, bent knee, broad folds from bent knee to hem, hem edge, planted footing, captured face, and body pitch (`[-19.48°, -5.16°, 19.48°]` intrinsic XYZ) are unchanged.

## What Changed vs R11 (Visible in Playable Build)
- **Collar**: Restored installed R4/R5's 13-ring stepped Usekh collar with 4 concentric engraved grooves and scalloped lower edge (replacing R11's simplified 7-ring smooth dome). Reads clearly as layered gold tiers at normal walking size in approach, pass, and look-back.
- **Shoulders**: Replaced R11's squared-off shoulder cap with rounded sleeve-cap transitions (`-0.026` to `-0.010` rings) and toned cuff `outer_drop` (`0.016 -> 0.006`) so the outer shoulder line flows smoothly like the installed control.
- **Rough-tier shading**: Welded glTF-split coincident vertices and cleared imported custom split normals before quadric collapse (`12,999` tris, `6,898` verts), eliminating decimation faceting across face, collar, and skirt.
- **Minor caveat (plainly noted)**: In the close native detail crop (`02_r12_collar_detail_installed_vs_r11_vs_r12.png`), `rough` (`12,999` tris) shows a small dark shading sliver on the upper edge of the left/chest-side shoulder seam (absent on `film`, barely noticeable at normal walking size).

## Exposure-Neutral Face Shadow Observation (Face & Pitch Unchanged)
Measured in code as Rec.709 relative luminance (`0..255`) against an identical lit north-wall reference ROI in each frame (`wall_ref_mean_luma` is identical across Installed, R11, and R12 in all three views):

| View | Wall Ref Luma | Installed face/wall (p15/wall) | R11 face/wall (p15/wall) | R12 face/wall (p15/wall) |
|---|---:|---:|---:|---:|
| Approach | 116.59 | 0.712 (0.501) | 0.688 (0.446) | 0.676 (0.439) |
| Pass | 108.79 | 1.030 (0.697) | 1.018 (0.717) | 0.975 (0.654) |
| Look-Back | 134.97 | 0.672 (0.498) | 0.677 (0.504) | 0.705 (0.495) |

Approach face shadow tracks R11 closely (`0.676` vs `0.688` mean; `0.439` vs `0.446` p15 shadow), confirming it stems from the unchanged R11 seated body pitch rather than the collar/shoulder geometry.

## Live Loader, Collision, Budget & Chest Verification
- **R12 rough (`12,999` tris, `6,898` verts, `545,724` bytes, sha256 `ceff8ae55adcc229916e5cf1e689951dd6d2c96a00e73d7c4edbdbf23b045b0a`)**:
  - Loaded room: `30,950` tris (`+4,050` headroom vs `35,000`), `19` batches, `18` images, `9,437,184` B base textures.
  - Contact & clearance: `0` BVH shell overlaps, `+0.080 mm` floor gap (`19` verts `<= 3 mm`), `+0.079 mm` wall gap (`14` verts `<= 3 mm`), `17.575 cm` crown top-10 cm wall clearance, `12.222 cm` spoked-wheel clearance.
- **R12 film (`33,086` tris, `17,165` verts, `1,168,248` bytes, sha256 `79a262c5528aa9adcbfcdfa02ec2f8471a7c48f283ca2eeb520f2ff9b5f09225`)**:
  - `0` BVH shell overlaps, `+0.080 mm` floor gap, `+0.080 mm` wall gap, `17.340 cm` crown clearance, `12.222 cm` wheel clearance.
- **Chest usability**: Live scripted verification passed (`pry_treasury_chest` -> `open: true`, `take_treasury_jewel` -> `taken: true`, `roomTris` `30,950 -> 28,890`).
- **Tests**: `npx vitest run treasury` passed (`6` files, `35` tests).
