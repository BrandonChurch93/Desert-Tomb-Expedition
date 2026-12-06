# Burial Chamber R4 — Isolated Left-Hand Ignition Action Report

## Summary

Action-specific left-hand torch-dip motion (`BURIAL_IGNITION_LEFT_POSE` + `buildBurialIgnitionClip()` on `agent/burial-ignition-r4`) achieves direct 3D physical flame contact with the actual triangulated `burial_oil_basins` oil surface (`segTriD = 0.0004–0.0025 m`) within natural standing reach (`0.763 m` shoulder-to-hand, `0.700 m` hand height above floor, `0.998` forearm alignment) while keeping the iron torch cage `6.1 cm` clear above the oil surface (`y = -3.146 m` vs oil top `y = -3.207 m`) and completely clear of the stone trough lip.

No oil mound, stone lip modification, camera edit, walker path edit, interaction anchor change, gate change, headset-tracked pose edit, general hand rig edit, or right-hand/pry-bar edit was needed or made. `WalkSimulation` fires `light_burial_oil` (`burial_lit`) on the exact performer contact tick (`tick = 168 === ignitionContactTick`), keeping the true lit feed visible.

## Verified Baselines & Scene Geometry (`origin/main` `eeb5648e`)

- **Approved references inspected:** `references/approved/Desert Tomb Expedition - SR2 10 Burial Chamber - 2720x1530.png` (S10) and `references/approved/Desert Tomb Expedition - DS T1 - 2720x1530.png` (T-A), plus `kit/04-LOOK.md` and `kit/sheets/burial.md`.
- **Triangulated oil surface (`burial_oil_basins`, left trough):** 12 world-space triangles spanning `x ∈ [-0.972, -0.652]`, `y ∈ [-3.257, -3.207]` (top oil surface `y = -3.207`), `z ∈ [-107.41, -105.59]`.
- **Carried torch geometry (`torchAsset.root` mounted at `(0, -0.02, 0)` in `hands.left.toolMount`):** `torch_iron_cage` `y ∈ [0.2389, 0.3731]`, `flameGroup.y = 0.272`, `torch_flame_tip` `y = 0.305`, `torch_flame_outer` `y ∈ [0.262, 0.502]`.
- **Unchanged interaction anchor:** `[-0.25, -3.5, -105.375]` (standing shoulder at `[-0.47, -2.08, -105.375]`).
- **Neutral rest gap confirmed (non-keyed baseline):** on `origin/main` (`eeb5648e`), resting neutral left-hand torch flame segment sits `1.054–1.103 m` above the triangulated left oil surface (`1.338–1.420 m` on R3), confirming why R3's `0.112 m` horizontal proximity was not flame contact.

## Action-Specific Left-Hand Dip Kinematics (`burial_light_oil_left_dip`)

- **Target hand pose (`BURIAL_IGNITION_LEFT_POSE` in `src/perform/performer.ts`):**
  - `anchorWorld`: `[-0.25, -3.5, -105.375]` (unchanged)
  - `targetHandWorld`: `[-0.66, -2.80, -105.54]` (`handAboveFloor = 0.700 m`, `shoulder->hand = 0.763 m`, `forearmAlign = 0.998`)
  - `handRotationEuler`: `[-1.40, 0.22, 0.18]`
  - `toolRotationEuler`: `[-0.94, 0.0, 0.08]`
  - `ignitionContactU`: `0.48` (`tick = 168`, `WalkSimulation` `burial_lit` fires at exact `tick = 168`)

