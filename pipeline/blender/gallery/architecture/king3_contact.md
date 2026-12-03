# King 3 on the broken plinth at left 3: soles and spear against the stone

Made by `measure_king3_contact.py` from `king3.glb` (agent/king3-mpfb) as his loader places him, and `plinth_broken.glb`.
Gap: straight down from each vertex to the stone, in metres; a negative gap is a vertex inside the stone.

| part | vertices | with stone under them | smallest gap | median gap | largest gap | lowest point (x, y, z) |
|---|---|---|---|---|---|---|
| sole on the pillar's side (+z) | 103 | 102 | -0.0010 | 0.0112 | 0.0153 | (-3.660, -2.801, -82.390) |
| sole away from the pillar (-z) | 104 | 104 | 0.0013 | 0.0112 | 0.0160 | (-3.603, -2.695, -82.711) |
| spear's butt, its lowest 12 mm | 32 | 32 | 0.0984 | 0.1001 | 0.1018 | (-3.383, -2.658, -82.546) |

Vertices of the king lower than the stone's highest point plus 0.05 m: 3274. Inside the stone: 1 deeper than 0.5 mm, 0 deeper than 5 mm; deepest 0.0010 m.
The stone: bounds x -4.267..-1.908, y -3.500..-2.608, z -83.073..-81.699; 962 triangles.
The king: 32104 vertices in the file; placing tilt 18.0 degrees, offset [0.0, 0.0821, -0.2678] m.

## His manifest's points (`footing`, `agent/king3-mpfb` at `05472ba`) against the stone

| his point | world (x, y, z) | stone straight under it, y | gap, m |
|---|---|---|---|
| sole_left middle | (-3.6337, -2.6688, -82.8067) | -2.6740 | 0.0052 |
| sole_left lowest_point | (-3.4879, -2.6945, -82.7326) | -2.6984 | 0.0039 |
| sole_left highest_point | (-3.6326, -2.6264, -82.9323) | -2.6332 | 0.0068 |
| sole_left toe | (-3.4578, -2.6916, -82.7341) | -2.6980 | 0.0064 |
| sole_left heel | (-3.9688, -2.6708, -82.7939) | -2.6773 | 0.0065 |
| sole_right middle | (-3.6337, -2.7598, -82.5266) | -2.7650 | 0.0052 |
| sole_right lowest_point | (-3.6326, -2.7994, -82.4000) | -2.8000 | 0.0006 |
| sole_right highest_point | (-3.4966, -2.7343, -82.6004) | -2.7414 | 0.0071 |
| sole_right toe | (-3.4578, -2.7356, -82.5987) | -2.7420 | 0.0064 |
| sole_right heel | (-3.9688, -2.7539, -82.5381) | -2.7604 | 0.0065 |
| spear's butt, his point | (-3.3878, -2.7465, -82.5654) | -2.7530 | 0.0065 |

His plane of both soles: point [-3.6337, -2.7143, -82.6666], normal [-0.0024, -0.9511, -0.309], tilt 18.0 degrees. His butt stands 0.0535 m over the layout's top (the audit's 0.059 m differs).

## The walker's path (`world/layout.json`, Area 7) and the chunks

The chunks on the floor before the plinth: x -2.643..-1.908, z -83.073..-81.699, highest y -3.259 (floor -3.50).
Nearest to the path's line: the chunk's corner (-2.016, -3.500, -83.044), 0.757 m from the leg (2.6, -80.85) to (-2.6, -84.35) (x, z). The whole stone: 0.757 m.
The layout names no width for the walker; with a body of 0.6 m across the clear way is that distance less 0.3 m.
