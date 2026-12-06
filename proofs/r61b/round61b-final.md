# Gallery R61B — Local Native Sand Subdivision at First Right Plinth Foot

Timestamp: 2026-12-06 08:20 AM MT
Code branch: `agent/gallery-r61b-right-sand-subdiv` (`ccb31ba3c057a71e81dc53017f2c8ea701f19153`, branched off R60B `f61a5435778187952a9355823a1b7b2a67ec95eb`)
Proofs branch: `agent/gallery-r61b-proofs`

## Reference Verification (SHA-256 against `references/approved/MANIFEST.sha256`)

- `LOOK` (`references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`): `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65` (MATCH)
- `S08` (`references/approved/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png`): `52c5393d00997e1df23b66484790e74402c8ab1b3ca3eeb3439ec668a621d4ea` (MATCH)
- `04-LOOK.md` (`kit/04-LOOK.md`): `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (MATCH)

## Single Bounded Change

- File changed: `src/world/gallery/architecture/nearBaseContact.ts` (plus unit test in `src/world/gallery/architecture/nearBaseContact.test.ts`).
- Mechanism: Added conformal two-pass Red-Green local triangle subdivision (`subdivideSandRegionConformal`, 1:4 interior splits + conformal 1:2 / 1:3 boundary closure, zero T-junctions) inside `buildDeformedBay1SandGeometry` strictly around the foot of the first right plinth (`[2.20..3.85, -75.60..-74.45]` pass 1, `[2.35..3.25, -75.20..-74.55]` pass 2), paired with a tight localized corner-foot fillet (`cx: 2.68, cz: -74.84, rx: 0.42, rz: 0.42, rise: 0.072`) right at Right 1's native trough `(2.65, -74.80)`.
- Fixed invariants preserved: Left 1 (negative control), both near statues, Bays 2–8, worn face orientation (`turnYDeg = 180`), outer perimeter, flagstone lip, lighting, camera, contact darkness, albedo, far detail, and film tier are untouched. R60B and failed faceted-shelf controls are preserved untouched.

## Visual & Motion Verdict

- Entry (`entry_walk`), passing Right 1 (`passing_right`, `side_right`), and reverse lookback (`reverse_lookback`): the small downward V at Right 1's front-aisle corner `(2.65, -74.80)` is eliminated; the native sand wraps smoothly around the worn stone foot with no new lump, faceted shelf, or seam.
- Failed control comparison (`r60b_failed_trial`, `riseScale=3.2` on coarse unsubdivided `sand.glb`): lifting coarse vertices produced a harsh faceted diagonal shelf toward the near pillar and a sharp bite-out notch on the south edge (`side_right`), whereas R61B's local conformal subdivision resolves the corner cleanly without any shelf.
- Negative control (Left 1: `passing_left`, `side_left`) and far/film controls (`control_bay2_far`, `gallery_look_film`): pixel-identical to R60B (`mean abs RGB diff = 0.0000`, `0.000%` pixels > 5).
- Standing look beside `LOOK` and `S08`: matches the 6-torch warm limestone-and-sand mood, near statue framing, and contact darkness with Right 1 sitting naturally in the drift.
- Actual motion (`r61b_pass_turn_lookback_silent.mp4`, 960x540 @ 18 fps, 90 frames = 5.0 s, 0 audio streams): walking past Right 1, crossing to Left 1, turning freely, and looking back shows no V, no lump, no shelf, no T-junction seam, and no shading pop.
- Live tier switch (`rough -> film -> rough`): exact `0.0000` (`max = 0.0`) round-trip pixel match (`831,852 -> 1,138,724 -> 831,852` tris, `251` draw calls throughout).

## Added Triangles & Separate Timings

Sand mesh delta (no blanket raise in detail):
- Native `sand.glb`: `1,023` verts, `1,722` tris
- R60B sand: `1,023` verts, `1,722` tris (`+0` verts, `+0` tris, `+0` draw calls)
- R61B sand: `1,124` verts, `1,924` tris (**`+101` verts, `+202` tris, `+0` draw calls**; `+0.024%` of rough gallery `831,650 -> 831,852` tris; still `-182` tris below R58B `832,034`)

Separate geometry-build CPU timing (50 runs of `buildDeformedBay1SandGeometry` on native `sand.glb`):
- Median: `2.493 ms`, Mean: `3.738 ms`, P95: `12.097 ms` (one-time scene load cost)

Per-view render counts and timings (1280x720 rough + film, single render process):
- `gallery_look_rough`: `831,852` tris (`+202` vs R60B `831,650`), `251` calls (`+0`), `drawMs = 30,808.5 ms` (includes first-frame compile; steady-state `switched_back_rough = 5,335.1 ms`)
- `entry_walk`: `826,742` tris (`+202`), `250` calls (`+0`), `drawMs = 2,950.0 ms`
- `side_right`: `401,979` tris (`+202`), `75` calls (`+0`), `drawMs = 2,177.0 ms`
- `passing_right`: `324,622` tris (`+202`), `63` calls (`+0`), `drawMs = 1,967.1 ms`
- `side_left` (negative control): `324,594` tris (`+202` in shared sand mesh; `0.0000` pixel diff), `75` calls (`+0`), `drawMs = 2,039.2 ms`
- `passing_left` (negative control): `259,602` tris (`+202` in shared sand mesh; `0.0000` pixel diff), `67` calls (`+0`), `drawMs = 1,857.7 ms`
- `reverse_lookback`: `361,145` tris (`+202`), `154` calls (`+0`), `drawMs = 3,609.6 ms`
- `control_bay2_far`: `783,967` tris (`+202`; `0.0000` pixel diff), `223` calls (`+0`), `drawMs = 2,603.1 ms`
- `gallery_look_film`: `1,138,724` tris (`+0` vs R60B; `0.0000` pixel diff), `251` calls (`+0`), `drawMs = 80,765.2 ms`
- Motion walk (`960x540`, 90 frames @ 18 fps): `drawMs` median `1,196.0 ms`, mean `1,249.4 ms`, P95 `1,725.5 ms`

Pixel diffs vs R60B (`mean abs RGB 0..255`, `% pixels > 5`):
- `side_left`: `0.0000` (`0.000%`)
- `passing_left`: `0.0000` (`0.000%`)
- `control_bay2_far`: `0.0000` (`0.000%`)
- `gallery_look_film`: `0.0000` (`0.000%`)
- `gallery_look_rough`: `0.2223` (`1.974%`)
- `entry_walk`: `0.2533` (`2.297%`)
- `side_right`: `0.9949` (`8.992%`)
- `passing_right`: `0.7425` (`6.383%`)
- `reverse_lookback`: `0.0828` (`0.669%`)

## Verification

- `npm run typecheck`: PASS
- `npx vitest run src/world/gallery/`: 14/14 test files, 71/71 tests PASS (including new conformal Right 1 subdivision / Left 1 negative-control test)

## Accessible Originals & Proof Artifacts (Paths, Bytes, SHA-256)

Proofs branch `agent/gallery-r61b-proofs` (`proofs/r61b/`):
- `proofs/r61b/originals/gallery_look_rough.png` (`1,461,229` B): `8afda456c765031b217e377f081172fbe3f48d6754f0a93fc3f535f4e73bd859`
- `proofs/r61b/originals/entry_walk.png` (`1,282,204` B): `e1bb65f0db0baf2c503568595e0aa6889d9d6792e2ea0e2e7dbeba0654f5317f`
- `proofs/r61b/originals/passing_right.png` (`1,559,617` B): `52dd23e0674b85ae55d4ec450eaa9909554ccd502e51cb552bd9b1c65c0996f4`
- `proofs/r61b/originals/side_right.png` (`1,654,934` B): `9bf110b4ba8b61a74d76d2d17aed296ffe986618991fd3a51aa1f94573a57055`
- `proofs/r61b/originals/reverse_lookback.png` (`1,029,880` B): `6dbd0d1425c62a7e3356183750663e20f13a776832363b3bb74212c6e05d6b60`
- `proofs/r61b/originals/passing_left.png` (`1,587,027` B): `d7f5ed135435ac72f0aac53f93773888bdb4130e6b9e43119da656abd5fe4498`
- `proofs/r61b/originals/side_left.png` (`1,699,911` B): `3ea34484962459a684503007de91661ab9c41146575bd08a3081e735ea408deb`
- `proofs/r61b/originals/control_bay2_far.png` (`1,354,011` B): `b57c4ff6c056347fb87a5e6ecf396b5bf34e9486dd4785e6ffe3736b7ca86049`
- `proofs/r61b/originals/gallery_look_film.png` (`1,389,494` B): `c744dba056eba81b491522093d30dda1ac8d7da229b5de5007ef6065ef355975`
- `proofs/r61b/comparisons/compare_r60b_vs_failed_vs_r61b_right.png` (`1,180,058` B): `9028fbcb054735e31cb03efff964fb36a56905d55d357ee487606a42bc1a7385`
- `proofs/r61b/comparisons/compare_entry_lookback_leftcontrol.png` (`1,022,182` B): `3bd7873a9117bc7559b01e10839d3d7610602e3b8bc73d4d9359dabf95c41540`
- `proofs/r61b/comparisons/compare_standing_look_vs_LOOK_S08.png` (`1,149,470` B): `2bc2e6b1a0b4eb8c807502235aa74c833d130276759349b2545df5e003628bb5`
- `proofs/r61b/motion/r61b_walk_6frame_strip.png` (`1,170,300` B): `6e23422b0cf5e0c5b7e770b3e523b83c29ade076d7eaec07acf5fe37efc5bac5`
- `proofs/r61b/motion/r61b_pass_turn_lookback_silent.mp4` (`1,990,527` B): `3fb9ee3d8f9d9e58dd2dec056c5174281223c13d24efbe01d5179baf6bc4a027`

Staged git-ignored attachment copies (`out/work/gallery_weathering_r61b/attach/`):
- `out/work/gallery_weathering_r61b/attach/r61b_compare_r60b_vs_failed_vs_r61b_right.png`
- `out/work/gallery_weathering_r61b/attach/r61b_compare_entry_lookback_leftcontrol.png`
- `out/work/gallery_weathering_r61b/attach/r61b_compare_standing_look_vs_LOOK_S08.png`
- `out/work/gallery_weathering_r61b/attach/r61b_walk_6frame_strip.png`
- `out/work/gallery_weathering_r61b/attach/r61b_pass_turn_lookback_silent.mp4`
- `out/work/gallery_weathering_r61b/attach/r61b_orig_passing_right.png`
- `out/work/gallery_weathering_r61b/attach/r61b_orig_side_right.png`
- `out/work/gallery_weathering_r61b/attach/r61b_orig_gallery_look_rough.png`
