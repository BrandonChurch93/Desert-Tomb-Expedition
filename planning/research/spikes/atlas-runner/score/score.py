#!/usr/bin/env python3
"""Render a splat from the posed source camera and score it against the accepted picture.

Local only: no Atlas call, no key, no network except the renderer's own 127.0.0.1 file server.
Writes into --out: render_source.png, render_off1.png, render_off2.png, overlay_full.jpg, sheet.jpg, score.json,
cameras.json, render_log.json.

Camera input, one of:
  --camera-op 01_pose.op.done.json [--frame 0]   camera of a frame in a finished Atlas operation
  --camera-json cam.json                          {"extrinsics": {...}, "intrinsics": {...}} in Atlas form
  --invent-camera "x,y,z;tx,ty,tz;hfov"           made-up camera at x,y,z looking at tx,ty,tz (test use only)
"""
import argparse, json, math, os, subprocess, sys, time
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import camera as C  # noqa: E402


def font(size):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def load_camera(a):
    if a.camera_op:
        d = json.load(open(a.camera_op))
        frames = (d.get("response") or {}).get("frames") or (d.get("response") or {}).get("posedFrames")
        if not frames:
            sys.exit("no frames in %s (is it a finished operation?)" % a.camera_op)
        return frames[a.frame]["camera"], "frame %d of %s" % (a.frame, a.camera_op)
    if a.camera_json:
        d = json.load(open(a.camera_json))
        return d.get("camera", d), a.camera_json
    if a.invent_camera:
        p, t, hf = a.invent_camera.split(";")
        p = [float(v) for v in p.split(",")]; t = [float(v) for v in t.split(",")]
        fx = 640.0 / math.tan(math.radians(float(hf)) / 2)
        cam = {"extrinsics": C.make_extrinsics(p, C.look_at_rub(p, t)),
               "intrinsics": {"fx": fx, "fy": fx, "cx": 640.0, "cy": 360.0, "width": 1280, "height": 720}}
        return cam, "INVENTED camera (%s)" % a.invent_camera
    sys.exit("give --camera-op, --camera-json or --invent-camera")


def moved(cam, right, up, fwd):
    """Same direction and lens, position moved in the camera's own right/up/forward axes (scene units)."""
    r = C.rot_rub(cam["extrinsics"])
    pos = np.asarray(cam["extrinsics"]["position"], float) + r[:, 0] * right + r[:, 1] * up - r[:, 2] * fwd
    return {"extrinsics": C.make_extrinsics(pos, r), "intrinsics": dict(cam["intrinsics"])}


def words(o):
    parts = []
    for v, pos, neg in zip([float(x) for x in o.split(",")], ("right", "up", "forward"), ("left", "down", "back")):
        if v:
            parts.append("%g m %s" % (abs(v), pos if v > 0 else neg))
    return " and ".join(parts) or "not moved"


