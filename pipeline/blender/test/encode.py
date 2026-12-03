"""Stores one baked sheet of light in several ways and measures bytes and error.

Runs inside Blender's Python (numpy and OpenImageIO come with Blender 4.5).
The array is float32, shape (rows, columns, 3), row 0 at the TOP of the sheet
(v = 1), as a browser reads a picture.
"""
import os
import time

import numpy as np
import OpenImageIO as oiio

RGBM_POWER = 4   # the multiplier is stored as its 4th root, so 8 bits span 255^4 to 1
RGBM_NOTE = ("8-bit RGBA PNG, 'RGBM with the multiplier to the power %d': "
             "linear = (rgb/255) * (a/255)^%d * range; range is the sheet's own peak, "
             "kept beside the file in its JSON. Alpha is NOT premultiplied." % (RGBM_POWER, RGBM_POWER))
FIXED_DATE = "1922:11:04 00:00:00"   # any fixed date; kept out of the way of the clock
PNG16_NOTE = "16-bit RGB PNG: linear = (v/65535)^2 * range"


def _write(path, arr, fmt, attrs):
    h, w, c = arr.shape
    spec = oiio.ImageSpec(w, h, c, fmt)
    for k, v in attrs.items():
        spec.attribute(k, v)
    if path.endswith(".exr") and "DateTime" not in attrs:
        # MEASURED: without this OpenImageIO stamps the hour of writing into the EXR header
        # (capDate), and two bakes with the same points give files that differ by a few bytes.
        spec.attribute("DateTime", FIXED_DATE)
    out = oiio.ImageOutput.create(path)
    if out is None:
        raise RuntimeError(oiio.geterror())
    if not out.open(path, spec):
        raise RuntimeError(out.geterror())
    ok = out.write_image(arr)
    out.close()
    if not ok:
        raise RuntimeError("write failed " + path)
    return os.path.getsize(path)


def _read(path, fmt, unassociated=False):
    cfg = oiio.ImageSpec()
    if unassociated:
        cfg.attribute("oiio:UnassociatedAlpha", 1)
    inp = oiio.ImageInput.open(path, cfg)
    if inp is None:
        raise RuntimeError(oiio.geterror())
    spec = inp.spec()
    arr = inp.read_image(0, 0, 0, spec.nchannels, fmt)
    inp.close()
    return np.asarray(arr).reshape(spec.height, spec.width, spec.nchannels)


def error_stats(ref, got, peak):
    """Worst and typical error of a stored form against the float sheet."""
    d = np.abs(got.astype(np.float64) - ref.astype(np.float64))
    refmax = ref.max(axis=2)
    dmax = d.max(axis=2)
    out = {"worst_abs": float(dmax.max()), "worst_abs_over_peak": float(dmax.max() / peak) if peak > 0 else 0.0,
           "rms_abs": float(np.sqrt((d ** 2).mean()))}
    for name, floor in (("above_peak_div_1000", peak / 1000.0), ("above_peak_div_65025", peak / 65025.0),
                        ("above_peak_div_1e7", peak / 1e7)):
        m = refmax >= floor
        if m.any() and floor > 0:
            rel = dmax[m] / refmax[m]
            out["worst_rel_" + name] = float(rel.max())
            out["mean_rel_" + name] = float(rel.mean())
            out["points_" + name] = int(m.sum())
    return out


def encode_all(rgb, base, keep=("half_zip",), png_level=9):
    """rgb: float32 (h, w, 3), top row first. Returns a dict of bytes, seconds, errors."""
    res = {}
    rgb = np.ascontiguousarray(rgb, dtype=np.float32)
    peak = float(rgb.max())
    res["peak"] = peak
    res["range"] = peak
    files = {}

    def timed(key, fn):
        t = time.perf_counter()
        b = fn()
        res[key + "_bytes"] = int(b)
        res[key + "_seconds"] = time.perf_counter() - t

    p = base + ".f32zip.exr"; files["f32_zip"] = p
    timed("exr_float32_zip", lambda: _write(p, rgb, "float", {"compression": "zip"}))
    p = base + ".halfzip.exr"; files["half_zip"] = p
    timed("exr_half_zip", lambda: _write(p, rgb, "half", {"compression": "zip"}))
    back = _read(p, "float")
    res["exr_half_zip_error"] = error_stats(rgb, back, peak)
    p = base + ".halfpiz.exr"; files["half_piz"] = p
    timed("exr_half_piz", lambda: _write(p, rgb, "half", {"compression": "piz"}))
    p = base + ".halfdwaa.exr"; files["half_dwaa"] = p
    timed("exr_half_dwaa45", lambda: _write(p, rgb, "half", {"compression": "dwaa:45"}))
    back = _read(p, "float")
    res["exr_half_dwaa45_error"] = error_stats(rgb, back, peak)

    if peak > 0:
        # RGBM with the multiplier stored as a root, 8-bit RGBA
        m = np.clip(rgb.max(axis=2).astype(np.float64) / peak, 0.0, 1.0)
        a8 = np.clip(np.ceil(m ** (1.0 / RGBM_POWER) * 255.0 - 1e-9), 1, 255)
        scale = (a8 / 255.0) ** RGBM_POWER * peak
        c8 = np.clip(np.rint(rgb / scale[..., None] * 255.0), 0, 255)
        rgba = np.concatenate([c8, a8[..., None]], axis=2).astype(np.uint8)
        p = base + ".rgbm8.png"; files["png_rgbm8"] = p
        timed("png_rgbm8", lambda: _write(p, rgba, "uint8", {
            "oiio:UnassociatedAlpha": 1, "png:compressionLevel": png_level, "oiio:ColorSpace": "linear"}))
        back8 = _read(p, "uint8", unassociated=True)
        res["png_rgbm8_bytes_read_back_equal"] = bool(np.array_equal(back8, rgba))
        dec = back8[..., :3].astype(np.float64) / 255.0 * ((back8[..., 3:4].astype(np.float64) / 255.0) ** RGBM_POWER) * peak
        res["png_rgbm8_error"] = error_stats(rgb, dec, peak)
        # 16-bit RGB with a square-root curve
        v16 = np.clip(np.rint(np.sqrt(np.clip(rgb / peak, 0, 1)) * 65535.0), 0, 65535).astype(np.uint16)
        p = base + ".sqrt16.png"; files["png_sqrt16"] = p
        timed("png_sqrt16", lambda: _write(p, v16, "uint16", {"png:compressionLevel": png_level, "oiio:ColorSpace": "linear"}))
        back16 = _read(p, "uint16")
        res["png_sqrt16_bytes_read_back_equal"] = bool(np.array_equal(back16, v16))
        dec = (back16.astype(np.float64) / 65535.0) ** 2 * peak
        res["png_sqrt16_error"] = error_stats(rgb, dec, peak)
    res["png_rgbm8_encoding"] = RGBM_NOTE
    res["png_rgbm8_power"] = RGBM_POWER
    res["png_sqrt16_encoding"] = PNG16_NOTE
    res["files_kept"] = {}
    for k, p in files.items():
        if k in keep:
            res["files_kept"][k] = os.path.basename(p)
        elif os.path.exists(p):
            os.remove(p)
    return res
