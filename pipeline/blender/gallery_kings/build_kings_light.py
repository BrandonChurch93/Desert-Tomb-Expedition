#!/usr/bin/env python3
"""Deterministic Blender 4.5.17 + KHR_mesh_quantization LIGHT-tier generator for all 8 Gallery kings (Ruling 513f).

Generates 8 lightweight GLBs (<= 6,000 tris each, <= 100,000 tris across all 17 placed kings
including Escape's fallen King 2, total hosted size <= 600,000 B) from the existing film/Trial-149
king GLBs while preserving exact world-space placement, normals, TEXCOORD_0 (PBR), and
TEXCOORD_1 (RGBM lightmap; omitted only when identical to TEXCOORD_0, where runtime aliases uv -> uv1).

Usage:
  blender --background --factory-startup --python pipeline/blender/gallery_kings/build_kings_light.py
"""

from __future__ import annotations

import hashlib
import json
import struct
import tempfile
from pathlib import Path

import bpy
import numpy as np

REPO_ROOT = Path(__file__).resolve().parents[3]
GALLERY = REPO_ROOT / "public" / "assets" / "gallery"

# (id, src_rel, dst_rel, target_tris, placements)
KING_SPECS = [
    ("king1", "bay1/king_left1.glb",       "bay1/king_left1_light.glb",       2600, 1),
    ("king2", "kings/king2/king2.glb",     "kings/king2/king2_light.glb",     2500, 3),  # right_2, right_6, escape_fallen_king
    ("king3", "kings/king3/king3.glb",     "kings/king3/king3_light.glb",     2800, 3),  # left_3, left_7, right_8
    ("king4", "kings/king4/king4.glb",     "kings/king4/king4_light.glb",     2800, 2),  # left_4, left_8
    ("king5", "kings/king5/king5.glb",     "kings/king5/king5_light.glb",     2800, 2),  # right_4, left_6
    ("king6", "kings/king6/king6.glb",     "kings/king6/king6_light.glb",     2600, 2),  # left_2, left_5
    ("king7", "kings/king7/king7.glb",     "kings/king7/king7_light.glb",     3600, 2),  # right_1, right_5 (hero near king)
    ("king8", "kings/king8/king8.glb",     "kings/king8/king8_light.glb",     2100, 2),  # right_3, right_7
]


