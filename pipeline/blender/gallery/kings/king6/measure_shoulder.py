"""King 6: the shoulder line, the sheet against the mesh (the lead's follow-up of Dec 3, 8:03 AM MT). No picture is
opened and no line is drawn: the numbers come from the two outline tables, widths_table.json (the sheet's outline,
measure_widths.py) and widths_built.json (the mesh's outline from the front, measure_mesh_widths.py), both in steps of
0.005 H.

  python3 pipeline/blender/gallery/kings/king6/measure_shoulder.py        # -> shoulder_table.json

In fractions of H (soles to the crown's top):
  - the neck's base: the highest height at which the outline's half width passes 0.060 (the beard's half width at the
    chin, 0.042, and 0.018 more: the outline has left the beard and runs out along the shoulder's top line);
  - the shoulder corner: below it, the height at which the outline turns from the top line into the side line (its
    run outward per rise falls under 1: the slope passes 45 degrees);
  - the corner's drop under the neck's base, and the top line's lean.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))


def shoulder(half):
    zs = sorted(half, reverse=True)                      # from the top down
    neck = None
    for za, zb in zip(zs, zs[1:]):
        if half[za] < 0.060 <= half[zb]:
            neck = za - (za - zb) * (0.060 - half[za]) / (half[zb] - half[za])
            break
    corner = None
    for za, zb, zc in zip(zs, zs[1:], zs[2:]):
        if zb > neck:
            continue
        s1 = (half[zb] - half[za]) / (za - zb)           # run outward per rise, above this row
        s2 = (half[zc] - half[zb]) / (zb - zc)           # and under it
        if s1 >= 1.0 > s2:
            corner = zb + (zb - zc) * (1.0 - s2) / (s1 - s2) * 0.5 - (za - zb) * (s1 - 1.0) / (s1 - s2) * 0.5
            cw = half[zb]
            break
    return {"neck_base_z": round(neck, 4), "corner_z": round(corner, 4), "corner_half_w": round(cw, 4),
            "corner_drop_under_neck_base": round(neck - corner, 4),
            "top_line_lean_degrees": round(math.degrees(math.atan2(neck - corner, cw - 0.060)), 1)}


if __name__ == "__main__":
    sheet = {float(k): v["width"] / 2.0 for k, v in json.load(open(os.path.join(HERE, "widths_table.json")))["profile"].items()}
    mesh = {float(k): v / 2.0 for k, v in json.load(open(os.path.join(HERE, "widths_built.json")))["profile_built"].items()}
    res = {"sheet": shoulder(sheet), "mesh": shoulder(mesh)}
    res["difference_in_drop"] = round(res["mesh"]["corner_drop_under_neck_base"] - res["sheet"]["corner_drop_under_neck_base"], 4)
    res["outline_half_widths_0.740_to_0.690"] = {f"{z:.3f}": [round(sheet[z], 4), round(mesh[z], 4)] for z in sorted(sheet, reverse=True)[:11]}
    json.dump(res, open(os.path.join(HERE, "shoulder_table.json"), "w"), indent=1)
    print(json.dumps(res))
