Gallery floor, walls and architecture, Round 43B — grey clay checkpoint (`19:48 PM MST`).

- Branch `agent/gallery-weathering-r20`, geometry commit `254fde3a` (after merging `origin/main` `f0fcff70` and archiving Round 42B final at `851387ad`).
- Grey clay still (unmarked 2720x1530, `--view gallery.look.clay --tier film`): `gallery_look_r43b_clay_254fde3a.png`, file sha256 `83324b32dc8ef20844576807e610529dbe6738f4856208c915009f8a1e467893`, pixels sha256 `987cc5be5330e043422b5a84d315452c705b3049172bce40074c8bb221b52b7c`.
- Geometry rebuilt in `254fde3a`:
  - `beam.glb` (8,708 tris, 233.9 KiB): 8 recessed coffered stone panels on the soffits aligned to the pillar bays (+0.060 m stepped double-bevel coffers + transverse ribs) and carved stepped architrave/cornice relief on the inner beam faces; outer bounds and `uv1` lightmap orientation preserved.
  - `floor.glb` (91,980 tris): deepened worn flagstone relief with wide rounded bevelled shoulders (0.095 m), deep joints (-0.038 m), chipped slab corners, subtle slab settle/tilt, and center-aisle foot concavity; `uv0` and verified `uv1` preserved.
  - `sand.glb` (80,580 tris): enhanced side banks and sculpted sand drifts banked around all 16 plinth feet (`x = +-3.45`, `z_local = +11.95..-12.55`).
  - `plinth.glb` (3,072 tris): kept chipped corners and split `uv0` cleanly (`v in [0.02, 0.34]` top face, `v in [0.38, 0.98]` side/front faces) so the top reads lit and the front darker.

Early code diagnostics (full numbers will accompany the final join):
- Item 1 (black upper pillar band & capital in join): caused by BOTH dark albedo AND low upper light. In R42B `pillar_albedo.png`, the capital band averaged RGB `[67.3, 53.5, 39.0]` (2.5x darker than the gold shaft `[162.0, 104.1, 45.2]`) with high roughness (`196`); in addition, `pack_0..1.png` irradiance at the top 10% of the front pillars (`0.0178` L / `0.0129` R) is ~3x lower than mid-shaft (`0.0451–0.0559`), and in the light branch (`5feadd31:src/world/gallery/polish.ts`) `applyGalleryUpperShade` dims `y > 0.7 m` while `applyGalleryPillarStreak`'s `gpsShaft = smoothstep(1.25, 0.7, vGalleryUp.y)` cuts off the torch streak right where the upper painted band starts.
- Item 4 (plinth boxes): in `r41b_measure.py`, `plinth_L_front` `(0.015..0.085, 0.81..0.89)` sat only on the shadowed camera-facing front face (`L=5.1` vs LOOK `6.4`) and missed the bright aisle-facing inner side face (`x=[245..440], y=[1220..1345]`), where R42B JOIN was `L=29.4, C=35.4, h=56.0` vs LOOK `L=27.3, C=21.7, h=51.5` (+13.7 chroma, reading as pale sandy tan); `plinth_R_front` `(0.860..0.940, 0.81..0.89)` straddled both faces.

Proceeding directly (without waiting) to the Round 43B maps pass (pillars, beams/soffits, floor normal/roughness/sand joints, grey-brown plinths, darker greyer wall blue) and the 2-value statue trial commit.
