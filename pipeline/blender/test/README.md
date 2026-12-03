# Bake timing test (Phase 0, step 14)

A timing test. Nothing made here ships. It measures how long Blender takes to bake the
stored light of the fires of a hall as heavy as the gallery of kings, how many bytes
that light takes, and gives a first estimate for the whole world.

Everything is driven by scripts. Outputs go to `out/work/bake/` (git-ignored); Blender
goes to `.tools/` (git-ignored). No picture, no .blend file and no Blender is committed.

| File | What it does |
| --- | --- |
| `fetch_blender.sh` | Fetches Blender 4.5.17 LTS from a mirror and checks its sha256 |
| `common.py` | Paths, and the named placeholders of the test (fire size, strength, colour, surface colours) |
| `build_hall.py` | Builds the hall from `world/layout.json` (the area whose unit is `gallery`), measures its surface, packs one lightmap layout, writes `hall.blend` and `hall.json` |
| `bake_fire.py` | Bakes the light of ONE fire (Cycles, processor) and stores it several ways, with bytes and error |
| `encode.py` | The stored forms: float EXR (ZIP, PIZ, DWAA) and the two PNG encodings, each read back and compared with the float sheet |
| `run_table.sh` | Step 3: sizes x sample counts x denoiser, one bake at a time |
| `run_sixteen.sh` | Step 4b: all sixteen fires, each stored on its own |
| `position_bake.py` | Bakes where each lightmap point is in the world, to measure a fire's reach in metres |
| `beauty.py` | Step 4c: one unmarked render made by adding stored sheets together with the surface colours |
| `report.py` | Collects every measurement into `out/work/bake/report.json` and prints the tables and the world estimate |
| `run_all.sh` | Everything, from a clean clone |

Run from the repo root: `pipeline/blender/test/run_all.sh`
