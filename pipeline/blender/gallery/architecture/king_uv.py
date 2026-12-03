"""King 1's model as the bake reads it, and the check of his sheets against the file's own second UV set.

  python3 pipeline/blender/gallery/architecture/king_uv.py          (after bake_lightmaps.py, before make_manifest.py)

Reads out/work/arch/k1/king_left1_<commit>.glb (see bake_lightmaps.py, KING1_GLB) and out/work/arch/bake_raw/king1_cover.npy
(the texels the bake wrote, before the softening). Writes public/assets/gallery/architecture/king1/model.json:
vertices and triangles of the file, sha256 of the file and of its second UV set, and two shares: of the UV triangles'
texels that the bake wrote, and of the texels the bake wrote that lie on those triangles. A sheet baked on another
mesh fails both. The mask is drawn into an empty image of its own; no picture or render is touched.
"""
import json, os, sys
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


def king_uv_check(path, cover, at='9dd1e3a'):
    """The sheet against the file's own second UV set: the share of the UV triangles' texels that the bake wrote, and
    the share of the texels the bake wrote that lie on those triangles. A sheet baked on another mesh fails both."""
    from PIL import Image, ImageDraw
    import struct
    facts, _, j, b = king_model_facts(path, at)
    n = cover.shape[0]; mask = Image.new('L', (n, n), 0); dr = ImageDraw.Draw(mask)
    for m in j['meshes']:
        for pr in m['primitives']:
            a = j['accessors'][pr['attributes']['TEXCOORD_1']]; bv = j['bufferViews'][a['bufferView']]
            off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 8)
            uv = np.frombuffer(b[off:off + st * a['count']], dtype=np.float32).reshape(a['count'], -1)[:, :2]
            ia = j['accessors'][pr['indices']]; ib = j['bufferViews'][ia['bufferView']]
            dt = {5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[ia['componentType']]
            io = ib.get('byteOffset', 0) + ia.get('byteOffset', 0)
            idx = np.frombuffer(b[io:io + ia['count'] * np.dtype(dt).itemsize], dtype=dt).reshape(-1, 3)
            px = np.stack([uv[:, 0] * n, (1.0 - uv[:, 1]) * n], 1)
            for t in idx:
                dr.polygon([tuple(px[t[0]]), tuple(px[t[1]]), tuple(px[t[2]])], fill=255)
    tri = np.asarray(mask) > 0; wrote = cover > 0
    facts['uvCheck'] = {'trianglesTexels': int(tri.sum()), 'bakedTexels': int(wrote.sum()),
                        'shareOfTrianglesTexelsBaked': round(float((tri & wrote).sum() / max(1, tri.sum())), 4),
                        'shareOfBakedTexelsOnTriangles': round(float((tri & wrote).sum() / max(1, wrote.sum())), 4)}
    return facts


if __name__ == '__main__':
    REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
    at = os.environ.get('ARCH_KING_AT', '9dd1e3a')
    glb = os.environ.get('ARCH_KING_GLB') or os.path.join(REPO, 'out', 'work', 'arch', 'k1', 'king_left1_%s.glb' % at)
    raw = os.environ.get('ARCH_RAW') or os.path.join(REPO, 'out', 'work', 'arch', 'bake_raw')
    facts = king_uv_check(glb, np.load(os.path.join(raw, 'king1_cover.npy')), at)
    out = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture', 'king1', 'model.json')
    json.dump(facts, open(out, 'w'), indent=1); print(json.dumps(facts, indent=1))
