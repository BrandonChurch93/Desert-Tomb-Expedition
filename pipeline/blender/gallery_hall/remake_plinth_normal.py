"""Kept remake script for public/assets/gallery/architecture/maps/plinth_normal.png (Dec 14, 2026 remake)."""
import os, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import remake_plinth_core as C

if __name__ == '__main__':
    out = C.parse_out('plinth_normal.png')
    _, nrm, _ = C.build_all_plinth_maps()
    nb, sha = C.write_deterministic_rgb_png(nrm, out)
    print(f'plinth_normal -> {out} bytes={nb} sha256={sha}')
