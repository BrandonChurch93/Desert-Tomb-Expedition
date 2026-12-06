# Burial R12: Analytical Audit of Proposed Linen Selection & Numerical Textile Map Comparison

Branch: `agent/burial-r9-drag-look-isolation`.
Scope: Strictly analytical / numerical check on `public/assets/burial/mummy/{mummy.glb, mummy_albedo.png, mummy_normal.png, mummy_orm.png}` against textual requirements in `kit/04-LOOK.md` and `kit/sheets/burial.md`. Zero images opened for visual viewing, zero previews, zero renders, zero bakes, zero shader or input edits.

## 1. False-Positive Audit of Proposed R11 UV Rectangle (`u ∈ [0.00, 0.22], v ∈ [0.00, 0.78]`)

`burial_mummy` (`public/assets/burial/mummy/mummy.glb`) contains `10,410` triangles (`5,445` vertices) across `6` connected mesh/UV components:
- `Comp 0`: entire wrapped body (`10,400` tris, `1.5896 m²`), mapped as **one single continuous cylindrical UV sheet** (`u ∈ [0.0100, 0.9900]` head-to-feet, `v ∈ [0.0050, 0.7550]` circumference). There is **no separate UV island for the head or forehead**.
- `Comp 1..4`: gilded bier vertical sides (`2` tris each, `u ∈ [0.62, 0.99], v ∈ [0.77, 0.99]`, `Metal = 1.0`).
- `Comp 5`: gilded bier top (`2` tris, `1.15995 m²`, `y = +0.239 m`, `u ∈ [0.0100, 0.6000], v ∈ [0.7800, 0.9900]`, `Metal = 1.0`).

Measured triangle coverage intersecting `u ∈ [0.00, 0.22], v ∈ [0.00, 0.78]`:
- **Total intersecting**: `2,642` triangles (`2,480` fully inside, `162` straddling the boundary; `1.48079 m²` 3D area, `0.28044` UV area).
- **Target forehead/face (`z < -0.76, y > 0.34`, non-metal)**: `1,663` tris (`62.9%` of rect tris, `0.16608 m²` = `11.2%` of rect 3D area).
- **False positive — Gilded bier top (`Comp 5`, `orm.B > 0.10`)**: `2` tris (`0.1%` of rect tris, **`1.15995 m²` = `78.3%` of rect 3D area**), hit directly because `Comp 5` starts at `v = 0.7800`.
- **False positive — Wrappings outside head (`z >= -0.72`, neck/shoulders, `Comp 0`)**: **`160` tris** (`6.1%` of rect tris, `0.04451 m²` = `3.0%` of rect 3D area, reaching `z = -0.709`).
- **False positive — Non-face head/neck sides & underside (`z < -0.72, y <= 0.34`, `Comp 0`)**: **`817` tris** (`30.9%` of rect tris, `0.11025 m²` = `7.4%` of rect 3D area, down to `y = +0.256`).
- **Body metal (`Comp 0`, `orm.B > 0.10`)**: `0` tris hit (`1,301` body metal tris span `z ∈ [-0.4051, 0.6726]`, `u ∈ [0.3842, 0.9806]`).
- **Total false positives**: **`979 / 2,642` triangles (`37.1%`)** and **`1.31471 / 1.48079 m²` (`88.8%` of 3D surface area)**, plus `162` boundary-straddling triangles creating a hard seam across the neck.

**Verdict on R11 UV rectangle**: **Rejected.** Even trimming `v_hi` below `0.7800` leaves only a `0.025` UV gutter (`51.2` texels at 2048×2048; `< 1` texel at mip 6) between `Comp 0` (`v_max = 0.7550`) and `Comp 5` (`v_min = 0.7800`), and still includes `977` non-forehead body triangles (`160` outside the head) with a hard boundary seam across `Comp 0`.

## 2. Feathered, Seam-Safe, and Mip-Safe Local Selection Definition

Use a continuous **3D object-space** selection evaluated on `mummy.glb` local coordinates (`p = vLocalPos`, `n = normalize(vLocalNormal)`, origin `[0, -2.86, -110.25]`) combined with a smooth non-metal ORM gate:

```glsl
float w_z        = 1.0 - smoothstep(-0.80, -0.73, p.z); // 1.0 on z <= -0.80 (crown/brow/nose), 0.0 on z >= -0.73 (neck/torso)
float w_y        = smoothstep(0.31, 0.36, p.y);         // 1.0 on y >= 0.36 (upper face), 0.0 on y <= 0.31 (7.1 cm above bier y=0.239)
float w_ny       = smoothstep(0.05, 0.35, n.y);         // 1.0 on upward-facing forehead/face, 0.0 on underside/back
float w_nonmetal = 1.0 - smoothstep(0.03, 0.08, orm.b); // smooth exclusion of any metallic pixel
float w_head     = w_z * w_y * w_ny * w_nonmetal;
```

