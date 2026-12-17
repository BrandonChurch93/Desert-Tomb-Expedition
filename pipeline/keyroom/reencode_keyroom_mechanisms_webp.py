#!/usr/bin/env python3
"""
Deterministic WebP re-encoder for Key Room mechanism GLBs (Ruling 538gq):
  - public/assets/mechanisms/keyroom_gears.glb
  - public/assets/mechanisms/gilded_tomb_door.glb

Preserves all meshes, UVs, skinning, nodes, animations, samplers, and material
values byte-for-byte. Re-encodes only the three embedded 1024x1024 PNG maps
(normal, ORM, albedo) in each GLB to WebP via the standard glTF 2.0
EXT_texture_webp extension (natively decoded by Three.js GLTFLoader with zero
new loader dependency and zero resolution drop).

Per-map encoding (identical for both files):
  - normal : lossless WebP (method=6) — 0 channel error
  - orm    : lossless WebP (method=6) — 0 channel error (no 4:2:0 chroma bleed)
  - albedo : lossy WebP q=92 (method=6)

Recorded source (PNG-embedded, join/candidate-494gy @ 583a871e) SHA-256 hashes:
  - keyroom_gears.glb    : 4792c4bd5076db0170baa9a34458bf4e0806091ccecfad4cf1b6855b4cf4d2e5 (1,864,296 B)
  - gilded_tomb_door.glb : b27743bd836607a32b9e4c486dde4c143d9e89948cde7a5b1822fe9d52839d0f (2,158,468 B)

Recorded output (EXT_texture_webp) SHA-256 hashes (verified 2-run identical):
  - keyroom_gears.glb    : eeddc2a5552d4b04885b57a0e1dabf70897c627e4acb719dee0f0550441f8b82 (1,075,184 B, -42.33%)
  - gilded_tomb_door.glb : 7b585af1d02603155aa418091d33d32b3060faae5c5552f4373488e5d686b682 (1,056,832 B, -51.04%)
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

GLB_MAGIC = b"glTF"
CHUNK_JSON = 0x4E4F534A
CHUNK_BIN = 0x004E4942

DEFAULT_TARGETS = (
    Path("public/assets/mechanisms/keyroom_gears.glb"),
    Path("public/assets/mechanisms/gilded_tomb_door.glb"),
)


def pad4(buf: bytes, pad_byte: bytes) -> bytes:
    rem = len(buf) & 3
    if rem == 0:
        return buf
    return buf + pad_byte * (4 - rem)


def parse_glb(data: bytes) -> tuple[dict, bytes]:
    if len(data) < 20:
        raise ValueError("GLB too short")
    magic, version, total_len = struct.unpack_from("<4sII", data, 0)
    if magic != GLB_MAGIC or version != 2:
        raise ValueError(f"Unsupported GLB header: magic={magic!r}, version={version}")
    if total_len != len(data):
        raise ValueError(f"GLB length mismatch: header={total_len}, actual={len(data)}")

    jlen, jtype = struct.unpack_from("<II", data, 12)
    if jtype != CHUNK_JSON:
        raise ValueError(f"Expected JSON chunk first, got 0x{jtype:08x}")
    gltf = json.loads(data[20 : 20 + jlen].decode("utf-8"))

    bin_off = 20 + jlen
    blen, btype = struct.unpack_from("<II", data, bin_off)
    if btype != CHUNK_BIN:
        raise ValueError(f"Expected BIN chunk second, got 0x{btype:08x}")
    bin_data = data[bin_off + 8 : bin_off + 8 + blen]
    return gltf, bin_data


def encode_webp(
    raw_img: bytes,
    mode: str,
    expected_size: tuple[int, int] = (1024, 1024),
) -> tuple[bytes, tuple[int, int]]:
    im = Image.open(io.BytesIO(raw_img))
    if im.size != expected_size:
        raise ValueError(f"Resolution mismatch: got {im.size}, expected {expected_size}")
    buf = io.BytesIO()
    if mode == "lossless":
        im.save(buf, format="WEBP", lossless=True, method=6)
    elif mode.startswith("q"):
        q = int(mode[1:])
        im.save(buf, format="WEBP", quality=q, method=6)
    else:
        raise ValueError(f"Unsupported mode {mode!r}; use 'lossless' or 'q<N>'")
    return buf.getvalue(), im.size


def reencode_glb(
    src_path: Path,
    dst_path: Path,
    normal_mode: str = "lossless",
    orm_mode: str = "lossless",
    albedo_mode: str = "q92",
) -> dict:
    src_bytes = src_path.read_bytes()
    src_sha256 = hashlib.sha256(src_bytes).hexdigest()
    gltf, bin_data = parse_glb(src_bytes)

    mode_by_suffix = {
        "normal": normal_mode,
        "orm": orm_mode,
        "albedo": albedo_mode,
    }

    img_bv_to_idx: dict[int, int] = {}
    for idx, img in enumerate(gltf.get("images", [])):
        bv_idx = img.get("bufferView")
        if bv_idx is None:
            raise ValueError(f"Image {idx} has no bufferView")
        img_bv_to_idx[bv_idx] = idx

    new_bin_parts: list[bytes] = []
    cur_offset = 0
    image_stats = []

    for bv_idx, bv in enumerate(gltf["bufferViews"]):
        old_off = bv.get("byteOffset", 0)
        old_len = bv["byteLength"]
        raw = bin_data[old_off : old_off + old_len]

        if bv_idx in img_bv_to_idx:
            img_idx = img_bv_to_idx[bv_idx]
            img_def = gltf["images"][img_idx]
            name = img_def.get("name", f"image_{img_idx}")
            chosen_mode = None
            for key, m in mode_by_suffix.items():
                if name.endswith(f"_{key}") or key in name.lower():
                    chosen_mode = m
                    break
            if chosen_mode is None:
                chosen_mode = "lossless"

            webp_bytes, size = encode_webp(raw, chosen_mode)
            img_def["mimeType"] = "image/webp"
            payload = webp_bytes
            image_stats.append(
                {
                    "index": img_idx,
                    "name": name,
                    "size": list(size),
                    "mode": chosen_mode,
                    "beforeBytes": old_len,
                    "afterBytes": len(webp_bytes),
                    "reductionPct": round((1.0 - len(webp_bytes) / old_len) * 100.0, 2),
                }
            )
        else:
            payload = raw

        bv["byteOffset"] = cur_offset
        bv["byteLength"] = len(payload)
        padded = pad4(payload, b"\x00")
        new_bin_parts.append(padded)
        cur_offset += len(padded)

    new_bin = b"".join(new_bin_parts)
    gltf["buffers"][0]["byteLength"] = len(new_bin)

    ext_used = list(gltf.get("extensionsUsed", []))
    if "EXT_texture_webp" not in ext_used:
        ext_used.append("EXT_texture_webp")
    gltf["extensionsUsed"] = ext_used

    ext_req = list(gltf.get("extensionsRequired", []))
    if "EXT_texture_webp" not in ext_req:
        ext_req.append("EXT_texture_webp")
    gltf["extensionsRequired"] = ext_req

    for tex in gltf.get("textures", []):
        src_idx = tex.get("source")
        if src_idx is None:
            ext = tex.get("extensions", {}).get("EXT_texture_webp", {})
            src_idx = ext.get("source")
        if src_idx is None:
            raise ValueError(f"Texture missing source: {tex}")
        tex.pop("source", None)
        tex.setdefault("extensions", {})["EXT_texture_webp"] = {"source": src_idx}

    json_bytes = pad4(
        json.dumps(gltf, separators=(",", ":"), sort_keys=False).encode("utf-8"),
        b" ",
    )
    total_len = 12 + 8 + len(json_bytes) + 8 + len(new_bin)
    header = struct.pack("<4sII", GLB_MAGIC, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), CHUNK_JSON) + json_bytes
    bin_chunk = struct.pack("<II", len(new_bin), CHUNK_BIN) + new_bin
    out_bytes = header + json_chunk + bin_chunk

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    dst_path.write_bytes(out_bytes)

    return {
        "src": str(src_path),
        "dst": str(dst_path),
        "inputSha256": src_sha256,
        "outputSha256": hashlib.sha256(out_bytes).hexdigest(),
        "beforeBytes": len(src_bytes),
        "afterBytes": len(out_bytes),
        "reductionPct": round((1.0 - len(out_bytes) / len(src_bytes)) * 100.0, 2),
        "images": image_stats,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Re-encode Key Room mechanism GLBs to EXT_texture_webp")
    ap.add_argument("--input", type=Path, default=None, help="Single input GLB path")
    ap.add_argument("--output", type=Path, default=None, help="Single output GLB path")
    ap.add_argument("--normal-mode", default="lossless")
    ap.add_argument("--orm-mode", default="lossless")
    ap.add_argument("--albedo-mode", default="q92")
    args = ap.parse_args()

    if args.input is not None:
        dst = args.output or args.input
        results = [
            reencode_glb(
                args.input,
                dst,
                normal_mode=args.normal_mode,
                orm_mode=args.orm_mode,
                albedo_mode=args.albedo_mode,
            )
        ]
    else:
        results = [
            reencode_glb(
                p,
                p,
                normal_mode=args.normal_mode,
                orm_mode=args.orm_mode,
                albedo_mode=args.albedo_mode,
            )
            for p in DEFAULT_TARGETS
        ]

    print(json.dumps(results, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
