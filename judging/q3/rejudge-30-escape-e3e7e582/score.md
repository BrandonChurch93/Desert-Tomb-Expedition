# Re-Judge 30 — Escape (`quality3/escape`)

- **Date (MT):** Dec 11, 2026, 3:08 AM MT
- **Branch:** `quality3/escape`
- **Commit (MEASURED):** `e3e7e5820b40ddcacba94f2f9edcf0f1a67f5c15`
- **Baseline (`242c116b`):** `2.5 / 10`
- **New score:** **4.0 / 10** (`+1.5` vs baseline) — **NEW PROJECT FLOOR (up from 2.5)**
- **Clean `node tools/gate.mjs --start` (MEASURED):** `14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE`
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/escape/*` only (plus upstream `kit/CLOCK.json` & `kit/PROGRESS.md` from `ccb370ec..4ffca46d`).

## Lead's Three Specific Questions (MEASURED)
1. **Where is the player when night switches on at `progress = 0.85`, and is it visible from the walking view?**
   - While moving toward the exit inside, `maxSand <= 0.45 m` (`maxSand / 1.65 <= 0.273 < 0.85`). Once outside (`z > 3.2 m`), `escapeTombFrontCollapseProgress = (walkerPos[2] - 3.2) / 5.0` reaches `0.85` at **`walkerPos[2] = 7.45 m` — right in the middle of the open canyon court!**
   - **YES, the hard 1-frame day-to-night snap is 100% visible from the walking view** (bright afternoon sunset snaps instantaneously to starry night at `z = 7.45 m`). (And if a setback lets a behind-room reach `escapeSandLevelM >= 1.4025 m`, night snaps on while still inside.)
2. **Is `s13a` too dark?**
   - **YES.** `06-s13a-ref-film`: `mean_luma = 35.3`, `median_luma = 8.6`, **`51.0%` of pixels `luma < 10`** (`45.5%` `< 5`). Framing cliffs crush to near-solid black losing moonlit rock detail, and an orange glow leaks onto the foreground sand.
3. **Does the runtime tint of `front_canyon_court_ground` ever leak into daylight?**
   - **NO** (`nightSky.ts:294-307, 392-394` clones original `m.color` into `savedGroundColors` before setting `0x6d788b` and restores it cleanly when `enableNight` becomes `false` or on `dispose()`).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `01-s12-ref-rough`: `208` draw calls, `1,183,130` triangles
- `02-player-gal-out-rough`: `175` draw calls, `965,120` triangles
- `03-player-gal-back-rough`: `124` draw calls, `674,114` triangles
- `04-s12-ref-film`: `208` draw calls, `1,183,130` triangles
- `05-s13a-ref-rough`: `71` draw calls, `119,458` triangles
- `06-s13a-ref-film`: `71` draw calls, `119,458` triangles
- `07-s13b-ref-rough`: `46` draw calls, `63,432` triangles
- `08-s13b-ref-film`: `46` draw calls, `63,432` triangles
- `09-player-canyon-out-rough`: `44` draw calls, `63,208` triangles

## Three Most Visible Gaps Now
1. **`s12` Escape Inside (`04-s12-ref-film`) is still untouched from baseline (`2.5`):** flat smooth matte orange sand floor, stiff generic rubble blocks, zero billowing collapse dust clouds, zero falling starry-ceiling chunks, and no dramatic toppling/shattered kings matching `S12`.
2. **`s13a` (`06-s13a-ref-film`) is crushed dark (`51.0%` `luma < 10`, `mean_luma = 35.3`) with rough props & light leak:** framing canyon walls crush to black, boulders read as smooth brown eggs plus a bright blue-sided box, orange light bleeds onto the foreground sand, and the starry night sky above the tomb is occluded.
3. **`s13b` (`08-s13b-ref-film`) & canyon walk (`09-player-canyon-out-rough`):** `s13b` lacks `S13b`'s Milky Way band, moonlit rippled sand dunes, and detailed framing cliffs (showing faceted low-poly brown cones and flat grey-blue sky); day-to-night hard-snaps visibly at `z = 7.45 m`; and `09-player-canyon-out-rough` exposes a bright blue sky hole through the foreground floor!

## Regressions
- Visible 1-frame day-to-night pop in the open canyon at `z = 7.45 m` and crushed-black framing cliffs (`51.0%` `luma < 10`) on `s13a`.
