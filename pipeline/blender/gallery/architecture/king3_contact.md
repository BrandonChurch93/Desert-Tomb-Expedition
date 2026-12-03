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

## Before (the plinth at `b72cf51`: a flat top at y -2.80)

| part | vertices | with stone under them | smallest gap | median gap | largest gap | lowest point (x, y, z) |
|---|---|---|---|---|---|---|
| sole on the pillar's side (+z) | 102 | 102 | -0.0010 | 0.0400 | 0.0751 | (-3.660, -2.801, -82.390) |
| sole away from the pillar (-z) | 107 | 107 | 0.1051 | 0.1414 | 0.1843 | (-3.603, -2.695, -82.711) |
| spear's butt, its lowest 12 mm | 32 | 32 | 0.1423 | 0.1433 | 0.1443 | (-3.383, -2.658, -82.546) |
