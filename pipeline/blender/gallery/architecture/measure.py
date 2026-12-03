"""Step 1 of the architecture brief: measure the hall of Area 7.

Run with the system python3 (numpy + Pillow), from the repo root:
  python3 pipeline/blender/gallery/architecture/measure.py

It reads world/layout.json (every solid of Area 7) and the two key pictures LOOK and S08
(config/showcase.json, keys). Nothing is drawn on a picture: each measure is taken by
projecting layout points through the layout's solved camera of that picture and reading
pixel colours along the projected line. It writes measure_table.md and measure.json beside
this file.
"""
import json, math, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
L = json.load(open(os.path.join(REPO, 'world', 'layout.json')))
C = json.load(open(os.path.join(REPO, 'config', 'showcase.json')))
A7 = [a for a in L['areas'] if a['id'] == '7'][0]


class Cam:
    def __init__(self, spec, w, h):
        self.p = np.array(spec['p'], float)
        f = np.array(spec['look_at'], float) - self.p
        self.f = f / np.linalg.norm(f)
        r = np.cross(self.f, [0, 1, 0]); self.r = r / np.linalg.norm(r)
        self.u = np.cross(self.r, self.f)
        self.w, self.h = w, h
        self.foc = (h / 2) / math.tan(math.radians(spec['vfov_deg']) / 2)

    def px(self, P):
        d = np.array(P, float) - self.p
        zc = d @ self.f
        return (self.w / 2 + (d @ self.r) / zc * self.foc, self.h / 2 - (d @ self.u) / zc * self.foc, zc)

    def ray_floor(self, x, y, floor_y):
        d = self.f * self.foc + self.r * (x - self.w / 2) - self.u * (y - self.h / 2)
        t = (floor_y - self.p[1]) / d[1]
        return self.p + d * t


def load(key):
    im = Image.open(os.path.join(REPO, C['keys'][key]['file'])).convert('RGB')
    rgb = np.asarray(im).astype(np.float32) / 255.0
    hsv = np.asarray(im.convert('HSV')).astype(np.float32)
    hue = hsv[..., 0] * 360.0 / 255.0; sat = hsv[..., 1] / 255.0; val = hsv[..., 2] / 255.0
    return rgb, hue, sat, val


def cam_of(pic):
    spec = [c for c in A7['cameras'] if c['picture'] == pic][0]
    return spec


def classes(hue, sat, val):
    """Per pixel: 0 dark, 1 gold/orange, 2 red, 3 blue, 4 green, 5 pale/grey."""
    c = np.zeros(hue.shape, np.uint8)
    lit = val > 0.12
    c[lit & (sat < 0.28)] = 5
    col = lit & (sat >= 0.28)
    c[col & (hue >= 18) & (hue < 62)] = 1
    c[col & ((hue < 18) | (hue >= 330))] = 2
    c[col & (hue >= 185) & (hue < 285)] = 3
    c[col & (hue >= 62) & (hue < 185)] = 4
    return c


NAMES = ['dark', 'gold', 'red', 'blue', 'green', 'pale']


def window(cls, x, y, half):
    h, w = cls.shape
    x0, x1 = int(max(0, x - half)), int(min(w, x + half + 1)); yy = int(round(y))
    if yy < 0 or yy >= h or x1 <= x0:
        return None
    row = cls[yy, x0:x1]
    return np.bincount(row, minlength=6) / max(1, row.size)


def runs(labels, ys):
    out = []; start = 0
    for i in range(1, len(labels) + 1):
        if i == len(labels) or labels[i] != labels[start]:
            out.append((labels[start], ys[start], ys[i - 1])); start = i
    return out


