#!/usr/bin/env python3
"""Generate the tracked 256x128 RGBA contact-shadow & dust-collar atlas for the Giant Scorpion.

Produces one deterministic 2:1 side-by-side PNG atlas under public/assets/creatures/scorpion/:
  - scorpion_dust_atlas.png (256x128 RGBA, <= 55,000 B cap)
    Left tile  u in [0.0, 0.5]: 8-foot multi-point contact shadow + settled sand drifts
    Right tile u in [0.5, 1.0]: displaced sand-clump collars & pebbles around planted tarsus tips

Tints the sand drifts and dust collars from the gallery floor sand albedo
(public/assets/gallery/architecture/maps/sand_albedo.png) so the FX matches the
sunlit gallery flagstones. Uses only Pillow + standard library (no bpy).
"""

from __future__ import annotations

import hashlib
import math
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
SAND_ALBEDO_PATH = REPO_ROOT / "public/assets/gallery/architecture/maps/sand_albedo.png"
OUT_DIR = REPO_ROOT / "public/assets/creatures/scorpion"
OUT_ATLAS = OUT_DIR / "scorpion_dust_atlas.png"

ATLAS_W = 256
ATLAS_H = 128
CAP_BYTES = 55_000

HIP_Z = (0.76, 0.32, -0.14, -0.60)
REST_FOOT_Z = (1.34, 0.54, -0.26, -1.06)
REST_FOOT_X_MAG = (2.04, 2.24, 2.20, 1.98)


def clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else hi if v > hi else v


def dust_hash(ix: int, iy: int) -> float:
    n = math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123
    return n - math.floor(n)


def dust_noise(px: float, py: float) -> float:
    ix = math.floor(px)
    iy = math.floor(py)
    fx = px - ix
    fy = py - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = dust_hash(ix, iy)
    b = dust_hash(ix + 1, iy)
    c = dust_hash(ix, iy + 1)
    d = dust_hash(ix + 1, iy + 1)
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy


def dust_fbm(px: float, py: float) -> float:
    return (
        0.55 * dust_noise(px, py)
        + 0.30 * dust_noise(px * 2.1 + 7.3, py * 2.1 + 3.1)
        + 0.15 * dust_noise(px * 4.3 + 13.7, py * 4.3 + 9.2)
    )


def sample_gallery_sand_rgb() -> tuple[float, float, float]:
    """Sample mean warm sandstone RGB from gallery sand_albedo.png (fallback to ochre)."""
    if not SAND_ALBEDO_PATH.exists():
        return (216.0, 168.0, 106.0)
    im = Image.open(SAND_ALBEDO_PATH).convert("RGB").resize((32, 32), Image.Resampling.BILINEAR)
    px = list(im.getdata())
    n = len(px)
    r = sum(p[0] for p in px) / n
    g = sum(p[1] for p in px) / n
    b = sum(p[2] for p in px) / n
    # Lift slightly to match sunlit gallery flagstone crests
    scale = 216.0 / max(r, 1.0)
    return (
        clamp(r * scale, 180.0, 232.0),
        clamp(g * scale, 140.0, 188.0),
        clamp(b * scale, 88.0, 124.0),
    )


