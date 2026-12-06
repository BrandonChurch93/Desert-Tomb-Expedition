# R4b Real-Simulation Distinction & Sleeve Continuity Report

## 1. Arrival & Reference Integrity
- **Disk check:** `/dev/root` had 346 MB free on arrival; reused existing `/tmp/plinth-key-wt` worktree without cloning.
- **S10 reference check:** Attached `S10.png` SHA-256 `05bcbb30c773e383530938b451daf0611aa96e46b0db5ab9b1cf84cb6f142764` matches `config.keys.S10.sha256` exactly.
- **T-A reference check:** Attached `T-A.png` SHA-256 `5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755` matches `config.keys["T-A"].sha256` exactly.
- **References untouched:** Zero edits to `docs/references/` or `config`.

## 2. Normal First-Person View vs. Diagnostic Arm-Placement Override
- **Why R4's earlier `03_burial_fire_lower.png` showed a large dark rounded sleeve end and missing hands:** `capture-r4.mjs` manually applied a synthetic diagnostic override (`handsPair.left.root.rotation.x -= 0.44`, `position.y -= 0.15`, `position.z -= 0.09`) that does not exist in `Engine`.
- **Actual normal first-person views (`Engine.setHandsMounted(true)` + `Engine.setHandsMotion()`):**
  - `04_fp_burial_level_carry.png` (cam pitch `-1.6°`, burial chamber level carry): `capVertsInFrustum = 0` on both sides; left/right hands stay fully visible (`7706` / `7574` verts in frustum) and firmly on handles (`torchParentName: "explorer_tool_mount_left"`, `mountToTorchM: 0.08 m`).
  - `05_fp_burial_oil_lookdown.png` (cam pitch `-44.6°`, looking straight down at the burial oil trough): `capVertsInFrustum = 0` on both sides; both hands stay fully visible (`7662` / `7566` verts) and firmly on handles; sleeves exit cleanly off the bottom corners with zero rounded end and zero floor occlusion.
  - `06_fp_keyroom_exit_carry.png` (cam pitch `-11.9°`): `capVertsInFrustum = 0` on both sides; hands firmly on handles.

## 3. Actual Simulated Pickup, Weight-Dip, and Carry (`Engine.startPerformerClip('human-motion', 1, 8)`)
- **Hand-on-handle verification:** Across all three real performer frames (`01` pickup grasp @ tick 305, `02` weight-dip @ tick 332, `03` carry + pry-bar reach @ tick 396), the torch remains parented to `explorer_tool_mount_left` (`mountToTorchM = 0.02 m`, `handVertsInFrustum = 7834` / `7834` / `7801`).
- **Control (`agent/hands-r4-cuff-tapered-hem` @ `f823fc0a6ed834e3c22410e49d58980df4e24de1`, preserved untouched):**
  - Because `applyPerformerFrame` moves `handsPair.{left,right}.root` in world space down into the camp crate (`headPitchDeg = -52.1°..-58.4°`) while holding fixed `localRotX = 0.14`, the short `0.312 m` tapered sleeve terminates mid-air over the crate as a floating dark rounded stub:
    - `01_sim_performer_pickup_grasp.png` (left): `capVertsInFrustum = 34`, `capMaxY_ndc = -0.311`
    - `02_sim_performer_weight_dip.png` (left): `capVertsInFrustum = 34`, `capMaxY_ndc = -0.360`
    - `03_sim_performer_carry_after.png` (right prybar reach): `capVertsInFrustum = 34`, `capMaxY_ndc = -0.428` (left carry arm already off-screen, `capVertsInFrustum = 0`).

