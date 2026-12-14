#!/usr/bin/env python3
"""Offline Rule 56 map script for hands.in-the-hand-torch (Trial 35 burlap weave pass).

Reads the pre-Trial-35 base maps from git ref a8848e89 (or --base-dir) and
public/assets/tools/torch/torch.glb, runs the deterministic warm oiled coarse
woven burlap pass (matching DS T1), and writes public/assets/tools/torch/maps/
torch_{albedo,normal,orm}.png. Plain numpy/PIL (no Blender/bpy).

Original Blender base bake (pipeline/blender/tools/ on agent/tools-blender) is
held outside the repo because bpy scripts cannot be committed.
"""
import argparse
import io
import json
import math
import struct
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_BASE_REF = "a8848e89"
DEFAULT_OUT_DIR = REPO_ROOT / "public/assets/tools/torch/maps"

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
    glb_path = REPO_ROOT / "public/assets/tools/torch/torch.glb"
    data = glb_path.read_bytes()
    json_len = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20:20 + json_len])
    bin_data = data[20 + json_len + 8:]

    def read_acc(idx):
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        cnt = acc["count"]
        ct = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[acc["componentType"]]
        nc = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        return np.frombuffer(bin_data, dtype=ct, count=cnt * nc, offset=off).reshape(cnt, nc)

    prim = gltf["meshes"][0]["primitives"][0]
    pos = read_acc(prim["attributes"]["POSITION"]).astype(np.float32)
    uv = read_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
    idx = read_acc(prim["indices"]).reshape(-1, 3)

    alb_orig = load_png(REPO_ROOT, base_dir, base_ref, "public/assets/tools/torch/maps/torch_albedo.png", "torch_albedo.png")
    orm_orig = load_png(REPO_ROOT, base_dir, base_ref, "public/assets/tools/torch/maps/torch_orm.png", "torch_orm.png")
    nrm_orig = load_png(REPO_ROOT, base_dir, base_ref, "public/assets/tools/torch/maps/torch_normal.png", "torch_normal.png")

    H, W = alb_orig.shape[:2]
    
    # Rasterize 3D position for head triangles (any vertex y > 0.145)
    pos_map = np.zeros((H, W, 3), dtype=np.float32)
    cov_map = np.zeros((H, W), dtype=np.uint8)
    uv_px = np.stack([uv[:, 0] * (W - 1), uv[:, 1] * (H - 1)], axis=1)
    
    for t in idx:
        i0, i1, i2 = t
        if max(pos[i0, 1], pos[i1, 1], pos[i2, 1]) < 0.145:
            continue
        x0, y0 = uv_px[i0]
        x1, y1 = uv_px[i1]
        x2, y2 = uv_px[i2]
        xmin = max(0, int(math.floor(min(x0, x1, x2))))
        xmax = min(W - 1, int(math.ceil(max(x0, x1, x2))))
        ymin = max(0, int(math.floor(min(y0, y1, y2))))
        ymax = min(H - 1, int(math.ceil(max(y0, y1, y2))))
        if xmax < xmin or ymax < ymin:
            continue
        denom = (y1 - y2)*(x0 - x2) + (x2 - x1)*(y0 - y2)
        if abs(denom) < 1e-8:
            continue
        xs = np.arange(xmin, xmax + 1, dtype=np.float32)
        ys = np.arange(ymin, ymax + 1, dtype=np.float32)
        gx, gy = np.meshgrid(xs, ys)
        w0 = ((y1 - y2)*(gx - x2) + (x2 - x1)*(gy - y2)) / denom
        w1 = ((y2 - y0)*(gx - x2) + (x0 - x2)*(gy - y2)) / denom
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not np.any(inside):
            continue
        p = w0[inside][:, None]*pos[i0] + w1[inside][:, None]*pos[i1] + w2[inside][:, None]*pos[i2]
        pos_map[ymin:ymax+1, xmin:xmax+1][inside] = p
        cov_map[ymin:ymax+1, xmin:xmax+1][inside] = 1
    
    # Dilate 3px into UV bleed margins
    for _ in range(3):
        empty = cov_map == 0
        for dy, dx in [(-1,0),(1,0),(0,-1),(0,1)]:
            shifted = np.roll(np.roll(cov_map, dy, axis=0), dx, axis=1)
            fill = empty & (shifted > 0)
            if np.any(fill):
                pos_map[fill] = np.roll(np.roll(pos_map, dy, axis=0), dx, axis=1)[fill]
                cov_map[fill] = 1
                empty = cov_map == 0
    
    # Strict burlap mask: head (y > 0.148), non-metallic (ORM.B < 55), and preserve glowing orange ember cracks!
    is_head = (cov_map > 0) & (pos_map[:, :, 1] > 0.148)
    is_nonmetal = orm_orig[:, :, 2] < 55.0
    is_ember = (alb_orig[:, :, 0] > 65.0) & ((alb_orig[:, :, 0] - alb_orig[:, :, 1]) > 22.0) & ((alb_orig[:, :, 0] - alb_orig[:, :, 2]) > 35.0)
    burlap_mask = is_head & is_nonmetal & (~is_ember)
    print(f"Burlap pixels: {burlap_mask.sum()}, preserved ember pixels: {(is_head & is_nonmetal & is_ember).sum()}")
    
    # Deterministic 3D noise helpers
    def hash3(ix, iy, iz, seed=0):
        h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1597334677) & 0xFFFFFFFF
        h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((h ^ (h >> 16)) & 0xFFFFFF) / float(0x1000000)
    
    def noise3(x, y, z, seed=0):
        ix = np.floor(x).astype(np.int64)
        iy = np.floor(y).astype(np.int64)
        iz = np.floor(z).astype(np.int64)
        fx = x - ix; fy = y - iy; fz = z - iz
        ux = fx*fx*(3.0 - 2.0*fx)
        uy = fy*fy*(3.0 - 2.0*fy)
        uz = fz*fz*(3.0 - 2.0*fz)
        c000 = hash3(ix,   iy,   iz,   seed); c100 = hash3(ix+1, iy,   iz,   seed)
        c010 = hash3(ix,   iy+1, iz,   seed); c110 = hash3(ix+1, iy+1, iz,   seed)
        c001 = hash3(ix,   iy,   iz+1, seed); c101 = hash3(ix+1, iy,   iz+1, seed)
        c011 = hash3(ix,   iy+1, iz+1, seed); c111 = hash3(ix+1, iy+1, iz+1, seed)
        x00 = c000*(1-ux) + c100*ux; x10 = c010*(1-ux) + c110*ux
        x01 = c001*(1-ux) + c101*ux; x11 = c011*(1-ux) + c111*ux
        return (x00*(1-uy) + x10*uy)*(1-uz) + (x01*(1-uy) + x11*uy)*uz
    
    def fbm3(x, y, z, seed=0):
        return (0.55 * noise3(x, y, z, seed)
              + 0.30 * noise3(x*2.03 + 4.1, y*2.03 - 2.7, z*2.03 + 3.3, seed+17)
              + 0.15 * noise3(x*4.11 - 1.9, y*4.11 + 6.2, z*4.11 - 5.1, seed+31))
    
    P = pos_map[burlap_mask]
    px, py, pz = P[:, 0], P[:, 1], P[:, 2]
    theta = np.arctan2(pz, px)
    rad = np.sqrt(px*px + pz*pz)
    
    # Organic cloth-stuffing warp distortion
    warp_d = (fbm3(px * 45.0, py * 45.0, pz * 45.0, seed=107) - 0.5) * 0.0055
    weft_d = (fbm3(px * 45.0 + 9.2, py * 45.0 - 4.1, pz * 45.0 + 2.3, seed=223) - 0.5) * 0.0055
    
    # Coarse burlap plain-weave (~2.8 mm thread pitch)
    # Arc coordinate around cylinder (~0.042m radius -> circumference ~0.264m -> ~90 threads around)
    u_arc = theta * 0.042 + warp_d
    v_ht  = py + weft_d
    pitch = 0.0029
    phase_u = (u_arc / pitch) * 2.0 * math.pi
    phase_v = (v_ht  / pitch) * 2.0 * math.pi
    
    # Plain weave: alternating over-under threads with distinct coarse fiber ridges
    su = np.cos(phase_u)
    sv = np.cos(phase_v)
    thread_u = np.clip(0.5 + 0.5 * su, 0.0, 1.0) ** 0.75
    thread_v = np.clip(0.5 + 0.5 * sv, 0.0, 1.0) ** 0.75
    # Checkerboard over-under modulation
    check = np.sign(np.sin(phase_u * 0.5) * np.sin(phase_v * 0.5))
    weave_h = np.maximum(thread_u * (0.85 + 0.15 * check), thread_v * (0.85 - 0.15 * check))
    # Fine jute fiber noise along threads
    fiber_n = fbm3(px * 260.0, py * 260.0, pz * 260.0, seed=331)
    weave_h = np.clip(weave_h * (0.84 + 0.30 * fiber_n), 0.0, 1.0)
    
    # Oil-soaked & soot blotchiness (DS T1: warm oiled tan in lower/mid cage, dark char near top flame opening)
    oil_stain = fbm3(px * 38.0, py * 38.0, pz * 38.0, seed=419)
    # Height-based char gradient: warm tan for y in [0.155..0.242], grading into dark soot/char for y > 0.248
    char_grad = np.clip((py - 0.238 + (oil_stain - 0.5) * 0.028) / 0.036, 0.0, 1.0)
    # Slight darkening right at bottom collar seam (y < 0.168)
    base_seam = np.clip((0.168 - py) / 0.015, 0.0, 1.0) * 0.35
    
    # DS T1 warm oiled khaki/tan burlap color
    # Thread crowns: sRGB ~[138, 114, 80], troughs: ~[76, 60, 40]
    tan_r = 76.0 + 66.0 * weave_h + 14.0 * (oil_stain - 0.5)
    tan_g = 60.0 + 56.0 * weave_h + 11.0 * (oil_stain - 0.5)
    tan_b = 40.0 + 40.0 * weave_h +  7.0 * (oil_stain - 0.5)
    
    # Oil-soaked darker patches
    oil_dark = 1.0 - 0.24 * np.clip((0.52 - oil_stain) * 2.5, 0.0, 1.0) - base_seam
    tan_r *= oil_dark; tan_g *= oil_dark; tan_b *= oil_dark
    
    # Charred top color (~[30, 20, 14])
    char_r = 28.0 + 14.0 * weave_h
    char_g = 19.0 + 10.0 * weave_h
    char_b = 13.0 +  7.0 * weave_h
    
    new_r = tan_r * (1.0 - char_grad) + char_r * char_grad
    new_g = tan_g * (1.0 - char_grad) + char_g * char_grad
    new_b = tan_b * (1.0 - char_grad) + char_b * char_grad
    
    alb_out = alb_orig.copy()
    alb_out[burlap_mask, 0] = np.clip(new_r, 0.0, 255.0)
    alb_out[burlap_mask, 1] = np.clip(new_g, 0.0, 255.0)
    alb_out[burlap_mask, 2] = np.clip(new_b, 0.0, 255.0)
    
    # Lift crushed AO on open burlap bulges (DS T1 shows crisp light hitting the woven tan cloth between straps)
    orm_out = orm_orig.copy()
    orig_ao = orm_orig[burlap_mask, 0]
    # Keep relative strap-shadowing from original AO, but lift range from [80..160] -> [155..238]
    lifted_ao = np.clip(125.0 + orig_ao * 0.65, 145.0, 238.0) * (0.82 + 0.18 * weave_h) * (1.0 - 0.28 * char_grad)
    rough_s = (0.86 + 0.08 * (1.0 - weave_h) - 0.05 * np.clip(0.5 - oil_stain, 0.0, 0.5)) * 255.0
    orm_out[burlap_mask, 0] = np.clip(lifted_ao, 95.0, 245.0)
    orm_out[burlap_mask, 1] = np.clip(rough_s, 190.0, 250.0)
    orm_out[burlap_mask, 2] = 0.0
    
    # Add coarse burlap weave bump to torch_normal.png
    h_img = np.zeros((H, W), dtype=np.float32)
    h_img[burlap_mask] = weave_h
    gx = (np.roll(h_img, -1, axis=1) - np.roll(h_img, 1, axis=1)) * 0.5
    gy = (np.roll(h_img, -1, axis=0) - np.roll(h_img, 1, axis=0)) * 0.5
    inner = (burlap_mask
             & np.roll(burlap_mask, 1, axis=0) & np.roll(burlap_mask, -1, axis=0)
             & np.roll(burlap_mask, 1, axis=1) & np.roll(burlap_mask, -1, axis=1))
    
    strength = 2.2
    nrm_out = nrm_orig.copy()
    nx0 = (nrm_orig[:, :, 0] / 255.0) * 2.0 - 1.0
    ny0 = (nrm_orig[:, :, 1] / 255.0) * 2.0 - 1.0
    nz0 = (nrm_orig[:, :, 2] / 255.0) * 2.0 - 1.0
    nx1 = nx0 - gx * strength
    ny1 = ny0 - gy * strength
    nz1 = nz0
    nl = np.sqrt(nx1*nx1 + ny1*ny1 + nz1*nz1) + 1e-8
    nx1 /= nl; ny1 /= nl; nz1 /= nl
    nrm_out[inner, 0] = np.clip((nx1[inner] * 0.5 + 0.5) * 255.0, 0.0, 255.0)
    nrm_out[inner, 1] = np.clip((ny1[inner] * 0.5 + 0.5) * 255.0, 0.0, 255.0)
    nrm_out[inner, 2] = np.clip((nz1[inner] * 0.5 + 0.5) * 255.0, 0.0, 255.0)
    

    if check_only:
        check_pixel_identical(alb_out, out_dir / "torch_albedo.png", "torch_albedo.png")
        check_pixel_identical(orm_out, out_dir / "torch_orm.png", "torch_orm.png")
        check_pixel_identical(nrm_out, out_dir / "torch_normal.png", "torch_normal.png")
    else:
        out_dir.mkdir(parents=True, exist_ok=True)
        Image.fromarray(alb_out.astype(np.uint8)).save(out_dir / "torch_albedo.png", optimize=True)
        Image.fromarray(orm_out.astype(np.uint8)).save(out_dir / "torch_orm.png", optimize=True)
        Image.fromarray(nrm_out.astype(np.uint8)).save(out_dir / "torch_normal.png", optimize=True)


def main() -> None:
    ap = argparse.ArgumentParser(description="Bake torch PBR maps (Trial 35 burlap weave pass).")
    ap.add_argument("--base-dir", type=Path, default=None, help="Optional directory containing base PNGs.")
    ap.add_argument("--base-ref", default=DEFAULT_BASE_REF, help="Git ref for base PNGs when --base-dir is omitted.")
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR, help="Output directory for baked PNGs.")
    ap.add_argument("--check", action="store_true", help="Verify 0 differing pixels against committed PNGs without overwriting.")
    args = ap.parse_args()
    run(args.base_dir, args.base_ref, args.out_dir, args.check)


if __name__ == "__main__":
    main()
