# Hall of Pillars — Round 8: Full-World Integration Check (`bc11f3d0` vs `30b4333f`) & Fire Trough Workstream B

## 1. S04 Reference Verification
- `references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png`:
  `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999`
- Attached `S04.png`:
  `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999`
- `config/showcase.json` (`S04.sha256`):
  `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999`

All three match exactly. No reference image was modified.

---

## 2. Full-World Integration Check (`origin/main` `bc11f3d0` vs `prior-main` `30b4333f`)
Captured before any trough edits, using clean shared `origin/main` (`bc11f3d0`, containing `reports/pillars/door-pockets-and-mirror-heads.md`, free of column, bronze, or trough trials) vs `prior-main` (`30b4333f`), with carried torch active, locked `t = 2.000 s` fire phase, and **0 page/console errors** on both runs.

### Matched View Counts & Pixel Diffs (`1280x720` rough tier)
| View | Prior DC (`30b4333f`) | Installed DC (`bc11f3d0`) | Delta DC | MAD RGB | Changed >2 | Changed >10 | Installed SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---|
| `s04-ref-lit` | 104 | 99 | -5 | 0.47 | 6.53% | 2.28% | `b4fe22dcf5d1000485b772a0460613a8a9dc8c7e8162003dc6bc50e9d42399ac` |
| `walk-165-lit` | 86 | 83 | -3 | 1.11 | 15.83% | 5.33% | `1a73d41f8b06315f107d51552d9b7166cdad8115375160be094c57b84ae74909` |
| `mirror1-near-right` | 96 | 93 | -3 | 1.02 | 11.47% | 5.30% | `15db249c4a9c1672cde8b3e34efae89bb05a57d68a41c39837bb93de0bb0f24d` |
| `mirror2-left` | 68 | 69 | +1 | 2.97 | 45.37% | 12.93% | `d245dcebaf7d33802eab8cd2c70d8c994a2962ae5c0562a1bcf25f78e39bc9e0` |
| `mirror3-far-right` | 90 | 89 | -1 | 3.21 | 42.99% | 13.80% | `1b5cff7b58d3965cd0cc1e3efb22e7e406f2d11767eee471fb0021800c704226` |
| `mirror4-small-far` | 64 | 65 | +1 | 11.02 | 84.84% | 61.41% | `e36a13fcaac7fd9fd6d63b1acc72b7956a802c87d503145a7d15f6c4eb7de628` |
| `door-closed` | 63 | 64 | +1 | 15.14 | 79.30% | 58.26% | `ae9543c53d471debd8d7ec784054192c47faf54278e0c25ee628b62738b7e49d` |
| `door-half` | 319 | 320 | +1 | 14.75 | 78.31% | 57.44% | `d802d4cb58db0892ec7423f3123393739b1ddb992a53e579a9c473732eb2e415` |
| `door-open` | 319 | 320 | +1 | 14.34 | 77.03% | 57.16% | `cd5ed23a694eb241c522003fa55e28de247301dd2850a9d5c4c6207ba9f2613f` |
| `door-reclosed-dark` | 60 | 61 | +1 | 2.98 | 26.96% | 24.58% | `83ceb124676b6c8b8fa6e0cfcf054fb07360c5e3de7fa652407b5e4782cfe283` |
| `return-dark` | 66 | 62 | -4 | 0.00 | 0.01% | 0.01% | `c374b39d88a34d145a84a93cc2c7a4cd1555216ebeadaa49be664ec80d9091f6` |

### Moving Sequence & Visual Findings
- **Unmarked clip**: `r8/integration/installed-bc11f3d0-walk-door.mp4` (`1,043,190` bytes, 18 frames @ 4 fps, silent, SHA-256 `034f0f97c6ce311847058307e8c14dbd1a020570b6ef46341405e348f1c74dc2`, 0 errors), walking from `z = -31.5` to `z = -47.2` and cycling the far door closed → open → reclosed dark.
- **Far doorway**: On `prior-30b4333f`, retracted door leaves visibly protruded through the north wall on both sides when open. On `installed-bc11f3d0`, the lit carved stone pocket piers and cavetto lintel conceal the sliding leaves cleanly across closed, half-open, open, and reclosed dark states with zero clipping or z-fighting.
- **Four mirrors**: All four mirror heads preserve alignment, scale, and beam reflections while reducing hall-wide draw calls by 3–5 calls (`104 → 99` at S04 ref eye, `86 → 83` at 1.65 m walk, `66 → 62` on dark return).

---

