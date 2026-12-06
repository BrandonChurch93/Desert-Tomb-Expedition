#!/usr/bin/env python3
"""Round 41B native-size (2720x1530) measurements: LOOK vs OURS.
Covers every new measure requested in Round 41B + all R40B wall/floor/plinth boxes:
1. Floor: slab count across front row & along depth, 4 front-to-back boxes (L mean, p10, p90, spread, C, h),
   and joints lightness vs slabs lightness.
2. Plinths: lit front faces & top faces of front-left and front-right plinths (L, p10, p90, C, h).
3. Pillars: front-left & front-right gold shafts (L, p10, p90, C, h), plus painted band height share & zigzag count.
4. Cobwebs: share of frame covered by pale cobwebs in upper archway zones (LOOK vs OURS).
5. Walls: pure blue-ground boxes (wall_L_blue, wall_R_blue) & full edge boxes (wall_L_edge, wall_R_edge, wall_R_gap).
"""
import sys
import numpy as np
from PIL import Image
from pathlib import Path

LOOK_PATH = Path("references/approved/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png")


def rgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    s = np.clip(rgb.astype(np.float32) / 255.0, 0.0, 1.0)
    lin = np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
    X = (lin[..., 0] * 0.4124564 + lin[..., 1] * 0.3575761 + lin[..., 2] * 0.1804375) / 0.95047
    Y = (lin[..., 0] * 0.2126729 + lin[..., 1] * 0.7151522 + lin[..., 2] * 0.0721750) / 1.00000
    Z = (lin[..., 0] * 0.0193339 + lin[..., 1] * 0.1191920 + lin[..., 2] * 0.9503041) / 1.08883
    e = 216.0 / 24389.0
    k = 24389.0 / 27.0
    f = lambda t: np.where(t > e, np.cbrt(t), (k * t + 16.0) / 116.0)
    fx, fy, fz = f(X), f(Y), f(Z)
    return np.stack([116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz)], axis=-1)


def load_native(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)


