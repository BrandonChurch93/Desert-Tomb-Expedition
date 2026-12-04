"""King 1: small tools for shaping his delivered model and maps by code (numpy only, no Blender)."""
import json, struct
import numpy as np
from PIL import Image, ImageDraw

CT = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
ATTRS = (('POSITION', 'VEC3'), ('NORMAL', 'VEC3'), ('TEXCOORD_0', 'VEC2'), ('TEXCOORD_1', 'VEC2'), ('TANGENT', 'VEC4'))


def load_glb(path):
    b = open(path, 'rb').read()
    jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    blob = b[20 + jl + 8:]

    def acc(i):
        a = j['accessors'][i]
        bv = j['bufferViews'][a['bufferView']]
        n = NC[a['type']]
        return np.frombuffer(blob, CT[a['componentType']], a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n).copy()

    prims = []
    for pr in j['meshes'][0]['primitives']:
        d = {k: acc(v).astype(np.float64) for k, v in pr['attributes'].items()}
        d['I'] = acc(pr['indices']).reshape(-1, 3).astype(np.int64)
        prims.append(d)
    return j, prims


def save_glb(path, j, prims):
    out = b''
    bvs, accs, P = [], [], []

    def add(a, target, typ, ct, mm=False):
        nonlocal out
        raw = a.tobytes()
        bvs.append({'buffer': 0, 'byteLength': len(raw), 'byteOffset': len(out), 'target': target})
        out += raw + b'\0' * ((-len(raw)) % 4)
        ac = {'bufferView': len(bvs) - 1, 'componentType': ct, 'count': int(a.size if typ == 'SCALAR' else len(a)), 'type': typ}
        if mm:
            ac['min'] = [float(v) for v in a.min(0)]
            ac['max'] = [float(v) for v in a.max(0)]
        accs.append(ac)
        return len(accs) - 1

    for d in prims:
        pr = {'attributes': {}}
        for k, typ in ATTRS:
            pr['attributes'][k] = add(d[k].astype('<f4'), 34962, typ, 5126, k == 'POSITION')
        n = len(d['POSITION'])
        idx = d['I'].reshape(-1)
        pr['indices'] = add(idx.astype('<u2') if n < 65535 else idx.astype('<u4'), 34963, 'SCALAR', 5123 if n < 65535 else 5125)
        P.append(pr)
    j = dict(j)
    j['meshes'] = [dict(j['meshes'][0], primitives=P)]
    j['bufferViews'] = bvs
    j['accessors'] = accs
    j['buffers'] = [{'byteLength': len(out)}]
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * ((-len(js)) % 4)
    open(path, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\0' + out)
    return sum(len(d['I']) for d in prims)


def weld(P, tol=1e-4):
    _, first, wid = np.unique(np.round(P / tol).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    return first, wid.ravel()


def components(W, nw):
    """Connected parts of a welded triangle list: a label for each welded vertex."""
    lab = np.arange(nw)
    e = np.concatenate([W[:, [0, 1]], W[:, [1, 2]], W[:, [2, 0]]])
    while True:
        m = np.minimum(lab[e[:, 0]], lab[e[:, 1]])
        new = lab.copy()
        np.minimum.at(new, e[:, 0], m)
        np.minimum.at(new, e[:, 1], m)
        new = new[new]
        if (new == lab).all():
            return lab
        lab = new


def smooth_normals(P, I, wid, nw):
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    Nw = np.zeros((nw, 3))
    for k in range(3):
        np.add.at(Nw, wid[I[:, k]], fn)
    N = Nw[wid]
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def occupancy(prims, key, res, skip=None):
    """Texels of a sheet that some triangle covers (row = v * res, as the glTF file has it)."""
    im = Image.new('L', (res, res), 0)
    dr = ImageDraw.Draw(im)
    for k, d in enumerate(prims):
        U = d[key]
        I = d['I']
        keep = np.ones(len(I), bool) if skip is None or skip.get(k) is None else ~skip[k]
        for t in I[keep]:
            dr.polygon([(U[v, 0] * res, U[v, 1] * res) for v in t], fill=255, outline=255)
    return np.asarray(im) > 0


def raster(U, I, A, res, expand=0.0, blocked=None):
    """Lay per-vertex values A (n, k) into a sheet through the triangles' UVs.
    Returns rows, cols, values. With expand > 0, texels up to that many pixels outside a triangle are filled too
    (values taken at the nearest point inside), but never over a texel that lies inside a triangle or in `blocked`."""
    k = A.shape[1]
    val = np.zeros((res, res, k), np.float32)
    cov = np.zeros((res, res), np.uint8)
    if blocked is not None:
        cov[blocked] = 3
    uv = U * res - 0.5
    for t in I:
        p = uv[t]
        x0, y0 = np.floor(p.min(0) - expand).astype(int)
        x1, y1 = np.ceil(p.max(0) + expand).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, res - 1), min(y1, res - 1)
        if x1 < x0 or y1 < y0:
            continue
        d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        w1 = ((xs - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (ys - p[0, 1])) / d
        w2 = ((p[1, 0] - p[0, 0]) * (ys - p[0, 1]) - (xs - p[0, 0]) * (p[1, 1] - p[0, 1])) / d
        w0 = 1 - w1 - w2
        w = np.stack([w0, w1, w2], -1)
        inside = w.min(-1) >= -1e-6
        if expand > 0:
            el = np.linalg.norm(np.stack([p[2] - p[1], p[0] - p[2], p[1] - p[0]]), axis=1)
            h = abs(d) / np.maximum(el, 1e-9)
            near = (w * h[None, None, :]).min(-1) >= -expand
        else:
            near = inside
        c = cov[y0:y1 + 1, x0:x1 + 1]
        take = (inside & (c != 3)) | (near & ~inside & (c == 0))
        if not take.any():
            continue
        wc = np.clip(w[take], 0, None)
        wc /= wc.sum(-1, keepdims=True)
        v = wc @ A[t]
        sub = val[y0:y1 + 1, x0:x1 + 1]
        sub[take] = v
        c[take] = np.where(inside[take], 2, 1)
    rows, cols = np.nonzero((cov == 1) | (cov == 2))
    return rows, cols, val[rows, cols], cov[rows, cols] == 2


def waves(P, seed, n=14, lo=0.12, hi=0.7):
    """A smooth field in space from a handful of plane waves, about -1..1."""
    rng = np.random.default_rng(seed)
    out = np.zeros(len(P))
    for _ in range(n):
        d = rng.normal(size=3)
        d /= np.linalg.norm(d)
        lam = np.exp(rng.uniform(np.log(lo), np.log(hi)))
        out += np.sin(P @ d * (2 * np.pi / lam) + rng.uniform(0, 2 * np.pi))
    return out / np.sqrt(n / 2) / 1.6


def rgbm_decode(img, rng):
    a = img.astype(np.float64) / 255
    return a[..., :3] * (a[..., 3:4] ** 4) * rng


def rgbm_encode(lin, rng):
    mx = np.maximum(lin.max(-1), 0)
    m = np.clip(mx / rng, 0, 1)
    a8 = np.clip(np.ceil(m ** 0.25 * 255 - 1e-9), 1, 255)
    sc = (a8 / 255) ** 4 * rng
    rgb = np.clip(np.round(np.maximum(lin, 0) / sc[..., None] * 255), 0, 255)
    return np.concatenate([rgb, a8[..., None]], -1).astype(np.uint8)
