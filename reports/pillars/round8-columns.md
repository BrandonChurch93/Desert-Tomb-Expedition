# Hall of Pillars — Round 8: Workstream A — Near Columns Stone/Paint Proportions & Material Response (`agent/pillars-r8-columns`)

## 1. Scope & Constraints
- **Branch**: `agent/pillars-r8-columns` (branched from `30b4333f`, completely independent of `agent/pillars-r8-trough` and the R7 door/mirror port).
- **Modified files**: Only the column UV strip (`x = 0..639`) of `public/assets/pillars_treasury/hall_pillars_albedo.png`, `hall_pillars_normal.png`, `hall_pillars_orm.png`, and synced byte/texture stats in `public/assets/pillars_treasury/manifest.json`.
- **Untouched**: Floor & wall-relief atlas strips (`x = 640..2047`), `hall_pillars.glb` geometry (column centres, radii, beam clearance, triangle counts), all lights, camera, exposure, mirrors, far door, sun seal, and oil troughs.
- **S04 Reference SHA-256**: `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999` (verified against `config/showcase.json`).

## 2. Root Cause & Trial History
On `installed-main` (`30b4333f`), the live columns rendered from `HALL_PILLARS_ASSET` had saturated yellow-orange mid-shaft paint with glossy semi-metallic response (`roughness ~0.41`, `metalness ~0.24`), reading as flat saturated orange paint under firelight rather than worn limestone with faded painted bands.

1. **`col-trial1` (REJECTED)**: Desaturated and roughened the column strip (`roughness 0.84..0.94`, `metalness 0.0`, preserving Cycles AO in ORM red channel 100%) with weathered stone noise and chipped paint. Visually improved, but the mid-shaft still retained slightly too much warm yellow-ochre paint saturation compared to S04's worn buff stone shafts.
2. **`col-trial2` (ACCEPTED / COMMITTED at `7795a86b`)**: Shifted the mid-shaft to authentic matte weathered buff limestone with subtle mineral pitting, vertical mortar/chisel wear, and faded, chipped indigo/ochre/terracotta/emerald painted bands preserving every lotus, star, scale, dot, and chevron motif.

## 3. Matched Views (`installed-main` `30b4333f` vs `col-trial2`, locked `t = 2.000 s`, 1280×720 rough)
| View | Installed DC | Trial 2 DC | Trial 2 SHA-256 |
|---|---:|---:|---|
| `s04-ref-lit` | 104 | 104 | `852af8726ab4c9b319d87c6995d081f0bbd9772b8aab68668c472ce867c0f35e` |
| `walk-165-lit` | 86 | 86 | `ba0fa67c02bd427f0db6f72d9b107f765c1233a3cdec90eda854e7e3083590ea` |
| `walk-165-col-close` | 80 | 80 | `9e802533c9f0e4a2adafeade84c444445bb0103eb70b7022276fbaf8f3b7259e` |
| `walk-165-trough-close` | 96 | 96 | `e52320cf6955fafecf0ce895a9609a7bd8fa7dd1f80f710571d9efa904dd791f` |
| `walk-165-return-dark` | 66 | 66 | `6106ac8ad02e141c239b8ef329eeafbcb058f0ffa4948764f9b7f944a6f836d1` |
| `walk-165-entry-dark` | 83 | 83 | `12cbf0a830ef40a50fdd103bf47e80ab5969cb5ae78bc1273635487f0d917666` |

## 4. Budget, Proofs & Verification
- `hall_pillars` texture footprint reduced `9.768 MB → 9.524 MB`. Draw calls identical on every view (`+0`).
- `npm run typecheck`: PASS. `blenderAssets.test.ts` (8/8) + `pillars.test.ts` (6/6): PASS.
- Immutable proof archive: `origin/agent/pillars-r8-proof` (`4559ef629348bc86ecb2c0252f54580a8e682af1`), paths under `r8/columns/`.
