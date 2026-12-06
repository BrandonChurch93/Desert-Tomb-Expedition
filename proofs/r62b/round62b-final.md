# Gallery R62B — Coexistence of Repaired Right Sand Edge (R61B) and Distance-Detail Saving (R59B) on Current `main`

Timestamp: 2026-12-06 08:42 AM MT (within 120-minute window ending 10:22 AM MT)
Verdict: **YES — the candidate genuinely improves the moving hall.** On the real current hall (`origin/main`), the repaired right sand edge (R61B) and the proven R59B distance-detail saving coexist cleanly with zero lit-figure tears, zero seams, zero film-tier regressions, `+0` draw calls, and a **-40.5% triangle reduction** (`-461,428` tris in standing playable, `-375,661` tris looking down the torchlit mid-hall) on ordinary playable (`rough`).

## Immutable Revisions

- **Config A (`A_main_untouched`)**: `origin/main` @ `f83ab78e88798d1fe2c2da91823df4094b1f1d82` (untouched current hall)
- **Config B (`B_r61b_near_only`)**: `agent/gallery-r62b-coexist~1` @ `727f6c751afe1ba2d38b46f173dd496939cfada2` (current `main` + R61B near-foot & local Right 1 sand subdivision only; no distance king LOD)
- **Config C (`C_r61b_plus_r59b_dist`)**: `agent/gallery-r62b-coexist` @ `617803250ce8fe5261ab5e5005d0ffd35092c3e5` (Config B + only the proven R59B distance treatment: `kings/roughLod.ts`, `kings/roughLod.test.ts`, `kings/loader.ts`, `gallery/index.ts` `updateRoughLod`)
- **Proofs branch**: `agent/gallery-r62b-proofs` (report, Config C originals, unmarked A/B/C comparisons, 1:1 torchlit crops, 6-frame motion strip, silent walk MP4, `MANIFEST.sha256`)
- Historical branches `R55B`–`R61B` and their proofs are preserved untouched. No edits to lighting, statues, camera, or room were added to mask any defect.

## Reference Verification (Already Supplied Originals)

- `LOOK` (`references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`): `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`
- `S08` (`references/approved/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png`): `52c5393d00997e1df23b66484790e74402c8ab1b3ca3eeb3439ec668a621d4ea`
- `04-LOOK.md` (`kit/04-LOOK.md`): `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`

## Like-for-Like Setup

All three configurations (A, B, C) were captured on the identical scene route (`gallery.look`), fixed clock (`time = 120`), identical resolution (`1280x720` stills; `960x540 @ 18 fps` silent walk), identical tiers (`rough` ordinary playable, `film` 16-sample standing look, plus live `rough -> film -> rough` tier switch), and identical cameras (`gallery_look_rough`, `gallery_look_film`, `entry_walk`, `doorway_turn`, `passing_right`, `side_right`, `passing_left`, `reverse_lookback`, `torchlit_figures_mid`).

## Matched Resource Counts & Offline Capture Timings (Separate from Pictures)

Note: `offlineDrawMs` is offline headless SwiftShader/Chromium capture time, **NOT a playable frame rate**.

| View (1280x720) | A: `main` tris / calls / offlineDrawMs | B: `R61B near` tris / calls / offlineDrawMs | C: `R61B+R59B` tris / calls / offlineDrawMs | C vs A tris delta |
| --- | --- | --- | --- | --- |
| `gallery_look_rough` (cold compile) | `1,138,724` / `251` / `30,706.2 ms` | `1,139,766` / `251` / `27,866.2 ms` | `677,296` / `251` / `28,127.7 ms` | **`-461,428` (`-40.5%`)** |
| `entry_walk` | `1,133,614` / `250` / `2,683.1 ms` | `1,134,656` / `250` / `2,759.3 ms` | `672,186` / `250` / `2,482.8 ms` | **`-461,428` (`-40.7%`)** |
| `doorway_turn` | `1,139,774` / `254` / `2,745.4 ms` | `1,140,816` / `254` / `2,702.8 ms` | `678,346` / `254` / `2,519.4 ms` | **`-461,428` (`-40.5%`)** |
| `torchlit_figures_mid` | `966,334` / `223` / `2,472.1 ms` | `967,376` / `223` / `2,451.0 ms` | `590,673` / `223` / `2,356.9 ms` | **`-375,661` (`-38.9%`)** |
| `side_right` | `487,678` / `75` / `2,165.8 ms` | `488,720` / `75` / `2,152.2 ms` | `401,979` / `75` / `1,972.4 ms` | **`-85,699` (`-17.6%`)** |
| `passing_right` | `323,580` / `63` / `2,038.9 ms` | `324,622` / `63` / `1,949.0 ms` | `324,622` / `63` / `1,890.3 ms` | `+1,042` (`+0.32%`, near only) |
| `passing_left` | `258,560` / `67` / `1,951.8 ms` | `259,602` / `67` / `1,920.3 ms` | `259,602` / `67` / `1,869.9 ms` | `+1,042` (`+0.40%`, near only) |
| `reverse_lookback` | `360,103` / `154` / `3,621.1 ms` | `361,145` / `154` / `3,235.4 ms` | `361,145` / `154` / `3,377.1 ms` | `+1,042` (`+0.29%`, near only) |
| `gallery_look_film` (16-sample) | `1,138,724` / `251` / `79,192.2 ms` | `1,138,724` / `251` / `77,826.4 ms` | `1,138,724` / `251` / `79,988.8 ms` | **`0` (`0.0%`, untouched)** |

