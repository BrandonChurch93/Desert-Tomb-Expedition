"""King 2: the horn at its root, read from a mask of the right horn seen from the front (the sheet's, or the mesh's
drawn as a mask by code): in each column just outside the cap, the mask's run down from its top edge (a break of up
to 0.008 H, a dark groove, does not end it), its top and its lower end, as fractions of H. No mark is drawn."""
import horn_stations as HS

COLS = (0.078, 0.082, 0.086, 0.090)


def root(mask, cx, hpx, y_sole):
    out = {}
    for v in COLS:
        col = mask[:, int(round(cx + v * hpx))]
        n = HS.run(col, +1, gap=int(0.008 * hpx))
        idx = [i for i in range(len(col)) if col[i]]
        top = (y_sole - idx[0]) / hpx if idx else None
        out["x %.3f" % v] = {"thickness": round(n / hpx, 4), "top": round(top, 4) if idx else None,
                             "lower_end": round(top - n / hpx, 4) if idx else None}
    return out
