import json, hashlib
import numpy as np
from PIL import Image, ImageFilter

def srgb_to_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

pos1 = srgb_to_linear(np.array(
    Image.open('/dev/shm/tmp-q3/king3-bake/king3_pos_uv1.png').convert('RGB'),
    dtype=np.float32
) / 255.0)
f_wx = -0.7 + pos1[:, :, 0] * 1.4
f_wy = -0.7 + pos1[:, :, 1] * 1.1
f_wz = pos1[:, :, 2] * 3.5

in_elbow = (f_wx < -0.35) & (f_wy < 0.16) & (f_wy > -0.24) & (f_wz > 1.75) & (f_wz < 2.02)
in_elbow_dil = np.array(Image.fromarray((in_elbow * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(11))) > 0

for name in ('fires_left_3.png', 'fires_left_4.png', 'fires_right_3.png', 'fires_right_4.png'):
    fire_img = Image.open(f'/dev/shm/tmp-q3/king3-bake/orig_{name}').convert('RGBA')
    FW, FH = fire_img.size
    fire = np.array(fire_img, dtype=np.float32)
    is_black = in_elbow_dil & ((fire[:, :, :3].max(axis=2) < 60) | (fire[:, :, 3] < 20))
    valid = ((fire[:, :, :3].max(axis=2) >= 60) & (fire[:, :, 3] >= 20)).astype(np.float32)
    filled = fire.copy()
    for _ in range(55):
        still_bad = is_black & (valid < 0.5)
        if not still_bad.any():
            break
        acc = np.zeros_like(filled)
        wsum = np.zeros((FH, FW), dtype=np.float32)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy == 0 and dx == 0:
                    continue
                sh_v = np.roll(np.roll(valid, dy, axis=0), dx, axis=1)
                sh_f = np.roll(np.roll(filled, dy, axis=0), dx, axis=1)
                acc += sh_f * sh_v[:, :, None]
                wsum += sh_v
        can_fill = still_bad & (wsum > 0.5)
        filled[can_fill] = acc[can_fill] / wsum[can_fill, None]
        valid[can_fill] = 1.0
    rem = (is_black & (valid < 0.5)).sum()
    Image.fromarray(np.clip(filled, 0, 255).astype(np.uint8)).save(f'public/assets/gallery/kings/king3/{name}', optimize=True)
    print(f"{name:20s}: healed {is_black.sum()} px, remaining={rem}")

man_path = 'public/assets/gallery/kings/king3/manifest.json'
man = json.load(open(man_path))
updated_paths = {
    'public/assets/gallery/kings/king3/king3.glb',
    'public/assets/gallery/kings/king3/maps/king3_albedo.png',
    'public/assets/gallery/kings/king3/maps/king3_orm.png',
    'public/assets/gallery/kings/king3/maps/king3_normal.png',
    'public/assets/gallery/kings/king3/fires_left_3.png',
    'public/assets/gallery/kings/king3/fires_left_4.png',
    'public/assets/gallery/kings/king3/fires_right_3.png',
    'public/assets/gallery/kings/king3/fires_right_4.png',
}
for entry in man['files']:
    if entry['path'] in updated_paths:
        data = open(entry['path'], 'rb').read()
        entry['bytes'] = len(data)
        entry['sha256'] = hashlib.sha256(data).hexdigest()
json.dump(man, open(man_path, 'w'), indent=2)
open(man_path, 'a').write('\n')
print("Updated manifest.json")
