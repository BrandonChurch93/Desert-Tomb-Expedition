#!/usr/bin/env python3
"""Offline Rule 56 map bake for King 7 (right_1 pilot).

Replaces the run-time applyKingSatinGold() surface-tuning pass on King 7 by
baking its surface terms (cavity patina, hammered UV micro-grain, antique gold
warm/metal tint, enamel saturation/gain/lapis lift, roughness floor & enamel
roughness cap, metalness multiplier, foot limestone dust patina) into
king7_albedo.png and king7_orm.png, and baking its per-slot exposure,
south-flank exposure, belt-chamfer irradiance lift, and local contrast/knee
shaping into king7_fires_left2.png and king7_fires_right2.png.

Reads unbaked source inputs from git ref a760263d (join/candidate-480) by
default so re-running the script is 100% deterministic and idempotent.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

DEFAULT_SRC_REF = "a760263d"
KING7_DIR = Path("public/assets/gallery/kings/king7")

# Exact constants from src/world/gallery/kings/surface.ts (KING_SATIN + KING_TUNE_BY_SLOT.right_1)
SATIN_METALNESS = 0.86
SATIN_ROUGHNESS_FLOOR = 0.31
SATIN_WARM_TINT = np.array([0.92, 1.28, 2.2], dtype=np.float32)
SATIN_CAVITY_FLOOR = 0.50
SATIN_CAVITY_ROUGHNESS = 0.30
SATIN_RIDGE_GAIN = 1.08
SATIN_GRAIN_CELLS = (240.0, 900.0)
SATIN_GRAIN_ROUGHNESS = 0.07
SATIN_GRAIN_COLOUR = 0.07
SATIN_OUT_SATURATION = 0.90
SATIN_LAPIS_LIFT = np.array([0.55, 1.0, 2.8], dtype=np.float32)
SATIN_KNEE_START = 0.25
SATIN_KNEE_CEILING = 0.58

TUNE_EXPOSURE = 0.80
TUNE_ENAMEL_SAT = 1.56
TUNE_ENAMEL_GAIN = 1.12
TUNE_ENAMEL_ROUGH_CAP = 0.38
TUNE_CONTRAST = 1.42
TUNE_BLUE_LIFT = 0.50
TUNE_SATURATION = 1.06
TUNE_METAL_TINT = np.array([0.98, 1.00, 0.96], dtype=np.float32)
TUNE_BELT_CHAMFER = 0.70
TUNE_SOUTH_FACE_EXPOSURE = 0.54


def git_read_bytes(ref: str, rel_path: str) -> bytes:
    return subprocess.check_output(["git", "show", f"{ref}:{rel_path}"])


def srgb_to_linear(c: np.ndarray) -> np.ndarray:
    return np.where(c <= 0.04045, c / 12.92, np.power((c + 0.055) / 1.055, 2.4)).astype(np.float32)


def linear_to_srgb(c: np.ndarray) -> np.ndarray:
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1.0 / 2.4) - 0.055).astype(np.float32)


def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return (t * t * (3.0 - 2.0 * t)).astype(np.float32)


def king_hash(p: np.ndarray) -> np.ndarray:
    # Exact GLSL fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)
    d = p[..., 0] * 127.1 + p[..., 1] * 311.7
    v = np.sin(d) * 43758.5453
    return (v - np.floor(v)).astype(np.float32)


def king_grain(width: int, height: int) -> np.ndarray:
    ys = (np.arange(height, dtype=np.float32) + 0.5) / height
    xs = (np.arange(width, dtype=np.float32) + 0.5) / width
    u, v = np.meshgrid(xs, ys)
    uv = np.stack([u, v], axis=-1)
    c0 = np.floor(uv * SATIN_GRAIN_CELLS[0])
    c1 = np.floor(uv * SATIN_GRAIN_CELLS[1])
    h0 = king_hash(c0) - 0.5
    h1 = king_hash(c1) - 0.5
    return (h0 * 1.2 + h1 * 0.8).astype(np.float32)


def load_glb_mesh(glb_bytes: bytes) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Parse glTF 2.0 GLB and return (positions, normals, uvs, indices) in world space."""
    magic, _version, _length = struct.unpack_from("<4sII", glb_bytes, 0)
    if magic != b"glTF":
        raise ValueError("Invalid GLB magic")
    offset = 12
    json_chunk = None
    bin_chunk = None
    while offset < len(glb_bytes):
        chunk_len, chunk_type = struct.unpack_from("<I4s", glb_bytes, offset)
        offset += 8
        chunk_data = glb_bytes[offset : offset + chunk_len]
        offset += chunk_len
        if chunk_type == b"JSON":
            json_chunk = json.loads(chunk_data.decode("utf-8"))
        elif chunk_type == b"BIN\x00":
            bin_chunk = chunk_data
    assert json_chunk is not None and bin_chunk is not None

    comp_dtype = {
        5120: np.int8,
        5121: np.uint8,
        5122: np.int16,
        5123: np.uint16,
        5125: np.uint32,
        5126: np.float32,
    }
    type_count = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

    def read_accessor(idx: int) -> np.ndarray:
        acc = json_chunk["accessors"][idx]
        bv = json_chunk["bufferViews"][acc["bufferView"]]
        byte_off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        dt = np.dtype(comp_dtype[acc["componentType"]])
        n_comp = type_count[acc["type"]]
        count = acc["count"]
        stride = bv.get("byteStride")
        if stride and stride != dt.itemsize * n_comp:
            out = np.empty((count, n_comp), dtype=dt)
            for i in range(count):
                start = byte_off + i * stride
                out[i] = np.frombuffer(bin_chunk, dtype=dt, count=n_comp, offset=start)
            return out
        arr = np.frombuffer(bin_chunk, dtype=dt, count=count * n_comp, offset=byte_off)
        return arr.reshape((count, n_comp)) if n_comp > 1 else arr

    all_pos, all_nrm, all_uv, all_idx = [], [], [], []
    vert_offset = 0
    for mesh in json_chunk["meshes"]:
        for prim in mesh["primitives"]:
            attrs = prim["attributes"]
            pos = read_accessor(attrs["POSITION"]).astype(np.float32)
            nrm = read_accessor(attrs["NORMAL"]).astype(np.float32)
            uv = read_accessor(attrs["TEXCOORD_0"]).astype(np.float32)
            if "indices" in prim:
                idx = read_accessor(prim["indices"]).astype(np.int32)
            else:
                idx = np.arange(len(pos), dtype=np.int32)
            all_pos.append(pos)
            all_nrm.append(nrm)
            all_uv.append(uv)
            all_idx.append(idx + vert_offset)
            vert_offset += len(pos)

    return (
        np.concatenate(all_pos, axis=0),
        np.concatenate(all_nrm, axis=0),
        np.concatenate(all_uv, axis=0),
        np.concatenate(all_idx, axis=0).reshape(-1, 3),
    )


