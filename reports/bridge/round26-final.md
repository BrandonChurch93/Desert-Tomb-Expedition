final

Round 26 complete on branch `agent/bridge-look` (merged `origin/main` at `83c68e1a`, HEAD `8a80d441`, pushed; `world/layout.json`, `src/walk/`, and `parts/PARTS.json` untouched; rows stay `stand-in`).

### Commits on `agent/bridge-look`
- `1c933e8a` — Base R26 Item 1: thin `22 mm` flat-plate dark bronze blades, narrow bright ground edge (`rad > 0.915`), compact half-sun (`r = 0.165 m`), 21 fine engraved rays, sleek top bar (`r = 0.036 m`). (Grey clay sent earlier: `blade.close.r26.clay.2720x1530.png` sha256 `818a01926da1872d5453f3b687630266ddc130b059808fd4dc74a9f1eaa57961`, `blade.close.r26.clay.beside.s06.png` sha256 `65060c5b93cb0634649efbe7312045d3082d069f607b04180d63dcbbad592c76`.)
- `425495b9` — Base R26 Items 3–6: dark fire-falloff worn broken-edge walls with sooty lower courses, sand-coloured cracked walkway slabs and broken-stone near ledge, tall gold column shafts between painted upper/lower bands, raised metallic bronze fire bowls on `1.06 m` tripod stands, sun disc & gilded door surround, 4 pale streaming dust shafts from above, fine geometric cobwebs in lower corners & on chains.
- `a266e4b7` — **Trial 1** (one commit of its own): narrowed walkway from `1.60 m` to `1.12 m` (`x in [-0.56, +0.56]`) with `1.10 m` dark raised causeway side pier faces dropping into the pits (`world/layout.json` untouched).
- `8a80d441` — **Trial 2** (one commit of its own, `src/scenes/blockout.ts` only): keeps Area 6 entry door shut while walker crosses the bridge (`!m.keyTaken && !m.escapeActive && this.lastWalkerZ > -62.5`), rising as the walker approaches the far ledge so the walk passes through as before.

### Chasm Measurements (Item 2 — from `world/layout.json` and scene by code)
- Layout Area 5 (`world/layout.json`): hall width `5.50 m` (`x = -2.75 .. +2.75`), hall length `11.0 m` (`z = -65.0 .. -54.0`), walkway width `1.60 m` (`x = -0.80 .. +0.80`, thickness `0.40 m`, `z = -63.5 .. -56.0`), pits `1.95 m` wide each side, pit depth `12.0 m` (`y = -3.50 .. -15.50`).
- S06 native-size implication under `BRIDGE_FIT_R25_CAMERA` (`z = -53.30, y = -2.71, pitch = -1.00°, vfov = 39.5°`): at the near brink (`y_img = 0.84`, `z = -56.0`, half-frame width `1.723 m`), S06's walkway spans `x = [0.359, 0.640]` (`28.1%` of frame) whereas `1.60 m` spans `x = [0.268, 0.732]` (`46.4%`). S06 implies walkway width `~1.05–1.12 m` (Trial 1 sets `1.12 m`), pit width `~2.19 m` each side within the `5.50 m` hall, and visually bottomless black pit depth (`>= 6 m`, easily satisfied by the `12.0 m` shaft).

### New Pit Boxes Under `BRIDGE_FIT_R25_CAMERA`
- `Pit_L_clear`: `[0.29, 0.70, 0.33, 0.78]` (projects to open left chasm space `x ≈ -1.50 .. -1.80 m, y ≈ -4.2 .. -4.5 m, z ≈ -60 .. -62 m`, clear of blades, walls, ledge, and causeway).
- `Pit_R_clear`: `[0.67, 0.70, 0.71, 0.78]` (symmetric right chasm space `x ≈ +1.50 .. +1.80 m, y ≈ -4.2 .. -4.5 m, z ≈ -60 .. -62 m`).

### Box Measurements (CIELAB L* / C* / h°, S06 vs R26 Base vs Trial 1 vs Trial 2)
- `Whole frame`: S06 `30.4 / 20.4 / <L*20 36.4%` | R26 base `27.0 / 24.1 / 46.0%` | Trial 1 `25.9 / 23.4 / 48.5%` | Trial 2 `25.9 / 23.4 / 48.7%`
- `Wall_L_above`: S06 `37.1 / 23.1 / 57°` | R26 base `21.5 / 16.2 / 57°` | Trial 1 `21.5 / 16.2 / 57°` | Trial 2 `21.5 / 16.2 / 57°`
- `Wall_R_mid`: S06 `33.4 / 26.0 / 54°` | R26 base `17.3 / 17.3 / 55°` | Trial 1 `17.3 / 17.3 / 55°` | Trial 2 `17.3 / 17.3 / 55°`
- `Top_middle`: S06 `58.8 / 26.4 / 65°` | R26 base `68.2 / 24.2 / 80°` | Trial 1 `68.2 / 24.2 / 80°` | Trial 2 `68.2 / 24.2 / 80°`
- `Deck_near`: S06 `50.7 / 18.8 / 58°` | R26 base `43.6 / 26.7 / 67°` | Trial 1 `43.6 / 26.6 / 67°` | Trial 2 `43.6 / 26.6 / 67°`
- `Ledge_near`: S06 `35.8 / 13.7 / 53°` | R26 base `35.3 / 31.6 / 57°` | Trial 1 `35.3 / 31.6 / 57°` | Trial 2 `35.3 / 31.6 / 57°`
- `Pit_L_clear` (new): S06 `3.6 / 2.2` | R26 base `0.5 / 0.3` | Trial 1 `0.4 / 0.2` | Trial 2 `0.4 / 0.2`
- `Pit_R_clear` (new): S06 `4.6 / 2.4` | R26 base `0.7 / 0.4` | Trial 1 `0.6 / 0.3` | Trial 2 `0.6 / 0.3`
- `W_far_L`: S06 `48.1 / 41.6 / 57°` | R26 base `46.8 / 40.3 / 62°` | Trial 1 `46.8 / 40.3 / 62°` | Trial 2 `46.8 / 40.3 / 62°`
- `W_far_R`: S06 `48.1 / 43.5 / 58°` | R26 base `50.5 / 37.8 / 64°` | Trial 1 `50.5 / 37.8 / 64°` | Trial 2 `50.5 / 37.8 / 64°`

