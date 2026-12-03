"""The bell's rim against the shaft, at pillars 2 and 3, in LOOK and in the mesh, through the layout's camera of LOOK.

  python3 pipeline/blender/gallery/architecture/measure_bell.py      (writes measure_bell.md beside this file)

Nothing is drawn on the picture. In the picture: on rows of the upper shaft the gold run that crosses the
pillar's projected axis gives the shaft's two edges, so its centre and half width; on every row above the
top band the run of painted or gold pixels from that centre toward the aisle gives the bell's half width
(the wall side is not used: the frieze behind it is painted too): the walk ends where the brightness stays
under half the pillar's own. The rim is the 95th percentile of those rows. A bell whose rim row lies at the
picture's first rows is cut by the frame: its number is a lower bound. A picture measure is an estimate.
In the mesh: the same half widths from the rings of dims.pillar_profile(), projected through the same camera.
"""
import os, sys, math
sys.dont_write_bytecode = True
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import measure as M
import dims as D


def run_from(cls, y, x0, step, ok, gap=4):
    """Walk along a row from x0 while the class is in ok; small gaps are stepped over. Returns the last x inside."""
    h, w = cls.shape; x = int(round(x0)); last = x; miss = 0
    while 0 <= x < w:
        if cls[y, x] in ok:
            last = x; miss = 0
        else:
            miss += 1
            if miss > gap:
                break
        x += step
    return last


def edge_by_value(val, y, cx, step, ref_half, cap):
    """Walk from cx along a row until the brightness stays under half the pillar's own (median round the axis) for 4 px."""
    h, w = val.shape
    x0, x1 = int(max(0, cx - ref_half)), int(min(w, cx + ref_half + 1))
    ref = float(np.median(val[y, x0:x1])); x = int(round(cx)); last = x; miss = 0
    while 0 <= x < w and abs(x - cx) < cap:
        if val[y, x] >= 0.5 * ref:
            last = x; miss = 0
        else:
            miss += 1
            if miss > 4:
                return last, False
        x += step
    return last, True          # ran to the cap or the frame: not an edge


def picture(cam, rgb, val, cls, x, z):
    bx, by, zc = cam.px([x, -3.5, z]); tx, ty, _ = cam.px([x, 2.0, z]); ppm = cam.foc / zc
    aisle = 1 if x < 0 else -1
    bands, _ = M.pillar_bands(cam, rgb, val, x, z)
    gold = max([b for b in bands if b[0] == 'gold' and b[1] < 3.0], key=lambda b: b[2] - b[1])   # the shaft's long gold run
    top = gold[2]
    # shaft: the rows of its top half metre, above the torch and the kings' crowns
    cs = []; hw = []
    for hm in np.arange(top - 0.6, top - 0.08, 0.03):
        y = int(round(by - hm * ppm))
        if y < 0 or y >= cam.h:
            continue
        cx = bx + (tx - bx) * (hm / 5.5)
        a = run_from(cls, y, cx, -1, (1, 5), gap=1); b = run_from(cls, y, cx, 1, (1, 5), gap=1)
        if 0.5 * 0.9 * ppm < b - a < 1.6 * 0.9 * ppm:
            cs.append((a + b) / 2 - cx); hw.append((b - a) / 2)
    if not hw:
        return None
    off = float(np.median(cs)); shaft = float(np.median(hw))
    ws = []; cut = False
    for hm in np.arange(top + 0.3, 8.6, 0.02):
        y = int(round(by - hm * ppm))
        if y < 0:
            cut = True; break
        if y >= cam.h:
            continue
        cx = bx + (tx - bx) * (hm / 5.5) + off
        e, capped = edge_by_value(val, y, cx, aisle, shaft * 0.6, shaft * 3.2)
        if not capped:
            ws.append((abs(e - cx), y))
    if not ws:
        return None
    wd = sorted(w for w, _ in ws)
    rim = wd[int(0.95 * (len(wd) - 1))]                 # the 95th percentile of the rows: one streak is not the rim
    row = min(ws, key=lambda t: abs(t[0] - rim))[1]
    return {'shaft_half_px': shaft, 'rim_half_px': float(rim), 'rim_row': row, 'cut_by_frame': cut and row < 0.03 * cam.h,
            'ratio': float(rim / shaft), 'shaft_top_m': top, 'rows': len(ws)}


def mesh(cam, x, z):
    aisle = 1 if x < 0 else -1
    def half(r, h):
        ax = cam.px([x, -3.5 + h, z])[0]
        m = 0.0
        for k in range(720):
            a = 2 * math.pi * k / 720
            px = cam.px([x + r * math.cos(a), -3.5 + h, z + r * math.sin(a)])[0]
            m = max(m, (px - ax) * aisle)
        return m
    shaft = half(D.R, (D.H_BASE + D.H_SHAFT) / 2 + 0.6)
    rim = max(half(r, h) for (r, h, _) in D.pillar_profile()[1:] if h >= D.H_TOPB)
    return {'shaft_half_px': shaft, 'rim_half_px': rim, 'ratio': rim / shaft}


def main():
    rgb, hue, sat, val = M.load('LOOK'); cls = M.classes(hue, sat, val)
    cam = M.Cam(M.cam_of('LOOK'), rgb.shape[1], rgb.shape[0])
    md = ['# The bell\'s rim against the shaft (LOOK, by code)', '',
          'Made by `python3 pipeline/blender/gallery/architecture/measure_bell.py`. Half widths in pixels of LOOK, toward the aisle.',
          f'The mesh in metres: rim {2 * D.BELL_R:.2f} across over shaft {2 * D.R:.2f} across = {D.BELL_R / D.R:.3f}.', '',
          '| pillar | picture shaft | picture rim | picture ratio | mesh shaft | mesh rim | mesh ratio |', '|---|---|---|---|---|---|---|']
    for name, x, z in D.PILLARS:
        if not name.endswith((' 2', ' 3')):
            continue
        p = picture(cam, rgb, val, cls, x, z); m = mesh(cam, x, z)
        if p is None:
            pr = ['UNKNOWN'] * 3
        else:
            pr = [f"{p['shaft_half_px']:.1f}", f"{p['rim_half_px']:.1f}" + (' (cut by the frame)' if p['cut_by_frame'] else ''),
                  ('at least ' if p['cut_by_frame'] else '') + f"{p['ratio']:.2f}"]
        md.append(f"| {name.split(', ')[-1]} | {pr[0]} | {pr[1]} | {pr[2]} | {m['shaft_half_px']:.1f} | {m['rim_half_px']:.1f} | {m['ratio']:.2f} |")
    open(os.path.join(HERE, 'measure_bell.md'), 'w').write('\n'.join(md) + '\n'); print('\n'.join(md))


if __name__ == '__main__':
    main()
