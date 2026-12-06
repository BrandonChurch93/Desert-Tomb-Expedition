# Treasury R7 — Thinner Linen Mouths, Softened Rim/Feet & Full-Room Budget Audit

- Branch: `agent/treasury-r7` (branched cleanly from `agent/treasury-r6` `68948581`, preserving R6 controls `'hand_turned_ovoid'` and `'lugged_amphora_limewash'` independently)
- Scope: Only the three clay offering jars (`src/world/treasury/clayJars.ts` and `src/world/treasury/clayJars.test.ts`). Zero changes to the chest, golden vessels, fallen bronze figure, neighboring walls, lighting, rules, or pickup.

## 1. Visual & Geometric Refinements (`hand_turned_ovoid_r7`)

- **Eliminated the thick flat-topped drum hat & dark solid rim ring:** Replaced the flared 0.61-radius clay collar on `hand_turned_ovoid_r7` with a modest rounded clay lip (`0.552 * neckScale`) and rebuilt the cloth mouth as a continuous concave-hollowed cap (`-13 mm` central gravity sag) that crests `+5 mm` above the clay top and rolls smoothly around a `16 mm` rounded arc outside the lip (`+4.2 mm` radial clearance) down into the neck waist — eliminating both the terracotta rim poke-through and normal discontinuity that caused the dark outline ring in `walk_past`.
- **Legible gravity, cord pressure & thin fabric thickness:** Tightened the neck cinch under a slimmer 2-turn hemp twine (`cordRadius = 5.4 mm`) with crisp vertical gathers above and below the binding. Below the cord, the cloth hugs the rounded ovoid shoulder closely (`2.2–5.5 mm` total clearance, tapering thinly toward the hem edge) so the visible perimeter reads as thin woven linen rather than a thick overhanging shell.
- **Broken repeated hems & modest knot:** Each jar (`amphora_fg`, `amphora_mid`, `amphora_rear`) uses distinct asymmetric corner angles, drop weights, and an irregular tucked-up side pinch so no two hems repeat; the double-lobe reef boss was replaced with a single compact modest fastening knot and two short gravity-drooping twine ends.
- **Eliminated dark solid foot edge & verified soft contact shadow:** Duplicated the flat base closure ring vertices on `hand_turned_ovoid_r7` so downward-facing base normals do not bleed into the outer foot wall, softened `footAO` (`0.88 -> 1.0`) and `footGrime` (`0.12`), and tightened the floor contact shadow (`alpha = 0.30`, `shadowHalf = 1.42x`, `y = floorLevel + 0.0008 m`).
  - Foot contact offset: `0.0000 mm` on all 3 jars against both `TREASURY_BOUNDS.floorLevel` (`-3.500 m`) and `public/assets/pillars_treasury/treasury.glb` (`-3.500 m`).
  - Contact shadow non-overlap (all 3 jars): `>= 216.9 mm` clear of every chest footprint (`amphora_fg: 216.9 mm`, `amphora_mid: 557.7 mm`, `amphora_rear: 531.9 mm`), `>= 262.3 mm` clear of every neighboring jar foot (`395.6 / 266.7 / 262.3 mm`), and strictly inside `TREASURY_BOUNDS`.

## 2. Jar-Only Comparison (R6 Controls Preserved Independently)

| Treatment | Tier | Draw calls | Jar tris | Cloth/cord tris | Total tris | Vertices | Jar RGBA8 bytes | Min cloth clearance |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `hand_turned_ovoid` (R6 control) | `rough` | 3 | 1,998 | 7,380 | 9,384 | 28,152 | 1,589,248 (1.52 MB) | 14.75 mm |
| `hand_turned_ovoid` (R6 control) | `preview` | 3 | 3,234 | 8,052 | 11,292 | 33,876 | 1,589,248 (1.52 MB) | 14.76 mm |
| `hand_turned_ovoid` (R6 control) | `film` | 3 | 5,124 | 9,060 | 14,190 | 42,570 | 6,307,840 (6.02 MB) | 14.70 mm |
| `lugged_amphora_limewash` (R6 alt) | `rough` | 3 | 2,838 | 6,228 | 9,072 | 27,216 | 1,589,248 (1.52 MB) | 11.27 mm |
| `lugged_amphora_limewash` (R6 alt) | `preview` | 3 | 4,074 | 6,900 | 10,980 | 32,940 | 1,589,248 (1.52 MB) | 11.25 mm |
| `lugged_amphora_limewash` (R6 alt) | `film` | 3 | 5,964 | 7,908 | 13,878 | 41,634 | 6,307,840 (6.02 MB) | 11.35 mm |
| `hand_turned_ovoid_r7` (R7 active) | `rough` | 3 | 1,218 | 2,370 | 3,594 | 10,782 | 1,589,248 (1.52 MB) | 2.76 mm |
| `hand_turned_ovoid_r7` (R7 active) | `preview` | 3 | 3,234 | 7,866 | 11,106 | 33,318 | 1,589,248 (1.52 MB) | 2.76 mm |
| `hand_turned_ovoid_r7` (R7 active) | `film` | 3 | 5,124 | 9,306 | 14,436 | 43,308 | 6,307,840 (6.02 MB) | 2.73 mm |

- `rough`-tier jar geometry drops from **9,384 tris -> 3,594 tris (-61.7%)** while preserving the 3-jar draw count (`3`).

## 3. Measured Full Treasury Room Totals (`rough`, `preview`, `film`)

With the production shell (`public/assets/pillars_treasury/treasury.glb`, 1 batch / 6,938 tris + 3 baked 2048×2048 PBR maps) actually loaded, open hero chest and scorpion jewel present, and the 9 replaced code-built meshes hidden (`TREASURY_ASSET.replaces`):

