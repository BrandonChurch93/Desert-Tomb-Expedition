# Status 241 · Hall of Pillars Continuous Local-Browser Walk

## Result

- **Outcome:** Passed (`completed: true`, `stoppedAt: null`). One unbroken continuous run from before Mirror 1 in Area 4 (`pillars`) through all four bronze mirrors, far door opening (`pillarsFarDoorOpenProgress: 0 -> 1.0`), and stepping through the open doorway onto the Area 5 (`bridge`) near ledge (`[0.1365, -3.5, -54.3685]`, `areaId: "5"`, `setBackCount: 0`).
- **Execution mode (browser vs simulated controller):** Real local Chromium browser (`chromium_headless_shell-1255`, Google Chrome for Testing `159.0.8154.6`, ANGLE SwiftShader WebGL, `960x540`) launched via the repo's existing `tools/lib/browser.mjs` (`playwright-core`) against a local Vite dev server (`http://127.0.0.1:5179/?mode=live&tier=rough&start=pillars-entry`). Inputs were delivered as ordinary browser keyboard events (`page.keyboard.down` / `page.keyboard.up` for `ShiftLeft`, `KeyW`, `KeyA`, `KeyD`, `KeyE`) handled by `bindDesktopControls` in `src/ui/desktop-controls.ts` and stepped by the live `requestAnimationFrame` loop in `src/main.ts`. This was **not** a headless Node/simulated controller run.
- **Baseline & candidate under test (disposable worktree only):**
  - Base commit: `origin/main` `6cceb20b4225233c478010f1bf564ff58eaa2435` checked out in git-ignored `out/work/walk-241`.
  - Candidate overlay: Status 240 verified `src/walk/live-step.ts` (SHA-256 `834e4ab69d94820dffbec317aa52c915fa4829fe6afef17c762b677999428fee`). Not installed onto `main` or `agent/pillars`.
- **State-integrity confirmation:** After the single disclosed initial setup at page load (below), **no state changed other than through ordinary desktop keyboard inputs**. No position writes, warps, state injections, camera code moves, or game-state setters were called after controls started. All telemetry came from read-only `window.__DTE__.state()`.

## Disclosed Initial Setup (Not a Walk from Camp)

Before `bindDesktopControls` was bound and before the first `requestAnimationFrame` tick ran, the disposable worktree `out/work/walk-241/src/main.ts` applied a one-time `?start=pillars-entry` spawn placing the walker at `[0.0, -3.5, -29.5]`, `yaw = 0`, `pitch = 0`, `areaId = "4"`, `stateId = "pillars_entry"`, leaving all four mirrors unaligned (`[false, false, false, false]`), `sunBeamHitsSeal = false`, and `pillarsFarDoorOpenProgress = 0`:

```diff
--- a/src/main.ts
+++ b/src/main.ts
@@ -217,6 +217,19 @@ async function start() {
   }
 
   // Full 10-area expedition world: live WASD + pointer-lock mouse look + E/click pick-up + Q drop + WebXR entry
+  // Disclosed one-time initial setup before controls start (Status 241 disposable walk harness only).
+  if (mode === 'live' && q.get('start') === 'pillars-entry' && engine.walkSim) {
+    const w = engine.walkSim.state.walker;
+    w.x = 0.0;
+    w.z = -29.5;
+    w.y = -3.5;
+    w.eyeY = -3.5 + config.walk.eyeHeightM;
+    w.yaw = 0;
+    w.pitch = 0;
+    engine.walkSim.state.areaId = '4';
+    engine.walkSim.state.stateId = 'pillars_entry';
+    (engine as any).syncBlockoutVisuals?.();
+  }
   const held = new Set<string>();
```

## Concise Route & Input Transcript (Real Chromium Browser)

