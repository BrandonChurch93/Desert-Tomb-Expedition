"""King 3: a camera place for a close still of his face with no cobweb between (the lead's mail of Dec 3, 2026, 13:56 MST,
point 6).

  python3 pipeline/blender/gallery/kings/king3/find_face_view.py

From the hall's own files (public/assets/gallery/architecture/placement.json and cobweb.glb) every cobweb is placed as the
hall places it; the face's points are lean_check.json's (the face as it leans in the world, three.js axes). Camera places
are tried on shells about the face's middle (0.5 to 2.4 m), within 40 degrees of straight before him (the aisle's side, +x)
and from 60 degrees below to 30 above; a place counts where no ray from it to a point of the face crosses a cobweb's
triangle, where it lies above the floor (y over -3.2) and where no cobweb's vertex lies within 0.08 m of it. The place
nearest to straight before him and level is taken, a far one before a near one. His own mace and spear are not tested by
code: the still is looked at. Writes face_view.json beside this file. No picture
is made or opened.
"""
import json, math, os
import numpy as np
import measure_cobweb as mc

HERE = os.path.dirname(os.path.abspath(__file__))


def blocked(o, P, A, E1, E2):
    """How many of the points P lie behind a triangle as seen from o (Moeller and Trumbore, all triangles at once)."""
    n = 0
    for p in P:
        d = p - o
        h = np.cross(d, E2); det = (E1 * h).sum(axis=1)
        ok = np.abs(det) > 1e-12
        det = np.where(ok, det, 1.0)
        s = o - A; u = (s * h).sum(axis=1) / det
        q = np.cross(s, E1); v = (q @ d) / det
        t = (E2 * q).sum(axis=1) / det
        if (ok & (u >= 0) & (u <= 1) & (v >= 0) & (u + v <= 1) & (t > 0.0) & (t < 0.999)).any():
            n += 1
    return n


def main():
    pl = json.load(open(os.path.join(mc.ARCH, "placement.json")))
    V0, T, _ = mc.glb_mesh(os.path.join(mc.ARCH, pl["parts"]["cobweb"]["glb"]))
    lc = json.load(open(os.path.join(HERE, "lean_check.json")))
    face = np.array(lc["face_points_three"], np.float64)
    mid = face.mean(axis=0)
    A, E1, E2, allv = [], [], [], []
    for p in pl["placements"]:
        if p["part"] != "cobweb":
            continue
        a = math.radians(p["turnYDeg"]); ca, sa = math.cos(a), math.sin(a)
        V = V0 @ np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]]).T + np.array(p["position"], np.float64)
        if np.linalg.norm(V - mid, axis=1).min() > 6.0:
            continue
        A.append(V[T[:, 0]]); E1.append(V[T[:, 1]] - V[T[:, 0]]); E2.append(V[T[:, 2]] - V[T[:, 0]]); allv.append(V)
    A, E1, E2, allv = np.concatenate(A), np.concatenate(E1), np.concatenate(E2), np.concatenate(allv)
    sub = face[::6]
    found = []
    # round 17, second search: from 65 degrees to his side his own spear and cheek piece hide the face (seen in the still),
    # so places nearer than the cobweb's sheets are tried too, within 40 degrees of straight before him
    for dist in (0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.2, 1.5, 1.8, 2.1, 2.4):
        for az in range(-40, 41, 5):          # degrees from straight before him (+x), + toward +z
            for el in range(-60, 31, 5):      # degrees, + from above
                e, a_ = math.radians(el), math.radians(az)
                o = mid + dist * np.array([math.cos(e) * math.cos(a_), math.sin(e), math.cos(e) * math.sin(a_)])
                if o[1] < -3.2 or np.linalg.norm(allv - o, axis=1).min() < 0.08:
                    continue
                if blocked(o, sub, A, E1, E2) == 0 and blocked(o, face, A, E1, E2) == 0:
                    found.append((abs(az) + 1.0 * abs(el + 5) + 30.0 * max(0.0, 1.0 - dist), dist, az, el, o,
                                  float(np.linalg.norm(allv - o, axis=1).min())))
    found.sort(key=lambda r: r[0])
    r3 = lambda a: [round(float(q), 3) for q in a]
    out = {"what": "a camera place before King 3's face with no cobweb between; world axes of three.js, metres",
           "face_middle": r3(mid), "face_points": int(len(face)), "places_clear": len(found)}
    if found:
        _, dist, az, el, o, _near = found[0]
        out.update({"camera": r3(o), "aim": r3(mid), "distance_m": dist, "turn_from_straight_before_him_deg(+ toward +z)": az,
                    "from_above_deg": el, "nearest_cobweb_vertex_m": round(found[0][5], 3), "face_points_behind_a_cobweb": 0,
                    "next_places": [{"camera": r3(f[4]), "distance_m": f[1], "turn_deg": f[2], "from_above_deg": f[3]} for f in found[1:6]]})
    with open(os.path.join(HERE, "face_view.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, indent=1); fh.write("\n")
    print(json.dumps(out)[:900])


if __name__ == "__main__":
    main()
