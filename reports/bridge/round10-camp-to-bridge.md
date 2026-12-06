# Bridge R10 — Unbroken Ordinary-Controls Camp-to-Bridge Attempt

## 1. Tested Revision & Scope

- **Branch & tested commit:** `agent/bridge-r10` at `794cd75b4a84f7c02d1641a9bd25d238392456dc` (`Merge origin/main (f65e368c) into agent/bridge-r10`, containing the small R10 bridge collision/sync correction `c3eb69e7` + `b5d4b586`).
- **Built dist code hash:** `91d797408683e200fd0eb3da418d8b691d5dbbb8d7b60ceef8d85257232c80b6`.
- **Run integrity:** One continuous, unbroken live run from Area 1 Dig Camp (`?mode=live&tier=rough&scene=blockout`, `960x540`, Chromium SwiftShader).
  - `clockManipulated: false` (`t.clock.stepped === false` throughout; real `requestAnimationFrame` clock).
  - `inventoryImported: false` (all tools picked up and torch lit in-world with ordinary `KeyE`).
  - `teleported: false` (no `place()`, no starting at the bridge, no cuts or reconstruction).
  - Real browser keyboard controls only: `KeyW`, `ShiftLeft`, `ArrowLeft`, `ArrowRight`, `KeyE`.

---

## 2. Outcome Summary: First Failure & Last Reached Place

- **Did the walker genuinely arrive at Area 5 Bridge?** **No.**
- **First failure:** **Area 4 — Hall of Pillars far door (`z = -52.8000 m`, `tick 3794–3806`).**
  - After picking up `torch`, `disc`, and `prybar` at the Area 1 open crate (`KeyE`), lighting the torch at the camp oil lamp (`KeyE`), running down the canyon to Area 2 Tomb Front, opening the tomb door with `KeyE` (`tombDoorOpenProgress = 1.0`), and descending Area 3 Entry Ramp (`0` setbacks), the walker entered Area 4 Hall of Pillars and visited all four bronze mirrors (`[1.2, -32.2]`, `[-1.1, -38.0]`, `[1.2, -38.4]`, `[1.2, -45.0]`), pressing ordinary `KeyE` at each mirror and again at the far door.
  - Because `src/walk/live-step.ts` (`interactLive()`) on `origin/main` + the small R10 bridge collision correction has **no live interaction for Area 4 bronze mirrors or the sun-seal far door** (nor for Area 5 bridge pull-chain / oil-basin deployment), `mirrorsAligned` remained `[false, false, false, false]`, `sunBeamHitsSeal` remained `false`, and `pillarsFarDoorOpenProgress` remained `0`.
  - Holding ordinary `KeyW` into the far door for 20 rAF frames confirmed a hard physical block at `z = -52.8000 m` against the active Area 4 far door leaf colliders (`z = -53.125`, half-depth `0.125`, `bodyRadius = 0.20` -> `-53.125 + 0.125 + 0.20 = -52.8000 m`).
- **Last reached place:** Area 4 Hall of Pillars far door face, `pos = [0.0918, -3.5, -52.8]`, `tick = 3806`, `areaId = "4"`, `setBackCount = 0`, inventory `{ torch: { loc: "other_hand", lit: true }, prybar: "main_hand", disc: "rides_at", brush: "rides_at" }`.
- **Additional failed/anomalous observation kept:** At Area 2 Tomb Front (`camp-03-tomb-front-shut.png` at `tick 1753` vs `camp-04-tomb-door-open.png` at `tick 2223`), pressing `KeyE` successfully set `doorSunDiscFitted = true`, `doorSunDiscTurned = true`, advanced `tombDoorOpenProgress` to `0.954` -> `1.00`, and deactivated the tomb door collider so the walker walked straight through into Area 3 — however, the rendered `frontUnit` entry slab remained visually closed in `camp-04` (identical pixel hash to `camp-03`), because `stepBlockoutLive()` does not step `frontUnit`'s visual slab animation either. (Left untouched here because R10 scope is the small bridge collision correction.)

---

## 3. Pre-Fix & Completed Bridge-Local Comparison (No Rerun / Resubmission)

