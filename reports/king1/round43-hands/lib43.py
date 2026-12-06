import sys, json, struct, hashlib, numpy as np
sys.dont_write_bytecode = True
def load(path):
    data = open(path, 'rb').read(); n = struct.unpack('<I', data[12:16])[0]; J = json.loads(data[20:20 + n]); B = data[20 + n + 8:]
    def acc(i):
        a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; dt = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
        c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; s = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        assert not bv.get('byteStride') or bv['byteStride'] == np.dtype(dt).itemsize * c
        return np.frombuffer(B, dt, a['count'] * c, s).reshape(a['count'], c).copy()
    node = J['nodes'][J['scenes'][0]['nodes'][0]]; assert not any(k in node for k in ('translation', 'rotation', 'scale', 'matrix'))
    prims = [dict(P=acc(p['attributes']['POSITION']).astype(np.float64), N=acc(p['attributes']['NORMAL']).astype(np.float64), I=acc(p['indices']).reshape(-1, 3).astype(np.int64)) for p in J['meshes'][0]['primitives']]
    return hashlib.sha256(data).hexdigest(), len(data), prims
def weld(P, tol=1e-4):
    _, first, wid = np.unique(np.round(P / tol).astype(np.int64), axis=0, return_index=True, return_inverse=True); return first, wid.ravel()
def components(W, nw):
    lab = np.arange(nw); e = np.concatenate([W[:, [0, 1]], W[:, [1, 2]], W[:, [2, 0]]])
    while True:
        m = np.minimum(lab[e[:, 0]], lab[e[:, 1]]); new = lab.copy(); np.minimum.at(new, e[:, 0], m); np.minimum.at(new, e[:, 1], m); new = new[new]
        if (new == lab).all(): return lab
        lab = new
def closest_on_tris(Q, A, B, C, chunk=400):
    """Exact closest point of each query point on a triangle list (Ericson). Returns distance, point, triangle index."""
    out_d = np.empty(len(Q)); out_p = np.empty((len(Q), 3)); out_i = np.empty(len(Q), np.int64)
    ab = B - A; ac = C - A
    for s in range(0, len(Q), chunk):
        q = Q[s:s + chunk][:, None, :]; ap = q - A[None]
        d1 = (ab[None] * ap).sum(-1); d2 = (ac[None] * ap).sum(-1)
        bp = q - B[None]; d3 = (ab[None] * bp).sum(-1); d4 = (ac[None] * bp).sum(-1)
        cp = q - C[None]; d5 = (ab[None] * cp).sum(-1); d6 = (ac[None] * cp).sum(-1)
        va = d3 * d6 - d5 * d4; vb = d5 * d2 - d1 * d6; vc = d1 * d4 - d3 * d2
        den = va + vb + vc; den = np.where(np.abs(den) < 1e-300, 1e-300, den)
        v = vb / den; w = vc / den
        res = A[None] + ab[None] * v[..., None] + ac[None] * w[..., None]            # inside the face
        def put(mask, pts): 
            nonlocal res; res = np.where(mask[..., None], pts, res)
        with np.errstate(divide='ignore', invalid='ignore'):
            m = (va <= 0) & ((d4 - d3) >= 0) & ((d5 - d6) >= 0); t = (d4 - d3) / ((d4 - d3) + (d5 - d6)); put(m, B[None] + (C - B)[None] * np.nan_to_num(t)[..., None])
            m = (vb <= 0) & (d2 >= 0) & (d6 <= 0); t = d2 / (d2 - d6); put(m, A[None] + ac[None] * np.nan_to_num(t)[..., None])
            m = (vc <= 0) & (d1 >= 0) & (d3 <= 0); t = d1 / (d1 - d3); put(m, A[None] + ab[None] * np.nan_to_num(t)[..., None])
        put((d6 >= 0) & (d5 <= d6), np.broadcast_to(C[None], res.shape)); put((d3 >= 0) & (d4 <= d3), np.broadcast_to(B[None], res.shape)); put((d1 <= 0) & (d2 <= 0), np.broadcast_to(A[None], res.shape))
        dd = np.linalg.norm(res - q, axis=-1); k = dd.argmin(1); r = np.arange(len(k))
        out_d[s:s + chunk] = dd[r, k]; out_p[s:s + chunk] = res[r, k]; out_i[s:s + chunk] = k
    return out_d, out_p, out_i
