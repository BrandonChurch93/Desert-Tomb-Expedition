#!/usr/bin/env python3
"""MADE-UP stand-in for the Atlas API, for dry runs only. Nothing here comes from a real Atlas answer.
Response shapes follow the published OpenAPI JSON and guides (see ../schemas/INDEX.json).

  python3 fixtures/mock_atlas.py [--port 8765] [--auth ok|401] [--refine accept|reject]

Then run the tool with ATLAS_BASE_URL=http://127.0.0.1:8765/api/v2 .
Behaviour: POST /tasks:<name> answers 201 with a running operation (same Idempotency-Key + same body replays it,
a different body gets 409); GET /operations/<id> answers 404 once, then running once, then done.
Made-up scene: a corridor 4 wide, 4 high, 14 long, camera 1.6 above the floor. Views are flat-shaded by wall.
"""
import argparse, base64, hashlib, io, json, math, pathlib, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import camera as C

ap = argparse.ArgumentParser(); ap.add_argument("--port", type=int, default=8765); ap.add_argument("--auth", default="ok"); ap.add_argument("--refine", default="accept")
ARGS = ap.parse_args()
HOST = f"http://127.0.0.1:{ARGS.port}"
SPZ = pathlib.Path(__file__).resolve().parent.parent.parent / "splat-software-render" / "splats" / "kitchen_500k.spz"
OPS, IDEM, FILES, CAMS = {}, {}, {}, {}
BOX = {"x": (-2.0, 2.0), "y": (0.0, 4.0), "z": (-12.0, 2.0)}
COL = {"x0": (170, 60, 50), "x1": (60, 150, 70), "y0": (120, 110, 100), "y1": (40, 40, 50), "z0": (60, 80, 170), "z1": (190, 170, 60)}
SRC_CAM = {"extrinsics": C.make_extrinsics([0.3, 1.6, 0.0], C.yaw_right_mat(8) @ C.pitch_up_mat(-3)),
           "intrinsics": {"fx": 812.4, "fy": 812.4, "cx": 640.0, "cy": 360.0, "width": 1280, "height": 720}}


def trace(cam):
    """Planar depth and wall id for every pixel of cam inside the corridor box."""
    k = cam["intrinsics"]; w, h = k["width"], k["height"]
    u, v = np.meshgrid(np.arange(w) + 0.5, np.arange(h) + 0.5)
    d_cam = np.stack([(u - k["cx"]) / k["fx"], -(v - k["cy"]) / k["fy"], -np.ones_like(u)], axis=-1)
    d = d_cam @ C.rot_rub(cam["extrinsics"]).T; o = np.array(cam["extrinsics"]["position"])
    best = np.full((h, w), np.inf); wall = np.zeros((h, w), dtype=np.int8); names = []
    for ai, ax in enumerate("xyz"):
        for si, lim in enumerate(BOX[ax]):
            with np.errstate(divide="ignore", invalid="ignore"):
                t = (lim - o[ai]) / d[..., ai]
            hit = (t > 1e-6) & (t < best); best = np.where(hit, t, best); wall = np.where(hit, len(names), wall); names.append(f"{ax}{si}")
    p = o + d * best[..., None]
    chk = ((np.floor(p[..., 0]) + np.floor(p[..., 1]) + np.floor(p[..., 2])) % 2) * 0.25 + 0.75
    rgb = np.zeros((h, w, 3)); [rgb.__setitem__(wall == i, COL[n]) for i, n in enumerate(names)]
    return best.astype(np.float32), np.clip(rgb * chk[..., None], 0, 255).astype(np.uint8)  # t is planar depth since d_cam z = -1


def exr_bytes(depth):
    import OpenEXR, tempfile, os
    fd, p = tempfile.mkstemp(suffix=".exr"); os.close(fd)
    OpenEXR.File({"compression": OpenEXR.ZIP_COMPRESSION, "type": OpenEXR.scanlineimage}, {"Z": depth.astype(np.float16)}).write(p)
    b = open(p, "rb").read(); os.unlink(p); return b


def img_bytes(arr, fmt="JPEG"):
    from PIL import Image
    b = io.BytesIO(); Image.fromarray(arr).save(b, fmt, quality=92); return b.getvalue()


def asset(kind, ext, maker):
    aid = f"asset_mock_{kind}_{len(FILES):04d}"; FILES[f"{aid}.{ext}"] = maker
    return {"assetId": aid, "url": f"{HOST}/files/{aid}.{ext}?sig=made-up"}


def rgbd(cam, image_bytes=None):
    def img():
        return image_bytes if image_bytes else img_bytes(trace(cam)[1])
    return {"imageAsset": asset("image", "jpg", img), "camera": cam,
            "depth": {"depthAsset": asset("depth", "exr", lambda: exr_bytes(trace(cam)[0])),
                      "confidenceAsset": asset("conf", "png", lambda: img_bytes(np.full((cam["intrinsics"]["height"], cam["intrinsics"]["width"]), 255, np.uint8), "PNG"))}}