| Revision / Branch | Camp-to-Bridge Live Reachability | Area 5 Bridge Blade Behaviour | Proof / Source Ref |
|---|---|---|---|
| `origin/main` (`9cb5c2e9`) & `agent/bridge-r9` (`a553e2a5`) (pre-fix) | Blocked at Area 4 far door in ordinary `?mode=live` (`interactLive` lacks Area 4 mirror alignment & Area 5 pull-chain). | On bridge-local test, Area 5 `Bronze blade 1..4` colliders never synced -> permanent static wall at `z = -57.1600 m` (`-57.4 + 0.04 + 0.20`), no live `sb_bridge_blade`, visible blades frozen at `t = 0`. | `agent/bridge-r9` (`a553e2a5`), `agent/bridge-r9-proof` (`b0e29d2e`) |
| `agent/burial-r6-jackal-door` (`d3e7e1e9`) | Crossed from camp because `d3e7e1e9` explicitly wired Area 4–7 live prerequisites in `src/walk/live-step.ts` (42 lines). | Synced Area 5 blade colliders horizontally and disabled fallen blades, **but** used legacy `mechanisms.ts` constants (`0.85 rad` / `±5.60 m` swing outside the 5.5 m walls, wrong frequencies & phases vs rendered `BRIDGE_BLADES`) and had no live `sb_bridge_blade` setback. | `d3e7e1e9691e716514f1f1cc1fcd28e7e3ae5f94` |
| `agent/bridge-r10` (`794cd75b`, this run) | **Unbroken camp attempt stops at Area 4 far door (`z = -52.8000 m`, `tick 3806`)** because only the small bridge collision/sync correction is on this branch (Area 4–5 live prerequisites not wired on `main`). | Completed bridge-local R10 proof (not rerun here) verified `0.0000 rad` visual-to-physics lockstep, `sb_bridge_blade`, `sb_bridge_fall`, and timed `-z` & `+z` crossings across all 4 blades with ordinary keys. | `agent/bridge-r10` (`b5d4b586`), `agent/bridge-r10-proof` (`7a931a1b`), `reports/bridge/round10-blade-contact.md` |

---

## 4. Unbroken Camp-to-Bridge Timeline, Capture Method & Stills

**Capture method & runner rate:** Unmarked `960x540` PNGs read directly from the WebGL renderbuffer via `drawBlockoutFrame(true)` + `window.__DTE__.pixels()` (no overlays, grids, lines, or markers). Measured live runner rate on headless Chromium SwiftShader: `1,002` rAF frames over `460.69 s` (`2.18 FPS`, `3,806` sim ticks, `8.26 ticks/s`, `13.8%` of real-time 60 Hz).

| File (on `agent/bridge-r10-proof`) | Moment | Tick | Area | Walker `(x, z)` | Key State | SHA-256 |
|---|---|---:|---:|---|---|---|
| `camp-01-start-area1.png` | Unbroken live start at Area 1 dig camp | 52 | 1 | `(25.5560, 55.0110)` | `clockStepped=false`, tools in `camp_crate` | `d46d36578c1f4c3149ee688cf82594896639124fabef62ac8045276e2a489d71` |
| `camp-02-tools-and-lit-torch.png` | After `KeyE` crate pickups & camp lamp lighting | 285 | 1 | `(24.3596, 53.6174)` | `torch.lit=true`, `prybar=main_hand`, `disc=rides_at` | `6969a2c187f996e19178fbcaac75726e87a6885ac6d3d4051c6a9ff06f3c6505` |
| `camp-03-tomb-front-shut.png` | Arrived at Area 2 tomb front before `KeyE` | 1753 | 2 | `(0.0103, 2.3695)` | `tombDoor=0.00` | `671ac0b3ed4ab32b01b57f7b85ff9aa39fe7c21e64202a3eea9655a03d8f2cc5` |
| `camp-04-tomb-door-open.png` | After `KeyE` + real-time wait (`tombDoor=0.954`) | 2223 | 2 | `(0.0103, 2.3695)` | Collider open (`tombDoor=0.954`); visual slab unchanged | `671ac0b3ed4ab32b01b57f7b85ff9aa39fe7c21e64202a3eea9655a03d8f2cc5` |
| `camp-05-ramp-descent.png` | Descending Area 3 entry ramp | 2694 | 3 | `(-0.6165, -17.0560)` | `sb=0`, `tombDoor=1.00` | `3910dc1d4629dde3a878583613b9a691bfe633356b874fb4b4c51cc50a34fb82` |
| `camp-06-pillars-entry.png` | Entered Area 4 Hall of Pillars | 2957 | 3/4 | `(-0.0548, -27.9484)` | `sb=0`, facing 4 mirrors | `cb5aa4384d819ab5ad49b2d8105cfdb9e599e66150973b6afb799e2c40ff89f7` |
| `camp-07-pillars-far-door-blocked.png` | First failure: blocked at shut Area 4 far door | 3806 | 4 | `(0.0918, -52.8000)` | `mirrors=[false×4]`, `sunBeam=false`, `pillarsFarDoor=0.00` | `f3a16a9402ce0e2508889c8c5b4906147d41369ba996b60d2f2d0ea6d093b160` |