| Phase | `u` | Tick | `leftHandWorld` | Arm Len | Forearm Align | `cageRimY` (oil `-3.207`) | Flame Tip Dist | Flame Seg -> Tri Oil Dist | Closest Oil Point |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Start (before) | `0.00` | `93` | `[-0.642, -2.325, -105.541]` | `0.343 m` | `0.623` | `-2.041 m` | `1.1097 m` | `1.0541 m` | `[-0.744, -3.207, -105.624]` |
| Approach | `0.22` | `127` | `[-0.728, -2.469, -105.422]` | `0.469 m` | `0.784` | `-2.450 m` | `0.7422 m` | `0.7275 m` | `[-0.877, -3.207, -105.616]` |
| Pre-lit contact | `0.45` | `163` | `[-0.660, -2.800, -105.540]` | `0.763 m` | `0.998` | `-3.144 m` | `0.1109 m` | `0.0004 m` | `[-0.811, -3.207, -105.709]` |
| Exact ignition | `0.48` | `168` | `[-0.660, -2.803, -105.540]` | `0.765 m` | `0.998` | `-3.146 m` | `0.1088 m` | `0.0025 m` | `[-0.809, -3.207, -105.706]` |
| Contact hold (lit) | `0.52` | `174` | `[-0.660, -2.804, -105.540]` | `0.766 m` | `0.998` | `-3.147 m` | `0.1077 m` | `0.0014 m` | `[-0.809, -3.207, -105.706]` |
| Mid-withdrawal | `0.75` | `209` | `[-0.687, -2.646, -105.428]` | `0.608 m` | `0.824` | `-2.730 m` | `0.4797 m` | `0.4726 m` | `[-0.972, -3.207, -105.819]` |
| Restored (after) | `1.00` | `248` | `[-0.684, -2.312, -105.285]` | `0.328 m` | `0.539` | `-2.040 m` | `1.1495 m` | `1.0975 m` | `[-0.826, -3.207, -105.590]` |

- **Zero-snap continuity (all 156 frames of `burial_light_oil_left_dip` at 60 Hz):**
  - Max consecutive hand position delta: `17.69 mm/tick`
  - Max consecutive hand rotation delta: `0.0438 rad/tick`
  - Max consecutive torch rotation delta: `0.0169 rad/tick`

## Performer Clip Torch Visibility Fix (`src/core/engine.ts`)

During visual inspection of the initial rendered stills, we caught an existing bug in `src/core/engine.ts`: `syncBlockoutVisuals()` (`syncTools`) ran after `applyPerformerFrame()` and overwrote `torchAsset.root.visible = false` and `torchAsset.root.position = campCratePos` on every tick. Moving `syncBlockoutVisuals()` before `applyPerformerFrame()` and restoring `torchAsset.root.visible = true` and `torchAsset.root.position.set(0, -0.02, 0)` when mounted in `handsPair.left.toolMount` keeps the lit pitch torch and its warm flame light anchored in the performer's left hand on every frame without touching `syncTools` or general hand rig code.

## Scope & Preservation Verification

- **No edits to:** camera, walker path, interaction anchor, gate, headset-tracked pose, general hand rig, right-hand/pry-bar, oil basin geometry, or `main`.
- **Material-alias-only trial:** untouched and independent.
- **Preserved branches untouched:**
  - `origin/main`: `eeb5648e`
  - `agent/burial-look-r2`: `0d020ecc94a0eab6e7a3409d616c11e14a72278c`
  - `agent/burial-proofs-r2`: `c1b0a895`
  - `agent/burial-look-r3`: `773db7353daf84123e79d5640ba60eab195e7355`
  - `agent/burial-proofs-r3`: `09de77b9`
  - `agent/burial-sarcophagus-isolated`: `a441083eaf53c02cd6b85b9c68457e1bbb10d80e`
- **Verification:** `npx vitest run src/perform/ src/world/burial/` (35/35 PASS), `npm run typecheck` (PASS), `npm run dist-check` (PASS, build `2863769f2147`).

## Source SHA-256 Hashes (`agent/burial-ignition-r4` @ `e70713cdc88a08d3b508d5e39ba7279a02ad58f2`)

| File | SHA-256 |
| --- | --- |
| `src/perform/performer.ts` | `e8855692309d500e0214aec851a6abd4dacef621b6845e962cfebdaee7b1826d` |
| `src/perform/performer.test.ts` | `0137a29b752b79a25c9fc369a15af30581f6ebfc7a2eb5a60ad5da9321810b79` |
| `src/core/engine.ts` | `f975f5c8a3cdbd2c5a68fc28196d095d79fa5fbcd529180990100319ed280a5d` |
| `src/capture/interface.ts` | `672cb49fcfaadfad79aff5856110c4468afd76071b1d1fb708bd412e6cd9234c` |

## Immutable Unmarked Proof Addresses (`agent/burial-proofs-r4` @ `f06066a17b99dda8663abf50ac48e19ad2582085`)

All proofs are completely unmarked (zero grids, lines, rulers, or text overlays), captured at `1280x720` film tier from build `2863769f2147`:

