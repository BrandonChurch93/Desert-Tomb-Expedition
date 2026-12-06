Round 43B Architecture Landing Manifest (text-only, exact safe subset for `main`; `20:27 PM MST`).

- Source branch & commit: `agent/gallery-weathering-r20` at `66d24a74` (with `src/world/gallery/kings/surface.ts` and `src/world/gallery/kings/surface.test.ts` reverted to pre-trial `9c740e59`, all 10 tests passing; architecture & maps unchanged from `41413412`).
- Excluded from landing (per ruling): both kings' tuning files (`src/world/gallery/kings/surface.ts`, `src/world/gallery/kings/surface.test.ts`), `src/world/gallery/kings/loader.ts`, `src/world/gallery/kings/spec.ts`, `src/world/gallery/polish.ts`, all Blender scripts (`pipeline/blender/`), `kit/CLOCK.json`, `kit/PROGRESS.md`, `out/status/status.txt`, and `reports/`.
- Loader code required: `src/world/gallery/architecture/loader.ts` (7 insertions, 20 deletions vs `origin/main`: removes the 0.52 m inward `sandLipT` vertex slide in `applySandEdgeFeather`, widens the smooth vertical feather ramp to `0.004..0.115 m` so sand blends seamlessly into flagstones without a hard brightness step, and removes the old `plinth` `inpaintUv1Rect` patch). Note: this diff merges cleanly with light's `loader.ts` changes (verified via clean `ort` merge with `091461c5`).
- Recipe & light settings used for the 43B join still (`gallery_look_r43b_final_join_41413412_091461c5.png`):
  - Command: `node tools/still.mjs --view gallery.look --tier film` (2720x1530, 16 samples)
  - Light branch joined: `origin/agent/gallery-lighting-r20` at `091461c5` (default `gallery.look` state: 6 torches lit on pillars 2, 3, 4 on both sides; no exposure override; own branch `41413412` + light `091461c5`).
  - Geometry & map generators (git-ignored under `out/work/`): `r43b_geom.py` (`beam.glb`, `floor.glb`, `sand.glb`, `plinth.glb`), `r42b_geom.py` (`pillar.glb`), `r43b_maps.py` (`pillar_*`, `beam_*`, `floor_*`, `sand_*`, `plinth_*`, `plinth_broken_*`, `wall_side_albedo.png`).

