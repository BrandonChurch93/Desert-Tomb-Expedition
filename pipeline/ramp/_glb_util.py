#!/usr/bin/env python3
"""Shared pure-Python glTF 2.0 (.glb) writer for Entry Ramp offline asset scripts."""
import json
import os
import struct
import numpy as np


def write_glb_multi(path: str, meshes: list[dict]) -> int:
    """
    Write one or more named meshes to a single binary glTF 2.0 (.glb) file.
    Each item in `meshes` is a dict:
      {
        "name": str,
        "pos": np.ndarray (N, 3) float32,
        "nrm": np.ndarray (N, 3) float32,
        "uv":  np.ndarray (N, 2) float32,
        "col": np.ndarray (N, 3) float32 | None,   # optional COLOR_0
        "idx": np.ndarray (M,)   uint32,
      }
    """
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bin_chunks: list[bytes] = []
    buffer_views: list[dict] = []
    accessors: list[dict] = []
    gltf_meshes: list[dict] = []
    gltf_nodes: list[dict] = []
    offset = 0

    def add_buf(arr: np.ndarray, target: int, acc_type: str, comp_type: int, with_bounds: bool = False) -> int:
        nonlocal offset
        raw = arr.tobytes()
        pad = (4 - (len(raw) % 4)) % 4
        bv_idx = len(buffer_views)
        buffer_views.append({
            "buffer": 0,
            "byteOffset": offset,
            "byteLength": len(raw),
            "target": target,
        })
        bin_chunks.append(raw + b"\x00" * pad)
        offset += len(raw) + pad
        acc: dict = {
            "bufferView": bv_idx,
            "componentType": comp_type,
            "count": int(arr.shape[0]),
            "type": acc_type,
        }
        if with_bounds:
            acc["min"] = [float(x) for x in arr.min(axis=0)]
            acc["max"] = [float(x) for x in arr.max(axis=0)]
        acc_idx = len(accessors)
        accessors.append(acc)
        return acc_idx

    for m in meshes:
        pos = np.asarray(m["pos"], dtype=np.float32)
        nrm = np.asarray(m["nrm"], dtype=np.float32)
        uv = np.asarray(m["uv"], dtype=np.float32)
        idx = np.asarray(m["idx"], dtype=np.uint32)
        attrs = {
            "POSITION": add_buf(pos, 34962, "VEC3", 5126, with_bounds=True),
            "NORMAL": add_buf(nrm, 34962, "VEC3", 5126),
            "TEXCOORD_0": add_buf(uv, 34962, "VEC2", 5126),
        }
        if m.get("col") is not None:
            col = np.asarray(m["col"], dtype=np.float32)
            attrs["COLOR_0"] = add_buf(col, 34962, "VEC3", 5126)
        idx_acc = add_buf(idx, 34963, "SCALAR", 5125)
        mesh_idx = len(gltf_meshes)
        gltf_meshes.append({
            "name": m["name"],
            "primitives": [{"attributes": attrs, "indices": idx_acc, "mode": 4}],
        })
        gltf_nodes.append({"name": m["name"], "mesh": mesh_idx})

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/ramp/_glb_util.py"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(gltf_nodes)))}],
        "nodes": gltf_nodes,
        "meshes": gltf_meshes,
        "buffers": [{"byteLength": offset}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    jpad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * jpad
    bin_bytes = b"".join(bin_chunks)
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    jchunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bchunk = struct.pack("<II", len(bin_bytes), 0x004E4942) + bin_bytes
    with open(path, "wb") as f:
        f.write(header + jchunk + bchunk)
    return os.path.getsize(path)
