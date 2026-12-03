"""Maps made from the two generated surface sheets of King 3 (generated/RECIPE.md), each a new file beside the untouched
picture (the lead's mail of Dec 3, 2026, 11:39 MST, point 5). System python with numpy, scipy and Pillow; no Blender.

  python3 pipeline/blender/gallery/kings/king3/make_gen_maps.py

  generated/king3_lattice_robe_gen.png  ->  generated/king3_lattice_robe_field_512.png   the picture at 512 (Lanczos), sRGB: the stone of the fields
                                        ->  generated/king3_lattice_robe_relief_512.png  grey: 0.5 + luminance less its own blur (sigma 24 px of 2048): veins, pits, cracks
  generated/king3_gold_wear_gen.png     ->  generated/king3_gold_wear_relief_512.png     R: 0.5 + luminance less its blur (sigma 60 px): the hammer facets;
                                                                                         G: 0.5 + luminance less its blur (sigma 4 px): scratches; B: 0.5
The gold picture's colour is not used: the gold's albedo stays the script's (marks in normal and roughness only).
finish_king3.py reads the three maps. No line is drawn on any picture; none is opened by this script but the two above.
"""
import hashlib, json, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
G = os.path.join(HERE, "generated")
LUM = np.array([0.2126, 0.7152, 0.0722])
out = {}


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def save(arr, name, mode):
    p = os.path.join(G, name)
    Image.fromarray(np.clip(np.rint(arr * 255.0), 0, 255).astype(np.uint8), mode).save(p, optimize=True)
    out[name] = {"bytes": os.path.getsize(p), "sha256": sha(p), "size": list(arr.shape[:2][::-1])}


src = os.path.join(G, "king3_lattice_robe_gen.png")
im = Image.open(src).convert("RGB")
out["king3_lattice_robe_gen.png"] = {"bytes": os.path.getsize(src), "sha256": sha(src), "size": list(im.size)}
im.resize((512, 512), Image.LANCZOS).save(os.path.join(G, "king3_lattice_robe_field_512.png"), optimize=True)
p = os.path.join(G, "king3_lattice_robe_field_512.png")
out["king3_lattice_robe_field_512.png"] = {"bytes": os.path.getsize(p), "sha256": sha(p), "size": [512, 512]}
lum = (np.asarray(im, np.float64) / 255.0) @ LUM
hp = lum - gaussian_filter(lum, 24.0, mode="wrap")
hp = np.asarray(Image.fromarray(hp.astype(np.float32), "F").resize((512, 512), Image.LANCZOS), np.float64)
out["robe_relief_range"] = [round(float(np.percentile(hp, q)), 4) for q in (1, 50, 99)]
save(0.5 + hp, "king3_lattice_robe_relief_512.png", "L")

src = os.path.join(G, "king3_gold_wear_gen.png")
im = Image.open(src).convert("RGB")
out["king3_gold_wear_gen.png"] = {"bytes": os.path.getsize(src), "sha256": sha(src), "size": list(im.size)}
lum = (np.asarray(im, np.float64) / 255.0) @ LUM
broad = lum - gaussian_filter(lum, 60.0, mode="wrap")
fine = lum - gaussian_filter(lum, 4.0, mode="wrap")
rs = lambda a: np.asarray(Image.fromarray(a.astype(np.float32), "F").resize((512, 512), Image.LANCZOS), np.float64)
broad, fine = rs(broad), rs(fine)
out["gold_relief_range"] = {"broad": [round(float(np.percentile(broad, q)), 4) for q in (1, 50, 99)],
                            "fine": [round(float(np.percentile(fine, q)), 4) for q in (1, 50, 99)]}
