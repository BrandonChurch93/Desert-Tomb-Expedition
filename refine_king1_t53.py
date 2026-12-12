#!/usr/bin/env python3
"""
Trial 53 (Judge Re-Judge 132 Gap 1): King 1 (left_1, foreground-left hero king)
shoulders, upper chest, biceps, and crossed forearms hammered royal-gold unification
against approved reference `SR3 08 Gallery of Kings C`.
- Lifts muddy dark-brown matte shoulders (AO 119 p10=41, Rough 128, Metal 155)
  and chest/forearms (AO 140-152, Rough 97-109) to one continuous, luminous
  satin-hammered royal gold matching King 1's face (Rough ~74) and collar (~81),
  eliminating the forearm seam band while strictly protecting the lapis-striped
  lower skirt and turquoise usekh collar.
- Updates public/assets/gallery/bay1/manifest.json byte sizes & SHA-256 hashes.
"""
import hashlib, json, os, struct
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation

GLB_PATH = "public/assets/gallery/bay1/king_left1.glb"
ALB_PATH = "public/assets/gallery/bay1/maps/king_left1_albedo.png"
ORM_PATH = "public/assets/gallery/bay1/maps/king_left1_orm.png"
MAN_PATH = "public/assets/gallery/bay1/manifest.json"

def load_mesh(path):
    with open(path, "rb") as f:
        f.read(12)
        jlen, _ = struct.unpack("<II", f.read(8))
        gltf = json.loads(f.read(jlen))
        blen, _ = struct.unpack("<II", f.read(8))
        buf = f.read(blen)
    def get_acc(idx):
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        comps = {"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}[acc["type"]]
        dt = {5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}[acc["componentType"]]
        arr = np.frombuffer(buf, dtype=dt, offset=off, count=acc["count"]*comps)
        return arr if comps == 1 else arr.reshape(acc["count"], comps)
    pos_all, uv_all, idx_all = [], [], []
    base = 0
    for m in gltf["meshes"]:
        for p in m["primitives"]:
            pp = get_acc(p["attributes"]["POSITION"])
            uu = get_acc(p["attributes"]["TEXCOORD_0"])
            ii = get_acc(p["indices"]).reshape(-1, 3) + base
            pos_all.append(pp); uv_all.append(uu); idx_all.append(ii)
            base += len(pp)
    return np.vstack(pos_all), np.vstack(uv_all), np.vstack(idx_all)

def rasterize_yn(pos, uv, idx, W, H, yn_lo=0.45, yn_hi=0.73):
    y0, y1 = pos[:,1].min(), pos[:,1].max()
    yn_v = (pos[:,1] - y0) / (y1 - y0)
    mask = np.zeros((H, W), dtype=bool)
    yn_map = np.full((H, W), -1.0, dtype=np.float32)

    tri_yn = yn_v[idx]
    sel = np.where((tri_yn.max(axis=1) >= yn_lo) & (tri_yn.min(axis=1) <= yn_hi))[0]
    for ti in sel:
        i0, i1, i2 = idx[ti]
        u0, v0 = uv[i0, 0] * W, uv[i0, 1] * H
        u1, v1 = uv[i1, 0] * W, uv[i1, 1] * H
        u2, v2 = uv[i2, 0] * W, uv[i2, 1] * H
        minx = max(0, int(np.floor(min(u0, u1, u2))) - 1)
        maxx = min(W - 1, int(np.ceil(max(u0, u1, u2))) + 1)
        miny = max(0, int(np.floor(min(v0, v1, v2))) - 1)
        maxy = min(H - 1, int(np.ceil(max(v0, v1, v2))) + 1)
        if maxx < minx or maxy < miny:
            continue
        denom = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2)
        if abs(denom) < 1e-8:
            continue
        xs = np.arange(minx, maxx + 1, dtype=np.float32) + 0.5
        ys = np.arange(miny, maxy + 1, dtype=np.float32) + 0.5
        gx, gy = np.meshgrid(xs, ys)
        w0 = ((v1 - v2) * (gx - u2) + (u2 - u1) * (gy - v2)) / denom
        w1 = ((v2 - v0) * (gx - u2) + (u0 - u2) * (gy - v2)) / denom
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not np.any(inside):
            continue
        py_vals = w0 * yn_v[i0] + w1 * yn_v[i1] + w2 * yn_v[i2]
        sub_m = mask[miny:maxy+1, minx:maxx+1]
        sub_y = yn_map[miny:maxy+1, minx:maxx+1]
        sub_m[inside] = True
        sub_y[inside] = py_vals[inside]

    pad = binary_dilation(mask, iterations=2)
    seam = pad & (~mask)
    if np.any(seam):
        wt = np.maximum(gaussian_filter(mask.astype(np.float32), sigma=1.5), 1e-6)
        yb = gaussian_filter(np.where(mask, yn_map, 0.0), sigma=1.5) / wt
        yn_map[seam] = yb[seam]
    return pad, yn_map

