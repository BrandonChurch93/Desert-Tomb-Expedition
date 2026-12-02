#!/usr/bin/env python3
"""rt1.py - request builders for RT1 (one accepted picture -> views -> splat). All UNWRAPPED: these only read and
write files in a run folder. Nothing here talks to the Atlas API; atlas.py submit/poll does that.

Order: prepare-picture, pose, [submit+poll+fetch], plan-views, generate --stage A, [submit+poll+fetch],
generate --stage B, [submit+poll+fetch], sheet, splat-draft, [submit+poll+fetch], splat-refined, mesh.
Frame numbers: 0 is the source picture, 1..N are the planned views in plan order (stage A first, then stage B).
"""
import argparse, base64, hashlib, json, math, pathlib, sys

import numpy as np

import atlas
import camera as C

GRID = (1280, 720)


def jload(p):
    return json.loads(pathlib.Path(p).read_text())


def jsave(p, o):
    pathlib.Path(p).parent.mkdir(parents=True, exist_ok=True); pathlib.Path(p).write_text(json.dumps(o, indent=1)); print(f"wrote {p}")


def check(task, body, allow_refine=False):
    errors, warnings = atlas.validate(task, body, allow_refine)
    for w in warnings:
        print("  warning: " + w)
    if errors:
        for e in errors:
            print("  error: " + e)
        sys.exit(f"{task} request failed validation; not written")
    est, worst, _ = atlas.estimate(task, body)
    print(f"  {task}: validation PASS, estimated ${est:.3f}" + (f" (worst case ${worst:.2f})" if worst != est else ""))


def asset_ref(a):
    """What to send for a returned asset: its id (STATED: 'send its assetId, not its url')."""
    if a.get("assetId"):
        return {"assetId": a["assetId"]}
    if a.get("url"):
        return {"url": a["url"]}
    raise SystemExit("asset has neither assetId nor url")


def clean_camera(c):
    ex, k = c["extrinsics"], c["intrinsics"]
    return {"extrinsics": {"position": [float(v) for v in ex["position"]], "quaternion": [float(v) for v in ex["quaternion"]],
                           "coordinateSystem": ex.get("coordinateSystem", "rub")},
            "intrinsics": {"fx": float(k["fx"]), "fy": float(k["fy"]), "cx": float(k["cx"]), "cy": float(k["cy"]),
                           "width": int(k["width"]), "height": int(k["height"])}}


def rgbd_frame(f):
    if not f.get("depth") or "depthAsset" not in f["depth"]:
        raise SystemExit("a frame has no linear depth; generate with returnDepth true")
    d = {"depthAsset": asset_ref(f["depth"]["depthAsset"])}
    if f["depth"].get("confidenceAsset"):
        d["confidenceAsset"] = asset_ref(f["depth"]["confidenceAsset"])
    return {"imageAsset": asset_ref(f["imageAsset"]), "depth": d, "camera": clean_camera(f["camera"])}


def read_exr(path):
    import OpenEXR
    with OpenEXR.File(str(path)) as f:
        ch = f.channels()
        name = next((n for n in ("Z", "Y", "depth", "R", "V") if n in ch), None) or sorted(ch)[0]
        px = np.asarray(ch[name].pixels, dtype=np.float32)
    return px[..., 0] if px.ndim == 3 else px


def all_frames(run):
    """Global frame list: 0 = source, then generated views in plan order, from the completed operations in the run folder."""
    run = pathlib.Path(run)
    pose = jload(run / "01_pose.op.done.json")
    frames = [dict(pose["response"]["frames"][0], _src="pose", _dir="pose", _local=0)]
    for stage, stem, d in (("A", "02_generate_A", "genA"), ("B", "03_generate_B", "genB"), ("all", "02_generate_all", "genAll")):
        p = run / f"{stem}.op.done.json"
        if p.exists():
            op = jload(p)
            if op.get("error") or not op.get("response"):
                raise SystemExit(f"{p} is not a successful operation")
            for i, f in enumerate(op["response"]["frames"]):
                frames.append(dict(f, _src=stage, _dir=d, _local=i))
    return frames


