#!/usr/bin/env python3
"""
Deterministic generator for playable-detail explorer hand maps.

Film detail keeps the full 2048x2048 maps (`hands_{albedo,normal,orm}.png`) untouched.
Playable detail uses:
  - `hands_albedo_playable.png` (1024x1024 Lanczos RGB)
  - `hands_normal_playable.png` (1024x1024 Lanczos RGB, unit-renormalized tangent normals)
  - `hands_orm_playable.png`    (512x512 Lanczos RGB)

Keeps the playable-detail `public/assets/hands/` load (two GLBs + manifest + 3 playable maps)
strictly under the 3,500,000 B budget before lossless WebP conversion.
"""

from __future__ import annotations

import hashlib
from pathlib import Path
import numpy as np
from PIL import Image

HANDS_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "hands"
PLAYABLE_CAP_BYTES = 3_500_000

TARGETS = (
    ("hands_albedo.png", "hands_albedo_playable.png", 1024, False),
    ("hands_normal.png", "hands_normal_playable.png", 1024, True),
    ("hands_orm.png", "hands_orm_playable.png", 512, False),
)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def build_playable_maps() -> None:
    playable_map_bytes = 0
    for src_name, dst_name, size, renormalize_normal in TARGETS:
        src_path = HANDS_DIR / src_name
        dst_path = HANDS_DIR / dst_name
        im = Image.open(src_path)
        resized = im.resize((size, size), Image.Resampling.LANCZOS)
        if renormalize_normal:
            arr = np.asarray(resized, dtype=np.float32)
            vec = arr[..., :3] / 127.5 - 1.0
            norm = np.linalg.norm(vec, axis=-1, keepdims=True)
            unit = np.where(
                norm > 1e-6,
                vec / np.maximum(norm, 1e-6),
                np.array([0.0, 0.0, 1.0], dtype=np.float32),
            )
            arr[..., :3] = np.clip(np.round((unit + 1.0) * 127.5), 0, 255)
            resized = Image.fromarray(arr.astype(np.uint8), mode=resized.mode)
        resized.save(dst_path, format="PNG", optimize=True)
        size_bytes = dst_path.stat().st_size
        playable_map_bytes += size_bytes
        print(f"{dst_name}: {size}x{size}, {size_bytes:,} B, sha256={sha256_file(dst_path)}")

    fixed_bytes = sum(
        (HANDS_DIR / f).stat().st_size
        for f in ("hand_left.glb", "hand_right.glb", "manifest.json")
    )
    total_playable = fixed_bytes + playable_map_bytes
    print(f"fixed (GLBs + manifest): {fixed_bytes:,} B")
    print(f"playable maps total:     {playable_map_bytes:,} B")
    print(f"playable hand total:     {total_playable:,} B (cap {PLAYABLE_CAP_BYTES:,} B)")
    if total_playable > PLAYABLE_CAP_BYTES:
        raise SystemExit(
            f"Playable hand folder {total_playable:,} B exceeds cap {PLAYABLE_CAP_BYTES:,} B"
        )


if __name__ == "__main__":
    build_playable_maps()
