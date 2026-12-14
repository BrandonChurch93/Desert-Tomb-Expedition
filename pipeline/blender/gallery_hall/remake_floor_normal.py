"""Kept remake script for public/assets/gallery/architecture/maps/floor_normal.png (Dec 14, 2026 remake).

Pure procedural 2048x1024 RGB OpenGL normal map with chiselled flagstone slab bevels, cracks, stone micro-tooth,
and drifted wall-bank sand grain aligned with the Area 7 floor slab grid. Deterministic across runs.
"""
import os, sys, numpy as np, cv2
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import remake_maps_util as U
from remake_floor_orm import DEFAULT_COURSE_YS, DEFAULT_COURSE_XS, floor_geometry


def generate(course_ys=DEFAULT_COURSE_YS, course_xs=DEFAULT_COURSE_XS):
    joint, crk, injoint, sm, n, ax, rng = floor_geometry(course_ys=course_ys, course_xs=course_xs)
    Hh, W = joint.shape
    stone_h = 0.65 * U.fbm(Hh, W, 1.7, 49) + 0.35 * U.fbm(Hh, W, 0.9, 50)
    sand_h = 0.60 * U.fbm(Hh, W, 1.6, 51) + 0.40 * U.fbm(Hh, W, 0.85, 52)
    # Chiselled flagstone bevels along joints + fine cracks + drifted sand ripples & grain
    bevel = cv2.GaussianBlur(joint, (0, 0), 2.4)
    hgt = stone_h * 0.45 - (joint * 1.8 + bevel * 1.0) * (1.0 - injoint) - crk * 1.0
    hgt = hgt * (1.0 - sm) + (sand_h * 0.45 + 0.8 + n * 1.2) * sm
    grain = cv2.GaussianBlur(rng.normal(0.0, 1.0, (Hh, W)).astype(np.float32), (0, 0), 0.7)
    grain = grain / max(1e-6, float(grain.std()))
    hgt = cv2.GaussianBlur(hgt, (0, 0), 0.9) + grain * 0.14 * sm
    return U.u8(U.normal_from_height(hgt, 1.2))


if __name__ == '__main__':
    out = U.parse_out('floor_normal.png')
    arr = generate()
    nb, sha = U.write_deterministic_png(arr, out)
    print(f'floor_normal -> {out} bytes={nb} sha256={sha}')