Safe subset for `main` (43 files, 26,513,743 bytes / 25.29 MiB; paths, byte sizes, and in-place SHA-256 from repo tree at `66d24a74`):
- `public/assets/gallery/architecture/beam.glb` | 239544 | `0e1dd4917d84d29e2e19bb7ffa8d70d6a996fb6337914f13afa6348df774391c`
- `public/assets/gallery/architecture/ceiling_crack.glb` | 12676 | `628e0dc15cda19414d248b301d43d7a06ba5c93c5e6519b6b6fc537956771371`
- `public/assets/gallery/architecture/cobweb.glb` | 4276 | `684f7983d1f55da203e2a4d5df6cb19cc03ffd921c455c3818673e6c41fcf45e`
- `public/assets/gallery/architecture/floor.glb` | 2411228 | `016de29ce491556ee1d5d40e1dbdff40e536c37014b6b4f23e9d7fa6458f5e9b`
- `public/assets/gallery/architecture/lightmaps/lightmaps.json` | 6703 | `046b276d47a1bbf7b5dd3019eb98e393d9567e2f2e6fa6227d1cb6b56dbbf61f`
- `public/assets/gallery/architecture/lightmaps/pack_0.png` | 975608 | `cd8a305d75113b6751ae9973049dd07ec78c4c06d18baa949f281f2830b5f952`
- `public/assets/gallery/architecture/lightmaps/pack_1.png` | 1004340 | `1d27acf740b2f85bfe1ff99d9ee998fc86239289d374e26decc76193df6d9bf8`
- `public/assets/gallery/architecture/lightmaps/pack_2.png` | 987537 | `cf01ce75f9d43baf9c7fd2645beff361e8540fbeac7485ecc71af38431c98e2e`
- `public/assets/gallery/architecture/lightmaps/pack_3.png` | 896395 | `c51996fadab7705c0d5afbc2daefe94fe53df68f1d3cafd3e76ae358c02d5e78`
- `public/assets/gallery/architecture/manifest.json` | 14965 | `23ad8b6119486325215d3e15a013fff775737924c9420ec8a14fb9f0b3b7c927`
- `public/assets/gallery/architecture/maps/beam_albedo.png` | 115377 | `812cb5aba903578a6407a46a4afab0572f51520ee42a82f516578d4507a787cf`
- `public/assets/gallery/architecture/maps/beam_normal.png` | 196173 | `227a0d23b6d0cf0b0b92ea23e0fd7bd8e101272c464a0fe96ebf9f5e0ad2ae86`
- `public/assets/gallery/architecture/maps/beam_orm.png` | 210362 | `76dff979b4e5ff358c8f81ecdaf3d3d2c7ee4040ac216701b88f3fa282d9accb`
- `public/assets/gallery/architecture/maps/ceiling_albedo.png` | 221039 | `6fa8f4c0fa64558c360da88b72bcfcdb8b1b3436908423e30b50d59291d745b1`
- `public/assets/gallery/architecture/maps/ceiling_crack_albedo.png` | 387 | `c4ef582e6c564c668c7bb563f6d75f3ff36ab59f3923c63c967b574c65e377d0`
- `public/assets/gallery/architecture/maps/ceiling_crack_orm.png` | 281 | `9fad3e5ed0897c674ee749e8893be79128b472e2d60aef55a03e7e7c26f87f9f`
- `public/assets/gallery/architecture/maps/ceiling_normal.png` | 213974 | `5e07cc2a8956a4c30f4a17a5618fd8edf2b4f3d29fee3368b70b5bf42e9b3e65`
- `public/assets/gallery/architecture/maps/ceiling_orm.png` | 37724 | `3051f501154caa7f725ed9fdf429d07bb0592245d41d70174580ba9933216774`
- `public/assets/gallery/architecture/maps/cobweb_albedo.png` | 9451 | `630d5d1fde75ee6cd8a42ae48c0daf398f6cda267848f936bbde8dbffe9f748a`
- `public/assets/gallery/architecture/maps/floor_albedo.png` | 1881927 | `15fc1c6e0b219c1acb04a21f673d6cffa237ed6ce4f9ed3f59dafcaa4e31b23a`
- `public/assets/gallery/architecture/maps/floor_normal.png` | 1606868 | `4a0bc9723b52f45808ba5bfd8b9f03c69f3332bc67b120b948d9e97bcf5c15cd`
- `public/assets/gallery/architecture/maps/floor_orm.png` | 1331313 | `6bfb102a13011efe020eec5387f0ea451e3c37b978c1f0d72fa3b5b849bdd062`
- `public/assets/gallery/architecture/maps/pillar_albedo.png` | 1044756 | `c6c898cb4158efc0925a91b5eda291226d2e58db025f256a17c8143645929c1e`
- `public/assets/gallery/architecture/maps/pillar_normal.png` | 595524 | `6c592115682749c3bb4baecace6067a1f0aa30404119cb582f1069310e3d3517`
- `public/assets/gallery/architecture/maps/pillar_orm.png` | 743137 | `c250434e3d8024713e0fa628b21cd541e784521c10f38d3b2fb750cfbc690589`
- `public/assets/gallery/architecture/maps/plinth_albedo.png` | 80531 | `d0037e3920d37bb034b5feaadf8b0bfd9216c8785a369d72757b7894ed95b607`
- `public/assets/gallery/architecture/maps/plinth_broken_albedo.png` | 82324 | `64f34670c3c21884097b31467c374a182df63f8e14434a68ceeecee949d2f4a0`
- `public/assets/gallery/architecture/maps/plinth_broken_normal.png` | 52476 | `58a6348ea9d3f04b88436087c91aab78b7d295c91dacbe8600a66a0af12988e9`
- `public/assets/gallery/architecture/maps/plinth_broken_orm.png` | 58605 | `179b3d7ccf5e226dbd4cec565f389d843beec6b3d32a6d8c288aeb3fc7bca9aa`
- `public/assets/gallery/architecture/maps/plinth_normal.png` | 53275 | `bda83c51c9d7d6edd12a6a35de3386aa76917570350a384eaac006120d3c9a7d`
- `public/assets/gallery/architecture/maps/plinth_orm.png` | 57937 | `f49aa4719eb9b425939a661a8c117b234b4f1f2a3ae3d34124a0e5fb41ed3c01`
- `public/assets/gallery/architecture/maps/sand_albedo.png` | 541435 | `ff5bbaf790ffd326b1fd30a29f968e12d4e3d87fb07b3ecf164d08227b5dcad1`
- `public/assets/gallery/architecture/maps/sand_normal.png` | 753028 | `6fab683ff0d2173a3ec134c2041c76a4357baa276d6136c6916f7f9809a7661b`
- `public/assets/gallery/architecture/maps/sand_orm.png` | 363671 | `49cfe297265cc25d5d15ff9bf9ec3879bf28bb5ef998ae2cb157690ebc858485`
- `public/assets/gallery/architecture/maps/wall_side_albedo.png` | 2255594 | `5ca4d5616c703ab2b2f5d18c4907e6ab7149f25c90f16733f327df9e56e4ac80`
- `public/assets/gallery/architecture/maps/wall_side_normal.png` | 3523481 | `60429299169a4e748e1e1843a091575ecb34b155c9e5929e74cc217c97c9f34f`
- `public/assets/gallery/architecture/maps/wall_side_orm.png` | 1445768 | `0708331c93dab35006bb6296759bee5d4aed3c2092e40fe0ace1f9207f4407cf`
- `public/assets/gallery/architecture/pillar.glb` | 121412 | `8e2eb19b0f78d1854ee3cf8933faa04fcd2c62ef652702bdd5092f316060654a`
- `public/assets/gallery/architecture/placement.json` | 23228 | `0031d3bd313cd0ebd704866c590418c72af19830f52c3fc53048dd57a8ae91e4`
- `public/assets/gallery/architecture/plinth.glb` | 75024 | `b1fa4760aa6424cd090a13421e5736884c78c1e80a1fff79e6c6d32165e5ec5b`
- `public/assets/gallery/architecture/plinth_broken.glb` | 110936 | `b71690fee0f9e724e639c1613bfc1cebfb51e5ae59b564288196668979f37cf8`
- `public/assets/gallery/architecture/sand.glb` | 2124420 | `048697e4f2cd58f309e32d9b8f6dae5dd0ebaa41df945d175a9fb4a1d075ce70`
- `src/world/gallery/architecture/loader.ts` | 29033 | `f1e16ada3164f8378398b57d33226d9dafacff999eb918d38dec7c2142cbc784`

Proceeding directly into Round 44B without waiting.
