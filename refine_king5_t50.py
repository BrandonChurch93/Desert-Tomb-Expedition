#!/usr/bin/env python3
"""
Trial 50: King 5 (right_4) tall flared cylinder crown & turquoise cloisonné diadem band.
Matches approved reference `SR1 Anchor Kings 5 to 8` (far-left king):
- Restores luminous glazed turquoise-cyan cloisonné tiles on the brow diadem band
  (lifting crushed AO ~99 -> ~230, setting non-metal glaze Metal ~10 / Rough ~54,
  and brightening dark [6,83,105] enamel tiles to vivid Egyptian turquoise with
  subtle mineral variation while polishing the raised gold cloisonné ribs & rings).
- Upgrades the tall flared crown cylinder (y=3.04..3.50) from muddy/soot-banded
  brownish gold to luminous hand-hammered burnished antique gold with crisp top
  bevel sheen, clean lower chased seam, and subtle hammered planishing patina.
"""
import json, struct
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation

GLB_PATH = "public/assets/gallery/kings/king5/king5.glb"
ALB_PATH = "public/assets/gallery/kings/king5/maps/king5_albedo.png"
ORM_PATH = "public/assets/gallery/kings/king5/maps/king5_orm.png"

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

def rasterize_crown_fields(pos, uv, idx, W, H, y_thresh=2.925):
    """Rasterize 3D (x, y, z) into UV space for all triangles overlapping y >= y_thresh."""
    tri_y = pos[idx, 1]
    sel = np.where(tri_y.max(axis=1) >= y_thresh)[0]
    mask = np.zeros((H, W), dtype=bool)
    y_map = np.zeros((H, W), dtype=np.float32)
    x_map = np.zeros((H, W), dtype=np.float32)
    z_map = np.zeros((H, W), dtype=np.float32)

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
        py_vals = w0 * pos[i0, 1] + w1 * pos[i1, 1] + w2 * pos[i2, 1]
        px_vals = w0 * pos[i0, 0] + w1 * pos[i1, 0] + w2 * pos[i2, 0]
        pz_vals = w0 * pos[i0, 2] + w1 * pos[i1, 2] + w2 * pos[i2, 2]
        sub_mask = mask[miny:maxy+1, minx:maxx+1]
        sub_y = y_map[miny:maxy+1, minx:maxx+1]
        sub_x = x_map[miny:maxy+1, minx:maxx+1]
        sub_z = z_map[miny:maxy+1, minx:maxx+1]
        sub_mask[inside] = True
        sub_y[inside] = py_vals[inside]
        sub_x[inside] = px_vals[inside]
        sub_z[inside] = pz_vals[inside]

    return mask, x_map, y_map, z_map

