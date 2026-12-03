"""King 2: why does the cheek show patches in the world's close view? Measures, by code, on the baked mesh:
the texels a face of the head gets in each UV set, the islands, and the step of the baked values across mesh edges
that are seams of the UV set against edges that are not (fire layers on UVLightmap; ambient occlusion on UVMap).

  .tools/blender-4.5.17-linux-x64/blender --background out/work/k2/king2_baked.blend --python pipeline/blender/gallery/kings/king2/check_cheek.py
Writes pipeline/blender/gallery/kings/king2/cheek_check.json. Opens no picture for the eye.
"""
import json, os, sys
import bpy, bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(os.path.dirname(HERE)))
from common import REPO_ROOT  # noqa: E402
PUB = os.path.join(REPO_ROOT, "public", "assets", "gallery", "kings", "king2")


def load(path):
    img = bpy.data.images.load(path, check_existing=False)
    img.colorspace_settings.name = "Non-Color"
    w, h = img.size
    a = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return np.flipud(a.reshape(h, w, 4))      # top row first, as the file


def bilinear(a, u, v):
    h, w = a.shape[:2]
    x = u * w - 0.5; y = (1.0 - v) * h - 0.5
    x0 = int(np.floor(x)); y0 = int(np.floor(y)); fx = x - x0; fy = y - y0
    def px(xx, yy):
        return a[min(max(yy, 0), h - 1), min(max(xx, 0), w - 1)]
    return (px(x0, y0) * (1 - fx) + px(x0 + 1, y0) * fx) * (1 - fy) + (px(x0, y0 + 1) * (1 - fx) + px(x0 + 1, y0 + 1) * fx) * fy


def main():
    ob = bpy.data.objects["king_right2"]
    me = ob.data
    zs = [v.co.z for v in me.vertices]
    z0, H = min(zs), max(zs) - min(zs)
    bm = bmesh.new(); bm.from_mesh(me)
    part = bm.faces.layers.int.get("k2_part")
    layers = []
    for fid in ("right2", "right3"):
        meta = json.load(open(os.path.join(PUB, "king2_fire_%s.json" % fid)))
        t = load(os.path.join(PUB, "king2_fire_%s.png" % fid))
        layers.append(t[..., :3] * (t[..., 3:4] ** 4) * meta["range"])
    light = (layers[0] + layers[1]).max(axis=-1)
    ao = load(os.path.join(PUB, "king2_orm.png"))[..., 0]
    out = {"H_m": H}
    # the face: body faces between the beard's top and the cap's edge
    head = [f for f in bm.faces if (part is None or f[part] == 1) and 0.86 < (f.calc_center_median().z - z0) / (H / 1.0) * (1.0 if True else 1) < 0.925]
    out["head_faces"] = len(head)
    hs = set(head)
    for name, tex, res in (("UVLightmap", light, light.shape[0]), ("UVMap", ao, ao.shape[0])):
        uvl = bm.loops.layers.uv[name]
        areas = []
        for f in head:
            p = [l[uvl].uv for l in f.loops]
            a = 0.0
            for i in range(1, len(p) - 1):
                a += abs((p[i].x - p[0].x) * (p[i + 1].y - p[0].y) - (p[i + 1].x - p[0].x) * (p[i].y - p[0].y)) / 2
            areas.append(a * res * res)
        areas = np.array(areas)
        world = np.array([f.calc_area() for f in head])
        dens = np.sqrt(areas / np.maximum(world, 1e-12))          # texels per metre
        seam, inner = [], []
        n_seam = n_inner = 0
        for e in bm.edges:
            fs = [f for f in e.link_faces if f in hs]
            if len(fs) != 2:
                continue
            side = []
            for f in fs:
                ls = {l.vert.index: l[uvl].uv.copy() for l in f.loops}
                a, b = ls[e.verts[0].index], ls[e.verts[1].index]
                c = sum((l[uvl].uv for l in f.loops), a * 0) / len(f.loops)
                mid = (a + b) / 2
                d = c - mid
                if d.length < 1e-9:
                    side = []; break
                p = mid + d.normalized() * min(1.5 / res, d.length)      # 1.5 texels inside the face
                side.append((a, b, float(bilinear(tex, p.x, p.y))))
            if len(side) != 2:
                continue
            is_seam = (side[0][0] - side[1][0]).length > 1e-5 or (side[0][1] - side[1][1]).length > 1e-5
            m = (side[0][2] + side[1][2]) / 2
            step = abs(side[0][2] - side[1][2]) / max(m, 1e-6)
            (seam if is_seam else inner).append(step)
        seam, inner = np.array(seam), np.array(inner)
        out[name] = {
            "resolution": res,
            "texels_per_face_median": float(np.median(areas)), "texels_per_face_p10": float(np.percentile(areas, 10)),
            "texels_per_metre_median": float(np.median(dens)),
            "faces_under_4_texels_fraction": float((areas < 4).mean()),
            "edges_seam": int(len(seam)), "edges_inner": int(len(inner)),
            "step_across_seam_median": float(np.median(seam)) if len(seam) else None,
            "step_across_seam_p90": float(np.percentile(seam, 90)) if len(seam) else None,
            "step_across_inner_median": float(np.median(inner)) if len(inner) else None,
            "step_across_inner_p90": float(np.percentile(inner, 90)) if len(inner) else None,
        }
    json.dump(out, open(os.path.join(HERE, "cheek_check.json"), "w"), indent=2)
    print("K2 cheek:", json.dumps(out))


main()
