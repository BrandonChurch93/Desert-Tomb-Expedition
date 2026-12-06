# Scorpion R50: Hero Claw Penetration & Point-Slip Projected Geometry (Approach & Hiss, Front & Side)

Source-only geometric projection; R49 (`39b7907a`), R46 (`bb9d20aa`), and R44 (`235c3761`) preserved untouched; no rig/route/camera/audio/settings edits; no renders.

## Capture Gate Status
- Machine check: `nvidia-smi` unavailable (`NO_NVIDIA_GPU`), `/dev/dri` absent (`NO_DRI`). This sandbox does not meet the real GPU capture gate.
- Per R50 brief: reporting **projected pixel displacement (`1920x1080`, `62 deg` vFOV), solid-geometry occlusion (76 Area 7 solids), and viewing distance (`m`) as geometry — NOT a visual verdict.**

## Setup
- Hero mesh: `public/assets/creatures/scorpion/scorpion.glb` (`scorpion_leg_tibia_mesh`) swapped onto all 8 articulated legs.
- Surface: actual sloped sand triangles (`public/assets/gallery/architecture/sand.glb`, `1,722` tris, `placement.json` `[0, -3.5, -87.35]`) via `createGallerySandSurfaceSampler(gallery.group, GALLERY_FLOOR_Y)`.
- Ordinary player eyes (`eyeY = -1.85 m` = `1.65 m` above floor, `1920x1080`, `62 deg` vFOV):
  - Approach Front: `[0.0, -1.85, -94.5]` looking at `[0.0, -3.1, -99.8]`.
  - Approach Side: `[2.8, -1.85, -99.5]` looking at `[0.0, -3.2, -99.8]`.
  - Hiss Front: `[0.0, -1.85, -96.0]` looking at `[0.0, -3.1, -98.8]`.
  - Hiss Side: `[2.8, -1.85, -98.5]` looking at `[0.0, -3.2, -98.8]`.

## R46 (`bb9d20aa`) vs R44 (`235c3761`) Projected Geometry Table

### Approach (`emerge`, ticks `0..300`, using R49 worst intervals)

| Event | Branch | Leg / Interval / Tick | Metric (3D) | Front Eye (`dist`, `los`, `frust`, `projPx`) | Side Eye (`dist`, `los`, `frust`, `projPx`) |
| --- | --- | --- | --- | --- | --- |
| Worst planted penetration | R46 | `R1` `t229..t254` `@t232` (`idx 280`) | `-17.453 mm` | `4.932 m`, `clear`, `inFrust=true`, **`3.35 px`** | `1.979 m`, `clear`, `inFrust=false`, `7.15 px` |
| Worst planted penetration | R44 | `L1` `t0..t12` `@t0` (`idx 280`) | `-18.361 mm` | `7.225 m`, `clear`, `inFrust=true`, **`2.29 px`** | `5.179 m`, `clear`, `inFrust=true`, **`3.18 px`** |
| Worst **same material point** slip | R46 | `R1` `t168..t180` `@t180` (`idx 283`) | `13.911 mm` | `5.962 m`, `clear`, `inFrust=true`, **`1.10 px`** | `2.114 m`, `clear`, `inFrust=true`, **`6.97 px`** |
| Worst **same material point** slip | R44 | `L2` `t47..t77` `@t77` (`idx 280`) | `22.769 mm` | `7.957 m`, **occluded (`Plinth, left 8`)**, `1.15 px` | `6.851 m`, `clear`, `inFrust=true`, **`2.90 px`** |
| Worst **moving contact patch** slip | R46 | `R1` `t45..t56` `@t56` (`idx 283 -> 243`) | `98.954 mm` (same pt: `5.999 mm`) | `8.976 m`, `clear`, `inFrust=true`, **`9.92 px`** | `4.869 m`, `clear`, `inFrust=true`, **`30.40 px`** |
| Worst **moving contact patch** slip | R44 | `L2` `t47..t77` `@t77` (`idx 280 -> 280`) | `22.769 mm` (same pt: `22.769 mm`) | `7.957 m`, **occluded (`Plinth, left 8`)**, `1.15 px` | `6.851 m`, `clear`, `inFrust=true`, **`2.90 px`** |

### Hiss (`hiss`, ticks `h0..h120` at fight station `[0, -2.9, -98.8]`)

| Event | Branch | Leg / Interval / Tick | Metric (3D) | Front Eye (`dist`, `los`, `frust`, `projPx`) | Side Eye (`dist`, `los`, `frust`, `projPx`) |
| --- | --- | --- | --- | --- | --- |
| Worst planted penetration | R46 | `R0` `t0..t120` `@h67` (`idx 280`) | `-1.501 mm` | `3.024 m`, `clear`, `inFrust=true`, **`0.53 px`** | `2.026 m`, `clear`, `inFrust=false`, `0.60 px` |
| Worst planted penetration | R44 | `R0` `t0..t120` `@h65` (`idx 280`) | `-1.712 mm` | `2.926 m`, `clear`, `inFrust=true`, **`0.62 px`** | `2.102 m`, `clear`, `inFrust=false`, `0.70 px` |
| Worst **same material point** = **moving contact patch** slip | R46 | `R0` `t0..t120` `@h58` (`idx 280 -> 280`) | `2.822 mm` | `3.024 m`, `clear`, `inFrust=true`, **`1.72 px`** | `2.026 m`, `clear`, `inFrust=false`, `0.90 px` |
| Worst **same material point** = **moving contact patch** slip | R44 | `R0` `t0..t120` `@h58` (`idx 280 -> 280`) | `2.833 mm` | `2.926 m`, `clear`, `inFrust=true`, **`1.94 px`** | `2.102 m`, `clear`, `inFrust=false`, `1.13 px` |

## Key Geometric Distinctions (Not a Visual Verdict)
- **Hiss**: Both R46 and R44 are sub-pixel for penetration (`0.53–0.62 px` front) and `< 2 px` for planted slip (`1.72–1.94 px` front), with zero contact-patch vertex switching (`idx 280 -> 280`).
- **Approach (front ordinary eye)**: R46 worst penetration (`-17.453 mm`, `R1@t232`) projects to `3.35 px` at `4.93 m` (comparable to R44's `2.29 px` at `7.23 m`); R46 worst same-material-point slip (`13.911 mm`, `R1@t180`) projects to `1.10 px` at `5.96 m`.
- **Approach (moving contact patch vs same material point on R46)**: During the tucked bay exit (`R1 t45..t56 @t56`), the instantaneous minimum-clearance vertex shifts `98.954 mm` (`9.92 px` front, `30.40 px` side) from claw hook `idx 283` to lower-tarsus vertex `idx 243`, while the same physical material point (`idx 283`) moves only `5.999 mm`.
- **No speculative rig edit**: Without a real GPU capture verdict on whether the `3.35 px` front penetration or `6.97 px` side-only walking point slip reads as a visible defect, R46 (`bb9d20aa`) and R44 (`235c3761`) are left unmodified.
