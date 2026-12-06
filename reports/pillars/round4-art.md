# Hall of Pillars — Round 4 Trial (b): Art Polish in Existing Hall Light

**Branch:** `agent/pillars-r4-art` (branched off preserved `agent/pillars-r3` @ `4882ae1e`; kept strictly unbundled from Trial (a) `agent/pillars-r4-portal-trial` @ `93c70970`)  
**Scope:** `src/world/pillars/{spec.ts,materials.ts,geometry.ts,index.ts}` only. No changes to camera, exposure, shared sun/sky, solved mirror orientations (`initialYawDeg`), mirror puzzle behavior, culling controls, doorway geometry, other rooms, or `main`.

## Isolated Visual Treatments (Toward Original S04 & `kit/04-LOOK.md`)

1. **Reflected Mirror Face, Slimmer Bronze-Gold Frame & Daylight Floor Pool**
   - Preserved all four solved mirror orientations (`PILLARS_MIRRORS` yaw/positions) and `mirrorHeadPivots` puzzle behavior.
   - Replaced the thick single torus bezel (`0.044*sc`) with a slimmer double-bevelled antique bronze-gold oval frame (`0.312*sc / 0.026*sc` outer + `0.286*sc / 0.014*sc` inner lip) and seated the reflective face (`CylinderGeometry`, `0.278..0.286*sc`) proud at `z = +0.012` with a radial cream-to-gold `mirrorFaceTex` (`polishedMirrorBronze`, `emissiveIntensity: 1.18` when `showBeam`, `0.0` when unlit) and warm-catching `burnishedMirrorRim` (`0.34` when `showBeam`, `0.0` when unlit).
   - Repositioned and layered `pillars_daylight_floor_pool` (`[0.72, -30.55]` primary `1.56×0.94` + bright core `0.92×0.54`, plus mid-hall splashes `[0.62, -35.8]` and `[-0.10, -39.4]`) so the sun shaft visibly pools beside and in front of the near-right mirror base.

2. **Warm Trough Fire Masses & Charred Oil Bed**
   - Raised bay-clustered flame counts (`flameCountPerSide`: `36 / 44 / 54` across `rough / preview / film`), seated plumes at `y = -2.64`, expanded plume cards (`flameCore`: `0.42×0.86`, `flameOuter`: `0.62×1.18`), and tuned golden-amber core / rich orange outer hues (`0xfff8dc -> 0xffd060 -> 0xe66e14` and `0xffc852 -> 0xe4620e -> 0x7c2404`) while preserving dark pauses beside every column plinth and cleanly respecting the right-side Treasury doorway (`corridors.pillars`).
   - Added a restrained deep-ember sheen to `darkOilBed` (`emissive: 0x8c2a04`, `emissiveIntensity: 0.14` when lit, `0.0` when unlit) after Pass 1 caught an overly bright orange strip (`0.62`) in the walker view.

3. **Bolder Far-Door Sun-Seal Goal**
   - Scaled the split 24-ray gilded solar medallion (`medallionLeftGeom` / `medallionRightGeom`) from `1.38` to `1.82` and enlarged `sealHitGlow` from `1.45×1.45` to `2.15×2.15` (`sunSealGold.emissiveIntensity`: `0.92 ± 0.06` when `showBeam`, `0.0` when unlit), preserving clean splitting with the sliding door leaves.

4. **Central Hall Floor Contact, Grit & Gossamer Cobwebs**
   - Added continuous low irregular sand-drift banks hugging both trough curbs (`x = ±2.15`, respecting the Treasury doorway gap) and subtle sand rings around the four mirror pedestals (`pillars_sand_drifts`).
   - Increased scattered stone grit & flat sandstone chips (`debrisCount`: `160 / 210 / 260`), weighted toward the foreground (`45%`) and curb seams (`33%`), batched directly into `pillars_carved_stonework` (**0 extra draw calls**).
   - Replaced flat translucent cobweb quads with a procedural radial-strand `cobwebTex` (`64×64` `DataTexture`, disposed in `materials.dispose()`) spanning the lower column-to-curb corners.

## Verified Unit Budgets & Checks

| Tier | Meshes (Draw Calls) | Triangles | Lights | Budget (`<= 35` calls, `<= 35,000` tris) |
| --- | ---: | ---: | ---: | --- |
| `rough` | 33 | 16,976 | 5 | PASS |
| `preview` | 33 | 20,912 | 5 | PASS |
| `film` | 33 | 24,920 | 5 | PASS |

- `npm run typecheck`: PASS
- `npx vitest run src/world/pillars/pillars.test.ts`: 5/5 PASS (determinism, rough/preview/film budgets, `world/layout.json` bounds, stand-in tags, SP5/SP17 controls & `dispose()`)
- `npx vitest run src/scene/roomCulling.test.ts`: 29/29 PASS
- `npm run walk`: PASS (full route `escape_canyon_mouth`, all 42 setback & escape checks)

## Unmarked Verification Captures (Archived on `agent/pillars-r4-proof`)

| View & Tier | Resolution | Samples | Bytes | File SHA-256 |
| --- | --- | ---: | ---: | --- |
| `pillars.s04` (`film`) | `2720×1530` | 16 | 3,878,682 | `20143f3a50bef4a4907b6c8ee31d96b4ce3ac1a6355cfbbcb58a3ea77a040493` |
| `corridors.pillars` (`film`) | `2720×1530` | 16 | 3,413,353 | `ca3b3b618989dd6db214fc2bbfc7de3cfd68e4b5a6804874413122114c9a344c` |
| `pillars.s04` (`rough`) | `1280×720` | 1 | 1,156,782 | `1eb1bff52fb4de8f74c5a48a2ad2ab60a8436da81144ff2ad8a47d8ec36645ce` |
| `corridors.pillars` (`rough`) | `1280×720` | 1 | 1,018,484 | `afc6b1a7f1fe1b112910151473a860bac8b58e60f6da7802a88cbc12360a0c1a` |
| `walker-hall` (`rough`, `t=2.0s`, unlit/unsolved) | `1280×720` | 1 | 1,115,569 | `1e34c262a678042b91ad07f45edc61e32447e86da661c518bb14cdb1fd6a1fd4` |
| `walker-hall-motion` (`rough`, `t=4.6s`, flicker) | `1280×720` | 1 | 1,114,821 | `68eb2e9581441fc6811894305160aeff401c7ace526acebe7f537b46784e780e` |
