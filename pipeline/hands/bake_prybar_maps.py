#!/usr/bin/env python3
"""Offline Rule 56 map script for hands.in-the-hand-pry-bar (Trial 34 forged steel pass).

Reads the pre-Trial-34 base maps from git ref f1bc5d8b (or --base-dir) and
public/assets/tools/prybar/prybar.glb, runs the deterministic forged hammered
iron patina and DS P1 scraped steel wear pass, and writes
public/assets/tools/prybar/maps/prybar_{albedo,normal,orm}.png.
Plain numpy/PIL (no Blender/bpy).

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
DEFAULT_BASE_REF = "f1bc5d8b"
DEFAULT_OUT_DIR = REPO_ROOT / "public/assets/tools/prybar/maps"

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
    glb_path = REPO_ROOT / "public/assets/tools/prybar/prybar.glb"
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
    nrm = read_acc(prim["attributes"]["NORMAL"]).astype(np.float32)
    uv = read_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
    idx = read_acc(prim["indices"]).reshape(-1, 3)

    alb_orig = load_png(REPO_ROOT, base_dir, base_ref, "public/assets/tools/prybar/maps/prybar_albedo.png", "prybar_albedo.png")
    orm_orig = load_png(REPO_ROOT, base_dir, base_ref, "public/assets/tools/prybar/maps/prybar_orm.png", "prybar_orm.png")
    nrm_orig = load_png(REPO_ROOT, base_dir, base_ref, "public/assets/tools/prybar/maps/prybar_normal.png", "prybar_normal.png")

    H, W = alb_orig.shape[:2]
    
    # Rasterize 3D position and normal into UV space
    pos_map = np.zeros((H, W, 3), dtype=np.float32)
    nrm_map = np.zeros((H, W, 3), dtype=np.float32)
    cov_map = np.zeros((H, W), dtype=np.uint8)
    
    uv_px = np.stack([uv[:, 0] * (W - 1), uv[:, 1] * (H - 1)], axis=1)
    
    for t in idx:
        i0, i1, i2 = t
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
        ww0 = w0[inside][:, None]
        ww1 = w1[inside][:, None]
        ww2 = w2[inside][:, None]
        p = ww0 * pos[i0] + ww1 * pos[i1] + ww2 * pos[i2]
        n = ww0 * nrm[i0] + ww1 * nrm[i1] + ww2 * nrm[i2]
        nl = np.linalg.norm(n, axis=1, keepdims=True) + 1e-8
        n /= nl
        sub_cov = cov_map[ymin:ymax+1, xmin:xmax+1]
        sub_pos = pos_map[ymin:ymax+1, xmin:xmax+1]
        sub_nrm = nrm_map[ymin:ymax+1, xmin:xmax+1]
        sub_pos[inside] = p
        sub_nrm[inside] = n
        sub_cov[inside] = 1
    
    # Dilate 3px into UV bleed margins so mipmaps stay clean
    for _ in range(3):
        empty = cov_map == 0
        for dy, dx in [(-1,0),(1,0),(0,-1),(0,1)]:
            shifted_cov = np.roll(np.roll(cov_map, dy, axis=0), dx, axis=1)
            fill = empty & (shifted_cov > 0)
            if np.any(fill):
                pos_map[fill] = np.roll(np.roll(pos_map, dy, axis=0), dx, axis=1)[fill]
                nrm_map[fill] = np.roll(np.roll(nrm_map, dy, axis=0), dx, axis=1)[fill]
                cov_map[fill] = 1
                empty = cov_map == 0
    
    # Strict steel mask: metallic in ORM (B > 165) and NOT yellow brass (R - B < 28) and covered by mesh
    is_metal = orm_orig[:, :, 2] > 165.0
    is_brass = is_metal & ((alb_orig[:, :, 0] - alb_orig[:, :, 2]) > 26.0)
    steel_mask = (cov_map > 0) & is_metal & (~is_brass)
    print(f"Steel pixels: {steel_mask.sum()} / {H*W}")
    
    # Deterministic 3D value noise & cellular dimple helpers
    def hash3(ix, iy, iz, seed=0):
        h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1597334677) & 0xFFFFFFFF
        h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((h ^ (h >> 16)) & 0xFFFFFF) / float(0x1000000)
    
    def noise3(x, y, z, seed=0):
        ix = np.floor(x).astype(np.int64)
        iy = np.floor(y).astype(np.int64)
        iz = np.floor(z).astype(np.int64)
        fx = x - ix; fy = y - iy; fz = z - iz
        ux = fx * fx * (3.0 - 2.0 * fx)
        uy = fy * fy * (3.0 - 2.0 * fy)
        uz = fz * fz * (3.0 - 2.0 * fz)
        c000 = hash3(ix,   iy,   iz,   seed)
        c100 = hash3(ix+1, iy,   iz,   seed)
        c010 = hash3(ix,   iy+1, iz,   seed)
        c110 = hash3(ix+1, iy+1, iz,   seed)
        c001 = hash3(ix,   iy,   iz+1, seed)
        c101 = hash3(ix+1, iy,   iz+1, seed)
        c011 = hash3(ix,   iy+1, iz+1, seed)
        c111 = hash3(ix+1, iy+1, iz+1, seed)
        x00 = c000*(1-ux) + c100*ux
        x10 = c010*(1-ux) + c110*ux
        x01 = c001*(1-ux) + c101*ux
        x11 = c011*(1-ux) + c111*ux
        y0 = x00*(1-uy) + x10*uy
        y1 = x01*(1-uy) + x11*uy
        return y0*(1-uz) + y1*uz
    
    def fbm3(x, y, z, seed=0):
        return (0.55 * noise3(x, y, z, seed)
              + 0.30 * noise3(x*2.03 + 7.1, y*2.03 - 3.4, z*2.03 + 1.9, seed+17)
              + 0.15 * noise3(x*4.11 - 2.3, y*4.11 + 5.7, z*4.11 - 8.2, seed+31))
    
    def worley_dimple3(x, y, z, seed=101):
        # Cellular distance to nearest hammer peen center -> 0 at dimple pit, 1 at rim
        ix = np.floor(x).astype(np.int64)
        iy = np.floor(y).astype(np.int64)
        iz = np.floor(z).astype(np.int64)
        min_d2 = np.full_like(x, 10.0)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    cx = ix + dx + 0.15 + 0.70 * hash3(ix+dx, iy+dy, iz+dz, seed)
                    cy = iy + dy + 0.15 + 0.70 * hash3(ix+dx, iy+dy, iz+dz, seed+13)
                    cz = iz + dz + 0.15 + 0.70 * hash3(ix+dx, iy+dy, iz+dz, seed+29)
                    d2 = (x - cx)**2 + (y - cy)**2 + (z - cz)**2
                    min_d2 = np.minimum(min_d2, d2)
        return np.clip(np.sqrt(min_d2), 0.0, 1.0)
    
    # Extract steel coordinates
    P = pos_map[steel_mask]
    N = nrm_map[steel_mask]
    px, py, pz = P[:, 0], P[:, 1], P[:, 2]
    nx, ny, nz = N[:, 0], N[:, 1], N[:, 2]
    
    # 1. Forged hammered dimples (~5.5 mm primary + ~2.2 mm secondary scale, tighter & less blotchy than v1)
    dimple1 = worley_dimple3(px * 185.0, py * 185.0, pz * 185.0, seed=101)
    dimple2 = worley_dimple3(px * 380.0, py * 380.0, pz * 380.0, seed=211)
    hammer_height = 0.60 * (dimple1 ** 1.25) + 0.40 * (dimple2 ** 1.15)
    scale_fbm = fbm3(px * 115.0, py * 115.0, pz * 115.0, seed=307)
    rust_fbm  = fbm3(px * 75.0 + 3.1, py * 75.0 - 1.7, pz * 75.0 + 5.2, seed=409)
    
    # 2. Localized DS P1 scraped bright steel wear zones:
    # (a) Upper gooseneck outer shoulder & top ridge (signature DS P1 bright scraped gouge)
    shoulder_zone = np.clip((py - 0.148) / 0.042, 0.0, 1.0) * np.clip(1.0 - np.abs(pz - 0.016) / 0.038, 0.0, 1.0)
    shoulder_facing = np.clip(0.50 * ny + 0.35 * np.abs(nx) + 0.25 * np.maximum(0.0, -nz) + 0.35, 0.0, 1.0)
    # Directional scrape streaks along the curve
    scrape_streaks = fbm3(px * 290.0, py * 60.0, pz * 210.0, seed=521)
    scrape_patch   = fbm3(px * 90.0,  py * 55.0, pz * 90.0,  seed=613)
    shoulder_scrape = np.clip((shoulder_zone * shoulder_facing * 1.42 + scrape_patch * 0.52 - 0.86) * 3.8, 0.0, 1.0)
    shoulder_scrape *= np.clip((scrape_streaks - 0.32) * 3.4, 0.0, 1.0)
    
    # (b) Split claw tips & bevels (ground/scraped raw steel)
    claw_zone = np.clip((pz - 0.046) / 0.022, 0.0, 1.0) * np.clip((0.174 - py) / 0.032, 0.0, 1.0)
    claw_noise = fbm3(px * 240.0, py * 150.0, pz * 240.0, seed=733)
    claw_scrape = np.clip((claw_zone * 1.45 + claw_noise * 0.42 - 0.62) * 3.4, 0.0, 1.0)
    
    # (c) Subtle hex-bar corner edge wear along upper exposed shaft (between belt loop and hook)
    shaft_zone = np.clip((py - 0.035) / 0.025, 0.0, 1.0) * np.clip((0.185 - py) / 0.025, 0.0, 1.0) * np.clip((0.025 - pz) / 0.020, 0.0, 1.0)
    r_axis = np.sqrt(px*px + pz*pz)
    corner_band = np.clip((r_axis - 0.0084) / 0.0020, 0.0, 1.0)
    edge_noise = fbm3(px * 340.0, py * 95.0, pz * 340.0, seed=827)
    edge_scrape = shaft_zone * corner_band * np.clip((edge_noise - 0.52) * 3.6, 0.0, 1.0) * 0.72
    
    # (d) Fine isolated scratches across the forged iron
    fine_scratch_n = noise3(px * 520.0, py * 115.0, pz * 520.0, seed=911)
    fine_scratch = np.clip((fine_scratch_n - 0.83) * 5.2, 0.0, 1.0) * 0.48
    
    # Combined scraped raw-steel mask (0 = dark forged charcoal iron, 1 = bright scraped silver steel)
    scrape = np.clip(np.maximum.reduce([shoulder_scrape, claw_scrape, edge_scrape, fine_scratch]), 0.0, 1.0)
    
    # 3. Build new Albedo for steel pixels
    # Forged charcoal-black iron base (DS P1: tight, heavy wrought iron, low blotchiness)
    iron_val = 38.0 + 14.0 * hammer_height + 10.0 * (scale_fbm - 0.5)
    # Subtle warm rust/ochre patina in hammered pits & low spots
    pit_mask = np.clip(1.0 - hammer_height * 1.30, 0.0, 1.0)
    rust_amt = pit_mask * np.clip((rust_fbm - 0.46) * 2.1, 0.0, 1.0)
    
    iron_r = iron_val + 3.5 + rust_amt * 22.0
    iron_g = iron_val + 1.0 + rust_amt * 9.0
    iron_b = iron_val - 1.5 - rust_amt * 4.0
    
    # Bright scraped raw steel (cool silver-grey, ~186-228)
    steel_val = 186.0 + 42.0 * scrape_streaks
    steel_r = steel_val - 2.0
    steel_g = steel_val
    steel_b = steel_val + 6.0
    
    new_r = iron_r * (1.0 - scrape) + steel_r * scrape
    new_g = iron_g * (1.0 - scrape) + steel_g * scrape
    new_b = iron_b * (1.0 - scrape) + steel_b * scrape
    
    # Preserve existing bottom chisel bright tip (y < -0.17) partially blended
    chisel_keep = np.clip((-0.17 - py) / 0.03, 0.0, 1.0)
    orig_s = alb_orig[steel_mask]
    new_alb_s = np.stack([new_r, new_g, new_b], axis=1)
    new_alb_s = new_alb_s * (1.0 - chisel_keep[:, None] * 0.65) + orig_s * (chisel_keep[:, None] * 0.65)
    
    alb_out = alb_orig.copy()
    alb_out[steel_mask] = np.clip(new_alb_s, 0.0, 255.0)
    
    # 4. Build new ORM for steel pixels
    orig_o = orm_orig[steel_mask]
    ao_s = np.clip(orig_o[:, 0] * (0.90 + 0.10 * hammer_height), 150.0, 255.0)
    iron_rough = 0.64 - 0.10 * hammer_height + 0.06 * rust_amt + 0.04 * (scale_fbm - 0.5)
    steel_rough = 0.20 + 0.06 * (1.0 - scrape_streaks)
    rough_s = (iron_rough * (1.0 - scrape) + steel_rough * scrape) * 255.0
    metal_s = ((0.85 - 0.10 * rust_amt) * (1.0 - scrape) + 0.98 * scrape) * 255.0
    
    orm_out = orm_orig.copy()
    orm_out[steel_mask, 0] = np.clip(ao_s, 0.0, 255.0)
    orm_out[steel_mask, 1] = np.clip(rough_s, 36.0, 235.0)
    orm_out[steel_mask, 2] = np.clip(metal_s, 140.0, 255.0)
    
    # 5. Build tangent-space normal perturbation from hammered dimples + scrape grooves
    height_img = np.zeros((H, W), dtype=np.float32)
    height_img[steel_mask] = hammer_height * 0.80 - scrape * 0.22 + fine_scratch * 0.14
    
    gx = (np.roll(height_img, -1, axis=1) - np.roll(height_img, 1, axis=1)) * 0.5
    gy = (np.roll(height_img, -1, axis=0) - np.roll(height_img, 1, axis=0)) * 0.5
    inner_steel = (steel_mask
                   & np.roll(steel_mask, 1, axis=0) & np.roll(steel_mask, -1, axis=0)
                   & np.roll(steel_mask, 1, axis=1) & np.roll(steel_mask, -1, axis=1))
    
    strength = 1.65
    nrm_out = nrm_orig.copy()
    nx_orig = (nrm_orig[:, :, 0] / 255.0) * 2.0 - 1.0
    ny_orig = (nrm_orig[:, :, 1] / 255.0) * 2.0 - 1.0
    nz_orig = (nrm_orig[:, :, 2] / 255.0) * 2.0 - 1.0
    
    nx_new = nx_orig - gx * strength
    ny_new = ny_orig - gy * strength
    nz_new = nz_orig
    nlen = np.sqrt(nx_new*nx_new + ny_new*ny_new + nz_new*nz_new) + 1e-8
    nx_new /= nlen; ny_new /= nlen; nz_new /= nlen
    
    nrm_out[inner_steel, 0] = np.clip((nx_new[inner_steel] * 0.5 + 0.5) * 255.0, 0.0, 255.0)
    nrm_out[inner_steel, 1] = np.clip((ny_new[inner_steel] * 0.5 + 0.5) * 255.0, 0.0, 255.0)
    nrm_out[inner_steel, 2] = np.clip((nz_new[inner_steel] * 0.5 + 0.5) * 255.0, 0.0, 255.0)
    

    if check_only:
        check_pixel_identical(alb_out, out_dir / "prybar_albedo.png", "prybar_albedo.png")
        check_pixel_identical(orm_out, out_dir / "prybar_orm.png", "prybar_orm.png")
        check_pixel_identical(nrm_out, out_dir / "prybar_normal.png", "prybar_normal.png")
    else:
        out_dir.mkdir(parents=True, exist_ok=True)
        Image.fromarray(alb_out.astype(np.uint8)).save(out_dir / "prybar_albedo.png", optimize=True)
        Image.fromarray(orm_out.astype(np.uint8)).save(out_dir / "prybar_orm.png", optimize=True)
        Image.fromarray(nrm_out.astype(np.uint8)).save(out_dir / "prybar_normal.png", optimize=True)


def main() -> None:
    ap = argparse.ArgumentParser(description="Bake pry bar PBR maps (Trial 34 forged steel pass).")
    ap.add_argument("--base-dir", type=Path, default=None, help="Optional directory containing base PNGs.")
    ap.add_argument("--base-ref", default=DEFAULT_BASE_REF, help="Git ref for base PNGs when --base-dir is omitted.")
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR, help="Output directory for baked PNGs.")
    ap.add_argument("--check", action="store_true", help="Verify 0 differing pixels against committed PNGs without overwriting.")
    args = ap.parse_args()
    run(args.base_dir, args.base_ref, args.out_dir, args.check)


if __name__ == "__main__":
    main()
