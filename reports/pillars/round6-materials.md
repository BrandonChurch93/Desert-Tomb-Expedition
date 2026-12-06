# Hall of Pillars — Round 6 Material Experiments (One Change at a Time)

**Branch:** `agent/pillars-r6-materials` (branched cleanly off `agent/pillars-r6-perf` @ `197ad2d9`; kept completely separate from R6 performance recovery)  
**Commits:**
- **Step 1 (Mirrors ONLY):** `4ea3c8c6` — polished antique speculum bronze + gently convex oval face + state-triggered `128×128` Hall of Pillars `CubeCamera` room reflection (zero self-lit white lamp; zero extra steady-state draw calls)
- **Step 2 (Far Solar Seal ONLY):** `f1eb0a85` — sculpted hammered gold (`metalness 0.94, roughness 0.20, bumpScale 0.045`) connected to the existing Hall of Pillars `CubeCamera` `envMap`, solved emissive dialled back from `0.95` to `0.38` (`+0.04` pulse) with softer `sealHitGlow` (`0.42`)

---

## Real Player-Height Route Under Actual Carried Torch (`rough` 1280×720, `y = -1.85 m`)

All captures use the real walking eye height (`walk.eyeHeightM = 1.65 m` above `-3.5 m` floor -> `y = -1.85 m`) and the actual carried torch (`eng.blockout.carriedLight`, `intensity = 3.2` at `[eyeX - 0.28, eyeY - 0.15, eyeZ - 0.55]`), with 1 warmup frame before steady-state draw measurement.

| Pose (`rough` 1280×720) | Steady-State Draw Calls (Step 0 -> Step 1 -> Step 2) | Visual Result |
|---|---:|---|
| `entry-solved-torch` (`z = -27.5`) | `99` -> `99` -> `99` | Mirrors shift from bright white ovals to reflective bronze catching the fire troughs & columns; far solar seal gleams warmly without blowing out. |
| `entry-dark-torch` (`z = -27.5`) | `95` -> `95` -> `95` | Zero emissive on mirrors and seal; bronze mirrors reflect the dark hall & carried torchlight cleanly. |
| `mirror1-solved-torch` (`z = -30.2`) | `93` -> `93` -> `93` | Eliminates the flat self-lit white oval (`emissive 1.18, metalness 0.22`); displays gleaming metallic bronze reflecting the painted columns and oil fire. |
| `mirror1-moveB-solved-torch` (`z = -31.1`) | `56` -> `56` -> `56` | Moving along the walking route visibly shifts the reflected Hall of Pillars interior and carried-torch specular across the convex bronze oval. |
| `mirror1-dark-torch` (`z = -30.2`) | `89` -> `89` -> `89` | Eliminates flat matte peach/orange plastic look under the torch; dark bronze reflects painted columns, vaulted shadows, and warm torch specular. |
| `seal-solved-torch` (`z = -47.2`) | `63` -> `63` -> `63` | Step 1 leaves seal bit-for-bit identical (`8975be3a...`); Step 2 turns the flat yellow-white sticker into sculpted 24-ray hammered gold catching both beam warmth and torch specular. |
| `seal-dark-torch` (`z = -47.2`) | `59` -> `59` -> `59` | Step 1 leaves seal bit-for-bit identical (`b1767f57...`); Step 2 brings out hammered-gold reflections along all 24 dark rays under the carried torch (`emissiveIntensity === 0`). |

---

## Comparison Against Approved `S04`

- **Reference:** `references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png`
- **Fitted shot (`pillars.s04`, `rough` 1280×720):** `out/work/r6-mat/step2-pillars.s04-rough.png` (`828,514` bytes, SHA-256 `dbc215094cedb5e37f83e17d647b094e56d5267f1cf30b7fa0893aa785025d5c`).
- All four upright bronze mirrors read as physical reflective bronze integrated into the firelit hall (no self-lit white lamp ovals), the 24-ray far solar seal anchors the aligned sun beam in warm hammered gold, and all retained invariants (dark-start state, sliding far-door halves, portal/room culling checks, key-room jamb, and `budgets.rough <= 100` draws) hold.

---

## Verification

- `npm run typecheck`: PASS
- `npx vitest run src/world/pillars/pillars.test.ts`: **6/6 PASS** (verifies metallic bronze `metalness >= 0.9`, `roughness <= 0.12`, `pillars_mirror_env_camera`, `emissiveIntensity === 0` dark, `<= 0.1` solved on mirrors, `0.3 < emissive < 0.6` solved on hammered-gold seal, `sealGlow` hidden when door opens)
- `npm run walk`: **42/42 PASS** (full forward + escape route, all set-backs, doorway checks, and escape speed checks)

---

## Original Unmarked Image Receipts (Measured at Original Paths under `out/work/r6-mat/`)