def rasterize_uv_attributes(
    pos: np.ndarray,
    nrm: np.ndarray,
    uv: np.ndarray,
    tris: np.ndarray,
    size: int,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Rasterize worldY and worldNormal onto a size x size UV grid (flipY=False)."""
    world_y = np.zeros((size, size), dtype=np.float32)
    world_n = np.zeros((size, size, 3), dtype=np.float32)
    covered = np.zeros((size, size), dtype=bool)

    px = uv[:, 0] * size - 0.5
    py = uv[:, 1] * size - 0.5

    x0, y0 = px[tris[:, 0]], py[tris[:, 0]]
    x1, y1 = px[tris[:, 1]], py[tris[:, 1]]
    x2, y2 = px[tris[:, 2]], py[tris[:, 2]]

    wy0, wy1, wy2 = pos[tris[:, 0], 1], pos[tris[:, 1], 1], pos[tris[:, 2], 1]
    wn0, wn1, wn2 = nrm[tris[:, 0]], nrm[tris[:, 1]], nrm[tris[:, 2]]

    min_x = np.maximum(0, np.floor(np.minimum(np.minimum(x0, x1), x2)).astype(np.int32))
    max_x = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(x0, x1), x2)).astype(np.int32))
    min_y = np.maximum(0, np.floor(np.minimum(np.minimum(y0, y1), y2)).astype(np.int32))
    max_y = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(y0, y1), y2)).astype(np.int32))

    denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    valid = np.abs(denom) > 1e-8

    for i in np.flatnonzero(valid):
        lx, hx = int(min_x[i]), int(max_x[i])
        ly, hy = int(min_y[i]), int(max_y[i])
        if lx > hx or ly > hy:
            continue
        inv_d = 1.0 / denom[i]
        gx = np.arange(lx, hx + 1, dtype=np.float32)[None, :]
        gy = np.arange(ly, hy + 1, dtype=np.float32)[:, None]
        w0 = ((y1[i] - y2[i]) * (gx - x2[i]) + (x2[i] - x1[i]) * (gy - y2[i])) * inv_d
        w1 = ((y2[i] - y0[i]) * (gx - x2[i]) + (x0[i] - x2[i]) * (gy - y2[i])) * inv_d
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not np.any(inside):
            continue
        sub_y = world_y[ly : hy + 1, lx : hx + 1]
        sub_n = world_n[ly : hy + 1, lx : hx + 1]
        sub_c = covered[ly : hy + 1, lx : hx + 1]
        sub_y[inside] = (w0 * wy0[i] + w1 * wy1[i] + w2 * wy2[i])[inside]
        nn = (
            w0[..., None] * wn0[i]
            + w1[..., None] * wn1[i]
            + w2[..., None] * wn2[i]
        )
        nlen = np.maximum(np.linalg.norm(nn, axis=-1, keepdims=True), 1e-6)
        sub_n[inside] = (nn / nlen)[inside]
        sub_c[inside] = True

    # 4-pixel bleed dilation so UV seam gutters have valid worldY and worldNormal
    for _ in range(4):
        missing = ~covered
        if not np.any(missing):
            break
        acc_y = np.zeros_like(world_y)
        acc_n = np.zeros_like(world_n)
        cnt = np.zeros((size, size), dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            sy0, sy1 = max(0, -dy), min(size, size - dy)
            sx0, sx1 = max(0, -dx), min(size, size - dx)
            ty0, ty1 = max(0, dy), min(size, size + dy)
            tx0, tx1 = max(0, dx), min(size, size + dx)
            c_src = covered[sy0:sy1, sx0:sx1]
            acc_y[ty0:ty1, tx0:tx1] += np.where(c_src, world_y[sy0:sy1, sx0:sx1], 0.0)
            acc_n[ty0:ty1, tx0:tx1] += np.where(c_src[..., None], world_n[sy0:sy1, sx0:sx1], 0.0)
            cnt[ty0:ty1, tx0:tx1] += c_src.astype(np.float32)
        fill = missing & (cnt > 0)
        world_y[fill] = acc_y[fill] / cnt[fill]
        nn = acc_n[fill]
        nlen = np.maximum(np.linalg.norm(nn, axis=-1, keepdims=True), 1e-6)
        world_n[fill] = nn / nlen
        covered[fill] = True

    return world_y, world_n, covered


def decode_rgbm_pow4(rgba_u8: np.ndarray, peak_range: float) -> np.ndarray:
    f = rgba_u8.astype(np.float32) / 255.0
    m = f[..., 3:4]
    return f[..., :3] * (m * m * m * m) * peak_range


def encode_rgbm_pow4(rgb_lin: np.ndarray, peak_range: float) -> np.ndarray:
    rgb = np.maximum(rgb_lin, 0.0) / max(peak_range, 1e-6)
    max_c = np.max(rgb, axis=-1, keepdims=True)
    m = np.clip(np.power(np.maximum(max_c, 0.0), 0.25), 0.0, 1.0)
    m_u8 = np.clip(np.ceil(m * 255.0), 0.0, 255.0)
    m_q = m_u8 / 255.0
    denom = np.maximum(m_q * m_q * m_q * m_q, 1e-12)
    rgb_q = np.where(m_u8 > 0, np.clip(rgb / denom, 0.0, 1.0), 0.0)
    out = np.empty((*rgb.shape[:2], 4), dtype=np.uint8)
    out[..., :3] = np.clip(np.floor(rgb_q * 255.0 + 0.5), 0, 255).astype(np.uint8)
    out[..., 3] = m_u8[..., 0].astype(np.uint8)
    return out


def bake_king7(src_ref: str, out_dir: Path) -> None:
    print(f"[bake_king7] Reading unbaked King 7 sources from git ref {src_ref}...")
    glb_bytes = git_read_bytes(src_ref, "public/assets/gallery/kings/king7/king7.glb")
    albedo_img = Image.open(io.BytesIO(git_read_bytes(src_ref, "public/assets/gallery/kings/king7/king7_albedo.png"))).convert("RGB")
    orm_img = Image.open(io.BytesIO(git_read_bytes(src_ref, "public/assets/gallery/kings/king7/king7_orm.png"))).convert("RGB")
    f_l2_img = Image.open(io.BytesIO(git_read_bytes(src_ref, "public/assets/gallery/kings/king7/king7_fires_left2.png"))).convert("RGBA")
    f_r2_img = Image.open(io.BytesIO(git_read_bytes(src_ref, "public/assets/gallery/kings/king7/king7_fires_right2.png"))).convert("RGBA")
    f_l2_meta = json.loads(git_read_bytes(src_ref, "public/assets/gallery/kings/king7/king7_fires_left2.json"))
    f_r2_meta = json.loads(git_read_bytes(src_ref, "public/assets/gallery/kings/king7/king7_fires_right2.json"))

    pos, nrm, uv, tris = load_glb_mesh(glb_bytes)
    print(f"[bake_king7] Loaded GLB: {len(pos)} verts, {len(tris)} tris")

    # 1. Rasterize worldY & worldNormal at 1024 (then upsample worldY to 2048 for fast, exact footDust)
    wy_1024, wn_1024, _ = rasterize_uv_attributes(pos, nrm, uv, tris, 1024)
    wy_2048 = np.array(Image.fromarray(wy_1024, mode="F").resize((2048, 2048), resample=Image.BILINEAR), dtype=np.float32)

    # 2. Bake albedo & ORM offline (exact match of surface.ts #include <metalnessmap_fragment>)
    albedo_srgb = np.asarray(albedo_img, dtype=np.float32) / 255.0
    diff_lin = srgb_to_linear(albedo_srgb)
    orm_f = np.asarray(orm_img, dtype=np.float32) / 255.0
    ao = orm_f[..., 0]
    rough = orm_f[..., 1]
    metal = orm_f[..., 2]

    king_cavity = 1.0 - smoothstep(0.05, 0.60, ao)
    grain = king_grain(2048, 2048)

    king_blue_raw = smoothstep(0.0, 0.03, diff_lin[..., 2] - np.maximum(diff_lin[..., 0], diff_lin[..., 1]))
    king_paint = np.maximum(1.0 - metal, king_blue_raw)
    king_luma = diff_lin[..., 0] * 0.2126 + diff_lin[..., 1] * 0.7152 + diff_lin[..., 2] * 0.0722
    king_enamel = np.maximum(
        king_luma[..., None] + (diff_lin - king_luma[..., None]) * TUNE_ENAMEL_SAT,
        0.0,
    ) * TUNE_ENAMEL_GAIN
    king_blue = king_blue_raw * (1.0 - metal)
    lapis_mul = 1.0 + (SATIN_LAPIS_LIFT - 1.0) * TUNE_BLUE_LIFT
    king_enamel = king_enamel * (1.0 + (lapis_mul[None, None, :] - 1.0) * king_blue[..., None])

    gold_tint = SATIN_WARM_TINT * TUNE_METAL_TINT
    cavity_scale = SATIN_RIDGE_GAIN + (SATIN_CAVITY_FLOOR - SATIN_RIDGE_GAIN) * king_cavity
    king_gold = (
        diff_lin
        * gold_tint[None, None, :]
        * cavity_scale[..., None]
        * (1.0 + SATIN_GRAIN_COLOUR * grain)[..., None]
    )

    baked_diff = king_gold * (1.0 - king_paint[..., None]) + king_enamel * king_paint[..., None]

    baked_rough = np.clip(
        rough + king_cavity * SATIN_CAVITY_ROUGHNESS + grain * SATIN_GRAIN_ROUGHNESS,
        SATIN_ROUGHNESS_FLOOR,
        1.0,
    )
    baked_rough = baked_rough * (1.0 - king_paint) + np.minimum(baked_rough, TUNE_ENAMEL_ROUGH_CAP) * king_paint

    # Foot limestone dust patina (worldY < -2.64)
    foot_mask = wy_2048 < -2.64
    foot_dust = np.where(
        foot_mask,
        smoothstep(-2.64, -2.86, wy_2048) * (0.42 + 0.30 * king_cavity),
        0.0,
    )
    dust_col = np.array([0.18, 0.13, 0.085], dtype=np.float32)
    baked_diff = baked_diff * (1.0 - 0.56 * foot_dust[..., None]) + dust_col[None, None, :] * (0.56 * foot_dust[..., None])
    baked_rough = baked_rough * (1.0 - 0.72 * foot_dust) + 0.88 * (0.72 * foot_dust)
    baked_metal = metal * (1.0 - 0.68 * foot_dust) * SATIN_METALNESS

    # Apply partial south-flank exposure onto albedo (scales metallic F0 specular as well as diffuse)
    wn_2048_z = np.array(Image.fromarray(wn_1024[..., 2], mode="F").resize((2048, 2048), resample=Image.BILINEAR), dtype=np.float32)
    south_t_2048 = smoothstep(0.05, 0.50, -wn_2048_z)
    south_albedo_mul = 1.0 + (np.sqrt(TUNE_SOUTH_FACE_EXPOSURE) - 1.0) * south_t_2048
    baked_diff = baked_diff * (np.sqrt(TUNE_EXPOSURE) * south_albedo_mul)[..., None]

    albedo_out_u8 = np.clip(np.floor(linear_to_srgb(baked_diff) * 255.0 + 0.5), 0, 255).astype(np.uint8)
    orm_out_u8 = np.empty((2048, 2048, 3), dtype=np.uint8)
    orm_out_u8[..., 0] = np.asarray(orm_img, dtype=np.uint8)[..., 0]
    orm_out_u8[..., 1] = np.clip(np.floor(np.clip(baked_rough, 0.0, 1.0) * 255.0 + 0.5), 0, 255).astype(np.uint8)
    orm_out_u8[..., 2] = np.clip(np.floor(np.clip(baked_metal, 0.0, 1.0) * 255.0 + 0.5), 0, 255).astype(np.uint8)

    # 3. Bake remaining exposure, south-flank exposure, belt chamfer, outSaturation, and contrast/knee shaping into firelight maps
    south_t = smoothstep(0.05, 0.50, -wn_1024[..., 2])
    south_exp = 1.0 + (np.sqrt(TUNE_SOUTH_FACE_EXPOSURE) - 1.0) * south_t
    slot_exp = np.sqrt(TUNE_EXPOSURE) * south_exp

    # Belt chamfer lift (surface.ts beltChamferCode: y in [-0.62, -0.18], worldNormal.y > 0.1)
    belt_y = smoothstep(-0.62, -0.44, wy_1024) * (1.0 - smoothstep(-0.34, -0.18, wy_1024))
    belt_up = smoothstep(0.10, 0.65, wn_1024[..., 1])
    belt_boost = 1.0 + (TUNE_BELT_CHAMFER * 0.45) * belt_y * belt_up

    l2_lin = decode_rgbm_pow4(np.asarray(f_l2_img, dtype=np.uint8), float(f_l2_meta["range"]))
    r2_lin = decode_rgbm_pow4(np.asarray(f_r2_img, dtype=np.uint8), float(f_r2_meta["range"]))

    # Apply outSaturation (0.90 * 1.06 = 0.954) to the orange firelight irradiance (matches outgoingLight desaturation)
    out_sat = SATIN_OUT_SATURATION * TUNE_SATURATION
    def apply_out_sat(rgb: np.ndarray) -> np.ndarray:
        luma = rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722
        return np.maximum(luma[..., None] + (rgb - luma[..., None]) * out_sat, 0.0)

    l2_lin = apply_out_sat(l2_lin)
    r2_lin = apply_out_sat(r2_lin)

    # Estimate combined firelight magnitude to bake the local contrast (1.42) & soft knee (0.25 -> 0.58) curve
    total_lin = (l2_lin + r2_lin) * (slot_exp * belt_boost)[..., None]
    approx_out = np.max(total_lin, axis=-1) * 0.48
    nz = approx_out > 1e-4
    c_val = np.where(nz, SATIN_KNEE_START * np.power(np.maximum(approx_out, 1e-4) / SATIN_KNEE_START, TUNE_CONTRAST), 0.0)
    span = SATIN_KNEE_CEILING - SATIN_KNEE_START
    k_val = np.where(
        c_val > SATIN_KNEE_START,
        SATIN_KNEE_START + span * (1.0 - np.exp(-(c_val - SATIN_KNEE_START) / span)),
        c_val,
    )
    curve_gain = np.where(nz, np.clip(k_val / np.maximum(approx_out, 1e-4), 0.15, 1.8), 1.0)

    final_scale = (slot_exp * belt_boost * curve_gain)[..., None]
    l2_baked = l2_lin * final_scale
    r2_baked = r2_lin * final_scale

    l2_out_u8 = encode_rgbm_pow4(l2_baked, float(f_l2_meta["range"]))
    r2_out_u8 = encode_rgbm_pow4(r2_baked, float(f_r2_meta["range"]))

    out_dir.mkdir(parents=True, exist_ok=True)
    Image.fromarray(albedo_out_u8, mode="RGB").save(out_dir / "king7_albedo.png", format="PNG", optimize=True)
    Image.fromarray(orm_out_u8, mode="RGB").save(out_dir / "king7_orm.png", format="PNG", optimize=True)
    Image.fromarray(l2_out_u8, mode="RGBA").save(out_dir / "king7_fires_left2.png", format="PNG", optimize=True)
    Image.fromarray(r2_out_u8, mode="RGBA").save(out_dir / "king7_fires_right2.png", format="PNG", optimize=True)

    # 4. Sync king7/manifest.json exact bytes & sha256 for every file
    manifest_path = out_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    for entry in manifest["files"]:
        p = Path(entry["path"])
        data = p.read_bytes()
        entry["bytes"] = len(data)
        entry["sha256"] = hashlib.sha256(data).hexdigest()
        if isinstance(entry.get("size"), int):
            entry["size"] = [2048, 2048]
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")

    for name in ("king7_albedo.png", "king7_orm.png", "king7_fires_left2.png", "king7_fires_right2.png"):
        p = out_dir / name
        print(f"[bake_king7] Wrote {p} ({p.stat().st_size} B, sha256={hashlib.sha256(p.read_bytes()).hexdigest()[:16]}...)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--src-ref", default=DEFAULT_SRC_REF)
    parser.add_argument("--out-dir", type=Path, default=KING7_DIR)
    args = parser.parse_args()
    bake_king7(args.src_ref, args.out_dir)


if __name__ == "__main__":
    main()
