Round 33 checkpoint 4, King 1, clock read 10:32 MT

- Checkpoint 3's UNKNOWN, narrowed by code; no new picture.
- STATED from the shader, read only: the gold takes torch light from five baked sheets (`bay1/fires_*_king1.png`) through each point's second UV; `mirrorFill` 0.68 mixes it in.
- MEASURED: the sheets were baked on the installed mesh. R32 and F keep second UVs, so a relaid hand reads the old hand's light.
- MEASURED: baked light, median, on up-tilted points: far fist 0.82 (R25), 0.74 (R32), 0.72 (F); near fist 1.98, 1.95, 1.95.
- MEASURED: within the far hand at p2, gold L50 on the third of pixels with least baked light is 35.2, 33.6, 34.5; with most 56.8, 56.0, 55.6. Rank correlation 0.46 to 0.67.
- MEASURED: plain facing to the nearest torch does not explain the gap between fists. Why the bake leaves the far fist's upper surfaces low: UNKNOWN.
- Not tested: no rebake (needs Blender, not run this round). STATED: a rebake of his five sheets on the new hand is what I would ask leave to try next.
- Corrected in the notes: clay does not rule out a cast shadow.
- Gates on tree 076561b2 (MEASURED): build, typecheck, dist-check, still-fresh exit 0.
- `left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
- Nothing installed; rows stay stand-in. Free 611 MB.

