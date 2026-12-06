# Treasury R8 — Rough-Only Whole-Room Texture Remedy & Live WebGL Upload Proof

## Summary

On branch `agent/treasury-r8`, we implemented and verified a **`rough`-only** whole-room texture remedy for Area 4a (Side Treasury) that brings the **loaded open hero chest + gold/lapis scorpion jewel + 3 ovoid clay jars + linen + Blender production shell (`treasury.glb`)** under the `16 MB` ceiling **including full RGBA8 mipmap chains** in the worst state:

- **Worst-state `rough` GPU texture total (base):** `12,402,688 B` (`11.828 MB`)
- **Worst-state `rough` GPU texture total (including full mipmaps):** **`16,536,888 B` (`15.771 MB`) `<= 16,777,216 B` (`16.000 MB`)** (`0.229 MB` headroom)
- **Net mipmapped GPU savings vs R7 `rough` (`73,422,136 B` = `70.021 MB`):** **`-56,885,248 B` (`-54.250 MB`, -77.5%)**
- **Retained `2048x2048` treasury shell buffers on `rough`:** **0** (every source texture is downsampled on a capped canvas/DataTexture before GPU upload, with `src.image = null` and `src.dispose()` called immediately)
- **Independent controls preserved untouched:**
  - `agent/treasury-r6` (`68948581`) and `agent/treasury-r7` (`2d1544aa`, proofs in `reports/treasury-r7/`)
  - All original `2048x2048` on-disk maps in `public/assets/pillars_treasury/` (unchanged SHA-256)
  - `preview` and `film` tiers (still upload full `3 x 2048x2048` shell maps and `256`/`512` procedural maps)
  - Hall of Pillars (`HALL_PILLARS_ASSET`, still uploads full `3 x 2048x2048` maps even on `rough`)
  - `roughShellRemedy: false` option on `buildTreasuryUnit` for uncapped R7 rough control comparisons
  - Live chest open, scorpion jewel pickup, and doorway-exit return (verified in unit tests and live Chromium autopilot)

## Implementation

1. **`src/world/pillarsTreasury/blenderAssets.ts`**
   - Added `BlenderAssetTextureCaps`, `LoadBlenderAssetOptions`, `TREASURY_ROUGH_SHELL_TEXTURE_CAPS = { albedo: 1024, normal: 1024, orm: 512 }`, and `downsampleTextureToCap(...)`.
   - When `textureCaps` is supplied, each loaded shell texture exceeding its cap is downsampled via a capped `<canvas>` (`CanvasTexture` in browser) or box-averaged `Uint8Array` (`DataTexture` in Node/headless) **before** GPU upload, then the full-resolution source texture has `src.image = null` cleared and `src.dispose()` called immediately so no `2048x2048` buffer is retained or uploaded.
2. **`src/world/treasury/index.ts`**
   - Added optional `roughShellRemedy?: boolean` to `TreasuryBuildOptions` (defaults to `tier === 'rough'`).
   - Passes `{ textureCaps: TREASURY_ROUGH_SHELL_TEXTURE_CAPS }` to `attachBlenderAsset` **only** when `tier === 'rough' && roughShellRemedy !== false`.
   - Once the production shell attaches on `rough`, immediately disposes the 3 replaced-only fallback texture sets (`limestoneFloor`, `carvedReliefWall`, `roughRockCeiling`) so zero unused fallback textures remain in GPU memory.
3. **`src/world/treasury/spec.ts`, `clayJars.ts`, `textures.ts`**
   - Set `TREASURY_TIER_CONFIG.rough.textureSize` to `128` (leaving `preview: 256`, `film: 512` untouched).
   - Explicitly preserved `clayAmphora`, `jarLinen`, and `chestCloth` at `256x256` on `rough`/`preview` (and `512x512` on `film`) so close-up jar linen and open-chest folded linen suffer **zero** resolution loss.
4. **`src/scenes/blockout.ts` & `src/core/engine.ts`**
   - Threaded `engine.tier` into `new BlockoutScene(this.seed, this.tier)` -> `buildTreasuryUnit({ seed: this.seed, tier: this.tier })` so `?tier=rough`, `?tier=preview`, and `?tier=film` actually instantiate Area 4a at the requested tier without altering `pillarsUnit`.

## Worst-State `rough` Whole-Room GPU Texture Budget (Loaded Shell + Open Chest + Jewel)