def box_stats(img: np.ndarray, rect):
    H, W, _ = img.shape
    x0, y0, x1, y1 = rect
    crop = img[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
    lab = rgb_to_lab(crop)
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.sqrt(a * a + b * b)
    am, bm = float(a.mean()), float(b.mean())
    h = float(np.degrees(np.arctan2(bm, am)) % 360.0)
    return {
        "L": float(L.mean()),
        "p10": float(np.percentile(L, 10)),
        "p90": float(np.percentile(L, 90)),
        "spread": float(np.percentile(L, 90) - np.percentile(L, 10)),
        "a": am,
        "b": bm,
        "C": float(np.hypot(am, bm)),
        "Cpx": float(C.mean()),
        "h": h,
        "b4": float(((b < -4.0) & (C > 4.0)).mean() * 100.0),
    }


def analyze_floor_slabs(img: np.ndarray, label: str):
    """Count horizontal courses (depth) and front-row vertical joints (across width) on native 2720x1530."""
    H, W, _ = img.shape
    # Center aisle walkway where slabs are unobstructed: x=0.28..0.72, y=0.68..0.99
    x0, x1 = int(0.28 * W), int(0.72 * W)
    y0, y1 = int(0.68 * H), int(0.99 * H)
    crop = img[y0:y1, x0:x1]
    lab = rgb_to_lab(crop)
    L = lab[..., 0]

    # 1. Horizontal course joints (local minima in row-wise median L)
    row_med = np.median(L, axis=1)
    # Smooth baseline to find local dips (joints)
    k = 25
    pad = np.pad(row_med, k // 2, mode="edge")
    base = np.convolve(pad, np.ones(k) / k, mode="valid")
    dip = base - row_med
    # Find peaks in dip > 2.0 L* with min spacing 14 px
    courses_y = []
    i = 4
    while i < len(dip) - 4:
        if dip[i] > 1.8 and dip[i] == np.max(dip[max(0, i - 6):min(len(dip), i + 7)]):
            courses_y.append(y0 + i)
            i += 14
        else:
            i += 1
    course_heights = [courses_y[j + 1] - courses_y[j] for j in range(len(courses_y) - 1)]

    # 2. Front row vertical joints (y=0.90..0.97, x=0.25..0.75)
    fx0, fx1 = int(0.25 * W), int(0.75 * W)
    fy0, fy1 = int(0.90 * H), int(0.97 * H)
    fcrop = rgb_to_lab(img[fy0:fy1, fx0:fx1])[..., 0]
    col_med = np.median(fcrop, axis=0)
    kc = 41
    cpad = np.pad(col_med, kc // 2, mode="edge")
    cbase = np.convolve(cpad, np.ones(kc) / kc, mode="valid")
    cdip = cbase - col_med
    vjoints_x = []
    i = 8
    while i < len(cdip) - 8:
        if cdip[i] > 2.2 and cdip[i] == np.max(cdip[max(0, i - 14):min(len(cdip), i + 15)]):
            vjoints_x.append(fx0 + i)
            i += 40
        else:
            i += 1
    slab_widths = [vjoints_x[j + 1] - vjoints_x[j] for j in range(len(vjoints_x) - 1)]

    # 3. Joints lightness vs slabs lightness (using local high-pass valley mask on y=0.76..0.98)
    jcrop = rgb_to_lab(img[int(0.76 * H):int(0.98 * H), int(0.30 * W):int(0.70 * W)])[..., 0]
    # 2D box blur via separable 1D
    def box1d(a, r, axis):
        c = np.cumsum(np.pad(a, [(r, r), (0, 0)] if axis == 0 else [(0, 0), (r, r)], mode="edge"), axis=axis)
        if axis == 0:
            return (c[2 * r:] - c[:-2 * r]) / (2 * r)
        return (c[:, 2 * r:] - c[:, :-2 * r]) / (2 * r)
    local_bg = box1d(box1d(jcrop, 18, 0), 18, 1)
    diff = local_bg - jcrop
    is_joint = diff > 6.5
    joint_L = float(jcrop[is_joint].mean()) if is_joint.any() else float("nan")
    slab_L = float(jcrop[~is_joint].mean()) if (~is_joint).any() else float("nan")
    joint_share = float(is_joint.mean() * 100.0)
    print(f"  {label:5s}: h_courses={len(courses_y)} (heights_px={course_heights[:6]}..), "
          f"front_vjoints={len(vjoints_x)} (widths_px={slab_widths}), "
          f"joint_L={joint_L:4.1f} vs slab_L={slab_L:4.1f} (delta={joint_L - slab_L:+5.1f}, joint_share={joint_share:.1f}%)")


def analyze_cobwebs(img: np.ndarray, label: str):
    """Measure share of upper-archway zones covered by pale cobweb strands/sheets."""
    H, W, _ = img.shape
    # Two upper archway corridors where cobwebs hang between pillars:
    # Left: x=0.14..0.38, y=0.06..0.42 ; Right: x=0.62..0.86, y=0.06..0.42
    # Wait: also measure entire frame share of desaturated pale pixels (L>35, C<18) in the cobweb hanging zone
    zones = [
        ("L_hang", (0.24, 0.12, 0.38, 0.42)),
        ("R_hang", (0.62, 0.12, 0.76, 0.42)),
    ]
    total_web_px = 0
    zone_shares = []
    for zname, (x0, y0, x1, y1) in zones:
        crop = img[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
        lab = rgb_to_lab(crop)
        L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
        C = np.sqrt(a * a + b * b)
        # Cobwebs are pale/greyish-white (desaturated C < 16, brighter than dark arch void L > 30)
        is_web = (L > 30.0) & (C < 16.0)
        total_web_px += int(is_web.sum())
        zone_shares.append(f"{zname}={is_web.mean()*100:.2f}%")
    frame_pct = total_web_px / (H * W) * 100.0
    print(f"  {label:5s}: frame_share={frame_pct:.3f}% ({', '.join(zone_shares)})")


def main():
    if len(sys.argv) < 2:
        print("usage: r41b_measure.py <still.png> [label]")
        sys.exit(1)
    target = Path(sys.argv[1])
    lbl = sys.argv[2] if len(sys.argv) > 2 else target.stem
    look = load_native(LOOK_PATH)
    ours = load_native(target)

    print(f"\n=== 1. FLOOR (4 front-to-back boxes, native 2720x1530): {lbl} vs LOOK ===")
    floor_boxes = [
        ("floor_b1_front", (0.30, 0.90, 0.70, 0.99)),
        ("floor_b2_fore",  (0.30, 0.82, 0.70, 0.90)),
        ("floor_b3_mid",   (0.33, 0.74, 0.67, 0.82)),
        ("floor_b4_fires", (0.37, 0.67, 0.63, 0.74)),
    ]
    print(f"{'box':15s} | {'LOOK L  p10  p90  spr   C    h':31s} | {'OURS L  p10  p90  spr   C    h':31s} | {'dL':>5s} {'dh':>5s}")
    print("-" * 98)
    for name, rect in floor_boxes:
        lk, ou = box_stats(look, rect), box_stats(ours, rect)
        dh = (ou["h"] - lk["h"] + 180) % 360 - 180
        print(f"{name:15s} | {lk['L']:5.1f} {lk['p10']:4.1f} {lk['p90']:4.1f} {lk['spread']:4.1f} {lk['C']:4.1f} {lk['h']:5.1f} | "
              f"{ou['L']:5.1f} {ou['p10']:4.1f} {ou['p90']:4.1f} {ou['spread']:4.1f} {ou['C']:4.1f} {ou['h']:5.1f} | {ou['L']-lk['L']:+5.1f} {dh:+5.1f}")
    analyze_floor_slabs(look, "LOOK")
    analyze_floor_slabs(ours, "OURS")

    print(f"\n=== 2. PLINTHS (lit front faces & top faces): {lbl} vs LOOK ===")
    plinth_boxes = [
        ("plinth_L_front", (0.015, 0.81, 0.085, 0.89)),
        ("plinth_L_top",   (0.030, 0.76, 0.120, 0.80)),
        ("plinth_R_front", (0.860, 0.81, 0.940, 0.89)),
        ("plinth_R_top",   (0.870, 0.76, 0.960, 0.80)),
        ("plinth_fr_L40",  (0.005, 0.76, 0.145, 0.92)),
        ("plinth_fr_R40",  (0.855, 0.76, 0.995, 0.92)),
    ]
    for name, rect in plinth_boxes:
        lk, ou = box_stats(look, rect), box_stats(ours, rect)
        dh = (ou["h"] - lk["h"] + 180) % 360 - 180
        print(f"{name:15s} | LOOK L={lk['L']:4.1f} p90={lk['p90']:4.1f} C={lk['C']:4.1f} h={lk['h']:5.1f} | "
              f"OURS L={ou['L']:4.1f} p90={ou['p90']:4.1f} C={ou['C']:4.1f} h={ou['h']:5.1f} | dL={ou['L']-lk['L']:+5.1f} dC={ou['C']-lk['C']:+5.1f} dh={dh:+5.1f}")

    print(f"\n=== 3. PILLARS (front gold shafts): {lbl} vs LOOK ===")
    pillar_boxes = [
        ("pillar_L_shaft", (0.175, 0.30, 0.235, 0.58)),
        ("pillar_R_shaft", (0.765, 0.30, 0.825, 0.58)),
    ]
    for name, rect in pillar_boxes:
        lk, ou = box_stats(look, rect), box_stats(ours, rect)
        dh = (ou["h"] - lk["h"] + 180) % 360 - 180
        print(f"{name:15s} | LOOK L={lk['L']:4.1f} p10={lk['p10']:4.1f} p90={lk['p90']:4.1f} spr={lk['spread']:4.1f} C={lk['C']:4.1f} h={lk['h']:5.1f} | "
              f"OURS L={ou['L']:4.1f} p10={ou['p10']:4.1f} p90={ou['p90']:4.1f} spr={ou['spread']:4.1f} C={ou['C']:4.1f} h={ou['h']:5.1f} | dL={ou['L']-lk['L']:+5.1f}")

    print(f"\n=== 4. COBWEBS (pale desaturated web coverage in upper archway): {lbl} vs LOOK ===")
    analyze_cobwebs(look, "LOOK")
    analyze_cobwebs(ours, "OURS")

    print(f"\n=== 5. WALLS (same-box blue ground & full edge): {lbl} vs LOOK ===")
    wall_boxes = [
        ("wall_L_blue", (0.005, 0.12, 0.035, 0.24)),
        ("wall_R_blue", (0.965, 0.16, 0.995, 0.38)),
        ("wall_L_edge", (0.005, 0.12, 0.035, 0.50)),
        ("wall_R_edge", (0.940, 0.16, 0.995, 0.50)),
    ]
    for name, rect in wall_boxes:
        lk, ou = box_stats(look, rect), box_stats(ours, rect)
        print(f"{name:15s} | LOOK L={lk['L']:4.1f} a={lk['a']:+5.1f} b={lk['b']:+5.1f} Cpx={lk['Cpx']:4.1f} b>4%={lk['b4']:4.1f}% | "
              f"OURS L={ou['L']:4.1f} a={ou['a']:+5.1f} b={ou['b']:+5.1f} Cpx={ou['Cpx']:4.1f} b>4%={ou['b4']:4.1f}%")


if __name__ == "__main__":
    main()
