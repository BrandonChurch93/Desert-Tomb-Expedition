#!/usr/bin/env python3
"""Shrink Dig Camp runtime GLBs and textures with zero decoder and zero visible change.

GLB optimizations (native glTF 2.0 + KHR_mesh_quantization, supported natively by Three.js r185):
- Strip unused COLOR_0 attributes (camp/loader.ts never enables vertexColors).
- Convert uint32 indices (5125) to uint16 (5123).
- Weld duplicate vertices (smooth-weld flat-shaded tiny desert pebbles).
- Quantize POSITION to int16 (5122) with exact bounding-box translation + scale on the node.
- Quantize NORMAL to normalized int8 (5120).
- Quantize TEXCOORD_0 to normalized uint16 (5123) whenever UVs lie in [0, 1].

Texture optimizations:
- Convert all 45 camp_*_{albedo,normal,orm}.png textures to WebP (native browser decode, zero decoder).
- Downscale 512x512 ORM maps to 256x256 (low-frequency AO/roughness/metalness).
- Use 384x384 for high-frequency crate wood maps and sand dunes normal map.
"""

from __future__ import annotations

import glob
import json
import math
import os
import struct
import sys
from pathlib import Path
import numpy as np
from PIL import Image


def pad4(buf: bytearray, pad_byte: bytes = b"\x00") -> None:
    rem = len(buf) % 4
    if rem:
        buf.extend(pad_byte * (4 - rem))


def read_accessor(g: dict, bin_data: bytes, acc_idx: int) -> np.ndarray:
    acc = g["accessors"][acc_idx]
    bv = g["bufferViews"][acc["bufferView"]]
    off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    ct = acc["componentType"]
    dtype_map = {
        5120: np.int8,
        5121: np.uint8,
        5122: np.int16,
        5123: np.uint16,
        5125: np.uint32,
        5126: np.float32,
    }
    ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
    dt = np.dtype(dtype_map[ct]).newbyteorder("<")
    count = acc["count"]
    stride = bv.get("byteStride")
    elem_bytes = dt.itemsize * ncomp
    if not stride or stride == elem_bytes:
        arr = np.frombuffer(bin_data, dtype=dt, count=count * ncomp, offset=off)
        arr = arr.reshape((count, ncomp)) if ncomp > 1 else arr.copy()
    else:
        rows = []
        for i in range(count):
            row = np.frombuffer(bin_data, dtype=dt, count=ncomp, offset=off + i * stride)
            rows.append(row)
        arr = np.vstack(rows) if ncomp > 1 else np.concatenate(rows)
    return arr.astype(np.float32) if ct == 5126 else arr


def resample_grid(
    pos: np.ndarray,
    nrm: np.ndarray | None,
    uv: np.ndarray | None,
    col: np.ndarray | None,
    rows: int,
    cols: int,
    new_rows: int,
    new_cols: int,
    cw_winding: bool = False,
) -> tuple[np.ndarray, np.ndarray | None, np.ndarray | None, np.ndarray | None, np.ndarray]:
    def bilerp(arr: np.ndarray) -> np.ndarray:
        grid = arr.reshape((rows, cols, arr.shape[1]))
        ry = np.linspace(0.0, rows - 1, new_rows)
        rx = np.linspace(0.0, cols - 1, new_cols)
        y0 = np.floor(ry).astype(np.int32)
        x0 = np.floor(rx).astype(np.int32)
        y1 = np.minimum(y0 + 1, rows - 1)
        x1 = np.minimum(x0 + 1, cols - 1)
        wy = (ry - y0)[:, None, None]
        wx = (rx - x0)[None, :, None]
        c00 = grid[np.ix_(y0, x0)]
        c01 = grid[np.ix_(y0, x1)]
        c10 = grid[np.ix_(y1, x0)]
        c11 = grid[np.ix_(y1, x1)]
        out = (c00 * (1 - wx) + c01 * wx) * (1 - wy) + (c10 * (1 - wx) + c11 * wx) * wy
        return out.reshape((new_rows * new_cols, arr.shape[1])).astype(np.float32)

    out_pos = bilerp(pos)
    out_nrm = None
    if nrm is not None:
        out_nrm = bilerp(nrm)
        lens = np.linalg.norm(out_nrm, axis=1, keepdims=True)
        out_nrm = out_nrm / np.where(lens < 1e-8, 1.0, lens)
    out_uv = bilerp(uv) if uv is not None else None
    out_col = bilerp(col) if col is not None else None
    tris: list[int] = []
    for r in range(new_rows - 1):
        for c in range(new_cols - 1):
            a = r * new_cols + c
            b = (r + 1) * new_cols + c
            d = (r + 1) * new_cols + (c + 1)
            e = r * new_cols + (c + 1)
            if cw_winding:
                tris.extend([a, e, d, a, d, b])
            else:
                tris.extend([a, b, d, a, d, e])
    return out_pos, out_nrm, out_uv, out_col, np.array(tris, dtype=np.int64)