def respond(task, body):
    if task == "images2PosedRGBD":
        frames = []
        for f in body["frames"]:
            a = f["imageAsset"]; raw = base64.b64decode(a["base64"].split(",")[-1]) if a.get("base64") else None
            fr = rgbd(json.loads(json.dumps(SRC_CAM)), raw); fr["maskAsset"] = None; fr["centroidWorld"] = [0.2, 0.0, -5.5]; frames.append(fr)
        return {"frames": frames, "poseRefinementAccepted": None}
    if task == "atlasGenerate":
        frames = []
        for cam in body["targetCameras"]:
            fr = rgbd(cam)
            if not body.get("returnDepth"):
                fr.pop("depth")
            frames.append(fr)
        return {"frames": frames, "promptUsed": "MADE-UP: a flat-shaded test corridor", "requestId": "request_mock"}
    if task == "posedImages2Splats":
        sp = asset("splat", "spz", lambda: SPZ.read_bytes())
        return {"refinedSplats": {}, "draftSplat": sp} if body.get("refine") is False else {"refinedSplats": {"500000": sp}}
    if task == "splats2Mesh":
        return {"mesh": asset("mesh", "glb", lambda: b"glTF\x02\x00\x00\x00made-up"), "colliderBoxes": None, "anchorPositions": None, "metadata": {}}
    return {}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, obj=None, raw=None, ctype="application/json"):
        data = raw if raw is not None else json.dumps(obj).encode()
        self.send_response(code); self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/v2/health":
            return self.send(200, {"status": "ok", "service": "MADE-UP mock"})
        if path.startswith("/files/"):
            if "expired=1" in self.path:
                return self.send(403, {"detail": "expired"})
            mk = FILES.get(path[7:])
            return self.send(200, raw=mk(), ctype="application/octet-stream") if mk else self.send(404, {"detail": "no such file"})
        if ARGS.auth == "401":
            return self.send(401, {"detail": "Missing API key"})
        if path == "/api/v2/operations":
            return self.send(200, {"operations": [], "nextPageToken": None})
        if path.startswith("/api/v2/operations/"):
            op = OPS.get(path.split("/")[-1])
            if not op:
                return self.send(404, {"detail": "not found"})
            op["_gets"] += 1
            if op["_gets"] == 1:
                return self.send(404, {"detail": "not readable yet"})
            if op["_gets"] >= 3 and not op["done"]:
                op["done"] = True; op["metadata"]["state"] = "SUCCEEDED"; op["response"] = respond(op["metadata"]["task"], op["_body"])
            return self.send(200, {k: v for k, v in op.items() if not k.startswith("_")})
        self.send(404, {"detail": "unknown route"})

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0); raw = self.rfile.read(n) if n else b""
        path = self.path.split("?")[0]
        if ARGS.auth == "401":
            return self.send(401, {"detail": "Missing API key"})
        if path.endswith(":createReadUrl"):
            aid = path.split("/")[-1].split(":")[0]; name = next((f for f in FILES if f.startswith(aid + ".")), None)
            if not name:
                return self.send(404, {"detail": "no such asset"})
            return self.send(200, {"readUrl": f"{HOST}/files/{name}?sig=fresh", "expiresAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() + 900))})
        if path.endswith(":cancel"):
            return self.send(200, {"id": path.split("/")[-1].split(":")[0], "done": False})
        if path.startswith("/api/v2/tasks:"):
            task = path.split(":")[1]
            try:
                body = json.loads(raw)
            except Exception:
                return self.send(422, {"detail": [{"type": "json_invalid", "loc": ["body"], "msg": "JSON decode error"}]})
            if task == "posedImages2Splats" and "refine" in body and ARGS.refine == "reject":
                return self.send(422, {"detail": [{"type": "extra_forbidden", "loc": ["body", "refine"], "msg": "Extra inputs are not permitted", "input": body["refine"]}]})
            key = self.headers.get("Idempotency-Key"); sha = hashlib.sha256(raw).hexdigest()
            if key and key in IDEM:
                old_sha, oid = IDEM[key]
                if old_sha != sha:
                    return self.send(409, {"detail": "Idempotency key reused with a different body"})
                return self.send(201, {k: v for k, v in OPS[oid].items() if not k.startswith("_")})
            oid = f"op_mock_{len(OPS) + 1:04d}"
            OPS[oid] = {"id": oid, "name": f"accounts/acct_mock/projects/project_mock/operations/{oid}", "ownerId": "acct_mock",
                        "metadata": {"task": task, "state": "RUNNING"}, "done": False, "response": None, "error": None,
                        "createdAtSecs": int(time.time()), "expiresAtSecs": int(time.time()) + 3600, "_gets": 0, "_body": body}
            if key:
                IDEM[key] = (sha, oid)
            return self.send(201, {k: v for k, v in OPS[oid].items() if not k.startswith("_")})
        self.send(404, {"detail": "unknown route"})


print(f"MADE-UP Atlas mock on {HOST} (auth={ARGS.auth}, refine={ARGS.refine})", flush=True)
ThreadingHTTPServer(("127.0.0.1", ARGS.port), H).serve_forever()
