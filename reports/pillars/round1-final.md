# Hall of Pillars — Round 1 Dedicated Graphics Pass

- **Base commit**: `5fa7c86c` (descendant of `1a764b99` on `origin/main`)
- **Agent source branch**: `agent/pillars-quality-r1`
- **Immutable proof branches**:
  - `agent/pillars-quality-r1-proof-p1` (`ae9898e9`) — baseline `2720x1530` film stills + Pass 1 `1360x765` film still
  - `agent/pillars-quality-r1-proof-p2` (`35bfb8a`) — Pass 2 & Pass 3a `1360x765` film stills
  - `agent/pillars-quality-r1-proof` — complete final proof pack (baselines, intermediate passes, final `2720x1530` film stills, unmarked side-by-side comparisons, and `SHA256SUMS.txt`)
- **Approved reference**: `references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png` (`sha256: 0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999`)

## What Was Found & Changed

1. **Unoccluded Far Doorway, Gilded Double Door & Sun Seal (`src/scenes/blockout.ts`)**
   - Diagnosed why the far doorway, gilded double door, and sun seal were invisible in `pillars.s04`: `exterior_desert_horizon` (`desert_horizon.glb`) was mounted directly on `this.root` without room culling, and two triangles of its distant stratified mesa (`z = -45.0..-49.77, y = -4.58..+2.79`) sliced straight through Area 4.
   - Updated `BlockoutScene.applyRoomCulling` to hide `exterior_desert_horizon` once deep underground (`vis.zone === 'rooms'` and neither `camp`/`front` nor upper `ramp` `z > -22`), revealing the full monumental doorway frame, cavetto cornice, flanking braziers, `gilded_tomb_door.glb`, 24-ray sun seal, and converging mirror beams.

2. **Floor Flagstones, Sand Drifts & Debris (`public/assets/pillars_treasury/hall_pillars_{albedo,normal,orm}.png`, `src/world/pillars/{textures,materials,geometry}.ts`)**
   - Repainted the `hall_pillars` floor strip into desaturated, weathered dusty desert sandstone flagstones with recessed mortar joints, subtle dust film, and fine scattered dark grit/pebbles—eliminating the muddy blotches and bright side floor lanes.
   - Shrunk `pillars_sand_drifts` so they hug the plinths cleanly (removing the bright triangular wedges at the bottom corners) and scaled `pillars_floor_debris` down into fine dusty sandstone pebbles/chips.
   - Added a soft sunlit daylight floor pool (`pillars_daylight_floor_pool`) beside the near-right mirror base where the roof shaft meets the flagstones.

3. **Oil Trough Curbs, Doorway Frame & Trough Flames (`src/world/pillars/{geometry,materials,softFx,spec}.ts`)**
   - Switched the 23 m oil trough curbs and far doorway frame to world-scale UV boxes (`makeWorldUvBox`) with pale weathered buff sandstone (`carvedSandstone`), removing severe UV stretching and harmonizing curb stone with the flagstones.
   - Refined the trough flame shader (`softFx.ts`) into distinct, flickering multi-tongue plumes with bright white-gold cores and warm amber tips, and adjusted the two far trough lights (`z = -50.2`) to wash the far doorway gently without brightening the floor lanes.

4. **Columns, Side Walls, Roof Opening & Mirrors (`hall_pillars_*`, `src/world/pillars/{geometry,materials,index}.ts`)**
   - Reworked the `hall_pillars` column strip into hammered antique weathered brass-gold (moderate roughness/metalness, softened crack lines, muted lapis/carnelian/malachite mineral bands) and deepened charcoal fire-soot plumes on the desaturated side walls.
   - Added a sunlit desert sky breakthrough plane (`pillars_roof_sky_opening`, switches to night sky during escape) inside the ragged roof hole and toned down dust mote size/opacity (`pillars_dust_mote`).
   - Upgraded the 4 mirror stands to readable patinated sage-green bronze (`patinatedBronze`) with burnished gold-bronze oval bezels (`burnishedMirrorRim`) and soft radial luminous faces (`polishedMirrorBronze`), paired with slimmer, atmospheric converging mirror beams (`pillars_mirror_beams`).
   - Added a sculpted 24-ray gilded solar medallion (`pillars_solar_medallion_left/right`) mounted 5 cm proud of `gilded_tomb_door.glb` on the sliding door pivots with balanced metallic gold shading and a centered sunlit hit halo (`pillars_seal_hit_glow`).

## Scope & Preservation Checks

- Preserved existing route, ordered cues, gameplay fire source, floor collision, and `world/layout.json` bounds.
- Zero edits to global post/exposure, gallery, burial, key room, hands, or shared `gilded_tomb_door.glb`.
- `npm run typecheck`: PASS (`0` errors).
- `npm run walk`: PASS (full route + all setbacks + escape checks).
- Focused unit tests (`pillars.test.ts`, `blenderAssets.test.ts`, `mechanismLoader.test.ts`, `roomCulling.test.ts`, `horizonLoader.test.ts`): `48/48` PASS (`lights.length === 5`, `drawCalls <= 35`).
- All originals, baseline renders, and intermediate passes preserved untouched in `out/work/`.

## Final Verified Stills (`2720x1530`, `film`, `code a4f3ca1edadf`)

| File | Description | SHA-256 |
| --- | --- | --- |
| `pillars-r1-baseline-s04-film.png` | `5fa7c86c` baseline (`pillars.s04`) | `b263ede411c7a4d5356f530b6c935381cd1bf135ac04c3ab0f1a6bb104054f51` |
| `pillars-r1-baseline-regular-film.png` | `5fa7c86c` baseline (`corridors.pillars`) | `d71789c56d6be7c851266ff01bd815bc651e7db7ba90207b27314fef030ea0aa` |
| `pillars-r1-final-s04-film.png` | Final (`pillars.s04`) | `c512641779f332b9e6ebb5033f113bce75536b5e93e540bfb88445195b4837eb` |
| `pillars-r1-final-regular-film.png` | Final (`corridors.pillars`, unmodified regular camera) | `de292e33bea647e08660c7ab720c40457e0d5dfdb3251b4419b9da2fd44e4fe8` |
| `pillars-r1-compare-s04-unmarked.png` | Unmarked 3-up: S04 \| Baseline \| Final | `5cbe18a6ee7fef08d194fbfc1bc001a0eba3aa20dd21015565868cbcad93295f` |
| `pillars-r1-compare-regular-unmarked.png` | Unmarked 2-up: Regular Baseline \| Final | `d2e07d26f4e78f69314e1b6cf9fc4bac3ba973f7cf2c2ea967be8dafb08078c2` |
| `pillars-r1-detail-far-unmarked.png` | Unmarked 1:1 center-far crop: Baseline \| Final | `72177cc5b44cc358b8f42066ff05c1abb7bca1d6bf739d2e72266ea4fa972367` |
