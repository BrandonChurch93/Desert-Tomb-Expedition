# Treasury R6 — Hand-Turned Clay Offering Jars, Tied Flax-Linen Mouths & Floor Contact

- **Branch:** `agent/treasury-r6` (branched from `agent/treasury-r5-5519673c` `cfe699a1`, merged with `origin/main` `0f1156a7`)
- **Reusable standalone art commit:** `a55e4f44` (`src/world/treasury/clayJars.ts`, updated with soft-feathered radial floor contact shadows & refined directional kiln fissures in this round)
- **Approved reference verified from git:** `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (`sha256: 12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`)
- **Previously split amphora/linen candidate compared:** `e69dfb4f` (`agent/treasury-r1`, carried into `agent/treasury-r4` `fcb15e34`)
- **Scope guard:** Clay offering jars (`treasury_clay_amphorae`, `treasury_amphora_cloths`, `treasury_amphora_contact_shadows`) ONLY. Hero chest, scorpion jewel, chest lining, fallen figure, room lights, exposure, boundaries, pickup sequence, reach, and invisible helpers are 100% unchanged.

## 1. Visual Diagnosis: Installed Baseline vs Previously Split Candidate (`e69dfb4f`)

1. **Installed baseline (`9d18b6c9` / `origin/main` `0f1156a7`)**:
   - Three identical low-poly uniform orange-red lathes (`1,896` tris total) with cartoon thick black crack blobs and twin torus handles.
   - Smooth 10–14-sided flat cream frustum caps (`treasury_amphora_cloths`) with zero pleats, folds, knot, or cord drape.
   - Harsh ungrounded foot rim sitting on the bright limestone floor with zero ambient contact shadow.
2. **Previously split R2/R4 candidate (`e69dfb4f`)**:
   - Improved clay mottling and added 3 neck cord rings, but the cloth mouth still read as a stiff vertical cylinder hat + rigid conical lampshade flaring out into midair away from the jar shoulder, with an overly coarse checkerboard weave (~1.5 cm grid), nearly identical jar silhouettes, and no soft floor contact shadow beneath the feet.

## 2. Two Distinct Treatments Compared & Selection

Both treatments are implemented in the reusable standalone art module `src/world/treasury/clayJars.ts` and were rendered unmarked at identical cameras (`walk_past`, `s05`, `close`, `walker_room`):

| Metric (`preview` tier, 3 jars) | Installed Baseline (`0f1156a7`) | Treatment A: `hand_turned_ovoid` (Selected) | Treatment B: `lugged_amphora_limewash` |
| --- | --- | --- | --- |
| Silhouette | 3 identical handled lathes | 3 distinct handleless ovoid storage jars (unique height/belly/lean/tone) | 3 broad-shouldered tapered amphorae + 6 compact shoulder ear-lugs + flared pedestal feet |
| Surface | Uniform orange-red + thick black blobs | Dusty sandstone-ochre, aged terracotta & cool ash-buff + wheel striations + fine directional hairline fissures | Weathered calcareous pale lime-slip over raw terracotta |
| Cloth mouth | Rigid flat frustum cylinder | Fine flax linen (~1.8 mm weave), dimpled mouth cap, pleated neck cinch, gravity-draped 4-corner skirt, 3-turn braided hemp cord + reef knot + 2 hanging tails | Shorter scalloped round linen cap + 2-turn dark leather/hemp collar |
| Jar triangles / vertices | 1,224 / 3,672 | 3,234 / 9,702 | 4,074 / 12,222 |
| Cloth & cord triangles / vertices | 672 / 2,016 | 8,052 / 24,156 | 6,900 / 20,700 |
| Contact shadow triangles | 0 | 6 (18 verts) | 6 (18 verts) |
| **Total triangles / vertices** | **1,896 / 5,688** | **11,292 / 33,876** | **10,980 / 32,940** |
| **Draw calls** | **2** | **3** (`+1` merged soft contact shadow) | **3** |
| **Texture bytes (`preview` 256 / `film` 512)** | 786,432 B (0.75 MB) / 3.00 MB | **1,589,248 B (1.52 MB)** / 6.02 MB | 1,589,248 B (1.52 MB) / 6.02 MB |
| **Foot floor-contact gap** | 0.00 mm (ungrounded visual) | **0.0000 mm** (flush flat ring foot + soft feathered shadow) | 0.0000 mm |
| **Peak hand-thrown radial irregularity** | 0.00 mm (exact lathe) | **17.89–18.90 mm** | 17.77–22.16 mm |
| **Min cloth-to-shoulder clearance** | N/A | **14.76 mm** (zero poke-through) | 11.25 mm |

**Selected winner: Treatment A (`hand_turned_ovoid`)** — matches S05's right-foreground handleless ovoid storage jars in silhouette, earthy dusty ochre/terracotta/ash-buff clay tones, and gravity-draped 4-corner tied linen with 3-turn braided hemp cord, reef knot, and hanging tails, while keeping all unit budgets comfortably within `TREASURY_BUDGET` across `rough`, `preview`, and `film` tiers.

## 3. Floor-Contact & Automated Verification

- Direct GLB triangle raycast against `public/assets/pillars_treasury/treasury.glb` confirms exact floor elevation `-3.5000 m` under all 3 jar footprints (`amphora_fg`, `amphora_mid`, `amphora_rear`), matching `TREASURY_BOUNDS.floorLevel = -3.5`.
- `src/world/treasury/clayJars.test.ts` verifies `|gapMm| < 0.05 mm`, `maxRadialIrregularityMm > 6 mm`, `minClothClearanceMm >= 4 mm`, and Area 4a bounds across both treatments and all 3 tiers.
- Full regression suite (`npm run typecheck`, `src/world/treasury/`, `src/walk/`, `src/perform/`, `src/scenes/canyon-walls.test.ts`) passes 111/111 tests.

## 4. Unmarked Proof Manifest (`1280x720`, `preview` tier, tick `9348`)

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `reports/treasury-r6/r6_before_walk_past.png` | 1,212,574 | `1c7f71955a79819fe733747498fa2d032d3da4b31edf6ef65886d701807d6a97` |
| `reports/treasury-r6/r6_before_s05.png` | 1,068,496 | `ca0cf430825049c49a2557a5ca06376fd20e2cfbc38c52278887ff6baadd9732` |
| `reports/treasury-r6/r6_before_close.png` | 1,021,878 | `028e468ede7a073498c356eb5442834d2d066d8bf35f8811f756db5ae0822e18` |
| `reports/treasury-r6/r6_after_ovoid_walk_past.png` | 1,227,423 | `55c8365f098f7e44cb115e42c630cffa1f063c96b3088a9b45f67703cc543d96` |
| `reports/treasury-r6/r6_after_ovoid_s05.png` | 1,069,816 | `d2b539c0e608c6fdca818e00817ae0d3a8482225d83fdb6cae187503161a8a3f` |
| `reports/treasury-r6/r6_after_ovoid_close.png` | 1,057,266 | `83bed7e0d3b3269805c7b633f9b8cc2a6f7b66ff3e6b16c647644e91fc2f21b4` |
| `reports/treasury-r6/r6_after_ovoid_walker_room.png` | 1,124,295 | `bed104822e22e368c278192ff65c9b8cbb0738616fbd6613feeffe17b25c1f39` |
| `reports/treasury-r6/r6_alt_lugged_close.png` | 1,059,358 | `ec9b5c3d3a9942038febd29b5cc6cb7930114fb3f88b4b2ecab5b9b04ba5ded8` |
| `reports/treasury-r6/r6_alt_lugged_walk_past.png` | 1,229,423 | `23fb2a30712e3bf98166319b18cbee9613aaf664eddbece5a73b844d40d75039` |
