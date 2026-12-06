# Scorpion Round 21 — Numerical Scale Diagnosis & Clay Comparison

## Numerical Scale Discrepancy Diagnosis (from code & `world/layout.json`)

- `SCORPION_FIGHT_POS` (`src/scenes/mechanisms.ts:332`) = `[0.0, -2.9, -98.8]` (floor `y = -3.50`, `GROUND_Y = -3.50`, `BODY_HOVER_Y` offset `+0.60 m` / rig base at `y = -3.50`).
- `WALKER_FIGHT_POS` (`src/creatures/scorpion.ts:37`) = `[0.0, -3.5, -96.0]` (`2.80 m` walker clearance in front of scorpion center).
- Gallery of Kings (`world/layout.json`, Area 7): room width `8.80 m` (`x ∈ [-4.40, +4.40]`), flanking statue plinths at `x = ±3.45`, width `1.60 m` (inner faces at `x = ±2.65`, clear aisle width `5.30 m` between plinth inner faces; `6.40 m` between statue centers), plinth height `0.70 m` (`y = -3.50..-2.80`), plinth centers at `z = -96.40` (Plinth 7, `z_local = +2.40`) and `z = -99.90` (Plinth 8, `z_local = -1.10`).
- `scorpion.fit` camera (`S09.endPos` in `src/capture/filmShots.ts:229`): position `[0.0, -1.85, -88.5]`, target `[0.0, -2.25, -96.0]`, fitted lens `54.0°` vertical FOV (`84.34°` horizontal FOV at `16:9`, `tan(vFOV/2) = 0.5095`, `tan(hFOV/2) = 0.9058`).
- Distance from `scorpion.fit` camera to scorpion center (`z = -98.8`): `d_center = 10.30 m` (vs `7.50 m` in `scorpion.test` at `z = -91.3`, ratio `1.373×`).
- At the forward claw plane (`z ≈ -96.4`, `d_claw = 7.90 m`): full horizontal frame width = `2 * 7.90 * 0.9058 = 14.31 m`. A creature conforming to the approved unit sheet (`6.0–7.0 m` width; `claw_span = 7.05 m`) fills **`51.4%`** of the `scorpion.fit` frame width (`u ∈ [0.243, 0.757]`).
- **Documented physical limit**: Matching S09's `~84%` horizontal frame fill (`u ∈ [0.08, 0.92]`) at the fixed `scorpion.fit` camera (`z = -88.5`), fixed `54.0°` vFOV lens, and fixed placement (`z = -98.8`) would require a claw span of **`~12.0 m`**, which is physically impossible inside the `8.80 m`-wide Gallery of Kings (`3.2 m` wider than the stone walls) and `1.7×` beyond the `6.0–7.0 m` unit sheet width. The Round 20 Blender clay camera also gave a misleading `1.58×` larger read because it had used `70°` horizontal FOV (`42.9°` vFOV) at `8.35 m`; Round 21 Clay is locked to the exact `scorpion.fit` camera (`z_local = 10.30 m`, `54.0°` vFOV).

## Clay 2 Geometry Upgrades (`pipeline/blender/scorpion/build_scorpion.py`)

- **Broad outer pincer wedges + tapered lower fingers + visible forward elbows**: Rebuilt `build_claw_palm` as a solid faceted wedge (`claw_span = 7.049 m`, `Plinth 7` clearance `+0.155..0.160 m`, `inside_verts = 0`) with tapered toothed lower jaw (`build_claw_movable`) and visible angled forward forearms/elbows (`CLAW_UPPER_LEN = 0.88 m`, `CLAW_FOREARM_LEN = 0.96 m`) reaching cleanly in front of the legs.
- **Sleeker, higher-slung body with open sightline to head shield & 7 overlapping back plates**: Raised `HIP_HEIGHT_M = 0.72 m`, narrowed carapace width to `2.64 m` (`body_w = 0.143` of frame vs S09 `~0.16`), pitched nose-down (`BODY_PITCH_RAD = 0.20 rad`) so the sculpted head shield, eye cluster, and 7 deeply stepped, ridge-keeled overlapping tergite plates all read clearly in the fitted view, flowing into thicker armored metasoma tail segments (`TAIL_RADII = [0.245..0.180, 0.30]`, `tailTopV = 0.159` vs S09 `0.130`).
- **Legs lower than carapace & palms, feet planted on floor, zero plinth clipping**: All 8 knees peak `0.42–0.46 m` below the carapace dome (`knee_max_y = 1.974 m` vs `back_max_y = 2.395 m`), all 8 feet sit flush on the floor (`y = -0.006..-0.008 m`) inside the clear aisle (`|x| ≤ 2.62 m`), with `inside_verts = 0` on all four flanking plinths (`Plinth 7 L/R` and `Plinth 8 L/R`).
- **Budget**: `unique_tris = 13,760`, `instanced_tris = 19,920` (cap `25,000`).

## Unmarked `2720x1530` Clay Copies & SHA-256

- `out/work/scorpion_r21/attach/scorpion_r21_clay2_beside_s09.png`: `90fa97e8b04169c151bd83ce79395af22aeffd7cb1634f4d1bd4b989db0f5818`
- `out/work/scorpion_r21/attach/scorpion_r21_clay2_fit.png`: `553298a50fa5a240fe4c4d2b757be3281ae3e9158a590d4bbc9e7afb5f625312`
- `out/work/scorpion_r21/attach/scorpion_r21_clay2_side.png`: `79da031964a4339465162e29523f5cd293b6c7c3f58837f9973a8e2e1d823697`
