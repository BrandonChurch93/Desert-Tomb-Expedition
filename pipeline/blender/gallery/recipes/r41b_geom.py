#!/usr/bin/env python3
"""Round 41B Geometry (NO bpy, pure Python/numpy glTF):
1. floor.glb (91,980 tris): Smaller, uneven worn flagstones of mixed sizes matching LOOK:
   - 24 unequal courses along 13.72 m (0.38..0.82 m, mean 0.57 m -> 10-12 visible courses!)
   - 10-12 irregular mixed-width flagstones across 8.80 m (0.45..1.22 m, mean 0.80 m -> 6-7 across 5.30 m aisle!)
   - Deeper recessed joints (-0.022 m) + worn chipped corners + per-flagstone lip/tilt (±0.006 m).
2. cobweb.glb (96 tris): Tighter, higher-tucked corner web sheets (no heavy low-hanging bunting span).
"""
from pathlib import Path
import numpy as np
import sys

sys.path.insert(0, str(Path("out/work").resolve()))
from r33b_geom import fbm2, hash2, pack_glb
from r34b_pass1 import update_manifest

ARCH = Path("public/assets/gallery/architecture")

# 24 unequal courses across v0 in [0..1] (13.72 m -> mean 0.572 m, range 0.38..0.82 m)
COURSE_WEIGHTS_R41 = np.array([
    0.72, 1.18, 0.84, 1.32, 0.78, 1.05,
    1.26, 0.68, 0.96, 1.22, 0.82, 1.14,
    0.74, 1.28, 0.90, 1.08, 0.76, 1.24,
    0.86, 1.16, 0.70, 1.30, 0.88, 1.04,
], dtype=np.float64)
COURSE_WEIGHTS_R41 /= COURSE_WEIGHTS_R41.sum()


def get_slab_layout_r41():
    """Return 24 unequal courses covering v0 in [0..1] (13.72 m), each with 10-12 mixed-size flagstones
    across u0 in [0..1] (8.80 m) -> ~6-7 uneven flagstones across the 5.30 m aisle!
    """
    rng = np.random.default_rng(4101)
    v_edges = np.concatenate([[0.0], np.cumsum(COURSE_WEIGHTS_R41)])
    v_edges[-1] = 1.0
    courses = []
    for ci in range(len(COURSE_WEIGHTS_R41)):
        n_slabs = int(rng.choice([10, 11, 12]))
        # Strong irregular mixed-size spread (narrow inserts 0.55x to wide flagstones 1.50x)
        w = rng.uniform(0.55, 1.50, size=n_slabs)
        w /= w.sum()
        stagger = (0.47 if (ci % 2 == 1) else 0.11) / n_slabs + rng.uniform(-0.03, 0.03)
        u_edges = np.concatenate([[0.0], np.cumsum(w)])
        u_edges[-1] = 1.0
        courses.append({
            "v0": float(v_edges[ci]),
            "v1": float(v_edges[ci + 1]),
            "stagger": float(stagger % 1.0),
            "u_edges": u_edges,
            "n_slabs": n_slabs,
        })
    return courses


