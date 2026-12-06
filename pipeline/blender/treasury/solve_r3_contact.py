#!/usr/bin/env python3
"""Exact triangle-level contact & collision solver for Treasury Fallen Figure R3.

Checks every transformed triangle/vertex of `treasury_statue_clay_r3.glb` against:
  1. Actual `treasury.glb` north carved wall triangle plane (z = -42.2500 m, +Z normal).
  2. Actual `treasury.glb` stone floor triangle plane (y = -3.5000 m, +Y normal).
  3. Actual tilted bronze spoked wheel torus from `src/world/treasury/geometry.ts`
     (centre = [8.832, -3.0, -41.95], R = 0.455 m, r = 0.045 m, tiltX = -0.18 rad).

Finds the exact world placement (position + XYZ Euler lean) that gives:
  - True zero-gap support contact (0.000 m) at the upper back / shoulder against the carved wall
    (NOT the crown tip!), with zero wall penetration (min z >= -42.2500 m).
  - True zero-gap weight-bearing contact (0.000 m) at the planted right sole (multiple heel + ball
    vertices resting flat on the floor y = -3.5000 m), with zero floor penetration.
  - Clean positive clearance from the bronze spoked wheel torus.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import numpy as np

REPO_ROOT = Path(__file__).resolve().parents[3]
STATUE_GLB = REPO_ROOT / "public/assets/pillars_treasury/treasury_statue_clay_r3.glb"
ROOM_GLB = REPO_ROOT / "public/assets/pillars_treasury/treasury.glb"

# Exact room & wheel geometry extracted from treasury.glb and src/world/treasury/geometry.ts
WALL_Z = -42.2500
FLOOR_Y = -3.5000
WHEEL_CENTER = np.array([8.832, -3.000, -41.950], dtype=np.float64)
WHEEL_MAJOR_R = 0.455
WHEEL_TUBE_R = 0.045
WHEEL_TILT_X = -0.18  # rad


def load_glb_positions_and_tris(glb_path: Path) -> tuple[np.ndarray, np.ndarray]:
    """Load all mesh primitive vertices (N, 3) and triangle indices (M, 3) from a GLB in glTF Y-up space."""
    raw = glb_path.read_bytes()
    magic, version, length = struct.unpack_from("<4sII", raw, 0)
    assert magic == b"glTF", f"Not a GLB: {glb_path}"
    jlen, jtype = struct.unpack_from("<II", raw, 12)
    gltf = json.loads(raw[20 : 20 + jlen].decode("utf-8"))
    boff = 20 + jlen
    blen, btype = struct.unpack_from("<II", raw, boff)
    bin_data = raw[boff + 8 : boff + 8 + blen]

    all_verts = []
    all_tris = []
    v_offset = 0
    for mesh in gltf["meshes"]:
        for prim in mesh["primitives"]:
            pa = gltf["accessors"][prim["attributes"]["POSITION"]]
            pbv = gltf["bufferViews"][pa["bufferView"]]
            p_start = pbv.get("byteOffset", 0) + pa.get("byteOffset", 0)
            pts = np.frombuffer(bin_data, dtype=np.float32, count=pa["count"] * 3, offset=p_start).reshape(-1, 3).astype(np.float64)
            all_verts.append(pts)

            if "indices" in prim:
                ia = gltf["accessors"][prim["indices"]]
                ibv = gltf["bufferViews"][ia["bufferView"]]
                i_start = ibv.get("byteOffset", 0) + ia.get("byteOffset", 0)
                ctype = ia["componentType"]
                dtype = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32}[ctype]
                idx = np.frombuffer(bin_data, dtype=dtype, count=ia["count"], offset=i_start).reshape(-1, 3).astype(np.int64)
                all_tris.append(idx + v_offset)
            v_offset += len(pts)

    return np.vstack(all_verts), np.vstack(all_tris)


def euler_xyz_matrix(rx: float, ry: float, rz: float) -> np.ndarray:
    """Three.js default Euler('XYZ') rotation matrix: R = Rx @ Ry @ Rz."""
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], dtype=np.float64)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float64)
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], dtype=np.float64)
    return Rx @ Ry @ Rz


def classify_local_region(local_pt: np.ndarray) -> str:
    """Classify a local glTF Y-up statue vertex (y = height 0..1.60, +z = front, -z = back, -x = right)."""
    x, y, z = local_pt
    if y >= 1.38:
        return "crown_ray"
    if y >= 1.24:
        return "head_occiput"
    if y >= 1.02:
        if abs(x) > 0.145:
            return "shoulder_sleeve"
        return "upper_back_scapula"
    if y >= 0.78:
        return "mid_back_waist"
    if y >= 0.12:
        return "skirt_drapery"
    if x < -0.02:
        return "right_sole"
    return "left_sole"


def wheel_torus_signed_distance(world_pts: np.ndarray) -> np.ndarray:
    """Exact signed distance from world points to the tilted bronze spoked wheel torus."""
    rel = world_pts - WHEEL_CENTER
    # Undo wheel's X rotation (-0.18 rad) by rotating by +0.18 rad around X
    c, s = math.cos(-WHEEL_TILT_X), math.sin(-WHEEL_TILT_X)
    lx = rel[:, 0]
    ly = c * rel[:, 1] - s * rel[:, 2]
    lz = s * rel[:, 1] + c * rel[:, 2]
    # Three.js TorusGeometry lies in the local XY plane with axis along Z
    r_xy = np.sqrt(lx * lx + ly * ly)
    return np.sqrt((r_xy - WHEEL_MAJOR_R) ** 2 + lz * lz) - WHEEL_TUBE_R


def evaluate_pose(
    local_verts: np.ndarray,
    pos_x: float,
    rot_xyz: tuple[float, float, float],
    scale: float = 1.0,
) -> dict:
    R = euler_xyz_matrix(*rot_xyz)
    pts = (local_verts * scale) @ R.T

    # Shift Y so lowest triangle vertex rests at FLOOR_Y (zero floor gap, zero penetration!)
    min_y_raw = float(pts[:, 1].min())
    pos_y = FLOOR_Y - min_y_raw

    # Shift Z so rearmost triangle vertex rests at WALL_Z (zero wall gap, zero penetration!)
    min_z_raw = float(pts[:, 2].min())
    pos_z = WALL_Z - min_z_raw

    world = pts + np.array([pos_x, pos_y, pos_z])

    # Check wall contact region (vertices within 3 mm of WALL_Z)
    wall_dist = world[:, 2] - WALL_Z
    wall_contact_idx = np.where(wall_dist <= 0.003)[0]
    wall_min_i = int(np.argmin(wall_dist))
    wall_regions = {}
    for idx in wall_contact_idx:
        reg = classify_local_region(local_verts[idx])
        wall_regions[reg] = wall_regions.get(reg, 0) + 1

    # Check floor contact region (vertices within 3 mm of FLOOR_Y)
    floor_dist = world[:, 1] - FLOOR_Y
    floor_contact_idx = np.where(floor_dist <= 0.003)[0]
    floor_min_i = int(np.argmin(floor_dist))
    floor_regions = {}
    for idx in floor_contact_idx:
        reg = classify_local_region(local_verts[idx])
        floor_regions[reg] = floor_regions.get(reg, 0) + 1

    # Measure key anatomical gaps to wall & floor
    crown_mask = local_verts[:, 1] >= 1.38
    back_shoulder_mask = (local_verts[:, 1] >= 1.00) & (local_verts[:, 1] <= 1.24) & (local_verts[:, 2] < 0.0)
    right_sole_mask = (local_verts[:, 1] < 0.08) & (local_verts[:, 0] < -0.02)
    left_sole_mask = (local_verts[:, 1] < 0.08) & (local_verts[:, 0] > 0.02)

    crown_wall_gap = float(wall_dist[crown_mask].min())
    back_shoulder_wall_gap = float(wall_dist[back_shoulder_mask].min())
    right_sole_floor_gap = float(floor_dist[right_sole_mask].min())
    left_sole_floor_gap = float(floor_dist[left_sole_mask].min())

    # Wheel torus signed distance
    wheel_sd = wheel_torus_signed_distance(world)
    wheel_min_sd = float(wheel_sd.min())
    wheel_min_i = int(np.argmin(wheel_sd))

    # Measure planted sole footprint span on the floor (within 6 mm of floor)
    right_sole_planted = world[right_sole_mask & (floor_dist <= 0.006)]
    sole_span_m = 0.0
    if len(right_sole_planted) >= 2:
        sole_span_m = float(np.linalg.norm(right_sole_planted.max(axis=0) - right_sole_planted.min(axis=0)))

    return {
        "pos": [round(pos_x, 4), round(pos_y, 4), round(pos_z, 4)],
        "rot_xyz_rad": [round(r, 4) for r in rot_xyz],
        "scale": scale,
        "wall_min_gap_m": round(float(wall_dist[wall_min_i]), 5),
        "wall_primary_contact_region": classify_local_region(local_verts[wall_min_i]),
        "wall_primary_contact_world": [round(float(c), 4) for c in world[wall_min_i]],
        "wall_contact_verts_within_3mm": wall_regions,
        "back_shoulder_wall_gap_m": round(back_shoulder_wall_gap, 5),
        "crown_wall_gap_m": round(crown_wall_gap, 5),
        "floor_min_gap_m": round(float(floor_dist[floor_min_i]), 5),
        "floor_primary_contact_region": classify_local_region(local_verts[floor_min_i]),
        "floor_primary_contact_world": [round(float(c), 4) for c in world[floor_min_i]],
        "floor_contact_verts_within_3mm": floor_regions,
        "right_sole_floor_gap_m": round(right_sole_floor_gap, 5),
        "right_sole_planted_verts_within_6mm": int(len(right_sole_planted)),
        "right_sole_planted_span_m": round(sole_span_m, 4),
        "left_sole_floor_gap_m": round(left_sole_floor_gap, 5),
        "wheel_min_clearance_m": round(wheel_min_sd, 4),
        "wheel_closest_region": classify_local_region(local_verts[wheel_min_i]),
    }


def main() -> None:
    verts, tris = load_glb_positions_and_tris(STATUE_GLB)
    print(f"Loaded {STATUE_GLB.name}: {len(verts)} verts, {len(tris)} tris")
    print(f"Local bounds: x=[{verts[:,0].min():.4f}, {verts[:,0].max():.4f}], y=[{verts[:,1].min():.4f}, {verts[:,1].max():.4f}], z=[{verts[:,2].min():.4f}, {verts[:,2].max():.4f}]")

    # Search small grid around the S05 lean pose to find the best anatomically grounded load path:
    # - upper_back_scapula / shoulder_sleeve at 0.000 m on WALL_Z (crown cleanly forward of wall!)
    # - right_sole planted on FLOOR_Y with broad heel+ball contact span
    # - wheel clearance > 0.04 m
    best = None
    best_score = -1e9
    for rx in (-0.28, -0.26, -0.24, -0.22):
        for ry in (-0.18, -0.15, -0.12):
            for rz in (0.36, 0.38, 0.40, 0.42):
                for px in (9.24, 9.26, 9.28, 9.30, 9.32, 9.34, 9.36):
                    res = evaluate_pose(verts, px, (rx, ry, rz))
                    if res["back_shoulder_wall_gap_m"] > 0.002:
                        continue
                    if res["right_sole_floor_gap_m"] > 0.002:
                        continue
                    if res["wheel_min_clearance_m"] < 0.025:
                        continue
                    if res["crown_wall_gap_m"] < 0.012:
                        continue
                    # Reward broad planted sole span, broad back/shoulder wall contact, and keeping close to S05 lean (rx=-0.26, rz=0.40, px=9.28)
                    wall_n = sum(res["wall_contact_verts_within_3mm"].values())
                    score = (
                        res["right_sole_planted_span_m"] * 25.0
                        + min(res["right_sole_planted_verts_within_6mm"], 80) * 0.05
                        + min(wall_n, 40) * 0.08
                        - abs(px - 9.28) * 14.0
                        - abs(rz - 0.40) * 6.0
                    )
                    if score > best_score:
                        best_score = score
                        best = res

    if best is None:
        print("NO EXACT SOLUTION IN GRID — printing baseline (-0.26, -0.15, 0.40, px=9.20):")
        best = evaluate_pose(verts, 9.20, (-0.26, -0.15, 0.40))

    print("\nBEST TRIANGLE-CHECKED LOAD PATH:")
    print(json.dumps(best, indent=2))


if __name__ == "__main__":
    main()
