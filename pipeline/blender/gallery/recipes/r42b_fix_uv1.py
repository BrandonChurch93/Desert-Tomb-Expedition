import struct, json
import numpy as np
from pathlib import Path

ARCH = Path("public/assets/gallery/architecture")

def patch_glb_uv1(path: Path, fn_uv1):
    data = bytearray(path.read_bytes())
    jlen = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20:20+jlen].decode("utf-8"))
    bin_off = 20 + jlen + 8
    prim = gltf["meshes"][0]["primitives"][0]
    attrs = prim["attributes"]

    def get_slice(acc_idx):
        a = gltf["accessors"][acc_idx]
        bv = gltf["bufferViews"][a["bufferView"]]
        off = bin_off + bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        cnt = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
        nbytes = a["count"] * cnt * 4
        return off, nbytes, a["count"], cnt

    p_off, p_nb, p_n, p_c = get_slice(attrs["POSITION"])
    pos = np.frombuffer(data[p_off:p_off+p_nb], dtype=np.float32).reshape(p_n, p_c).copy()

    u1_off, u1_nb, u1_n, u1_c = get_slice(attrs["TEXCOORD_1"])
    new_uv1 = fn_uv1(pos).astype(np.float32)
    assert new_uv1.shape == (u1_n, 2)
    data[u1_off:u1_off+u1_nb] = new_uv1.tobytes()

    # Update accessor min/max
    acc_u1 = gltf["accessors"][attrs["TEXCOORD_1"]]
    acc_u1["min"] = [float(new_uv1[:, 0].min()), float(new_uv1[:, 1].min())]
    acc_u1["max"] = [float(new_uv1[:, 0].max()), float(new_uv1[:, 1].max())]

    # Re-pack GLB cleanly with padded JSON chunk
    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4:
        jbytes += b" "
    bbytes = bytes(data[bin_off:])
    total = 12 + 8 + len(jbytes) + 8 + len(bbytes)
    out = bytearray()
    out += struct.pack("<III", 0x46546C67, 2, total)
    out += struct.pack("<II", len(jbytes), 0x4E4F534A) + jbytes
    out += struct.pack("<II", len(bbytes), 0x004E4942) + bbytes
    path.write_bytes(bytes(out))
    print(f"Patched {path.name}: uv1 u=[{new_uv1[:,0].min():.4f},{new_uv1[:,0].max():.4f}] v=[{new_uv1[:,1].min():.4f},{new_uv1[:,1].max():.4f}] "
          f"corr(u1,x)={np.corrcoef(new_uv1[:,0], pos[:,0])[0,1]:+.3f} corr(u1,z)={np.corrcoef(new_uv1[:,0], pos[:,2])[0,1]:+.3f} "
          f"corr(v1,x)={np.corrcoef(new_uv1[:,1], pos[:,0])[0,1]:+.3f} corr(v1,z)={np.corrcoef(new_uv1[:,1], pos[:,2])[0,1]:+.3f}")

# Match exact 4d211026 floor.glb uv1: u1=(17.15-z)/34.30 in [0.002,0.998], v1=(4.40-x)/8.80 in [0.002,0.998]
patch_glb_uv1(
    ARCH / "floor.glb",
    lambda p: np.stack([
        0.002 + 0.996 * np.clip((17.15 - p[:, 2]) / 34.30, 0.0, 1.0),
        0.002 + 0.996 * np.clip((4.40 - p[:, 0]) / 8.80, 0.0, 1.0),
    ], axis=-1),
)

# Match exact 4d211026 sand.glb uv1: u1=+0.10020*x+0.50001, v1=+0.02943*z+0.51182
patch_glb_uv1(
    ARCH / "sand.glb",
    lambda p: np.stack([
        np.clip(0.10020 * p[:, 0] + 0.50001, 0.002, 0.998),
        np.clip(0.02943 * p[:, 2] + 0.51182, 0.002, 0.998),
    ], axis=-1),
)
