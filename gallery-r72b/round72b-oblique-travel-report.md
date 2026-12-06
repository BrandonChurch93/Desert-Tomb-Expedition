# Gallery R72B — Oblique Real-Travel Door-Rim Stability & Travel-Loop Verification

## Scope & Verdict
- **Candidate:** `agent/gallery-r71b-lintel-rim` (`234f5c5a22a39f7ff6512a8e4666d05cfaed0e14`, lintel-clamped `+Z` rim via `syncExitSlabRimToLintel`, `polygonOffset` removed).
- **Unchanged Control:** `agent/gallery-r70b-recessed-panel` (`f4c4656c87a0b3752e38424f879bffd1543180c0`, unclamped `+Z` rim with `polygonOffset (2, 2)`).
- **Verdict:** **PASS — no production code correction needed.** Candidate remains 100% stable across all 241 real mechanism ticks (closing + reopening) with room culling ON and ordinarily carried equipment mounted, with zero geometry rebuilds, zero unsafe culling-bounds drift, zero stale poses, and identical visual look to the control while eliminating the control's `+2.00 m` above-lintel geometric coplanarity. Added a short travel-loop regression test in `src/world/mechanisms/mechanismLoader.test.ts` on `agent/gallery-r72b-travel-test`.

## Explicitly Labeled Seeded Local Doorway Start & Real Mechanism Update Path
- **What IS the full game:** Unmodified `Engine` (`seed: 1922`, `preset: 'heavy-test'`, `mode: 'capture'`, `tier: 'preview'` 4 samples, `scene: 'blockout'`, `1280x720`), `roomCullingEnabled = true` (ON), ordinarily carried equipment mounted via `engine.setHandsMounted(true, 0)` (lit Hero Torch in left hand + Forged Pry Bar in right hand), production `keyroom.glb` + Gallery assets, real lighting/fog/torches, rendered in headless Playwright Chromium (`SwiftShader` WebGL) via synchronous `canvas.toDataURL('image/png')` immediately after `engine.drawLive(true)`.
- **Explicitly labeled seeded start:** Local doorway start placed `walkSim.state.position = [-0.65, -3.5, -67.60]` with `prybar` in `walkSim.state.tools` inventory and `walkSim.performAction({ action: 'light_keyroom_torches' })` (not a full walk from Dig Camp).
- **Actual mechanism update path (no injected `keyRoomDoorDropProgress`):**
  1. `walkSim.performAction({ action: 'take_key' })` activates `keyRoomTrapActive = true`; stepping `walkSim.stepOneTick()` 60 times (`dt = 1/60 s`) drives `stepMechanisms()` (`keyRoomDoorDropProgress: 0.0 -> 1.0` over `1.0 s`, `keyRoomCeilingDropM` descending) and `engine.syncBlockoutVisuals()` (`keyroomUnit.setDoorDrop` + `mechanismsSync()`).
  2. `walkSim.performAction({ action: 'jam_gears' })` sets `keyRoomGearsJammed = true`, `keyRoomTrapActive = false`, `keyRoomDoorsLockedOpen = true`; stepping `walkSim.stepOneTick()` 180 times (`dt = 1/60 s`) drives `stepMechanisms()` (`keyRoomDoorDropProgress: 1.0 -> 0.0` over `3.0 s`) and `engine.syncBlockoutVisuals()`.
- **Oblique player-height cameras (`y = -1.85 m`, `vfov = 55°`, identical for Candidate and Control):**
  - Key Room oblique approach: `pos = [-0.65, -1.85, -67.60]`, `lookAt = [0.0, -1.35, -70.00]`
  - Gallery oblique approach: `pos = [0.65, -1.85, -72.40]`, `lookAt = [0.0, -1.55, -70.15]`
- **Hardware caveat:** Software WebGL (`SwiftShader`, `preview` tier 4 samples), not Quest 3 XR hardware.

