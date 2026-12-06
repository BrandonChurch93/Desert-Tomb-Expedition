"""Build play-only derivatives of the three installed treasury shell maps.

The original PNGs are the preview/film inputs. Process in strips: area-filter
albedo in linear light, filter normals as unit vectors, and average ORM as data.
"""
from pathlib import Path

import numpy as np
from PIL import Image


def build(folder, channel, edge):
    with Image.open(folder / f"treasury_{channel}.png") as im:
        assert im.size == (2048, 2048)
        source = im.convert("RGB")
    factor = source.width // edge
    result = np.empty((edge, edge, 3), dtype=np.uint8)
    for y in range(0, edge, 32):
        tile = source.crop((0, y * factor, source.width, (y + 32) * factor))
        p = np.asarray(tile).astype(np.float32) / 255.0
        if channel == "albedo":
            p = np.where(p <= 0.04045, p / 12.92, ((p + 0.055) / 1.055) ** 2.4)
        elif channel == "normal":
            p = p * 2 - 1
        p = p.reshape(32, factor, edge, factor, 3).mean(axis=(1, 3))
        if channel == "albedo":
            p = np.where(p <= 0.0031308, 12.92 * p, 1.055 * p ** (1 / 2.4) - 0.055)
        elif channel == "normal":
            p /= np.maximum(np.linalg.norm(p, axis=2, keepdims=True), 1e-8)
            p = (p + 1) / 2
        result[y:y + 32] = np.rint(255 * p.clip(0, 1)).astype(np.uint8)
    Image.fromarray(result).save(folder / f"treasury_rough_{channel}.png", compress_level=9)


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "public/assets/pillars_treasury"
    for name, size in (("albedo", 1024), ("normal", 512), ("orm", 256)):
        build(root, name, size)