- Draw calls delta across all 9 views: **`+0` draw calls** everywhere.
- Native-speed silent walk (`960x540 @ 18 fps`, 90 frames = 5.0 s, 0 audio streams) on Config C: triangles `min = 123,774`, `median = 401,530`, `max = 678,346`; offline capture `offlineDrawMs` median `1,308.2 ms`, mean `1,334.7 ms`, P95 `1,829.6 ms` (offline capture timing, not playable frame rate).
- Live tier switch (`rough -> film -> rough`, 1280x720) on Config C: `677,296` -> `1,138,724` -> `677,296` tris (`251` calls throughout); round-trip pixel diff `mean = 0.0000`, `max = 0.0`; switched film vs `origin/main` film `mean = 0.0000`.

## Visual, Torchlit-Figure & Motion Inspection

- **Near bases (entry, passing right, passing left, reverse lookback)**: Config B and Config C both repair Right 1's sharp downward V and knife-edge CAD seam on `origin/main` with zero lump, shelf, or seam, and **C vs B** is pixel-identical on all near-base views (`0.000%` pixels > 5, mean diff `0.0012..0.0022`).
- **Torchlit figures (`gallery_look_rough`, `doorway_turn`, `torchlit_figures_mid`, and 1:1 zoomed crops)**: zero lit-figure tears, zero seams, zero holes, zero missing crowns/staffs/limbs. **C vs B** mean abs RGB diff is `0.0137` (`0.085%` px > 5) in `torchlit_figures_mid`, `0.0186` (`0.090%` px > 5) in `gallery_look_rough`, and `0.0252` (`0.124%` px > 5) in `doorway_turn` — purely 1-pixel edge-rasterization rounding on far distant Bay 5+ silhouettes while all near and mid torchlit figures (Left/Right 1–4, including leaning King 3) remain crisp and intact.
- **Standing film vs ordinary playable vs `LOOK`/`S08`**: standing film is bit-for-bit unchanged (`0.0000` diff vs `origin/main`), and ordinary playable preserves the warm 6-torch mood and contact darkness of `LOOK`/`S08` while cutting `40.5%` of triangles.
- **Native-speed walk (`r62b_coexist_walk_silent.mp4`)**: turning from the bright doorway, passing Right 1's repaired sand foot, looking down the torchlit hall, crossing to Left 1, and turning back to the bright doorway shows no V, no lump/shelf/seam, no lit-figure tear, and no visible LOD pop.
- **Tests**: `npm run typecheck` PASS; `npx vitest run src/world/gallery/` 14/14 files, 72/72 tests PASS.

## Proof Paths & SHA-256 Hashes (`agent/gallery-r62b-proofs`)

- `proofs/r62b/comparisons/compare_A_B_C_near_bases.png` (`1,403,946` B): `b78970458fcb0a546ce0c264fbf108f1b6c4883e5f1361102ea48d86c9f63b08`
- `proofs/r62b/comparisons/compare_A_B_C_hall_and_doorway.png` (`1,242,192` B): `61f52a0a8025ff0d3b1d23ab77eb1d27304e99464efb3b97e790d8471a69e177`
- `proofs/r62b/comparisons/compare_standing_playable_film_LOOK_S08.png` (`1,514,644` B): `7b5f16f8c05c0c8de48ecfcd249a2164eb774d3dd444ac74f69c6456c124cc77`
- `proofs/r62b/inspect/crop_gallery_look_rough.png` (`231,474` B): `3e6b2c8dfdd51e5222f9b2863cc356c2fde1596270a8ec75d0dc1cd9e87492f3`
- `proofs/r62b/inspect/crop_torchlit_figures_mid.png` (`293,286` B): `b8aa5ffd5bac22342e9a5a60c06b0ff9db74485ae600adb49ce2e4f19d70fe53`
- `proofs/r62b/motion/r62b_walk_6frame_strip.png` (`1,176,411` B): `54f7bbcc522da8fa2c945e31b4adf2fb46874e25a3827c511808174a44c7ee83`
- `proofs/r62b/motion/r62b_coexist_walk_silent.mp4` (`2,253,795` B): `ac88aa89f9cc70aba2d9dfc7de25e5408aeae0df9b77d177499528e4e73e46ec`
- `proofs/r62b/originals_C/gallery_look_rough.png` (`1,461,427` B): `4fb3175384bf362849f83e2a5a3e81fcc1e7eb506e038f4c1cec3810ae32d4cd`
- `proofs/r62b/originals_C/gallery_look_film.png` (`1,389,501` B): `4ffe2f6356219014fbfa4ed572147e618909901ffd17223ac24fa5a4d89b4545`
- `proofs/r62b/originals_C/entry_walk.png` (`1,282,572` B): `fa02dedddcc132fd5560dab0ddda3920dde0d4025b4718e3fb049ca56a0b1684`
- `proofs/r62b/originals_C/doorway_turn.png` (`1,403,881` B): `48128d901ee0e52981bc143a4f7e7009e105a7a0179e3a63f777238a80fd737c`
- `proofs/r62b/originals_C/passing_right.png` (`1,559,549` B): `4d4f05744c81a880a11c10d403f61e064c80662546b6c1a7d89e4c8da6b178ed`
- `proofs/r62b/originals_C/side_right.png` (`1,654,896` B): `9cfe5699cee415c95f0924efdddbcd1b34d561e20b37e19de9833642af16d4f1`
- `proofs/r62b/originals_C/passing_left.png` (`1,587,029` B): `ffde04cb9da1651b947ee059f4737ebf21cd78951babb1a5230369a98efba695`
- `proofs/r62b/originals_C/reverse_lookback.png` (`1,029,839` B): `84adb9f4e2abfad80f786dbce781d463a49686fa43c6ebfdc90a53e69c8339d8`
- `proofs/r62b/originals_C/torchlit_figures_mid.png` (`1,352,200` B): `963a7203a44141ff87e7072a2f78d8b923da3c51407fc01860492b9644970898`