def winding(Q, A, B, C, chunk=300):
    """Generalised winding number of each query point about a closed triangle list: 1 inside, 0 outside."""
    out = np.empty(len(Q))
    for s in range(0, len(Q), chunk):
        q = Q[s:s + chunk][:, None, :]; a = A[None] - q; b = B[None] - q; c = C[None] - q
        la = np.linalg.norm(a, axis=-1); lb = np.linalg.norm(b, axis=-1); lc = np.linalg.norm(c, axis=-1)
        num = (a * np.cross(b, c)).sum(-1); den = la * lb * lc + (a * b).sum(-1) * lc + (b * c).sum(-1) * la + (c * a).sum(-1) * lb
        out[s:s + chunk] = (2 * np.arctan2(num, den)).sum(1) / (4 * np.pi)
    return out
def ray_hits(O, D, A, B, C, chunk=256, eps=1e-9):
    """All crossings of rays O + s D (s > 0) with a triangle list: returns for each ray a sorted array of s."""
    e1 = B - A; e2 = C - A; res = []
    for s in range(0, len(O), chunk):
        o = O[s:s + chunk][:, None, :]; d = D[s:s + chunk][:, None, :]
        pv = np.cross(d, e2[None]); det = (e1[None] * pv).sum(-1); ok = np.abs(det) > eps; inv = 1.0 / np.where(ok, det, 1.0)
        tv = o - A[None]; u = (tv * pv).sum(-1) * inv; qv = np.cross(tv, e1[None]); v = (d * qv).sum(-1) * inv; t = (e2[None] * qv).sum(-1) * inv
        hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6)
        for r in range(hit.shape[0]): res.append(np.sort(t[r][hit[r]]))
    return res
def raster(V, tid, eye, centre, fpx, half, skip=()):
    """Nearest surface along each sight line of a square window looking at `centre`: depth along the line of sight (m) and the triangle's name. Numbers only, no picture."""
    import math
    f = centre - eye; f = f / np.linalg.norm(f); r = np.cross(f, [0, 1.0, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    W = 2 * half + 1; depth = np.full((W, W), np.inf); name = np.zeros((W, W), np.int8)
    rel = V - eye; z = rel @ f; x = (rel @ r) / z * fpx + half; y = -(rel @ u) / z * fpx + half
    for k in range(len(V)):
        if tid[k] in skip: continue
        xs, ys, zs = x[k], y[k], z[k]
        x0 = max(int(math.floor(xs.min())), 0); x1 = min(int(math.ceil(xs.max())), W - 1); y0 = max(int(math.floor(ys.min())), 0); y1 = min(int(math.ceil(ys.max())), W - 1)
        if x0 > x1 or y0 > y1: continue
        den = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
        if abs(den) < 1e-12: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.0, np.arange(y0, y1 + 1) + 0.0)
        a = ((ys[1] - ys[2]) * (gx - xs[2]) + (xs[2] - xs[1]) * (gy - ys[2])) / den; b = ((ys[2] - ys[0]) * (gx - xs[2]) + (xs[0] - xs[2]) * (gy - ys[2])) / den; c = 1 - a - b
        m = (a >= 0) & (b >= 0) & (c >= 0)
        if not m.any(): continue
        d = 1.0 / (a / zs[0] + b / zs[1] + c / zs[2]); sub = depth[y0:y1 + 1, x0:x1 + 1]; nm = name[y0:y1 + 1, x0:x1 + 1]; w = m & (d < sub); sub[w] = d[w]; nm[w] = tid[k]
    return depth, name
