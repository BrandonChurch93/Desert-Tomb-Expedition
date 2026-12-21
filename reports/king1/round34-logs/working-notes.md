# Round 34 working notes (draft, kept as I go; clock times MT)

Flags (far fist only, TEST ONLY): L one baked-light texel (forearm, 0.738); N one normal (forearm ring's); M flat normal map; O occlusion 255; E (flag o) occlusion even at 205 (0.804);
A sheet's colour x1.276 (linear) and roughness -0.055 (to the forearm's medians); C colour alone; R roughness alone.

MEASURED far fist L50 p2 / t1 (forearm 64.3 / 63.6; near fist 64.1 / 63.6):
R25 43.7/52.9; T(R32) 38.2/47.1; F 40.2/49.9
TL 41.0/44.5 (p1 36.5, t2 49.1); FL 41.4/45.7 (p1 36.5, t2 49.9)  -> T-F: -2.0/-2.8 becomes -0.4/-1.2 (p1 -0.6 -> 0.0; t2 -2.4 -> -0.8)
FNM 55.7/54.2 (+15.5/+4.3); FO 53.3/62.1 (+13.1/+12.2, overstated: lifts the standing 0.80 too); FE 45.8/55.3 (+5.6/+5.4; = Fplain 46.1/55.6 of round 33)
FA 50.7/60.7 (+10.5/+10.8)
Control Fctl (11:30): glb bytes equal F3M2; maps decoded equal; stills differ from round 33's F in 18 of 1040400 pixels (p2, largest 6/255) and 6 (t1, largest 4); medians equal 40.2/49.9.
  codeHash differs per state (it covers asset bytes; maps re-saved).
norm34.py: far fist stored normals = surface normals (median 0.0 deg, max 0.4 T, 0.2 F, 0.1 R25); inside-out triangles T 1.15%, F 0.92%, R25 0.0% (far), near fist T/F 1.12%.
cause34.py: sheet colour linear Y far fist 0.286 (R25 0.28), forearm 0.365, near fist 0.337 (R25 0.277); roughness 0.333 / 0.278 / 0.306.
shadow34.py (his own body only, to torch left_2 1.83 m): up-tilted far-fist points baked light q50 0.72 (F), 0.74 (T), 0.815 (R25); near fist's up-tilted 1.95. Where 'shadowed by own body' baked is NOT lower (1.167 against 0.70-0.73 clear):
  own-body shadow does not explain the low baked light on the far fist's top -> UNRESOLVED why the bake holds less there (hall geometry and the bake's own rays are not in my test).
Slips: see r34_slips.txt.
TE 44.7/52.1 (+6.5/+5.0): R32 with R25's even occlusion (R25's fist occlusion is 0.804 everywhere) stands at R25's level 43.7/52.9 within 1 L*: R32's darkening against R25 = round 32's occlusion written into the finger gaps.
FLENMA 67.9/64.4 (fist - forearm +3.6/+0.8): all four set to the forearm's -> fist at forearm level; no remainder over 4 L* in the median.
TLENMA 67.6/64.9: R32 = F within 0.5 with all four equal. FC 50.4/59.9 (colour alone +10.2/+10.0; roughness adds +0.3/+0.8). Far fist hue 64 (T, F, R25 65) against forearm 72, near fist 72 (R25 66).
FLENM 58.5/54.7 (fist - forearm -5.8/-8.9): the three named causes together leave this remainder; the colour map closes it (FLENMA +3.6/+0.8).
TNM 55.1/54.5 (+16.9/+7.4).
sheet34.py (whole footprints): colour linear Y q50 R25 far fist 0.272, near 0.279, forearm ring 0.348; R32/F far fist 0.286, near 0.300, forearm ring 0.341/0.353; map hue equal (35.4-36.4 deg everywhere): the map is darker under the fists, not browner; so it is in the approved sheet too.
TA 48.3/57.5 (+10.1/+10.4). FN 56.0/54.2; FM 40.2/49.7 (0.0/-0.2): the stored normals, not the relief map.
TLENM 58.5/55.4 (fist - forearm -5.8/-8.2). FEA, TEA queued 11:55 (even occlusion and the forearm's colour together: the two map-side causes).
FEA 57.1/66.2 (+16.9/+16.3; fist - forearm -7.2/+2.6); TEA 54.7/62.3 (+16.5/+15.2; -9.6/-1.3): the two map-side causes together. Queue ended 12:02:07, lowest free 958 MB; public/assets restored (git status clean but for the dist link).