def eval_slab_field_r41(u0, v0, courses):
    """Evaluate signed distance to nearest joint (metres), corner distance, and per-flagstone attributes."""
    W_M = 8.80
    L_M = 13.72
    shape = u0.shape
    dm_m = np.full(shape, 9.9, dtype=np.float64)
    corner_m = np.full(shape, 9.9, dtype=np.float64)
    stone_h = np.zeros(shape, dtype=np.float64)
    stone_tilt = np.zeros(shape, dtype=np.float64)
    stone_tone = np.zeros(shape, dtype=np.float64)
    stone_warm = np.zeros(shape, dtype=np.float64)
    stone_stain = np.zeros(shape, dtype=np.float64)
    stone_crack = np.zeros(shape, dtype=np.float64)
    j_scale = np.ones(shape, dtype=np.float64)

    # Organic hand-dressed stone chisel wobble (±0.011 m)
    wob_u = (fbm2(u0 * 18.0, v0 * 28.0, octaves=3, seed=4111) - 0.5) * 0.020
    wob_v = (fbm2(u0 * 24.0, v0 * 18.0, octaves=3, seed=4112) - 0.5) * 0.018
    n_crk = fbm2(u0 * 32.0, v0 * 44.0, octaves=3, seed=4115)

    v_wrap = np.mod(v0, 1.0)
    for ci, c in enumerate(courses):
        v_lo, v_hi = c["v0"], c["v1"]
        if ci == len(courses) - 1:
            m = (v_wrap >= v_lo) & (v_wrap <= v_hi)
        else:
            m = (v_wrap >= v_lo) & (v_wrap < v_hi)
        if not np.any(m):
            continue
        uv_m = np.mod(u0[m] + c["stagger"], 1.0)
        vv_m = v_wrap[m]
        ue = c["u_edges"]
        si = np.clip(np.searchsorted(ue, uv_m, side="right") - 1, 0, c["n_slabs"] - 1)
        u_lo = ue[si]
        u_hi = ue[si + 1]

        du_l = (uv_m - u_lo) * W_M + wob_u[m]
        du_r = (u_hi - uv_m) * W_M - wob_u[m]
        dv_b = (vv_m - v_lo) * L_M + wob_v[m]
        dv_t = (v_hi - vv_m) * L_M - wob_v[m]

        du = np.minimum(du_l, du_r)
        dv = np.minimum(dv_b, dv_t)
        dm_m[m] = np.maximum(0.0, np.minimum(du, dv))
        corner_m[m] = np.hypot(np.maximum(0.0, du), np.maximum(0.0, dv))

        # Per-flagstone deterministic attributes
        h1 = hash2(si, np.full_like(si, ci), seed=4121)
        h2 = hash2(si, np.full_like(si, ci), seed=4122)
        h3 = hash2(si, np.full_like(si, ci), seed=4123)
        h4 = hash2(si, np.full_like(si, ci), seed=4124)
        h5 = hash2(si, np.full_like(si, ci), seed=4125)

        stone_h[m] = (h1 - 0.5) * 0.011  # ±5.5 mm worn uneven settling
        u_mid = 0.5 * (u_lo + u_hi)
        v_mid = 0.5 * (v_lo + v_hi)
        stone_tilt[m] = (h2 - 0.5) * 0.008 * ((uv_m - u_mid) / np.maximum(0.02, u_hi - u_lo)) \
                      + (h3 - 0.5) * 0.006 * ((vv_m - v_mid) / np.maximum(0.02, v_hi - v_lo))
        stone_tone[m] = (h2 - 0.5) * 2.0
        stone_warm[m] = (h3 - 0.5) * 2.0
        stone_stain[m] = h4
        j_scale[m] = 0.72 + 0.65 * h5

        # Subtle diagonal/branching cracks across ~35% of flagstones
        has_crk = h1 > 0.65
        crk_line = np.abs((uv_m - u_mid) * 1.1 + (vv_m - v_mid) * (0.7 if ci % 2 == 0 else -0.7) + (n_crk[m] - 0.5) * 0.04)
        stone_crack[m] = np.where(has_crk, np.clip((0.0038 - crk_line) / 0.0038, 0.0, 1.0), 0.0)

    return dm_m, corner_m, stone_h, stone_tilt, stone_tone, stone_warm, stone_stain, stone_crack, j_scale