def main():
    pos, uv, idx = load_mesh(GLB_PATH)
    alb = np.array(Image.open(ALB_PATH).convert("RGB"), dtype=np.float32)
    orm = np.array(Image.open(ORM_PATH).convert("RGB"), dtype=np.float32)
    H, W, _ = alb.shape

    pad, yn_map = rasterize_yn(pos, uv, idx, W, H, yn_lo=0.45, yn_hi=0.73)

    # Target zone: crossed forearms, chest, biceps, and shoulders (yn in [0.47, 0.715])
    # Strictly exclude blue lapis skirt stripes and turquoise collar beads (R > B + 12 and R > G)
    y_w = np.clip((yn_map - 0.465) / 0.035, 0.0, 1.0) * np.clip((0.718 - yn_map) / 0.025, 0.0, 1.0)
    y_w = np.where(pad, y_w, 0.0)
    is_gold = np.clip(((alb[:,:,0] - alb[:,:,2]) - 12.0) / 18.0, 0.0, 1.0) * np.clip(((alb[:,:,0] - alb[:,:,1]) - 2.0) / 12.0, 0.0, 1.0)
    w = y_w * is_gold

    # Preserve fine hammered-gold micro-grain (high-frequency detail) while unifying the muddy base tint
    # and eliminating the pale/dark seam across the crossed forearms
    lum = 0.299 * alb[:,:,0] + 0.587 * alb[:,:,1] + 0.114 * alb[:,:,2]
    lum_blur = gaussian_filter(lum, sigma=24.0)
    hf_detail = np.clip((lum - lum_blur) / 55.0, -0.22, 0.22)

    # Subtle authentic hammered-gold planishing micro-texture
    rng = np.random.default_rng(53)
    h_med = gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), sigma=7.0)
    h_med /= (h_med.std() + 1e-6)
    h_fine = gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), sigma=2.5)
    h_fine /= (h_fine.std() + 1e-6)

    # Target luminous satin-hammered royal gold matching King 1's collar/face
    # Retain 38% of original tonal variation (so natural creases/shadows stay grounded) + 62% unified royal gold
    patina = 1.0 + 0.30 * hf_detail + 0.026 * h_med + 0.015 * h_fine
    tgt_r = np.clip(218.0 * patina, 110.0, 250.0)
    tgt_g = np.clip(164.0 * patina, 78.0, 206.0)
    tgt_b = np.clip(78.0 * patina, 34.0, 112.0)

    blend_alb = 0.68 * w
    alb_new = alb.copy()
    alb_new[:,:,0] = (1.0 - blend_alb) * alb[:,:,0] + blend_alb * tgt_r
    alb_new[:,:,1] = (1.0 - blend_alb) * alb[:,:,1] + blend_alb * tgt_g
    alb_new[:,:,2] = (1.0 - blend_alb) * alb[:,:,2] + blend_alb * tgt_b

    # ORM unification:
    # - Lift crushed shoulder/chest AO (41..152 -> natural sculpted 186..232, keeping armpit/wrist creases)
    # - Polish matte Roughness (97..128 -> gleaming satin-hammered gold 70..86 matching face/collar!)
    # - Raise Metalness (155..205 -> 226..236 solid royal gold)
    orm_new = orm.copy()
    ao_tgt = np.clip(orm[:,:,0] * 0.42 + 142.0 + 4.0 * h_med, 176.0, 238.0)
    rough_tgt = np.clip(76.0 + 6.0 * h_med + 3.5 * h_fine - 8.0 * hf_detail, 60.0, 94.0)
    metal_tgt = np.clip(232.0 + 4.0 * h_med, 222.0, 242.0)

    orm_new[:,:,0] = (1.0 - w) * orm[:,:,0] + w * ao_tgt
    orm_new[:,:,1] = (1.0 - w) * orm[:,:,1] + w * rough_tgt
    orm_new[:,:,2] = (1.0 - w) * orm[:,:,2] + w * metal_tgt

    Image.fromarray(np.clip(alb_new, 0, 255).astype(np.uint8)).save(ALB_PATH, optimize=True, compress_level=9)
    Image.fromarray(np.clip(orm_new, 0, 255).astype(np.uint8)).save(ORM_PATH, optimize=True, compress_level=9)

    # Update bay1/manifest.json size & sha256 for both updated maps
    with open(MAN_PATH, "r", encoding="utf-8") as f:
        man = json.load(f)
    def update_entry(obj):
        if isinstance(obj, dict):
            p = obj.get("file") or obj.get("path")
            if isinstance(p, str) and (p.endswith("king_left1_albedo.png") or p.endswith("king_left1_orm.png")):
                full = os.path.join("public/assets/gallery/bay1", p) if not p.startswith("public/") else p
                data = open(full, "rb").read()
                if "bytes" in obj: obj["bytes"] = len(data)
                if "size" in obj: obj["size"] = len(data)
                if "sha256" in obj: obj["sha256"] = hashlib.sha256(data).hexdigest()
                print(f"Manifest updated: {p} -> {len(data)} B, sha256={hashlib.sha256(data).hexdigest()[:12]}")
            for v in obj.values():
                update_entry(v)
        elif isinstance(obj, list):
            for v in obj:
                update_entry(v)
    update_entry(man)
    with open(MAN_PATH, "w", encoding="utf-8") as f:
        json.dump(man, f, indent=2)
        f.write("\n")

    print(f"Updated King 1 upper gold: active_px={int((w>0.5).sum())}")

if __name__ == "__main__":
    main()
