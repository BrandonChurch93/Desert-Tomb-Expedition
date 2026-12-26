# Desert Tomb Expedition — Quest Stage Hand-Over Notes (`QUEST.md`)

- **Draft basis:** Merge 170 (`d3180d8fe05ef89e72ba9f3db94106fc833a6bc8`, MEASURED)
- **Status:** Draft hand-over for the later Quest stage (`kit/08-BUILD-ORDER.md`, Phase 7; `kit/09-QA-GAUNTLET.md`, line 127; `kit/03-METHOD.md`, On the headset later). This build delivers the showcase world and film first; the Quest-optimized version is a later stage added under `kit/addenda/` after showcase approval (STATED, `AGENTS.md`).
- **Real Meta Quest 3 status:** **UNKNOWN.** Nobody in this build has run the world on a real Meta Quest 3 headset. The software headset (`iwer` 2.9.2) is not a real Quest 3, and cloud GPU runs (NVIDIA Tesla T4) never measure real Quest 3 hardware.

---

## 1. Opening the Game in the Meta Quest Browser

No live page is published yet; addresses stay blank until the frozen commit is deployed with Brandon's approval:

- **Final live address:** `[BLANK — not published; insert final public HTTPS live address after Vercel deploy]`
- **Final public review page:** `[BLANK — not published; insert final public review page address after Phase 7]`

Steps as built on Merge 170 (`d3180d8fe05e`, MEASURED, `src/main.ts`):

1. Open the HTTPS live address in the Meta Quest Browser. No query parameters are needed: the page defaults to `?mode=live` and the `rough` live tier.
2. Wait for the loading screen to clear. The `Enter VR` button stays disabled and input is held until `clearLoading` finishes (`src/main.ts`).
3. Press **Enter VR**. The page checks `navigator.xr.isSessionSupported('immersive-vr')` and requests an `immersive-vr` WebXR session with optional features `local-floor`, `bounded-floor`, and `hand-tracking` (`src/main.ts`).
4. Optional diagnostic readout: append `?mode=probe` to the address for a copyable frame-rate readout (`kit/03-METHOD.md`, The live picture).

---

## 2. Controls as Built (MEASURED from Merge 170, `d3180d8fe05e`)

Main hand is the **right** hand (`prybar`, `mask`); other hand is the **left** hand (`torch`) (`src/walk/session-input.ts`, `config/showcase.json`).

### Controllers (`kind: 'controller'`, `src/walk/session-input.ts`)

- **Walk / run:** Left thumbstick moves (`walkSpeedMps = 1.3 m/s`, stick dead zone `0.15`); pressing the left stick runs (`runSpeedMps = 2.6 m/s`).
- **Turn:** Right thumbstick turns. Default is **snap turn** (`45 deg`, fires at `0.5`, rearms below `0.3`); smooth turn (`90 deg/s`) is supported as an option (`config/showcase.json`, `walk.turn`).
- **Grab / release / holster:** Grip squeeze closes a hand (`>= 0.5`) to grab a tool or interact; opening below `0.3` drops or holsters (near belt/satchel or iron torch holder).
- **Use:** Trigger (`pinch`) uses a held tool or triggers world interactions.
- **Restart at the end (canyon mouth):** Hold squeeze or trigger on an **empty** hand unbroken for `120` ticks (`2.0 s` at `60 Hz`). Prompt: `"Squeeze and hold to start again"` (or `"Open one hand, then squeeze and hold to start again"` if both hands are full; `src/walk/live-restart.ts`).

### Tracked Hands (`kind: 'hand'`, `src/walk/session-input.ts`)

- **Walk / run (arm-swing locomotion):** Opposing arm swings drive forward walking (`0.3`–`4.0 m/s` swing band, run at `>= 1.5 m/s`, `0.12 s` hold, `0.03 m` opposing dead band); two-hand sideways/backward sweeps step sideways and backward (`src/walk/session-input.ts`).
- **Turn (thumb-to-middle pinch):** Thumb-to-middle pinch snaps the rig (`closes >= 0.7`, `opens < 0.3`, repeat `0.4 s`, hand speed `<= 0.35 m/s`, view-cone and palm-facing guards; `src/walk/session-input.ts`).
- **Grab / use / release:** Index pinch (`>= 0.5` close, `< 0.3` open) grabs, uses, and holsters/drops on open.
- **Restart at the end (canyon mouth):** Pinch the air (clear of the waist belt) with an **empty** hand and hold unbroken for `120` ticks (`2.0 s`). Prompt: `"Pinch the air and hold to start again"` (or `"Open one hand, then pinch the air and hold to start again"` if both hands are full; `src/walk/live-restart.ts`).

### Tool Carriage (`config/showcase.json`, `hands.items`)