## 3. Workstream B — Fire Trough Stone/Lip, Mounts & Floor Contact Only (`agent/pillars-r8-trough`)
Branched cleanly from `origin/main` (`bc11f3d0`), independent of the separate column branch (`agent/pillars-r8-columns`). Only `src/world/pillars/materials.ts` and `src/world/pillars/geometry.ts` were modified. No new lights, no camera or global exposure changes, no new textures (`+0.000 MB`), and no changes to columns, mirrors, far door, or sun seal.

### Root Cause of Installed "Dark Block" Read
On `bc11f3d0`, each oil trough segment was built as a sheer `0.60 × 0.70 × L` box (`L = 23.0 m` on the left) merged into `pillars_carved_stonework` (`color: 0xa69072`) with default `[0..1]` BoxGeometry UVs stretched 42× horizontally along the 23 m length, zero overhanging coping lip to catch downward firelight, and no floor contact plinth or stone mounts.

### Trial History (All Unmarked Captures Archived on Proof Branch)
1. **`trough-trial1` (REJECTED)**:
   - Added dedicated `troughStone` material (`0xe0c596`, reusing `atlas.sandstoneFloor` maps), stepped floor plinth, recessed ashlar wall, overhanging beveled coping lip, world-space box-projected UVs (`scaleU = 0.18, scaleV = 0.22`), and forged-iron vertical wall clamp bars.
   - **Why rejected**: Because `atlas.sandstoneFloor.map` already has tiling baked in, `scaleU = 0.18, scaleV = 0.22` read as small multi-course red bricks instead of monolithic carved sandstone blocks, and the vertical black iron rods read as stark dark hooks against the stone face.
2. **`trough-trial2` (ACCEPTED / COMMITTED)**:
   - Rescaled world-space box-projected UVs to monumental slab proportions (`scaleU = 0.042, scaleV = 0.052`) matching the floor flagstones and S04's single-course sandstone kerb blocks.
   - Warmed `troughStone` to pale weathered desert limestone (`0xeed8ae`, `roughness: 0.80`, `bumpScale: 0.045`, zero emissive).
   - Lowered the kerb profile (`y ∈ [-3.50, -2.88]`) with a grounded stepped beveled floor plinth (`0.09 m` + shoulder chamfer), recessed monolithic ashlar wall (`0.42 m`) with subtle vertical block pilasters, and a thicker overhanging beveled stone coping lip (`0.11 m`, projecting `0.07 m` with a wide upper bevel catching firelight directly from the existing trough flames).
   - Replaced the black vertical wall bars with flush patinated-bronze masonry coping cramps and stepped floor-contact anchor cleats merged into existing `pillars_bronze_stands_and_braziers` (0 extra draw calls for mounts; mirror Z zones excluded).
   - Recessed `pillars_oil_beds` cleanly to `floorLevel + 0.52` inside the hollow stone channel.

### Matched Views (`installed-bc11f3d0` vs `trough-trial1` vs `trough-trial2`, locked `t = 2.000 s`)
| View | Installed DC (`bc11f3d0`) | Trial 2 DC | Trial 2 SHA-256 |
|---|---:|---:|---|
| `s04-ref-lit` | 99 | 100 | `fcb3f1fe4041f33c20e046198b3c09bfa8b72cfc4e5bd0b4fe180caa794641bb` |
| `walk-165-lit` | 83 | 84 | `5002f958c817fd0572d538640e73153626bcad3c6ef7c735fb1f749d4caf3dad` |
| `walk-165-col-close` | 77 | 78 | `8519b251c485104c67bc3335d630a9b8e9b5a0e63cabb9b72a8a1993ea66dd4e` |
| `walk-165-trough-close` | 94 | 95 | `b0a27be8a535facd01e8dc4404af7c6d22c2bf78fbd79afe25d1b780dca68b48` |
| `walk-165-return-dark` | 62 | 63 | `c4559d199a2dc4cb17074bc1f0949079857ddb6a708b944781ce8d97586e4404` |
| `walk-165-entry-dark` | 80 | 81 | `2e9fd221ee5a5908fd1fea3809254596feb4590a72327619368000c40e262598` |

### Unit Play Budget & Automated Verification
- `rough`: `12,724` tris (`<= 35,000`), `25` draw calls (`<= 35`), `4.5 MB` textures (`<= 32 MB`), `5` lights.
- `preview`: `14,924` tris, `25` draw calls, `4.5 MB` textures, `5` lights.
- `film`: `17,132` tris, `25` draw calls, `18.0 MB` textures, `5` lights.
- `npm run typecheck`: PASS.
- `npx vitest run src/world/pillars/pillars.test.ts src/world/pillarsTreasury/blenderAssets.test.ts`: 15/15 PASS.
- `npm run walk`: 42/42 PASS (`escape_canyon_mouth` reached, all setbacks and escape guards passed).
