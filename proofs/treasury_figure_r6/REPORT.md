# Treasury Fallen Figure — Round 6 Weight-Bearing Silhouettes, Shell Contacts & Rough-Only Cost Proof

## Branches & Preserved History
- **R4 & R5 preserved completely intact**:
  - R4: `agent/treasury-figure-r4-install` (`aa66fd91`), `agent/treasury-figure-r4-art` (`84b2eea9`), `agent/treasury-figure-r4-proofs` (`a4064bae`)
  - R5: `agent/treasury-figure-r5-rough` (`d77cef05`), `agent/treasury-figure-r5-art` (`24e86b02`), `agent/treasury-figure-r5-proofs` (`85e3e994`)
- **R6 branches**:
  - `agent/treasury-figure-r6-art` (`4089e95b`): Blender `4.5.17 LTS` skin-and-pose silhouette generator (`pipeline/blender/treasury/build_treasury_figure_r6.py`) + pleat-preserving rough decimation (`pipeline/blender/treasury/build_treasury_figure_r6_rough.py`) + promoted R6 GLBs.
  - `agent/treasury-figure-r6-install` (`c2cbda46`): **drop-in compatible with unmodified `origin/main` room and loader** (`2 files changed, 0 insertions(+), 0 deletions(-)` vs `origin/main` — zero `bpy`, zero code/room/wheel/chest/jars/lights changes).
  - `agent/treasury-figure-r6-proofs`: immutable proof bundle with all trial GLBs (`r6_slump` film & rough_13k, `r6_twist` film), metrics JSONs, and 3 unmarked side-by-side comparison plates against R4/R5 controls and the verified S05 key.

## Provenance & Verified References
- **MPFB provenance**: MPFB v2.0.18 CC0 (`mpfb2-v2.0.18.tar.gz`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`), Blender `4.5.17 LTS`, external MakeHuman packs: `none`.
- **Verified S05 key & look bible**: `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`) and `kit/04-LOOK.md`.
- **Architecture**: Built on the verified R4 royal figure (sculpted sun crown, false beard, face, articulated fingers, broad collar, layered girdle, crisp vertical pleats, `COLOR_0`), rigid-binding crown & beard to `head` (`1.0`) and transferring torso/pelvis/leg weights (excluding arm/hand groups) to the pleated wrap before posing the MPFB rig. Both silhouettes are solved against the actual `treasury.glb` shell and baked into R4/R5-loader-compatible coordinates (`p_glb = inv(M_loader) @ M_world`).

## Two Distinct Weight-Bearing Silhouettes vs R4/R5 Controls

| Variant | Pose Lean (Pitch / Yaw / Roll) | Figure Tris | Exhibit Loaded Room Tris | Headroom vs 35k | BVH Shell Overlaps | Floor Gap (`<= 3 mm` verts) | Wall Gap (`<= 3 mm` verts) | Crown Wall Gap | Unmoved Wheel Clearance | Shoulder Y / Crown Top Y | SHA-256 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| R4 Film Control | -12.61° / -6.88° / +18.33° | 31,822 | 49,773 | -14,773 | 0 | +0.08 mm (25) | +0.05 mm (24) | +2.03 cm | +3.94 cm | -2.196 m / -1.932 m | `4e72a8ec0d697201b0fb9f6f7370dc905db89609044db2bcd186e4b922031f11` |
| R5 Rough 13k Control | -12.61° / -6.88° / +18.33° | 13,000 | 30,951 | +4,049 | 0 | +0.08 mm (25) | +0.05 mm (12) | +2.03 cm | +3.94 cm | -2.196 m / -1.932 m | `1fb4eb680c9ea9082b14d9392d61357dc0afb806c35ec804d55cdd0347b70b5a` |
| **R6 Silhouette A: `r6_slump` Film [PROMOTED]** | **-18.91° / -5.73° / +27.50°** | **31,822** | **49,773 (film)** | — | **0** | **+0.08 mm (16)** | **+0.08 mm (9)** | **+3.04 cm** | **+9.98 cm** | **-2.324 m / -2.050 m** | **`9a99f8c48e59384b33c584fc22847da91f1eb4c300cbce3581de2fe739c43268`** |
| R6 Silhouette B: `r6_twist` Film (Trial) | -16.90° / -3.44° / +25.21° | 31,822 | 49,773 (film) | — | 0 | +0.08 mm (16) | +0.08 mm (12) | +3.07 cm | +7.32 cm | -2.291 m / -2.015 m | `3874f1042285e407bb78d3950038fc0c96c8bec4ba7544be902511073d4762eb` |
| **R6 `r6_slump` Rough 13k [PROMOTED]** | **-18.91° / -5.73° / +27.50°** | **13,000 (-59.2%)** | **30,951** | **+4,049** | **0** | **+0.079 mm (21)** | **+0.080 mm (20)** | **+12.81 cm** | **+9.98 cm** | **-2.324 m / -2.050 m** | **`6d94304d1db729739da542dd0288ec8d206914d1d03753e167ae1135bffce450`** |

## Selection Rationale (S05 Composition + 1.65 m Walk Front-to-Side with Wheel)
- **`r6_slump` promoted**: In the whole S05 composition (`plate_1_s05_whole_composition.png`), lowering the shoulder/upper-back against the wall (`-12.8 cm` lower than R4) and slipping the pelvis & grounded heel farther out into the room locks directly into the verified S05 key's resting diagonal beside the spoked wheel (`+9.98 cm` clean wheel clearance, wheel unmoved). In the `1.65 m` front-to-side walk (`plate_2_walk165_front_to_side_wheel.png`), crown rays, face, beard, both articulated hands, broad collar, and sculpted vertical pleats read cleanly with grounded heel weight.
- **`r6_twist` kept as trial**: Quiet `~10°` contrapposto twist with braced right heel and softly unloaded left knee also improves strongly over R4, but sits slightly higher/more upright in S05 than `r6_slump`.
- **`r6_slump` rough-only (`13,000` tris)**: Protected front skirt pleats, grounded heel, wall contact, face/crown, and hands keep crisp vertical pleats matching film (`plate_3_r6_film_vs_rough_and_r5_control.png`) while holding the actual loaded Area 4a rough room to `30,951` tris (`+4,049` headroom vs `35,000`, `14` draw calls, `19` batches; `vitest 12/12` and `treasury-exhibit-check.mjs` closed/open/taken stages all pass on unmodified `origin/main`).
