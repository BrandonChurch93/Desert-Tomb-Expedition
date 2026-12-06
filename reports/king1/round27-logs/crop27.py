"""crop27.py <view> <out> <still>...: my own look only (kept under out/work/king1/view, never sent): the mouth's place at one fixed camera, each still enlarged 4x, side by side, no marks."""
import sys, json, numpy as np
from PIL import Image
S = '../stills/'
def project(P, cam, W, H):
    p = np.array(cam['pos']); f = np.array(cam['lookAt']) - p; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    d = np.array(P) - p; z = d @ f; fl = (H / 2) / np.tan(np.radians(cam['vfovDeg']) / 2)
    return W / 2 + fl * (d @ r) / z, H / 2 - fl * (d @ u) / z
view, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
cam = json.load(open(S + names[-1] + '.json'))['camera'] if view != 'look' else {'pos': [0, -2.014, -71.277], 'lookAt': [0, -0.918, -81.217], 'vfovDeg': 61.84}
im0 = Image.open(S + names[0] + '.png'); W, H = im0.size
cx, cy = project([-3.55, -0.125, -75.4], cam, W, H); hw, hh, k = (90, 70, 4) if view != 'look' else (45, 45, 8)
box = (int(cx - hw), int(cy - hh), int(cx + hw), int(cy + hh)); print(view, 'mouth at', round(cx), round(cy), box)
sheet = Image.new('RGB', (len(names) * (2 * hw * k + 8) - 8, 2 * hh * k))
for i, n in enumerate(names): sheet.paste(Image.open(S + n + '.png').convert('RGB').crop(box).resize((2 * hw * k, 2 * hh * k), Image.LANCZOS), (i * (2 * hw * k + 8), 0))
sheet.save(out)