## 4. Physical Sleeve/Arm Silhouette Repair (`agent/hands-r4-cuff-forearm-reach` @ `3cc94dcc7f077db7e5795837ced340a009a2e52d`)
- **Scope:** Single-file geometry edit strictly in `src/hands/loader.ts` (`buildProximalSleeveContinuation`); zero mounting, shading, `engine.ts`, `performer.ts`, or registry changes. `npx tsc --noEmit` and `npx vitest run src/hands/` (23/23) PASS.
- **Change:** Preserves the exact R4 tapered-hem wrist/mid-forearm profile (`z = 0.148..0.274 m`) and normal FP framing, while extending the woven-linen forearm-to-shoulder sleeve naturally to `z = 0.825 m` with plain-linen UVs (`v` strictly in `[0.14, 0.42]`, avoiding cuff-border stripe banding).
- **Measured before vs. after (unmarked 960x540 originals):**
  - `02_sim_performer_weight_dip.png` (left): `capVertsInFrustum` **34 -> 0** (`capMaxY_ndc` `-0.360 -> off-screen`); sleeve runs smoothly off the bottom-left viewport edge while hand stays on the torch handle.
  - `03_sim_performer_carry_after.png` (right): `capVertsInFrustum` **34 -> 0** (`capMaxY_ndc` `-0.428 -> off-screen`); both arms exit cleanly off the bottom viewport edge.
  - `04`, `05`, `06` (normal first-person views): **0 regression** (`capVertsInFrustum = 0` on both sides, identical sightlines and hand-on-handle framing).
  - `01_sim_performer_pickup_grasp.png` (tick 305, deepest bottom-of-crate grasp): `capMaxY_ndc` pushed from `-0.311` down to `-0.790` (bottom-left edge). Full elimination on tick 305 would require either an unphysically long `>1.0 m` rigid sleeve or arm-to-shoulder IK pitch in `performer.ts`/`engine.ts` (explicitly out of scope for R4b's no-mount-mix-in constraint), and tick 305 also dips the wrist into the wooden crate wall due to `performer.ts`'s fixed `rotation.x = 0.14`.

## 5. Checked Originals (In-Place SHA-256, Dimensions, Byte Lengths)
| Variant | File | Dimensions | Bytes | SHA-256 |
|---|---|---|---:|---|
| control (`f823fc0a`) | `tapered-control/01_sim_performer_pickup_grasp.png` | 960x540 | 244433 | `f27b95ca19bc6cb50d3261a982f879ad897640036c6384c1dc6f311065a97a25` |
| control (`f823fc0a`) | `tapered-control/02_sim_performer_weight_dip.png` | 960x540 | 234623 | `f58e1d78dc93260f7ce205793807124572b94cb1045a3379b5b60abb16638661` |
| control (`f823fc0a`) | `tapered-control/03_sim_performer_carry_after.png` | 960x540 | 326789 | `b7aa5b29c0f34e4fd991ba5e0d33df16da4dbcd40803d476c38b6d3bbe538a18` |
| control (`f823fc0a`) | `tapered-control/04_fp_burial_level_carry.png` | 960x540 | 780621 | `5a7cbf20d8e56c938ae88065976f431e9cb33983fc9c20e92a47145c4242892b` |
| control (`f823fc0a`) | `tapered-control/05_fp_burial_oil_lookdown.png` | 960x540 | 986112 | `732bc5c9fbd3dfda10cb127e174a6bdcc4fe63ad1664ca4dd4bc8a2205f17580` |
| control (`f823fc0a`) | `tapered-control/06_fp_keyroom_exit_carry.png` | 960x540 | 712345 | `8b5433122d6bf464eea1aadd531cf920e8992f001154f992a8162226d317be3e` |
| repair (`3cc94dcc`) | `forearm-reach/01_sim_performer_pickup_grasp.png` | 960x540 | 250784 | `2914fc9da9a53b4c685eb5e701cf223afb355ff9ae50aaefabc1433bf4449bb5` |
| repair (`3cc94dcc`) | `forearm-reach/02_sim_performer_weight_dip.png` | 960x540 | 244347 | `dadf3856c7a0ad6262e36d25bcadb97acf693b1d8beb2309219add50d036f740` |
| repair (`3cc94dcc`) | `forearm-reach/03_sim_performer_carry_after.png` | 960x540 | 325757 | `e4354c879fcdda63a52961586770ca0f0239af3613df2ff885f052b49a35984f` |
| repair (`3cc94dcc`) | `forearm-reach/04_fp_burial_level_carry.png` | 960x540 | 779459 | `b46b0c175844acacb44221f1c84c352421bc6451a1fd75eb1e682d4184ed8262` |
| repair (`3cc94dcc`) | `forearm-reach/05_fp_burial_oil_lookdown.png` | 960x540 | 982563 | `5c68b116d9ad3007fffd8952b5905b0a0a62c1925894a5b569101bd6996a7b9d` |
| repair (`3cc94dcc`) | `forearm-reach/06_fp_keyroom_exit_carry.png` | 960x540 | 718339 | `838b4309e3d5031e7d3e7e966c36e8c3f7c33bd608e8c0fa80617529e6a50cbd` |
