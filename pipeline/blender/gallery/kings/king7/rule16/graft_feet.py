# Take 2b: the bare feet of main's King 7 (commit be055ee7's, as in take 1) set under the rebuilt robe in place of the sheet's foot block.
import bpy, bmesh, json, sys
import numpy as np
sys.path.insert(0, "/home/user/workspace/dte/out/work/king7_r16")
import glbio
H = 3.5
SHEET = json.load(open("/home/user/workspace/dte/out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7/sheet_measure.json"))
HEMZ = SHEET["heights_frac_H"]["hem"] * H
j, a = glbio.load("/home/user/workspace/dte/out/work/king7_r16/t1.glb")
pr = j["meshes"][0]["primitives"][0]
P = a[pr["attributes"]["POSITION"]].astype(np.float64)
I = a[pr["indices"]].reshape(-1, 3)
L = np.stack([P[:, 0], -P[:, 2], P[:, 1] + 2.8], 1)
key = np.round(L, 5)
uq, inv = np.unique(key, axis=0, return_inverse=True)
inv = inv.reshape(-1)
T = inv[I]
par = np.arange(len(uq))
def find(x):
    while par[x] != x:
        par[x] = par[par[x]]
        x = par[x]
    return x
for t in T:
    r0, r1, r2 = find(t[0]), find(t[1]), find(t[2])
    par[r1] = r0
    par[r2] = r0
root = np.array([find(i) for i in range(len(uq))])
feet = []
for r in np.unique(root):
    m = root == r
    if 700 <= m.sum() <= 1600 and uq[m][:, 2].max() < 0.45 and uq[m][:, 2].min() < 0.02:
        feet.append(r)
        print("[graft] foot", int(m.sum()), uq[m].min(0), uq[m].max(0))
assert len(feet) == 2, len(feet)
obj = bpy.data.objects["king7"]
me = obj.data
gi = [i for i, m in enumerate(me.materials) if m and m.name.startswith("king7_gold")][0]
bm = bmesh.new()
bm.from_mesh(me)
zs = [v.co.z for v in bm.verts]
print("[graft] mesh z", min(zs), max(zs), "hem", HEMZ)
xs = [v.co.x for v in bm.verts]; ys = [v.co.y for v in bm.verts]; print("[graft] mesh x", min(xs), max(xs), "y", min(ys), max(ys))
dele = [f for f in bm.faces if all(v.co.z < -2.8 + HEMZ + 0.003 for v in f.verts)]
print("[graft] block faces deleted", len(dele))
bmesh.ops.delete(bm, geom=dele, context="FACES")
top = max(uq[root == r][:, 2].max() for r in feet)
sz = (HEMZ + 0.035) / top
new = {}
for r in feet:
    for i in np.nonzero(root == r)[0]:
        x, y, z = uq[i]
        new[int(i)] = bm.verts.new((x, y, -2.8 + z * sz))
nf = 0
for t in T:
    if root[t[0]] in feet and len({int(t[0]), int(t[1]), int(t[2])}) == 3:
        try:
            f = bm.faces.new((new[int(t[0])], new[int(t[1])], new[int(t[2])]))
            f.material_index = gi
            f.smooth = True
            nf += 1
        except ValueError:
            pass
bm.normal_update()
bm.to_mesh(me)
bm.free()
me.update()
print("[graft] feet faces added", nf, "stretch", sz, "z now", min(v.co.z for v in me.vertices))
bpy.ops.wm.save_mainfile()
