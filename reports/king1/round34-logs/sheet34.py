"""sheet34.py: round 34, by code only: the colour map and roughness under the far fist, the near fist and the far forearm ring, over each region's WHOLE map footprint (not only the seen pixels),
for R25 (the installed approved sheet) and for the maps R32 and F are drawn with (colour from round 30's trial fist charts, maps30/M2_205). Linear luminance Y of the colour map, its hue (degrees, from linear RGB),
roughness channel; quantiles 10/50/90."""
import sys, json, colorsys, numpy as np
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
R = '/home/user/workspace/dte/'; W = R + 'out/work/king1/'; out = {}
def lin(c): c = c / 255.0; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
for st, glb, plain, alb, orm in (('R25', W + 'shape27/C/king_left1.glb', W + 'shape27/C/king_left1.glb', '/dev/shm/k1r34/inst/king_left1_albedo.png', '/dev/shm/k1r34/inst/king_left1_orm.png'),
                                 ('R32', W + 'shape31/WH3eM2/king_left1.glb', W + 'shape31/WH3e/king_left1.glb', W + 'maps32/Td/king_left1_albedo.png', W + 'maps32/Td/king_left1_orm.png'),
                                 ('F', W + 'shape33/F3M2/king_left1.glb', W + 'shape33/F3/king_left1.glb', W + 'maps32/Fd/king_left1_albedo.png', W + 'maps32/Fd/king_left1_orm.png')):
    j, pr = load_glb(glb); d = pr[0]; P = d['POSITION'].astype(np.float64); I = d['I']; U = d['TEXCOORD_0']; cls = seen33.classes(plain, P); A = np.asarray(Image.open(alb).convert('RGB')).astype(np.float64); O = np.asarray(Image.open(orm).convert('RGB')).astype(np.float64)
    S = A.shape[0]; L = lin(A); Y = 0.2126 * L[..., 0] + 0.7152 * L[..., 1] + 0.0722 * L[..., 2]; cf = P[cls == 2].mean(0); cn = P[cls == 1].mean(0); out[st] = {}
    for name, m in (('far fist', cls == 2), ('near fist', cls == 1), ('far forearm ring', (cls == 5) & (np.linalg.norm(P - cf, axis=1) < 0.24) & (np.linalg.norm(P - cn, axis=1) > 0.2))):
        im = Image.new('L', (S, S), 0); dr = ImageDraw.Draw(im)
        for t in I[m[I].all(1)]: dr.polygon([(float(U[k, 0]) * S, float(U[k, 1]) * S) for k in t], fill=255)
        f = np.asarray(im) > 0; c = L[f].mean(0); h = colorsys.rgb_to_hsv(*c)[0] * 360
        r = {'footprint_texels': int(f.sum()), 'colour_linear_Y_q10_50_90': [round(float(x), 3) for x in np.percentile(Y[f], [10, 50, 90])], 'mean_linear_rgb': [round(float(x), 3) for x in c], 'hue_deg_of_mean': round(h, 1),
             'roughness_q10_50_90': [round(float(x), 3) for x in np.percentile(O[..., 1][f] / 255, [10, 50, 90])], 'occlusion_q10_50_90': [round(float(x), 3) for x in np.percentile(O[..., 0][f] / 255, [10, 50, 90])]}
        out[st][name] = r; print(st, '%-16s' % name, json.dumps(r))
json.dump(out, open(W + 'r34_sheet.json', 'w'), indent=1)
