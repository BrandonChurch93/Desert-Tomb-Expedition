#!/usr/bin/env python3
"""
Deterministic Round 28 refinement of `scorpion_leg_tibia_mesh` in
`public/assets/creatures/scorpion/scorpion.glb`:
- Smoothly tapers the lower half of the tibia (x in [0.90, 1.88]) from the broad
  blunt 16 cm cylinder into a slender curved arachnid tarsus + grounded flared
  foot-pad/claw sole matching T-H / S09.
- Preserves exact mesh name, triangle count (13,856 <= 25,000), UV layout,
  knee joint (x <= 0.90 untouched), and exact tibia length (maxX = 1.8788 m).
- Recomputes smooth welded normals across UV seams.
"""
import json
import struct
import sys
from pathlib import Path
import numpy as np


def smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def refine_tibia(pos: np.ndarray, idx: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    new_pos = pos.copy().astype(np.float64)
    x = new_pos[:, 0]
    y = new_pos[:, 1]
    z = new_pos[:, 2]

    # Only reshape lower leg below x = 0.90 so knee joint stays 100% intact
    mask = x > 0.90
    xm = x[mask]
    ym = y[mask]
    zm = z[mask]

    # Normalized lower-leg parameter t in [0, 1] from x=0.90 to x=1.8788
    x_min = 0.90
    x_max = 1.8788
    t = np.clip((xm - x_min) / (x_max - x_min), 0.0, 1.0)

    # Approximate original shaft centerline y_c(x) (tibia arches slightly +Y mid-shaft, -> 0 at tip)
    cy = 0.095 * (1.0 - smoothstep(0.0, 0.95, t))

    dy = ym - cy
    dz = zm

    # Smooth anatomical taper from 1.0 at knee-side (t=0) down to slender 0.44 tarsus (t=0.78),
    # a subtle rounded tarsal ankle knuckle around t=0.84, then a sculpted dark curved claw-pad
    # tapering cleanly to a compact rounded sole (r ~ 0.015 m) right at x = 1.8788, y = 0.0
    # (so meshMinY == tipY with ZERO artificial hover gap and NO flat cut-off cylinder!).
    taper = 1.0 - 0.58 * smoothstep(0.0, 0.80, t)  # 1.0 -> 0.42
    ankle_knuckle = 1.0 + 0.14 * np.exp(-((t - 0.84) / 0.07) ** 2)
    tip_round = 1.0 - 0.42 * smoothstep(0.88, 1.0, t)  # rounded claw-tip taper at the very end

    dy_scaled = dy * taper * ankle_knuckle * tip_round
    dz_scaled = dz * taper * ankle_knuckle * tip_round

    # Expand the pinpoint x=1.8788 ring slightly from 0.009 m to 0.016 m rounded dark claw pad
    tip_flare = smoothstep(0.94, 1.0, t)
    r_orig = np.sqrt(dy * dy + dz * dz)
    r_scaled = np.sqrt(dy_scaled * dy_scaled + dz_scaled * dz_scaled)
    pad_target_r = 0.016 * tip_flare
    blend_r = np.where(r_orig > 1e-4, np.maximum(r_scaled, pad_target_r), r_scaled)
    scale_boost = np.divide(blend_r, r_scaled, out=np.ones_like(r_scaled), where=r_scaled > 1e-5)
    dy_final = dy_scaled * scale_boost
    dz_final = dz_scaled * scale_boost

    # Keep centerline anchored at y = 0.0 at x = 1.8788 (ZERO hover gap!) with a gentle organic
    # outward bow along the lower tarsus (peaking around t=0.75 and tucking into the grounded sole)
    new_cy = cy * (1.0 - smoothstep(0.10, 0.96, t)) + 0.022 * np.sin(np.pi * smoothstep(0.40, 1.0, t))

    # Smoothly distribute the lower shaft rings so the transition into the rounded claw-pad is sleek
    shoulder_pull = -0.040 * np.sin(np.pi * smoothstep(0.58, 0.96, t)) * (1.0 - smoothstep(0.95, 1.0, t))
    xm_final = np.clip(xm + shoulder_pull, x_min, x_max)

    new_pos[mask, 0] = xm_final
    new_pos[mask, 1] = new_cy + dy_final
    new_pos[mask, 2] = dz_final

    # Recompute smooth welded normals (weld by quantized position so UV seams stay smooth)
    tri_idx = idx.reshape(-1, 3)
    p0 = new_pos[tri_idx[:, 0]]
    p1 = new_pos[tri_idx[:, 1]]
    p2 = new_pos[tri_idx[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)  # area-weighted face normals

    v_norm = np.zeros_like(new_pos)
    for k in range(3):
        np.add.at(v_norm, tri_idx[:, k], fn)

    # Weld normals across identical 3D positions (UV seam vertices)
    keys = np.round(new_pos * 10000.0).astype(np.int64)
    key_map: dict[tuple[int, int, int], np.ndarray] = {}
    for i in range(len(new_pos)):
        k = (int(keys[i, 0]), int(keys[i, 1]), int(keys[i, 2]))
        if k in key_map:
            key_map[k] = key_map[k] + v_norm[i]
        else:
            key_map[k] = v_norm[i].copy()
    for i in range(len(new_pos)):
        k = (int(keys[i, 0]), int(keys[i, 1]), int(keys[i, 2]))
        n = key_map[k]
        ln = np.linalg.norm(n)
        v_norm[i] = n / ln if ln > 1e-8 else np.array([1.0, 0.0, 0.0])

    return new_pos.astype(np.float32), v_norm.astype(np.float32)


def main() -> None:
    glb_path = Path(sys.argv[1] if len(sys.argv) > 1 else "public/assets/creatures/scorpion/scorpion.glb")
    raw = glb_path.read_bytes()
    magic, version, total_len = struct.unpack_from("<III", raw, 0)
    assert magic == 0x46546C67, "Not a valid GLB file"

    c0_len, c0_type = struct.unpack_from("<II", raw, 12)
    assert c0_type == 0x4E4F534A
    gltf = json.loads(raw[20 : 20 + c0_len].decode("utf-8"))

    c1_off = 20 + c0_len
    c1_len, c1_type = struct.unpack_from("<II", raw, c1_off)
    assert c1_type == 0x004E4942
    bin_buf = bytearray(raw[c1_off + 8 : c1_off + 8 + c1_len])

    def acc_slice(acc_idx: int) -> tuple[int, int, int, str]:
        acc = gltf["accessors"][acc_idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        comps = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        fmt = {5126: "f", 5123: "H", 5125: "I"}[acc["componentType"]]
        return off, acc["count"], comps, fmt

    def read_acc(acc_idx: int) -> np.ndarray:
        off, cnt, comps, fmt = acc_slice(acc_idx)
        arr = np.frombuffer(bin_buf, dtype=np.dtype("<" + fmt), count=cnt * comps, offset=off)
        return arr.reshape((cnt, comps)).copy() if comps > 1 else arr.copy()

    def write_acc(acc_idx: int, arr: np.ndarray) -> None:
        off, cnt, comps, fmt = acc_slice(acc_idx)
        flat = np.ascontiguousarray(arr, dtype=np.dtype("<" + fmt)).tobytes()
        bin_buf[off : off + len(flat)] = flat
        acc = gltf["accessors"][acc_idx]
        if "min" in acc:
            acc["min"] = [float(v) for v in arr.min(axis=0)]
        if "max" in acc:
            acc["max"] = [float(v) for v in arr.max(axis=0)]

    updated = False
    for m in gltf["meshes"]:
        if m["name"] == "scorpion_leg_tibia_mesh":
            prim = m["primitives"][0]
            pos_idx = prim["attributes"]["POSITION"]
            nrm_idx = prim["attributes"]["NORMAL"]
            idx_idx = prim["indices"]
            pos = read_acc(pos_idx)
            idx = read_acc(idx_idx)
            new_pos, new_nrm = refine_tibia(pos, idx)
            write_acc(pos_idx, new_pos)
            write_acc(nrm_idx, new_nrm)
            updated = True
            print(
                f"Refined {m['name']}: verts={len(new_pos)} tris={len(idx)//3} "
                f"x=[{new_pos[:,0].min():.4f},{new_pos[:,0].max():.4f}] "
                f"tip_r_mean={np.sqrt(new_pos[new_pos[:,0]>1.84,1]**2 + new_pos[new_pos[:,0]>1.84,2]**2).mean():.4f}"
            )
    assert updated, "scorpion_leg_tibia_mesh not found!"

    # Repack GLB with 4-byte aligned JSON & BIN chunks
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "
    while len(bin_buf) % 4 != 0:
        bin_buf.append(0)

    out_len = 12 + 8 + len(json_bytes) + 8 + len(bin_buf)
    out = bytearray()
    out += struct.pack("<III", 0x46546C67, version, out_len)
    out += struct.pack("<II", len(json_bytes), 0x4E4F534A)
    out += json_bytes
    out += struct.pack("<II", len(bin_buf), 0x004E4942)
    out += bin_buf
    glb_path.write_bytes(bytes(out))
    print(f"Wrote {glb_path} ({len(out)} bytes)")


if __name__ == "__main__":
    main()