def main():
    pos, uv, idx = load_mesh(GLB_PATH)
    alb_img = Image.open(ALB_PATH).convert("RGB")
    orm_img = Image.open(ORM_PATH).convert("RGB")
    alb = np.array(alb_img, dtype=np.float32)
    orm = np.array(orm_img, dtype=np.float32)
    H, W, _ = alb.shape

    mask, x_map, y_map, z_map = rasterize_crown_fields(pos, uv, idx, W, H, y_thresh=2.925)
    # Dilate mask by 2px for clean UV seam padding (never touching non-crown)
    # Keep exact y_map inside mask; bleed seam values 2px outward via dilation
    pad_mask = binary_dilation(mask, iterations=2)
    seam_only = pad_mask & (~mask)
    if np.any(seam_only):
        # Fill seam_only with blurred neighbor y_map/x_map/z_map
        wt = gaussian_filter(mask.astype(np.float32), sigma=1.5)
        wt_safe = np.maximum(wt, 1e-6)
        y_blur = gaussian_filter(y_map * mask, sigma=1.5) / wt_safe
        x_blur = gaussian_filter(x_map * mask, sigma=1.5) / wt_safe
        z_blur = gaussian_filter(z_map * mask, sigma=1.5) / wt_safe
        y_map[seam_only] = y_blur[seam_only]
        x_map[seam_only] = x_blur[seam_only]
        z_map[seam_only] = z_blur[seam_only]

    crown = pad_mask & (y_map >= 2.930)
    theta = np.arctan2(x_map, z_map)  # [-pi, pi]

    # 1. TURQUOISE CLOISONNÉ DIADEM BAND (y in [2.932, 3.040])
    band = crown & (y_map >= 2.932) & (y_map <= 3.040)
    # Detect existing turquoise cells inside y in [2.948, 3.024]
    R, G, B = alb[:,:,0], alb[:,:,1], alb[:,:,2]
    # Existing blue-teal enamel has B > R + 5 or (B > 45 and G > R + 5)
    turq_raw = band & (y_map >= 2.948) & (y_map <= 3.024) & (
        ((B - R) > 6.0) | ((B > 42.0) & ((G - R) > 6.0))
    )
    # Smoothly classify interior of turquoise tiles vs gold cloisonné ribs
    turq_soft = gaussian_filter(turq_raw.astype(np.float32), sigma=1.0)
    turq_w = np.clip((turq_soft - 0.15) / 0.65, 0.0, 1.0) * ((y_map >= 2.948) & (y_map <= 3.024) & band)

    # Procedural subtle mineral variation + soft vertical dome shading on turquoise tiles
    rng = np.random.default_rng(50)
    noise_lo = gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), sigma=9.0)
    noise_lo = noise_lo / (noise_lo.std() + 1e-6)
    noise_hi = gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), sigma=2.5)
    noise_hi = noise_hi / (noise_hi.std() + 1e-6)

    # Vertical dome profile across the tile height [2.952 .. 3.020]
    band_v = np.clip((y_map - 2.952) / (3.020 - 2.952), 0.0, 1.0)
    dome = 0.84 + 0.24 * np.sin(np.pi * band_v)  # brighter center, slightly deeper top/bottom bezel

    # Rich luminous Egyptian turquoise-cyan enamel matching SR1 Anchor Kings 5 to 8
    turq_r = np.clip((34.0 + 10.0 * noise_lo + 4.0 * noise_hi) * dome, 14.0, 75.0)
    turq_g = np.clip((206.0 + 16.0 * noise_lo + 7.0 * noise_hi) * dome, 130.0, 242.0)
    turq_b = np.clip((216.0 + 14.0 * noise_lo + 6.0 * noise_hi) * dome, 145.0, 248.0)

    # Crisp dark-bronze cloisonné edge contact right at the border of each turquoise tile
    tile_edge = (turq_w > 0.05) & (turq_w < 0.72)

    # Gold ribs & upper/lower framing rings on the diadem band
    band_gold_w = band.astype(np.float32) * (1.0 - turq_w)
    # Burnished antique gold for ribs and framing rings
    ring_highlight = np.exp(-((y_map - 2.943) / 0.008)**2) + np.exp(-((y_map - 3.029) / 0.008)**2)
    rib_gold_r = np.clip(alb[:,:,0] * 1.15 + 26.0 + 18.0 * ring_highlight, 0, 252)
    rib_gold_g = np.clip(alb[:,:,1] * 1.18 + 20.0 + 16.0 * ring_highlight, 0, 212)
    rib_gold_b = np.clip(alb[:,:,2] * 1.12 + 8.0 + 8.0 * ring_highlight, 0, 108)

    # Blend albedo on diadem band
    for c, (tc, gc) in enumerate([(turq_r, rib_gold_r), (turq_g, rib_gold_g), (turq_b, rib_gold_b)]):
        band_col = turq_w * tc + (1.0 - turq_w) * gc
        # Darken fine cloisonné cell bezel groove slightly for crisp relief
        band_col = np.where(tile_edge, band_col * 0.78, band_col)
        alb[:,:,c] = np.where(band, band_col, alb[:,:,c])

    # Update ORM on diadem band:
    # Turquoise enamel: high AO (~228, bezel ~175), glossy glaze Roughness (~54), non-metal (~10)
    # Gold ribs & rings: high AO (~226), burnished Roughness (~68), high Metalness (~235)
    band_ao = turq_w * 228.0 + (1.0 - turq_w) * 226.0
    band_ao = np.where(tile_edge, 172.0, band_ao)
    band_rough = turq_w * 54.0 + (1.0 - turq_w) * 68.0
    band_metal = turq_w * 10.0 + (1.0 - turq_w) * 235.0

    orm[:,:,0] = np.where(band, band_ao, orm[:,:,0])
    orm[:,:,1] = np.where(band, band_rough, orm[:,:,1])
    orm[:,:,2] = np.where(band, band_metal, orm[:,:,2])

    # 2. TALL FLARED HAMMERED-GOLD CROWN CYLINDER (y in [3.040, 3.500])
    cyl = crown & (y_map > 3.040)
    cyl_t = np.clip((y_map - 3.040) / (3.500 - 3.040), 0.0, 1.0)

    # Hammered antique-gold planishing patina (gentle hand-beaten dimples + soft vertical burnish)
    hammer_m = gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), sigma=6.5)
    hammer_m /= (hammer_m.std() + 1e-6)
    hammer_f = gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), sigma=2.2)
    hammer_f /= (hammer_f.std() + 1e-6)
    # Subtle vertical goldsmith burnishing streaks driven by azimuth theta
    burnish = 0.5 * np.sin(theta * 36.0 + 0.4) + 0.5 * np.sin(theta * 74.0 - 1.1)

    # Clean luminous royal gold base — removes muddy soot band at cylinder base while keeping natural patina
    # Preserve 45% of original high-frequency texture blended into clean luminous royal gold
    orig_lum = (0.299 * alb[:,:,0] + 0.587 * alb[:,:,1] + 0.114 * alb[:,:,2])
    orig_lum_blur = gaussian_filter(orig_lum, sigma=28.0)
    orig_detail = np.clip((orig_lum - orig_lum_blur) / 45.0, -0.18, 0.18)

    # Crisp 1.2cm chased shadow seam right above upper gold ring + subtle warm lip gleam at top bevel
    base_seam = 1.0 - 0.30 * np.exp(-((y_map - 3.043) / 0.008)**2)
    top_lip = 1.0 + 0.10 * np.exp(-((y_map - 3.488) / 0.014)**2)
    # Subtle warm gradient: slightly richer antique gold near base, brighter sunlit gold toward upper flare
    v_grad = 0.94 + 0.10 * np.power(cyl_t, 0.7)

    patina = 1.0 + 0.032 * hammer_m + 0.018 * hammer_f + 0.014 * burnish + 0.25 * orig_detail
    mod = base_seam * top_lip * v_grad * patina

    cyl_r = np.clip(236.0 * mod, 95.0, 254.0)
    cyl_g = np.clip(168.0 * mod, 62.0, 206.0)
    cyl_b = np.clip(62.0 * mod, 20.0, 96.0)

    alb[:,:,0] = np.where(cyl, cyl_r, alb[:,:,0])
    alb[:,:,1] = np.where(cyl, cyl_g, alb[:,:,1])
    alb[:,:,2] = np.where(cyl, cyl_b, alb[:,:,2])

    # ORM on tall crown cylinder:
    # Lift muddy soot-band AO cleanly to 222..244 (with crisp 168 chased seam right at y=3.043)
    cyl_ao = np.clip(226.0 + 16.0 * cyl_t + 5.0 * hammer_m - 58.0 * np.exp(-((y_map - 3.043) / 0.008)**2), 155.0, 248.0)
    # Hammered satin-burnished gold roughness (62..86, slightly smoother gleaming top bevel)
    cyl_rough = np.clip(74.0 - 10.0 * np.exp(-((y_map - 3.488) / 0.016)**2) + 7.0 * hammer_m + 4.0 * hammer_f - 3.0 * burnish, 52.0, 98.0)
    cyl_metal = np.clip(236.0 + 4.0 * hammer_m, 224.0, 246.0)

    orm[:,:,0] = np.where(cyl, cyl_ao, orm[:,:,0])
    orm[:,:,1] = np.where(cyl, cyl_rough, orm[:,:,1])
    orm[:,:,2] = np.where(cyl, cyl_metal, orm[:,:,2])

    # Save with max PNG compression to stay super lean on /dev/shm
    Image.fromarray(np.clip(alb, 0, 255).astype(np.uint8)).save(ALB_PATH, optimize=True, compress_level=9)
    Image.fromarray(np.clip(orm, 0, 255).astype(np.uint8)).save(ORM_PATH, optimize=True, compress_level=9)
    print(f"Updated King 5 crown: turq_px={int((turq_w > 0.5).sum())}, band_px={int(band.sum())}, cyl_px={int(cyl.sum())}")

if __name__ == "__main__":
    main()