def build_atlas() -> Image.Image:
    sand_r, sand_g, sand_b = sample_gallery_sand_rgb()
    shadow_w = 5.0
    shadow_d = 3.4
    shadow_half_w = shadow_w * 0.5
    shadow_half_d = shadow_d * 0.5

    img = Image.new("RGBA", (ATLAS_W, ATLAS_H))
    pixels = img.load()

    for y in range(ATLAS_H):
        ny = (y / (ATLAS_H - 1)) * 2.0 - 1.0
        for x in range(ATLAS_W):
            if x < ATLAS_H:
                # Left tile: 8-foot multi-point contact shadow + settled sand drifts
                nx = (x / (ATLAS_H - 1)) * 2.0 - 1.0
                local_x = nx * shadow_half_w
                local_z = -ny * shadow_half_d

                thorax_r2 = (local_x / 0.54) ** 2 + ((local_z + 0.04) / 0.72) ** 2
                abdomen_r2 = (local_x / 0.48) ** 2 + ((local_z + 0.44) / 0.68) ** 2
                body_mid_r2 = (local_x / 0.92) ** 2 + ((local_z + 0.06) / 1.05) ** 2
                body_pen_r2 = (local_x / 1.72) ** 2 + ((local_z - 0.02) / 1.48) ** 2

                thorax_a = math.exp(-thorax_r2 * 2.10) * 0.78
                abdomen_a = math.exp(-abdomen_r2 * 2.00) * 0.68
                body_mid_a = math.exp(-body_mid_r2 * 1.45) * 0.46
                body_pen_a = math.exp(-body_pen_r2 * 1.15) * 0.24
                body_a = min(
                    0.90,
                    1.0 - (1.0 - thorax_a) * (1.0 - abdomen_a) * (1.0 - body_mid_a) * (1.0 - body_pen_a),
                )

                abs_x = abs(local_x)
                claw_r2 = ((abs_x - 1.46) / 0.96) ** 2 + ((local_z - 1.32) / 0.72) ** 2
                claw_a = math.exp(-claw_r2 * 1.35) * 0.22

                foot_a = 0.0
                foot_pin = 0.0
                foot_core = 0.0
                leg_band_a = 0.0
                foot_dust_rim = 0.0
                for i in range(4):
                    hx = 0.46
                    hz = HIP_Z[i]
                    fx = REST_FOOT_X_MAG[i]
                    fz = REST_FOOT_Z[i]
                    dx = abs_x - fx
                    dz = local_z - fz
                    front_boost = 1.24 if i == 0 else (1.10 if i == 1 else 1.0)
                    tip_pin = math.exp(-((dx / (0.19 * front_boost)) ** 2 + (dz / (0.16 * front_boost)) ** 2) * 1.85) * 0.995
                    c_scale = 1.16 if i == 0 else 1.0
                    tip_core = math.exp(-((dx / (0.36 * c_scale)) ** 2 + (dz / (0.30 * c_scale)) ** 2) * 1.50) * (0.95 if i == 0 else 0.88)
                    tip_halo = math.exp(-((dx / 0.62) ** 2 + (dz / 0.50) ** 2) * 1.40) * 0.36
                    tip_r = math.hypot(dx / 0.44, dz / 0.36)
                    foot_dust_rim = max(foot_dust_rim, math.exp(-(((tip_r - 1.05) / 0.42) ** 2)))
                    foot_pin = max(foot_pin, tip_pin)
                    foot_core = max(foot_core, tip_core)
                    foot_a = max(foot_a, min(0.995, 1.0 - (1.0 - tip_pin) * (1.0 - tip_core * 0.88) * (1.0 - tip_halo)))

                    vx = fx - hx
                    vz = fz - hz
                    len2 = vx * vx + vz * vz
                    t_proj = clamp(((abs_x - hx) * vx + (local_z - hz) * vz) / len2, 0.0, 1.0)
                    px_p = hx + vx * t_proj
                    pz_p = hz + vz * t_proj
                    d_perp2 = (abs_x - px_p) ** 2 + (local_z - pz_p) ** 2
                    half_w = 0.16 + 0.11 * (1.0 - t_proj)
                    g_wt = 0.42 + 0.34 * t_proj * t_proj
                    leg_band_a = max(leg_band_a, math.exp(-d_perp2 / (half_w * half_w)) * g_wt)

                edge_fade = clamp((1.0 - max(abs(nx), abs(ny))) * 12.0, 0.0, 1.0)
                combined_shadow = 1.0 - (1.0 - body_a) * (1.0 - claw_a) * (1.0 - max(foot_a, leg_band_a))

                body_rim_r = math.hypot(local_x / 1.06, (local_z + 0.08) / 1.22)
                body_dust_belt = math.exp(-(((body_rim_r - 1.02) / 0.36) ** 2))
                dust_drift = dust_fbm(local_x * 2.5 + 5.7, local_z * 2.5 + 3.3)
                dust_ripple = dust_noise(local_x * 6.5 + dust_drift * 1.6, local_z * 3.2 + 4.1)
                dust_grain = dust_noise(local_x * 16.0 + 1.9, local_z * 16.0 + 8.4)
                drift_mask = clamp((dust_drift * 0.58 + dust_ripple * 0.26 + dust_grain * 0.16 - 0.34) / 0.38, 0.0, 1.0)

                penumbra_gate = clamp((combined_shadow - 0.02) / 0.10, 0.0, 1.0)
                umbra_suppress = clamp(1.0 - max(body_a * 1.45, foot_pin * 1.55, leg_band_a * 1.10), 0.0, 1.0)
                settled_dust_a = clamp(
                    (body_dust_belt * 0.56 + foot_dust_rim * 0.46) * drift_mask * umbra_suppress * penumbra_gate * edge_fade,
                    0.0,
                    0.50,
                )
                shadow_a = min(0.995, combined_shadow * edge_fade)
                alpha = min(0.995, 1.0 - (1.0 - shadow_a) * (1.0 - settled_dust_a))

                pin_factor = 1.0 - min(0.88, foot_pin * 0.78 + foot_core * 0.30)
                sh_r = 47.0 * pin_factor
                sh_g = 36.0 * pin_factor
                sh_b = 25.0 * pin_factor
                crest_shade = 0.84 + 0.22 * dust_ripple + 0.12 * dust_grain
                du_r = clamp(sand_r * crest_shade, 146.0, 236.0)
                du_g = clamp(sand_g * crest_shade, 108.0, 192.0)
                du_b = clamp(sand_b * crest_shade, 64.0, 128.0)
                dust_mix = clamp((settled_dust_a / alpha) * (1.0 - foot_pin * 0.94), 0.0, 0.88) if alpha > 1e-4 else 0.0

                r_out = int(round(sh_r + (du_r - sh_r) * dust_mix))
                g_out = int(round(sh_g + (du_g - sh_g) * dust_mix))
                b_out = int(round(sh_b + (du_b - sh_b) * dust_mix))
                a_out = int(round(alpha * 255.0))
                pixels[x, y] = (r_out, g_out, b_out, a_out)
            else:
                # Right tile: displaced sand-clump collar & dark-umber foot-impact rim
                nx = ((x - ATLAS_H) / (ATLAS_H - 1)) * 2.0 - 1.0
                r2 = nx * nx + ny * ny
                rx = nx
                ry = ny + 0.52
                rr = math.sqrt(rx * rx + ry * ry) + 1e-4
                turb = dust_fbm(nx * 7.5 + 4.5, ny * 7.5 + 2.1)
                fine = dust_noise(nx * 22.0 + 11.3, ny * 22.0 + 7.9)
                detail = turb * 0.56 + fine * 0.44

                base_mound = math.exp(-((nx / 0.50) ** 2 * 2.6 + ((ny + 0.52) / 0.24) ** 2 * 3.0))
                left_clump = math.exp(-(((nx + 0.34) / 0.24) ** 2 * 3.4 + ((ny + 0.36) / 0.22) ** 2 * 3.2))
                right_clump = math.exp(-(((nx - 0.34) / 0.24) ** 2 * 3.4 + ((ny + 0.36) / 0.22) ** 2 * 3.2))
                mound_shape = 0.96 * base_mound + 0.78 * left_clump + 0.78 * right_clump

                clump_field = mound_shape * (0.58 + 0.88 * detail)
                clump_alpha = clamp((clump_field - 0.26) / 0.28, 0.0, 1.0)
                edge_mask = (max(0.0, 1.0 - r2) ** 1.15) * max(0.0, 1.0 - max(abs(nx), abs(ny)) ** 6)
                pebble_band = math.exp(-(((rr - 0.56) / 0.22) ** 2)) * (1.0 if (-0.78 < ny < 0.12) else 0.0)
                pebble_noise = dust_noise(nx * 30.0 + 3.1, ny * 30.0 + 9.7)
                pebble = 0.94 if (pebble_band > 0.24 and pebble_noise > 0.80) else 0.0
                alpha = clamp(max(clump_alpha * 0.92 * edge_mask, pebble * edge_mask), 0.0, 0.96)

                socket_shade = math.exp(-((nx / 0.32) ** 2 * 2.4 + ((ny + 0.48) / 0.32) ** 2 * 2.2))
                floor_crease = clamp((-ny - 0.40) / 0.38, 0.0, 1.0)
                dark_contact = max(socket_shade * 0.94, floor_crease * 0.78)
                lit = clamp((0.24 + (ny + 0.54) * 0.66 + (detail - 0.48) * 0.60) * (1.0 - dark_contact * 0.88), 0.02, 0.94)
                is_pebble = pebble > 0.1 and clump_alpha < 0.32

                r_out = 84 if is_pebble else int(round(52.0 + (sand_r - 58.0) * lit))
                g_out = 56 if is_pebble else int(round(34.0 + (sand_g - 36.0) * lit))
                b_out = 30 if is_pebble else int(round(18.0 + (sand_b - 20.0) * lit))
                a_out = int(round(alpha * 255.0))
                pixels[x, y] = (r_out, g_out, b_out, a_out)

    return img


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    atlas = build_atlas()
    atlas.save(OUT_ATLAS, format="PNG", optimize=True, compress_level=9)
    raw = OUT_ATLAS.read_bytes()
    size = len(raw)
    sha = hashlib.sha256(raw).hexdigest()
    print(f"Wrote {OUT_ATLAS.relative_to(REPO_ROOT)}: {size} B (cap {CAP_BYTES} B), sha256={sha}")
    if size > CAP_BYTES:
        raise SystemExit(f"ERROR: {size} B exceeds cap {CAP_BYTES} B")


if __name__ == "__main__":
    main()
