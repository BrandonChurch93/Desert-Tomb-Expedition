# Entry ramp (Area 3), made in Blender with baked light: in work

Branch `agent/ramp-corridors-blender`. Not for `main` as it stands: `build_ramp.py` needs `bpy`.

Steps, in order (one bake a round; the maps are painted before it):

1. `python3 pipeline/blender/ramp/paint_maps.py` paints the albedo and normal maps by code into `public/assets/ramp/maps/`.
2. `blender -b --python pipeline/blender/ramp/build_ramp.py -- --res 1024 --samples 64` (`--only daylight` bakes that one layer and leaves the others' raw sheets) builds the mesh from
   `world/layout.json` (area 3), bakes six layers of light with Cycles (one light each: the brazier, three wall
   torches, the doorway's shaft of daylight, the doorway's soft spill) into `out/work/ramp/raw/` and writes `public/assets/ramp/ramp.glb`.
   With `--clay <file.png>` it renders the clay still from the camera of P03 instead.
3. `python3 pipeline/blender/ramp/encode_lightmaps.py` packs the layers into `lightmaps/pack_0.png` and `pack_1.png`
   and writes `manifest.json`. `gains.json` holds the loader's gains: runtime numbers with no bake behind them.
4. `python3 pipeline/blender/ramp/measure_lstar.py <still> [table.md]` reads median L* of the surfaces in our still
   and in the approved `SR3 03`, region by region, by code. No picture is marked.

Runtime: `src/world/ramp/loader.ts` (browser only; in Node and Vitest the staging in code stands), view `ramp.s03`
in `src/core/engine.ts` (`npm run still -- --view ramp.s03 --tier film --scene blockout`).
