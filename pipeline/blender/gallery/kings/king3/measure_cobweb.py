"""The hall's cobweb across King 3's face in the close view: its place, by measure (the lead's mail of Dec 3, 2026, 12:34 MST,
point 5), for the architecture's builder.

  python3 pipeline/blender/gallery/kings/king3/measure_cobweb.py

From the hall's own files (public/assets/gallery/architecture/placement.json and cobweb.glb) every cobweb is placed as the
loader places it (turned about y by turnYDeg, then moved to its position). From the camera of the view `gallery.king3.close`
a ray goes to each of the points of his face (lean_check.json, face_points_three; the lean is not changed), and to his
crown's top. A cobweb's sheet that such a ray crosses before it reaches him lies across his face in that view. The sheets
carry their threads in the albedo's alpha, so a crossing says the sheet lies there, not that a thread does.
Writes cobweb_place.json beside this file. No picture is made or opened.
"""
import json, math, os, struct
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
ARCH = os.path.join(REPO, "public", "assets", "gallery", "architecture")
CAMERA = np.array([1.9, -1.85, -81.9])          # src/core/engine.ts, the view gallery.king3.close


def glb_mesh(path):
    d = open(path, "rb").read(); jl = struct.unpack("<I", d[12:16])[0]; j = json.loads(d[20:20 + jl]); b = d[20 + jl + 8:]
    V = []; T = []; n0 = 0
    for m in j["meshes"]:
        for pr in m["primitives"]:
            a = j["accessors"][pr["attributes"]["POSITION"]]; bv = j["bufferViews"][a["bufferView"]]
            off = bv.get("byteOffset", 0) + a.get("byteOffset", 0); st = bv.get("byteStride", 12)
            v = np.frombuffer(b[off:off + st * a["count"]], dtype=np.uint8).reshape(a["count"], st)[:, :12].copy().view(np.float32).reshape(-1, 3)
            ia = j["accessors"][pr["indices"]]; ib = j["bufferViews"][ia["bufferView"]]
            dt = {5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[ia["componentType"]]
            io = ib.get("byteOffset", 0) + ia.get("byteOffset", 0)
            t = np.frombuffer(b[io:io + ia["count"] * np.dtype(dt).itemsize], dtype=dt).reshape(-1, 3).astype(np.int64)
            V.append(v.astype(np.float64)); T.append(t + n0); n0 += len(v)
    return np.concatenate(V), np.concatenate(T), [n.get("name") for n in j.get("nodes", [])]


def crossings(o, p, V, T):
    """Where the segment o -> p crosses the triangles: a list of (share of the way, point, triangle)."""
    d = p - o
    out = []
    for ti, (a, b, c) in enumerate(T):
        e1, e2 = V[b] - V[a], V[c] - V[a]
        h = np.cross(d, e2); det = e1.dot(h)
        if abs(det) < 1e-12:
            continue
        s = o - V[a]; u = s.dot(h) / det
        if u < 0 or u > 1:
            continue
        q = np.cross(s, e1); v = d.dot(q) / det
        if v < 0 or u + v > 1:
            continue
        t = e2.dot(q) / det
        if 0.0 < t < 0.999:
            out.append((float(t), o + d * t, ti))
    return out


def main():
    pl = json.load(open(os.path.join(ARCH, "placement.json")))
    V0, T, names = glb_mesh(os.path.join(ARCH, pl["parts"]["cobweb"]["glb"]))
    lc = json.load(open(os.path.join(HERE, "lean_check.json")))
    face = np.array(lc["face_points_three"], np.float64)
    crown = np.array(lc["crown_top_three"], np.float64)
    r3 = lambda a: [round(float(q), 4) for q in a]
    out = {"what": "the hall's cobwebs against King 3's face in the view gallery.king3.close; world axes of three.js, metres",
           "camera": r3(CAMERA), "face_points": len(face), "face_middle": r3(face.mean(axis=0)),
           "face_bounds": [r3(face.min(axis=0)), r3(face.max(axis=0))], "crown_top": r3(crown),
           "cobweb_file": "public/assets/gallery/architecture/" + pl["parts"]["cobweb"]["glb"], "cobweb_triangles": int(len(T)),
           "cobweb_bounds_in_its_own_file": [r3(V0.min(axis=0)), r3(V0.max(axis=0))], "cobwebs": []}
    for p in pl["placements"]:
        if p["part"] != "cobweb":
            continue
        a = math.radians(p["turnYDeg"]); ca, sa = math.cos(a), math.sin(a)
        R = np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]])
        V = V0 @ R.T + np.array(p["position"], np.float64)
        hits, tris = [], {}
        for q in face:
            cr = crossings(CAMERA, q, V, T)
            if cr:
                hits.append(min(cr)[1])
                for c_ in cr:
                    tris[c_[2]] = tris.get(c_[2], 0) + 1
        row = {"id": p["id"], "position": p["position"], "turnYDeg": p["turnYDeg"], "bounds": [r3(V.min(axis=0)), r3(V.max(axis=0))],
               "face_points_behind_a_sheet": len(hits), "crown_top_behind_a_sheet": bool(crossings(CAMERA, crown, V, T))}
        if hits:
            hp = np.array(hits)
            row["crossings_bounds"] = [r3(hp.min(axis=0)), r3(hp.max(axis=0))]
            row["crossings_middle"] = r3(hp.mean(axis=0))
            row["in_front_of_his_face_by_m"] = round(float(np.linalg.norm(face.mean(axis=0) - hp.mean(axis=0))), 3)
            row["sheets"] = []
            for ti, n in sorted(tris.items(), key=lambda kv: -kv[1])[:6]:
                tv = V[T[ti]]
                row["sheets"].append({"triangle": int(ti), "face_points_behind": n, "corners": [r3(c_) for c_ in tv],
                                      "corners_in_its_own_file": [r3(c_) for c_ in V0[T[ti]]]})
        # how near the cobweb's geometry comes to his face's middle
        row["nearest_vertex_to_face_middle_m"] = round(float(np.linalg.norm(V - face.mean(axis=0), axis=1).min()), 3)
        out["cobwebs"].append(row)
        if hits or row["nearest_vertex_to_face_middle_m"] < 2.5:
            print(json.dumps({k: v for k, v in row.items() if k != "sheets"}))
            for s_ in row.get("sheets", []):
                print("   ", json.dumps(s_))
    with open(os.path.join(HERE, "cobweb_place.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, indent=1)
    print("face middle", out["face_middle"], "crown top", out["crown_top"], "cobweb's own bounds", out["cobweb_bounds_in_its_own_file"])


main()
