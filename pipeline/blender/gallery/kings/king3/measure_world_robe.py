"""King 3: the robe's colour as it reads in the hall, by code (the lead's mail of Dec 3, 2026, 13:13 MST, point 1).

  python3 pipeline/blender/gallery/kings/king3/measure_world_robe.py <world close still> [<another still> ...]

No picture is marked. The model's vertices whose albedo texel is the robe's turquoise field (within FIELD_TOL of the sheet's
field colour) are placed in the world as the loader places him (the layout's box, turned to the aisle, the ruled lean) and
projected through the camera of the view `gallery.king3.close` (src/core/engine.ts). A vertex counts where it faces the
camera and no other vertex of the king lies before it in its 8 px cell. The still's pixels at those points (3 by 3 each)
give the median colour. The cobweb, the air and the fire's light are in that colour: it is what the eye meets there.
Nothing is changed by this script; it writes world_robe.json beside itself.
"""
import colorsys, json, math, os, struct, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
ASSET = os.path.join(REPO, "public", "assets", "gallery", "kings", "king3")
EYE, AT, VFOV = np.array([1.9, -1.85, -81.9]), np.array([-3.85, -1.35, -81.9]), 44.0
SHEET_FIELD = np.array([55.0, 110.0, 110.0])
FIELD_TOL = 40.0
CT = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def glb(path):
    d = open(path, "rb").read(); jl = struct.unpack("<I", d[12:16])[0]; j = json.loads(d[20:20 + jl]); b = d[20 + jl + 8:]
    def acc(i):
        a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]; dt = np.dtype(CT[a["componentType"]]); n = NC[a["type"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0); st = bv.get("byteStride", dt.itemsize * n)
        raw = np.frombuffer(b[off:off + st * (a["count"] - 1) + dt.itemsize * n], dtype=np.uint8)
        if st == dt.itemsize * n:
            return raw.view(dt).reshape(a["count"], n).astype(np.float64)
        rows = np.lib.stride_tricks.as_strided(raw, shape=(a["count"], dt.itemsize * n), strides=(st, 1))
        return np.ascontiguousarray(rows).view(dt).reshape(a["count"], n).astype(np.float64)
    P, N, U = [], [], []
    for m in j["meshes"]:
        for pr in m["primitives"]:
            at = pr["attributes"]
            P.append(acc(at["POSITION"])); N.append(acc(at["NORMAL"])); U.append(acc(at["TEXCOORD_0"]))
    return np.concatenate(P), np.concatenate(N), np.concatenate(U)


def main():
    lc = json.load(open(os.path.join(HERE, "lean_contact.json")))["contact"]
    tilt, offset = float(lc["tilt_z_deg"]), np.array(lc["offset_m"], np.float64)
    loc, nor, uv = glb(os.path.join(ASSET, "king3.glb"))
    alb = np.asarray(Image.open(os.path.join(ASSET, "maps", "king3_albedo.png")).convert("RGB"), np.float64)
    S = alb.shape[0]
    tex = alb[np.clip((uv[:, 1] * S).astype(int), 0, S - 1), np.clip((uv[:, 0] * S).astype(int), 0, S - 1)]
    field = np.linalg.norm(tex - SHEET_FIELD, axis=1) < FIELD_TOL
    f, t = math.pi / 2, math.radians(tilt)
    ry = np.array([[math.cos(f), 0, math.sin(f)], [0, 1, 0], [-math.sin(f), 0, math.cos(f)]])
    rz = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
    R = ry @ rz
    Wd = loc @ R.T + np.array([-3.85, -2.80, -82.4]) + offset
    Wn = nor @ R.T
    fw = (AT - EYE) / np.linalg.norm(AT - EYE); rt = np.cross(fw, [0.0, 1.0, 0.0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    out = {"view": "gallery.king3.close", "sheet_field_srgb": SHEET_FIELD.tolist(), "albedo_field_srgb_median": np.median(tex[field], axis=0).round(0).tolist(),
           "field_vertices": int(field.sum()), "stills": {}}
    for path in sys.argv[1:]:
        im = np.asarray(Image.open(path).convert("RGB"), np.float64); hh, ww = im.shape[:2]
        rel = Wd - EYE; z = rel @ fw; fl = (hh / 2) / math.tan(math.radians(VFOV) / 2)
        px = ww / 2 + (rel @ rt) / z * fl; py = hh / 2 - (rel @ up) / z * fl
        ok = (z > 0.1) & (px >= 2) & (px < ww - 2) & (py >= 2) & (py < hh - 2)
        cell = (np.clip(py, 0, hh - 1).astype(int) // 8) * 4096 + np.clip(px, 0, ww - 1).astype(int) // 8
        near = {}
        for c, zz in zip(cell[ok], z[ok]):
            if zz < near.get(c, 1e9):
                near[c] = zz
        first = np.array([near.get(c, 1e9) for c in cell])
        facing = np.einsum("ij,ij->i", Wn, EYE - Wd) / np.linalg.norm(EYE - Wd, axis=1) > 0.35
        use = ok & field & facing & (z <= first + 0.04)
        xi, yi = px[use].astype(int), py[use].astype(int)
        samp = np.stack([im[yi + dy, xi + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)]).mean(axis=0)
        med = np.median(samp, axis=0)
        hsv = colorsys.rgb_to_hsv(*(med / 255.0))
        out["stills"][os.path.relpath(os.path.abspath(path), REPO)] = {"points": int(use.sum()), "median_srgb": med.round(0).tolist(), "hue_deg": round(float(hsv[0]) * 360.0, 1),
                                                                      "saturation": round(float(hsv[1]), 3), "blue_over_green": round(float(med[2] / max(1.0, med[1])), 3)}
        print(os.path.basename(path), out["stills"][os.path.relpath(os.path.abspath(path), REPO)])
    hs = colorsys.rgb_to_hsv(*(SHEET_FIELD / 255.0))
    out["sheet_field_hue_deg"] = round(hs[0] * 360.0, 1); out["sheet_field_blue_over_green"] = 1.0
    with open(os.path.join(HERE, "world_robe.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, indent=2); fh.write("\n")


if __name__ == "__main__":
    main()
