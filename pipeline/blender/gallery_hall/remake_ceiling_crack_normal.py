"""Kept remake script for public/assets/gallery/architecture/maps/ceiling_crack_normal.png (Dec 14, 2026 remake)."""
import os, sys, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import remake_maps_util as U

if __name__ == '__main__':
    out = U.parse_out('ceiling_crack_normal.png')
    arr = np.full((4, 4, 3), (128, 128, 255), dtype=np.uint8)
    nb, sha = U.write_deterministic_png(arr, out)
    print(f'ceiling_crack_normal -> {out} bytes={nb} sha256={sha}')
