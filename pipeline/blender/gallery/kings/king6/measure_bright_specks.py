"""King 6, follow-up 16: bright specks on the face in the hall's face still, by measure.

    python3 pipeline/blender/gallery/kings/king6/measure_bright_specks.py <face still> [<face still> ...]

Reads the stills only; draws nothing. The window is the face's skin in the hall's face view at 2720x1530, from the
eyes' height down to the beard's upper edge, between the strips before the ears: columns 1200 to 1620, rows 560 to
770, CHOSEN from the view's fixed framing. The two eyes with their lid rims are left out (the rims are bright lines
by form, not specks: columns 1204 to 1375, rows 571 to 666; columns 1442 to 1604, rows 587 to 678). A speck is a
group of 2 to 60 joined pixels whose brightness (linear luminance) stands over 1.6 times the median of the 31 by 31
pixels round it (CHOSEN). Prints the count, the share of the window and each speck's place (column, row).
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

X0, X1, Y0, Y1 = 1200, 1620, 560, 770
EYES = ((1204, 1375, 571, 666), (1442, 1604, 587, 678))


def lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


for path in sys.argv[1:]:
    im = np.asarray(Image.open(path).convert("RGB"), dtype=np.float64)
    if im.shape[1] != 2720 or im.shape[0] != 1530:
        print(path, "not 2720x1530: skipped")
        continue
    lum = 0.2126 * lin(im[..., 0]) + 0.7152 * lin(im[..., 1]) + 0.0722 * lin(im[..., 2])
    pad = 20
    win = lum[Y0 - pad:Y1 + pad, X0 - pad:X1 + pad]
    med = ndimage.median_filter(win, size=31)
    hot = (win > 1.6 * med)[pad:-pad, pad:-pad]
    for (a0, a1, b0, b1) in EYES:
        hot[b0 - Y0:b1 - Y0, a0 - X0:a1 - X0] = False
    lab, n = ndimage.label(hot)
    sizes = ndimage.sum(hot, lab, index=np.arange(1, n + 1)) if n else np.array([])
    keep = (sizes >= 2) & (sizes <= 60)
    print(f"{path.split('/')[-1]} (hall, face): bright specks {int(keep.sum())}, their pixels {int(sizes[keep].sum()) if n else 0}, "
          f"share of the window {float(sizes[keep].sum()) / hot.size if n else 0.0:.5f}; larger bright forms {int((sizes > 60).sum())}")
    if n:
        cm = ndimage.center_of_mass(hot, lab, index=np.arange(1, n + 1)[keep])
        print("   places:", [(int(c[1]) + X0, int(c[0]) + Y0) for c in cm])
