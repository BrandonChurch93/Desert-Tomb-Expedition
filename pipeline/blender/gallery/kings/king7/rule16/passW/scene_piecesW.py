"""pass W (diagnostic only; reads the U18 starting scene, saves nothing, makes no picture): what the separate small pieces at the
eyes are in the scene. The scene's figure has other vertex numbers than the shaped mesh (it is subdivided when shaped), so the
pieces are found by place: every connected piece of the figure whose middle lies at the eye's height (0.862 to 0.905 of the
figure's height) is listed with its size, its extent, the material slots of its polygons and its polygon numbers.
usage: rgate.sh blender -b out/work/king7_U/king7_U18.blend --python scene_piecesW.py"""
import bpy
from collections import Counter, deque
o = bpy.data.objects["king7"]; me = o.data
print("SCENE king7: vertices", len(me.vertices), "edges", len(me.edges), "polygons", len(me.polygons), "| modifiers", [(m.type, m.name) for m in o.modifiers], "| shape keys", (len(me.shape_keys.key_blocks) if me.shape_keys else 0), "| vertex groups", len(o.vertex_groups))
slots = [s.material.name if s.material else None for s in o.material_slots]; print("SCENE material slots", list(enumerate(slots)))
ws = [o.matrix_world @ v.co for v in me.vertices]; z0 = min(p.z for p in ws); H = max(p.z for p in ws) - z0
adj = [[] for _ in me.vertices]
for e in me.edges:
    a, b = e.vertices; adj[a].append(b); adj[b].append(a)
lab = [-1] * len(me.vertices); comps = []
for s in range(len(me.vertices)):
    if lab[s] >= 0: continue
    k = len(comps); lab[s] = k; dq = deque([s]); vs = [s]
    while dq:
        x = dq.popleft()
        for y in adj[x]:
            if lab[y] < 0: lab[y] = k; dq.append(y); vs.append(y)
    comps.append(vs)
pm = [Counter() for _ in comps]; pr = [[10 ** 9, -1] for _ in comps]
for p in me.polygons:
    k = lab[p.vertices[0]]; pm[k][p.material_index] += 1; pr[k][0] = min(pr[k][0], p.index); pr[k][1] = max(pr[k][1], p.index)
print("SCENE connected pieces", len(comps), "| figure height", round(H, 4))
for k, vs in enumerate(comps):
    zs = [(ws[i].z - z0) / H for i in vs]; ys = [ws[i].y for i in vs]; xs = [ws[i].x for i in vs]
    zm = 0.5 * (min(zs) + max(zs))
    if 0.862 < zm < 0.905 or len(vs) > 5000:
        print("PIECE", k, ": vertices", len(vs), "(numbers", min(vs), "to", max(vs), ") polygons", sum(pm[k].values()), "(numbers", pr[k][0], "to", pr[k][1], ") | height", round(min(zs), 4), "to", round(max(zs), 4), "H | side to side", round((max(ys) - min(ys)) * 1000), "mm at y", round(0.5 * (min(ys) + max(ys)), 4), "| front to back", round((max(xs) - min(xs)) * 1000), "mm | material slots", {(m, slots[m] if m < len(slots) else "no slot"): c for m, c in pm[k].items()})
