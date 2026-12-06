# King 1, round 41, checkpoint 1 (13:46 MT, clock read)

Fallback, by code only; nothing drawn, installed or changed. `left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

MEASURED so far, on main's installed model (round 37 hand lists, 2,906 and 2,921 points; lamps from `world/layout.json`; rays against all 45,608 of his triangles, layout pillars, other kings' boxes):

- Each fire faces 47 to 53% of each fist's skin. Clear line to the lamp: far hand 17 to 26%; near hand 2.8% (left 2), 1.6% (left 3), 0.9% (left 4), 21% (right 2), 16% (right 3).
- The live sconce light on this king is specular only, times 0.14, unshadowed (code). Mean over camera-seen fist skin, linear, three code cameras: left 2 0.001 to 0.022; each other fire at most 0.0055.
- Matching sheets, same fires, baked fill plus diffuse: left 2 0.019 to 0.029 far, 0.005 near; right 2 0.011; left 3 0.003 far; right 3 0.002; left 4 under 0.0002. The fallback gives left 2 only; the other four give zero baked light and zero room-mirror weight.
- On the near hand the live light from left 3 and left 4 falls on skin whose line is cut (50% of it).

UNKNOWN: the branch candidate's fists (no agreed hand list; next); mirror content, tone mapping.

Lean: no trial justified. Failure kept: first run stopped on a layout id; fixed.