def read_glb_mesh(glb_path: Path):
    data = glb_path.read_bytes()
    magic, ver, _ = struct.unpack_from("<4sII", data, 0)
    assert magic == b"glTF" and ver == 2
    jlen, jtype = struct.unpack_from("<I4s", data, 12)
    assert jtype == b"JSON"
    j = json.loads(data[20 : 20 + jlen].decode("utf-8"))
    blen, btype = struct.unpack_from("<I4s", data, 20 + jlen)
    assert btype == b"BIN\x00"
    bin_data = data[20 + jlen + 8 : 20 + jlen + 8 + blen]

    def read_accessor(idx: int) -> np.ndarray:
        acc = j["accessors"][idx]
        bv = j["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        count = acc["count"]
        ct = acc["componentType"]
        dtype_map = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
        ncomp_map = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
        dt = dtype_map[ct]
        nc = ncomp_map[acc["type"]]
        stride = bv.get("byteStride", nc * np.dtype(dt).itemsize)
        if stride == nc * np.dtype(dt).itemsize:
            arr = np.frombuffer(bin_data, dtype=dt, count=count * nc, offset=off).reshape(count, nc)
        else:
            out = np.empty((count, nc), dtype=dt)
            for i in range(count):
                out[i] = np.frombuffer(bin_data, dtype=dt, count=nc, offset=off + i * stride)
            arr = out
        return arr.copy()

    prim = j["meshes"][0]["primitives"][0]
    attrs = prim["attributes"]
    pos = read_accessor(attrs["POSITION"]).astype(np.float32)
    norm = read_accessor(attrs["NORMAL"]).astype(np.float32) if "NORMAL" in attrs else None
    uv0 = read_accessor(attrs["TEXCOORD_0"]).astype(np.float32) if "TEXCOORD_0" in attrs else None
    uv1 = read_accessor(attrs["TEXCOORD_1"]).astype(np.float32) if "TEXCOORD_1" in attrs else None
    indices = read_accessor(prim["indices"]).reshape(-1).astype(np.uint32)
    node_name = j["nodes"][0].get("name", "king_light") if j.get("nodes") else "king_light"
    mesh_name = j["meshes"][0].get("name", "king_light")
    return pos, norm, uv0, uv1, indices, node_name, mesh_name


def write_quantized_glb(
    out_path: Path,
    pos: np.ndarray,
    norm: np.ndarray | None,
    uv0: np.ndarray | None,
    uv1: np.ndarray | None,
    indices: np.ndarray,
    node_name: str,
    mesh_name: str,
) -> tuple[int, int, int, bool]:
    """Write a KHR_mesh_quantization GLB with post-quantization vertex deduplication."""
    # Omit uv1 when identical to uv0 (runtime loaders alias uv -> uv1 when uv1 is absent)
    keep_uv1 = uv1 is not None and (uv0 is None or not np.allclose(uv0, uv1, atol=1e-4))

    # Quantize POSITION to normalized int16 [-32767, 32767] inside node translation + scale
    pmin = pos.min(axis=0).astype(np.float64)
    pmax = pos.max(axis=0).astype(np.float64)
    center = (pmin + pmax) * 0.5
    half = np.maximum((pmax - pmin) * 0.5, 1e-6)
    pos_norm = np.clip((pos.astype(np.float64) - center) / half, -1.0, 1.0)
    pos_i16 = np.rint(pos_norm * 32767.0).astype(np.int16)

    # Quantize NORMAL to normalized int8 [-127, 127]
    n_i8 = None
    if norm is not None:
        nlen = np.linalg.norm(norm, axis=1, keepdims=True)
        nunit = np.divide(norm, np.maximum(nlen, 1e-8))
        n_i8 = np.rint(np.clip(nunit, -1.0, 1.0) * 127.0).astype(np.int8)

    # Quantize UVs to normalized uint16 [0, 65535]
    uv0_u16 = np.rint(np.clip(uv0, 0.0, 1.0) * 65535.0).astype(np.uint16) if uv0 is not None else None
    uv1_u16 = np.rint(np.clip(uv1, 0.0, 1.0) * 65535.0).astype(np.uint16) if keep_uv1 else None

    # Lossless post-quantization vertex deduplication
    n_raw = pos_i16.shape[0]
    parts = [pos_i16.view(np.uint8).reshape(n_raw, -1)]
    if n_i8 is not None:
        parts.append(n_i8.view(np.uint8).reshape(n_raw, -1))
    if uv0_u16 is not None:
        parts.append(uv0_u16.view(np.uint8).reshape(n_raw, -1))
    if uv1_u16 is not None:
        parts.append(uv1_u16.view(np.uint8).reshape(n_raw, -1))
    packed = np.ascontiguousarray(np.concatenate(parts, axis=1))
    row_view = packed.view(np.dtype((np.void, packed.shape[1]))).ravel()
    _, first_idx, inv_idx = np.unique(row_view, return_index=True, return_inverse=True)
    # Preserve deterministic vertex order by sorting first_idx
    order = np.argsort(first_idx)
    remap = np.empty_like(order)
    remap[order] = np.arange(order.size, dtype=order.dtype)
    uniq_idx = first_idx[order]
    new_indices = remap[inv_idx[indices]].astype(np.uint16)

    pos_i16 = pos_i16[uniq_idx]
    if n_i8 is not None:
        n_i8 = n_i8[uniq_idx]
    if uv0_u16 is not None:
        uv0_u16 = uv0_u16[uniq_idx]
    if uv1_u16 is not None:
        uv1_u16 = uv1_u16[uniq_idx]

    n_verts = pos_i16.shape[0]
    assert n_verts <= 65535, f"{out_path.name}: {n_verts} verts > 65535"

    # Pad VEC3 int16 -> 8 B stride, VEC3 int8 -> 4 B stride (glTF 4-byte alignment)
    pos_pad = np.zeros((n_verts, 4), dtype=np.int16)
    pos_pad[:, :3] = pos_i16
    pos_bytes = pos_pad.tobytes()

    norm_bytes = None
    if n_i8 is not None:
        n_pad = np.zeros((n_verts, 4), dtype=np.int8)
        n_pad[:, :3] = n_i8
        norm_bytes = n_pad.tobytes()

    bin_buf = bytearray()
    buffer_views = []
    accessors = []
    attributes = {}

    def add_bv(raw: bytes, target: int, byte_stride: int | None = None) -> int:
        while len(bin_buf) % 4 != 0:
            bin_buf.append(0)
        bv = {"buffer": 0, "byteOffset": len(bin_buf), "byteLength": len(raw), "target": target}
        if byte_stride is not None:
            bv["byteStride"] = byte_stride
        bin_buf.extend(raw)
        idx = len(buffer_views)
        buffer_views.append(bv)
        return idx

    bv_pos = add_bv(pos_bytes, 34962, byte_stride=8)
    attributes["POSITION"] = len(accessors)
    accessors.append({
        "bufferView": bv_pos,
        "componentType": 5122,
        "normalized": True,
        "count": n_verts,
        "type": "VEC3",
        "min": [int(pos_i16[:, 0].min()), int(pos_i16[:, 1].min()), int(pos_i16[:, 2].min())],
        "max": [int(pos_i16[:, 0].max()), int(pos_i16[:, 1].max()), int(pos_i16[:, 2].max())],
    })

    if norm_bytes is not None:
        bv_norm = add_bv(norm_bytes, 34962, byte_stride=4)
        attributes["NORMAL"] = len(accessors)
        accessors.append({
            "bufferView": bv_norm,
            "componentType": 5120,
            "normalized": True,
            "count": n_verts,
            "type": "VEC3",
        })

    if uv0_u16 is not None:
        bv_uv0 = add_bv(uv0_u16.tobytes(), 34962, byte_stride=4)
        attributes["TEXCOORD_0"] = len(accessors)
        accessors.append({
            "bufferView": bv_uv0,
            "componentType": 5123,
            "normalized": True,
            "count": n_verts,
            "type": "VEC2",
        })

    if uv1_u16 is not None:
        bv_uv1 = add_bv(uv1_u16.tobytes(), 34962, byte_stride=4)
        attributes["TEXCOORD_1"] = len(accessors)
        accessors.append({
            "bufferView": bv_uv1,
            "componentType": 5123,
            "normalized": True,
            "count": n_verts,
            "type": "VEC2",
        })

    bv_idx = add_bv(new_indices.tobytes(), 34963)
    acc_idx = len(accessors)
    accessors.append({
        "bufferView": bv_idx,
        "componentType": 5123,
        "count": int(new_indices.size),
        "type": "SCALAR",
    })

    while len(bin_buf) % 4 != 0:
        bin_buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "build_kings_light.py (Ruling 513f)"},
        "extensionsUsed": ["KHR_mesh_quantization"],
        "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{
            "name": node_name,
            "mesh": 0,
            "translation": [round(float(x), 6) for x in center],
            "scale": [round(float(x), 6) for x in half],
        }],
        "meshes": [{
            "name": mesh_name,
            "primitives": [{"attributes": attributes, "indices": acc_idx}],
        }],
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_buf)}],
    }

    j_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(j_bytes) % 4 != 0:
        j_bytes += b" "

    total_len = 12 + 8 + len(j_bytes) + 8 + len(bin_buf)
    out_glb = (
        struct.pack("<4sII", b"glTF", 2, total_len)
        + struct.pack("<I4s", len(j_bytes), b"JSON") + j_bytes
        + struct.pack("<I4s", len(bin_buf), b"BIN\x00") + bytes(bin_buf)
    )
    out_path.write_bytes(out_glb)
    return int(new_indices.size // 3), n_verts, len(out_glb), keep_uv1


def build_one(king_id: str, src_rel: str, dst_rel: str, target_tris: int) -> tuple[int, int, str]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    src_path = GALLERY / src_rel
    dst_path = GALLERY / dst_rel
    bpy.ops.import_scene.gltf(filepath=str(src_path))

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    assert len(meshes) >= 1, f"No mesh in {src_path}"

    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Clear custom split normals + merge coincident vertices + triangulate before decimation
    bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-4)
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.object.mode_set(mode="OBJECT")

    orig_tris = len(obj.data.polygons)
    ratio = min(1.0, max(0.01, float(target_tris) / float(max(1, orig_tris))))

    mod = obj.modifiers.new(name="DecimateLight", type="DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)

    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.customdata_custom_splitnormals_clear()

    with tempfile.TemporaryDirectory() as td:
        tmp_glb = Path(td) / f"{king_id}_tmp.glb"
        bpy.ops.export_scene.gltf(
            filepath=str(tmp_glb),
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_texcoords=True,
            export_normals=False,
            export_tangents=False,
            export_materials="NONE",
            export_vertex_color="NONE",
            export_animations=False,
        )
        pos, norm, uv0, uv1, indices, node_name, mesh_name = read_glb_mesh(tmp_glb)

    tris, nverts, nbytes, keep_uv1 = write_quantized_glb(dst_path, pos, norm, uv0, uv1, indices, node_name, mesh_name)
    sha = hashlib.sha256(dst_path.read_bytes()).hexdigest()
    print(f"[{king_id}] orig={orig_tris:7,d} -> light={tris:5,d} tris ({nverts:4,d} verts, uv1={'kept' if keep_uv1 else 'alias'}) | {nbytes:7,d} B | sha256={sha}")
    return tris, nbytes, sha


def main():
    total_bytes = 0
    total_17_tris = 0
    for king_id, src_rel, dst_rel, target_tris, placements in KING_SPECS:
        tris, nbytes, _ = build_one(king_id, src_rel, dst_rel, target_tris)
        assert tris <= 6000, f"{king_id}: {tris} > 6000 cap!"
        total_bytes += nbytes
        total_17_tris += tris * placements
    print(f"TOTAL 8 LIGHT GLBs: {total_bytes:,} B (cap 600,000 B -> {'PASS' if total_bytes <= 600000 else 'OVER'})")
    print(f"TOTAL 17 PLACED KINGS: {total_17_tris:,} tris (cap 100,000 -> {'PASS' if total_17_tris <= 100000 else 'OVER'})")


if __name__ == "__main__":
    main()
