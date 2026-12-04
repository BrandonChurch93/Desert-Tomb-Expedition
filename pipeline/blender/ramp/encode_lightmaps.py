"""Turns the raw light sheets of build_ramp.py into the two packs that ship, and writes the manifest.
  python3 pipeline/blender/ramp/encode_lightmaps.py
Each layer is one light alone (a fire, or the daylight of the doorway), kept as luminance in one channel of a PNG:
  stored = (luminance / scale) ^ (1/4); the loader raises it to the fourth, multiplies by scale, by the layer's tint
  and by its gain. scale is the 99.7th percentile of the lit texels x 1.15; what lies over it is clipped (counted).
pack_0.png: R brazier, G wall torch left first, B wall torch right. pack_1.png: R wall torch left second, G the doorway's shaft of daylight, B the doorway's soft spill."""
import hashlib, json, os, struct, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
ASSETS = os.path.join(ROOT, 'public', 'assets', 'ramp'); RAW = os.environ.get('RAMP_RAW', os.path.join(ROOT, 'out', 'work', 'ramp', 'raw'))
LAYERS = [('fire_0', 'Brazier', 0, 0), ('fire_1', 'Wall torch, left, first', 0, 1), ('fire_2', 'Wall torch, right', 0, 2),
          ('fire_3', 'Wall torch, left, second', 1, 0), ('daylight', 'Doorway at the top of the ramp: the shaft', 1, 1),
          ('spill', 'Doorway at the top of the ramp: the soft spill', 1, 2)]
# The loader's gains (runtime numbers, no bake behind them): set by measuring ramp.s03 beside SR3 03.
GAINS = json.load(open(os.path.join(HERE, 'gains.json')))


def mean3(a):
    """One pass of a 3x3 mean over the texels that hold light, never across an empty one (no denoiser is used)."""
    w = (a.sum(-1, keepdims=True) > 0).astype(np.float32); s = np.zeros_like(a); n = np.zeros_like(w)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            s += np.roll(np.roll(a * w, dy, 0), dx, 1); n += np.roll(np.roll(w, dy, 0), dx, 1)
    return np.where(w > 0, s / np.maximum(n, 1), a)


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def main():
    build = json.load(open(os.path.join(RAW, 'build.json')))
    os.makedirs(os.path.join(ASSETS, 'lightmaps'), exist_ok=True)
    packs = {}; layers = []
    for name, label, pack, chan in LAYERS:
        a = mean3(np.load(os.path.join(RAW, name + '.npy')).astype(np.float32))
        lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        lit = lum > 0
        tint = (a[lit].sum(0) / max(lum[lit].sum(), 1e-9)).tolist()            # the layer's colour at luminance 1
        scale = float(np.percentile(lum[lit], 99.7)) * 1.15
        enc = np.clip(np.clip(lum / scale, 0, 1) ** 0.25 * 255.0 + 0.5, 0, 255).astype(np.uint8)
        packs.setdefault(pack, np.zeros(lum.shape + (3,), np.uint8))[..., chan] = enc
        layers.append({'id': name, 'name': label, 'pack': pack, 'channel': chan, 'scale': round(scale, 6), 'tint': [round(t, 4) for t in tint],
                       'gain': GAINS['layers'][name], 'clipped': round(float((lum > scale).mean()), 6)})
        print(name, 'scale', round(scale, 4), 'tint', [round(t, 3) for t in tint], 'median lit', round(float(np.median(lum[lit])), 4))
    for k, img in packs.items():
        Image.fromarray(img).save(os.path.join(ASSETS, 'lightmaps', 'pack_%d.png' % k), optimize=True)
    # the mesh's own count, read from the .glb (indices / 3)
    g = open(os.path.join(ASSETS, 'ramp.glb'), 'rb').read(); n = struct.unpack('<I', g[12:16])[0]; gl = json.loads(g[20:20 + n])
    tris = sum(gl['accessors'][p['indices']]['count'] // 3 for m in gl['meshes'] for p in m['primitives'])
    files = []
    for d, _, fs in sorted(os.walk(ASSETS)):
        for f in sorted(fs):
            if f == 'manifest.json': continue
            p = os.path.join(d, f); files.append({'path': os.path.relpath(p, ASSETS).replace(os.sep, '/'), 'bytes': os.path.getsize(p), 'sha256': sha(p)})
    tex = sum(f['bytes'] for f in files if not f['path'].endswith('.glb'))
    mats = {}
    for k, v in build['materials'].items():
        base = v['map'].replace('_albedo.jpg', '') if v['map'] else None
        mats[k] = {'albedo': 'maps/' + v['map'] if v['map'] else None,
                   'normal': 'maps/%s_normal.jpg' % base if base and os.path.exists(os.path.join(ASSETS, 'maps', base + '_normal.jpg')) else None,
                   'color': GAINS.get('tints', {}).get(k, v['color']), 'roughness': v['roughness'], 'metalness': v['metalness'], 'emissive': False}
    man = {'unit': 'ramp', 'area': '3', 'state': 'in work', 'round': 2, 'mesh': 'ramp.glb', 'nodes': {'architecture': 'ramp_arch', 'trapStone': 'ramp_trap_stone'},
           'triangles': tris, 'bytes': sum(f['bytes'] for f in files), 'textureBytes': tex, 'budget': {'name': 'rough', 'triangles': 25000, 'textureMb': 15},
           'lightmaps': {'uv': 'TEXCOORD_1', 'width': build['res'], 'height': build['res'], 'encoding': '(luminance / scale) ^ (1/4) in one channel',
                         'packs': ['lightmaps/pack_0.png', 'lightmaps/pack_1.png'], 'gain': GAINS['all'], 'layers': layers,
                         'cyclesSamples': build['samples'], 'lightWatts': build['lightWatts']},
           'materials': mats, 'files': files}
    json.dump(man, open(os.path.join(ASSETS, 'manifest.json'), 'w'), indent=1); open(os.path.join(ASSETS, 'manifest.json'), 'a').write('\n')
    print('triangles', tris, 'bytes', man['bytes'], 'texture bytes', tex, 'files', len(files))


if __name__ == '__main__':
    main()
