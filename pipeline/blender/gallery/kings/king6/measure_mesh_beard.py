"""King 6: the beard's outline on the mesh, beside the sheet's (measure_beard.py, beard_table.json).

  .tools/blender-4.5.17-linux-x64/blender --background out/work/king6/king6.blend --python pipeline/blender/gallery/kings/king6/measure_mesh_beard.py

At each height the beard's edges are cut by a level plane; the half width is the furthest cut from the figure's middle
line, seen from the front. Writes beard_built.json: height, sheet's half width (the mean of its two sides), mesh's.
"""
import json, os
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
PARTS = ["other", "head", "fist", "lowerarm", "upperarm", "robe", "cap", "tower", "beard", "staff", "rope", "cuff", "uraeus", "moustache"]
o = bpy.data.objects["king6"]
me = o.data
pf = me.attributes["partf"].data
b = o["base_bl"]
H = 3.5
is_beard = [int(round(pf[i].value)) == PARTS.index("beard") for i in range(len(me.vertices))]
co = [((v.co.y - b[1]) / H, (v.co.z - b[2]) / H) for v in me.vertices]      # across (the figure faces +x), height
sheet = json.load(open(os.path.join(HERE, "beard_table.json")))
rows = []
zs_all = [co[i][1] for i in range(len(co)) if is_beard[i]]
for r in sheet["rows"]:
    z = r["z"]
    if not (0.708 <= z <= 0.776):
        continue
    half = 0.0
    for e in me.edges:
        i, j = e.vertices
        if not (is_beard[i] and is_beard[j]):
            continue
        (y0, z0), (y1, z1) = co[i], co[j]
        if (z0 - z) * (z1 - z) <= 0 and z0 != z1:
            t = (z - z0) / (z1 - z0)
            half = max(half, abs(y0 + (y1 - y0) * t))
    so = [v for v in (r["left_outer"], r["right_outer"]) if v is not None]
    rows.append({"z": z, "sheet_half_left": r["left_outer"], "sheet_half_right": r["right_outer"],
                 "sheet_half_mean": round(sum(so) / len(so), 4) if so else None, "mesh_half": round(half, 4)})
out = {"beard_bottom_mesh": round(min(zs_all), 4), "beard_top_mesh": round(max(zs_all), 4), "rows": rows}
json.dump(out, open(os.path.join(HERE, "beard_built.json"), "w"), indent=1)
print("[king6] beard on the mesh: bottom", out["beard_bottom_mesh"], "top", out["beard_top_mesh"])
for r in rows:
    print("[king6] beard", r)
