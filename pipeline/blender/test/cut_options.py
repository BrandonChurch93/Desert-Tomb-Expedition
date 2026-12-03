"""What would cut the bytes of a fire's stored sheet, measured on the baked sheets of the hall's fires.

Run:  blender -b --factory-startup --python cut_options.py -- --size 1024 --samples 64
Reads the kept half-float sheets f<NN>_<size>_s<samples> (denoised) and position_<size>.exr.
Writes out/work/bake/cut_options_<size>_s<samples>.json. Nothing it writes to disk is kept.

Options measured, each alone, bytes summed over the fires:
  as_is        the whole sheet
  cropped      points in 64-point squares of the sheet that the fire lights nowhere above white/1000
               are set to nothing (what a cut-out sheet per fire would hold); also white/100
  capped       values above 4 x white are cut to 4 x white (the few points at the torch head)
  one_number   one brightness a point (brightest channel) and one colour for the whole sheet
  half_density the sheet at half the points per metre (2 x 2 points averaged)
'white' is the 99.9th percentile of the fire's own lit points on surfaces.
"""
import argparse
import json
import os
import sys
import tempfile

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import encode  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--size", type=int, default=1024)
ap.add_argument("--samples", type=int, default=64)
ap.add_argument("--tile", type=int, default=64)
a = ap.parse_args(C.script_args())
n, T = a.size, a.tile
pos = encode._read(os.path.join(C.OUT, "position_%d.exr" % n), "float")[..., :3]
mask = np.abs(pos).sum(axis=2) > 0
tmp = tempfile.mkdtemp(dir=C.OUT)
P = encode.RGBM_POWER


def rgbm(rgb, peak):
    m = np.clip(rgb.max(axis=2).astype(np.float64) / peak, 0.0, 1.0)
    a8 = np.clip(np.ceil(m ** (1.0 / P) * 255.0 - 1e-9), 1, 255)
    scale = (a8 / 255.0) ** P * peak
    c8 = np.clip(np.rint(rgb / scale[..., None] * 255.0), 0, 255)
    return np.concatenate([c8, a8[..., None]], axis=2).astype(np.uint8)


def sizes(rgb, name):
    """bytes of a sheet as half-float ZIP, as RGBM 8-bit PNG"""
    rgb = np.ascontiguousarray(rgb, dtype=np.float32)
    p1 = os.path.join(tmp, name + ".exr")
    b1 = encode._write(p1, rgb, "half", {"compression": "zip"})
    p2 = os.path.join(tmp, name + ".png")
    b2 = encode._write(p2, rgbm(rgb, float(rgb.max())), "uint8",
                       {"oiio:UnassociatedAlpha": 1, "png:compressionLevel": 9, "oiio:ColorSpace": "linear"})
    os.remove(p1)
    os.remove(p2)
    return {"exr_half_zip": int(b1), "png_rgbm8": int(b2)}


def add(tot, key, d):
    t = tot.setdefault(key, {})
    for k, v in d.items():
        t[k] = t.get(k, 0) + v


tot, per, mono_err, count = {}, [], [], 0
area = C.gallery_area()
for i, f in enumerate(area["fires"]):
    jp = os.path.join(C.RUNS, "f%02d_%d_s%d.json" % (i, n, a.samples))
    if not os.path.exists(jp):
        continue
    rec = json.load(open(jp))
    rgb = encode._read(os.path.join(C.RUNS, rec["denoised"]["files_kept"]["half_zip"]), "float")[..., :3].astype(np.float32)
    lit = rgb.max(axis=2)
    white = float(np.percentile(lit[mask], 99.9))
    row = {"index": i, "white": white, "peak": float(lit.max())}
    add(tot, "as_is", sizes(rgb, "a"))
    for label, thr in (("cropped_white_div_1000", white / 1000), ("cropped_white_div_100", white / 100)):
        tl = ((lit > thr) & mask).reshape(n // T, T, n // T, T).any(axis=(1, 3))
        keep = np.repeat(np.repeat(tl, T, axis=0), T, axis=1)
        cut = rgb * keep[..., None]
        add(tot, label, sizes(cut, "c"))
        row[label + "_share_of_sheet_kept"] = float(keep.mean())
        row[label + "_share_of_light_on_surfaces_kept"] = float(cut.max(axis=2)[mask].sum() / lit[mask].sum())
    add(tot, "capped_4x_white", sizes(np.minimum(rgb, 4 * white), "k"))
    row["points_above_4x_white"] = int(((lit > 4 * white) & mask).sum())
    # one brightness a point, one colour for the sheet (weighted by light)
    col = rgb[mask].astype(np.float64).sum(axis=0)
    col = col / col.max()
    mono = lit[..., None] * col[None, None, :].astype(np.float32)
    big = mask & (lit > white / 1000)
    e = np.abs(mono[big] - rgb[big]).max(axis=1) / lit[big]
    row["one_number_colour"] = col.tolist()
    row["one_number_error_mean"] = float(e.mean())
    row["one_number_error_p99"] = float(np.percentile(e, 99))
    row["one_number_error_worst"] = float(e.max())
    # stored as a grey picture with a multiplier: 2 channels, 8 bits each
    m = np.clip(lit.astype(np.float64) / float(lit.max()), 0, 1)
    a8 = np.clip(np.ceil(m ** (1.0 / P) * 255.0 - 1e-9), 1, 255)
    g8 = np.clip(np.rint(m / (a8 / 255.0) ** P * 255.0), 0, 255)
    ga = np.stack([g8, a8], axis=2).astype(np.uint8)
    pg = os.path.join(tmp, "g.png")
    add(tot, "one_number_grey_alpha_png8", {"png_rgbm8": int(encode._write(pg, ga, "uint8", {"oiio:UnassociatedAlpha": 1, "png:compressionLevel": 9}))})
    os.remove(pg)
    p1 = os.path.join(tmp, "g.exr")
    add(tot, "one_number_grey_alpha_png8", {"exr_half_zip": int(encode._write(p1, lit[..., None].astype(np.float32), "half", {"compression": "zip"}))})
    os.remove(p1)
    half = rgb.reshape(n // 2, 2, n // 2, 2, 3).mean(axis=(1, 3))
    add(tot, "half_density", sizes(half, "h"))
    both = (cut.reshape(n // 2, 2, n // 2, 2, 3).mean(axis=(1, 3)))
    add(tot, "half_density_and_cropped_white_div_100", sizes(both, "b"))
    per.append(row)
    count += 1
os.rmdir(tmp)
base = tot["as_is"]
out = {"size": n, "samples": a.samples, "fires": count, "tile_px": T,
       "note": __doc__.split("Options measured")[1].strip(),
       "note_one_number": "for one_number the 'exr_half_zip' figure is a one-channel half-float EXR and the 'png_rgbm8' figure is an 8-bit grey+alpha PNG "
                          "(brightness = grey/255 x (alpha/255)^%d x range)" % P,
       "total_bytes": tot,
       "share_of_as_is": {k: {f: v[f] / base[f] for f in v} for k, v in tot.items()},
       "per_fire": per}
with open(os.path.join(C.OUT, "cut_options_%d_s%d.json" % (n, a.samples)), "w") as fh:
    json.dump(out, fh, indent=1)
for k, v in tot.items():
    print("CUT %-40s halfzip %7.2f MB (%.2f)  png %7.2f MB (%.2f)" % (k, v["exr_half_zip"] / 1e6, v["exr_half_zip"] / base["exr_half_zip"],
          v["png_rgbm8"] / 1e6, v["png_rgbm8"] / base["png_rgbm8"]))