| Path on `agent/burial-proofs-r4` | Bytes | SHA-256 |
| --- | ---: | --- |
| `proofs/burial/r4/burial_walker_unchanged.png` | `1169134` | `2c177886958300d95b3e349759b666ccbe4d2421be0be29b31f1112a4eaa8462` |
| `proofs/burial/r4/walker_baseline_rest.png` | `285871` | `2f26e3ec3dd1fb6700c84af17562c694dcdf5ef37376c3ccda89e8d9227d7fc1` |
| `proofs/burial/r4/walker_before.png` | `285005` | `ad2fe3cc2e087b627640faa4390b10e8f47a6d9a608e12e9778b6a9dfce73252` |
| `proofs/burial/r4/walker_contact.png` | `1146652` | `0403b4aae45e081e3a984ba37f2626c47ffa215ea5bf24120d8100ae44a91f71` |
| `proofs/burial/r4/walker_after.png` | `1147098` | `4fa4f80b6c3df9f5aea88cbadf713346113690871e11b321270d9f0432eabd02` |
| `proofs/burial/r4/low_baseline_rest.png` | `376387` | `caa530df4fd19f0eb78fc2d971da6e2e26a19b2efa8c3f5ffc5bf5119b95cc54` |
| `proofs/burial/r4/low_before.png` | `376551` | `f63a7e3c8fa72b255b0390b733bd5a84cf36b6cd7296f85ac5ce6460a99c8d9e` |
| `proofs/burial/r4/low_contact_prelit.png` | `379399` | `7271acbb763978f74bf934334b44a9f48b682e5fd4f203ba7c2619ef31d337ff` |
| `proofs/burial/r4/low_contact.png` | `1213345` | `36731de4064cf976bf678dcb643f94172327157447e3fc9f2cf83bd287243e4e` |
| `proofs/burial/r4/low_after.png` | `1206607` | `071e67b1cd5406dffe3432f10f5f216381598eddb026c1829e78ddc627457541` |
| `proofs/burial/r4/seq_01_u00_t93.png` | `376551` | `f63a7e3c8fa72b255b0390b733bd5a84cf36b6cd7296f85ac5ce6460a99c8d9e` |
| `proofs/burial/r4/seq_02_u22_t127.png` | `376234` | `239f6afcb57d93c5f434e835fe551b64d5391138715e3e049ba4e578a5b77272` |
| `proofs/burial/r4/seq_03_u45_t163.png` | `379399` | `7271acbb763978f74bf934334b44a9f48b682e5fd4f203ba7c2619ef31d337ff` |
| `proofs/burial/r4/seq_04_u50_t170.png` | `1213345` | `36731de4064cf976bf678dcb643f94172327157447e3fc9f2cf83bd287243e4e` |
| `proofs/burial/r4/seq_05_u75_t209.png` | `1203555` | `44d2be65384de1fc12c42dc5298bb85eb24331a11421a52c112d59909743f60d` |
| `proofs/burial/r4/seq_06_u100_t248.png` | `1206607` | `071e67b1cd5406dffe3432f10f5f216381598eddb026c1829e78ddc627457541` |
| `proofs/burial/r4/strip_walker_baseline_before_contact_after.png` | `408828` | `db1afdba2d243b0384ce35880f9cdbddf9b3b71e6119582ad04302a8a1221321` |
| `proofs/burial/r4/strip_low_baseline_prelit_contact_after.png` | `467135` | `9d914ee159318bbc3d1f7fbad0d07d2ab682949f09d5bed4d775f8aae2a7cafe` |
| `proofs/burial/r4/strip_seq_nosnap_6frames.png` | `494007` | `fb112ba1f6a429665fc22c33ffb6e74b5454d41b56dc0eae49a1efb635951751` |

## Script-Free Landing Recipe (If Approved)

1. Cherry-pick `efbc9e4f..e70713cd` (the 4 source files `src/perform/performer.ts`, `src/perform/performer.test.ts`, `src/core/engine.ts`, `src/capture/interface.ts`) onto `origin/main` (`eeb5648e`).
2. Run `npx vitest run src/perform/ src/world/burial/`, `npm run typecheck`, `npm run build`, and `npm run dist-check`.
3. Optionally hook `BURIAL_IGNITION_LEFT_POSE` into the `whole_take` burial ignition cue in a coordinated follow-up once `/root` confirms the isolated left-hand action.
