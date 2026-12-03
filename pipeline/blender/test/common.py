"""Shared constants and helpers of the Phase 0 bake timing test.

Nothing here ships. Every number that the project owns is read from
config/showcase.json or world/layout.json; every number below is a named
placeholder of this test only.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
LAYOUT_PATH = os.path.join(REPO, "world", "layout.json")
CONFIG_PATH = os.path.join(REPO, "config", "showcase.json")
OUT = os.path.join(REPO, "out", "work", "bake")
RUNS = os.path.join(OUT, "runs")
HALL_BLEND = os.path.join(OUT, "hall.blend")
HALL_JSON = os.path.join(OUT, "hall.json")

# ---- placeholders of the test (until the look is tuned) -------------------
FIRE_RADIUS_M = 0.04            # radius of the small warm emitter
FIRE_POWER_W = 60.0             # Blender point-light power, watts
FIRE_COLOUR = (1.0, 0.45, 0.14)  # linear RGB, warm flame
# Plain pale surface colours (linear). They only set how much light bounces.
ALBEDO = {
    "floor": (0.55, 0.50, 0.42),
    "wall": (0.62, 0.56, 0.46),      # "painted wall", plain
    "ceiling": (0.35, 0.37, 0.45),
    "pillar": (0.60, 0.52, 0.40),
    "plinth": (0.50, 0.47, 0.42),
    "prop": (0.30, 0.27, 0.24),
    "statue": (0.83, 0.62, 0.25),    # gold, as a diffuse colour for the bake
}
KINDS = list(ALBEDO.keys())
# Path tracing choices of the test
DIFFUSE_BOUNCES = 4             # direct light plus four bounces
SMART_UV_ANGLE_DEG = 45.0       # lightmap unwrap: projection angle limit
UV_ISLAND_MARGIN = 0.003        # gap between lightmap islands, in sheet units
KING_FACES_NOTE = "king figure built from spheres, cones and a block by code"
# RGBM-squared PNG: linear = rgb/255 * (a/255)^2 * range
PNG16_NOTE = "16-bit RGB PNG, value = sqrt(linear / range)"


def load_layout():
    with open(LAYOUT_PATH) as f:
        return json.load(f)


def load_config():
    with open(CONFIG_PATH) as f:
        return json.load(f)


def gallery_area(layout=None):
    layout = layout or load_layout()
    found = [a for a in layout["areas"] if a.get("unit") == "gallery"]
    assert len(found) == 1, "expected one area whose unit is gallery"
    return found[0]


def to_blender(p):
    """layout (x, y up, -z forward) -> Blender (x, y, z up)."""
    return (p[0], -p[2], p[1])


def script_args():
    import sys
    argv = sys.argv
    return argv[argv.index("--") + 1:] if "--" in argv else []
