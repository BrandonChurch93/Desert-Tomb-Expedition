#!/usr/bin/env python3
"""Trial 16 (Judge Gap 2): Surgically heal King 3's neck-base horizontal dark seam
above the robe lattice and the isolated dark speck on the left cheek beside the nose,
using exact triangle UV masks from king3.glb."""

import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, gaussian_filter

GLB_PATH = "/dev/shm/q3-kings/public/assets/gallery/kings/king3/king3.glb"
SRC_DIR  = "/dev/shm/tmp-q3/king3-t16"
OUT_DIR  = "/dev/shm/q3-kings/public/assets/gallery/kings/king3/maps"
MAN_PATH = "/dev/shm/q3-kings/public/assets/gallery/kings/king3/manifest.json"


def load_glb_mesh(path):
    with open(path, "rb") as f:
        f.read(12)
        c0_len, _ = struct.unpack("<II", f.read(8))
        gltf = json.loads(f.read(c0_len).decode("utf-8"))
        c1_len, _ = struct.unpack("<II", f.read(8))
        bin_data = f.read(c1_len)

    def read_acc(idx):
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        cnt = acc["count"]
        comp = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}[acc["componentType"]]
        dims = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        arr = np.frombuffer(bin_data, dtype=np.dtype(comp), count=cnt * dims, offset=off)
        return arr.reshape((cnt, dims)) if dims > 1 else arr

    p = gltf["meshes"][0]["primitives"][0]
    pos = read_acc(p["attributes"]["POSITION"])
    nrm = read_acc(p["attributes"]["NORMAL"])
    uv  = read_acc(p["attributes"]["TEXCOORD_0"])
    idx = read_acc(p["indices"]).reshape(-1, 3)
    return pos, nrm, uv, idx


def rasterize_tri_uvs(uv, idx, tri_sel, W, H, dilate_px=3):
    img = Image.new("L", (W, H), 0)
    draw = ImageDraw.Draw(img)
    for ti in np.where(tri_sel)[0]:
        pts = [(float(uv[v, 0] * W), float(uv[v, 1] * H)) for v in idx[ti]]
        draw.polygon(pts, fill=255)
    mask = np.array(img, dtype=bool)
    if dilate_px > 0:
        mask = binary_dilation(mask, iterations=dilate_px)
    return mask


