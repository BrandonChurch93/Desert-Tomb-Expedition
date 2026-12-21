"""Kept remake script for public/assets/gallery/architecture/maps/torch_holder_albedo.png (Dec 14, 2026 remake).

Pure procedural 256x256 RGB forged dark iron albedo with subtle warm oxide/rust variation. Deterministic across runs.
"""
import os, sys, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import remake_maps_util as U


def generate():
    size = 256
    grain = 0.65 * U.fbm(size, size, 1.6, 81) + 0.35 * U.fbm(size, size, 0.9, 82)
    grain = grain / max(1e-6, float(grain.mean()))
    rust_n = 0.6 * U.fbm(size, size, 1.9, 83) + 0.4 * U.fbm(size, size, 1.1, 84)
    iron = np.array([0.238, 0.214, 0.194], np.float32)[None, None, :] * (0.78 + 0.24 * grain[..., None])
    rust_m = np.clip((rust_n - 0.56) * 2.2, 0.0, 1.0) * 0.42
    alb = U.mix(iron, np.array([0.28, 0.145, 0.075], np.float32)[None, None, :], rust_m)
    return U.u8(alb)


if __name__ == '__main__':
    out = U.parse_out('torch_holder_albedo.png')
    arr = generate()
    nb, sha = U.write_deterministic_png(arr, out)
    print(f'torch_holder_albedo -> {out} bytes={nb} sha256={sha}')
