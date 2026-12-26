#!/usr/bin/env python3
"""
Deterministic Cand 6 canyon-mouth sandstone framing & overhang sculpt for
public/assets/camp/camp_red_rock_cliffs.glb (Order 495hr, Ruling 106).

Reads the clean Cand 5 base GLB from git (`4ea4a2487b8de7263839a4cc025da952e947695c`),
then:
  1. Appends two broad, organically integrated Petra-style red-sandstone cliff
     cheek shoulders flanking the central canyon mouth (strictly outside the
     +/-1.25 m walkable canyon corridor at walker height, verified by
     campSolidsSweep.test.ts). Each shoulder wraps from inside the gap cheek
     out to |along| = 5.2 m where it sinks seamlessly into the main cliff wall,
     and rises past the top frame edge (y = 12.2 m) so no pillar seam or flat
     top cutoff appears.
  2. Breaks up and deepens the pale tan upper overhang directly above the canyon
     mouth so it matches the surrounding rich red-ochre sandstone cliffs.
"""
from __future__ import annotations

import json
import math
import struct
import subprocess
from pathlib import Path
import numpy as np

REPO = Path(__file__).resolve().parents[2]
OUT_GLB = REPO / "public" / "assets" / "camp" / "camp_red_rock_cliffs.glb"
BASE_REV = "4ea4a2487b8de7263839a4cc025da952e947695c"

# Exact canyon-mouth cliff frame from world/layout.json (Area 1 rotated 35 deg)
MOUTH_X = 4.589
MOUTH_Z = 28.553
ANGLE_RAD = math.radians(35.0)
TX, TZ = math.cos(ANGLE_RAD), -math.sin(ANGLE_RAD)   # left-to-right along cliff face
NX, NZ = math.sin(ANGLE_RAD), math.cos(ANGLE_RAD)    # outward from cliff toward camp


def read_base_glb() -> bytes:
    return subprocess.check_output(
        ["git", "show", f"{BASE_REV}:public/assets/camp/camp_red_rock_cliffs.glb"],
        cwd=REPO,
    )


def parse_glb(data: bytes):
    magic, version, length = struct.unpack_from("<4sII", data, 0)
    assert magic == b"glTF" and version == 2
    jlen, jtype = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20 : 20 + jlen].decode("utf-8"))
    bin_off = 20 + jlen
    blen, btype = struct.unpack_from("<II", data, bin_off)
    blob = data[bin_off + 8 : bin_off + 8 + blen]

    def read_strided(acc_idx: int):
        acc = gltf["accessors"][acc_idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        stride = bv.get("byteStride", 0)
        count = acc["count"]
        dt_map = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5126: np.float32}
        ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[acc["type"]]
        dt = dt_map[acc["componentType"]]
        itemsize = np.dtype(dt).itemsize
        if stride and stride != itemsize * ncomp:
            out = np.empty((count, ncomp), dtype=dt)
            for i in range(count):
                base = off + i * stride
                out[i] = np.frombuffer(blob, dtype=dt, count=ncomp, offset=base)
            return out
        arr = np.frombuffer(blob, dtype=dt, count=count * ncomp, offset=off).copy()
        return arr.reshape((-1, ncomp)) if ncomp > 1 else arr

    node = gltf["nodes"][0]
    trans = np.array(node["translation"], dtype=np.float64)
    scale = np.array(node["scale"], dtype=np.float64)

    pos_q = read_strided(0)
    pos = pos_q.astype(np.float64) * scale + trans
    norm = read_strided(1).astype(np.float64) / 127.0
    uv = read_strided(2).astype(np.float64)
    col = read_strided(3).astype(np.float64) / 255.0
    idx = read_strided(4).astype(np.uint32)
    return gltf, trans, scale, pos, norm, uv, col, idx


