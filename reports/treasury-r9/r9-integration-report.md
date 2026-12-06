# Treasury R9 — Integration Trial (R8 Shell/Linen Remedy + R5 Fallen Figure)

## Summary

On independent branch `agent/treasury-r9` (branched from `agent/treasury-r8` `f5e357da`), we combined the R8 `rough`-only shell/linen texture remedy with the actual R5 fallen figure from `agent/treasury-figure-r5-rough @ d77cef05` (`treasury_fallen_figure_rough.glb` on `rough`, byte-identical full `treasury_fallen_figure.glb` on `preview`/`film`) and audited the complete live room with **both sets + open hero chest + gold/lapis scorpion jewel** visible:

- **Complete live `rough` room triangle count (both Blender sets + open chest + jewel):** **`32,985` triangles `<= 35,000`** (`+2,015` triangles headroom; `20` draw calls) — zero jar or linen geometry simplification needed.
- **Complete live `rough` room GPU texture budget (including full RGBA8 mipmaps):**
  - **Exact bytes:** `15,488,312 B` (base `11,616,256 B`)
  - **Binary MiB (`1024^2`):** **`14.771 MiB <= 16.000 MiB`** (`16,777,216 B`, `+1.229 MiB` headroom)
  - **Decimal MB (`10^6`):** **`15.488 MB <= 16.000 MB`** (`16,000,000 B`, `+0.512 MB` headroom)
- **Fallen figure texture cost:** `0 B` (reuses `atlas.hammeredGold`, adding zero textures on all tiers).
- **Fallback-disposal safety verified by code & unit tests:**
  - `src/world/treasury/index.ts` dynamically collects every `THREE.Texture` referenced by any visible mesh after both `attachBlenderAsset` and `attachTreasuryFallenFigure` settle, and only disposes fallback textures in `[atlas.limestoneFloor, atlas.carvedReliefWall, atlas.roughRockCeiling]` that are NOT in `stillUsed`.
  - Unit tests verify: (a) zero still-used textures are disposed, (b) failed shell load keeps all fallback textures alive and floor/walls/ceiling visible, and (c) second load/dispose cycle, double `dispose()`, and early `dispose()` before `blenderReady` settles all succeed cleanly.
- **Independent controls preserved untouched:** `agent/treasury-r6` (`68948581`), `agent/treasury-r7` (`2d1544aa`), `agent/treasury-r8` (`f5e357da`), all original `2048x2048` shell maps in `public/assets/pillars_treasury/`, Hall of Pillars, `preview`, and `film`.

## Complete Live `rough` Room Geometry (Both Sets + Open Chest + Jewel)

| Component | Triangles | Draw Calls |
| --- | ---: | ---: |
| `treasury.glb` production shell | 6,938 | 1 |
| `treasury_fallen_figure_rough.glb` (R5 rough) | 13,000 | 1 |
| R7 ovoid clay jars + linen wraps + contact shadows | 3,594 | 3 |
| Open hero chest lid/rim + folded linen lining + gold/lapis scorpion jewel | 6,152 | 6 |
| Kept props & soft VFX (bronze wheel/vessels, lapis inlays, cobwebs, dust veil, sconce flame, motes, scorpions, scarabs) | 3,301 | 9 |
| **Total live `rough` room (worst state)** | **32,985** | **20** |

Ceiling: `35,000` triangles (`+2,015` headroom). `film` retains byte-identical `treasury_fallen_figure.glb` (`31,822` tris).

## Complete Live `rough` Room GPU Texture Budget & Exact Mip Levels