# ------------------------------------------------------------------ a. prepare-picture
def cmd_prepare(a):
    from PIL import Image
    run = pathlib.Path(a.run); run.mkdir(parents=True, exist_ok=True)
    im = Image.open(a.picture).convert("RGB")
    if abs(im.width / im.height - GRID[0] / GRID[1]) > 1e-3:
        sys.exit(f"picture is {im.size}, not 16:9; crop it by hand first (this tool does not crop accepted pictures)")
    small = im.resize(GRID, Image.LANCZOS)
    out = run / "picture_1280x720.jpg"
    small.save(out, "JPEG", quality=95, subsampling=0)
    data = out.read_bytes()
    jsave(run / "picture.asset.json", {"base64": base64.b64encode(data).decode()})
    jsave(run / "picture.meta.json", {"source": str(a.picture), "sourceSize": list(im.size), "sourceSha256": hashlib.sha256(pathlib.Path(a.picture).read_bytes()).hexdigest(),
                                      "jpeg": str(out), "jpegBytes": len(data), "jpegSha256": hashlib.sha256(data).hexdigest(), "resample": "Lanczos", "quality": 95})
    print(f"wrote {out} ({len(data)} bytes; inline limit is under 10 MiB)")


# ------------------------------------------------------------------ b. pose
def cmd_pose(a):
    run = pathlib.Path(a.run)
    img = {"url": a.image_url} if a.image_url else jload(run / "picture.asset.json")
    body = {"frames": [{"imageAsset": img}], "targetResolution": list(GRID)}
    check("images2PosedRGBD", body)
    jsave(run / "01_pose.request.json", body)


