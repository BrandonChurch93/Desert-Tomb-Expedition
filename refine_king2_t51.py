#!/usr/bin/env python3
"""
Trial 51: King 2 (right_2, Ram-Horned Sickle & Scroll King) in gallery.look
against approved reference `SR3 08 Gallery of Kings C`:
- Lifts King 2's dark near-black feathered-scale robe (y in [-2.54, -0.78]) into
  luminous jewel-toned enamel scales (teal, jade, crimson, lapis) with gleaming
  burnished antique-gold cloisonne outlines, lifting crushed AO and keeping
  scale interiors glossy non-metal enamel (Rough ~62, Metal <=14).
- Lifts King 2's dark bronze/charcoal face (y in [-0.08, 0.34], strictly non-blue
  so the aged lapis-indigo beard stays 100% untouched) to warm burnished hammered
  antique gold so his face reads cleanly in Bay 2 torchlight.
"""
import json, struct
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation

GLB_PATH = "public/assets/gallery/kings/king2/king2.glb"
ALB_PATH = "public/assets/gallery/kings/king2/king2_albedo.png"
ORM_PATH = "public/assets/gallery/kings/king2/king2_orm.png"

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
    prim = gltf["meshes"][0]["primitives"][0]
    return (
        get_acc(prim["attributes"]["POSITION"]),
        get_acc(prim["attributes"]["TEXCOORD_0"]),
        get_acc(prim["indices"]).reshape(-1, 3),
    )

def rasterize_y_field(pos, uv, idx, W, H):
    mask = np.zeros((H, W), dtype=bool)
    y_map = np.full((H, W), -99.0, dtype=np.float32)
    for ti in range(len(idx)):
        i0, i1, i2 = idx[ti]
        y0, y1, y2 = pos[i0, 1], pos[i1, 1], pos[i2, 1]
        # Only rasterize robe [-2.58, -0.72] and face/brow [-0.12, 0.38]
        ymn, ymx = min(y0, y1, y2), max(y0, y1, y2)
        in_robe = (ymx >= -2.58) and (ymn <= -0.28)
        in_face = (ymx >= -0.12) and (ymn <= 0.38)
        if not (in_robe or in_face):
            continue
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
        py_vals = w0 * y0 + w1 * y1 + w2 * y2
        sub_m = mask[miny:maxy+1, minx:maxx+1]
        sub_y = y_map[miny:maxy+1, minx:maxx+1]
        sub_m[inside] = True
        sub_y[inside] = py_vals[inside]
    # 2px seam dilation
    pad = binary_dilation(mask, iterations=2)
    seam = pad & (~mask)
    if np.any(seam):
        wt = np.maximum(gaussian_filter(mask.astype(np.float32), sigma=1.5), 1e-6)
        yb = gaussian_filter(np.where(mask, y_map, 0.0), sigma=1.5) / wt
        y_map[seam] = yb[seam]
    return pad, y_map

