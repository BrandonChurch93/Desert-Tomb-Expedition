#!/usr/bin/env python3
"""Offline Rule 56 map script for hands.walker-hands (Trial 33 nail & fingertip AO pass).

Reads the pre-Trial-33 base maps from git ref 153f6620 (or --base-dir), applies
the deterministic daylight fingernail catchlights and fingertip contact AO pass,
and writes public/assets/hands/hands_{albedo,orm}.png. Pairs with
pipeline/rstop1/retune_hands_maps.py (Review Stop 1 island-bleed & crease pass)
and tools/build-playable-hand-maps.py (rough-mode playable half-res maps).
Plain numpy/PIL (no Blender/bpy).

The rigged hand meshes (hand_left.glb, hand_right.glb) and initial MPFB2
2048px base bakes (hands_{albedo,normal,orm}.png) were generated in Blender +
MPFB2 (agent/hands-mpfb, agent/hands-look) and are held outside the repo
because bpy scripts cannot be committed and Blender/MPFB2 are not installed in
this sandbox.
"""
import argparse
import io
import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_BASE_REF = "153f6620"
DEFAULT_OUT_DIR = REPO_ROOT / "public/assets/hands"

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
    alb = load_png(REPO_ROOT, base_dir, base_ref, "public/assets/hands/hands_albedo.png", "hands_albedo.png")
    orm = load_png(REPO_ROOT, base_dir, base_ref, "public/assets/hands/hands_orm.png", "hands_orm.png")

    H, W = alb.shape[:2]
    
    # 5 exact nail-plate oriented ellipses in normalized UV (cx, cy, rx, ry, angle_deg)
    # Measured directly from nails_before_uv.png and thumb_nail_uv.png:
    #   thumb crop was [0.73..0.80, 0.71..0.78] -> nail center ~(0.768, 0.742), tilted ~-42 deg
    #   index crop was [0.588..0.642, 0.905..0.965] -> nail center ~(0.619, 0.935), tilted ~-22 deg
    #   middle crop was [0.364..0.416, 0.915..0.976] -> nail center ~(0.389, 0.949), tilted ~+22 deg
    #   ring crop was [0.228..0.285, 0.768..0.825] -> nail center ~(0.254, 0.799), tilted ~+36 deg
    #   pinky crop was [0.212..0.264, 0.596..0.640] -> nail center ~(0.233, 0.619), tilted ~+10 deg
    nails = [
        ('thumb',  0.769, 0.741, 0.0115, 0.0085, -42.0),
        ('index',  0.619, 0.936, 0.0095, 0.0130, -22.0),
        ('middle', 0.389, 0.950, 0.0095, 0.0140,  22.0),
        ('ring',   0.254, 0.800, 0.0090, 0.0135,  36.0),
        ('pinky',  0.233, 0.618, 0.0068, 0.0100,  10.0),
    ]
    
    for name, cx, cy, rx, ry, deg in nails:
        pad = int(max(rx, ry) * W * 2.2) + 8
        px0 = max(0, int(cx * W) - pad)
        px1 = min(W, int(cx * W) + pad)
        py0 = max(0, int(cy * H) - pad)
        py1 = min(H, int(cy * H) + pad)
    
        ys, xs = np.mgrid[py0:py1, px0:px1]
        u = xs / float(W)
        v = ys / float(H)
        du = u - cx
        dv = v - cy
        th = math.radians(deg)
        ct, st = math.cos(th), math.sin(th)
        lu = (du * ct + dv * st) / rx
        lv = (-du * st + dv * ct) / ry
        r2 = lu * lu + lv * lv
        r = np.sqrt(np.maximum(0.0, r2))
    
        # Smooth nail-plate interior mask (1 inside plate, smooth feather 0.75..1.05)
        plate = np.clip((1.05 - r) / 0.30, 0.0, 1.0)
        plate = plate * plate * (3.0 - 2.0 * plate)
    
        # Subtle cuticle / lateral nail-fold groove ring around 0.95..1.25
        ring = np.exp(-((r - 1.08) / 0.16) ** 2) * (1.0 - plate * 0.7)
    
        # Subtle glossy crown highlight band along the curved dorsal ridge of the nail (lu near 0)
        crown = np.exp(-(lu / 0.42) ** 2) * np.exp(-(lv / 0.85) ** 2) * plate
    
        # Subtle pale free-edge tip (lv > 0.45) and lunula base (lv < -0.35)
        free_edge = np.clip((lv - 0.42) / 0.45, 0.0, 1.0) * plate
        lunula = np.clip((-0.30 - lv) / 0.45, 0.0, 1.0) * plate
    
        # Update ORM:
        # G = roughness: drop from ~168 (0.66) to ~20 (0.08) across glossy keratin nail plate for crisp daylight catchlights
        sub_orm = orm[py0:py1, px0:px1]
        target_rough = 22.0 - 6.0 * crown
        sub_orm[:, :, 1] = sub_orm[:, :, 1] * (1.0 - plate) + target_rough * plate
        # R = AO: subtle crisp shadow in cuticle fold, clean bright AO on nail plate
        sub_orm[:, :, 0] = np.clip(sub_orm[:, :, 0] * (1.0 - 0.12 * ring) + 20.0 * plate, 0, 255)
        orm[py0:py1, px0:px1] = sub_orm
    
        # Update Albedo:
        # Gently lift muddy dark brown nail bed to warm translucent rose-ivory keratin + subtle free edge & catchlight crown
        sub_alb = alb[py0:py1, px0:px1]
        nail_tint = np.stack([
            sub_alb[:, :, 0] * 1.28 + 22.0 + 16.0 * free_edge + 10.0 * lunula + 22.0 * crown,
            sub_alb[:, :, 1] * 1.30 + 18.0 + 16.0 * free_edge + 10.0 * lunula + 22.0 * crown,
            sub_alb[:, :, 2] * 1.34 + 17.0 + 18.0 * free_edge + 12.0 * lunula + 24.0 * crown,
        ], axis=-1)
        cuticle_dark = (1.0 - 0.06 * ring)[..., None]
        sub_alb = (sub_alb * (1.0 - plate[..., None]) + nail_tint * plate[..., None]) * cuticle_dark
        alb[py0:py1, px0:px1] = np.clip(sub_alb, 0, 255)
    

    if check_only:
        check_pixel_identical(alb, out_dir / "hands_albedo.png", "hands_albedo.png")
        check_pixel_identical(orm, out_dir / "hands_orm.png", "hands_orm.png")
    else:
        out_dir.mkdir(parents=True, exist_ok=True)
        Image.fromarray(alb.astype(np.uint8)).save(out_dir / "hands_albedo.png", optimize=True)
        Image.fromarray(orm.astype(np.uint8)).save(out_dir / "hands_orm.png", optimize=True)


def main() -> None:
    ap = argparse.ArgumentParser(description="Bake walker-hands nail & fingertip AO pass (Trial 33).")
    ap.add_argument("--base-dir", type=Path, default=None, help="Optional directory containing base PNGs.")
    ap.add_argument("--base-ref", default=DEFAULT_BASE_REF, help="Git ref for base PNGs when --base-dir is omitted.")
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR, help="Output directory for PNGs.")
    ap.add_argument("--check", action="store_true", help="Verify 0 differing pixels against committed PNGs without overwriting.")
    args = ap.parse_args()
    run(args.base_dir, args.base_ref, args.out_dir, args.check)


if __name__ == "__main__":
    main()
