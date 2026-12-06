# Burial R13: Bier-Edge Ambiguity Resolution & Modest Local Linen-Relief Prototype

Branch: `agent/burial-r9-drag-look-isolation`.
Visual appearance status: **`UNKNOWN`** (worker volume `/dev/root` measured `10M` available out of `25,189M` — `590 MB` below the required `600 MB` reserve plus preview work; per brief, zero preview renders or bakes were produced, and zero Status 174 media or prior R9 controls were opened).

## 1. Resolving the R12 Bier-Edge Area Ambiguity

In R12, the reported `1.159946 m²` for `Comp 5` (gilded bier top, `2` tris, `u ∈ [0.0100, 0.6000], v ∈ [0.7800, 0.9900]`) was the **full 3D surface area of boundary-intersected triangles** (any triangle with a vertex in the closed rectangle `[0.00, 0.22] × [0.00, 0.78]`). Touching the `v = 0.7800` atlas edge does **not** recolor the bier top's full `1.159946 m²`. Separating all four exact quantities by Sutherland-Hodgman UV clipping:

| Region (`mummy.glb`) | Full 3D Area of Intersected Tris (R12 Quantity) | Positive-Area UV Overlap (`[0,0.22]×[0,0.78]`) | Clipped 3D Surface Area (`[0,0.22]×[0,0.78]`) | Mip-0 Bilinear Footprint (`+0.5 px = 0.000244 UV`) Clipped 3D | Mip-5 Trilinear Footprint (`+16 px = 0.0078125 UV`) Clipped 3D |
| --- | --- | --- | --- | --- | --- |
| `forehead_face` (`1,663` tris) | `0.166081 m²` | `0.091302` | `0.166081 m²` | `0.166081 m²` | `0.166081 m²` |
| `head_other` (`817` tris) | `0.110253 m²` | `0.052201` | `0.110253 m²` | `0.110253 m²` | `0.110253 m²` |
| `torso_neck` (`160` tris; `320` at mip 5) | `0.044507 m²` | `0.011507` | `0.039034 m²` | `0.039688 m²` | `0.059118 m²` |
| `bier_top` (`Comp 5`, `2` tris) | **`1.159946 m²`** | **`0.000000`** | **`0.000000 m²`** | **`0.000481 m²`** (`ov_uv=0.000051`) | **`0.015931 m²`** (`ov_uv=0.001702`) |

- **Corrected R12 wording**: `1.159946 m²` is the **full surface area of boundary-intersected triangles**; the bier top's exact positive-area UV overlap and clipped 3D surface area are `0.000000 m²`, while its texture-filter bleed strip along `v = 0.7800` is `0.000481 m²` at mip 0 bilinear and `0.015931 m²` at mip 5 trilinear. Meanwhile, the exact clipped 3D false-positive area on `Comp 0` (`head_other` + `torso_neck`) is `0.149287 m²` (`47.3%` of clipped area `0.315368 m²`).

## 2. Branch-Only Local Linen-Relief Prototype

Implemented in `src/world/burial/mummyLinenRelief.ts` and wired exclusively into `createBurialPropMaterial('mummy', maps)` in `src/world/burial/mummyLoader.ts` (zero changes to `treasure_piles`, `mummy.glb`, baked PNGs, `manifest.json`, room lights, cameras, controls/input, settings, audio, prompts, licence, references, or `main`):

- **Feathered, seam-safe, mip-safe object-space selection (`w_head`)**:
  - `zRange: [-0.80, -0.73]`, `yRange: [0.31, 0.36]`, `nyRange: [0.05, 0.35]`, `metalRange: [0.03, 0.08]` (from existing `metalnessMap` channel `b`).
- **Modest local adjustments (using ONLY the room's existing firelight, `emissiveIntensity: 0`)**:
  - Baked tangent-space normal XY scaled by `1.0 + 0.45 * w_head` + `fwidth(vNormalMapUv)`-attenuated plain-weave flax micro-normal (`weaveFreq = 260.0`, `weaveAmp = 0.06`, attenuated to `0` across `[0.22, 0.48]` Nyquist).
  - Albedo multiplied by `mix(1.0, [0.80, 0.78, 0.75], w_head)` toward `kit/sheets/burial.md` §5 `#826a4a` (lum `109.8`).
  - Roughness lifted by `+0.045` clamped to `[0.90, 0.97]` toward `kit/sheets/burial.md` §5 `0.94`.

## 3. Analytic Comparison vs. Unchanged Material & Outside-Mask Controls

Evaluated across all `10,410` triangles of `mummy.glb` and the 3 baked `2048×2048` maps:

| Region | Tris | `max(w_head)` | Luminance (`base -> r13`) | Mean RGB (`base -> r13`) | Normal XY `mean / p90` (`base -> r13`) | Roughness (`base -> r13`) | Max `|Δ|` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TARGET Forehead/Face** (`z<-0.76, y>0.34, ny>0.2`) | 941 | `1.000000` | `146.49 -> 117.30` | `(168.8,144.0,105.2) -> (137.7,114.9,81.0)` | `0.1232/0.2791 -> 0.1784/0.3667` | `0.8966 -> 0.9379` | local only |
| **CONTROL Neck** (`z∈[-0.73,-0.66]`, non-metal) | 320 | `0.000000` | `127.57 -> 127.57` | `(149.0,125.0,89.8)` unchanged | `0.1498/0.4222` unchanged | `0.8880` unchanged | **`0.000000`** |
| **CONTROL Torso** (`z∈[-0.72,0.10]`, non-metal) | 4,062 | `0.000000` | `128.65 -> 128.65` | `(148.5,126.2,94.6)` unchanged | `0.1553/0.4343` unchanged | `0.8570` unchanged | **`0.000000`** |
| **CONTROL Body Gold/Metal** (`Comp 0, orm.B>0.10`) | 425 | `0.000000` | `191.23 -> 191.23` | `(237.5,187.3,94.4)` unchanged | `0.2365/0.6160` unchanged | `0.3430` unchanged | **`0.000000`** |
| **CONTROL Gilded Bier** (`Comp 1..5, y<=0.240`) | 10 | `0.000000` | `165.70 -> 165.70` | `(206.0,162.2,81.7)` unchanged | `0.0116/0.0234` unchanged | `0.3655` unchanged | **`0.000000`** |

## 4. Verification & Limits

- Automated checks: `tests/burial-r13-linen-relief-trial.test.ts` + `tests/burial-r12-selection-audit.test.ts` + `tests/burial-r11-mummy-cloth-audit.test.ts` + `tests/burial-r9-drag-look-isolation.test.ts` + `src/world/burial/mummyLoader.test.ts` all pass.
- **Limits**: Visual appearance in WebGL is **`UNKNOWN`** until a machine with `>= 600 MB` free + preview headroom captures a matched 1.65 m eye post-mask frame comparing unchanged `burial_mummy_mat` against this R13 branch prototype under normal room firelight.