| Wall ms | Sim tick | Browser input / milestone | Walker `(x, y, z)` | Area | Mirrors | Beam | Far door |
| ---: | ---: | --- | --- | :---: | :---: | :---: | ---: |
| 37857 | 12 | `initial_setup_complete_controls_start` | `(0.0000, -3.5, -29.5000)` | `4` | `0000` | `0` | `0.0000` |
| 37891–63416 | 12–77 | Hold `ShiftLeft` + `KeyW` + `KeyD` (release `KeyD` at `t=40`, then `ShiftLeft`/`KeyW` at `t=77`) -> `reached_mirror_1` | `(0.8580, -3.5, -31.9613)` | `4` | `0000` | `0` | `0.0000` |
| 63431–63515 | 77 | Press `KeyE` -> Mirror 1 aligned (`near_right`) | `(0.8580, -3.5, -31.9613)` | `4` | `1000` | `0` | `0.0000` |
| 63822–99640 | 77–225 | Hold `ShiftLeft` + `KeyW` + `KeyA` (release `KeyA` at `t=129`, then `ShiftLeft`/`KeyW` at `t=225`) -> `reached_mirror_2` | `(-0.7354, -3.5, -37.7146)` | `4` | `1000` | `0` | `0.0000` |
| 99644–99732 | 225 | Press `KeyE` -> Mirror 2 aligned (`left`) | `(-0.7354, -3.5, -37.7146)` | `4` | `1100` | `0` | `0.0000` |
| 100043–107825 | 225–263 | Hold `ShiftLeft` + `KeyW` + `KeyD` (release `KeyW` at `t=245`, then `ShiftLeft`/`KeyD` at `t=263`) -> `reached_mirror_3` | `(0.6574, -3.5, -38.3275)` | `4` | `1100` | `0` | `0.0000` |
| 107830–107913 | 263 | Press `KeyE` -> Mirror 3 aligned (`far_right`) | `(0.6574, -3.5, -38.3275)` | `4` | `1110` | `0` | `0.0000` |
| 108221–146621 | 263–411 | Hold `ShiftLeft` + `KeyW` + `KeyD` (release `KeyD` at `t=267`, then `ShiftLeft`/`KeyW` at `t=411`) -> `reached_mirror_4` | `(0.7800, -3.5, -44.6900)` | `4` | `1110` | `0` | `0.0000` |
| 146626–146709 | 411 | Press `KeyE` -> Mirror 4 aligned (`small_far`), sun beam hits seal, `stateId = "pillars_mirrors_aligned"` | `(0.7800, -3.5, -44.6900)` | `4` | `1111` | `1` | `0.0000` |
| 147016–212839 | 411–523 | Hold `ShiftLeft` + `KeyW` + `KeyA` (release `KeyA` at `t=432`, door `0.1167`; release `ShiftLeft`/`KeyW` at `t=523`, door `0.6222`) -> `reached_far_door_approach` | `(0.1365, -3.5, -49.2768)` | `4` | `1111` | `1` | `0.6222` |
| 257889 | 592 | `far_door_open_wait_done` (still 1 captured) | `(0.1365, -3.5, -49.2768)` | `4` | `1111` | `1` | `1.0000` |
| 270804–411139 | 608–843 | Hold `KeyW` (walk speed, no run) straight through open doorway onto near bridge ledge -> `reached_near_bridge_ledge` (still 2 captured; final telemetry `tick 859`, `setBackCount: 0`) | `(0.1365, -3.5, -54.3685)` | `5` | `1111` | `1` | `1.0000` |

## Evidence Files (Unmarked Stills, Trace, and Driver Source)

- [pillars-far-door-open.png](./pillars-far-door-open.png) — Fresh unmarked player still (`960x540` PNG, `429315` bytes, SHA-256 `3869dd4776493dca056bde604a89126756711b86e2c2a9f93494947072b41342`) at `(0.1365, -3.5, -49.2768)`, `tick 592`, facing the open far door into Area 5.
- [pillars-near-bridge-ledge.png](./pillars-near-bridge-ledge.png) — Fresh unmarked player still (`960x540` PNG, `395778` bytes, SHA-256 `eee138c55308976735c35afa908fe72e5cb9367ce04ddc84747302237fb6577c`) at `(0.1365, -3.5, -54.3685)`, `areaId "5"`, `tick 843`, standing on the Area 5 near bridge ledge with `setBackCount: 0`.
- [walk-result.json](./walk-result.json) — Immutable raw JSON trace (`33978` bytes, SHA-256 `93d70962a26f453edd28611d6c16093c7011c74b45ba5b4dccb6278d4773ae49`, 52 events).
- [run-status-241-walk.mjs](./run-status-241-walk.mjs) — Exact browser driver source (`10178` bytes, SHA-256 `bcf42871151b94a607cd78df1837d641e7689ef248aea337b170f7b52023666f`) used for the run.
