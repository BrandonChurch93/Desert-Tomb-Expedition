# Job 494xa, order 495ci: compares the frames of two returned job_first_draw_bt.py results that ran the same pieces
# on two builds (here 5018f17c against 1b2f7b8c), with no GPU and no browser.
#   python3 tools/measure-494xa/compare_heads_ci.py <unpacked folder of the old run> <unpacked folder of the new run>
# (folders as written by join_unpack.py: <piece>/sha256.txt with the sha256 of every frame as read on the T4, and the
# PNG frames that came back.) Per piece: frames on each side, frames with the same sha256 (the same bytes), and the
# ticks whose bytes differ. For every frame that came back as PNG on both sides: the count of pixels that differ in
# any of the three colour channels and the largest difference of 255.
import json
import os
import sys

import numpy as np
from PIL import Image

old, new = sys.argv[1], sys.argv[2]


def hashes(d):
    out = {}
    for line in open(os.path.join(d, "sha256.txt")):
        h, n = line.split()
        out[os.path.basename(n)] = h
    return out


for piece in sorted(set(os.listdir(old)) & set(os.listdir(new))):
    a, b = os.path.join(old, piece), os.path.join(new, piece)
    if not (os.path.isfile(os.path.join(a, "sha256.txt")) and os.path.isfile(os.path.join(b, "sha256.txt"))):
        continue
    ha, hb = hashes(a), hashes(b)
    ra, rb = json.load(open(os.path.join(a, "record.json"))), json.load(open(os.path.join(b, "record.json")))
    t0, step = ra.get("fromTick"), None
    shared = sorted(set(ha) & set(hb))
    same = [n for n in shared if ha[n] == hb[n]]
    diff = [n for n in shared if ha[n] != hb[n]]
    print(f"piece {piece}: frames {len(ha)} | {len(hb)}; shared {len(shared)}; the same bytes {len(same)}; not the same bytes {len(diff)}: {' '.join(diff[:40])}")
    for n in shared:
        fa, fb = os.path.join(a, n), os.path.join(b, n)
        if os.path.isfile(fa) and os.path.isfile(fb):
            x = np.asarray(Image.open(fa).convert("RGB")).astype(int)
            y = np.asarray(Image.open(fb).convert("RGB")).astype(int)
            d = np.abs(x - y).max(axis=2)
            print(f"   {n} (PNG on both sides, {x.shape[1]}x{x.shape[0]}): {int((d > 0).sum())} px differ, largest {int(d.max())} of 255; sha256 {'the same' if ha[n] == hb[n] else 'NOT the same'}; file bytes the same: {open(fa,'rb').read() == open(fb,'rb').read()}")
