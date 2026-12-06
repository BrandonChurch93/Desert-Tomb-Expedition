# Pillar Hall R5 — Track 2: Narrow Mirror/Frame & Far Solar Seal Art Port onto `main`

- **Branch:** `agent/pillars-r5-art-main` (branched off `origin/main` @ `7d39eb28`)
- **Separate from:** `agent/pillars-r5-portal` (`bb921fdb`, Track 1 escape bounds fix), `agent/pillars-r4-art` (`3abc1d17`), `agent/pillars-r4-portal-trial` (`93c70970`), and all earlier R1–R4 branches (preserved untouched).
- **References checked:** `kit/04-LOOK.md`, `config/showcase.json` (`walk.eyeHeightM: 1.65 m` -> Pillar Hall eye height `y = -3.5 + 1.65 = -1.85 m`), approved `S04` (`references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png`).

## Scope (Strict Narrow Port — Zero Other Lighting Edits)

Only the best R4 **mirror/frame** and **far solar seal** art were ported onto current `main`:

1. **Mirror/frame art (`src/world/pillars/materials.ts`, `geometry.ts`, `index.ts`):**
   - Added `pillars_burnished_mirror_rim` (`MeshStandardMaterial`, pale antique bronze-gold) and upgraded `pillars_polished_mirror_bronze` with a procedural 64×64 warm radial cream-to-gold `DataTexture` (`mirrorFaceTex`, properly disposed on `materials.dispose()`).
   - Replaced the bulky single-torus dark mirror head with the slimmer double-bevelled oval bronze frame (`TorusGeometry` outer bezel + inner lip + backing plate) and broad proud reflective oval face across all 4 mirror stands, preserving all positions, stems, scales, and `mirrorHeadPivots`.
2. **Far solar seal art (`src/world/pillars/materials.ts`, `geometry.ts`, `index.ts`, `src/world/mechanisms/mechanismLoader.ts`):**
   - Upgraded `buildSunSealHalfParts` to the sculpted 24-ray (12 rays per half, `1.68×` span) gilded solar medallion with domed central sun disc, inner collar ring, and alternating long/short tapered rays.
   - Added `pillars_seal_hit_glow` (`2.15×2.15 m` soft radial golden halo plane at `[0, -1.65, -52.88]`), gated so it is visible **only** when the solved beam hits the shut seal (`showBeam && farDoorOpenProgress < 0.05`).
   - Fixed `src/world/mechanisms/mechanismLoader.ts` lines 150 & 166 (`child.name.includes('seal')` removal) so mounting the hero double tomb door leaves (`hero_gilded_tomb_door_pillars_{left,right}`) no longer hides `pillars_sun_seal_left` / `pillars_sun_seal_right`. Both halves remain parented to `farDoorLeftPivot` / `farDoorRightPivot` and slide apart cleanly when the door opens.
3. **Preserved unsolved dark state & zero other lighting edits:**
   - All 5 hall lights, trough fires, floor, columns, cobwebs, camera, exposure, and Key Room jamb are untouched.
   - In the unsolved dark state (`beamActive: false, troughsLit: false`), `sunSealGold`, `burnishedMirrorRim`, and `polishedMirrorBronze` all have `emissiveIntensity === 0`, and `pillars_seal_hit_glow.visible === false` and `pillars_mirror_beams.visible === false`.
   - Added a regression test in `src/world/pillars/pillars.test.ts` verifying dark-state zero emissive, solved-state illumination, and door-open glow hiding.

## Verification & Performance

- `npm run typecheck`: **PASS**
- `npx vitest run src/world/pillars/pillars.test.ts src/world/mechanisms/mechanismLoader.test.ts src/world/pillarsTreasury/blenderAssets.test.ts src/scene/roomCulling.test.ts`: **48/48 PASS**
- `npm run walk`: **PASS** (full route + all 42 setback/escape checks)

### Unit & Live Scene Performance

| Metric | `origin/main` Baseline | `agent/pillars-r5-art-main` | Delta |
| --- | --- | --- | --- |
| Pillars unit lights | 5 | 5 | 0 |
| Pillars unit meshes (`rough / preview / film`) | 29 / 29 / 29 | 30 / 30 / 30 | +1 (`sealHitGlow`) |
| Pillars unit triangles (`rough / preview / film`) | — | 12,142 / 14,662 / 17,190 | well under budget |
| Live draw calls (`pillars.s04`, `rough`) | 929 | 937 | +8 |
| Live draw calls (walking height solved, `rough`) | 103 | 107 | +4 |
| Live draw calls (walking height unsolved dark, `rough`) | 100 | 102 | +2 |

