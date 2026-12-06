# Round 16 — Clean Two-Model-Only R14 Fit on Latest Main (`5a5d81f4`), Audit & Production Walk Verification

Work branches only; nothing pushed to `main`, no Blender branch merged, no room/chest/torch/camera changes, lower-hem trial left archived on `agent/treasury-figure-r15-art` (`45c17720`).

## Branches & Verified References
- Clean two-model-only port branch: `agent/treasury-figure-r16-port` at `a6ee5f56d950aaaf61dafbe39126548bcb775cff` (branched directly off latest `origin/main` `5a5d81f4`; **2 files changed only**: `public/assets/pillars_treasury/treasury_fallen_figure.glb` and `public/assets/pillars_treasury/treasury_fallen_figure_rough.glb`; `manifest.json`, room shell, chest, and all other artist assets untouched; 19/19 treasury tests pass).
- `S05.png` (attachment & repo original `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png`): `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6` (exact match)
- `04-LOOK.md` (attachment & repo original `kit/04-LOOK.md`): `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (exact match)
- Unit sheet read: `kit/sheets/treasury.md`

## First & Last Visible Ticks (Actual Production Walk, `seed = 1922`, `60 Hz`, carried torch active)
- **First pixel-visible tick**: `9165` (`diffPx = 2`, `maxD = 112` at 320×180 — figure first peeks through doorway from Hall of Pillars)
- **Last pixel-visible tick**: `9355` (`diffPx = 2`, `maxD = 36` — figure leaves left edge of frustum walking toward hero chest; `0` visible pixels on return pass `10122..10132`)
- **Total visible window**: `191` ticks (`3.18 s` at `60 Hz`); zero staged room views substituted.

## Geometry, Clearance & Openings Audit (`world/layout.json` & `TREASURY_FALLEN_FIGURE_POSE`)
Exact Three.js `Euler('XYZ')` placement (`footPivot = [9.76, -3.4629, -41.8606]`, `rotRad = [-0.22, -0.12, 0.32]`) checked against floor `y = -3.5000 m`, north carved wall `z = -42.2500 m`, and spoked wheel `[8.832, -3.0, -41.95]` (`R = 0.455 m`).

| Model | Tris | Bytes | Embedded Tex | Draw / Mat | Floor Gap (protruding) | North Wall Gap (protruding) | Wheel Clearance | Non-Manifold | Welded 0.5 mm Shell Rim Edges (sole / body / shoulder / head / crown) |
| --- | ---: | ---: | ---: | --- | --- | --- | ---: | ---: | --- |
| `installed_film` | `31822` | `1136996` | `0` | `1` / `1` | `+0.083 mm` (`0`) | `+0.046 mm` (`0`) | `+2.05 cm` | `0` | `858 (96 / 192 / 314 / 256 / 0)` |
| `installed_rough` | `13000` | `549336` | `0` | `1` / `1` | `+0.083 mm` (`0`) | `+0.051 mm` (`0`) | `+2.05 cm` | `0` | `1350 (833 / 174 / 177 / 166 / 0)` |
| `r14_film` | `33086` | `1166528` | `0` | `1` / `1` | `+0.080 mm` (`0`) | `+0.079 mm` (`0`) | `+13.03 cm` | `0` | `994 (231 / 229 / 430 / 104 / 0)` |
| `r14_rough` | `12999` | `545064` | `0` | `1` / `1` | `+0.080 mm` (`0`) | `+0.079 mm` (`0`) | `+13.10 cm` | `0` | `733 (194 / 181 / 257 / 101 / 0)` |

- **Protrusion check**: `0` protruding vertices through the floor (`+0.080 mm`) or north carved wall (`+0.079 mm`) on both `r14_film` and `r14_rough`; spoked wheel clearance increases from `+2.05 cm` (installed) to `+13.03 cm` (film) / `+13.10 cm` (rough).
- **Openings check**: `0` non-manifold edges on both tiers. All welded boundary edges are the single-sided draped clothing/collar shell rims and MPFB eye-socket rims inherited from the base rig; on playable `rough`, R14 reduces open rim edges by `45.7%` (`733` vs `1350`, sole `194` vs `833`, collar/head `101` vs `166`).
- **Budget & manifest check**: `public/assets/pillars_treasury/manifest.json` preserved unchanged; `0` embedded textures (reuses room hammered-gold atlas); `1` draw call, `1` material, vertex colors present; `r14_rough = 12,999` tris (strictly within `<= 13,000` figure / `<= 35,000` unit budget).

## Production-Walk Renders, Film/Play Parity & Negative Controls (`1280×720`)
| Frame | Tick | Camera Pos `[x, eyeY, z]` | Rot YXZ `[pitch, yaw, 0]` | Play (Installed vs R14) | Film (Installed vs R14) |
| --- | ---: | --- | --- | --- | --- |
| `00_neg_pre` | `9160` | `[3.525, -1.85, -39.75]` | `[-0.1, -1.5708, 0]` | max_diff=0, px>5=0 (bit-identical) | max_diff=0, px>5=0 (bit-identical) |
| `01_doorway` | `9236` | `[5.172, -1.85, -39.75]` | `[-0.1, -1.5708, 0]` | max_diff=193, px>5=16,186, bbox x=[91..310] y=[298..595] | max_diff=190, px>5=16,706, bbox x=[91..311] y=[297..597] |
| `02_entry` | `9296` | `[6.466, -1.85, -39.852]` | `[-0.1, -1.4834, 0]` | max_diff=201, px>5=31,646, bbox x=[0..234] y=[307..627] | max_diff=183, px>5=32,334, bbox x=[0..234] y=[306..627] |
| `03_neg_chest` | `9461` | `[10, -1.85, -40.162]` | `[-0.1, -1.4834, 0]` | max_diff=0, px>5=0 (bit-identical) | max_diff=0, px>5=0 (bit-identical) |
| `04_neg_return` | `10150` | `[9.446, -1.85, -40.459]` | `[-0.1, 1.0782, 0]` | max_diff=0, px>5=0 (bit-identical) | max_diff=0, px>5=0 (bit-identical) |

## Proof Artifacts, Byte Sizes & SHA-256 Hashes
- `proofs/treasury_figure_r16/r16_doorway_close_detail_and_uncut_entry.png`: `674330` bytes | sha256 `77f3c1563c692c11ae32c77838aae3104d780146ca46333f376377cdd48ec02b`
- `proofs/treasury_figure_r16/r16_film_play_parity_and_negative_controls.png`: `697863` bytes | sha256 `4536a88dadd72f2b2e32369ae41f140ffb75af7436f8cbd5a958ea9dff79fec2`
- `proofs/treasury_figure_r16/r16_geometry_audit.json`: `4963` bytes | sha256 `3531e899f9bba1f488455a6e1b5c64cb02e5f5e6694eccd00ce0f33ae702285c`
- `proofs/treasury_figure_r16/r16_prod_walk_manifest.json`: `17802` bytes | sha256 `28398c94b2aac4e82729bab5609768d0f2c65b05243b26f1ed824d1fa2486fa8`
- `proofs/treasury_figure_r16/visible_ticks_sweep.json`: `4548` bytes | sha256 `430799c3e1423131fbab75b41e991ddc0bfbe73875b4f3133bea61883dd5d514`
- `proofs/treasury_figure_r16/capture_r16_prod_walk.mjs`: `4792` bytes | sha256 `6a451a0f6e0b0f9c88756484304e27a406eac3432764958b701b751d84874e69`
- `proofs/treasury_figure_r16/find_visible_ticks.mjs`: `6520` bytes | sha256 `f5d1eed5662e03a441a7c1d1dbc744e7b0b0f7d80d505d75b3b9abb150cb23fe`
- `agent/treasury-figure-r16-port:public/assets/pillars_treasury/treasury_fallen_figure.glb`: `1166528` bytes | sha256 `7a13565537f996cc092cd2f25ed0d7a648190480f6f32c7462210ade98e1cd4d`
- `agent/treasury-figure-r16-port:public/assets/pillars_treasury/treasury_fallen_figure_rough.glb`: `545064` bytes | sha256 `148c81f94aba91bb8e20e66358077d6c60b8e766f9b1be1632a5e357a1d418fa`
