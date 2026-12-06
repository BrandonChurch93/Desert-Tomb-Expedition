# Burial Chamber Blender Scripts Archive (Never-Merged Script-Only Branch)

This branch (`agent/burial-blender-r1-scripts`) archives source-only Blender (`bpy`) generator scripts for the burial chamber (Area 8). It is **never merged** into `main` or any runtime look branch (`agent/burial-look-r1`, `agent/burial-look-r2`).

## Round 1 Generator (`build_burial_r1.py`)
- Script SHA-256: `d14805797983b915df85c4707794c8e0596f2d59684a4edb105fb783871df1f2`
- Input `world/layout.json` SHA-256: `fdea3955bcf55985610412e52e3affc91f98e8cb96579e3e20d25ab2d31a906e`
- Blender version: `4.5.17 LTS` (`.tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/burial/build_burial_r1.py`)
- Runtime outputs written to: `public/assets/burial/chamber/` (committed on `agent/burial-look-r1` at `75321d3e`, 6,584 triangles, 7.887 MB).