### Step 0 Baseline (`197ad2d9`, pre-material change)
- `out/work/r6-mat/step0-entry-solved-torch-rough.png`: `812,492` bytes, SHA-256 `a7b6c741dd41b0744fed0c35e92f387fca60724c223a48d251681285607c4b8f`
- `out/work/r6-mat/step0-entry-dark-torch-rough.png`: `647,006` bytes, SHA-256 `bb5ebbd1433adcc6a8582c68cbe9e8e76d21ea902c6820d88c40091e82cbd922`
- `out/work/r6-mat/step0-mirror1-solved-torch-rough.png`: `813,017` bytes, SHA-256 `151aade8769b88acbd2f9f7081d8ffce1ad1fe8dce482d69310a210d85d277ea`
- `out/work/r6-mat/step0-mirror1-moveB-solved-torch-rough.png`: `848,799` bytes, SHA-256 `d7ce0d7127680948fa778a69e5330a0c33f2e03ff0f2d76d6f5afdeef9e44188`
- `out/work/r6-mat/step0-mirror1-dark-torch-rough.png`: `704,925` bytes, SHA-256 `5f5e96634447c6e25dd8b88dbe70a3397321907d8a14b6539504d956c4b52585`
- `out/work/r6-mat/step0-seal-solved-torch-rough.png`: `633,374` bytes, SHA-256 `8975be3a741ad852e6be5a1e72ffee4ab1bb06ba9195c1dd1adf8f26b08feb11`
- `out/work/r6-mat/step0-seal-dark-torch-rough.png`: `544,640` bytes, SHA-256 `b1767f57876aa6b6b35c2b10c790bddd9a8426eeef738ef7e405aaf6343dcdcf`

### Step 1 (`4ea3c8c6`, Mirrors ONLY — bronze + live room `CubeCamera` envMap)
- `out/work/r6-mat/step1-entry-solved-torch-rough.png`: `816,854` bytes, SHA-256 `3d2dd77a16f0ca583c92e303831d1a6fc195a4d69522a33694e24a66b8be4d95`
- `out/work/r6-mat/step1-entry-dark-torch-rough.png`: `656,784` bytes, SHA-256 `70d8e09d987ab803aebe1349f19d949c432151d3ddbba033fa7187326d65f9c0`
- `out/work/r6-mat/step1-mirror1-solved-torch-rough.png`: `820,160` bytes, SHA-256 `9c2d3db6a96566d3406c1ed2b3e648f97b476b2f7ad2db0b60ba0d3e6a3cd8e9`
- `out/work/r6-mat/step1-mirror1-moveB-solved-torch-rough.png`: `854,722` bytes, SHA-256 `a570e632f3dc576c0ecbbe13c3f386b4ff747ec3004f466e56f1a20f55ee4a49`
- `out/work/r6-mat/step1-mirror1-dark-torch-rough.png`: `729,210` bytes, SHA-256 `44ba9c8116ba06d5e440b687d1aa959906b02045e6170dfa09c63f8a7f57bbc5`
- `out/work/r6-mat/step1-seal-solved-torch-rough.png`: `633,374` bytes, SHA-256 `8975be3a741ad852e6be5a1e72ffee4ab1bb06ba9195c1dd1adf8f26b08feb11` (bit-for-bit identical to Step 0)
- `out/work/r6-mat/step1-seal-dark-torch-rough.png`: `544,640` bytes, SHA-256 `b1767f57876aa6b6b35c2b10c790bddd9a8426eeef738ef7e405aaf6343dcdcf` (bit-for-bit identical to Step 0)

### Step 2 (`f1eb0a85`, Far Solar Seal ONLY — hammered gold + room `envMap` + restrained beam warmth)
- `out/work/r6-mat/step2-entry-solved-torch-rough.png`: `816,576` bytes, SHA-256 `dfd0460565a747e4b4d5ebde1ad75567f005a0e5281d883d020cdcadfdb1fe5b`
- `out/work/r6-mat/step2-entry-dark-torch-rough.png`: `657,532` bytes, SHA-256 `403f622ae3a46ac3414714c57b4a2b9f25588ac36ee0580f2053123d01d2ae07`
- `out/work/r6-mat/step2-mirror1-solved-torch-rough.png`: `820,882` bytes, SHA-256 `e690fa882b9efd9a6b63facf80a85358b1dec71ea49ee1fa7dbfade918d05a57`
- `out/work/r6-mat/step2-mirror1-moveB-solved-torch-rough.png`: `854,736` bytes, SHA-256 `8388bc97266aa6adcc1d3f6257a2e1efb1d3ede627f981f31c0b9f95c78fff1c`
- `out/work/r6-mat/step2-mirror1-dark-torch-rough.png`: `731,568` bytes, SHA-256 `5f76a0eab4c4c3cc30d56cd3ac53a7490099e79cf6adcb50f6288190e8281711`
- `out/work/r6-mat/step2-seal-solved-torch-rough.png`: `648,997` bytes, SHA-256 `7346d8d481a145a7891da9b281d38f781692d3f59eef9293822267ca4e6e8654`
- `out/work/r6-mat/step2-seal-dark-torch-rough.png`: `557,582` bytes, SHA-256 `17f0e0cd429fc1ceb428b9e52bcf9a8ca2d2c1e381595358d253ea2fb47abb8f`
- `out/work/r6-mat/step2-pillars.s04-rough.png`: `828,514` bytes, SHA-256 `dbc215094cedb5e37f83e17d647b094e56d5267f1cf30b7fa0893aa785025d5c`