def main():
    pos, uv, idx = load_mesh(GLB_PATH)
    alb = np.array(Image.open(ALB_PATH).convert("RGB"), dtype=np.float32)
    orm = np.array(Image.open(ORM_PATH).convert("RGB"), dtype=np.float32)
    H, W, _ = alb.shape

    pad, y_map = rasterize_y_field(pos, uv, idx, W, H)

    # 1. FEATHERED-SCALE ROBE (y in [-2.54, -0.78])
    robe_w = np.clip((y_map - (-2.55)) / 0.05, 0.0, 1.0) * np.clip(((-0.30) - y_map) / 0.06, 0.0, 1.0)
    robe_w = np.where(pad, robe_w, 0.0)
    robe_mask = robe_w > 0.01

    # Enamel scale interiors (Metal < 128) vs gold cloisonne borders (Metal >= 128)
    enamel_f = np.clip((145.0 - orm[:,:,2]) / 65.0, 0.0, 1.0) * robe_w
    skirt_gold_w = np.clip(((-0.78) - y_map) / 0.06, 0.0, 1.0)
    gold_f = (1.0 - np.clip((145.0 - orm[:,:,2]) / 65.0, 0.0, 1.0)) * robe_w * skirt_gold_w

    # Lift jewel-toned enamel scales cleanly: gamma lift + vivid chroma boost
    # Convert 0..1, apply gentle gamma 0.66 lift (brightens dark [20..85] scales without clipping)
    rgb01 = np.clip(alb / 255.0, 0.0, 1.0)
    lifted = np.power(rgb01, 0.72) * 1.04
    lum = 0.299 * lifted[:,:,0] + 0.587 * lifted[:,:,1] + 0.114 * lifted[:,:,2]
    enamel_sat = np.clip(lum[:,:,None] + (lifted - lum[:,:,None]) * 1.24, 0.0, 1.0) * 255.0

    # Warm burnished gold lift on cloisonne scale borders
    gold_border = np.empty_like(alb)
    gold_border[:,:,0] = np.clip(alb[:,:,0] * 1.24 + 14.0, 0.0, 250.0)
    gold_border[:,:,1] = np.clip(alb[:,:,1] * 1.22 + 8.0, 0.0, 206.0)
    gold_border[:,:,2] = np.clip(alb[:,:,2] * 1.12 + 2.0, 0.0, 92.0)

    alb_new = alb.copy()
    for c in range(3):
        alb_new[:,:,c] = (
            (1.0 - (enamel_f + gold_f)) * alb[:,:,c]
            + enamel_f * enamel_sat[:,:,c]
            + gold_f * gold_border[:,:,c]
        )

    # ORM on feathered-scale robe:
    # Lift crushed AO on robe cleanly (enamel ~218, gold outlines ~226) while keeping subtle recess relief
    orm_new = orm.copy()
    ao_lifted_enamel = np.clip(orm[:,:,0] * 0.45 + 132.0, 188.0, 236.0)
    ao_lifted_gold = np.clip(orm[:,:,0] * 0.45 + 140.0, 198.0, 240.0)
    orm_new[:,:,0] = (1.0 - (enamel_f + gold_f)) * orm[:,:,0] + enamel_f * ao_lifted_enamel + gold_f * ao_lifted_gold
    # Glossy glazed enamel Roughness (~62) & low Metal (<=14); burnished gold Roughness (~72) & Metal (~232)
    rough_enamel = np.clip(orm[:,:,1] * 0.40 + 32.0, 52.0, 78.0)
    rough_gold = np.clip(orm[:,:,1] * 0.50 + 32.0, 62.0, 86.0)
    orm_new[:,:,1] = (1.0 - (enamel_f + gold_f)) * orm[:,:,1] + enamel_f * rough_enamel + gold_f * rough_gold
    orm_new[:,:,2] = (1.0 - (enamel_f + gold_f)) * orm[:,:,2] + enamel_f * np.minimum(orm[:,:,2], 12.0) + gold_f * np.maximum(orm[:,:,2], 230.0)

    # 2. KING 2 GOLD FACE & BROW (y in [-0.08, 0.34], strictly non-blue so lapis beard is 100% untouched!)
    face_y = np.clip((y_map - (-0.10)) / 0.05, 0.0, 1.0) * np.clip((0.35 - y_map) / 0.05, 0.0, 1.0)
    face_y = np.where(pad, face_y, 0.0)
    # Non-blue gold skin mask: R > B + 14 and not dark beard indigo
    non_blue = np.clip(((alb[:,:,0] - alb[:,:,2]) - 10.0) / 22.0, 0.0, 1.0)
    face_w = face_y * non_blue

    # Lift dark-bronze face [150,105,35] -> luminous warm burnished antique gold matching SR3 reference
    face_gold = np.empty_like(alb)
    face_gold[:,:,0] = np.clip(alb[:,:,0] * 1.38 + 20.0, 0.0, 250.0)
    face_gold[:,:,1] = np.clip(alb[:,:,1] * 1.40 + 14.0, 0.0, 206.0)
    face_gold[:,:,2] = np.clip(alb[:,:,2] * 1.24 + 4.0, 0.0, 96.0)

    for c in range(3):
        alb_new[:,:,c] = (1.0 - face_w) * alb_new[:,:,c] + face_w * face_gold[:,:,c]

    face_ao = np.clip(orm[:,:,0] * 0.48 + 128.0, 184.0, 238.0)
    face_rough = np.clip(orm[:,:,1] * 0.45 + 34.0, 68.0, 94.0)
    face_metal = np.clip(orm[:,:,2] * 0.35 + 150.0, 212.0, 236.0)
    orm_new[:,:,0] = (1.0 - face_w) * orm_new[:,:,0] + face_w * face_ao
    orm_new[:,:,1] = (1.0 - face_w) * orm_new[:,:,1] + face_w * face_rough
    orm_new[:,:,2] = (1.0 - face_w) * orm_new[:,:,2] + face_w * face_metal

    Image.fromarray(np.clip(alb_new, 0, 255).astype(np.uint8)).save(ALB_PATH, optimize=True, compress_level=9)
    Image.fromarray(np.clip(orm_new, 0, 255).astype(np.uint8)).save(ORM_PATH, optimize=True, compress_level=9)
    print(f"Updated King 2: robe_enamel_px={int((enamel_f>0.5).sum())}, robe_gold_px={int((gold_f>0.5).sum())}, face_gold_px={int((face_w>0.5).sum())}")

if __name__ == "__main__":
    main()