def main():
    pos, nrm_v, uv, idx = load_glb_mesh(GLB_PATH)
    alb = np.array(Image.open(f"{SRC_DIR}/orig_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
    orm = np.array(Image.open(f"{SRC_DIR}/orig_orm.png").convert("RGB"), dtype=np.float32) / 255.0
    nrm = np.array(Image.open(f"{SRC_DIR}/orig_normal.png").convert("RGB"), dtype=np.float32) / 255.0
    H, W, _ = alb.shape

    tri_c = pos[idx].mean(axis=1)
    tri_n = nrm_v[idx].mean(axis=1)
    lum = 0.3 * alb[..., 0] + 0.6 * alb[..., 1] + 0.1 * alb[..., 2]

    new_alb = alb.copy()
    new_orm = orm.copy()
    new_nrm = nrm.copy()

    # 1. Sample clean reference gold from the mid-neck (Y in 2.50..2.55, front)
    clean_neck_tri = (
        (tri_c[:, 1] >= 2.505) & (tri_c[:, 1] <= 2.555) &
        (np.abs(tri_c[:, 0]) <= 0.18) & (tri_c[:, 2] >= 0.10) & (tri_n[:, 2] > 0.2)
    )
    clean_neck_mask = rasterize_tri_uvs(uv, idx, clean_neck_tri, W, H, dilate_px=0)
    valid_clean = clean_neck_mask & (lum > 0.55) & (orm[..., 0] > 0.55)
    ref_gold_alb = np.median(alb[valid_clean], axis=0)
    ref_gold_orm = np.median(orm[valid_clean], axis=0)
    print(f"Reference clean neck gold: alb={ref_gold_alb.round(3)}, orm={ref_gold_orm.round(3)}")

    # 2. Heal left-cheek dark speck (XYZ ~ (-0.095, 2.77, 0.295), UV ~ (555..569, 515..533))
    cheek_tri = (
        (tri_c[:, 0] >= -0.13) & (tri_c[:, 0] <= -0.06) &
        (tri_c[:, 1] >= 2.735) & (tri_c[:, 1] <= 2.792) &
        (tri_c[:, 2] >= 0.26) & (tri_n[:, 2] > 0.20)
    )
    cheek_mask = rasterize_tri_uvs(uv, idx, cheek_tri, W, H, dilate_px=4)
    # Sample clean surrounding cheek gold right around UV (540..585, 500..548)
    cheek_ring = cheek_mask & (lum > 0.60) & (orm[..., 0] > 0.55)
    cheek_alb = np.median(alb[cheek_ring], axis=0) if cheek_ring.any() else ref_gold_alb
    cheek_orm = np.median(orm[cheek_ring], axis=0) if cheek_ring.any() else ref_gold_orm
    speck_px = cheek_mask & ((lum < 0.60) | (orm[..., 0] < 0.55))
    speck_w = np.clip(gaussian_filter(speck_px.astype(np.float32), sigma=1.4) * 1.4, 0.0, 1.0)
    sm = speck_w > 0.02
    print(f"Left-cheek speck healed pixels: {int(speck_px.sum())} (blend region {int(sm.sum())})")
    for c in range(3):
        new_alb[sm, c] = new_alb[sm, c] * (1.0 - speck_w[sm]) + cheek_alb[c] * speck_w[sm]
        new_orm[sm, c] = new_orm[sm, c] * (1.0 - speck_w[sm]) + cheek_orm[c] * speck_w[sm]
    flat_n = np.array([0.5, 0.5, 1.0], dtype=np.float32)
    for c in range(3):
        new_nrm[sm, c] = new_nrm[sm, c] * (1.0 - speck_w[sm]) + flat_n[c] * speck_w[sm]

    # 3. Heal neck-base horizontal dark seam (Y in 2.405..2.502, front & sides of neck above robe lattice)
    neck_seam_tri = (
        (tri_c[:, 1] >= 2.405) & (tri_c[:, 1] <= 2.502) &
        (np.abs(tri_c[:, 0]) <= 0.25) & (tri_c[:, 2] >= -0.05)
    )
    neck_mask = rasterize_tri_uvs(uv, idx, neck_seam_tri, W, H, dilate_px=3)
    # Exclude any turquoise/emerald/carnelian robe lattice pixels that might touch the collar edge
    is_not_robe = ~(
        ((alb[..., 1] > alb[..., 0] * 1.15) & (orm[..., 2] < 0.45)) |
        ((alb[..., 0] > alb[..., 1] * 1.65) & (alb[..., 0] > alb[..., 2] * 1.8) & (orm[..., 2] < 0.45))
    )
    seam_px = neck_mask & is_not_robe & ((lum < 0.62) | (orm[..., 0] < 0.56))
    seam_w = np.clip(gaussian_filter(seam_px.astype(np.float32), sigma=1.2) * 1.35, 0.0, 1.0)
    seam_w *= (neck_mask & is_not_robe).astype(np.float32)
    nm = seam_w > 0.02
    print(f"Neck-base seam healed pixels: {int(seam_px.sum())} (blend region {int(nm.sum())})")

    # Slightly warmer/slightly lower AO (0.90x clean neck) so collar transition stays grounded, not flat
    target_neck_alb = ref_gold_alb * 0.94
    target_neck_orm = np.array([
        max(0.62, float(ref_gold_orm[0]) * 0.90),
        float(ref_gold_orm[1]),
        max(0.90, float(ref_gold_orm[2])),
    ], dtype=np.float32)

    for c in range(3):
        new_alb[nm, c] = new_alb[nm, c] * (1.0 - seam_w[nm]) + target_neck_alb[c] * seam_w[nm]
        new_orm[nm, c] = new_orm[nm, c] * (1.0 - seam_w[nm]) + target_neck_orm[c] * seam_w[nm]
        new_nrm[nm, c] = new_nrm[nm, c] * (1.0 - 0.75 * seam_w[nm]) + flat_n[c] * (0.75 * seam_w[nm])

    Image.fromarray(np.clip(new_alb * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king3_albedo.png", optimize=True)
    Image.fromarray(np.clip(new_orm * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king3_orm.png", optimize=True)
    Image.fromarray(np.clip(new_nrm * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king3_normal.png", optimize=True)

    # Update manifest.json hashes & sizes
    if os.path.exists(MAN_PATH):
        with open(MAN_PATH, "r") as f:
            man = json.load(f)

        def update_entries(obj):
            if isinstance(obj, dict):
                for k, v in obj.items():
                    if isinstance(v, dict) and ("file" in v or "path" in v):
                        fn = os.path.basename(v.get("file") or v.get("path"))
                        if fn in ("king3_albedo.png", "king3_orm.png", "king3_normal.png"):
                            data = open(f"{OUT_DIR}/{fn}", "rb").read()
                            if "sha256" in v:
                                v["sha256"] = hashlib.sha256(data).hexdigest()
                            if "bytes" in v:
                                v["bytes"] = len(data)
                    else:
                        update_entries(v)
            elif isinstance(obj, list):
                for item in obj:
                    update_entries(item)

        update_entries(man)
        with open(MAN_PATH, "w") as f:
            json.dump(man, f, indent=2)
            f.write("\n")

    print("Saved healed King 3 maps + manifest.json!")


if __name__ == "__main__":
    main()