def pillar_bands(cam, rgb, val, x, z, step=0.05):
    """Walk up the pictured pillar's axis, from the layout's base point, past the layout's top
    (the pictured pillars are taller than the layout's 5.5 m), in metres at the pillar's own
    scale. A height is 'painted' where the share of blue in the colour varies across the drum
    (std over 0.065), 'gold' where it does not, 'beam' where it is flat and dim above the capital."""
    brel = rgb[..., 2] / (rgb.sum(-1) + 1e-3)
    bx, by, zc = cam.px([x, -3.5, z]); tx, ty, _ = cam.px([x, 2.0, z]); ppm = cam.foc / zc
    lab = []; hs = []
    for h in np.arange(step / 2, 9.0, step):
        yy = by - h * ppm
        if yy < 2:
            break
        cx = bx + (tx - bx) * (h / 5.5); hw = int(0.4 * 0.45 * ppm)
        sl = (slice(int(yy - step / 2 * ppm), int(yy + step / 2 * ppm) + 1), slice(int(cx - hw), int(cx + hw)))
        pb = brel[sl]; pv = val[sl]
        if pb.size == 0:
            break
        k = 'painted' if pb.std() >= 0.065 else ('beam' if (pb.std() < 0.02 and pv.mean() < 0.66 and h > 5.5) else 'gold')
        lab.append(k); hs.append(float(h))
    rr = runs(lab, hs); merged = []
    for k, a, b in rr:
        if merged and ((b - a) < 0.12 or merged[-1][0] == k):
            merged[-1] = (merged[-1][0], merged[-1][1], b)
        else:
            merged.append((k, a, b))
    return [(k, a - step / 2, b + step / 2) for k, a, b in merged], ppm


def chevrons_across(cam, hue, sat, val, x, z, y, r=0.45):
    """Count the zigzag's periods across the half of the drum the camera sees, at height y."""
    side = 1 if x < 0 else -1
    vals = []
    for a in np.linspace(-80, 80, 321):
        # angle around the axis, 0 = toward the camera in plan
        to_cam = math.atan2(cam.p[0] - x, cam.p[2] - z)
        ang = to_cam + math.radians(a)
        P = [x + r * math.sin(ang), y, z + r * math.cos(ang)]
        cx, cy, _ = cam.px(P)
        xi, yi = int(round(cx)), int(round(cy))
        if 0 <= xi < hue.shape[1] and 0 <= yi < hue.shape[0]:
            vals.append(1.0 if (185 <= hue[yi, xi] < 285 and sat[yi, xi] > 0.28) else 0.0)
    v = np.array(vals); v = np.convolve(v, np.ones(5) / 5, 'same') > 0.5
    return int(np.sum(v[1:] & ~v[:-1])), len(vals)


def floor_joints(cam, val, x_m=0.0, z0=-71.2, z1=-84.0, floor_y=-3.5):
    """Dark joints across the aisle: walk the floor's centre line away from the camera."""
    zs = np.arange(z0, z1, -0.01); v = []
    for z in zs:
        cx, cy, _ = cam.px([x_m, floor_y, z]); xi, yi = int(round(cx)), int(round(cy))
        v.append(val[yi, max(0, xi - 3):xi + 4].mean() if 0 <= yi < val.shape[0] else np.nan)
    v = np.array(v); sm = np.convolve(np.nan_to_num(v, nan=np.nanmean(v)), np.ones(41) / 41, 'same')
    dip = (sm - v) > 0.07
    js = [zs[i] for i in range(1, len(zs)) if dip[i] and not dip[i - 1]]
    return js


def floor_joints_across(cam, val, z_m, floor_y=-3.5):
    xs = np.arange(-2.4, 2.4, 0.01); v = []
    for x in xs:
        cx, cy, _ = cam.px([x, floor_y, z_m]); xi, yi = int(round(cx)), int(round(cy))
        v.append(val[max(0, yi - 2):yi + 3, xi].mean() if 0 <= yi < val.shape[0] and 0 <= xi < val.shape[1] else np.nan)
    v = np.array(v); sm = np.convolve(np.nan_to_num(v, nan=np.nanmean(v)), np.ones(41) / 41, 'same')
    dip = (sm - v) > 0.07
    return [float(xs[i]) for i in range(1, len(xs)) if dip[i] and not dip[i - 1]]


def beam_uprights(cam, val, side, y=2.5, z0=-73.0, z1=-83.0):
    """Brightness along the beam's inner face (x = +-2.0), walked along the hall."""
    x = -2.0 if side == 'left' else 2.0
    zs = np.arange(z0, z1, -0.005); v = []
    for z in zs:
        cx, cy, _ = cam.px([x, y, z]); xi, yi = int(round(cx)), int(round(cy))
        ok = 0 <= yi < val.shape[0] and 0 <= xi < val.shape[1]
        v.append(val[yi, xi] if ok else np.nan)
    v = np.array(v); good = ~np.isnan(v)
    if good.sum() < 50:
        return None
    v = v[good]; zz = zs[good]
    sm = np.convolve(v, np.ones(121) / 121, 'same'); hi = (v - sm) > 0.015
    edges = [zz[i] for i in range(1, len(zz)) if hi[i] and not hi[i - 1]]
    if len(edges) < 3:
        return {'count': len(edges)}
    d = np.abs(np.diff(edges))
    return {'count': len(edges), 'span_m': float(abs(edges[-1] - edges[0])), 'median_pitch_m': float(np.median(d))}