def ssim_blocks(a, b, block=8):
    """Mean SSIM over non-overlapping blocks of two grey float images in 0..255."""
    h, w = (a.shape[0] // block) * block, (a.shape[1] // block) * block
    def blk(x):
        return x[:h, :w].reshape(h // block, block, w // block, block).transpose(0, 2, 1, 3).reshape(-1, block * block)
    x, y = blk(a), blk(b)
    mx, my = x.mean(1), y.mean(1)
    vx, vy = x.var(1), y.var(1)
    cov = ((x - mx[:, None]) * (y - my[:, None])).mean(1)
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    return float((((2 * mx * my + c1) * (2 * cov + c2)) / ((mx ** 2 + my ** 2 + c1) * (vx + vy + c2))).mean())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--spz", required=True)
    ap.add_argument("--picture", required=True, help="accepted picture (read only, never modified)")
    ap.add_argument("--out", required=True)
    ap.add_argument("--camera-op"); ap.add_argument("--frame", type=int, default=0)
    ap.add_argument("--camera-json"); ap.add_argument("--invent-camera")
    ap.add_argument("--width", type=int, default=2720); ap.add_argument("--height", type=int, default=1530)
    ap.add_argument("--offsets", default="1,0,0;0,0,2", help="two moves 'right,up,forward' in metres; default 1 m right and 2 m forward")
    ap.add_argument("--units-per-metre", type=float, default=1.0, help="scene units per metre (UNKNOWN for Atlas until measured; default 1)")
    ap.add_argument("--flip-x", choices=["off", "on"], default="off", help="turn the splat 180 degrees about X (Marble exports need it; Atlas docs say the SPZ shares the camera world, so default off)")
    ap.add_argument("--near", type=float, default=0.05); ap.add_argument("--far", type=float, default=500.0)
    ap.add_argument("--panel-width", type=int, default=1360)
    ap.add_argument("--force", action="store_true", help="render even if another Chromium is running")
    a = ap.parse_args()
    t_start = time.time()
    os.makedirs(a.out, exist_ok=True)
    cam, cam_src = load_camera(a)
    k = cam["intrinsics"]
    if abs(k["width"] / k["height"] - a.width / a.height) > 0.01:
        sys.exit("camera raster %sx%s and render size %sx%s differ in aspect; crop first" % (k["width"], k["height"], a.width, a.height))
    offs = [[float(v) * a.units_per_metre for v in o.split(",")] for o in a.offsets.split(";")]
    names = ["render_source", "render_off1", "render_off2"]
    cams = [cam] + [moved(cam, *o) for o in offs[:2]]
    job = {"width": a.width, "height": a.height, "spz": os.path.abspath(a.spz), "flipX": a.flip_x == "on", "outDir": os.path.abspath(a.out),
           "cameras": [{"name": n, "mode": "viewOffset", "three": C.to_three(c, a.near, a.far, a.width, a.height)} for n, c in zip(names, cams)]}
    json.dump({"source": cam_src, "atlasCameras": dict(zip(names, cams)), "job": job}, open(os.path.join(a.out, "cameras.json"), "w"), indent=1)
    job_path = os.path.join(a.out, "render_job.json")
    json.dump(job, open(job_path, "w"))
    cmd = ["node", os.path.join(HERE, "render.mjs"), job_path] + (["--force"] if a.force else [])
    rc = subprocess.call(cmd)
    if rc != 0:
        sys.exit("render failed (exit %d); no sheet written" % rc)
    t_render = time.time()

    pic = Image.open(a.picture).convert("RGB")
    pic_note = "%dx%d" % pic.size
    if pic.size != (a.width, a.height):
        pic = pic.resize((a.width, a.height), Image.LANCZOS)
        pic_note += " resized to %dx%d in memory" % (a.width, a.height)
    rs = [Image.open(os.path.join(a.out, n + ".png")).convert("RGB") for n in names]
    over = Image.blend(pic, rs[0], 0.5)
    over.save(os.path.join(a.out, "overlay_full.jpg"), quality=92)

    pa, ra = np.asarray(pic, dtype=np.float32), np.asarray(rs[0], dtype=np.float32)
    covered = ra.sum(2) > 0
    mae = float(np.abs(pa - ra).mean())
    mse = float(((pa - ra) ** 2).mean())
    small = (a.width // 4, a.height // 4)
    ga = np.asarray(pic.convert("L").resize(small, Image.BILINEAR), dtype=np.float64)
    gb = np.asarray(rs[0].convert("L").resize(small, Image.BILINEAR), dtype=np.float64)
    score = {
        "picture": a.picture, "pictureNote": pic_note, "spz": a.spz, "camera": cam_src, "flipX": a.flip_x,
        "renderSize": [a.width, a.height], "offsetsSceneUnits": offs[:2], "unitsPerMetre": a.units_per_metre,
        "meanAbsDiff_0to255": round(mae, 3), "psnr_dB": (round(10 * math.log10(255 ** 2 / mse), 2) if mse > 0 else None),
        "ssim_blocks_quarterRes": round(ssim_blocks(ga, gb), 4),
        "renderCoveredFraction": round(float(covered.mean()), 4),
        "meanAbsDiff_coveredOnly": (round(float(np.abs(pa - ra)[covered].mean()), 3) if covered.any() else None),
        "note": "Numbers are a rough aid. The human check is the overlay panel on sheet.jpg.",
    }

    pw = a.panel_width; ph = round(pw * a.height / a.width); pad, cap = 16, 54
    labels = ["1 accepted picture", "2 splat render, source camera", "3 picture and render, half strength each",
              "4 render, camera moved %s" % words(a.offsets.split(";")[0]), "5 render, camera moved %s" % words(a.offsets.split(";")[1])]
    panels = [pic, rs[0], over, rs[1], rs[2]]
    sheet = Image.new("RGB", (3 * pw + 4 * pad, 2 * (ph + cap) + 3 * pad), (20, 20, 20))
    d = ImageDraw.Draw(sheet); f = font(30); fs = font(26)
    for i, (im, lab) in enumerate(zip(panels, labels)):
        x = pad + (i % 3) * (pw + pad); y = pad + (i // 3) * (ph + cap + pad)
        d.text((x, y + 8), lab, fill=(255, 255, 255), font=f)
        sheet.paste(im.resize((pw, ph), Image.LANCZOS), (x, y + cap))
    x = pad + 2 * (pw + pad); y = pad + (ph + cap + pad) + cap
    lines = ["moves assume %g scene unit(s) per metre" % a.units_per_metre,
             "splat: %s" % os.path.basename(a.spz), "camera: %s" % cam_src[-60:], "flip X: %s" % a.flip_x,
             "render %dx%d, Spark 2.4.0, three 0.187, SwiftShader" % (a.width, a.height),
             "mean abs diff (0-255): %.2f" % mae, "PSNR: %s" % ("%s dB" % score["psnr_dB"] if score["psnr_dB"] is not None else "identical"), "block SSIM (quarter res): %.3f" % score["ssim_blocks_quarterRes"],
             "render covered: %.1f%%" % (100 * score["renderCoveredFraction"]),
             time.strftime("made %Y-%m-%d %H:%M %Z")]
    for j, ln in enumerate(lines):
        d.text((x + 10, y + 20 + j * 44), ln, fill=(230, 230, 230), font=fs)
    sheet.save(os.path.join(a.out, "sheet.jpg"), quality=92)
    score["seconds"] = {"render": round(t_render - t_start, 1), "sheet": round(time.time() - t_render, 1)}
    json.dump(score, open(os.path.join(a.out, "score.json"), "w"), indent=1)
    print("sheet: %s  (%dx%d)" % (os.path.join(a.out, "sheet.jpg"), sheet.size[0], sheet.size[1]))
    print("mean abs diff %.2f, PSNR %s dB, block SSIM %.3f, covered %.1f%%; render %.1f s, sheet %.1f s" % (
        mae, score["psnr_dB"], score["ssim_blocks_quarterRes"], 100 * score["renderCoveredFraction"], score["seconds"]["render"], score["seconds"]["sheet"]))


if __name__ == "__main__":
    os.environ.setdefault("TZ", "America/Boise"); time.tzset()
    main()
