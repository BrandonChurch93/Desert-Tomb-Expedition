# King 3 on the broken plinth at left 3: soles and spear against the stone

Made by `measure_king3_contact.py` from `king3.glb` (agent/king3-mpfb) as his loader places him, and `plinth_broken.glb`.
Gap: straight down from each vertex to the stone, in metres; a negative gap is a vertex inside the stone.

| part | vertices | with stone under them | smallest gap | median gap | largest gap | lowest point (x, y, z) |
|---|---|---|---|---|---|---|
| sole on the pillar's side (+z) | 159 | 159 | 0.0008 | 0.0030 | 0.0030 | (-3.660, -2.801, -82.390) |
| sole away from the pillar (-z) | 116 | 116 | 0.0008 | 0.0030 | 0.0030 | (-3.603, -2.695, -82.711) |
| underside of the sole on the pillar's side (+z) | 129 | 129 | 0.0008 | 0.0030 | 0.0030 | (-3.660, -2.801, -82.390) |
| underside of the sole away from the pillar (-z) | 108 | 108 | 0.0008 | 0.0030 | 0.0030 | (-3.603, -2.695, -82.711) |
| spear's butt, its lowest 12 mm | 32 | 32 | 0.0030 | 0.0030 | 0.0030 | (-3.386, -2.748, -82.556) |

Vertices of the king lower than the stone's highest point plus 0.05 m: 3472. Inside the stone: 0 deeper than 0.5 mm, 0 deeper than 5 mm; deepest 0.0000 m.
The stone: bounds x -4.272..-2.273, y -3.500..-2.607, z -83.013..-81.782; 2020 triangles.
The king: 32889 vertices in the file; placing tilt 18.0 degrees, offset [0.0, 0.0821, -0.2678] m.

## His manifest's points (`footing`, `agent/king3-mpfb` at `125aa08`) against the stone

| his point | world (x, y, z) | stone straight under it, y | gap, m |
|---|---|---|---|
| sole_left middle | (-3.6337, -2.6688, -82.8067) | -2.6712 | 0.0024 |
| sole_left lowest_point | (-3.4879, -2.6945, -82.7326) | -2.6975 | 0.0030 |
| sole_left highest_point | (-3.6326, -2.6264, -82.9323) | -2.6295 | 0.0031 |
| sole_left toe | (-3.4578, -2.6916, -82.7341) | -2.6946 | 0.0030 |
| sole_left heel | (-3.9688, -2.6708, -82.7939) | -2.6738 | 0.0030 |
| sole_right middle | (-3.6337, -2.7598, -82.5266) | -2.7623 | 0.0025 |
| sole_right lowest_point | (-3.6326, -2.7994, -82.4000) | -2.8024 | 0.0030 |
| sole_right highest_point | (-3.4966, -2.7343, -82.6004) | -2.7373 | 0.0030 |
| sole_right toe | (-3.4578, -2.7356, -82.5987) | -2.7386 | 0.0030 |
| sole_right heel | (-3.9688, -2.7539, -82.5381) | -2.7569 | 0.0030 |
| spear's butt, his point | (-3.3877, -2.7464, -82.5660) | -2.7494 | 0.0030 |

His plane of both soles: point [-3.6337, -2.7143, -82.6666], normal [-0.0024, -0.9511, -0.309], tilt 18.0 degrees. His butt stands 0.0536 m over the layout's top (the audit's 0.059 m differs).

## The walker's path (`world/layout.json`, Area 7) and the chunks

The chunks on the floor before the plinth: x -2.639..-2.273, z -82.873..-81.875, highest y -3.207 (floor -3.50).
Nearest to the path's line: the chunk's corner (-2.637, -3.467, -82.873), 1.246 m from the leg (2.6, -80.85) to (-2.6, -84.35) (x, z). The whole stone: 1.159 m.
The layout names no width for the walker; with a body of 0.6 m across the clear way is that distance less 0.3 m.