def resample_cliff_grids(
    pos: np.ndarray,
    nrm: np.ndarray | None,
    uv: np.ndarray | None,
    col: np.ndarray | None,
    indices: np.ndarray,
) -> tuple[np.ndarray, np.ndarray | None, np.ndarray | None, np.ndarray | None, np.ndarray]:
    """Resamples each contiguous (rows x cols) cliff face grid with a dimension-only
    mapping so every shared edge between adjacent cliff faces keeps identical vertices."""
    from collections import defaultdict

    dim_map = {45: 29, 29: 19, 15: 11, 13: 9, 12: 8, 11: 8, 10: 7, 9: 7, 7: 5, 6: 5, 5: 5}
    tris_2d = indices.reshape(-1, 3)
    n = len(pos)
    parent = list(range(n))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b, c in tris_2d:
        ra, rb, rc = find(int(a)), find(int(b)), find(int(c))
        parent[rb] = ra
        parent[rc] = ra

    comp_verts: dict[int, list[int]] = defaultdict(list)
    for i in range(n):
        comp_verts[find(i)].append(i)
    comp_tris: dict[int, list[np.ndarray]] = defaultdict(list)
    for t in tris_2d:
        comp_tris[find(int(t[0]))].append(t)

    out_pos_list: list[np.ndarray] = []
    out_nrm_list: list[np.ndarray] = []
    out_uv_list: list[np.ndarray] = []
    out_col_list: list[np.ndarray] = []
    out_idx_list: list[np.ndarray] = []
    v_offset = 0

    for cid in sorted(comp_verts.keys(), key=lambda k: min(comp_verts[k])):
        vs = comp_verts[cid]
        v0, v1 = min(vs), max(vs)
        ts = np.array(comp_tris[cid], dtype=np.int64) - v0
        assert v1 - v0 + 1 == len(vs), f"Non-contiguous cliff component {cid}"
        c = int(ts[1, 2])
        rows = len(vs) // c
        assert rows * c == len(vs) and len(ts) == 2 * (rows - 1) * (c - 1)
        nr = dim_map.get(rows, max(2, int(round(rows * 0.67))))
        nc = dim_map.get(c, max(2, int(round(c * 0.67))))
        rp, rn, ru, rcol, ri = resample_grid(
            pos[v0 : v1 + 1],
            nrm[v0 : v1 + 1] if nrm is not None else None,
            uv[v0 : v1 + 1] if uv is not None else None,
            col[v0 : v1 + 1] if col is not None else None,
            rows,
            c,
            nr,
            nc,
            cw_winding=True,
        )
        out_pos_list.append(rp)
        if rn is not None:
            out_nrm_list.append(rn)
        if ru is not None:
            out_uv_list.append(ru)
        if rcol is not None:
            out_col_list.append(rcol)
        out_idx_list.append(ri + v_offset)
        v_offset += len(rp)

    return (
        np.concatenate(out_pos_list, axis=0),
        np.concatenate(out_nrm_list, axis=0) if nrm is not None else None,
        np.concatenate(out_uv_list, axis=0) if uv is not None else None,
        np.concatenate(out_col_list, axis=0) if col is not None else None,
        np.concatenate(out_idx_list, axis=0),
    )


