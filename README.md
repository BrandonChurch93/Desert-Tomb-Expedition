# Hands R26 — Local Fingertip Pose Correction & `origin/main` Desktop Path Audit

## Immutable Branches & Exact Revisions
- **R25 (unchanged baseline):** `agent/hands-r25-prybar-surface-fit` @ `0d6edb52209c00282a5b2dadeb4b3e8d74f7107f`
- **R26 (single local fingertip correction):** `agent/hands-r26-fingertip-pose-fit` @ `72074b5cc08133d4c376485611b19c9d42d6d61d` (1 file changed vs R25: `src/hands/loader.ts:316`, +1/-1 line: `prybarCurlWeights[3]` `0.35 -> 0.25`)
- **R26 proofs (code & mesh measurements only):** `agent/hands-r26-fingertip-pose-fit-proofs`
- **Audited `origin/main`:** `a1b436a35f793bcec802e45eb71f2e1cb3a56ad8`

## 1. Worst Remaining Fingertip/Tool Intersection in R25 & Single Anatomically Local Correction
- Per-bone LBS-deformed skin-to-cord measurement of R25 (`0d6edb52`) isolated 100% of the worst remaining fingertip/tool intersection to the single distal phalanx **`pinky_03_r`**: `-1.17 mm` penetration, `16` intersecting vertices at `[-12.4, -22.4, 1.0] mm` in `hero_prybar` local space.
- **Single local correction (`src/hands/loader.ts:316`):** reduced `prybarCurlWeights[3]` (pinky curl weight on desktop `prybar`) from `0.35` to `0.25` (`-0.02 rad` curl bias on pinky only).

### Signed Surface Clearance Before vs After (mm; exact R25 max-radius cord grid)
| Skin Region | R25 Before (`0d6edb52`) | R26 After (`72074b5cc08133d4c376485611b19c9d42d6d61d`) | Delta / Purchase |
| --- | --- | --- | --- |
| **Pinky (`pinky_03_r`)** | `-1.17 mm` (`16` int, `28` <=1mm, `44` <=2mm) | **`+0.01 mm` (`0` int, `15` <=1mm, `27` <=2mm)** | **`+1.18 mm`; 0 intersection, tangent-flush purchase retained** |
| **Ring (`ring_03_r`)** | `-1.13 mm` (`8` int, `11` <=1mm, `23` <=2mm) | `-1.13 mm` (`8` int, `11` <=1mm, `23` <=2mm) | `0.00 mm` (unchanged) |
| **Middle** | `+0.91 mm` (`0` int, `2` <=1mm, `10` <=2mm) | `+0.91 mm` (`0` int, `2` <=1mm, `10` <=2mm) | `0.00 mm` (unchanged) |
| **Index** | `+0.39 mm` (`0` int, `5` <=1mm, `21` <=2mm) | `+0.39 mm` (`0` int, `5` <=1mm, `21` <=2mm) | `0.00 mm` (unchanged) |
| **Thumb** | `+0.09 mm` (`0` int, `14` <=1mm, `39` <=2mm) | `+0.09 mm` (`0` int, `14` <=1mm, `39` <=2mm) | `0.00 mm` (unchanged) |
| **Palm** | `-0.60 mm` (`9` int, `28` <=1mm, `48` <=2mm) | `-0.60 mm` (`9` int, `28` <=1mm, `48` <=2mm) | `0.00 mm` (unchanged) |
| **Total Intersecting Verts** | `33` | **`17`** | **`-16` (worst fingertip eliminated)** |

### Neighbouring Pose Invariance (all 7,834 deformed vertices)
- `torch` (neighbouring upright grip): `0.000000 mm` max vertex delta
- `disc` (neighbouring spec pose): `0.000000 mm` max vertex delta
- `brush` (neighbouring tool grip): `0.000000 mm` max vertex delta
- `relaxed` (neighbouring idle pose): `0.000000 mm` max vertex delta
- `prybar` XR/performer (`curlBias = 0`): `0.000000 mm` max vertex delta

## 2. Separate Audit: Does Ordinary `origin/main` Desktop Play Expose This Rendering Path?
**No.** On `origin/main` (`a1b436a35f793bcec802e45eb71f2e1cb3a56ad8`), ordinary desktop play does **not** expose the held-hand (`handsPair` / `explorer_hand_skin_right`) rendering path:
1. `src/scenes/blockout.ts:685` initializes `handsPair.root.visible = false`.
2. `src/core/engine.ts:480-496` (`syncBlockoutVisuals()`) only calls `syncFromMechanisms()` and `syncTools(s.tools)`; `syncDesktopHeldHands()` does not exist on `origin/main`.
3. `handsPair.root.visible = true` on `origin/main` only occurs in four non-ordinary-desktop paths: WebXR `stepSession()` (lines 731-768), performer clip `applyPerformerFrame()` (lines 1427-1464), capture harness `setHandsMounted() -> mountToolsInHands()` (lines 1124-1146, 1289-1296; `src/capture/interface.ts:57`), and hardcoded look/prop views `gallery.look` (line 1624) and `props.brush` (lines 2384-2402).
4. Consequently, picking up tools during ordinary desktop play on `origin/main` hides the world tool in `syncTools()` without ever revealing `handsPair` or mounting the tool to `toolMount`. The desktop held-hand path only exists on the unmerged `agent/hands-r22` -> `r26` branch stack.
