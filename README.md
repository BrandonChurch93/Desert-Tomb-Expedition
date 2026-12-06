# Hands R23 — Rendered Transitions Validation (`827b62da` vs `6659e828`)

## Scope & Disclosures
- **Validated candidate (immutable):** `agent/hands-r22-install-risks-fix` @ `827b62da15b705a7ea6b5e87d988c47b9cb93ede`
- **Failed baseline (immutable):** `agent/hands-r21-candidate-9cb5c2e9` @ `6659e82809828354ac409b28671c6bb456325db5`
- **Short setup disclosure:** No new camp pickup shoot was run. Both runs reuse the short desktop setup on the real live app (`vite` dev server + headless Chromium SwiftShader, 1280x720, zero repo file modifications): cold-start at camp, short turn/step to camp map table, ordinary `KeyE` pickup for torch (`t1`), plus `KeyE` pickup for pry bar and torch lighting at the oil lamp (`t2`). A read-only Playwright route hook (`validate-r23.mjs`) exposes live Three.js scene-graph visibility (`hands`, tool `.parent`, `torchAssetLight`, `standInCarriedLight`, and active scene `PointLight` count) without altering runtime behavior.
- **Headset emulator disclosure (NOT headset hardware):** Transition 2 enters and exits WebXR through the real `#xr-enter` UI button backed by the official software WebXR emulator `iwer@2.9.2` (`IWER.metaQuest3`, `{ stereoEnabled: true }`, matching `tools/lib/emulator.mjs`, installed outside the repo in `/tmp/iwer-pkg`). This validates software WebXR session entry/stereo render/exit transitions only and makes **no headset-hardware claim**.

## Scene-Graph Render Results (Hands, Parents, Lights)

### Transition 1: Live with Single Tool (`torch` only) -> Film/Capture (`still('hands.test')` & `startPerformerClip('human-motion', 42, 4)`)
| Stage | Build | Hands Rendered (`root / L / R`) | Tool Parents (`torch` / `prybar`) | Lights (`torchAssetLight` / `standInCarriedLight` / active PointLights) | Verdict |
| --- | --- | --- | --- | --- | --- |
| `live_single_tool` | R21 (`6659e828`) | `true / true / false` | `explorer_tool_mount_left` / `hands-tools` | `false (0)` / `null` / `3 of 43` | Baseline |
| `film_hands_test` | **R21 (`6659e828`)** | **`true / true / false` (FAIL)** | `explorer_tool_mount_left` / `explorer_tool_mount_right` | `true (15.08)` / `false (0)` / `4 of 44` | **FAILED: right hand + mounted pry bar invisible** |
| `film_performer_clip` | **R21 (`6659e828`)** | **`true / true / false` (FAIL)** | `hands-tools` / `hands-tools` | `false (0)` / `false (0)` / `3 of 44` | **FAILED: right hand stays invisible** |
| `live_single_tool` | R22 (`827b62da`) | `true / true / false` | `explorer_tool_mount_left` / `hands-tools` | `false (0)` / `null` / `3 of 43` | PASS |
| `film_hands_test` | **R22 (`827b62da`)** | **`true / true / true` (PASS)** | `explorer_tool_mount_left` / `explorer_tool_mount_right` | `true (17.043)` / `false (0)` / `4 of 44` | **PASS: both hands + mounted tools render** |
| `film_performer_clip` | **R22 (`827b62da`)** | **`true / true / true` (PASS)** | `hands-tools` / `hands-tools` | `false (0)` / `false (0)` / `3 of 44` | **PASS: both hands render, tools unmounted** |

### Transition 2: Live with Lit Torch -> Software Headset Emulator (`#xr-enter`, `iwer 2.9.2`) -> Back to Desktop (`#xr-enter`)
| Stage | Build | Session / `carriedActive` | Hands Rendered (`root / L / R`) | Tool Parents (`torch` / `prybar`) | Lights (`torchAssetLight` / `standInCarriedLight` / active PointLights) | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `live_lit_torch` | R21 (`6659e828`) | `false` / `true` | `true / true / true` | `explorer_tool_mount_left` / `explorer_tool_mount_right` | `true (15.36)` / `null` / `4 of 43` | Baseline |
| `emulator_in_session` | **R21 (`6659e828`)** | **`true` / `true` (LEAK)** | `true / true / true` | `explorer_tool_mount_left` / `explorer_tool_mount_right` | `true (10.026)` / `null` / `4 of 43` | **FAILED state (`carriedActive` leaks `true` into XR); no 2nd point light because real `torchAssetLight` suppresses stand-in light** |
| `back_to_desktop` | R21 (`6659e828`) | `false` / `true` | `true / true / true` | `explorer_tool_mount_left` / `explorer_tool_mount_right` | `true (15.817)` / `null` / `4 of 43` | Restores desktop |
| `live_lit_torch` | R22 (`827b62da`) | `false` / `true` | `true / true / true` | `explorer_tool_mount_left` / `explorer_tool_mount_right` | `true (15.165)` / `null` / `4 of 43` | PASS |
| `emulator_in_session` | **R22 (`827b62da`)** | **`true` / `false` (PASS)** | `true / true / true` | `explorer_tool_mount_left` / `explorer_tool_mount_right` | `true (10.026)` / `null` / `4 of 43` | **PASS: stereo XR renders both hands/tools, single active torch light, `carriedActive` cleared** |
| `back_to_desktop` | **R22 (`827b62da`)** | **`false` / `true` (PASS)** | `true / true / true` | `explorer_tool_mount_left` / `explorer_tool_mount_right` | `true (16.762)` / `null` / `4 of 43` | **PASS: clean desktop restore, single active torch light, 0 console/page errors** |

## Next Visible Hand Defect Under Ordinary Camera (`kit/04-LOOK.md` §2.12 vs `T-A`, `T-B`)
- **Primary defect (hands):** Grip alignment and hand-to-tool interpenetration on both carried hands in `r22_after_fix/t2_01_live_lit_torch.png` and `r22_after_fix/t2_03_back_to_desktop.png` — directly tripping `kit/04-LOOK.md` §2.12 ("a hand that passes through what it holds"):
  - Right hand (`T-B` pry bar): fingers hover/clip across the dark cord-wrapped shaft instead of closing cleanly around it, with visible gaps between thumb/fingers and shaft and an offset wrist posture.
  - Left hand (`T-A` torch): the leather-wrapped handle passes through the palm/thumb web with fingertips protruding abruptly on the far side, and the open sleeve cuff clips awkwardly at the lower-left frame edge.
- **Secondary surface readability gap (not patched here):** Under the ordinary desktop camera, the pry bar (`T-B`) reads nearly flat/silhouette-dark (lacking `T-B`'s bright worn metal edges on the claw/shaft and readable brown leather strap with brass rivets), and the torch (`T-A`) reads cleaner/flatter than `T-A`'s soot-darkened wood, riveted weathered iron cage, and stitched leather wrap.