| Component | Maps | Resolution | Base RGBA8 (B) | Full Mipmaps (B) | Full Mipmaps (MB) |
| --- | --- | --- | ---: | ---: | ---: |
| `treasury.glb` shell albedo | 1 | `1024x1024` | 4,194,304 | 5,592,404 | 5.333 |
| `treasury.glb` shell normal | 1 | `1024x1024` | 4,194,304 | 5,592,404 | 5.333 |
| `treasury.glb` shell ORM | 1 | `512x512` | 1,048,576 | 1,398,100 | 1.333 |
| Clay jars (`clayAmphora`, `jarLinen`) | 6 | `256x256` | 1,572,864 | 2,097,144 | 2.000 |
| Jar floor contact shadow | 1 | `64x64` | 16,384 | 21,844 | 0.021 |
| Open chest folded linen (`chestCloth`) | 3 | `256x256` | 786,432 | 1,048,572 | 1.000 |
| Chest wood, hammered gold, patinated bronze | 9 | `128x128` | 589,824 | 786,420 | 0.750 |
| Replaced floor/wall/ceiling fallbacks | 0 (disposed) | — | 0 | 0 | 0.000 |
| Soft VFX (cobwebs, dust veil, flame, motes) | 0 (procedural shader) | — | 0 | 0 | 0.000 |
| **Total (worst state, loaded open chest + jewel)** | **22** | **max `1024x1024`** | **12,402,688** | **16,536,888** | **15.771 MB** |

Ceiling: `16,777,216 B` (`16.000 MB`). Headroom: `240,328 B` (`0.229 MB`).

## Live Chromium WebGL2 Actual-Upload Audit

Instrumented `WebGL2RenderingContext.prototype` (`createTexture`, `bindTexture`, `texImage2D`, `texStorage2D`, `generateMipmap`, `deleteTexture`) before app boot across isolated `rough`, `preview`, and `film` runs (open chest + scorpion jewel visible, then Hall of Pillars check):

- **`ever2048Count` (all `2048x2048` textures ever uploaded to WebGL):**
  - `preview`: `57` (`2048x2048:mip = 45`)
  - `film`: `57` (`2048x2048:mip = 45`)
  - `rough`: `54` (`2048x2048:mip = 42`) — **exact `-3` delta** proving `treasury_{albedo,normal,orm}.png` are **never** uploaded at `2048x2048` on `rough`, while `hall_pillars_{albedo,normal,orm}.png` remain untouched at `2048x2048`.
- **Exact texture dimension delta (`rough` vs `preview`, open chest + jewel visible):**
  - `2048x2048:mip`: `-3` (`45 -> 42`)
  - `1024x1024:mip`: `+2` (`58 -> 60`, `treasury_albedo` + `treasury_normal`)
  - `512x512:mip`: `+1` (`5 -> 6`, `treasury_orm`)
  - `256x256:mip`: `-9` (`63 -> 54`, `chestWood` / `hammeredGold` / `patinatedBronze` moved to `128x128`; `clayAmphora` / `jarLinen` / `chestCloth` kept at `256x256`)
  - `128x128:mip`: `+9` (`10 -> 19`)
  - `64x64:mip`: `0` (`1 -> 1`, `jarContactShadowMap`)
- **Live autopilot pickup & return on `rough`:**
  - `pry_treasury_chest` opened hero chest (`opened=true, taken=false`, tick `9588`)
  - `take_treasury_jewel` picked up scorpion jewel (`takeTick=9762`, `opened=true, taken=true`)
  - Walker exited through real doorway (`exitedX=5.858`), returned chest remains cleanly open and empty (`r8_rough_returned_empty_close.png`)

## Unmarked Visual Comparison (vs R7 Controls, `film`, Approved S05, and `kit/04-LOOK.md`)

All captures in `reports/treasury-r8/` are unmarked 1280x720 PNGs:

- **Doorway at player height (`r8_rough_doorway.png` vs `r8_film_doorway.png`):** Carved limestone jambs, arch voussoirs, scorpion wall reliefs, cracks, sconce, and Hall of Pillars view-through are visually indistinguishable at player height; no doorway softening or degradation.
- **Jar linen close-up (`r8_rough_linen_close.png` vs `r8_film_linen_close.png` & R7 `reports/treasury-r7/r7_ovoid_close.png`):** Ovoid clay bodies, matte flax linen shoulder wraps (`256x256`), and twine knots remain crisp with zero dark rim ring or dark foot edge.
- **Open chest folded linen & scorpion jewel (`r8_rough_open_chest_close.png` vs `r8_film_open_chest_close.png`):** Folded woven chest linen (`256x256`) and gold/lapis scorpion jewel are crisp and indistinguishable between `rough` and `film`.
- **Player-height room & S05 (`r8_rough_open_player_room.png`, `r8_rough_open_s05.png` vs `r8_film_open_s05.png`):** Warm sconce lighting, cobwebs, dust motes, carved scorpion panels, open hero chest, and ovoid clay jars preserve the approved S05 look and `kit/04-LOOK.md` palette.
