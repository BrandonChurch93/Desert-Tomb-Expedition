# Treasury R10 — Isolated ROUGH Budget-Only Port (`agent/treasury-r10-budget`)

## Summary

Branched directly from `origin/main` (`0cc54135`) as a pure, isolated `rough`-tier GPU texture budget port with **zero** changes to geometry, lighting, materials, tier lifecycle (`src/core/engine.ts` and `src/scenes/blockout.ts` untouched), registry flags, fallback behavior, Hall of Pillars, `preview`, or `film`.

## Unit-Level Comparison vs `origin/main` Originals

| Metric (Side Treasury `rough`, loaded shell + open chest + jewel) | `origin/main` (`0cc54135`) | `agent/treasury-r10-budget` | Delta |
| --- | ---: | ---: | ---: |
| Treasury shell maps (`albedo / normal / orm`) | `2048 / 2048 / 2048` | `1024 / 1024 / 512` | `-75% / -75% / -93.75%` |
| Replaced floor/wall/ceiling fallback sets (`9` maps) | Live (never disposed) | Disposed only if not in `stillUsed` | `-9` maps |
| Live treasury texture count | `27` | `18` | `-9` |
| Exact live treasury mip levels | `252` | `155` | `-97` |
| Base RGBA8 bytes | `56,623,104 B` (`54.000 MiB` / `56.623 MB`) | `11,010,048 B` (`10.500 MiB` / `11.010 MB`) | `-80.6%` |
| Full-mipmapped GPU bytes | `75,497,428 B` (`72.000 MiB` / `75.497 MB`) | `14,680,040 B` (`14.000 MiB` / `14.680 MB`) | `-80.6%` (`-58.000 MiB` / `-60.817 MB`) |
| `film` tier & `hall_pillars` shell maps | `2048 / 2048 / 2048` | `2048 / 2048 / 2048` | `0` (untouched) |

## Full-Scene Live Chromium WebGL2 Audit (`r10_budget_gl_audit.json`)

- Full-scene `rough` (`mode=autopilot&tier=rough`, open chest + jewel): `liveCount = 353`, `totalLiveLevels = 3,119`, `ever2048Count = 54`, `liveMipBytes = 1,791,808,752 B` (`1,708.802 MiB` / `1,791.809 decimal MB`).
- Note on `origin/main` tier wiring: `src/scenes/blockout.ts:441` on `origin/main` calls `buildTreasuryUnit({ seed: this.seed })` without passing `tier` (defaulting to `'rough'`). Per R10 instructions, `blockout.ts` and `engine.ts` were left untouched so we do not conflict with the lead's tier lifecycle; unit tests verify `buildTreasuryUnit({ tier: 'film' })` retains full `2048x2048` maps.

## Safety & Verification

- `npm run typecheck`: PASS.
- `npx vitest run src/world/treasury/ src/world/pillarsTreasury/`: `16/16` PASS, including `R10 isolated rough-budget port` test covering `<= 16 MiB` and `<= 16 decimal MB`, zero retained `2048` buffers, `stillUsed`-guarded fallback disposal, failed shell load survival, second load/dispose cycle, double dispose, and untouched `film` / `hall_pillars`.
- Unmarked visual proofs in `reports/treasury-r10-budget/`: `r10_budget_rough_s05.png`, `r10_budget_rough_chest.png`, `r10_budget_rough_jars.png`, `r10_budget_rough_travel_enter.png`, `r10_budget_rough_travel_exit.png`, `r10_budget_rough_player_motion.png`, `r10_budget_film_s05.png`, `r10_budget_film_jars.png`.