| Component | Maps | Resolution | Exact Levels | Base (B) | Full Mipmaps (B) | MiB (`1024^2`) | Decimal MB (`10^6`) |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| `treasury.glb` shell albedo | 1 | `1024x1024` | 11 | 4,194,304 | 5,592,404 | 5.333 | 5.592 |
| `treasury.glb` shell normal | 1 | `1024x1024` | 11 | 4,194,304 | 5,592,404 | 5.333 | 5.592 |
| `treasury.glb` shell ORM | 1 | `512x512` | 10 | 1,048,576 | 1,398,100 | 1.333 | 1.398 |
| `jarLinen` albedo + bump, `chestCloth` albedo + bump, `clayAmphora` albedo | 5 | `256x256` | 9 each (45) | 1,310,720 | 1,747,620 | 1.667 | 1.748 |
| `jarLinen` rough, `chestCloth` rough, `clayAmphora` rough + bump, `chestWood`, `hammeredGold`, `patinatedBronze` | 13 | `128x128` | 8 each (104) | 851,968 | 1,135,940 | 1.083 | 1.136 |
| `jarContactShadowMap` | 1 | `64x64` | 7 | 16,384 | 21,844 | 0.021 | 0.022 |
| `treasury_fallen_figure_rough.glb` | 0 (reuses `hammeredGold`) | — | 0 | 0 | 0 | 0.000 | 0.000 |
| Replaced floor/wall/ceiling fallbacks | 0 (guarded dispose) | — | 0 | 0 | 0 | 0.000 | 0.000 |
| **Total (worst state, loaded open chest + jewel + both GLBs)** | **22** | **max `1024x1024`** | **188** | **11,616,256** | **15,488,312** | **14.771 MiB** | **15.488 MB** |

## Live Chromium WebGL2 Actual-Upload & Exact Texture-Level Audit

Instrumented `WebGL2RenderingContext.prototype` (`createTexture`, `bindTexture`, `texImage2D`, `texStorage2D`, `generateMipmap`, `deleteTexture`) before boot in `out/work/r9_verify_and_capture.mjs` with open hero chest + scorpion jewel + both GLBs loaded:

- **`rough` (`mode=autopilot&tier=rough`):** `liveCount = 357`, `totalLiveLevels = 3,152`, `ever2048Count = 54`, `live2048Count = 54` (`2048x2048:L12 = 42`, `1024x1024:L11 = 60`, `512x512:L10 = 9`, `256x256:L9 = 96`, `128x128:L8 = 93`, `64x64:L7 = 1`), `liveMipBytes = 1,792,617,024 B` (`1,709.573 MiB` / `1,792.617 decimal MB`).
- **`film` (`mode=autopilot&tier=film`):** `liveCount = 358`, `totalLiveLevels = 3,188`, `ever2048Count = 57`, `live2048Count = 57` (`2048x2048:L12 = 45`, `1024x1024:L11 = 58`, `512x512:L10 = 26`, `256x256:L9 = 91`, `128x128:L8 = 80`, `64x64:L7 = 1`), `liveMipBytes = 1,884,170,816 B` (`1,796.885 MiB` / `1,884.171 decimal MB`, byte-for-byte identical to R8 `film`).
- **Exact `rough` vs `film` level delta:** `-36` texture levels (`2048:L12 -3`, `1024:L11 +2`, `512:L10 -17`, `256:L9 +5`, `128:L8 +13`, `1280x720:L1 -1`).

## Unmarked Visual Proof Set (`reports/treasury-r9/`)

- `r9_rough_low.png` — low floor-level view of ovoid jars, fallen gold royal figure, bronze wheel, and chests.
- `r9_rough_player_shoulder.png` — player/shoulder height view of open hero chest, gold/lapis scorpion jewel, fallen figure, and ovoid jars.
- `r9_rough_worked_jar.png` vs `r9_film_worked_jar.png` — worked-jar & matte flax linen close-up (`256x256` albedo & bump retained on `rough`).
- `r9_rough_s05_chest_filled.png` vs `r9_film_s05_chest_filled.png` — chest-filled S05 with open chest, scorpion jewel, and fallen figure vs approved S05 and `kit/04-LOOK.md`.
- `r9_rough_travel_enter.png` & `r9_rough_travel_exit.png` — both travel directions through the real carved stone doorway (entering from and exiting toward Hall of Pillars).
