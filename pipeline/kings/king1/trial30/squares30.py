"""Round 30 trial maps (not installed), kept whole on the work branch in a small form.

Trial M changes King 1's three 4096 maps only inside four 256 squares at (1992,168), (3240,232), (3752,392), (1544,1608) (x, y of the top left corner).
    python3 squares30.py cut <installed maps folder> <trial maps folder> <set folder here>     cuts the four squares of each map and checks them
    python3 squares30.py join <installed maps folder> <set folder here> <out folder>           writes the full trial maps again from the installed maps
`cut` proves the form is whole: installed map + the four squares gives the trial map's pixels back, equal in every pixel (printed true), and it
writes `set.json` with the sha256 of the full trial files as they were drawn and of the installed files they were made from.
"""
import sys, os, json, hashlib
import numpy as np
from PIL import Image
SQ = [(1992, 168), (3240, 232), (3752, 392), (1544, 1608)]; N = 256; MAPS = ('albedo', 'normal', 'orm')
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()


def main():
    if sys.argv[1] == 'cut':
        inst, trial, here = sys.argv[2:5]; os.makedirs(here, exist_ok=True); log = {'squares_xy': SQ, 'square_size': N, 'maps': {}}
        for m in MAPS:
            a, b = np.array(Image.open(os.path.join(inst, 'king_left1_%s.png' % m))), np.array(Image.open(os.path.join(trial, 'king_left1_%s.png' % m))); c = a.copy()
            for k, (x, y) in enumerate(SQ):
                Image.fromarray(b[y:y + N, x:x + N]).save(os.path.join(here, 'sq%d_%s.png' % (k, m))); c[y:y + N, x:x + N] = np.array(Image.open(os.path.join(here, 'sq%d_%s.png' % (k, m))))
            log['maps'][m] = {'trial_sha256': sha(os.path.join(trial, 'king_left1_%s.png' % m)), 'installed_sha256': sha(os.path.join(inst, 'king_left1_%s.png' % m)), 'shape': list(b.shape),
                              'installed_plus_squares_equals_trial_pixels': bool(np.array_equal(c, b)), 'pixels_changed_from_installed': int((a != b).any(-1).sum() if a.ndim == 3 else (a != b).sum())}
        json.dump(log, open(os.path.join(here, 'set.json'), 'w'), indent=1); print(json.dumps(log, indent=1))
    else:
        inst, here, out = sys.argv[2:5]; os.makedirs(out, exist_ok=True)
        for m in MAPS:
            im = Image.open(os.path.join(inst, 'king_left1_%s.png' % m)); a = np.array(im)
            for k, (x, y) in enumerate(SQ): a[y:y + N, x:x + N] = np.array(Image.open(os.path.join(here, 'sq%d_%s.png' % (k, m))))
            Image.fromarray(a).save(os.path.join(out, 'king_left1_%s.png' % m)); print(m, a.shape)


if __name__ == '__main__':
    main()