## 241-Tick Travel-Loop & Culling Audit (Candidate vs Control)
| Metric | Candidate (`234f5c5a`) | Control (`f4c4656c`) |
| --- | --- | --- |
| Total real mechanism ticks checked | 241 (0 + 60 closing + 180 reopening) | 241 (0 + 60 closing + 180 reopening) |
| Any `BufferGeometry` rebuild (`uuid` / `position` ref / count) | `false` (56 verts, 16 `+Z` rim verts) | `false` (56 verts, 16 `+Z` rim verts) |
| Any vertex outside initial `boundingBox` (`[-0.5,-1,-0.15]..[0.5,1,0.15]`) | `false` | `false` |
| Any vertex outside initial `boundingSphere` (`r = 1.128051 m`) | `false` | `false` |
| `roomCullingEnabled` | `true` (`standingIn: ["keyroom"]` / `["gallery"]`, `visible: ["pillars","bridge","keyroom","gallery","burial"]`) | `true` (identical) |
| `slab.visible` / `pivot.visible` / `frustumCulled` | `true` / `true` / `true` | `true` / `true` / `true` |
| `+Z` rim `rimMaxWorldY` overall | **`-1.50000 m`** (strictly clamped to lintel) | `+0.50000 m` (+2.00 m above lintel) |
| Closing mid (tick 30, `drop = 0.516667`, `pivotY = -1.53333`) | `rimMaxWorldY = -1.50000 m` | `rimMaxWorldY = -0.53333 m` |
| Shut (tick 60, `drop = 1.000000`, `pivotY = -2.50000`) | `rimMaxWorldY = -1.50000 m`, `maxRimBaseDelta = 0` | `rimMaxWorldY = -1.50000 m` |
| Reopened (tick 180, `drop = 0.000000`, `pivotY = -0.50000`) | `rimMaxWorldY = -1.50000 m` (no stale pose) | `rimMaxWorldY = +0.50000 m` |
| Page errors | 0 | 0 |

## Matched Unmarked Oblique Stills (Candidate vs Control Pixel Diff & Visual Check)
| Matched Pair | Changed Pixels (`>2/255`) | Mean RGB Diff | Visual Assessment (against `kit/04-LOOK.md` & approved gallery) |
| --- | ---: | ---: | --- |
| `keyroom_oblique_closing_mid` | 298 / 921,600 | 0.0023 | Both clean on SwiftShader (minor flame/dust variance only); candidate achieves zero rim bleed above lintel geometrically without `polygonOffset`. |
| `gallery_oblique_closing_mid` | 39 / 921,600 | 0.0011 | Identical descending `30 cm` limestone slab under overhead corbel housing with hands/torch mounted and room culling ON. |
| `keyroom_oblique_shut` | 339 / 921,600 | 0.0032 | Identical shut carved relief + `6 cm` perimeter rim (`maxRimBaseDelta = 0`, no stale clamp). |
| `keyroom_oblique_reopened` | 2,006 / 921,600 | 0.0107 | Both clean above lintel into Gallery of Kings; candidate eliminates all `+2.00 m` above-lintel rim protrusion geometrically. |

## Artifact Manifest
| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `candidate_keyroom_oblique_closing_mid.png` | 1177914 | `7a9e8711d7fc0d4854916ec43c6db140b71846ddf787ef8bf96441e5189f4bc9` |
| `control_keyroom_oblique_closing_mid.png` | 1177968 | `6d4cf3c5cd3b724587a6e47cc3f29efee769685145222cad4841e0c4ca842297` |
| `candidate_gallery_oblique_closing_mid.png` | 854420 | `c928cc14d00a8a1d43eb76be06b359943da488f29f749eda4588ffd17426cc53` |
| `control_gallery_oblique_closing_mid.png` | 854560 | `0376892d92cf662333a46bccaef3ab77fa68826b7bfc4ddaacf83548e22b86a7` |
| `candidate_keyroom_oblique_shut.png` | 1176401 | `7d82c0c85bef56875b248b6e73809b613ca0d45e11796763f20e7b74f6f7ad8d` |
| `control_keyroom_oblique_shut.png` | 1176497 | `451565b3bef982f47041dc41748b1c67f61a3a353a7dbd777fddde4a7ccd526e` |
| `candidate_keyroom_oblique_reopened.png` | 1253052 | `f61177d00d1af87e204040dc2ffed2a589d78ac387c7012bb475b126ad72a75f` |
| `control_keyroom_oblique_reopened.png` | 1253066 | `bc78a2c9aa85036e80024cdfaba20b49fec1e4e25638922c99f608446b2938d2` |