## Side-by-Side Comparison (`S04` & Walking Height `y = -1.85 m`)

- **`pillars.s04` (`P04` camera, `y = -2.114 m`) vs. `S04`:** Baseline `origin/main` rendered all 4 mirrors as dark silhouettes and hid the far solar seal completely. Post-port, all 4 mirrors read as warm-cream reflective ovals in slimmer burnished bronze rims, and the 24-ray gilded solar medallion reads crisply dead-centre on the far double tomb door where the reflected beam terminates.
- **Player's actual walking height (`walk.eyeHeightM = 1.65 m` -> `y = -1.85 m`, solved):** Looking slightly more level down the nave than `P04`, the 24-ray solar medallion sits cleanly above the horizontal mirror beam with zero stand occlusion, and all 4 burnished mirror faces read clearly down the colonnade.
- **Player's actual walking height (`y = -1.85 m`, unsolved dark):** Verified both visually and via runtime material dump (`darkMaterialCheck`) that `sunSealGold`, `burnishedMirrorRim`, and `polishedMirrorBronze` stay at `emissiveIntensity = 0` and `pillars_seal_hit_glow.visible = false`. Mirror 1 under the roof shaft catches only natural physical light from the existing roof-hole point light.

## Unmarked Original Artifacts (Original Byte Lengths & SHA-256)

Archived on immutable proof branch `agent/pillars-r5-proof` (under `proofs/r5-art/`):

| File | Resolution / Tier | Bytes | File SHA-256 | Pixels SHA-256 |
| --- | --- | ---: | --- | --- |
| `baseline-pillars.s04-rough.png` | 1280×720 (`rough`) | 822,082 | `ecb809efd981b3a08859240a82e9fc654b15cf368acb17ee98f4a08eabf729dd` | `768a1801e7f5f3d91b92edfb322f3fb92e5e0a718b176f539cb6782eb9a01cb9` |
| `baseline-walker-solved-rough.png` | 1280×720 (`rough`) | 810,071 | `13745dfbb6c7caa53d48c6fbd291f9ed20c4a79dcdb9856eb6e8082d1e7a6ae9` | `82717540bf44a20836258e2cad18dde10d4f7ccdabd71a6005c6111854b3a11f` |
| `baseline-walker-unsolved-dark-rough.png` | 1280×720 (`rough`) | 659,721 | `0decd2035be9d871d01a961c68bb3898c8b4088c9409dac51c0866bc45b0ef28` | `14010bacce1e7253d256f0f170269fd4de77c87abd553b8421493ad30bb3d25a` |
| `r5art-pillars.s04-rough.png` | 1280×720 (`rough`) | 825,321 | `20410c8e94fd1e15a349c2da363cd75e32475094e099d1da48c47f0ee0e1c203` | `606b59568c04b24de2f8a91baf7f3e1a7577bf6ff4a8ec91e71ad23edec2b306` |
| `r5art-walker-solved-rough.png` | 1280×720 (`rough`) | 813,510 | `85d5547234d9bf735118df8e9ad219284c2c2df8682a49bad986350b6f55464f` | `4dba7d670c0657e173bca663fd7908dc1a4dca3960fd46a3f60a4bed229284fc` |
| `r5art-walker-unsolved-dark-rough.png` | 1280×720 (`rough`) | 662,655 | `0179feff507c5443aa8f681c7495765e89b6ae76e38680147a8d743db6e00014` | `1ecd25775d783a0f2b9f5fdfed922408311220d496216703059bdf703279f995` |
| `r5art-pillars.s04-film.png` | 2720×1530 (`film`, 16s) | 2,824,790 | `10e90430a7e506df00fd6b0fcf3710b4faae1085f8b599a909bdee451aec3993` | `e4e3a4399e0d5efecfd7da2101f29feb83295402d0a87410c0f813f90f95a990` |
| `r5art-walker-solved-film.png` | 2720×1530 (`film`, 16s) | 2,781,155 | `d7a91772eb2ba8b12da37911e7dbb04e69176fced4966b4f21bfb7026322d532` | `d759ee7cd74bb7c8a52714ea60b4a245839b9ff19b749faa1fc4c38ab687dd8a` |
| `r5art-walker-unsolved-dark-film.png` | 2720×1530 (`film`, 16s) | 2,236,109 | `0a8d684c6930119532704cc599c16c2d86f3a5f396881a3dae12284d64a9d2b8` | `4776b0dc376d48d7dcc8dca27a0cfe47fc7189ee1236806dcf8a3ffb663f2e62` |
