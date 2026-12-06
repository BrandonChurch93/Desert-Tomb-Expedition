# Treasury Fallen Figure — Round 3 Proof & Immutable Source Record

## Branches & Commits (No `main` Writes; R1 & R2 Preserved Untouched)

- **R3 Blender/MPFB source & clay GLB**: `agent/treasury-figure-r3` @ `d9aa1cb218e5a22a41a995daf7e7acf3341473b7`
  - `pipeline/blender/treasury/build_treasury_figure_r3.py` (`46,509` bytes, sha256 `f1830b75c0136d0208b3c4575b814667b4a6af12e7baaa72f25f3fc44443a6d8`)
  - `pipeline/blender/treasury/solve_r3_contact.py` (`11,054` bytes, sha256 `66aaa797776966357c0733279c187321a54345a19929fd2618253b3e6497ffbf`)
  - `public/assets/pillars_treasury/treasury_statue_clay_r3.glb` (`1,186,496` bytes, sha256 `767aed0a8d647897cca727229c3b4ed358d8f10344a3270e4e4c5c60f78d6898`, 30,910 tris, 16,029 Blender verts / 22,711 glTF verts, `COLOR_0` baked localized finish mask)
- **R3 Trial loader & room integration**: `agent/treasury-figure-r3-trial` @ `c4a4fa6309c04463df1595a064bdf6b95f7d5318`
  - `src/world/treasury/figureR3Trial.ts` (`7,040` bytes, sha256 `f4f06ffad83b1e0e637fa2fe0bc97edb66b0fd1e659ede0cb0b7e546e68d7bae`)
  - Build verified (`npm run build`, code `b8ac1f222ca0`) + `src/world/treasury/treasury.test.ts` (5/5 passed).
  - Existing room lighting and exposure untouched (no compensating light or exposure change).
- **Preserved R1 branches (untouched)**: `agent/treasury-figure-clay` (`142784be`), `agent/treasury-figure-loader-trial` (`d6452e0e`), `agent/treasury-figure-clay-proofs` (`29c7f305`)
- **Preserved R2 branches (untouched)**: `agent/treasury-figure-r2` (`dc3b3eae`), `agent/treasury-figure-r2-trial` (`ee6dad83`), `agent/treasury-figure-r2-proofs` (`82e062ba`)

## Immutable Upstream & Reference Provenance

- **MPFB base**: CC0 MPFB v2.0.18 (`mpfb2-v2.0.18.tar.gz`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`), Blender `4.5.17 LTS`, external MakeHuman packs: `none`.
- **Supplied S05 key**: `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (`7,027,206` bytes, sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`).
- **Look contract**: `kit/04-LOOK.md`.

## Triangle-Checked Load Path (Actual Transformed Triangles, Not Bounding Boxes)

Verified by `pipeline/blender/treasury/solve_r3_contact.py` against actual `treasury.glb` north carved wall triangles (`z = -42.2500 m`), stone floor triangles (`y = -3.5000 m`), and tilted bronze spoked wheel torus (`[8.832, -3.0, -41.95]`, `R = 0.455 m`, `r = 0.045 m`, `tiltX = -0.18 rad`):

- **Pose**: `footPivot = [9.76, -3.463, -41.8606]`, `rotationOrder = 'XYZ'`, `rotRad = [-0.22, -0.12, 0.32]`
- **Wall contact**: `upper_back_scapula` at `[9.3973, -2.4373, -42.2500]`, **`0.00000 m` gap** (zero wall penetration, **24 vertices within 3 mm**).
- **Crown clearance**: **`+0.02555 m` (2.56 cm)** cleanly forward of the wall (crown never props up the figure).
- **Floor contact**: `right_sole` at `[9.5737, -3.5000, -41.8927]`, **`0.00000 m` gap** (zero floor penetration, **22 vertices within 3 mm**, **38 vertices within 6 mm**, **6.88 cm planted heel/sole contact span**).
- **Spoked wheel clearance**: **`+0.0393 m` (3.93 cm)** positive clearance from the actual tilted bronze spoked wheel torus (`mid_back_waist` closest, zero clipping).

## Unmarked Comparison Plates (`proofs/treasury-figure-r3/`)

All plates are completely unmarked (zero grids, lines, cells, or rulers) and captured at identical room lighting and exposure:

- `r3_clay_triptych_unmarked.png` (`1,059,534` bytes, sha256 `e1591998109308fce1a33a4ee3d3741cbe5af697825405818b0de3ede94f7ec0`) — R3 studio clay front, 3/4, and close-up.
- `r3_support_before_after_unmarked.png` (`1,048,946` bytes, sha256 `4296dc06fdfc9acf20802f718426704407597b2540d4c3899323d88e71cb6b10`) — Side/profile support view (`treasury.support`): R2 clay before | R3 clay after | R3 localized yellow-gold after.
- `r3_walker_clay_before_after_unmarked.png` (`1,346,282` bytes, sha256 `007f04366e0d4f13b91f5a0da2851258ae87169ba73a8c80cf5718796a6dc334`) — Player-height walker clay (`treasury.walker`): R2 before | R3 after.
- `r3_walker_gold_before_after_unmarked.png` (`1,348,646` bytes, sha256 `fe57be4e85a80e4ce979cdd1fe6ab507d07fe99c075e264dab55cf172728017a`) — Player-height walker gold (`treasury.walker`): R2 orange-gold before | R3 localized antique yellow-gold after beside adjacent yellow vessels.
- `r3_s05_before_after_unmarked.png` (`947,406` bytes, sha256 `055ebf910a25f326f45112b2649d0b6b4e06b04a944e4cbefe73acbc67bac718`) — Full actual room S05 (`treasury.s05`): R2 clay before | R3 clay after | R3 localized yellow-gold after.
