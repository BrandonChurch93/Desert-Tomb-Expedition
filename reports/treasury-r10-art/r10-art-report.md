# Treasury R10 — Localized Art Improvements (`agent/treasury-r10-art`)

## Overview & Preserved Comparators

- **Isolated budget-only port (preserved):** `agent/treasury-r10-budget` @ `4337495d` (merged with `origin/main` `1f795b53`, keeping the lead's dusted-gold R5 fallen figure, tier lifecycle, material, registry flags, and fallback untouched).
- **Prior rounds preserved untouched:** `agent/treasury-r6` (`68948581`), `agent/treasury-r7` (`2d1544aa`), `agent/treasury-r8` (`f5e357da`), `agent/treasury-r9` (`24c6bfcb`), plus all original `2048x2048` shell maps.
- **No global lighting, fake fill, camera move, setting everything dark, hiding parts, or Hall of Pillars impact.** All shading changes live strictly in `src/world/treasury/shellArt.ts` (`onBeforeCompile` on `treasury_baked_pbr` restricted to `x >= 5.55`) and `src/world/treasury/clayJars.ts`.

## One-Step-at-a-Time Trials (Both Preserved)

### 1. Trial A (Preserved Weaker/Intermediate Commit `531d2079`, `reports/treasury-r10-art/trial-a/`)
- **Localized change:** `applyTreasuryShellArt(material, { rearCornerOcclusion: true, dustedFloorAndContact: false })`.
- **Effect:** Restores a smooth dark-to-light transition from the foreground doorway into a deep shadowed rear-east corner across the carved north/east walls and ceiling, while retaining readable carved scorpion reliefs and lapis blue panels at the walker's eye (`r10_trial_a_rough_chest.png`, `r10_trial_a_rough_player_motion.png`).
- **Remaining weakness (why Trial B was needed):** Floor flagstones and the left-side sand heap under the gold bowls/ewers remained overly bright saturated yellow, and the jars lacked dusty contact weight.

### 2. Trial A+B (Current Tip of `agent/treasury-r10-art`, `reports/treasury-r10-art/trial-ab/`)
- **Localized change added:** `dustedFloorAndContact: true` in `shellArt.ts` + R7 hand-turned ovoid clay jars with **physically sculpted 3D dusty-sand foot collars** (`MeshStandardMaterial`, lit by room lights, **zero black decals**, unused `contactShadowMap` disposed immediately).
- **Effect:**
  - Mutes the bright yellow flagstones and glowing pale-yellow sand heap into S05's weathered dusty buff limestone and ash-taupe sand drift.
  - Adds smooth physically grounded hemisphere contact occlusion on the stone/sand beneath the 3 clay jars, gold bowl/ewer cluster, bronze wheel, fallen royal figure, pedestal, and chests — with **zero black decals**.
  - Seats each ovoid clay jar into a low sculpted dusty-sand foot collar flush on `y = -3.500 m`.

## Separate Geometry, Visible Treasury-Only, and Full-Scene WebGL2 Costs

### Complete Live Room Geometry (Trial A+B, Both GLBs + Open Chest + Jewel + Sculpted Jar Foot Collars)
- `treasury.glb` shell: `6,938` tris
- `treasury_fallen_figure_rough.glb`: `13,000` tris (`treasury_fallen_figure.glb` on `film`: `31,822` tris)
- **Live `rough` total:** **`33,315` triangles `<= 35,000`** (`+1,685` headroom), **`20` draw calls**.
- **Live `film` total:** `63,595` triangles, `20` draw calls.

### Visible Treasury-Only GPU Texture Memory (`r10_unit_audit.json`, separate from full scene)
- **`rough` cold pre-shell-load:** `6,029,276 B` (`5.750 MiB` / `6.029 decimal MB`), `27` textures, `230` exact mip levels.
- **`rough` cold-load transient peak (before synchronous `stillUsed`-guarded fallback disposal):** `18,612,184 B` (`17.750 MiB` / `18.612 decimal MB`).
- **`rough` steady-state after load:** **`15,466,468 B` = `14.750 MiB` (`1024^2`) / `15.466 decimal MB` (`10^6`)** — `21` textures, `181` exact mip levels (`1024x1024:L11 x 2`, `512x512:L10 x 1`, `256x256:L9 x 5`, `128x128:L8 x 13`; zero `2048` textures, zero black decal textures).
- **`film` steady-state after load:** `92,274,660 B` (`88.000 MiB` / `92.275 decimal MB`), `21` textures, `216` exact mip levels (`2048x2048:L12 x 3`, `512x512:L10 x 18`).

### Total Live Full-Scene WebGL2 GPU Texture Memory (separate from treasury-only)
- **Isolated budget port (`r10_budget_gl_audit.json`, `agent/treasury-r10-budget` @ `4337495d`):** `rough` `liveCount=353`, `totalLiveLevels=3,119`, `liveMipBytes=1,791,808,752 B` (`1,708.802 MiB` / `1,791.809 decimal MB`).
- **Trial A (`r10_trial_a_gl_audit.json`, `531d2079`):** `rough` `liveCount=353`, `totalLiveLevels=3,119`, `liveMipBytes=1,791,808,752 B` (`1,708.802 MiB` / `1,791.809 decimal MB` — `0 B` delta over budget port).
- **Trial A+B (`r10_trial_ab_gl_audit.json`):** `rough` `liveCount=356`, `totalLiveLevels=3,145`, `liveMipBytes=1,792,595,180 B` (`1,709.552 MiB` / `1,792.595 decimal MB`); `film` `liveCount=357`, `totalLiveLevels=3,146`, `liveMipBytes=1,807,340,780 B` (`1,723.614 MiB` / `1,807.341 decimal MB`).

## Exact Commands Used
- Unit-level & geometry audit: `npx tsx` script writing `reports/treasury-r10-art/trial-ab/r10_unit_audit.json`.
- Live Chromium WebGL2 audit & unmarked multi-view capture: `node out/work/r10_capture.mjs --out out/work/r10_trial_ab --prefix r10_trial_ab --tiers rough,film`.
- Verification: `npm run typecheck && npx vitest run src/world/treasury/ src/world/pillarsTreasury/ src/walk/ src/perform/ src/scenes/canyon-walls.test.ts` (`128/128` tests PASS).