def build_floor_glb_r41():
    """Rebuild floor.glb (91,980 tris) with smaller uneven mixed-size flagstones & deeper recessed joints."""
    nx, nz = 146, 315  # 146 * 315 * 2 = 91,980 tris (exact same budget as R37-R40!)
    xs = np.linspace(-4.4, 4.4, nx + 1)
    zs = np.linspace(-17.15, 17.15, nz + 1)
    xx, zz = np.meshgrid(xs, zs)  # (nz+1, nx+1)

    # Exact UV0 & UV1 convention matching floor_* maps & lightmaps
    u0 = (xx + 4.4) / 8.8
    v0 = (17.15 - zz) / 13.72
    u1 = (xx + 4.4) / 8.8
    v1 = (17.15 - zz) / 34.3

    courses = get_slab_layout_r41()
    dm_m, corner_m, stone_h, stone_tilt, _, _, _, stone_crack, j_scale = eval_slab_field_r41(u0, v0, courses)

    n_chip = fbm2(u0 * 48.0, v0 * 64.0, octaves=3, seed=4131)
    n_wear = fbm2(u0 * 12.0, v0 * 16.0, octaves=3, seed=4132)

    jw = 0.011 * j_scale
    joint_dip = np.clip((jw - dm_m) / np.maximum(0.005, jw), 0.0, 1.0) ** 1.25
    corner_chip = np.clip((0.055 - corner_m) / 0.055, 0.0, 1.0) * np.clip((n_chip - 0.35) / 0.45, 0.0, 1.0)

    yy = (
        stone_h
        + stone_tilt
        - 0.022 * joint_dip
        - 0.011 * corner_chip
        - 0.005 * stone_crack
        + 0.003 * (n_wear - 0.5)
    )

    pos = np.stack([xx, yy, zz], axis=-1).reshape(-1, 3).astype(np.float32)
    uv0 = np.stack([u0, v0], axis=-1).reshape(-1, 2).astype(np.float32)
    uv1 = np.stack([u1, v1], axis=-1).reshape(-1, 2).astype(np.float32)

    # Compute smooth vertex normals from height grid
    dx = 8.8 / nx
    dz = 34.3 / nz
    dy_dx = np.gradient(yy, dx, axis=1)
    dy_dz = np.gradient(yy, dz, axis=0)
    nrm = np.stack([-dy_dx, np.ones_like(yy), -dy_dz], axis=-1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True) + 1e-8
    nrm = nrm.reshape(-1, 3).astype(np.float32)

    # Triangle indices
    r = np.arange(nz)[:, None]
    c = np.arange(nx)[None, :]
    stride = nx + 1
    i0 = (r * stride + c).ravel()
    i1 = i0 + 1
    i2 = i0 + stride
    i3 = i2 + 1
    tris = np.stack([i0, i2, i1, i1, i2, i3], axis=-1).reshape(-1).astype(np.uint32)

    pack_glb(ARCH / "floor.glb", pos, nrm, uv0, uv1, tris, name="floor")
    print(f"1: floor.glb R41B built ({len(tris)//3:,d} tris, y=[{yy.min():.4f}, {yy.max():.4f}])")


def build_cobweb_glb_r41():
    """Rebuild cobweb.glb (96 tris): tucked higher near capital corners, minimal vertical sag (no heavy bunting!)."""
    nu, nv = 12, 4  # 12 * 4 * 2 = 96 tris
    u = np.linspace(0.0, 1.0, nu + 1)
    v = np.linspace(0.0, 1.0, nv + 1)
    uu, vv = np.meshgrid(u, v)  # (nv+1, nu+1)

    # Original span: z in [-1.05, 1.45], y in [4.136, 4.60], x in [0.35, 0.593]
    # Tuck higher (y in [4.36, 4.60]) and scalloped into small corner pockets near ends (u~0 and u~1)
    zz = -1.05 + uu * 2.50
    corner_pocket = np.maximum(np.exp(-((uu - 0.10) / 0.18) ** 2), np.exp(-((uu - 0.90) / 0.18) ** 2))
    drop = 0.05 + 0.19 * corner_pocket
    yy = 4.60 - vv * drop
    xx = 0.35 + 0.22 * np.sin(uu * np.pi) * (0.4 + 0.6 * vv)

    pos = np.stack([xx, yy, zz], axis=-1).reshape(-1, 3).astype(np.float32)
    uv0 = np.stack([uu, vv], axis=-1).reshape(-1, 2).astype(np.float32)
    uv1 = uv0.copy()
    nrm = np.tile(np.array([-1.0, 0.0, 0.0], dtype=np.float32), (len(pos), 1))

    r = np.arange(nv)[:, None]
    c = np.arange(nu)[None, :]
    stride = nu + 1
    i0 = (r * stride + c).ravel()
    i1 = i0 + 1
    i2 = i0 + stride
    i3 = i2 + 1
    tris = np.stack([i0, i2, i1, i1, i2, i3], axis=-1).reshape(-1).astype(np.uint32)

    pack_glb(ARCH / "cobweb.glb", pos, nrm, uv0, uv1, tris, name="cobweb")
    print(f"4: cobweb.glb R41B built ({len(tris)//3:,d} tris, y=[{yy.min():.3f}, {yy.max():.3f}])")


if __name__ == "__main__":
    build_floor_glb_r41()
    build_cobweb_glb_r41()
    update_manifest()
