# King 1, round 42, checkpoint 1 (clock read 14:04 MT)

By code only; nothing rendered or baked. Rows stay stand-in.

MEASURED, sheets: the package holds one sheet each for left 2, 3, 4, right 2, 3, baked on the installed model (the sheets file's digest equals the model's). Torch indices agree with the layout.

MEASURED, right 2 at the fists (baked luma): far fist mean 0.0186, near fist 0.0134. Left 2: 0.340, 0.0186. Self-shadow: skin facing right 2 but cut by his own body holds 0.155 (far), 0.090 (near) of clear skin; left 2: 0.159, 0.207. Right 2's sheet follows right 2's lamp direction (0.85, 0.87), not the left lamps (under 0.19).

MEASURED, no sheet: left 5 to 9, right 4 to 9 (past the 10 m reach).

MEASURED, capture: none in the package. The running one is per king, at the chest, he hidden: not per fist, not self-shadowed.

MEASURED, selection: with the installed files main's loader takes all five; right 2 is not lost. It is lost only when the sheets file fails, when any one picture fails (all dropped), or, on my branch, when the digest differs.

MEASURED, architecture's set: another model's; none of the fists' 5,827 points carry over.

MEASURED, cost: files 3.94 MB; 27 MB on the card.

Next: separate branch, keep each sheet that loads.

left_1 unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