- **Torch:** Other (left) hand; lit at the camp oil lamp; rides in iron wall/floor holders (never on the walker).
- **Pry bar:** Main (right) hand; rides in the belt loop.
- **Sun disc:** Two hands; rides in the left-hip canvas satchel until set into the tomb-front door seal.
- **Brush:** Either hand; rides on the belt from the start.
- **Key:** Either hand; rides in the left-hip canvas satchel after the sun disc is placed.
- **Gold burial mask:** Main (right) hand; no holster (carried out through the escape).
- **Out-of-reach recovery:** Unreachable required tools return automatically to their holster or hand (`config/showcase.json`, `messages`).

---

## 3. Comfort as Built (MEASURED from Merge 170, Real Quest 3 UNKNOWN)

- **Snap turning by default:** `45 deg` snap turn in headset sessions (`walk.turn.headset = "snap"`), with smooth turning (`90 deg/s`) optional.
- **Fixed simulation clock:** `60 Hz` deterministic simulation (`clock.tickHz = 60`) with render interpolation between ticks for 72 Hz / 90 Hz headset refresh rates.
- **Room-scale floor height:** Requests `local-floor` / `bounded-floor` so the wearer's real height is used (`eyeHeightM = 1.65 m` fallback; walker cylinder `bodyWidthM = 0.40 m`).
- **World-space text only:** Pick-up messages float in 3D space near their objects (`warm white serif, soft shadow, no panel`); no HUD or text is locked to the headset screen.
- **Not built in the showcase stage:** Teleport locomotion, turn/movement comfort vignette, and real-hand snap-to-authored-grip (`kit/03-METHOD.md`, line 255).
- **Comfort on a real Meta Quest 3:** **UNKNOWN.**

---

## 4. Loading, Scene, and Frame-Pace Figures

> **Hardware warning:** Software-headset runs use `iwer` 2.9.2 on a cloud **NVIDIA Tesla T4** datacenter GPU (or headless workspace Chromium). **The software headset (`iwer`) is not a real Quest 3**, a Tesla T4 is not the mobile Qualcomm Snapdragon XR2 Gen 2 chip of a Meta Quest 3, and `iwer` does not run Quest's multiview render path. Desktop/cloud numbers never measure Quest 3 performance.

### Repo-Measured Figures on Merge 170 (`d3180d8fe05e`, MEASURED)

| Metric | Value | Where Measured |
| --- | --- | --- |
| Built `dist/` site total size | `387,464,207 B` (`387.46 MB` <= `400 MB` cap), `1,010` files | `npm run hostcheck` / `npm run dist-check` on `d3180d8fe05e` (workspace) |
| Built `dist/` first-load entry size | `8,043,852 B` (`8.04 MB` <= `25 MB` cap), `26` entry files | `npm run hostcheck` on `d3180d8fe05e` (workspace) |
| Largest hosted file in `dist/` | `6,977,376 B` (`6.98 MB` <= `10 MB` cap), `assets/gallery/kings/king8/king8.glb` | `npm run hostcheck` on `d3180d8fe05e` (workspace) |
| Cold-boot first download (`rough`) | `14,581,051 B` (`14.58 MB` <= `15 MB` cap), `162` files, `0` errors | `node tools/first-download.mjs` on `d3180d8fe05e` (workspace headless Chromium) |
| Network isolation (plain & `iwer`) | `0` external requests (`161` plain; `360` same-origin + `6` `data:`/`blob:` in `iwer 2.9.2`) | `npm run network-hosts` on `d3180d8fe05e` (workspace headless Chromium) |
| Code-built scene room culling (`camp exit` / `front`, doors shut) | `241 -> 50` meshes, `156,301 -> 33,596` tris, `241 -> 50` draw calls | `src/scene/roomCulling.test.ts` on `d3180d8fe05e` (Vitest) |
| Code-built scene room culling (`gallery` / `burial`) | `241 -> 193` meshes, `156,301 -> 127,660` tris, `241 -> 193` draw calls | `src/scene/roomCulling.test.ts` on `d3180d8fe05e` (Vitest) |
| Fixed live point-light count | `K = 14` constant across live play (`?fixedLights=0` fallback) | `src/scene/fixedLightCount494za.test.ts` on `d3180d8fe05e` (Vitest) |
| Audio packs (`audio/packs.json`) | `4` packs, `147` cues, `5,892,176 B` (`5.89 MB` decimal; `5,611,376 B` in `dist/audio/`, `<= 10 MB` cap) | `audio/packs.json` & `npm run build` on `d3180d8fe05e` (workspace) |
| Layout route & scripted walk | `382.16 m` (`239.64 m` way-in + `142.52 m` escape, plus `20.90 m` treasury); `24,533` ticks (`408.88 s` / `6.81 min` at `60 Hz`) | `npm run world` & `npm run walk` on `d3180d8fe05e` (workspace) |