def wall_bands(cam, cls, side, z, y0=-3.5, y1=3.0, step=0.01):
    x = -4.4 if side == 'left' else 4.4
    ys = np.arange(y0, y1, step); lab = []; keep = []
    for y in ys:
        cx, cy, zc = cam.px([x, y, z])
        b = window(cls, cx, cy, 6)
        if b is None:
            continue
        lab.append(NAMES[int(np.argmax(b))]); keep.append(float(y))
    rr = runs(lab, keep); merged = []
    for k, a, b in rr:
        if merged and ((b - a) < 0.06 or merged[-1][0] == k):
            merged[-1] = (merged[-1][0], merged[-1][1], b)
        else:
            merged.append((k, a, b))
    return merged


def bbox_of_class(cam, cls, corners, want, pad=40):
    pts = np.array([cam.px(c)[:2] for c in corners])
    x0, y0 = pts.min(0) - pad; x1, y1 = pts.max(0) + pad
    x0, y0 = int(max(0, x0)), int(max(0, y0)); x1, y1 = int(min(cls.shape[1], x1)), int(min(cls.shape[0], y1))
    sub = np.isin(cls[y0:y1, x0:x1], want)
    cols = np.where(sub.mean(0) > 0.35)[0]; rows = np.where(sub.mean(1) > 0.35)[0]
    if len(cols) == 0 or len(rows) == 0:
        return None
    return {'layout_box_px': [float(pts[:, 0].min()), float(pts[:, 1].min()), float(pts[:, 0].max()), float(pts[:, 1].max())],
            'pale_stone_px': [int(x0 + cols[0]), int(y0 + rows[0]), int(x0 + cols[-1]), int(y0 + rows[-1])]}


