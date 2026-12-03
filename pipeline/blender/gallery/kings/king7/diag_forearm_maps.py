"""King 7: which gold faces carry dark texels in a bake's maps, and what else lies on their texels. A measure, no picture.

Run on a build's .blend with that build's baked maps:
  blender -b <king7.blend> --python diag_forearm_maps.py -- <albedo.png> <orm.png> <normal.png> <out.json>

The unwrap is made again as bake_king7.py makes it (the same call, the same mesh), so it is the bake's own layout.
"""
import json
import math
import sys

import bpy
import numpy as np
from mathutils import Vector

H = 3.5


def main():
    alb_p, orm_p, nor_p, out_path = sys.argv[sys.argv.index("--") + 1:][:4]
    obj = bpy.data.objects["king7"]
    me = obj.data
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
    me.uv_layers.active = uv
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    def load(p):
        img = bpy.data.images.load(p)
        w, h = img.size
        a = np.empty(w * h * 4, dtype=np.float32)
        img.pixels.foreach_get(a)
        return a.reshape(h, w, 4)
    alb, orm, nor = load(alb_p), load(orm_p), load(nor_p)
    bpy.data.images[-1].colorspace_settings.name = "Non-Color"
    nz = nor[..., 2] * 2.0 - 1.0  # the tangent normal's part along the face's own normal
    res = alb.shape[0]
    names = [s.material.name for s in obj.material_slots]
    gold = names.index("king7_gold")
    base = Vector(obj["king7_base_blender"])
    me.calc_loop_triangles()
    uvd = me.uv_layers["UVMap"].data
    vs = np.array([(obj.matrix_world @ v.co)[:] for v in me.vertices])
    T = me.loop_triangles
    tri_uv = np.array([[uvd[l].uv[:] for l in t.loops] for t in T])
    tri_v = np.array([t.vertices[:] for t in T])
    tri_mat = np.array([t.material_index for t in T])
    tri_n = np.array([(obj.matrix_world.to_3x3() @ t.normal)[:] for t in T])
    cen = vs[tri_v].mean(axis=1)
    area = np.array([t.area for t in T])
    # id buffers: the first and the last triangle that cover each texel's centre
    first = -np.ones((res, res), dtype=np.int32)
    last = -np.ones((res, res), dtype=np.int32)
    cnt = np.zeros((res, res), dtype=np.uint8)
    p = tri_uv * res
    for i, (a, b, c) in enumerate(p):
        x0, x1 = max(0, int(math.floor(min(a[0], b[0], c[0])))), min(res, int(math.ceil(max(a[0], b[0], c[0]))))
        y0, y1 = max(0, int(math.floor(min(a[1], b[1], c[1])))), min(res, int(math.ceil(max(a[1], b[1], c[1]))))
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if x1 <= x0 or y1 <= y0 or abs(d) < 1e-12:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        w1 = ((xs - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (ys - a[1])) / d
        w2 = ((b[0] - a[0]) * (ys - a[1]) - (xs - a[0]) * (b[1] - a[1])) / d
        ins = (w1 > 1e-4) & (w2 > 1e-4) & (w1 + w2 < 1 - 1e-4)
        sub_f = first[y0:y1, x0:x1]
        sub_f[ins & (sub_f < 0)] = i
        last[y0:y1, x0:x1][ins] = i
        cnt[y0:y1, x0:x1] += ins.astype(np.uint8)
    lum = 0.2126 * alb[..., 0] + 0.7152 * alb[..., 1] + 0.0722 * alb[..., 2]
    covered = cnt > 0
    gold_tex = covered & (tri_mat[np.maximum(first, 0)] == gold) & (tri_mat[np.maximum(last, 0)] == gold)
    dark = gold_tex & ((lum < 0.35) | (orm[..., 2] < 0.5))  # a gold face's texel that is dark or is not metal
    out = {"res": res, "gold_texels": int(gold_tex.sum()), "gold_texels_dark_or_not_metal": int(dark.sum()),
           "of_them_under_two_or_more_faces": int((dark & (cnt > 1)).sum()), "texels_two_or_more_faces": int((cnt > 1).sum())}

    def where(ids):
        ids = np.unique(ids[ids >= 0])
        if not len(ids):
            return None
        c = cen[ids]
        f = lambda a: [round(float(a.min()), 3), round(float(a.max()), 3)]
        return {"triangles": int(len(ids)), "area_cm2": round(float(area[ids].sum()) * 1e4, 1),
                "across_frac_H": f((c[:, 1] - base.y) / H), "height_frac_H": f((c[:, 2] - base.z) / H), "depth_frac_H": f((c[:, 0] - base.x) / H),
                "normal_x_mean": round(float(tri_n[ids][:, 0].mean()), 3)}
    out["faces_with_dark_gold_texels"] = where(np.concatenate([first[dark], last[dark]]))
    ov = cnt > 1
    out["faces_under_shared_texels"] = where(np.concatenate([first[ov], last[ov]]))
    # the shared texels in the band of the forearms: which faces meet there
    band = lambda ids: (cen[ids][:, 2] - base.z) / H
    f_ids, l_ids = first[ov], last[ov]
    zf, zl = band(f_ids), band(l_ids)
    arm = ((zf > 0.52) & (zf < 0.70)) | ((zl > 0.52) & (zl < 0.70))
    out["shared_texels_with_a_face_at_0.52_to_0.70_H"] = int(arm.sum())
    out["their_first_faces"] = where(f_ids[arm])
    out["their_last_faces"] = where(l_ids[arm])
    # the pairs of faces that share a texel: their slots, whether they hang together in the mesh, how far apart they lie
    comp = -np.ones(len(me.vertices), dtype=np.int64)
    adj = [[] for _ in me.vertices]
    for e in me.edges:
        adj[e.vertices[0]].append(e.vertices[1])
        adj[e.vertices[1]].append(e.vertices[0])
    n_comp = 0
    for v0 in range(len(me.vertices)):
        if comp[v0] >= 0:
            continue
        stack = [v0]
        comp[v0] = n_comp
        while stack:
            v = stack.pop()
            for u in adj[v]:
                if comp[u] < 0:
                    comp[u] = n_comp
                    stack.append(u)
        n_comp += 1
    tri_comp = comp[tri_v[:, 0]]
    prs = np.unique(np.stack([f_ids, l_ids], axis=1), axis=0)
    prs = prs[prs[:, 0] != prs[:, 1]]
    A, Bq = prs[:, 0], prs[:, 1]
    dist = np.linalg.norm(cen[A] - cen[Bq], axis=1)
    out["pairs"] = {"pairs": int(len(prs)), "mesh_parts": int(n_comp),
                    "slots": {f"{names[i]}+{names[j]}": int(((tri_mat[A] == i) & (tri_mat[Bq] == j)).sum()) for i in range(len(names)) for j in range(len(names)) if ((tri_mat[A] == i) & (tri_mat[Bq] == j)).any()},
                    "same_mesh_part": int((tri_comp[A] == tri_comp[Bq]).sum()),
                    "distance_m_median_max": [round(float(np.median(dist)), 3), round(float(dist.max()), 3)] if len(prs) else None,
                    "normals_dot_median": round(float(np.median((tri_n[A] * tri_n[Bq]).sum(axis=1))), 3) if len(prs) else None,
                    "opposite_sides_of_the_mid_line": int((np.sign(cen[A][:, 1] - base.y) != np.sign(cen[Bq][:, 1] - base.y)).sum())}
    # what the maps hold on the shared texels of faces that look at the aisle, against the other gold texels of the same band
    zt = (cen[np.maximum(first, 0)][..., 2] - base.z) / H
    front = tri_n[np.maximum(first, 0)][..., 0] < -0.3
    in_band = covered & (tri_mat[np.maximum(first, 0)] == gold) & (zt > 0.54) & (zt < 0.66) & front
    for nm, sel in (("shared", in_band & ov), ("not_shared", in_band & ~ov)):
        if sel.any():
            out["band_front_gold_" + nm] = {"texels": int(sel.sum()), "albedo_lum_linear_mean": round(float(lum[sel].mean()), 3), "albedo_lum_p05": round(float(np.percentile(lum[sel], 5)), 3),
                                            "ao_mean": round(float(orm[..., 0][sel].mean()), 3), "ao_p05": round(float(np.percentile(orm[..., 0][sel], 5)), 3),
                                            "rough_mean": round(float(orm[..., 1][sel].mean()), 3), "metal_mean": round(float(orm[..., 2][sel].mean()), 3), "metal_p05": round(float(np.percentile(orm[..., 2][sel], 5)), 3),
                                            "normal_z_mean": round(float(nz[sel].mean()), 3), "share_with_normal_z_under_0.85": round(float((nz[sel] < 0.85).mean()), 3)}
    # what the aisle sees: rays from the front through the band of the forearms; the first surface, and what the maps hold at that point
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import barycentric_transform
    tree = BVHTree.FromPolygons([Vector(v) for v in vs], [tuple(t) for t in tri_v])
    x0 = float(vs[:, 0].min()) - 0.5
    step = 0.004
    rows = []
    for z in np.arange(base.z + 0.52 * H, base.z + 0.70 * H, step):
        for y in np.arange(base.y - 0.16 * H, base.y + 0.16 * H, step):
            loc, _, idx, _ = tree.ray_cast(Vector((x0, y, z)), Vector((1, 0, 0)))
            if loc is None:
                continue
            a3, b3, c3 = (Vector(vs[k]) for k in tri_v[idx])
            ua, ub, uc = (Vector((u[0], u[1], 0.0)) for u in tri_uv[idx])
            uvp = barycentric_transform(loc, a3, b3, c3, ua, ub, uc)
            px, py = min(res - 1, max(0, int(uvp.x * res))), min(res - 1, max(0, int(uvp.y * res)))
            rows.append(((y - base.y) / H, (z - base.z) / H, tri_mat[idx], lum[py, px], orm[py, px, 0], orm[py, px, 2], cnt[py, px] > 1, first[py, px] == idx or last[py, px] == idx))
    R = np.array(rows, dtype=np.float64)
    gd = R[:, 2] == gold
    seen = {"rays": int(len(R)), "first_surface_gold": int(gd.sum())}
    for nm, sel in (("gold_albedo_lum_under_0.4", gd & (R[:, 3] < 0.4)), ("gold_ao_under_0.3", gd & (R[:, 4] < 0.3)), ("gold_metal_under_0.5", gd & (R[:, 5] < 0.5)), ("gold_on_shared_texels", gd & (R[:, 6] > 0))):
        q = R[sel]
        seen[nm] = {"rays": int(sel.sum()), "area_cm2": round(float(sel.sum()) * step * step * 1e4, 1), "of_them_on_shared_texels": int((q[:, 6] > 0).sum())}
        if len(q):
            seen[nm]["across_frac_H"] = [round(float(q[:, 0].min()), 3), round(float(q[:, 0].max()), 3)]
            seen[nm]["height_frac_H"] = [round(float(q[:, 1].min()), 3), round(float(q[:, 1].max()), 3)]
            seen[nm]["across_abs_median"] = round(float(np.median(np.abs(q[:, 0]))), 3)
    sh = gd & (R[:, 6] > 0)
    ns = gd & (R[:, 6] == 0)
    for nm, sel in (("gold_shared", sh), ("gold_not_shared", ns)):
        if sel.any():
            seen[nm + "_means"] = {"albedo_lum": round(float(R[sel, 3].mean()), 3), "ao": round(float(R[sel, 4].mean()), 3), "metal": round(float(R[sel, 5].mean()), 3)}
    out["seen_from_the_aisle_0.52_to_0.70_H"] = seen
    json.dump(out, open(out_path, "w"), indent=1)
    print("[king7 diag maps]", json.dumps(out))


main()
