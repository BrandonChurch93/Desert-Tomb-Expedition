Round 34 checkpoint 2, King 1, clock read 11:23 MT

Tests only, far fist only; R25 untouched; no rebake, nothing installed; one render process; lowest free disk 974 MB.

MEASURED, far fist L* median, passing p2 / standing t1 (far forearm 64.3 / 63.6):
- R32 38.2 / 47.1; F 40.2 / 49.9.
- Identical baked light (every far-fist triangle reads one forearm texel, 0.738): R32 41.0 / 44.5; F 41.4 / 45.7. R32 against F shrinks from -2.0 / -2.8 to -0.4 / -1.2: their difference is mostly the baked light each reads. The fist stays 23 under its forearm at p2: baked light is not why the fingers are darker than the arm.
- F with the forearm's one normal and flat relief: 55.7 / 54.2 (+15.5 / +4.3).
- F with occlusion removed (255): 53.3 / 62.1 (+13.1 / +12.2). Overstated: 255 also lifts the 0.80 standing level the forearm keeps; an even-205 test is queued.

MEASURED by code: the far fist's stored normals equal its surface's (median 0.0 degrees, worst 0.4; 1% of triangles inside out on both fists): true normals, not broken.

MEASURED, a fourth candidate: the approved sheet's colour is darker on the far fist (linear 0.286) than on its forearm (0.365) or the near fist (0.337). Test queued.

UNKNOWN: any remainder, until the all-together states.

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