def main():
    out = {'layout': {}, 'pictures': {}}
    # ---- layout: every solid of the hall that is architecture ----
    rows = []
    for s in A7['solids']:
        if s['kind'] == 'statue' or s['name'].startswith('Giant scorpion'):
            continue
        c, z = s['centre'], s['size']
        rows.append({'name': s['name'], 'kind': s['kind'], 'shape': s['shape'], 'centre': c, 'size': z,
                     'min': [round(c[i] - z[i] / 2, 3) for i in range(3)], 'max': [round(c[i] + z[i] / 2, 3) for i in range(3)]})
    out['layout']['solids'] = rows
    out['layout']['bounds'] = A7['bounds']
    out['layout']['fires'] = [{'name': f['name'], 'p': f['p']} for f in A7['fires']]
    out['layout']['openings'] = A7['openings']
    kinds = {}
    for r in rows:
        k = 'torch' if r['name'].startswith('Wall torch') else r['kind']
        kinds.setdefault(k, []).append(r)

    md = ['# Step 1: the hall of Area 7, measured', '',
          'Made by `python3 pipeline/blender/gallery/architecture/measure.py`. Layout numbers are read from `world/layout.json`;',
          'picture numbers are read by code along lines projected through the layout\'s solved cameras of `LOOK` and `S08`',
          '(no line is drawn on a picture). Heights are metres above the floor (y + 3.5). A picture measure is an estimate:',
          'a hue class along one line, cut by kings, cobwebs, dust and glare where they cross it.', '',
          '## Layout (MEASURED from the file)', '',
          '| part | count | size x,y,z (m) | x | y min..max | z first..last | step |', '|---|---|---|---|---|---|---|']
    for k, rs in kinds.items():
        zs = sorted({r['centre'][2] for r in rs}, reverse=True); xs = sorted({r['centre'][0] for r in rs})
        step = round(zs[0] - zs[1], 3) if len(zs) > 1 else ''
        md.append(f"| {k} | {len(rs)} | {rs[0]['size']} | {xs} | {min(r['min'][1] for r in rs)}..{max(r['max'][1] for r in rs)} | {zs[0]}..{zs[-1]} | {step} |")
    md += ['', f"Bounds: {A7['bounds']}. Openings: " + '; '.join(f"{o['name']} {o['width']} x {o['height']} at {o['centre']}" for o in A7['openings']) + '.', '']

    # ---- pictures ----
    for pic in ('LOOK', 'S08'):
        key = pic
        rgb, hue, sat, val = load(key)
        cls = classes(hue, sat, val)
        spec = cam_of('LOOK' if pic == 'LOOK' else 'P08')
        cam = Cam(spec, rgb.shape[1], rgb.shape[0])
        P = {}
        # pillars: bands on the nearest whole pillars in view
        P['pillar_bands'] = {}
        for name, x, z in (('left 2', -3.95, -77.35), ('right 2', 3.95, -77.35), ('left 3', -3.95, -80.85), ('right 3', 3.95, -80.85)):
            b, ppm = pillar_bands(cam, rgb, val, x, z)
            P['pillar_bands'][name] = [(k, round(a, 2), round(e, 2)) for k, a, e in b]
        P['chevrons_half_drum'] = {}
        for name, x, z in (('left 2', -3.95, -77.35), ('right 2', 3.95, -77.35)):
            for h in (0.45, 0.7, 0.95):
                n, got = chevrons_across(cam, hue, sat, val, x, z, -3.5 + h)
                P['chevrons_half_drum'][f'{name} at {h} m'] = n
        js = floor_joints(cam, val)
        P['floor_joints_z'] = [round(float(j), 2) for j in js]
        P['floor_slab_along_m'] = [round(float(abs(b - a)), 2) for a, b in zip(js[:-1], js[1:])]
        jx = floor_joints_across(cam, val, -74.2)
        P['floor_joints_x_at_z-74.2'] = [round(j, 2) for j in jx]
        P['floor_slab_across_m'] = [round(b - a, 2) for a, b in zip(jx[:-1], jx[1:])]
        P['beam_uprights'] = {s: beam_uprights(cam, val, s) for s in ('left', 'right')}
        P['beam_uprights_low'] = {s: beam_uprights(cam, val, s, y=2.2) for s in ('left', 'right')}
        P['wall_bands'] = {}
        for side in ('left', 'right'):
            for z in (-74.95,):
                b = wall_bands(cam, cls, side, z)
                P['wall_bands'][f'{side} z {z}'] = [(k, round(a + 3.5, 2), round(e + 3.5, 2)) for k, a, e in b]
        P['plinths'] = {}
        for name, x in (('left 1', -3.45), ('right 1', 3.45)):
            cz = -75.4
            corners = [[x + sx * 0.8, y, cz + sz * 0.6] for sx in (-1, 1) for y in (-3.5, -2.8) for sz in (-1, 1)]
            P['plinths'][name] = bbox_of_class(cam, cls, corners, [5])
        out['pictures'][pic] = P

        md += [f'## {pic} (read by code through the layout camera of {"LOOK" if pic == "LOOK" else "P08 (S08)"})', '']
        md += ["Pillar, runs up the pictured pillar's axis (kind, from m, to m above the floor, at the pillar's own scale; the pictured pillar runs past the layout's 5.5 m; kings and plinths hide the lower part of pillars 3):", '']
        for n, b in P['pillar_bands'].items():
            md.append(f'- {n}: ' + ', '.join(f'{k} {a}-{e}' for k, a, e in b))
        md += ['', 'Blue zigzag points counted across the half drum in view: ' + ', '.join(f'{k}: {v}' for k, v in P['chevrons_half_drum'].items()), '']
        md += [f"Floor joints across the aisle, on the centre line, z: {P['floor_joints_z']}; slab along the hall (m): {P['floor_slab_along_m']}",
               f"Floor joints along the aisle at z -74.2, x: {P['floor_joints_x_at_z-74.2']}; slab across (m): {P['floor_slab_across_m']}", '',
               f"Beam inner face, bright uprights counted along z -73..-83 at y 2.5: {P['beam_uprights']}; at y 2.2: {P['beam_uprights_low']}", '',
               'Side wall, colour class up the wall (class, from m, to m above the floor):', '']
        for n, b in P['wall_bands'].items():
            md.append(f'- {n}: ' + ', '.join(f'{k} {a}-{e}' for k, a, e in b))
        md += ['', f"Plinths (layout box in px, and the pale stone found near it, px): {json.dumps(P['plinths'])}", '']

    json.dump(out, open(os.path.join(HERE, 'measure.json'), 'w'), indent=1)
    open(os.path.join(HERE, 'measure_table.md'), 'w').write('\n'.join(md) + '\n')
    print('\n'.join(md))


if __name__ == '__main__':
    main()