def faceted_crag(a: float, b: float, seed: float) -> float:
    """Non-periodic angular sandstone crag & strata noise in [-1, 1] (no wavy sine tubes)."""
    raw = (
        0.44 * math.tanh(2.2 * math.sin(a * 0.73 + b * 0.41 + seed))
        + 0.28 * math.sin(a * 1.91 - b * 1.37 + seed * 1.73)
        + 0.17 * math.cos(a * 4.17 + b * 2.63 - seed * 2.11)
        + 0.11 * math.sin(a * 7.83 - b * 3.89 + seed * 0.67)
    )
    return max(-1.0, min(1.0, raw))


def build_cheek_shoulder(side: int) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Build one broad, naturally integrated red-sandstone cliff cheek shoulder.
    side = -1 (left cheek), side = +1 (right cheek).

    Sweeps from inside the gap behind the dark cutout strip (out = -1.15 m, |along| = 1.48 m)
    around the craggy inner sandstone prow (out = +0.55 m, |along| = 1.40..1.65 m)
    and flares broadly into the main cliff face out to |along| = 5.20 m, out = -0.55 m
    so it merges invisibly into the existing red-rock cliff with zero seam.
    """
    n_u = 12  # inner cheek -> craggy prow -> broad cliff shoulder merge
    n_y = 16  # floor (-1.35 m) all the way past upper frame edge (12.2 m)

    y_min = -1.35
    y_max = 12.20
    seed = 1.71 if side < 0 else 5.29

    # Control profile along u (tu in [0..1]): (base_along_mag, base_out)
    # Designed to wrap cleanly around the dark cutout walls at |along|=1.71..1.76, out=-0.16..0.0
    # and flare broadly into the main red-rock cliff wall at |along|=3.5..5.2
    ctrl_u = np.array([0.00, 0.12, 0.24, 0.36, 0.48, 0.60, 0.72, 0.85, 1.00])
    ctrl_along = np.array([1.48, 1.44, 1.42, 1.56, 1.88, 2.38, 3.10, 4.05, 5.20])
    ctrl_out = np.array([-1.15, -0.45, 0.22, 0.62, 0.72, 0.56, 0.24, -0.15, -0.55])

    verts = []
    uvs = []
    cols = []

    for iy in range(n_y):
        ty = iy / (n_y - 1)
        y = y_min + ty * (y_max - y_min)

        # Walker clearance factor: 1.0 at floor..1.45 m, smoothly 0.0 above 2.8 m
        walker_clear = 1.0 - min(1.0, max(0.0, (y - 1.45) / 1.35))

        # Natural cliff taper: slightly wider base talus, slight inward lean at mid-upper canyon walls
        upper_lean = (1.0 - walker_clear) * (0.28 * math.sin(ty * math.pi * 0.92) + 0.12 * math.tanh(2.0 * math.sin(y * 0.61 + seed)))
        # Crisp stepped horizontal sandstone strata shelves (irregular spacing)
        strata_ledge = 0.11 * math.tanh(2.6 * math.sin(y * 1.35 + seed)) + 0.06 * math.sin(y * 3.17 - seed * 0.8)

        for iu in range(n_u):
            tu = iu / (n_u - 1)
            base_along = float(np.interp(tu, ctrl_u, ctrl_along))
            base_out = float(np.interp(tu, ctrl_u, ctrl_out))

            # Fade displacement cleanly to 0 at outer cliff merge (tu -> 1.0) so it sinks seamlessly
            merge_fade = 1.0 - max(0.0, (tu - 0.68) / 0.32) ** 1.6
            crag = faceted_crag(y * 0.52 + tu * 2.8, tu * 4.2 - y * 0.24, seed + iu * 0.19)
            # Vertical sandstone fracture fluting (matches surrounding Petra cliffs)
            flute = 0.10 * math.sin(tu * math.pi * 7.0 + 0.4 * math.sin(y * 0.45 + seed))

            # Inner prow & face crag breakup (strictly gentle at walker height)
            prow_weight = math.exp(-((tu - 0.30) / 0.28) ** 2)
            d_along = (0.16 * crag + strata_ledge * 0.75 + flute * 0.5) * merge_fade * (1.0 - 0.65 * walker_clear)
            d_out = (0.20 * crag + strata_ledge + flute) * merge_fade * (0.45 + 0.55 * (1.0 - walker_clear))

            along_mag = base_along - upper_lean * prow_weight + d_along
            out_val = base_out + d_out

            # Hard safety clamp at walker height (y <= 1.50 m): stay strictly outside +/-1.38 m!
            # Also keep outer face tucked within out <= 0.55 m at walker height so cliff-side walk sweeps stay clear
            if y <= 1.50:
                along_mag = max(along_mag, 1.38)
                out_val = min(out_val, 0.55)
            else:
                along_mag = max(along_mag, 1.06)

            along = side * along_mag
            wx = MOUTH_X + along * TX + out_val * NX
            wz = MOUTH_Z + along * TZ + out_val * NZ
            wy = y

            verts.append([wx, wy, wz])

            # Broad rock-strata UVs matching surrounding red-rock cliff frequency
            u_coord = 0.08 + tu * 1.75
            v_coord = (wy + 1.35) * 0.105
            uvs.append([u_coord, v_coord])

            # Vertex color:
            # - Outer cliff merge matches surrounding rich red-umber cliff tone (~0.66, 0.58, 0.52)
            # - Inner canyon-mouth prow catches warm sunset bounced amber-terracotta rim light (~0.98, 0.76, 0.54)
            # - Deep inside the gap cheek (tu < 0.15) stays warm shadowed terracotta (~0.52, 0.36, 0.26) — NEVER black!
            # - Subtle horizontal strata AO bands
            rim_mask = math.exp(-((tu - 0.26) / 0.18) ** 2) * (0.55 + 0.45 * min(1.0, max(0.0, (wy + 0.6) / 5.5)))
            inner_shadow = 1.0 - 0.28 * max(0.0, (0.18 - tu) / 0.18)
            outer_blend = max(0.0, (tu - 0.55) / 0.45)
            strata_ao = 0.86 + 0.14 * math.sin(wy * 1.9 + seed + 0.4)
            base_ao = 0.80 + 0.20 * min(1.0, max(0.0, (wy + 1.2) / 2.2))

            cr = (0.72 * (1.0 - outer_blend) + 0.64 * outer_blend + 0.26 * rim_mask) * inner_shadow * strata_ao * base_ao
            cg = (0.58 * (1.0 - outer_blend) + 0.55 * outer_blend + 0.19 * rim_mask) * inner_shadow * strata_ao * base_ao
            cb = (0.48 * (1.0 - outer_blend) + 0.49 * outer_blend + 0.06 * rim_mask) * inner_shadow * strata_ao * base_ao
            cols.append([min(1.0, cr), min(1.0, cg), min(1.0, cb)])

    verts_arr = np.array(verts, dtype=np.float64)
    uvs_arr = np.array(uvs, dtype=np.float64)
    cols_arr = np.array(cols, dtype=np.float64)

    tris = []
    for iy in range(n_y - 1):
        for iu in range(n_u - 1):
            a = iy * n_u + iu
            b = a + 1
            c = (iy + 1) * n_u + iu
            d = c + 1
            if side > 0:
                tris.extend([a, b, d, a, d, c])
            else:
                tris.extend([a, d, b, a, c, d])
    idx_arr = np.array(tris, dtype=np.uint32)

    norms = np.zeros_like(verts_arr)
    for t in range(0, len(idx_arr), 3):
        i0, i1, i2 = idx_arr[t], idx_arr[t + 1], idx_arr[t + 2]
        fn = np.cross(verts_arr[i1] - verts_arr[i0], verts_arr[i2] - verts_arr[i0])
        norms[i0] += fn
        norms[i1] += fn
        norms[i2] += fn
    lens = np.linalg.norm(norms, axis=1, keepdims=True)
    norms = np.where(lens > 1e-8, norms / np.maximum(lens, 1e-8), np.array([[NX, 0.0, NZ]]))

    return verts_arr, norms, uvs_arr, cols_arr, idx_arr


def pack_mesh_buffers(
    trans: np.ndarray,
    scale: np.ndarray,
    pos: np.ndarray,
    norm: np.ndarray,
    uv: np.ndarray,
    col: np.ndarray,
    idx: np.ndarray,
):
    n_verts = len(pos)
    n_idx = len(idx)

    pos_q = np.clip(np.round((pos - trans) / scale), -32767, 32767).astype(np.int16)
    pos_min = pos_q.min(axis=0).tolist()
    pos_max = pos_q.max(axis=0).tolist()

    buf_pos = np.zeros((n_verts, 4), dtype=np.int16)
    buf_pos[:, :3] = pos_q
    b0 = buf_pos.tobytes()

    norm_u = np.clip(np.round(norm * 127.0), -127, 127).astype(np.int8)
    buf_norm = np.zeros((n_verts, 4), dtype=np.int8)
    buf_norm[:, :3] = norm_u
    b1 = buf_norm.tobytes()

    b2 = uv.astype(np.float32).tobytes()

    col_u = np.clip(np.round(col * 255.0), 0, 255).astype(np.uint8)
    buf_col = np.zeros((n_verts, 4), dtype=np.uint8)
    buf_col[:, :3] = col_u
    b3 = buf_col.tobytes()

    b4 = idx.astype(np.uint16).tobytes()
    if len(b4) % 4:
        b4 += b"\x00" * (4 - (len(b4) % 4))

    return (b0, b1, b2, b3, b4, n_verts, n_idx, pos_min, pos_max)


def write_glb_two_meshes(
    gltf: dict,
    trans: np.ndarray,
    scale: np.ndarray,
    main_mesh: tuple,
    cheek_mesh: tuple,
) -> bytes:
    m0 = pack_mesh_buffers(trans, scale, *main_mesh)
    m1 = pack_mesh_buffers(trans, scale, *cheek_mesh)

    blob_parts = []
    buffer_views = []
    accessors = []
    cursor = 0

    for (b0, b1, b2, b3, b4, n_verts, n_idx, pos_min, pos_max) in (m0, m1):
        bv_base = len(buffer_views)
        for data, stride, byte_len, target in (
            (b0, 8, len(b0), 34962),
            (b1, 4, len(b1), 34962),
            (b2, 8, len(b2), 34962),
            (b3, 4, len(b3), 34962),
            (b4, None, n_idx * 2, 34963),
        ):
            bv = {"buffer": 0, "byteOffset": cursor, "byteLength": byte_len, "target": target}
            if stride is not None:
                bv["byteStride"] = stride
            buffer_views.append(bv)
            blob_parts.append(data)
            cursor += len(data)
        accessors.extend([
            {"bufferView": bv_base + 0, "componentType": 5122, "count": n_verts, "type": "VEC3", "min": pos_min, "max": pos_max},
            {"bufferView": bv_base + 1, "componentType": 5120, "normalized": True, "count": n_verts, "type": "VEC3"},
            {"bufferView": bv_base + 2, "componentType": 5126, "count": n_verts, "type": "VEC2"},
            {"bufferView": bv_base + 3, "componentType": 5121, "normalized": True, "count": n_verts, "type": "VEC3"},
            {"bufferView": bv_base + 4, "componentType": 5123, "count": n_idx, "type": "SCALAR"},
        ])

    blob = b"".join(blob_parts)
    base_node = gltf["nodes"][0]
    gltf["scenes"] = [{"nodes": [0, 1]}]
    gltf["nodes"] = [
        base_node,
        {
            "name": "camp_canyon_mouth_cheeks",
            "mesh": 1,
            "translation": base_node["translation"],
            "scale": base_node["scale"],
        },
    ]
    gltf["meshes"] = [
        {
            "name": "camp_red_rock_cliffs_mesh",
            "primitives": [
                {
                    "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2, "COLOR_0": 3},
                    "indices": 4,
                    "mode": 4,
                }
            ],
        },
        {
            "name": "camp_canyon_mouth_cheeks",
            "primitives": [
                {
                    "attributes": {"POSITION": 5, "NORMAL": 6, "TEXCOORD_0": 7, "COLOR_0": 8},
                    "indices": 9,
                    "mode": 4,
                }
            ],
        },
    ]
    gltf["buffers"] = [{"byteLength": len(blob)}]
    gltf["bufferViews"] = buffer_views
    gltf["accessors"] = accessors

    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4:
        jbytes += b" "

    total_len = 12 + 8 + len(jbytes) + 8 + len(blob)
    header = struct.pack("<4sII", b"glTF", 2, total_len)
    jchunk = struct.pack("<II", len(jbytes), 0x4E4F534A) + jbytes
    bchunk = struct.pack("<II", len(blob), 0x004E4942) + blob
    return header + jchunk + bchunk


def main() -> None:
    raw = read_base_glb()
    gltf, trans, scale, pos, norm, uv, col, idx = parse_glb(raw)
    orig_verts = len(pos)
    orig_tris = len(idx) // 3

    # 1. Warm, darken & crag-break the pale blocky tan upper overhang directly above the canyon mouth
    overhang_mask = (
        (pos[:, 0] > -7.0)
        & (pos[:, 0] < 8.0)
        & (pos[:, 2] > 11.0)
        & (pos[:, 2] < 28.0)
        & (pos[:, 1] > 5.8)
        & (pos[:, 1] < 16.0)
    )
    oh_indices = np.where(overhang_mask)[0]
    for vi in oh_indices:
        vx, vy, vz = pos[vi]
        crag = faceted_crag(vx * 0.55 + vz * 0.35, vy * 0.85, 7.2)
        pos[vi, 0] += 0.28 * crag
        pos[vi, 1] += 0.32 * faceted_crag(vx * 0.4, vz * 0.4, 3.1)
        pos[vi, 2] += 0.28 * crag
        col[vi, 0] = np.clip(col[vi, 0] * 0.68, 0.0, 1.0)
        col[vi, 1] = np.clip(col[vi, 1] * 0.54, 0.0, 1.0)
        col[vi, 2] = np.clip(col[vi, 2] * 0.44, 0.0, 1.0)

    # 2. Build left & right broad Petra-style sandstone canyon-mouth cheek shoulders
    #    as a separate named node (`camp_canyon_mouth_cheeks`) so night escape can
    #    hide them cleanly without affecting Escape Outside's canyon-mouth framing.
    parts = [build_cheek_shoulder(-1), build_cheek_shoulder(+1)]
    cheek_pos = []
    cheek_norm = []
    cheek_uv = []
    cheek_col = []
    cheek_idx = []
    v_offset = 0

    for vp, vn, vu, vc, vi_arr in parts:
        cheek_pos.append(vp)
        cheek_norm.append(vn)
        cheek_uv.append(vu)
        cheek_col.append(vc)
        cheek_idx.append(vi_arr + v_offset)
        v_offset += len(vp)

    c_pos = np.vstack(cheek_pos)
    c_norm = np.vstack(cheek_norm)
    c_uv = np.vstack(cheek_uv)
    c_col = np.vstack(cheek_col)
    c_idx = np.concatenate(cheek_idx)

    out_bytes = write_glb_two_meshes(
        gltf,
        trans,
        scale,
        (pos, norm, uv, col, idx),
        (c_pos, c_norm, c_uv, c_col, c_idx),
    )
    OUT_GLB.write_bytes(out_bytes)
    print(
        f"Updated {OUT_GLB.relative_to(REPO)}: {len(raw)} B -> {len(out_bytes)} B "
        f"(+{len(out_bytes) - len(raw)} B), main verts={orig_verts} tris={orig_tris}, "
        f"cheeks verts={len(c_pos)} tris={len(c_idx)//3}, overhang verts warmed={len(oh_indices)}"
    )


if __name__ == "__main__":
    main()