### Not Yet Measured on Merge 170 / Frozen Build (UNKNOWN — No Invented Figures)

| Metric | Value / Status | Where to Measure |
| --- | --- | --- |
| Workspace browser frame time per tier (`rough` / `preview` / `film`) | **UNKNOWN** on `d3180d8fe05e` (`[BLANK — insert MEASURED ms/frame per tier]`) | Workspace browser `?mode=probe` on frozen commit |
| T4 software-headset (`iwer`) cold load time (`rough` tier) | **UNKNOWN** on `d3180d8fe05e` (`[BLANK — insert MEASURED seconds]`) | T4 GPU walk report on Merge 170 / frozen commit |
| T4 software-headset (`iwer`) frame pace (median / p95 / p99 ms/frame) | **UNKNOWN** on `d3180d8fe05e` (`[BLANK — insert MEASURED ms/frame per area]`) | T4 GPU walk report on Merge 170 / frozen commit |
| T4 software-headset (`iwer`) peak triangles / draw calls / texture MB | **UNKNOWN** on `d3180d8fe05e` (`[BLANK — insert MEASURED counts]`) | T4 GPU walk report on Merge 170 / frozen commit |
| **Real Meta Quest 3** frame rate, load time, memory, comfort, tracked hands | **UNKNOWN** | Not measured (no real Quest 3 in this build) |

### Starting Quest Stage Targets (STATED, Not Measured)

- `budgets.rough` (`config/showcase.json`): `200,000` triangles, `100` draw calls, `256 MB` textures (STATED starting numbers, not measured on Quest 3).
- `budgets.site` (`config/showcase.json`): `400 MB` total, `10 MB` largest file, `25 MB` first load (STATED).
- Meta Quest 3 72 Hz frame budget: `13.7 ms` per frame (STATED, `kit/03-METHOD.md:342`).
- Spark splats (only if ever enabled later): `"Quest 3: 1 million splats or less"` (STATED by Spark, `kit/03-METHOD.md:342`).

---

## 5. What Must Change for the Quest Stage (Per `kit/03-METHOD.md`)

| Method (`kit/03-METHOD.md`) | Carries Over in Kind | What Changes for Quest 3 (STATED from `kit/03-METHOD.md`) |
| --- | --- | --- |
| **The places** | Mesh scenery, dark-threshold room culling | Lower triangle counts, smaller texture maps, fewer scattered rubble/debris pieces (`kit/03-METHOD.md:118`). |
| **Scenery from the pictures** | OFF (`method.scenery = "baseline"`) | Main Quest risk if ever enabled: multiview on real Quest is UNKNOWN; mesh places stand in (`kit/03-METHOD.md:146`). |
| **Hero things** | Scripted Blender models & rigs | Lighter LOD copies with lower triangle counts and smaller maps (`kit/03-METHOD.md:167`). |
| **Light and the carried light** | Baked per-group light maps (`sun`, `sky`, `openings`, `fires`, `night`) | Drop real-time torch shadow casting; use shadowless torch pool + optional baked "torch near" fallback (`kit/03-METHOD.md:178`). |
| **Fire, gold, and dust** | Baked fire groups, procedural flame layers | Replace per-object live gold reflections with one zone capture re-baked on fire ignition; replace volumetric lit air with layered soft sheets (`kit/03-METHOD.md:190`). |
| **The creatures** | Procedural gait rig (`src/creatures/`) | Thin glossy fire-reflecting armour shader/surfaces; measure rig CPU cost on Quest (`kit/03-METHOD.md:216`). |
| **Rooms that break** | Pre-broken pieces playing back stored falls | Thin rising-sand streams, cones, and dust-cloud particle counts (`kit/03-METHOD.md:239`). |
| **The hands and the tools** | Grips, holsters, swept tool collisions | Add drawn-hand snap-to-authored-grip when a real tracked hand grabs; tune tracked-hand ergonomics on real hardware (`kit/03-METHOD.md:255`). |
| **The performer** | Kept for `autopilot` and automated tests | Nothing to cut down; in VR the human wearer is the walker (`kit/03-METHOD.md:273`). |
| **Words in the world** | World-space floating serif lettering | Keep as-is (cheap); verify `messages.readDistanceM` legibility and comfort on real Quest optics (`kit/03-METHOD.md:290`). |

---

## 6. Brandon's Real-Headset Notes

- `[BLANK — if Brandon opens the live address in his own Meta Quest 3, record his words and date here as STATED by him (kit/03-METHOD.md:343).]`