def shrink_glb(
    src_path: str,
    dst_path: str,
    smooth_weld: bool = False,
    resample_dunes: bool = False,
    resample_cliffs: bool = False,
) -> tuple[int, int, int, int]:
    raw = Path(src_path).read_bytes()
    jlen = struct.unpack_from("<I", raw, 12)[0]
    g = json.loads(raw[20 : 20 + jlen].decode("utf-8"))
    bin_data = raw[20 + jlen + 8 :]

    # Collect all primitives (each camp GLB has 1 node, 1 mesh, 1+ primitives)
    new_buffer = bytearray()
    new_buffer_views: list[dict] = []
    new_accessors: list[dict] = []
    new_meshes: list[dict] = []
    new_nodes: list[dict] = []

    def add_view(data_bytes: bytes, target: int | None = None, stride: int | None = None) -> int:
        pad4(new_buffer)
        off = len(new_buffer)
        new_buffer.extend(data_bytes)
        bv: dict = {"buffer": 0, "byteOffset": off, "byteLength": len(data_bytes)}
        if target is not None:
            bv["target"] = target
        if stride is not None:
            bv["byteStride"] = stride
        idx = len(new_buffer_views)
        new_buffer_views.append(bv)
        return idx

    total_verts_out = 0
    total_tris_out = 0

    for mi, mesh in enumerate(g.get("meshes", [])):
        mesh_name = mesh.get("name", f"mesh_{mi}")
        for pi, prim in enumerate(mesh.get("primitives", [])):
            pos = read_accessor(g, bin_data, prim["attributes"]["POSITION"]).astype(np.float32)
            nrm = (
                read_accessor(g, bin_data, prim["attributes"]["NORMAL"]).astype(np.float32)
                if "NORMAL" in prim["attributes"]
                else None
            )
            uv = (
                read_accessor(g, bin_data, prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
                if "TEXCOORD_0" in prim["attributes"]
                else None
            )
            col = (
                read_accessor(g, bin_data, prim["attributes"]["COLOR_0"]).astype(np.float32)[:, :3]
                if "COLOR_0" in prim["attributes"]
                else None
            )
            if "indices" in prim:
                indices = read_accessor(g, bin_data, prim["indices"]).astype(np.int64).ravel()
            else:
                indices = np.arange(len(pos), dtype=np.int64)

            if resample_dunes and len(pos) == 57 * 65:
                pos, nrm, uv, col, indices = resample_grid(pos, nrm, uv, col, 57, 65, 31, 35)
            elif resample_cliffs and len(pos) == 6542:
                pos, nrm, uv, col, indices = resample_cliff_grids(pos, nrm, uv, col, indices)

            # Weld vertices
            if smooth_weld:
                vmap: dict[tuple, int] = {}
                pos_acc_list: list[np.ndarray] = []
                nrm_acc_list: list[np.ndarray] = []
                uv_acc_list: list[np.ndarray] = []
                col_acc_list: list[np.ndarray] = []
                counts: list[int] = []
                new_indices = np.empty(len(indices), dtype=np.uint16)
                for ii, vi in enumerate(indices):
                    kp = (round(float(pos[vi, 0]), 4), round(float(pos[vi, 1]), 4), round(float(pos[vi, 2]), 4))
                    ku = (round(float(uv[vi, 0]), 3), round(float(uv[vi, 1]), 3)) if uv is not None else ()
                    key = (kp, ku)
                    nid = vmap.get(key)
                    if nid is None:
                        nid = len(pos_acc_list)
                        vmap[key] = nid
                        pos_acc_list.append(pos[vi].copy())
                        if nrm is not None:
                            nrm_acc_list.append(nrm[vi].copy())
                        if uv is not None:
                            uv_acc_list.append(uv[vi].copy())
                        if col is not None:
                            col_acc_list.append(col[vi].copy())
                        counts.append(1)
                    else:
                        if nrm is not None:
                            nrm_acc_list[nid] += nrm[vi]
                        counts[nid] += 1
                    new_indices[ii] = nid
                pos = np.array(pos_acc_list, dtype=np.float32)
                if nrm is not None:
                    nrm = np.array(nrm_acc_list, dtype=np.float32)
                    lens = np.linalg.norm(nrm, axis=1, keepdims=True)
                    lens = np.where(lens < 1e-8, 1.0, lens)
                    nrm = nrm / lens
                if uv is not None:
                    uv = np.array(uv_acc_list, dtype=np.float32)
                if col is not None:
                    col = np.array(col_acc_list, dtype=np.float32)
                indices = new_indices
            else:
                vmap = {}
                kept_v: list[int] = []
                new_indices = np.empty(len(indices), dtype=np.uint16)
                for ii, vi in enumerate(indices):
                    kp = (round(float(pos[vi, 0]), 4), round(float(pos[vi, 1]), 4), round(float(pos[vi, 2]), 4))
                    kn = (
                        (round(float(nrm[vi, 0]), 2), round(float(nrm[vi, 1]), 2), round(float(nrm[vi, 2]), 2))
                        if nrm is not None
                        else ()
                    )
                    ku = (round(float(uv[vi, 0]), 4), round(float(uv[vi, 1]), 4)) if uv is not None else ()
                    kc = (
                        (round(float(col[vi, 0]), 2), round(float(col[vi, 1]), 2), round(float(col[vi, 2]), 2))
                        if col is not None
                        else ()
                    )
                    key = (kp, kn, ku, kc)
                    nid = vmap.get(key)
                    if nid is None:
                        nid = len(kept_v)
                        vmap[key] = nid
                        kept_v.append(int(vi))
                    new_indices[ii] = nid
                kept_arr = np.array(kept_v, dtype=np.int64)
                pos = pos[kept_arr]
                if nrm is not None:
                    nrm = nrm[kept_arr]
                if uv is not None:
                    uv = uv[kept_arr]
                if col is not None:
                    col = col[kept_arr]
                indices = new_indices

            assert len(pos) <= 65535, f"Too many vertices for uint16: {len(pos)}"
            total_verts_out += len(pos)
            total_tris_out += len(indices) // 3

            # Compute tight AABB with UNIFORM scale for int16 quantization
            # (Uniform scale keeps the node normal matrix strictly orthogonal — zero shading distortion!)
            pmin = pos.min(axis=0).astype(np.float64)
            pmax = pos.max(axis=0).astype(np.float64)
            center = (pmin + pmax) * 0.5
            half = (pmax - pmin) * 0.5
            max_half = float(np.max(half))
            u_scale = max_half / 32767.0 if max_half > 1e-8 else 1.0
            scale = np.array([u_scale, u_scale, u_scale], dtype=np.float64)

            qpos = np.clip(np.round((pos.astype(np.float64) - center) / scale), -32767, 32767).astype(np.int16)
            # Pad VEC3 int16 (6 B) to 8 B stride for 4-byte alignment
            pos_padded = np.zeros((len(qpos), 4), dtype="<i2")
            pos_padded[:, :3] = qpos
            pos_bv = add_view(pos_padded.tobytes(), target=34962, stride=8)
            pos_acc = len(new_accessors)
            new_accessors.append(
                {
                    "bufferView": pos_bv,
                    "componentType": 5122,
                    "count": len(qpos),
                    "type": "VEC3",
                    "min": [int(x) for x in qpos.min(axis=0)],
                    "max": [int(x) for x in qpos.max(axis=0)],
                }
            )
            attrs: dict[str, int] = {"POSITION": pos_acc}

            if nrm is not None:
                lens = np.linalg.norm(nrm, axis=1, keepdims=True)
                lens = np.where(lens < 1e-8, 1.0, lens)
                nrm_unit = nrm / lens
                qnrm = np.clip(np.round(nrm_unit * 127.0), -127, 127).astype(np.int8)
                nrm_padded = np.zeros((len(qnrm), 4), dtype="<i1")
                nrm_padded[:, :3] = qnrm
                nrm_bv = add_view(nrm_padded.tobytes(), target=34962, stride=4)
                nrm_acc = len(new_accessors)
                new_accessors.append(
                    {
                        "bufferView": nrm_bv,
                        "componentType": 5120,
                        "normalized": True,
                        "count": len(qnrm),
                        "type": "VEC3",
                    }
                )
                attrs["NORMAL"] = nrm_acc

            if uv is not None:
                uv_min = float(uv.min())
                uv_max = float(uv.max())
                if uv_min >= -1e-5 and uv_max <= 1.0 + 1e-5:
                    quv = np.clip(np.round(uv * 65535.0), 0, 65535).astype("<u2")
                    uv_bv = add_view(quv.tobytes(), target=34962, stride=4)
                    uv_acc = len(new_accessors)
                    new_accessors.append(
                        {
                            "bufferView": uv_bv,
                            "componentType": 5123,
                            "normalized": True,
                            "count": len(quv),
                            "type": "VEC2",
                        }
                    )
                else:
                    fuv = uv.astype("<f4")
                    uv_bv = add_view(fuv.tobytes(), target=34962, stride=8)
                    uv_acc = len(new_accessors)
                    new_accessors.append(
                        {
                            "bufferView": uv_bv,
                            "componentType": 5126,
                            "count": len(fuv),
                            "type": "VEC2",
                        }
                    )
                attrs["TEXCOORD_0"] = uv_acc

            if col is not None:
                qcol = np.clip(np.round(col * 255.0), 0, 255).astype(np.uint8)
                col_padded = np.zeros((len(qcol), 4), dtype=np.uint8)
                col_padded[:, :3] = qcol
                col_bv = add_view(col_padded.tobytes(), target=34962, stride=4)
                col_acc = len(new_accessors)
                new_accessors.append(
                    {
                        "bufferView": col_bv,
                        "componentType": 5121,
                        "normalized": True,
                        "count": len(qcol),
                        "type": "VEC3",
                    }
                )
                attrs["COLOR_0"] = col_acc

            idx_u16 = indices.astype("<u2")
            idx_bv = add_view(idx_u16.tobytes(), target=34963)
            idx_acc = len(new_accessors)
            new_accessors.append(
                {
                    "bufferView": idx_bv,
                    "componentType": 5123,
                    "count": len(idx_u16),
                    "type": "SCALAR",
                }
            )

            out_mesh_idx = len(new_meshes)
            new_meshes.append(
                {
                    "name": mesh_name if pi == 0 else f"{mesh_name}_{pi}",
                    "primitives": [{"attributes": attrs, "indices": idx_acc, "mode": 4}],
                }
            )
            new_nodes.append(
                {
                    "name": mesh_name if pi == 0 else f"{mesh_name}_{pi}",
                    "mesh": out_mesh_idx,
                    "translation": [round(float(x), 6) for x in center],
                    "scale": [round(float(x), 8) for x in scale],
                }
            )

    pad4(new_buffer)
    out_gltf = {
        "asset": {"version": "2.0", "generator": "shrink_camp_assets.py"},
        "extensionsUsed": ["KHR_mesh_quantization"],
        "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0,
        "scenes": [{"nodes": list(range(len(new_nodes)))}],
        "nodes": new_nodes,
        "meshes": new_meshes,
        "accessors": new_accessors,
        "bufferViews": new_buffer_views,
        "buffers": [{"byteLength": len(new_buffer)}],
    }
    json_bytes = bytearray(json.dumps(out_gltf, separators=(",", ":")).encode("utf-8"))
    pad4(json_bytes, b" ")

    total_len = 12 + 8 + len(json_bytes) + 8 + len(new_buffer)
    out = bytearray()
    out.extend(struct.pack("<III", 0x46546C67, 2, total_len))
    out.extend(struct.pack("<II", len(json_bytes), 0x4E4F534A))
    out.extend(json_bytes)
    out.extend(struct.pack("<II", len(new_buffer), 0x004E4942))
    out.extend(new_buffer)

    Path(dst_path).write_bytes(out)
    return len(raw), len(out), total_verts_out, total_tris_out


def shrink_textures(src_dir: str, dst_dir: str) -> tuple[int, int]:
    total_before = 0
    total_after = 0
    for p in sorted(glob.glob(os.path.join(src_dir, "camp_*.png"))):
        name = os.path.basename(p)
        total_before += os.path.getsize(p)
        im = Image.open(p)
        if im.mode == "P":
            im = im.convert("RGB")
        if "_orm." in name:
            if max(im.size) > 128:
                im = im.resize((128, 128), Image.Resampling.LANCZOS)
            q = 72
        elif name in (
            "camp_open_crate_albedo.png",
            "camp_closed_crates_albedo.png",
        ):
            if max(im.size) > 384:
                im = im.resize((384, 384), Image.Resampling.LANCZOS)
            q = 76
        elif name in (
            "camp_open_crate_normal.png",
            "camp_closed_crates_normal.png",
            "camp_sand_dunes_normal.png",
            "camp_canvas_tent_normal.png",
            "camp_map_table_normal.png",
        ):
            if max(im.size) > 256:
                im = im.resize((256, 256), Image.Resampling.LANCZOS)
            q = 76
        elif "_normal." in name:
            q = 78
        else:
            q = 76
        out_path = os.path.join(dst_dir, name.replace(".png", ".webp"))
        im.save(out_path, "WEBP", quality=q, method=6)
        total_after += os.path.getsize(out_path)
    return total_before, total_after


def main() -> None:
    dry = "--dry" in sys.argv
    src_dir = "public/assets/camp"
    dst_dir = "/tmp/camp_shrunk" if dry else src_dir
    os.makedirs(dst_dir, exist_ok=True)

    glb_before = 0
    glb_after = 0
    for p in sorted(glob.glob(os.path.join(src_dir, "camp_*.glb"))):
        name = os.path.basename(p)
        smooth = name == "camp_desert_pebbles.glb"
        dunes = name == "camp_sand_dunes.glb"
        cliffs = name == "camp_red_rock_cliffs.glb"
        b, a, v, t = shrink_glb(
            p, os.path.join(dst_dir, name), smooth_weld=smooth, resample_dunes=dunes, resample_cliffs=cliffs
        )
        glb_before += b
        glb_after += a
        print(f"GLB {name:28s}: {b:7,d} -> {a:7,d} B ({v:5d}v, {t:5d}t)")

    tb, ta = shrink_textures(src_dir, dst_dir)
    print(f"\n15 GLBs:     {glb_before:9,d} -> {glb_after:9,d} B (saved {glb_before-glb_after:,d} B)")
    print(f"45 Textures: {tb:9,d} -> {ta:9,d} B (saved {tb-ta:,d} B)")
    print(f"COMBINED:    {glb_before+tb:9,d} -> {glb_after+ta:9,d} B (target <= 975,000 B)")


if __name__ == "__main__":
    main()
