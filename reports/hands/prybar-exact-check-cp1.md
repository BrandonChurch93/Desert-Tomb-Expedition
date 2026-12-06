# Pry Bar Exact-Mesh Grip Validation & Thumb Self-Intersection Fix (Checkpoint 1)

- Branch: `agent/hands-prybar-exact-check` (branched cleanly off `1b3c0907de0435870442680ca4aee6afc5243947`; no torch shader edits combined)
- Scope: Right-hand pry bar grip validation and minimal thumb-only self-intersection fix. No camera, world, left-hand, sound, or tool scale changes.

## Production Code Reuse (Zero Copied Angle Literals)
- `src/hands/loader.ts` exports `PRYBAR_RIGHT_HAND_MOUNT`, `applyPrybarRightHandMount`, `computeHandsMotionPose`, and `createMpfbHandRig`.
- `src/core/engine.ts` imports and calls `applyPrybarRightHandMount` and `computeHandsMotionPose` directly so tests execute the exact same mount transforms, grip pose tables, and motion equations as production.

## Exact Triangle-to-Triangle & Intentional Contact-Face Validation (`src/hands/exactMeshContact.ts`, `src/hands/prybarGripProximity.test.ts`)
- Deforms `explorer_hand_skin_right` (`14,656` skinned triangles) via `THREE.SkinnedMesh.applyBoneTransform` and extracts all `2,809` mounted pry bar triangles (helical cord wrap, octagonal shaft, leather collar/keeper) in world space.
- Uses exact Möller-Trumbore triangle-triangle intersection and Ericson closest-point-on-triangle distance.
- Filters palm (`hand_r`) and each distal pad (`index_03_r`, `middle_03_r`, `ring_03_r`, `pinky_03_r`, `thumb_03_r`) to their intentional bar-facing contact surface (`dot(skinNormal, dirToBar) >= 0.35`).
- Distinguishes shared rigid motion (stride phases `0.14 / 0.27 / 0.41` and arbitrary world pickup wrist pose stay invariant within `<= 0.05 mm`) from changing grasp (`-0.35 rad` finger opening increases `index_03_r` clearance by `> 3 mm`; `relaxed` grip increases it by `> 40 mm`).
- Counterexamples: shifting the mounted bar `-4 mm` toward the fingers triggers `345` triangle-triangle intersections; shifting `+15 mm` into palm/thumb triggers `696` triangle-triangle intersections.

## Real Flaw Found on `1b3c0907` & Minimal Right-Hand Fix
- On `1b3c0907`, hand-vs-bar intersections were already `0` (`0.75–2.74 mm` intentional contact-face clearances), **but** rendering the unmarked front-reverse inspection angle (`prybar.grip.reverse-front.1280x720.png`) exposed a real self-intersection flaw: `thumb_03_r` poked between the curled `index` and `middle` fingers (`211` exact thumb-vs-finger triangle intersections).
- Minimal fix: updated only `MPFB_GRIP_SPECS.prybar.thumb` in `src/hands/loader.ts` from `[0.22, -0.05, 0.35, 0.48, 0.42]` to `[-0.05, -0.10, 0.55, 0.28, 0.20]` so the thumb wraps cleanly across the upper cord wrap above the index finger, and added `thumbSelfIntersections === 0` to the regression gate.

## `prybar-v2` Exact-Mesh Contact Measurements (Neutral `hands.test` Pose)
| Bone | Intentional Contact Verts | Mean Normal Dot | Min Surface Dist (mm) | Patch Median Dist (mm) | Nearest Bar Local Y (m) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `hand_r` (palm) | 276 | 0.88 | 2.74 | 5.42 | 0.053 |
| `index_03_r` | 88 | 0.77 | 1.08 | 2.97 | 0.033 |
| `middle_03_r` | 93 | 0.72 | 0.75 | 2.80 | 0.016 |
| `ring_03_r` | 76 | 0.78 | 1.39 | 2.54 | 0.000 |
| `pinky_03_r` | 78 | 0.83 | 1.55 | 2.04 | -0.014 |
| `thumb_03_r` | 134 | 0.81 | 1.28 | 2.36 | 0.076 |

- Hand-vs-bar intersecting triangle pairs: `0`
- Thumb-vs-finger self-intersecting triangle pairs: `0` (was `211` on `1b3c0907`)
- Tests: `npx tsc --noEmit` + `npx vitest run src/hands/prybarGripProximity.test.ts src/hands/heroLoader.test.ts src/hands/nearLightKnee.test.ts src/hands/hands.test.ts` — 4 files, 16 tests passed.

## Unmarked Proofs (`origin/agent/hands-prybar-exact-check-proofs`)
- Before (`1b3c0907`) side-medial: `proofs/hands-prybar-exact-check/prybar.grip.v1.side-medial.1280x720.png` (`325,427` bytes, SHA-256 `fca018be5315612287d2376bd40d4750927f8c68b715ccd4e304bf879f9cbf7e`)
- Before (`1b3c0907`) reverse-front (exposes thumb self-intersection): `proofs/hands-prybar-exact-check/prybar.grip.v1.reverse-front.1280x720.png` (`201,780` bytes, SHA-256 `ff0d002575a30e4e59d7e0b922f474f67c978dbf615ae1bfca9e927e28a08cc0`)
- After (`v2`) side-medial: `proofs/hands-prybar-exact-check/prybar.grip.v2.side-medial.1280x720.png` (`337,191` bytes, SHA-256 `8da381f8c859280a50e64e9240e61e250c333e5052aa1b5f6cb3aad2fd9e1eae`)
- After (`v2`) reverse-front: `proofs/hands-prybar-exact-check/prybar.grip.v2.reverse-front.1280x720.png` (`205,034` bytes, SHA-256 `74af290f530a224625e086832494e2a5447559eddb6984523201438d2f68b6e8`)
- After (`v2`) unchanged-camera `hands.test` (`2720x1530`): `proofs/hands-prybar-exact-check/hands.test.prybar-v2.film.2720x1530.png` (`2,524,506` bytes, SHA-256 `d9b23c4bf39d58b94a753268ec8f15ae8725dfc28685677169b556d5fb72d75a`)
- After (`v2`) unmarked 1:1 close crop (`920x950`): `proofs/hands-prybar-exact-check/hands.test.prybar-v2.close.920x950.png` (`757,506` bytes, SHA-256 `9e85b561ee112fe1c49fece616b7fddc34890da0ce411e107f1b5af848aaf099`)
