# pass K: the shipped glb's own vertices in the clay tools' frame (x depth, y lateral, z up), so the shares of H are measured on the file in place
import sys, numpy as np
sys.path.insert(0, "/home/user/workspace/dte/out/work/king7_r16")
import glbio
j, a = glbio.load(sys.argv[1])
pr = j["meshes"][0]["primitives"][0]
P = a[pr["attributes"]["POSITION"]].astype(np.float64); I = a[pr["indices"]].reshape(-1, 3)
np.savez_compressed(sys.argv[2], v=np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1), f=I)
print("vertices", len(P), "triangles", len(I), "y", P[:, 1].min(), P[:, 1].max())
