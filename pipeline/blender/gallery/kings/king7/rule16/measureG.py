"""Depths front to back (x, in H) by code. usage: measureG.py <F glb> <G verts npz | G glb>"""
import sys, numpy as np
sys.path.insert(0, "/home/user/workspace/dte/out/work/king7_r16"); import glbio
H = 3.5
def load(p):
    if p.endswith(".npz"):
        return np.load(p)["v"].astype(float)
    j, a = glbio.load(p); pr = j["meshes"][0]["primitives"][0]; P = a[pr["attributes"]["POSITION"]].astype(float)
    return np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)  # Blender's frame: x, y = -glb z, z up
def rows(V):
    z = (V[:, 2] - V[:, 2].min()) / H
    low = V[z < 0.3]; cy = 0.5 * (low[:, 1].min() + low[:, 1].max())
    lat = (V[:, 1] - cy) / H; x = V[:, 0] / H
    out = {}
    def ext(m):
        return (x[m].max() - x[m].min()) if m.any() else float("nan")
    def band(z0, z1): return (z > z0) & (z < z1)
    out["deltoid: depth of the arm at 0.70 H (outer 0.105 H and beyond)"] = ext(band(0.695, 0.705) & (np.abs(lat) > 0.105))
    out["upper arm: depth at 0.65 H (outer 0.105 H and beyond)"] = ext(band(0.645, 0.655) & (np.abs(lat) > 0.105))
    out["upper arm: depth at 0.60 H (outer 0.105 H and beyond)"] = ext(band(0.595, 0.605) & (np.abs(lat) > 0.105))
    out["whole figure: depth at 0.72 H (shoulders)"] = ext(band(0.715, 0.725))
    out["whole figure: depth at 0.65 H (crossing, with forearms and fists)"] = ext(band(0.645, 0.655))
    out["mid line: depth at 0.65 H, within 0.03 H of the axis (forearms over the chest)"] = ext(band(0.645, 0.655) & (np.abs(lat) < 0.03))
    out["chest: depth at 0.74 H, within 0.05 H of the axis"] = ext(band(0.735, 0.745) & (np.abs(lat) < 0.05))
    out["whole figure: depth at 0.60 H (forearms near the elbows)"] = ext(band(0.595, 0.605))
    out["whole figure: depth at 0.30 H (robe)"] = ext(band(0.295, 0.305))
    out["foot block: depth at 0.03 H"] = ext(band(0.025, 0.035))
    out["foot block: width at 0.03 H"] = (lat[band(0.025, 0.035)].max() - lat[band(0.025, 0.035)].min())
    out["foot block: width at 0.004 H"] = (lat[band(0.0, 0.008)].max() - lat[band(0.0, 0.008)].min())
    m = band(0.792, 0.802) & (np.abs(lat) < 0.07) & (x < np.median(x[band(0.5,0.6)]) + 0.2)
    # the neck's own width: the blades' points stand beside it, so only what joins the axis without a gap counts
    l = np.sort(lat[band(0.792, 0.802) & (np.abs(lat) < 0.09)]); 
    c = l[np.abs(l) < 0.02]; lo, hi = c.min(), c.max()
    for v in l[l > hi]:
        if v - hi < 0.004: hi = v
        else: break
    for v in l[l < lo][::-1]:
        if lo - v < 0.004: lo = v
        else: break
    out["neck: width at 0.797 H"] = hi - lo
    out["neck: depth at 0.797 H (within 0.03 H of the axis)"] = ext(band(0.792, 0.802) & (np.abs(lat) < 0.03))
    out["shoulders: width at 0.70 H"] = lat[band(0.695, 0.705)].max() - lat[band(0.695, 0.705)].min()
    out["elbows: width at 0.58 H"] = lat[band(0.575, 0.585)].max() - lat[band(0.575, 0.585)].min()
    out["height"] = (V[:, 2].max() - V[:, 2].min()) / H
    return out
A, B = rows(load(sys.argv[1])), rows(load(sys.argv[2]))
for k in A:
    print(f"{k}: {A[k]:.4f} -> {B[k]:.4f} H ({(B[k]/A[k]-1)*100:+.0f}%)")