- **Seam-safe**: On `Comp 0`, the cylindrical UV `v`-seam (`v < 0.02` / `v > 0.74`, `58 + 58` tris) lies along the underside of the head (`x ∈ [-0.010, +0.018], y ∈ [0.272, 0.369], n_y ≈ -0.85`). Because `w_head` depends on continuous `(p, n)` and fades `w_ny -> 0` well before the underside, it has zero discontinuity across UV seams.
- **Mip-safe**: `w_z * w_y * w_ny` is analytic in object space (zero mip bleed across the `0.025` UV gutter to `Comp 5`). Any future procedural warp/weft normal frequency evaluated in UV space (`15.70 px/cm` on forehead) must additionally attenuate its amplitude by `1.0 - smoothstep(0.25, 0.50, max(length(dFdx(vUv)), length(dFdy(vUv))) * weaveFreq)` to prevent mip/grazing aliasing.
- **Measured false-positive coverage of `w_head` on actual triangles**:
  - Target forehead/face (`z < -0.76, y > 0.34`): `1,141` tris with `w > 0.01` (`939` with `w > 0.50`, effective area `0.08892 m²`).
  - Head sides/neck feather zone (`z < -0.72`, other): `85` tris with `w > 0.01`, **`0` tris with `w > 0.50`** (`w_mean = 0.0142`, effective area `0.00270 m²`).
  - **Torso/limbs wrappings (`z >= -0.72`)**: **`0` tris, `0.00000 m²`, `w_mean = 0.0000`** (`0.0%` FP).
  - **Body metal (`Comp 0`, `orm.B > 0.10`)**: **`0` tris, `0.00000 m²`, `w_mean = 0.0000`** (`0.0%` FP).
  - **Gilded bier (`Comp 1..5`)**: **`0` tris, `0.00000 m²`, `w_mean = 0.0000`** (`0.0%` FP).

## 3. Numerical Textile Map Comparison (`2048×2048`, Triangle-Centroid Sampled)

| Region | Tris | 3D Area | Texel Density | Albedo RGB Mean | Lum Mean (Std) | Albedo HF Grad Mean (p90) | Normal XY Mag Mean (p90) | Normal HF Grad Mean (p90) | ORM AO Mean (p10) | ORM Rough Mean (Std) | ORM Metal Mean |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Forehead/Face (`z<-0.76, y>0.34, ny>0.2`) | 941 | `0.0944 m²` | `15.70 px/cm` | `(168.8, 144.0, 105.2)` | `146.5 (18.8)` | `9.01 (14.69)` | `0.1232 (0.2791)` | `0.2171 (0.3022)` | `0.896 (0.690)` | `0.897 (0.011)` | `0.000` |
| Head sides/back/neck (`z<-0.72`, other) | 817 | `0.1103 m²` | `14.09 px/cm` | `(163.7, 138.9, 100.9)` | `141.4 (19.4)` | `8.05 (13.83)` | `0.1296 (0.3037)` | `0.2238 (0.3079)` | `0.736 (0.323)` | `0.896 (0.012)` | `0.000` |
| Torso linen (`z∈[-0.72,0.10], ny>0.2`, non-metal) | 1,512 | `0.3382 m²` | `12.36 px/cm` | `(157.0, 134.3, 100.8)` | `136.7 (21.5)` | `9.40 (14.37)` | `0.1609 (0.4510)` | `0.2630 (0.4195)` | `0.981 (0.957)` | `0.868 (0.122)` | `0.001` |
| Body metal collar/straps (`Comp 0, orm.B>0.1`) | 1,301 | `0.1828 m²` | `14.25 px/cm` | `(158.3, 132.4, 99.6)` | `135.5 (51.4)` | `17.65 (60.16)` | `0.2036 (0.6787)` | `0.1755 (0.4942)` | `0.989 (0.973)` | `0.533 (0.276)` | `0.329` |
| Gilded bier top (`Comp 5, y=0.239`) | 2 | `1.1599 m²` | `6.69 px/cm` | `(190.5, 149.5, 75.5)` | `152.9 (15.6)` | `0.62 (1.11)` | `0.0055 (0.0055)` | `0.0078 (0.0078)` | `0.443 (0.302)` | `0.341 (0.027)` | `1.000` |

Key sourced gaps against `kit/sheets/burial.md` §5 (`#826a4a`, lum `109.8`, roughness `0.94`) and `kit/04-LOOK.md` §2.8:
- **Peak normal relief**: Forehead/face `p90 = 0.2791` is **38.1% lower** than torso linen (`p90 = 0.4510`), and peak normal HF gradient (`p90 = 0.3022`) is **28.0% lower** than torso (`0.4195`), despite `27%` *higher* texel density (`15.70` vs `12.36 px/cm`).
- **Albedo**: Forehead/face mean luminance (`146.5`) is `+9.8` brighter than torso linen (`136.7`) and `+36.7` brighter than the `#826a4a` (`109.8`) sheet target, with `13%` lower tonal std (`18.8` vs `21.5`).
- **Roughness**: Forehead/face roughness is flat at `0.897 ± 0.011`, `0.043` below the `0.94` aged-linen matte target.
