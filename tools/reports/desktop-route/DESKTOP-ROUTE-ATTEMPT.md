# Desktop route attempt, camp toward the mask (Dec 7, Mountain Time)

Desktop route evidence only. Not a headset, not the emulator, not an input harness: the rendered game, driven with keys
and mouse drags. One run. **The trip was not completed: the walker stopped at the shut far door of the hall of pillars.
The mask was not reached and no return was walked. Nothing is finished.**

Labels: MEASURED = read from the running game's state in this run; STATED = read from the code, not run; UNKNOWN = not checked.

## What ran (MEASURED)

- Code: `origin/main` at `d395ed7b`, built in a local detached checkout (`/tmp/main-route`, `node tools/build.mjs`,
  18:46:31 to 18:46:59, exit 0), code hash `dac2f3c6037979788ac20a43f284d41bd2469bf3549718e836b37d8dcc6e11b6`.
  No install, no fetch but `git fetch origin main`; `node_modules` was this workspace's.
- Browser: headless Chromium 159.0.8154.6, software drawing, window 640x360, about 25 to 37 ticks a second.
- Address: `http://127.0.0.1:38673/`, plain: no mode, no seed, no view.
- Inputs: key down and up (`KeyW`, `ShiftLeft`, `KeyE`) and mouse drags on the canvas, nothing else. The state was only
  read, through `window.__DTE__.state()`. No placing, no granting, no scripted route state, no change of solids.
- Run: 18:49:34 to 19:01:39, 726 s, ticks 0 to 12472, 0 set-backs.

## How to run it again

```
git worktree add --detach /tmp/main-route d395ed7b      # or any checkout of main with node_modules
(cd /tmp/main-route && node tools/build.mjs)
DTE_ROOT=/tmp/main-route ROUTE_OUT=/tmp node tools/reports/desktop-route/desktop-route-driver.mjs
```

Then type the lines of `desktop-route-inputs.txt` (the part after the time) one at a time, each after the `#done` of the
one before. `goto x z walk|run r maxS` is a player's loop: read the state, drag the mouse to face the point, hold `KeyW`
(with `ShiftLeft` to run), let go when within `r` metres, when set back, or when 150 ticks pass with under 0.08 m moved.
The driver is the file that ran, byte for byte; it writes `desktop-route-attempt.log` into `ROUTE_OUT`.
Give `ROUTE_OUT`: without it the driver writes over the log beside it.

## What stands (MEASURED, rows of `desktop-route-attempt.log`)

| Time | Tick | Walker x, z | Input | Result |
|---|---|---|---|---|
| 18:50:03 | 40 | 25.556, 55.011 | none | start, area 1; messages "Take the torch.", "Take the pry bar.", "Take the sun disc."; brush already rides |
| 18:51:13 to 18:51:15 | 1607 to 1623 | 23.195, 54.953 | `KeyE` three times | torch to the other hand; disc to the main hand; pry bar to the main hand and the disc rides. A fourth `KeyE` (tick 1627) changed nothing |
| 18:51:39 | 2075 | 24.601, 53.192 | `KeyE` | torch lit |
| 18:52:23 | 2886 | 4.812, 28.928 | run | canyon gap |
| 18:53:41 | 4179 | 0.001, 1.91 | `KeyE` once | `doorSealBrushed`, `doorSunDiscFitted`, `doorSunDiscTurned` all true from the one press; the disc stayed riding; `tombDoorOpenProgress` 1 by tick 4665 |
| 18:54:29 | 4742 | 0.007, 0.242 | walk | through the doorway |
| 18:55:05 | 5312 | 0.966, -4.781 | `KeyE`, lit torch | ramp brazier: nothing changed (**first missing interaction**) |
| 18:55:12 | 5405 | 0.529, -6.278 | `KeyE`, pry bar | dart stone: nothing changed; walked past its left side, no set-back |
| 18:55:59 | 6366 | -1.177, -14.537 | `KeyE` | wall torch: nothing changed |
| 18:56:33 | 6840 | -1.687, -29.341 | `KeyE` | oil trough: nothing changed |
| 18:56:49 | 7081 | 1.219, -31.876 | `KeyE` | big mirror: nothing changed |
| 18:57:48 | 7846 | 0.005, -51.243 | `KeyE` | far door: nothing changed |
| **18:58:20** | **8149** | **-0.021, -52.8** | `KeyW` held | **stopped: 0.013 m in 151 ticks, 1.70 m short of z -54.5 (first genuine obstruction)** |
| 18:59:15 | 8640 | -0.021, -52.8 | `KeyE` | nothing changed |
| 19:00:03, 19:00:13 | 9423, 9600 | -1.245, -38.031 and 1.116, -38.076 | `KeyE` | left mirror, far right mirror: nothing changed |
| 19:00:30, 19:00:41 | 9963, 10274 | 1.388, -32.319 and -1.869, -29.627 | drag to face, `KeyE` | big mirror and oil trough, faced: nothing changed |

- At the stop the walker's y is -3.5, yaw 0.0039; the layout's far door leaves stand at z -53.125.
- At the stop and at the end the mechanisms hold only `doorSealBrushed`, `doorSunDiscFitted`, `doorSunDiscTurned`,
  `tombDoorOpenProgress` 1: no `rampBrazierLit`, no `pillarsOilLit`, no `mirrorsAligned`, no `sunBeamHitsSeal`,
  `pillarsFarDoorOpenProgress` 0.
- From tick 1623 to the end the message list was empty: nothing on the ramp or in the hall said what to do.
- `stateId` stayed `camp_arrival` and `visitedAreas` stayed `1` for the whole run while `areaId` went 1, 2, 3, 4. Cause UNKNOWN.

## Why the door stays shut (STATED, code of `d395ed7b`, not run)

- `src/scenes/blockout.ts:1368-1369`: the far door leaves' solids are on while `pillarsFarDoorOpenProgress < 0.85`.
- `src/scenes/mechanisms.ts:501-503`: that progress rises only while `sunBeamHitsSeal` is true.
- `sunBeamHitsSeal` is set true in three places only: `src/walk/simulation.ts:657-659` (`performAction`,
  `align_four_mirrors`), called only from the autopilot queue (`src/core/engine.ts:544`), and the still-picture
  setters `src/core/engine.ts:2238` and `2360`. `pillarsOilLit` likewise (`simulation.ts:655`, `engine.ts:1772, 2235, 2357`).
- `src/walk/live-step.ts:159-256`, `interactLive`, which the desktop `E` and click call, has four branches: take the
  nearest tool, light the torch at the camp lamp, the tomb door's seal, the treasury chest. It has none for the ramp
  brazier, the dart stone, the wall torches, the hall's oil, the mirrors, or anything after the hall.

## What is missing or not tested

- Not reached, so UNKNOWN in the rendered game: the bridge, the key room, the gallery, the burial chamber, the mask, the way back.
- Not tested: the treasury (off the route), a mouse click in place of `KeyE` (same handler by the code, STATED), `KeyQ`,
  whether the shut tomb slab stops a walker (it was opened first).
- One machine, one run, software drawing; nothing here is a number from a headset.

## Files

- `desktop-route-attempt.log` sha256 `f651af6cd1f0ae5f2128bc12330014575aa3302108a0b8c96669b0541f61d49a`
- `desktop-route-inputs.txt` sha256 `717efad21637d89ed1c4f61eb0c7d282daaa45725d8bcf850502d3657102f78b`
- `desktop-route-driver.mjs` sha256 `680c303ad603fe95a63f483f6c2cb4d3867dab81277d96ae7f917321ab7a1675`