save(np.stack([0.5 + broad, 0.5 + 2.0 * fine, np.full_like(broad, 0.5)], axis=2), "king3_gold_wear_relief_512.png", "RGB")
# round 15: the robe's sheet of take 3 (bands of three twisted cords): the cords' shade and relief
src = os.path.join(G, "king3_lattice_robe_gen_t3.png")
if os.path.exists(src):
    im = Image.open(src).convert("RGB")
    out["king3_lattice_robe_gen_t3.png"] = {"bytes": os.path.getsize(src), "sha256": sha(src), "size": list(im.size)}
    a3 = np.asarray(im, np.float64)
    lum = (a3 / 255.0) @ LUM
    band = (a3[..., 0] > 1.5 * a3[..., 2]) & (a3[..., 0] > 90) & ~((a3[..., 0] > 1.8 * a3[..., 1]) & (a3[..., 0] > 70))
    med = float(np.median(lum[band]))
    out["bands_median_luminance"] = round(med, 4); out["bands_share_of_picture"] = round(float(band.mean()), 4)
    rel = lum - gaussian_filter(lum, 10.0, mode="wrap")
    rs2 = lambda a: np.asarray(Image.fromarray(a.astype(np.float32), "F").resize((1024, 1024), Image.LANCZOS), np.float64)
    save(np.stack([np.clip(0.5 * rs2(lum) / med, 0.0, 1.0), 0.5 + rs2(rel), np.full((1024, 1024), 0.5)], axis=2), "king3_lattice_robe_bands_1024.png", "RGB")
    out["bands_relief_range"] = [round(float(np.percentile(rel[band], q)), 4) for q in (1, 50, 99)]
# round 16: the gold's sheet of take 2 (broad beaten planes, rubbed dull patches): the planes' relief and the wear
src = os.path.join(G, "king3_gold_wear_gen_t2.png")
if os.path.exists(src):
    im = Image.open(src).convert("RGB")
    out["king3_gold_wear_gen_t2.png"] = {"bytes": os.path.getsize(src), "sha256": sha(src), "size": list(im.size)}
    lum = (np.asarray(im, np.float64) / 255.0) @ LUM
    planes = gaussian_filter(lum, 10.0, mode="wrap") - gaussian_filter(lum, 110.0, mode="wrap")
    low = gaussian_filter(lum, 28.0, mode="wrap")
    dull = np.clip((float(np.median(low)) - low) * 2.5, 0.0, 1.0)          # the rubbed patches: duller than the sheet's middle
    out["gold2_planes_range"] = [round(float(np.percentile(planes, q)), 4) for q in (1, 50, 99)]
    out["gold2_dull_share_over_0.1"] = round(float((dull > 0.1).mean()), 4)
    save(np.stack([0.5 + rs(planes), rs(dull), np.full((512, 512), 0.5)], axis=2), "king3_gold_wear2_512.png", "RGB")
# round 18 (the lead's mail of 14:43 MST, point 5): the gold's sheet of take 3 (satin grain, tarnish settled in the hollows).
# R: 0.5 + the fine grain (luminance less its blur of 6 px of 2048) over six of its standard deviations; G: the hollows,
# 0 at the middle of the luminance blurred over 5 px less its blur over 40 px, 1 at its darkest 3 in 100. For roughness and occlusion only.
src = os.path.join(G, "king3_gold_wear_gen_t3.png")
if os.path.exists(src):
    im = Image.open(src).convert("RGB")
    out["king3_gold_wear_gen_t3.png"] = {"bytes": os.path.getsize(src), "sha256": sha(src), "size": list(im.size)}
    lum = (np.asarray(im, np.float64) / 255.0) @ LUM
    grain = lum - gaussian_filter(lum, 6.0, mode="wrap")
    low = gaussian_filter(lum, 5.0, mode="wrap") - gaussian_filter(lum, 40.0, mode="wrap")
    med, p3 = float(np.median(low)), float(np.percentile(low, 3))
    hollow = np.clip((med - low) / (med - p3), 0.0, 1.0)
    out["gold3_grain_sd"] = round(float(grain.std()), 5)
    out["gold3_hollow_share_over_0.5"] = round(float((hollow > 0.5).mean()), 4)
    save(np.stack([np.clip(0.5 + rs(grain) / (6.0 * float(grain.std())), 0.0, 1.0), rs(hollow), np.full((512, 512), 0.5)], axis=2), "king3_gold_wear3_512.png", "RGB")
json.dump(out, open(os.path.join(G, "gen_maps.json"), "w"), indent=1)
print(json.dumps(out, indent=1))