# ------------------------------------------------------------------ c. plan-views
def cmd_plan(a):
    run = pathlib.Path(a.run)
    pose = jload(run / "01_pose.op.done.json")
    src = pose["response"]["frames"][0]
    cam = clean_camera(src["camera"]); k = cam["intrinsics"]
    if (k["width"], k["height"]) != GRID:
        sys.exit(f"posed camera grid is {k['width']}x{k['height']}, expected 1280x720; was targetResolution sent?")
    notes = []
    depth = None
    dp = run / "pose" / "frame_000_depth.exr"
    if a.median_depth:
        D = float(a.median_depth); notes.append("median depth given by hand")
    else:
        depth = read_exr(dp)
        if depth.shape != (k["height"], k["width"]):
            sys.exit(f"depth is {depth.shape}, camera grid is {k['height']}x{k['width']}")
        valid = np.isfinite(depth) & (depth > 0)
        D = float(np.median(depth[valid]))
    H, V = C.hfov_deg(k), C.vfov_deg(k)
    f, r, pitch0 = C.heading_axes(cam)
    up = np.array([0.0, 1.0, 0.0])
    pos0 = np.array(cam["extrinsics"]["position"], dtype=float)
    R0 = C.rot_rub(cam["extrinsics"])
    # clearances from the picture's own depth (camera axes: x right, y up, z back)
    lat = {"L": D / 4, "R": D / 4}; fwd_clear = None; pts_top = None
    if depth is not None:
        vs, us = np.mgrid[0:k["height"]:6, 0:k["width"]:6]
        z = depth[vs, us]; m = np.isfinite(z) & (z > 0)
        uv = np.stack([us[m], vs[m]], axis=1).astype(float) + 0.5
        pw = C.unproject(cam, uv, z[m])
        rel = pw - pos0
        x, y, zf = rel @ r, rel @ up, rel @ f
        pts_top = np.stack([x, zf, y], axis=1)
        band = (np.abs(y) < 0.15 * D) & (zf < D)
        for side, sel in (("L", x < 0), ("R", x > 0)):
            s = np.abs(x[band & sel])
            if len(s) > 50:
                clear = float(np.percentile(s, 10)); lat[side] = min(D / 4, 0.6 * clear)
                notes.append(f"side {side}: nearest surface at camera height about {clear:.2f} units to the side; strafe set to {lat[side]:.2f}")
        cy0, cy1, cx0, cx1 = int(k["height"] * 0.35), int(k["height"] * 0.65), int(k["width"] * 0.4), int(k["width"] * 0.6)
        patch = depth[cy0:cy1, cx0:cx1]; patch = patch[np.isfinite(patch) & (patch > 0)]
        if len(patch):
            fwd_clear = float(np.percentile(patch, 10))
    dolly = min(D / 3, 0.6 * fwd_clear) if fwd_clear else D / 3
    rr = min(D / 5, 0.9 * dolly)
    n = math.ceil(360 / (H / 2) - 1e-9); step = 360 / n
    kt = {"fx": k["fx"], "fy": k["fy"], "cx": k["width"] / 2, "cy": k["height"] / 2, "width": k["width"], "height": k["height"]}
    views = []

    def add(stage, name, yaw=0.0, pitch=0.0, off=(0, 0, 0), why=""):
        Rn = C.yaw_right_mat(yaw) @ R0 @ C.pitch_up_mat(pitch)
        p = pos0 + off[0] * r + off[1] * up + off[2] * f
        views.append({"stage": stage, "name": name, "yawRightDeg": round(yaw, 3), "pitchUpDeg": round(pitch, 3),
                      "offsetRightUpForward": [round(float(v), 4) for v in off], "why": why,
                      "camera": {"extrinsics": C.make_extrinsics(p, Rn), "intrinsics": dict(kt)}})

    def dirv(yaw):
        a_ = math.radians(yaw); return (math.sin(a_), 0.0, math.cos(a_))  # (right, up, forward) parts

    # stage A: inside the single-picture limit (turn at most half the field of view, move at most a third of the depth)
    add("A", "dolly_1", off=(0, 0, dolly / 2), why="dolly along the room axis")
    add("A", "dolly_2", off=(0, 0, dolly), why="dolly along the room axis, at the limit")
    add("A", "strafe_L", off=(-lat["L"], 0, 0), why="sideways parallax")
    add("A", "strafe_R", off=(lat["R"], 0, 0), why="sideways parallax")
    for s in (-1, 1):
        d = dirv(s * step); add("A", f"ring_{s * step:+.0f}", yaw=s * step, off=tuple(rr * v for v in d), why="first ring, shares half its view with the picture")
    for s in (-1, 1):
        d = dirv(s * step / 2); add("A", f"half_{s * step / 2:+.0f}", yaw=s * step / 2, off=tuple(0.5 * rr * v for v in d), why="between the picture and the first ring")
    add("A", "look_down", pitch=-V / 2, off=(0, 0, dolly / 4), why="floor coverage")
    # stage B: beyond the limit (invented views); context = picture + kept stage A views
    for kk in range(2, n - 1):
        yaw = kk * step if kk * step <= 180 else kk * step - 360
        d = dirv(yaw); sgn = 1.0 if d[2] >= 0 else -0.6  # rear-facing views sit in FRONT of the source, in space the picture shows
        add("B", f"ring_{yaw:+.0f}", yaw=yaw, off=tuple(sgn * rr * v for v in d), why="outer ring, half shared with its neighbour")
    add("B", "far_back", yaw=180, off=(0, 0, dolly * 0.85), why="looks back down the room from the far dolly point")
    add("B", "far_L", yaw=-90, off=(-0.02 * D, 0, dolly * 0.7), why="side wall seen from the dolly line")
    add("B", "far_R", yaw=90, off=(0.02 * D, 0, dolly * 0.7), why="side wall seen from the dolly line")
    if len(views) > 24:
        drop = [v for v in views if v["name"].startswith("half_")] + [v for v in views if v["name"] == "look_down"]
        while len(views) > 24 and drop:
            views.remove(drop.pop(0))
        notes.append("views dropped to stay at 24 or fewer")
    if not 16 <= len(views) <= 24:
        notes.append(f"WARNING: {len(views)} views is outside 16 to 24 (field of view {H:.1f} degrees)")
    views.sort(key=lambda v: v["stage"])
    seen = []
    for i, v in enumerate(views, start=1):
        v["index"] = i
        off = np.array(v["offsetRightUpForward"]); move = float(np.linalg.norm(off))
        v["moveOverMedianDepth"] = round(move / D, 3)
        v["withinSinglePictureLimit"] = bool(abs(v["yawRightDeg"]) <= H / 2 + 0.01 and abs(v["pitchUpDeg"]) <= V / 2 + 0.01 and move <= D / 3 * 1.001)
        p = np.array(v["camera"]["extrinsics"]["position"])
        if any(np.linalg.norm(p - q) < 1e-3 * D for q in seen):
            sys.exit(f"two planned cameras share a position ({v['name']})")
        seen.append(p)
        v["positionCheck"] = "not checked (no depth file)"
        if depth is not None:
            uvp, zp = C.project(cam, [p]); u_, v_ = int(round(uvp[0, 0] - 0.5)), int(round(uvp[0, 1] - 0.5))
            if zp[0] <= 0 or not (0 <= u_ < k["width"] and 0 <= v_ < k["height"]):
                v["positionCheck"] = "outside the picture: UNKNOWN whether the space is empty"
            elif not np.isfinite(depth[v_, u_]) or depth[v_, u_] > zp[0] * 1.05:
                v["positionCheck"] = "in space the picture shows as empty"
            else:
                v["positionCheck"] = f"BLOCKED: picture shows a surface at {float(depth[v_, u_]):.2f}, camera would be at {float(zp[0]):.2f}"
    plan = {"what": "RT1 view plan for atlasGenerate. Units are Atlas scene units (relation to metres UNKNOWN).",
            "rule": {"stated": "From a single image, a camera can turn about half the field of view, or move about a third of the typical depth, and still show mostly what the image showed.",
                     "source": "https://docs.atlas.worldlabs.ai/build-a-scene.md",
                     "use": "stage A stays inside that limit; stage B goes beyond it and is fed the kept stage A views as context; ring step keeps at least half of each view shared with its neighbour"},
            "sourceCamera": cam, "hfovDeg": round(H, 3), "vfovDeg": round(V, 3), "sourcePitchUpDeg": round(pitch0, 3),
            "medianDepth": round(D, 4), "maxTurnDeg": round(H / 2, 3), "maxMove": round(D / 3, 4),
            "ringDirections": n, "ringStepDeg": round(step, 3), "ringRadius": round(rr, 4), "dolly": round(dolly, 4),
            "strafe": {s: round(v, 4) for s, v in lat.items()}, "forwardClearance": fwd_clear,
            "roomAxisAssumption": "the room's long axis is taken to be the source camera's horizontal viewing direction",
            "counts": {"A": sum(v["stage"] == "A" for v in views), "B": sum(v["stage"] == "B" for v in views), "total": len(views)},
            "notes": notes, "views": views}
    jsave(run / "plan.json", plan)
    write_svg(run / "plan.svg", plan, pts_top)
    blocked = [v["name"] for v in views if v["positionCheck"].startswith("BLOCKED")]
    print(f"plan: {len(views)} views (A {plan['counts']['A']}, B {plan['counts']['B']}); hfov {H:.1f} deg, median depth {D:.3f}, ring step {step:.1f} deg, dolly {dolly:.3f}")
    if blocked:
        print("  WARNING, blocked positions: " + ", ".join(blocked))
    print("HUMAN CHECK: open plan.svg before paying for views.")