### Trial 2 Walk Rows & Cues Needed (untouched as ruled)
If Trial 2 is ruled in, the following rows in `src/walk/STATE-TABLE.md` / `src/walk/state-table.json` and cue list would need updating:
- Walk state row `bridge_far_ledge` (`[0, -3.5, -63.5]`): currently describes an "open doorway straight into key room (SP19)"; would update to note the far entry slab stays shut across the bridge crossing and rises on approach to the far ledge.
- Walk state row `keyroom_entry` (`[0, -3.5, -65.0]`): currently cites SP19 open entry; would update to note entry opens on approach from `bridge_far_ledge`.
- Audio/cue row: add a heavy stone/gold slab-rise cue triggered on approach to `bridge_far_ledge` (complementing existing bridge/keyroom cues `U03`, `U04`, `U05`, `U06`).

### Gates & Exit Codes
- `npm run walk` on Trial 1 (`a266e4b7`): **exit 0** (all route, set-back, door-seal, and 28 escape checks PASS).
- `npm run walk` on Trial 2 (`8a80d441`): **exit 0** (all checks PASS).
- `npx vitest run src/world/bridge/bridge.test.ts src/world/shared/softVfx.test.ts`: **exit 0** (`11/11` passed).
- `npm run typecheck`: **exit 0**.
- `npm run build`: **exit 0** (`dist/` code `b1bfc1d87e1e`).
- `npm test` on Trial 2 (`8a80d441`): **exit 1** — `76/77` test files (`550/551` tests) PASSED; the sole failure is `tools/still-fresh.test.mjs` (`gallery.look` after `gallery.look.clay`, 1 pixel diff out of the frame, unrelated to bridge; re-verified standalone on rebuilt `dist/`: exit `1`, same 1-pixel diff on `gallery.look`).

### Unit Budgets (`getBudgetStats()`, no cap raise needed)
- `rough`: `33,276` tris (`<= 35,000`), `34` draw calls (`<= 45`), `4.75 MB` textures (`<= 24 MB`), `4` lights.
- `preview`: `34,328` tris, `34` draw calls, `4.75 MB` textures, `4` lights.
- `film`: `34,816` tris, `34` draw calls, `18.25 MB` textures, `4` lights.

### Attached Stills (copies in `out/work/attach/`, sha256 of files in place under `out/work/stills/`)
- `out/work/stills/bridge.fit.r26.base.png` (`2720x1530`, without Trial 1/2): `d15602431a201ca7e9e050c8407384ac1866d79ace6a55a3b6559a5ca9833d08`
- `out/work/stills/bridge.test.r26.final.png` (`2720x1530`, test still): `c71f48841e5dd7dc99059cf590b03981de8cb6ddd05a89c6f9aa8db5fcf064c5`
- `out/work/stills/bridge.fit.r26.trial1.png` (`2720x1530`, Trial 1 narrowed causeway): `f9ae72bbcb062d6e9e3479aabb896f1a4e5fd4b583ea61cb2fb78ca0a34fd789`
- `out/work/stills/bridge.fit.r26.trial2.png` (`2720x1530`, Trial 1 + Trial 2 far door shut): `34477361597e83279407afaf019da4c2357fd67209c24a739081fd290edb6343`
- `out/work/stills/s06.beside.bridge.fit.r26.png` (`5440x1530`, unmarked side-by-side pair, S06 filling full height): `b01b164d2bd7e049df9470ad8bb2c587c0765f7e227c9dd30ae51fbe527f8bce`

### Plainly What Is Not Reached
- Trial 2's shut door uses `keyroom`'s existing stone entry slab (`keyroom_entry_door`) because Trial 2 may only touch `src/scenes/blockout.ts`; gilding and relief carving on the shut door slab itself (as a single gold relief slab like S06) is not reached without touching `src/world/keyroom/`.
- Side-wall mid-camera luminance (`Wall_L_above` L* `21.5` vs S06 `37.1`, `Wall_R_mid` L* `17.3` vs S06 `33.4`) fell slightly darker than S06 after darkening the courses and steepening fire falloff; `Ledge_near` chroma (`C* 31.6` vs S06 `13.7`) is still warmer/more saturated than S06's dusty stone.
- `tools/still-fresh.test.mjs` (`gallery.look` 1-pixel diff) exits `1` in this environment.
