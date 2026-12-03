# King 3 on the broken plinth at left 3: soles and spear against the stone

Made by `measure_king3_contact.py` from `king3.glb` (agent/king3-mpfb) as his loader places him, and `plinth_broken.glb`.
Gap: straight down from each vertex to the stone, in metres; a negative gap is a vertex inside the stone.

| part | vertices | with stone under them | smallest gap | median gap | largest gap | lowest point (x, y, z) |
|---|---|---|---|---|---|---|
| sole on the pillar's side (+z) | 102 | 102 | -0.0010 | 0.0120 | 0.0166 | (-3.660, -2.801, -82.390) |
| sole away from the pillar (-z) | 107 | 107 | 0.0021 | 0.0122 | 0.0167 | (-3.603, -2.695, -82.711) |
| spear's butt, its lowest 12 mm | 32 | 32 | -0.0009 | 0.0008 | 0.0025 | (-3.383, -2.658, -82.546) |

Vertices of the king lower than the stone's highest point plus 0.05 m: 3278. Inside the stone: 8 deeper than 0.5 mm, 0 deeper than 5 mm; deepest 0.0010 m.
The stone: bounds x -4.250..-1.850, y -3.500..-2.612, z -83.125..-81.800; 99 triangles.
The king: 31356 vertices in the file; placing tilt 18.0 degrees, offset [0.0, 0.0821, -0.2678] m.

## His manifest's points (`footing`, `agent/king3-mpfb` at `c091f7c`) against the stone

| his point | world (x, y, z) | stone straight under it, y | gap, m |
|---|---|---|---|
| sole_left middle | (-3.6337, -2.6688, -82.8067) | -2.6749 | 0.0061 |
| sole_left lowest_point | (-3.4879, -2.6945, -82.7326) | -2.6989 | 0.0044 |
| sole_left highest_point | (-3.6326, -2.6264, -82.9323) | -2.6341 | 0.0077 |
| sole_left toe | (-3.4578, -2.6916, -82.7341) | -2.6985 | 0.0069 |
| sole_left heel | (-3.9688, -2.6708, -82.7939) | -2.6790 | 0.0082 |
| sole_right middle | (-3.6337, -2.7598, -82.5266) | -2.7659 | 0.0061 |
| sole_right lowest_point | (-3.6326, -2.7994, -82.4000) | -2.8000 | 0.0006 |
| sole_right highest_point | (-3.4966, -2.7343, -82.6004) | -2.7419 | 0.0076 |
| sole_right toe | (-3.4578, -2.7356, -82.5987) | -2.7424 | 0.0068 |
| sole_right heel | (-3.9688, -2.7539, -82.5381) | -2.7621 | 0.0082 |
| spear's butt, his point | (-3.3846, -2.6565, -82.5557) | -2.6568 | 0.0003 |

His plane of both soles: point [-3.6337, -2.7143, -82.6666], normal [-0.0024, -0.9511, -0.309], tilt 18.0 degrees. His butt stands 0.1435 m over the layout's top (the audit's 0.059 m differs).

## The walker's path (`world/layout.json`, Area 7) and the chunks

The chunks on the floor before the plinth: x -2.644..-1.850, z -83.125..-81.830, highest y -3.264 (floor -3.50).
Nearest to the path's line: the chunk's corner (-2.068, -3.423, -83.125), 0.719 m from the leg (2.6, -80.85) to (-2.6, -84.35) (x, z). The whole stone: 0.719 m.
The layout names no width for the walker; with a body of 0.6 m across the clear way is that distance less 0.3 m.

## Before (the plinth at `b72cf51`: a flat top at y -2.80)

| part | vertices | with stone under them | smallest gap | median gap | largest gap | lowest point (x, y, z) |
|---|---|---|---|---|---|---|
| sole on the pillar's side (+z) | 102 | 102 | -0.0010 | 0.0400 | 0.0751 | (-3.660, -2.801, -82.390) |
| sole away from the pillar (-z) | 107 | 107 | 0.1051 | 0.1414 | 0.1843 | (-3.603, -2.695, -82.711) |
| spear's butt, its lowest 12 mm | 32 | 32 | 0.1423 | 0.1433 | 0.1443 | (-3.383, -2.658, -82.546) |