def write_svg(path, plan, pts):
    D = plan["medianDepth"]; S = 900; W = 1500; ext = max(0.95 * D, 1e-6)
    cam0 = plan["sourceCamera"]; f, r, _ = C.heading_axes(cam0); p0 = np.array(cam0["extrinsics"]["position"])

    def xy(right, fwd):
        return S / 2 + right / ext * S / 2, S * 0.70 - fwd / ext * S / 2

    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{S + 70}" viewBox="0 0 {W} {S + 70}" font-family="sans-serif" font-size="12">',
         f'<rect width="{W}" height="{S + 70}" fill="#ffffff"/>', f'<clipPath id="m"><rect width="{S}" height="{S}"/></clipPath>', '<g clip-path="url(#m)">']
    if pts is not None:
        sel = pts[:: max(1, len(pts) // 9000)]
        for x, zf, y in sel:
            px, py = xy(x, zf)
            if 0 <= px <= S and 0 <= py <= S:
                o.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="1.2" fill="{"#444444" if abs(y) < 0.15 * D else "#cccccc"}"/>')
    cx, cy = xy(0, 0)
    for rad, lab in ((D / 3, "move limit: 1/3 of median depth"), (D, "median depth")):
        rp = rad / ext * S / 2
        o.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{rp:.1f}" fill="none" stroke="#888888" stroke-width="1" stroke-dasharray="5,5"/>')
        o.append(f'<text x="{cx + rp * 0.72:.1f}" y="{cy - rp * 0.72:.1f}" fill="#666666">{lab}</text>')
    half = math.radians(plan["hfovDeg"] / 2); L = 0.11 * D

    def wedge(camd, colour, label):
        R = C.rot_rub(camd["extrinsics"]); fw = -R[:, 2]; p = np.array(camd["extrinsics"]["position"]) - p0
        a0 = math.atan2(fw @ r, fw @ f); px, py = xy(p @ r, p @ f)
        e = [xy(p @ r + L * math.sin(a0 + s * half), p @ f + L * math.cos(a0 + s * half)) for s in (-1, 1)]
        o.append(f'<polygon points="{px:.1f},{py:.1f} {e[0][0]:.1f},{e[0][1]:.1f} {e[1][0]:.1f},{e[1][1]:.1f}" fill="{colour}" fill-opacity="0.15" stroke="{colour}" stroke-width="1"/>')
        o.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="3.5" fill="{colour}"/>')
        tx, ty = xy(p @ r + 0.62 * L * math.sin(a0), p @ f + 0.62 * L * math.cos(a0))
        o.append(f'<text x="{tx:.1f}" y="{ty + 4:.1f}" fill="{colour}" text-anchor="middle" font-weight="bold" font-size="13">{label}</text>')

    for v in plan["views"]:
        wedge(v["camera"], "#1f6fd0" if v["stage"] == "A" else "#c96a00", str(v["index"]))
    wedge(cam0, "#d01f1f", "0")
    o.append("</g>")
    o.append(f'<text x="{S + 20}" y="24" font-weight="bold" font-size="14">Planned views (0 = source picture, red)</text>')
    o.append(f'<text x="{S + 20}" y="44" fill="#555555">no. stage name: turn right, tilt up (deg); move right, up, forward (units); position check</text>')
    for i, v in enumerate(plan["views"]):
        ofs = v["offsetRightUpForward"]; col = "#1f6fd0" if v["stage"] == "A" else "#c96a00"
        chk = v["positionCheck"]; chk = "seen empty" if chk.startswith("in space") else ("BLOCKED" if chk.startswith("BLOCKED") else "not seen in picture")
        o.append(f'<text x="{S + 20}" y="{70 + i * 22}" fill="{col}">{v["index"]:>2} {v["stage"]} {v["name"]}: {v["yawRightDeg"]:+.0f}, {v["pitchUpDeg"]:+.0f}; {ofs[0]:+.2f}, {ofs[1]:+.2f}, {ofs[2]:+.2f}; {chk}{"" if v["withinSinglePictureLimit"] else "; beyond limit"}</text>')
    o.append(f'<text x="10" y="{S + 20}">Top-down view plan. Up = the picture\'s viewing direction. Each wedge is one camera, opening the way it looks. Blue = stage A (inside the single-picture limit). Orange = stage B (beyond it, invented).</text>')
    o.append(f'<text x="10" y="{S + 40}">Dots = the picture\'s own depth seen from above (dark = at camera height). hfov {plan["hfovDeg"]} deg, median depth {D} units, ring step {plan["ringStepDeg"]} deg, {plan["counts"]["total"]} views.</text>')
    o.append(f'<text x="10" y="{S + 60}">Units are Atlas scene units; their relation to metres is UNKNOWN until checked.</text></svg>')
    pathlib.Path(path).write_text("\n".join(o)); print(f"wrote {path}")
    write_png(str(path)[:-4] + ".png", plan, pts)


def write_png(path, plan, pts):
    """Same diagram drawn with Pillow, so it can be looked at without an SVG viewer."""
    from PIL import Image, ImageDraw, ImageFont
    D = plan["medianDepth"]; S = 900; W = 1560; ext = max(0.95 * D, 1e-6)
    cam0 = plan["sourceCamera"]; f, r, _ = C.heading_axes(cam0); p0 = np.array(cam0["extrinsics"]["position"])
    im = Image.new("RGB", (W, S + 70), "white"); dr = ImageDraw.Draw(im, "RGBA")
    try:
        fb, fs = ImageFont.load_default(size=15), ImageFont.load_default(size=13)
    except TypeError:
        fb = fs = ImageFont.load_default()

    def xy(right, fwd):
        return S / 2 + right / ext * S / 2, S * 0.70 - fwd / ext * S / 2

    if pts is not None:
        for x, zf, y in pts[:: max(1, len(pts) // 20000)]:
            px, py = xy(x, zf)
            if 0 <= px < S and 0 <= py < S:
                dr.ellipse([px - 1, py - 1, px + 1, py + 1], fill=(60, 60, 60) if abs(y) < 0.15 * D else (205, 205, 205))
    cx, cy = xy(0, 0)
    for rad, lab in ((D / 3, "move limit: 1/3 of median depth"), (D, "median depth")):
        rp = rad / ext * S / 2
        dr.ellipse([cx - rp, cy - rp, cx + rp, cy + rp], outline=(130, 130, 130))
        dr.text((min(cx + rp * 0.72, S - 230), max(cy - rp * 0.72 - 14, 2)), lab, fill=(90, 90, 90), font=fs)
    half = math.radians(plan["hfovDeg"] / 2); L = 0.11 * D
    cols = {"A": (31, 111, 208), "B": (201, 106, 0), "S": (208, 31, 31)}

    def wedge(camd, col, label):
        R = C.rot_rub(camd["extrinsics"]); fw = -R[:, 2]; p = np.array(camd["extrinsics"]["position"]) - p0
        a0 = math.atan2(fw @ r, fw @ f); px, py = xy(p @ r, p @ f)
        e = [xy(p @ r + L * math.sin(a0 + s * half), p @ f + L * math.cos(a0 + s * half)) for s in (-1, 1)]
        dr.polygon([(px, py), e[0], e[1]], fill=col + (38,), outline=col + (255,))
        dr.ellipse([px - 3.5, py - 3.5, px + 3.5, py + 3.5], fill=col)
        tx, ty = xy(p @ r + 0.66 * L * math.sin(a0), p @ f + 0.66 * L * math.cos(a0))
        dr.text((tx, ty), label, fill=col, font=fb, anchor="mm")

    for v in plan["views"]:
        wedge(v["camera"], cols[v["stage"]], str(v["index"]))
    wedge(cam0, cols["S"], "0")
    dr.rectangle([S, 0, W, S + 70], fill="white"); dr.rectangle([0, S, W, S + 70], fill="white")
    dr.text((S + 16, 12), "Planned views (0 = source picture, red)", fill="black", font=fb)
    dr.text((S + 16, 34), "no. stage name: turn right, tilt up (deg); move right, up, forward (units); position check", fill=(90, 90, 90), font=fs)
    for i, v in enumerate(plan["views"]):
        ofs = v["offsetRightUpForward"]; chk = v["positionCheck"]
        chk = "seen empty" if chk.startswith("in space") else ("BLOCKED" if chk.startswith("BLOCKED") else "not seen in picture")
        dr.text((S + 16, 60 + i * 24), f'{v["index"]:>2} {v["stage"]} {v["name"]}: {v["yawRightDeg"]:+.0f}, {v["pitchUpDeg"]:+.0f}; {ofs[0]:+.2f}, {ofs[1]:+.2f}, {ofs[2]:+.2f}; {chk}'
                + ("" if v["withinSinglePictureLimit"] else "; beyond limit"), fill=cols[v["stage"]], font=fs)
    dr.text((10, S + 6), "Top-down view plan. Up = the picture's viewing direction. Each wedge is one camera, opening the way it looks. Blue = stage A (inside the single-picture limit). Orange = stage B (beyond it, invented).", fill="black", font=fs)
    dr.text((10, S + 26), f'Dots = the picture\'s own depth seen from above (dark = at camera height). hfov {plan["hfovDeg"]} deg, median depth {D} units, ring step {plan["ringStepDeg"]} deg, {plan["counts"]["total"]} views.', fill="black", font=fs)
    dr.text((10, S + 46), "Units are Atlas scene units; their relation to metres is UNKNOWN until checked.", fill="black", font=fs)
    im.save(path); print(f"wrote {path}")


# ------------------------------------------------------------------ d. generate
def cmd_generate(a):
    run = pathlib.Path(a.run); plan = jload(run / "plan.json"); frames = all_frames(run)
    if a.stage == "all":
        targets = plan["views"]; ctx_idx = [0]; name = "02_generate_all"
    elif a.stage == "A":
        targets = [v for v in plan["views"] if v["stage"] == "A"]; ctx_idx = [0]; name = "02_generate_A"
    else:
        targets = [v for v in plan["views"] if v["stage"] == "B"]; name = "03_generate_B"
        nA = plan["counts"]["A"]
        if len(frames) < 1 + nA:
            sys.exit("stage B needs the completed stage A operation (02_generate_A.op.done.json)")
        if a.context:
            ctx_idx = [int(x) for x in a.context.split(",")]
        else:
            order = ["ring_", "dolly_2", "strafe_", "dolly_1", "look_down", "half_"]
            cand = sorted((v for v in plan["views"] if v["stage"] == "A"), key=lambda v: next(i for i, p in enumerate(order) if v["name"].startswith(p)))
            ctx_idx = [0] + [v["index"] for v in cand][:10]
        if 0 not in ctx_idx:
            print("  warning: the source picture (frame 0) is not in the context")
        if len(ctx_idx) > 11:
            sys.exit("more than 11 context frames moves depth to the separate step; give --context with at most 11 frame numbers")
    body = {"contextFrames": [rgbd_frame(frames[i]) for i in ctx_idx], "targetCameras": [clean_camera(v["camera"]) for v in targets],
            "returnDepth": True, "modelParameters": {"seed": a.seed}}
    if a.prompt:
        body["prompt"] = a.prompt
    if a.no_enhance:
        body["enhancePrompt"] = False
    check("atlasGenerate", body)
    jsave(run / f"{name}.request.json", body)
    jsave(run / f"{name}.frames.json", {"contextFrameNumbers": ctx_idx, "targetFrameNumbers": [v["index"] for v in targets], "targetNames": [v["name"] for v in targets]})


# ------------------------------------------------------------------ e. sheet
def cmd_sheet(a):
    from PIL import Image, ImageDraw, ImageFont
    run = pathlib.Path(a.run); plan = jload(run / "plan.json"); frames = all_frames(run)
    by_index = {v["index"]: v for v in plan["views"]}
    cw, ch, bar, cols = 640, 360, 44, a.cols
    rows = math.ceil(len(frames) / cols)
    for kind in (("image", "depth") if a.depth else ("image",)):
        sheet = Image.new("RGB", (cols * cw, rows * (ch + bar)), (16, 16, 16)); dr = ImageDraw.Draw(sheet)
        try:
            f1, f2 = ImageFont.load_default(size=16), ImageFont.load_default(size=13)
        except TypeError:
            f1 = f2 = ImageFont.load_default()
        for i, f in enumerate(frames):
            d = run / f["_dir"]
            x0, y0 = (i % cols) * cw, (i // cols) * (ch + bar)
            try:
                if kind == "image":
                    p = next(d.glob(f"frame_{f['_local']:03d}_image.*")); im = Image.open(p).convert("RGB")
                else:
                    z = read_exr(d / f"frame_{f['_local']:03d}_depth.exr"); ok = np.isfinite(z) & (z > 0)
                    lo, hi = np.percentile(z[ok], [1, 99]) if ok.any() else (0, 1)
                    g = np.where(ok, 255 * (1 - np.clip((z - lo) / max(hi - lo, 1e-6), 0, 1)), 0).astype(np.uint8)
                    im = Image.fromarray(np.stack([g, g, np.where(ok, g, 90).astype(np.uint8)], axis=2))
                sheet.paste(im.resize((cw, ch), Image.LANCZOS), (x0, y0))
            except (StopIteration, FileNotFoundError) as ex:
                dr.text((x0 + 10, y0 + 10), f"missing file for frame {i}", fill=(255, 80, 80))
            v = by_index.get(i)
            if i == 0:
                t1, t2 = "0  SOURCE PICTURE (posed)", f"hfov {plan['hfovDeg']} deg, median depth {plan['medianDepth']}"
            elif v:
                o = v["offsetRightUpForward"]
                t1 = f"{i}  {v['name']}  stage {v['stage']}  {'inside limit' if v['withinSinglePictureLimit'] else 'INVENTED (beyond limit)'}"
                t2 = f"turn right {v['yawRightDeg']:+.0f}, tilt {v['pitchUpDeg']:+.0f} deg; move right {o[0]:+.2f} up {o[1]:+.2f} fwd {o[2]:+.2f} ({v['moveOverMedianDepth']:.2f} of depth)"
            else:
                t1, t2 = f"{i}  (not in plan)", ""
            dr.text((x0 + 6, y0 + ch + 3), t1, fill=(255, 255, 255), font=f1); dr.text((x0 + 6, y0 + ch + 24), t2, fill=(200, 200, 200), font=f2)
        out = run / ("sheet.jpg" if kind == "image" else "sheet_depth.jpg")
        sheet.save(out, "JPEG", quality=92); print(f"wrote {out} ({sheet.size[0]}x{sheet.size[1]}, {len(frames)} frames)")
    print("HUMAN CHECK: compare neighbouring views on the sheet; list the frame numbers to keep for the splat step.")


# ------------------------------------------------------------------ f. splats
def cmd_splat(a, draft):
    run = pathlib.Path(a.run); frames = all_frames(run)
    keep = [int(x) for x in a.keep.split(",")]
    bad = [i for i in keep if not 0 <= i < len(frames)]
    if bad:
        sys.exit(f"frame numbers {bad} do not exist (have 0 to {len(frames) - 1})")
    body = {"posedFrames": [rgbd_frame(frames[i]) for i in keep]}
    if a.prompt:
        body["prompt"] = a.prompt
    if draft:
        body["refine"] = False  # documented in the guide, absent from the published schema: see README "The draft flag"
    check("posedImages2Splats", body, allow_refine=draft)
    name = "04_splat_draft" if draft else "05_splat_refined"
    jsave(run / f"{name}.request.json", body); jsave(run / f"{name}.frames.json", {"keptFrameNumbers": keep})
    if draft:
        print("submit with: --allow-undocumented-refine   (if the API answers 422 for 'refine': STOP, no automatic refined run)")
    else:
        print("submit with: --confirm-cost 5.00")


# ------------------------------------------------------------------ g. mesh
def cmd_mesh(a):
    run = pathlib.Path(a.run); op = jload(a.splat_op); resp = op["response"]
    if resp.get("draftSplat"):
        sp = resp["draftSplat"]
    else:
        counts = sorted(resp["refinedSplats"], key=int)
        sp = resp["refinedSplats"][a.count or counts[-1]]
    body = {"splatAsset": asset_ref(sp)}
    check("splats2Mesh", body); jsave(run / "06_mesh.request.json", body)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    def p(name, fn, **kw):
        s = sub.add_parser(name); s.add_argument("--run", required=True); s.set_defaults(fn=fn, **kw); return s

    p("prepare-picture", cmd_prepare).add_argument("--picture", required=True)
    p("pose", cmd_pose).add_argument("--image-url")
    p("plan-views", cmd_plan).add_argument("--median-depth", type=float)
    s = p("generate", cmd_generate); s.add_argument("--stage", choices=["A", "B", "all"], required=True); s.add_argument("--context")
    s.add_argument("--prompt"); s.add_argument("--no-enhance", action="store_true"); s.add_argument("--seed", type=int, default=42)
    s = p("sheet", cmd_sheet); s.add_argument("--cols", type=int, default=4); s.add_argument("--depth", action="store_true")
    for nm, dr in (("splat-draft", True), ("splat-refined", False)):
        s = p(nm, lambda a, dr=dr: cmd_splat(a, dr)); s.add_argument("--keep", required=True); s.add_argument("--prompt")
    s = p("mesh", cmd_mesh); s.add_argument("--splat-op", required=True); s.add_argument("--count")
    a = ap.parse_args(); a.fn(a)


if __name__ == "__main__":
    main()
