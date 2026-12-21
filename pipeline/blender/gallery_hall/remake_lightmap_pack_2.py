"""Kept Blender 4.5.17 remake script for public/assets/gallery/architecture/lightmaps/pack_2.png (Dec 14, 2026 remake).

Replaces pack_2.png (torches left_6, left_7, right_6, right_7) directly from the hall architecture GLBs,
placement.json, albedo maps, bay1/king_left1.glb, and world/layout.json. Deterministic across runs.

  blender -b --python pipeline/blender/gallery_hall/remake_lightmap_pack_2.py [-- --out /path/to/pack_2.png]
"""
import os
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import remake_lightmap_core as core

if __name__ == '__main__':
    core.bake_pack(2, core.parse_cli())