| Mode & Tier | Mesh batches | Visible tris | Total unique RGBA8 base-level bytes | Inherited shell maps (3 × 2048²) | Jar textures | Other visible code props (open chest + jewel) | Status vs 16 MB whole-room target |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Shell + Code (`rough`, R7) | 20 | 19,461 | 55,066,624 B (52.52 MB) | 50,331,648 B (48.00 MB, 91.4%) | 1,589,248 B (1.52 MB, 2.9%) | 3,145,728 B (3.00 MB, 5.7%) | **OVER BUDGET (3.28×)** |
| Shell + Code (`preview`, R7) | 20 | 27,261 | 55,066,624 B (52.52 MB) | 50,331,648 B (48.00 MB, 91.4%) | 1,589,248 B (1.52 MB, 2.9%) | 3,145,728 B (3.00 MB, 5.7%) | **OVER BUDGET (3.28×)** |
| Shell + Code (`film`, R7) | 20 | 30,879 | 69,222,400 B (66.02 MB) | 50,331,648 B (48.00 MB, 72.7%) | 6,307,840 B (6.02 MB, 9.1%) | 12,582,912 B (12.00 MB, 18.2%) | **OVER BUDGET (4.13×)** |
| Code-only fallback (`rough`, R7) | 28 | 18,003 | 7,094,272 B (6.77 MB) | 0 B | 1,589,248 B (1.52 MB) | 5,505,024 B (5.25 MB) | Within 16 MB (no shell) |
| Code-only fallback (`film`, R7) | 28 | 30,893 | 28,327,936 B (27.02 MB) | 0 B | 6,307,840 B (6.02 MB) | 22,020,096 B (21.00 MB) | Over 16 MB (film maps) |

### Inherited Shell Map Audit vs Baseline
- `public/assets/pillars_treasury/treasury_albedo.png`: `2048×2048` RGBA8 = **16,777,216 B (16.00 MB)** (`3,000,562 B` PNG on disk)
- `public/assets/pillars_treasury/treasury_normal.png`: `2048×2048` RGBA8 = **16,777,216 B (16.00 MB)** (`5,304,397 B` PNG on disk)
- `public/assets/pillars_treasury/treasury_orm.png`: `2048×2048` RGBA8 = **16,777,216 B (16.00 MB)** (`2,878,369 B` PNG on disk)
- **Subtotal inherited shell maps:** **50,331,648 B (48.00 MB)** — unchanged from baseline and already **3.00× the entire 16 MB room target** before any jar, chest, or jewel map is counted. Even with zero jar textures, the room with shell loaded sits at `53,477,376 B` (`51.00 MB`).
- **Conclusion:** The full room with the production shell loaded is **NOT** within the 16 MB target on either `rough` (`52.52 MB`) or `film` (`66.02 MB`).

### Proposed `rough`-Tier-Only Remedy (Preserves 2048×2048 Originals, `film` Quality & Chest Pickup)
1. **Leave original `2048×2048` PNGs and `film`/`preview` rendering untouched:** Do not overwrite `public/assets/pillars_treasury/treasury_{albedo,normal,orm}.png`, do not lower `film` texture resolution (`512×512` procedural / `2048×2048` shell), and do not modify `treasury.glb` or the openable hero chest / scorpion jewel pickup.
2. **Add a `tier === 'rough'` texture path in `loadBlenderAsset` (`src/world/pillarsTreasury/blenderAssets.ts`):** When `tier === 'rough'`, downsample the 3 inherited shell maps at load time (via offscreen canvas / `createImageBitmap` resize, or sibling `rough`-only 1024×1024 textures) to `1024×1024` RGBA8 (`3 × 4,194,304 B = 12,582,912 B = 12.00 MB`, saving **37.75 MB**).
3. **Step procedural `rough`-tier prop maps (`clayJars.ts` + `textures.ts`) from `256×256` to `128×128` on `rough` only** (keeping `64×64` contact shadow): `18 × 65,536 B + 16,384 B = 1,196,032 B (1.14 MB)`, saving **3.54 MB**.
4. **Projected `rough`-tier whole-room total:** `12,582,912 + 1,196,032 =` **13,778,944 B (13.14 MB)** base-level RGBA8 — **2.86 MB under the 16 MB whole-room target** (and if mipchains must also fit under 16 MB on `rough`, downsampling `treasury_orm` alone to `512×512` brings base-level to `10.14 MB` and full mipchain `×4/3` to `13.52 MB < 16 MB`), with zero degradation to `film` or `preview` stills and zero change to chest/jewel pickup.

## 4. Unmarked Visual Proofs & Verification

| File | View | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `reports/treasury-r7/r7_ovoid_close.png` | Close jar view | 1,051,896 | `58d0c30e9ac21b20e36865c707eb86eaf031546cec93e6193e22e0ba8465774c` |
| `reports/treasury-r7/r7_ovoid_walk_past.png` | Moving player walk-past | 1,224,733 | `84ae578e7d47ac3da176b32bec6992e5c552fe4f7615e3172f73716c4127cf98` |
| `reports/treasury-r7/r7_ovoid_s05.png` | Approved S05 distance | 1,069,385 | `1f47ff4949ddbb190a89fb0bd849782c5b3706b5e6384bef734b35e7e7020428` |
| `reports/treasury-r7/r7_ovoid_walker_room.png` | Walker room view | 1,120,074 | `56f20058dc73f70680a2afc1f08e3ef2883933de0bd91f82d6d45cc4eb44f252` |

- Typecheck & tests: `npm run typecheck` clean; `npx vitest run src/world/treasury/ src/walk/ src/perform/ src/scenes/canyon-walls.test.ts` -> **10/10 files, 112/112 tests passed**.
