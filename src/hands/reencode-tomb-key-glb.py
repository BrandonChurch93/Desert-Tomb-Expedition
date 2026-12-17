#!/usr/bin/env python3
"""
Deterministic lossless WebP re-encode for public/assets/mechanisms/tomb_key.glb (Lead Ruling 538gq).

Re-encodes the three embedded 1024x1024 PNG textures (tomb_key_normal, tomb_key_orm,
tomb_key_albedo) to lossless WebP (lossless=True, quality=100, method=6) at the same
1024x1024 resolution. Verifies zero pixel difference (max_abs_diff == 0) across every
pixel and channel of all three decoded maps.

Geometry, accessors, bufferViews[0..3], materials, meshes, nodes, samplers, textures,
and animations are preserved byte-for-byte; only images[0..2].mimeType ("image/png" ->
"image/webp"), image bufferViews[4..6] offsets/lengths, and buffers[0].byteLength change.

Usage:
  python3 src/hands/reencode-tomb-key-glb.py --input <orig.glb> --output public/assets/mechanisms/tomb_key.glb
  python3 src/hands/reencode-tomb-key-glb.py --verify public/assets/mechanisms/tomb_key.glb
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import pathlib
import struct
import sys
from PIL import Image
import numpy as np

GLB_MAGIC = 0x46546C67  # b'glTF'
GLB_VERSION = 2
CHUNK_JSON = 0x4E4F534A  # b'JSON'
CHUNK_BIN = 0x004E4942   # b'BIN\0'

# Recorded input & output SHA-256 hashes (Ruling 538gq Term 5).
# Populated from the deterministic run against join/candidate-494gy (583a871ea780).
RECORDED_HASHES = {
    "input_glb_bytes": 1488348,
    "input_glb_sha256": "6bfca00227da655fc87d18f87c04b3358f7c862e44c3e7a50a579561e477b814",
    "input_maps_sha256": {
        "tomb_key_normal": "3187c644b64e6b9310cf36f7905d937fd9adeee2a3798ef52898f0aee344b1a4",
        "tomb_key_orm": "648f70a1b052eacd7888e00ed2ed6bbe8ae07932b319766657109f6e2274dc59",
        "tomb_key_albedo": "96484b40015782a13d45e55b5c6d92653322912489028589f5730d4e242a5d18",
    },
    "output_glb_bytes": 854504,
    "output_glb_sha256": "fde63a2c5a2529e1114f2fe7436b62b4b79e56b55c99e0af68ad61047789f6af",
    "output_maps_sha256": {
        "tomb_key_normal": "1cad68f31eb24973a064609c07a0e5583d1fa8c3af7d9f18d1e04d99d5418fff",
        "tomb_key_orm": "0570ff944256a000c4388b2455a9ebf419cda921d1bd56e5ba2ee9d2cc531c70",
        "tomb_key_albedo": "eab8dc2ec32851ec76410bd5fc2404896a4bd76a0f0820993e7d31f78f76b85e",
    },
    "settings": {
        "tomb_key_normal": {"format": "WEBP", "lossless": True, "quality": 100, "method": 6, "max_abs_diff": 0},
        "tomb_key_orm": {"format": "WEBP", "lossless": True, "quality": 100, "method": 6, "max_abs_diff": 0},
        "tomb_key_albedo": {"format": "WEBP", "lossless": True, "quality": 100, "method": 6, "max_abs_diff": 0},
    },
}


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def parse_glb(data: bytes) -> tuple[dict, bytes]:
    if len(data) < 20:
        raise ValueError("GLB too short")
    magic, version, total_len = struct.unpack_from("<III", data, 0)
    if magic != GLB_MAGIC or version != GLB_VERSION or total_len != len(data):
        raise ValueError(f"Invalid GLB header: magic={magic:#x} version={version} total_len={total_len} actual={len(data)}")
    c0_len, c0_type = struct.unpack_from("<II", data, 12)
    if c0_type != CHUNK_JSON:
        raise ValueError(f"Expected JSON chunk first, got {c0_type:#x}")
    gltf = json.loads(data[20 : 20 + c0_len].decode("utf-8"))
    bin_off = 20 + c0_len
    c1_len, c1_type = struct.unpack_from("<II", data, bin_off)
    if c1_type != CHUNK_BIN:
        raise ValueError(f"Expected BIN chunk second, got {c1_type:#x}")
    bin_chunk = data[bin_off + 8 : bin_off + 8 + c1_len]
    return gltf, bin_chunk


def pad4(buf: bytearray, pad_byte: bytes) -> None:
    rem = len(buf) % 4
    if rem:
        buf.extend(pad_byte * (4 - rem))


def reencode_glb(input_bytes: bytes) -> tuple[bytes, dict]:
    gltf, bin_chunk = parse_glb(input_bytes)

    images = gltf.get("images", [])
    buffer_views = gltf.get("bufferViews", [])
    if len(images) != 3:
        raise ValueError(f"Expected 3 embedded images, found {len(images)}")

    image_bv_indices = {im["bufferView"] for im in images}
    if image_bv_indices != {4, 5, 6}:
        raise ValueError(f"Unexpected image bufferView indices: {sorted(image_bv_indices)}")

    # Preserve all non-image bufferViews (geometry positions/normals/UVs/indices) verbatim.
    geom_end = max(
        bv.get("byteOffset", 0) + bv["byteLength"]
        for i, bv in enumerate(buffer_views)
        if i not in image_bv_indices
    )
    new_bin = bytearray(bin_chunk[:geom_end])
    pad4(new_bin, b"\x00")

    in_map_hashes: dict[str, str] = {}
    out_map_hashes: dict[str, str] = {}
    map_stats: dict[str, dict] = {}

    for im in images:
        name = im["name"]
        bv_idx = im["bufferView"]
        bv = buffer_views[bv_idx]
        raw_in = bin_chunk[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]]
        in_map_hashes[name] = sha256_bytes(raw_in)

        pil_in = Image.open(io.BytesIO(raw_in))
        if pil_in.size != (1024, 1024):
            raise ValueError(f"Image {name} has unexpected size {pil_in.size}; expected (1024, 1024)")
        arr_in = np.array(pil_in, dtype=np.int16)

        buf_out = io.BytesIO()
        pil_in.save(buf_out, format="WEBP", lossless=True, quality=100, method=6)
        raw_out = buf_out.getvalue()

        pil_check = Image.open(io.BytesIO(raw_out))
        if pil_check.size != (1024, 1024):
            raise ValueError(f"Decoded WebP {name} size mismatch: {pil_check.size}")
        arr_out = np.array(pil_check, dtype=np.int16)
        max_abs_diff = int(np.max(np.abs(arr_in - arr_out)))
        if max_abs_diff != 0:
            raise ValueError(f"Lossless check failed for {name}: max_abs_diff={max_abs_diff}")

        pad4(new_bin, b"\x00")
        new_offset = len(new_bin)
        new_bin.extend(raw_out)
        pad4(new_bin, b"\x00")

        bv["byteOffset"] = new_offset
        bv["byteLength"] = len(raw_out)
        im["mimeType"] = "image/webp"

        out_map_hashes[name] = sha256_bytes(raw_out)
        map_stats[name] = {
            "in_bytes": len(raw_in),
            "out_bytes": len(raw_out),
            "max_abs_diff": max_abs_diff,
            "resolution": list(pil_check.size),
        }

    gltf["buffers"][0]["byteLength"] = len(new_bin)

    json_bytes = bytearray(json.dumps(gltf, separators=(",", ":"), ensure_ascii=False).encode("utf-8"))
    pad4(json_bytes, b" ")
    pad4(new_bin, b"\x00")

    total_len = 12 + 8 + len(json_bytes) + 8 + len(new_bin)
    out = bytearray()
    out.extend(struct.pack("<III", GLB_MAGIC, GLB_VERSION, total_len))
    out.extend(struct.pack("<II", len(json_bytes), CHUNK_JSON))
    out.extend(json_bytes)
    out.extend(struct.pack("<II", len(new_bin), CHUNK_BIN))
    out.extend(new_bin)
    out_bytes = bytes(out)

    summary = {
        "input_glb_bytes": len(input_bytes),
        "input_glb_sha256": sha256_bytes(input_bytes),
        "input_maps_sha256": in_map_hashes,
        "output_glb_bytes": len(out_bytes),
        "output_glb_sha256": sha256_bytes(out_bytes),
        "output_maps_sha256": out_map_hashes,
        "reduction_bytes": len(input_bytes) - len(out_bytes),
        "reduction_pct": round(100.0 * (1.0 - len(out_bytes) / len(input_bytes)), 2),
        "maps": map_stats,
    }
    return out_bytes, summary


def verify_glb(path: pathlib.Path) -> int:
    data = path.read_bytes()
    actual_sha = sha256_bytes(data)
    gltf, bin_chunk = parse_glb(data)

    assert len(data) == RECORDED_HASHES["output_glb_bytes"], (
        f"Byte length mismatch: got {len(data)}, expected {RECORDED_HASHES['output_glb_bytes']}"
    )
    assert actual_sha == RECORDED_HASHES["output_glb_sha256"], (
        f"GLB SHA-256 mismatch: got {actual_sha}, expected {RECORDED_HASHES['output_glb_sha256']}"
    )
    images = gltf.get("images", [])
    assert len(images) == 3
    for im in images:
        name = im["name"]
        assert im["mimeType"] == "image/webp", f"{name}: expected image/webp, got {im['mimeType']}"
        bv = gltf["bufferViews"][im["bufferView"]]
        raw = bin_chunk[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]]
        assert sha256_bytes(raw) == RECORDED_HASHES["output_maps_sha256"][name], f"{name}: map hash mismatch"
        pil_im = Image.open(io.BytesIO(raw))
        assert pil_im.size == (1024, 1024), f"{name}: expected (1024, 1024), got {pil_im.size}"
    print(f"VERIFIED OK: {path} ({len(data):,} B, sha256={actual_sha})")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Re-encode tomb_key.glb embedded PNG maps to lossless WebP.")
    ap.add_argument("--input", type=pathlib.Path, help="Input original PNG-embedded tomb_key.glb")
    ap.add_argument("--output", type=pathlib.Path, help="Output WebP-embedded tomb_key.glb")
    ap.add_argument("--verify", type=pathlib.Path, help="Verify output GLB against recorded hashes")
    args = ap.parse_args()

    if args.verify:
        return verify_glb(args.verify)
    if not args.input or not args.output:
        ap.error("Provide either --verify <path> or both --input and --output")

    out_bytes, summary = reencode_glb(args.input.read_bytes())
    args.output.write_bytes(out_bytes)
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
