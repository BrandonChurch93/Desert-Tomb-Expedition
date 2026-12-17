#!/usr/bin/env python3
"""
Deterministic re-encoder for public/assets/mechanisms/standing_brazier.glb (Ruling 538gq).

Re-encodes the 3 embedded 1024x1024 PNG textures (normal, ORM, albedo) into
100% bit-exact lossless WebP (1024x1024, Pillow lossless=True, quality=100, method=6)
using glTF 2.0 EXT_texture_webp (natively decoded by Three.js GLTFLoader with zero
external decoders). Preserves all meshes, vertices, UVs, materials, nodes, and
transforms byte-for-byte.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import struct
import sys
from pathlib import Path
from PIL import Image

EXPECTED_ORIG_SHA256 = "792edfa6734119fa9f94b0b6f238a98bb1d995cc8a280aa156538bdc0aa4135a"
EXPECTED_ORIG_BYTES = 1890020
EXPECTED_WEBP_SHA256 = "995d6dea8a1b1104fe323db4f9a44f7bfc8cf8bacd791cb633329f8482c448a3"
EXPECTED_WEBP_BYTES = 1129400

WEBP_SETTINGS = {
    "standing_brazier_normal": {"lossless": True, "quality": 100, "method": 6},
    "standing_brazier_orm": {"lossless": True, "quality": 100, "method": 6},
    "standing_brazier_albedo": {"lossless": True, "quality": 100, "method": 6},
}


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def pad4(data: bytes, pad_byte: bytes = b"\x00") -> bytes:
    rem = len(data) % 4
    return data if rem == 0 else data + pad_byte * (4 - rem)


def reencode_glb(src_bytes: bytes) -> tuple[bytes, dict]:
    magic, version, total_len = struct.unpack_from("<4sII", src_bytes, 0)
    if magic != b"glTF" or version != 2:
        raise ValueError(f"Not a glTF 2.0 GLB: magic={magic!r}, version={version}")

    json_len, json_type = struct.unpack_from("<II", src_bytes, 12)
    if json_type != 0x4E4F534A:
        raise ValueError("First GLB chunk is not JSON")
    gltf = json.loads(src_bytes[20 : 20 + json_len].decode("utf-8"))

    bin_header_off = 20 + json_len
    bin_len, bin_type = struct.unpack_from("<II", src_bytes, bin_header_off)
    if bin_type != 0x004E4942:
        raise ValueError("Second GLB chunk is not BIN")
    bin_data = src_bytes[bin_header_off + 8 : bin_header_off + 8 + bin_len]

    images = gltf.get("images", [])
    buffer_views = gltf.get("bufferViews", [])
    image_bv_indices = {im["bufferView"]: idx for idx, im in enumerate(images) if "bufferView" in im}

    # Re-encode each embedded image and verify 1024x1024 pixel preservation
    new_image_payloads: dict[int, bytes] = {}
    map_report: list[dict] = []
    for idx, im in enumerate(images):
        bv_idx = im["bufferView"]
        bv = buffer_views[bv_idx]
        off = bv.get("byteOffset", 0)
        old_payload = bin_data[off : off + bv["byteLength"]]
        orig_img = Image.open(io.BytesIO(old_payload))
        if orig_img.size != (1024, 1024):
            raise ValueError(f"Expected 1024x1024 for {im.get('name')}, got {orig_img.size}")

        name = im.get("name", f"image_{idx}")
        cfg = WEBP_SETTINGS[name]
        out_buf = io.BytesIO()
        orig_img.save(out_buf, format="WEBP", **cfg)
        new_payload = out_buf.getvalue()

        # Verify decoded pixels match original (exact for lossless)
        dec_img = Image.open(io.BytesIO(new_payload)).convert(orig_img.mode)
        if cfg["lossless"] and dec_img.tobytes() != orig_img.tobytes():
            raise RuntimeError(f"Lossless round-trip mismatch on {name}")

        im["mimeType"] = "image/webp"
        new_image_payloads[bv_idx] = new_payload
        map_report.append({
            "index": idx,
            "name": name,
            "size": list(orig_img.size),
            "mode": orig_img.mode,
            "settings": cfg,
            "before_bytes": len(old_payload),
            "after_bytes": len(new_payload),
            "delta_pct": round((len(new_payload) - len(old_payload)) / len(old_payload) * 100.0, 2),
        })

    # Rebuild BIN buffer preserving every non-image bufferView byte-for-byte
    new_bin_parts: list[bytes] = []
    cursor = 0
    for bv_idx, bv in enumerate(buffer_views):
        if bv_idx in new_image_payloads:
            chunk = new_image_payloads[bv_idx]
        else:
            off = bv.get("byteOffset", 0)
            chunk = bin_data[off : off + bv["byteLength"]]
        padded = pad4(chunk, b"\x00")
        bv["byteOffset"] = cursor
        bv["byteLength"] = len(chunk)
        new_bin_parts.append(padded)
        cursor += len(padded)

    new_bin = b"".join(new_bin_parts)
    gltf["buffers"][0]["byteLength"] = len(new_bin)

    # Declare glTF 2.0 EXT_texture_webp on textures + root extensionsUsed
    ext_used = list(gltf.get("extensionsUsed", []))
    if "EXT_texture_webp" not in ext_used:
        ext_used.append("EXT_texture_webp")
    gltf["extensionsUsed"] = ext_used
    for tex in gltf.get("textures", []):
        src_idx = tex.get("source")
        if src_idx is not None:
            tex.setdefault("extensions", {})["EXT_texture_webp"] = {"source": src_idx}

    new_json_bytes = pad4(json.dumps(gltf, separators=(",", ":")).encode("utf-8"), b" ")
    total_out_len = 12 + 8 + len(new_json_bytes) + 8 + len(new_bin)
    out_glb = (
        struct.pack("<4sII", b"glTF", 2, total_out_len)
        + struct.pack("<II", len(new_json_bytes), 0x4E4F534A)
        + new_json_bytes
        + struct.pack("<II", len(new_bin), 0x004E4942)
        + new_bin
    )

    report = {
        "input_bytes": len(src_bytes),
        "input_sha256": sha256_bytes(src_bytes),
        "output_bytes": len(out_glb),
        "output_sha256": sha256_bytes(out_glb),
        "reduction_bytes": len(src_bytes) - len(out_glb),
        "reduction_pct": round((len(src_bytes) - len(out_glb)) / len(src_bytes) * 100.0, 2),
        "maps": map_report,
    }
    return out_glb, report


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--in", dest="inp", required=True, help="Input GLB path")
    ap.add_argument("--out", dest="out", required=True, help="Output GLB path")
    args = ap.parse_args()

    src_bytes = Path(args.inp).read_bytes()
    out_glb, report = reencode_glb(src_bytes)
    Path(args.out).write_bytes(out_glb)
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
