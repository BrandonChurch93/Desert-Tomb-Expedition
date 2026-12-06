# R9 Heartbeat — Shipped Entry-Path Trace & Matched Original vs R8 Comparison

## 1. Shipped First-Person Play & Film Entry-Path Trace
- **Hands sheet (`kit/sheets/hands.md` lines 10, 14, 31–70, 118) & Look policy (`kit/04-LOOK.md` §4 line 67):**
  - `hands` spans `all` areas (`1` dig camp through `9` escape to canyon mouth). Every held tool (`torch` left/`other`, `prybar` right/`main`, `disc` both, `brush` either, `key` either, `mask` `main`) is meant to be seen in the walker's own hands with clean grips and no interpenetration (`kit/04-LOOK.md` §2 item 12).
  - `kit/04-LOOK.md` §4 line 67: *"A still that sits beside a picture is made as the picture was made: the walker's hands and tools out of frame, the walker's own light in it. ... Everywhere else the hands and tools are in view as the walker holds them."*
- **Actual shipped entry paths in `src/main.ts`, `src/core/engine.ts`, `src/scenes/blockout.ts`, `src/capture/interface.ts`, `tools/`:**
  1. **Shipped desktop `live` (`/?mode=live`, default) & `autopilot` (`/?mode=autopilot`) (`src/main.ts:218–291` -> `stepBlockoutLive` / `stepBlockoutAutopilot`):**
     - **GAP FOUND:** `src/scenes/blockout.ts:685` initializes `handsPair.root.visible = false`, and `syncBlockoutVisuals()` -> `blockout.syncTools()` (`src/scenes/blockout.ts:1221–1240`) hides any tool whose location is `'other_hand'` or `'main_hand'` unless it is parented to `handsPair.left.toolMount` / `handsPair.right.toolMount`. Neither `stepBlockoutLive` nor `stepBlockoutAutopilot` ever mounts held tools or enables `handsPair.root.visible`.
     - Verified live in Chromium (`desktopAutopilotCheck`): on both `origin/main` (`056d9a4e`) and R8 (`6af3b280`), after taking the torch at tick `680` (`location = 'other_hand'`), **`afterTakeHandsVisible = false`** and **`afterTakeTorchVisible = false`** — the torch vanishes from the crate and the desktop player sees neither hands nor held tools.
  2. **Performer / Phase 3 film clip path (`startPerformerClip('human-motion' | 'camp-motion')`, used by `tools/phase3-capture.mjs` and validated by `tools/perform.mjs`):**
     - `applyPerformerFrame(idx)` (`src/core/engine.ts:1399`) enables `handsPair.root.visible = true` and drives both hands + camera from the ordinary production eye.
     - Note: `film()` / `filmState()` (`src/capture/interface.ts:80–81`) return `{ built: false }` (Phase 6 film runner not built yet); `src/capture/filmShots.ts` defines the 14 scenic camera glides (`S01..S13b`) matching the reference pictures (hands out of frame).
  3. **WebXR headset session (`Enter VR` -> `drawSession` in `src/core/engine.ts:694–769`):**
     - Explicitly drives `handsPair.root.visible = anyHand` and mounts held tools onto tracked hands. Intentionally untouched.
  4. **Judged unit stills beside pictures (`camp.test`..`burial.test`, `gallery.test`, `gallery.look`) & diagnostic views (`standins`, `colliders`, `msg-bright`, `msg-dark`):**
     - Intentionally hide hands per `kit/04-LOOK.md` §4 line 67 (except `hands.test`, `burial.walker`, `front.brush`). Intentionally untouched.

## 2. Matched Original (`origin/main` `056d9a4e`) vs R8 (`6af3b280`) — Ordinary Production Eye (`human-motion`)
Measured directly from 3,917 left-hand skin mesh vertices vs 1,943 torch-shaft surface vertices and `camp_open_crate_straw` (`strawTopY = -0.9438 m`):

| Metric | Original (`056d9a4e`) | R8 (`6af3b280`) |
| --- | --- | --- |
| Actual torch first-motion tick | **234** (72 ticks early; 0.9567 m / 91.1° teleport) | **306** (0.0000 m / 0.00° pre-contact drift) |
| Max transfer step jump / rot | 0.9567 m / 91.12° (tick 234) | 0.0393 m (tick 342) / 4.50° (tick 320) |
| Contact (`t=305`) torch drift / rot | 0.3726 m / 95.75° | **0.0000 m / 0.00°** (stationary) |
| Contact (`t=305`) closest skin-to-shaft surface | 0.6 mm (already teleported in hand) | **2.5 mm** (86 skin verts <= 10 mm, 364 <= 20 mm) |
| Contact (`t=305`) straw penetration | **184.5 mm penetration** (3,917/3,917 skin verts below straw) | **0.0 mm penetration** (+4.6 mm clearance; 0/3,917 below straw) |
| Lift (`t=322`) closest skin-to-shaft / straw pen. | 0.6 mm / **155.4 mm penetration** (3,902/3,917 below straw) | **0.9 mm** (132 verts <= 10 mm) / **0.0 mm** (+20.4 mm clearance) |
| Recovery (`t=358`) / Pry-bar (`t=396`) / Burial carry | 0.6 mm / 0.6 mm / 1.2 mm | 0.6 mm / 0.6 mm / 1.2 mm (preserved) |
| Shipped desktop `?mode=live` / `?mode=autopilot` held torch visible | **false** (vanishes on pickup) | **false** (vanishes on pickup) |

## 3. Next Steps on `agent/hands-r9-production-path`
1. Isolate the smallest production-path fix for shipped desktop `live` & `autopilot` play so held tools and explorer hands appear cleanly when carrying in desktop play (never touching `capture`/`probe` unit stills, diagnostic views, or WebXR `inSession`, and cleanly restoring dropped/parked torches).
2. Improve visible fingertip wrap at contact (`tick 305`) on the stationary shaft without moving the crate or torch, keeping `0.0 mm` straw penetration and `firstMotionTick = 306`.
3. Re-run matched verification, regression suite (including cold starts, seeks, reload, dropped/parked torch, burial carry/dip, and original simulation event times), and deliver final R9 proofs.
