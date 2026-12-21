#!/usr/bin/env python3
"""Deterministic pure-Python builder for the Blade Bridge's hanging dust motes (Ruling 538mi item 5).

Until now one mote was a card made in code (`createSoftMoteGeometry(0.0062)`, src/world/bridge/geometry.ts) whose
round falloff was worked out in the bridge's own mote shader (src/world/bridge/materials.ts, `dustMote`): the
shared soft mote of src/world/shared/softMotes.ts with a wider, dimmer core. This script writes the same card and
the same falloff to files:

  - public/assets/bridge_keyroom/bridge_dust_mote_card.glb  (1 node `bridge_dust_mote_card`: ONE card, 4 points,
                                                             2 triangles, normals, 1 UV set;
                                                             side = 0.0062 x 2 x 2.4 = 0.02976 m)
  - public/assets/bridge_keyroom/bridge_dust_mote.png       (64x64 RGBA PNG, linear values, no colour space:
        alpha = exp(-r2 * 4.5) * (1 - smoothstep(0.55, 1, r2)) * exp(-r2 * 2.2),
        grey  = (0.86 + 0.18 * exp(-r2 * 10)) / 1.04, each at its texel's centre;
        the app multiplies its mote colour by 1.04.)

The fade of a mote that comes near the eye (1.6 m to 4.4 m) depends on where the eye is; it stays in the app.

The card, the glTF writer and the exact PNG writer are the Entry Ramp's (pipeline/ramp/build_dust_motes.py,
King 7), used as they stand. Only the falloff is the bridge's own. Zero bpy. Run twice: both files are
byte-identical.
"""

from __future__ import annotations

import importlib.util
import sys
import math
from pathlib import Path

import numpy as np

sys.dont_write_bytecode = True  # the ramp builder is loaded by path; leave no cache folder beside it

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "bridge_keyroom"
NAME = "bridge_dust_mote"

# src/world/bridge/geometry.ts: createSoftMoteGeometry(0.0062)
BRIDGE_MOTE_RADIUS = 0.0062
# The brightest the bridge's shader made a mote's core: 0.86 + 0.18 * exp(0). The map stores brightness over this.
BRIDGE_MOTE_CORE_GAIN = 1.04


def ramp_builder():
    """The Entry Ramp's builder, loaded by path (pipeline/ is not a package)."""
    path = ROOT / "pipeline" / "ramp" / "build_dust_motes.py"
    spec = importlib.util.spec_from_file_location("ramp_build_dust_motes", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def bridge_mote_falloff(r2: float) -> tuple[float, float]:
    """src/world/bridge/materials.ts `dustMote`: alpha and brightness at squared distance r2 from the centre."""
    t = min(1.0, max(0.0, (r2 - 0.55) / (1.0 - 0.55)))
    smooth = t * t * (3.0 - 2.0 * t)
    alpha = math.exp(-r2 * 4.5) * (1.0 - smooth) * math.exp(-r2 * 2.2)
    gain = 0.86 + 0.18 * math.exp(-r2 * 10.0)
    return alpha, gain


def main() -> None:
    ramp = ramp_builder()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_glb = OUT_DIR / f"{NAME}_card.glb"
    out_map = OUT_DIR / f"{NAME}.png"

    n = 64
    img = np.zeros((n, n, 4), dtype=np.uint8)
    for y in range(n):
        my = ((y + 0.5) / n) * 2 - 1
        for x in range(n):
            mx = ((x + 0.5) / n) * 2 - 1
            alpha, gain = bridge_mote_falloff(mx * mx + my * my)
            grey = ramp.js_round(255 * gain / BRIDGE_MOTE_CORE_GAIN)
            img[y, x] = (grey, grey, grey, ramp.js_round(255 * alpha))
    ramp.save_exact(img, out_map)

    size = BRIDGE_MOTE_RADIUS * 2 * ramp.SOFT_MOTE_SPREAD
    pos, nor, uv, idx = ramp.plane(size, size)
    node = f"{NAME}_card"
    counts = ramp.write_glb(
        out_glb,
        "pipeline/bridge/build_dust_motes.py",
        node,
        [{"name": node, "pos": pos, "nor": nor, "uv": uv, "idx": idx}],
    )
    nodes = ", ".join(f"{name} {v} verts {t} tris" for name, (v, t) in counts.items())
    print(f"wrote {ramp.shown(out_glb)} ({out_glb.stat().st_size} B; {nodes}) sha256={ramp.sha256_file(out_glb)}")
    print(
        f"wrote {ramp.shown(out_map)} ({out_map.stat().st_size} B, 64x64 RGBA PNG, read back equal) "
        f"sha256={ramp.sha256_file(out_map)}"
    )


if __name__ == "__main__":
    main()
