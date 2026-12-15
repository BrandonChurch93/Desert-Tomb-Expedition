#!/usr/bin/env python3
"""Bake physically based sunset cast shadows + hemisphere contact AO for Dig Camp.

Reads the 10 shipped camp prop GLBs in exact world coordinates, projects their
3D triangles onto the CAMP_SHADOW_BOUNDS sand plane along a multi-sample sunset
sun disk (matching CAMP_LIGHT_SPEC.sun) and an upper-hemisphere contact-AO dome,
and writes:
  - public/assets/camp/camp_ground_shadows.png          (film / preview detail)
  - public/assets/camp/camp_ground_shadows_playable.webp (playable rough detail)

Multiply-blend target: white (255, 255, 255) outside shadow -> cool-sky-bounced
warm-umber shadow tint inside shadow. Deterministic, zero external assets.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
CAMP_ASSETS = REPO_ROOT / "public" / "assets" / "camp"

# Must match CAMP_SHADOW_BOUNDS in src/world/camp/textures.ts & CAMP_BOUNDS.floorLevel
MIN_X = 11.0
MAX_X = 29.0
MIN_Z = 45.0
MAX_Z = 61.0
FLOOR_Y = -1.20

# Must match CAMP_LIGHT_SPEC.sun in src/world/camp/spec.ts (azimuth 126 deg; slight
# elevation lift 18.5 deg keeps tent & table silhouettes crisp inside CAMP_SHADOW_BOUNDS)
SUN_AZIMUTH_DEG = 126.0
SUN_ELEVATION_DEG = 18.5
SUN_DISK_RADIUS_DEG = 2.35
NUM_SUN_SAMPLES = 32

SHADOW_CASTERS = (
    "camp_canvas_tent.glb",
    "camp_closed_crates.glb",
    "camp_map_table.glb",
    "camp_open_crate.glb",
    "camp_metal_cans.glb",
    "camp_oil_lamp.glb",
    "camp_shovel.glb",
    "camp_tent_barrel.glb",
    "camp_flat_map.glb",
    "camp_rolled_maps.glb",
)

BAKE_RES = 1024
OUT_PNG_RES = 512
OUT_WEBP_RES = 512


def load_glb_world_tris(path: Path) -> np.ndarray:
    data = path.read_bytes()
    jlen, _ = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20 : 20 + jlen])
    bstart = 20 + jlen
    blen, _ = struct.unpack_from("<II", data, bstart)
    bin_data = data[bstart + 8 : bstart + 8 + blen]

    def read_acc(idx: int) -> np.ndarray:
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        ctype = acc["componentType"]
        dtype = {
            5120: np.int8,
            5121: np.uint8,
            5122: np.int16,
            5123: np.uint16,
            5125: np.uint32,
            5126: np.float32,
        }[ctype]
        ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        stride = bv.get("byteStride", np.dtype(dtype).itemsize * ncomp)
        raw = np.frombuffer(
            bin_data, dtype=np.uint8, count=acc["count"] * stride, offset=off
        ).reshape(acc["count"], stride)
        arr = np.frombuffer(
            np.ascontiguousarray(raw[:, : np.dtype(dtype).itemsize * ncomp]),
            dtype=dtype,
        ).reshape(acc["count"], ncomp)
        if acc.get("normalized"):
            if ctype == 5122:
                arr = np.maximum(arr.astype(np.float32) / 32767.0, -1.0)
            elif ctype == 5123:
                arr = arr.astype(np.float32) / 65535.0
        return arr.astype(np.float64)

    def node_mat(node: dict) -> np.ndarray:
        if "matrix" in node:
            return np.array(node["matrix"], dtype=np.float64).reshape(4, 4).T
        M = np.eye(4, dtype=np.float64)
        if "scale" in node:
            M = np.diag([*node["scale"], 1.0]) @ M
        if "rotation" in node:
            x, y, z, w = node["rotation"]
            R = np.array(
                [
                    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 0],
                    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 0],
                    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), 0],
                    [0, 0, 0, 1],
                ],
                dtype=np.float64,
            )
            M = R @ M
        if "translation" in node:
            T = np.eye(4, dtype=np.float64)
            T[:3, 3] = node["translation"]
            M = T @ M
        return M

    tris: list[np.ndarray] = []

    def visit(nidx: int, parentM: np.ndarray) -> None:
        node = gltf["nodes"][nidx]
        M = parentM @ node_mat(node)
        if "mesh" in node:
            mesh = gltf["meshes"][node["mesh"]]
            for prim in mesh["primitives"]:
                pos = read_acc(prim["attributes"]["POSITION"])
                wp = (pos @ M[:3, :3].T) + M[:3, 3]
                if "indices" in prim:
                    idx = read_acc(prim["indices"]).astype(np.int32).ravel()
                    tris.append(wp[idx].reshape(-1, 3, 3))
                else:
                    tris.append(wp.reshape(-1, 3, 3))
        for c in node.get("children", []):
            visit(c, M)

    for r in gltf["scenes"][gltf.get("scene", 0)]["nodes"]:
        visit(r, np.eye(4, dtype=np.float64))
    return np.concatenate(tris, axis=0)


def rasterize_projection(
    tris: np.ndarray,
    dx: float,
    dy: float,
    dz: float,
    res: int,
    max_height: float | None = None,
) -> np.ndarray:
    """Orthographically project 3D triangles onto y = FLOOR_Y along -(dx, dy, dz)."""
    h = np.maximum(0.0, tris[:, :, 1] - FLOOR_Y)
    if max_height is not None:
        mask = np.any(h <= max_height, axis=1) & np.any(h > 0.005, axis=1)
        t = tris[mask]
        h = np.minimum(h[mask], max_height)
    else:
        mask = np.any(h > 0.005, axis=1)
        t = tris[mask]
        h = h[mask]

    if len(t) == 0:
        return np.zeros((res, res), dtype=np.float32)

    inv_dy = 1.0 / dy
    px = t[:, :, 0] - h * (dx * inv_dy)
    pz = t[:, :, 2] - h * (dz * inv_dy)

    # Map world (px, pz) -> image pixel (u, v) matching PlaneGeometry flipY=false:
    # u = (wx - MIN_X) / (MAX_X - MIN_X), v = (wz - MIN_Z) / (MAX_Z - MIN_Z)
    u = ((px - MIN_X) / (MAX_X - MIN_X)) * (res - 1)
    v = ((pz - MIN_Z) / (MAX_Z - MIN_Z)) * (res - 1)

    # Cull triangles completely outside [0, res-1]
    in_bounds = (
        (np.max(u, axis=1) >= 0)
        & (np.min(u, axis=1) <= res - 1)
        & (np.max(v, axis=1) >= 0)
        & (np.min(v, axis=1) <= res - 1)
    )
    u = u[in_bounds]
    v = v[in_bounds]

    img = Image.new("L", (res, res), 0)
    draw = ImageDraw.Draw(img)
    u_list = u.tolist()
    v_list = v.tolist()
    for ui, vi in zip(u_list, v_list):
        draw.polygon(
            [(ui[0], vi[0]), (ui[1], vi[1]), (ui[2], vi[2])],
            fill=255,
        )
    return np.asarray(img, dtype=np.float32) * (1.0 / 255.0)


def main() -> None:
    all_tris_list = [load_glb_world_tris(CAMP_ASSETS / name) for name in SHADOW_CASTERS]
    all_tris = np.concatenate(all_tris_list, axis=0)
    print(f"Loaded {len(all_tris)} triangles from {len(SHADOW_CASTERS)} camp GLBs")

    # 1. Direct sunset cast shadow with Vogel-disk solar penumbra
    az0 = math.radians(SUN_AZIMUTH_DEG)
    el0 = math.radians(SUN_ELEVATION_DEG)
    sun_dir = np.array(
        [math.cos(el0) * math.sin(az0), math.sin(el0), math.cos(el0) * math.cos(az0)],
        dtype=np.float64,
    )
    up = np.array([0.0, 1.0, 0.0], dtype=np.float64)
    right = np.cross(up, sun_dir)
    right /= np.linalg.norm(right)
    local_up = np.cross(sun_dir, right)
    disk_rad = math.radians(SUN_DISK_RADIUS_DEG)
    golden_angle = math.pi * (3.0 - math.sqrt(5.0))

    direct = np.zeros((BAKE_RES, BAKE_RES), dtype=np.float32)
    for i in range(NUM_SUN_SAMPLES):
        r = math.sqrt((i + 0.5) / NUM_SUN_SAMPLES) * disk_rad
        theta = i * golden_angle
        d = sun_dir + right * (r * math.cos(theta)) + local_up * (r * math.sin(theta))
        d /= np.linalg.norm(d)
        direct += rasterize_projection(all_tris, d[0], d[1], d[2], BAKE_RES)
    direct /= float(NUM_SUN_SAMPLES)

    # Slight extra softness on the direct cast shadow so it blends smoothly with sand ripples
    direct_img = Image.fromarray(np.clip(direct * 255.0, 0, 255).astype(np.uint8), "L")
    direct_img = direct_img.filter(ImageFilter.GaussianBlur(radius=1.15))
    direct = np.asarray(direct_img, dtype=np.float32) * (1.0 / 255.0)

    # 2. Hemisphere contact ambient occlusion (tight grounding under feet, crates, tent base & interior)
    ao_tight = np.zeros((BAKE_RES, BAKE_RES), dtype=np.float32)
    ao_dirs: list[tuple[float, float, float]] = []
    for elev_deg in (40.0, 58.0, 76.0):
        el = math.radians(elev_deg)
        n_az = 20 if elev_deg < 70.0 else 12
        for k in range(n_az):
            az = (2.0 * math.pi * (k + 0.35)) / n_az
            ao_dirs.append(
                (math.cos(el) * math.sin(az), math.sin(el), math.cos(el) * math.cos(az))
            )
    for dx, dy, dz in ao_dirs:
        ao_tight += rasterize_projection(all_tris, dx, dy, dz, BAKE_RES, max_height=0.55)
    ao_tight /= float(len(ao_dirs))

    # Full-height sky dome AO (darkens interior of canvas tent & under tabletop naturally)
    ao_dome = np.zeros((BAKE_RES, BAKE_RES), dtype=np.float32)
    for dx, dy, dz in ao_dirs:
        ao_dome += rasterize_projection(all_tris, dx, dy, dz, BAKE_RES, max_height=None)
    ao_dome /= float(len(ao_dirs))

    # Soften contact AO slightly for natural sand-to-wood transition
    ao_tight_img = Image.fromarray(np.clip(ao_tight * 255.0, 0, 255).astype(np.uint8), "L")
    ao_tight_img = ao_tight_img.filter(ImageFilter.GaussianBlur(radius=2.2))
    ao_tight = np.asarray(ao_tight_img, dtype=np.float32) * (1.0 / 255.0)

    ao_dome_img = Image.fromarray(np.clip(ao_dome * 255.0, 0, 255).astype(np.uint8), "L")
    ao_dome_img = ao_dome_img.filter(ImageFilter.GaussianBlur(radius=6.0))
    ao_dome = np.asarray(ao_dome_img, dtype=np.float32) * (1.0 / 255.0)

    # Combine direct sunset cast shadow + dome AO + tight contact AO
    # Direct cast shadow is readable and crisp (~0.62), deepened to ~0.86 at tight contact crevices
    s = np.maximum(direct * 0.62, ao_dome * 0.48)
    s = np.minimum(0.86, s + ao_tight * 0.34)

    # Feather smoothly to zero at outer 6% border of CAMP_SHADOW_BOUNDS
    lin = np.linspace(0.0, 1.0, BAKE_RES, dtype=np.float32)
    u_grid, v_grid = np.meshgrid(lin, lin)
    edge_u = np.minimum(u_grid, 1.0 - u_grid)
    edge_v = np.minimum(v_grid, 1.0 - v_grid)
    edge_fade = np.clip(np.minimum(edge_u, edge_v) / 0.06, 0.0, 1.0)
    s *= edge_fade

    # Multiply-blend RGB ramp: white (255,255,255) outside shadow -> warm-umber twilight shadow
    # Neutral-warm balance on golden sand avoids both rusty-orange and overly blue-grey casts
    k_r, k_g, k_b = 0.72, 0.70, 0.64

    # 8-bit exact 256-entry palette PNG (zero color loss on 1D shadow ramp, ~2.5x smaller)
    s_u8 = np.clip(np.round((s / 0.86) * 255.0), 0, 255).astype(np.uint8)
    s_img = Image.fromarray(s_u8, mode="L")

    palette: list[int] = []
    for idx in range(256):
        sv = (idx / 255.0) * 0.86
        palette.extend([
            int(round(255.0 * (1.0 - sv * k_r))),
            int(round(255.0 * (1.0 - sv * k_g))),
            int(round(255.0 * (1.0 - sv * k_b))),
        ])

    out_png = CAMP_ASSETS / "camp_ground_shadows.png"
    png_l = s_img.resize((OUT_PNG_RES, OUT_PNG_RES), Image.Resampling.LANCZOS)
    png_p = png_l.convert("P")
    png_p.putpalette(palette)
    png_p.save(out_png, format="PNG", optimize=True, compress_level=9)

    out_webp = CAMP_ASSETS / "camp_ground_shadows_playable.webp"
    webp_rgb = png_p.convert("RGB").resize((OUT_WEBP_RES, OUT_WEBP_RES), Image.Resampling.LANCZOS)
    webp_rgb.save(out_webp, format="WEBP", quality=82, method=6)

    png_sz = out_png.stat().st_size
    webp_sz = out_webp.stat().st_size
    print(f"Wrote {out_png.relative_to(REPO_ROOT)}: {png_sz:,} B ({OUT_PNG_RES}x{OUT_PNG_RES})")
    print(f"Wrote {out_webp.relative_to(REPO_ROOT)}: {webp_sz:,} B ({OUT_WEBP_RES}x{OUT_WEBP_RES})")
    print(f"Combined asset bytes: {png_sz + webp_sz:,} B (site cap 60,000 B; first-load WebP cap 20,000 B)")


if __name__ == "__main__":
    main()
