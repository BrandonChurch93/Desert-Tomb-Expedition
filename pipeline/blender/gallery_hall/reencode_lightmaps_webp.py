"""Stores the hall's four baked torch-light sheets (lightmaps/pack_0..3) as lossless WebP instead of PNG.

  python3 pipeline/blender/gallery_hall/reencode_lightmaps_webp.py --from-ref <git ref>
  python3 pipeline/blender/gallery_hall/reencode_lightmaps_webp.py --from-dir <folder with pack_0..3.png>

Run from the repo's root. Needs numpy and Pillow (with WebP). No Blender, no network.

WHY. The four sheets were 4,100,366 B of PNG. The same texels as lossless WebP are about a fifth smaller, and the
hall's loader reads either through the same picture path (THREE.TextureLoader, no colour space, no flip, alpha not
multiplied in).

WHAT. Each sheet keeps its 1024 x 1024 size and every 8-bit value of every channel. Alpha is not coverage here: each
of the four channels is one torch's light (value = light ** 1/4), so the WebP is written lossless AND exact (colour
kept under any alpha). The encoder is the project's one lossless conversion (tools/lib/webp_convert.py); nothing here
chooses a setting of its own. This script adds what that one does not keep: it counts the differing texels PER
CHANNEL between the PNG it was given and the WebP it wrote, and writes both files' bytes and SHA-256 to
pipeline/blender/gallery_hall/lightmaps_webp_record.json. It stops, and leaves no WebP, on any differing texel.

The PNGs are what the bake scripts (remake_lightmap_pack_0..3.py and the scripts that touch the sheets after them)
write. --from-ref reads them from a commit (git show <ref>:<path>); --from-dir reads them from a folder, for a bake
made afresh. The PNGs are not kept under public/ afterwards.
"""
import argparse, hashlib, json, os, subprocess, sys, tempfile

import numpy as np
from PIL import Image, features

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'lib'))
sys.dont_write_bytecode = True  # leave no __pycache__ beside the project's tool
from webp_convert import convert_one  # noqa: E402  (the project's one lossless WebP encoder)

SHEETS = 'public/assets/gallery/architecture/lightmaps'
RECORD = 'pipeline/blender/gallery_hall/lightmaps_webp_record.json'
SIZE = (1024, 1024)
CHANNELS = 'RGBA'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument('--from-ref')
    src.add_argument('--from-dir')
    args = ap.parse_args()

    sheets = []
    with tempfile.TemporaryDirectory() as tmp:
        for n in range(4):
            rel_png = f'{SHEETS}/pack_{n}.png'
            rel_webp = f'{SHEETS}/pack_{n}.webp'
            if args.from_ref:
                png = subprocess.run(['git', 'show', f'{args.from_ref}:{rel_png}'], cwd=ROOT, check=True, capture_output=True).stdout
            else:
                with open(os.path.join(args.from_dir, f'pack_{n}.png'), 'rb') as f:
                    png = f.read()
            png_path = os.path.join(tmp, f'pack_{n}.png')
            with open(png_path, 'wb') as f:
                f.write(png)
            dst = os.path.join(ROOT, rel_webp)
            res = convert_one({'src': png_path, 'dst': dst, 'allow_larger': False})
            if not res.get('ok') or res.get('skipped_larger'):
                raise SystemExit(f'pack_{n}: not written: {res}')

            with Image.open(png_path) as im:
                assert im.mode == 'RGBA' and im.size == SIZE, (n, im.mode, im.size)
                a = np.asarray(im, dtype=np.uint8).copy()
            with Image.open(dst) as im:
                assert im.mode == 'RGBA' and im.size == SIZE, (n, im.mode, im.size)
                b = np.asarray(im, dtype=np.uint8).copy()
            differing = {c: int(np.count_nonzero(a[..., k] != b[..., k])) for k, c in enumerate(CHANNELS)}
            if any(differing.values()):
                os.unlink(dst)
                raise SystemExit(f'pack_{n}: texels differ {differing}; WebP removed')
            with open(dst, 'rb') as f:
                webp = f.read()
            sheets.append({
                'sheet': n,
                'width': SIZE[0],
                'height': SIZE[1],
                'in': {'path': rel_png, 'bytes': len(png), 'sha256': sha(png)},
                'out': {'path': rel_webp, 'bytes': len(webp), 'sha256': sha(webp)},
                'texelsSha256': sha(a.tobytes()),
                'differingTexels': differing,
            })
            print(f'pack_{n}: {len(png)} B png {sha(png)} -> {len(webp)} B webp {sha(webp)} differing {differing}', flush=True)

    bytes_in = sum(s['in']['bytes'] for s in sheets)
    bytes_out = sum(s['out']['bytes'] for s in sheets)
    record = {
        'what': 'The hall\'s four baked torch-light sheets stored as lossless, exact WebP. Same size, same value in every channel of every texel.',
        'script': 'pipeline/blender/gallery_hall/reencode_lightmaps_webp.py',
        'encoder': 'tools/lib/webp_convert.py convert_one (Pillow WEBP, lossless, exact, quality 100, method 6)',
        'pillow': Image.__version__,
        'libwebp': features.version('webp'),
        'source': f'git ref {args.from_ref}' if args.from_ref else 'folder given with --from-dir',
        'bytesIn': bytes_in,
        'bytesOut': bytes_out,
        'bytesSaved': bytes_in - bytes_out,
        'sheets': sheets,
    }
    with open(os.path.join(ROOT, RECORD), 'w') as f:
        json.dump(record, f, indent=1)
        f.write('\n')
    print(f'total: {bytes_in} B -> {bytes_out} B, saved {bytes_in - bytes_out} B; record {RECORD}', flush=True)


if __name__ == '__main__':
    main()
