"""King 1's model as the bake reads it, and the check of his sheets against the file's own second UV set.

  python3 pipeline/blender/gallery/architecture/king_uv.py          (after bake_lightmaps.py, before make_manifest.py)

Reads out/work/arch/k1/king_left1_<commit>.glb (see bake_lightmaps.py, KING1_GLB) and out/work/arch/bake_raw/king1_cover.npy
(the texels the bake wrote, before the softening). Writes public/assets/gallery/architecture/king1/model.json:
vertices and triangles of the file, sha256 of the file and of its second UV set, and two shares: of the UV triangles'
texels that the bake wrote, and of the texels the bake wrote that lie on those triangles. A sheet baked on another
mesh fails both. The mask is drawn into an empty image of its own; no picture or render is touched.
"""
import json, os, struct, sys
import numpy as np


def king_model_facts(path, at='9dd1e3a'):
    """What the file itself holds (the glb's own accessors, as the world reads them): vertices, triangles, the bounds
    and the sha256 of its second UV set. The sheets are only right on a mesh with this very UV set."""
    import struct, hashlib
    d = open(path, 'rb').read(); jl = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + jl]); b = d[20 + jl + 8:]
    nv = nt = 0; uvs = []
    for m in j['meshes']:
        for pr in m['primitives']:
            nv += j['accessors'][pr['attributes']['POSITION']]['count']; nt += j['accessors'][pr['indices']]['count'] // 3
            a = j['accessors'][pr['attributes']['TEXCOORD_1']]; bv = j['bufferViews'][a['bufferView']]
            off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 8)
            uvs.append(np.frombuffer(b[off:off + st * a['count']], dtype=np.float32).reshape(a['count'], -1)[:, :2])
    u = np.concatenate(uvs)
    return {'file': 'public/assets/gallery/bay1/king_left1.glb', 'commit': at, 'sha256': hashlib.sha256(d).hexdigest(), 'bytes': len(d),
            'vertices': int(nv), 'triangles': int(nt), 'uv2Min': [round(float(v), 5) for v in u.min(0)], 'uv2Max': [round(float(v), 5) for v in u.max(0)],
            'uv2Sha256': hashlib.sha256(np.ascontiguousarray(u).tobytes()).hexdigest()}, u, j, b


def uv_mask(path, n):
    """The texels of an n x n sheet that the triangles of the file's second UV set cover (row 0 = v 0, as the sheet is saved)."""
    from PIL import Image, ImageDraw
    d = open(path, 'rb').read(); jl = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + jl]); b = d[20 + jl + 8:]
    mask = Image.new('L', (n, n), 0); dr = ImageDraw.Draw(mask)
    for m in j['meshes']:
        for pr in m['primitives']:
            a = j['accessors'][pr['attributes']['TEXCOORD_1']]; bv = j['bufferViews'][a['bufferView']]
            off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 8)
            uv = np.frombuffer(b[off:off + st * a['count']], dtype=np.float32).reshape(a['count'], -1)[:, :2]
            ia = j['accessors'][pr['indices']]; ib = j['bufferViews'][ia['bufferView']]
            dt = {5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[ia['componentType']]
            io = ib.get('byteOffset', 0) + ia.get('byteOffset', 0)
            idx = np.frombuffer(b[io:io + ia['count'] * np.dtype(dt).itemsize], dtype=dt).reshape(-1, 3)
            px = np.stack([uv[:, 0] * n, uv[:, 1] * n], 1)
            for t in idx:
                dr.polygon([tuple(px[t[0]]), tuple(px[t[1]]), tuple(px[t[2]])], fill=255, outline=255)
    return np.asarray(mask) > 0


def grown(mask, k):
    out = mask.copy()
    for dy in range(-k, k + 1):
        for dx in range(-k, k + 1):
            out |= np.roll(np.roll(mask, dy, 0), dx, 1)
    return out


def king_uv_check(path, cover, at='9dd1e3a', other=None):
    """The sheet against the file's own second UV set. `cover` is every texel that the bake of the five torches wrote,
    before the softening. The bake's margin is 2 px, so every written texel must lie within 2 px of a UV triangle of
    the mesh it was baked on; against another mesh's UV a large share lies outside (the control, if `other` is given).
    The share of the triangles' texels that hold light is given too: texels that no one of the five torches reaches
    stay empty, so it is under 1."""
    facts = king_model_facts(path, at)[0]
    n = cover.shape[0]; wrote = cover > 0; tri = uv_mask(path, n)
    facts['uvCheck'] = {'sheetPx': int(n), 'trianglesTexels': int(tri.sum()), 'bakedTexels': int(wrote.sum()),
                        'shareOfBakedTexelsWithin2pxOfTriangles': round(float((grown(tri, 2) & wrote).sum() / max(1, wrote.sum())), 4),
                        'shareOfBakedTexelsOnTriangles': round(float((tri & wrote).sum() / max(1, wrote.sum())), 4),
                        'shareOfTrianglesTexelsLit': round(float((tri & wrote).sum() / max(1, tri.sum())), 4)}
    if other and os.path.exists(other[0]):
        to = uv_mask(other[0], n)
        facts['uvCheck']['control'] = {'mesh': other[1], 'vertices': king_model_facts(other[0], other[1])[0]['vertices'],
                                       'shareOfBakedTexelsWithin2pxOfTriangles': round(float((grown(to, 2) & wrote).sum() / max(1, wrote.sum())), 4)}
    return facts


if __name__ == '__main__':
    REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
    at = os.environ.get('ARCH_KING_AT', '9dd1e3a')
    glb = os.environ.get('ARCH_KING_GLB') or os.path.join(REPO, 'out', 'work', 'arch', 'k1', 'king_left1_%s.glb' % at)
    raw = os.environ.get('ARCH_RAW') or os.path.join(REPO, 'out', 'work', 'arch', 'bake_raw')
    facts = king_uv_check(glb, np.load(os.path.join(raw, 'king1_cover.npy')), at, other=(os.path.join(os.path.dirname(glb), 'king_left1_c677056.glb'), 'c677056'))
    out = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture', 'king1', 'model.json')
    json.dump(facts, open(out, 'w'), indent=1); print(json.dumps(facts, indent=1))
