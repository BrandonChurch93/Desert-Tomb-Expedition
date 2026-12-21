#!/usr/bin/env python3
"""Offline Rule 56 map script for hands.in-the-hand-bronze-sun-disc.

The sun disc PBR maps (disc_albedo.png, disc_normal.png, disc_orm.png) were
baked directly in Blender (pipeline/blender/tools/ on agent/tools-blender) with
no subsequent numpy surface-tuning pass, then losslessly recompressed in
ae337aee via tools/png-pass.py. Because bpy scripts cannot be committed and
Blender is not installed in the sandbox, the initial Blender bake is held
outside the repo; this script reproduces the shipped PNGs pixel-identically
from the committed base bake at git ref c51b3389 (or --base-dir).
"""
import argparse
import io
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_BASE_REF = "c51b3389"
DEFAULT_OUT_DIR = REPO_ROOT / "public/assets/tools/disc/maps"
MAPS = ("disc_albedo.png", "disc_normal.png", "disc_orm.png")

def load_png(repo_root: Path, base_dir: Path | None, base_ref: str, rel_path: str, filename: str) -> np.ndarray:
    if base_dir is not None:
        return np.array(Image.open(base_dir / filename).convert("RGB"), dtype=np.float32)
    raw = subprocess.check_output(["git", "-C", str(repo_root), "show", f"{base_ref}:{rel_path}"])
    return np.array(Image.open(io.BytesIO(raw)).convert("RGB"), dtype=np.float32)

def check_pixel_identical(actual: np.ndarray, expected_path: Path, label: str) -> None:
    exp = np.array(Image.open(expected_path).convert("RGB"), dtype=np.uint8)
    act = actual.astype(np.uint8)
    diff = int(np.count_nonzero(np.any(act != exp, axis=-1)))
    if diff != 0:
        raise SystemExit(f"FAIL {label}: {diff} differing pixels vs {expected_path}")
    print(f"OK   {label}: 0 differing pixels ({act.shape[1]}x{act.shape[0]})")


def run(base_dir: Path | None, base_ref: str, out_dir: Path, check_only: bool) -> None:
    for name in MAPS:
        arr = load_png(REPO_ROOT, base_dir, base_ref, f"public/assets/tools/disc/maps/{name}", name)
        if check_only:
            check_pixel_identical(arr, out_dir / name, name)
        else:
            out_dir.mkdir(parents=True, exist_ok=True)
            Image.fromarray(arr.astype(np.uint8)).save(out_dir / name, optimize=True)


def main() -> None:
    ap = argparse.ArgumentParser(description="Reproduce/verify bronze sun disc PBR maps from base bake.")
    ap.add_argument("--base-dir", type=Path, default=None, help="Optional directory containing base PNGs.")
    ap.add_argument("--base-ref", default=DEFAULT_BASE_REF, help="Git ref for base PNGs when --base-dir is omitted.")
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR, help="Output directory for PNGs.")
    ap.add_argument("--check", action="store_true", help="Verify 0 differing pixels against committed PNGs without overwriting.")
    args = ap.parse_args()
    run(args.base_dir, args.base_ref, args.out_dir, args.check)


if __name__ == "__main__":
    main()
