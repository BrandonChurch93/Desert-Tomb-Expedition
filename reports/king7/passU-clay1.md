KING 7, PASS U, checkpoint 1: the head in grey clay (in work; rows stay `stand-in`)

Sent 20:15 MST, Dec 5 2026. I go on without waiting.

Still (unmarked, 2720x1530; T-E's head | clay front | three-quarter | profile):
- `out/work/king7_U/attach/clay1/king7_U_clay_head_U13_TE_front_threequarter_profile_2720x1530.png`, sha256 `a3bc566eb2a2b7a672e433617560d156a67eb93d106e2e368db230680a951dec` (of the copy in place)

1. What darkened the face, by code (MEASURED, `facedark.py`, pass S assets against pass T's, the same vertices' boxes on both):
- Not the albedo: the face's albedo is the same (median L* 64.6 | 63.7; mean rgb 185,135,66 | 182,132,64).
- Mainly the turn of the face: share of the face's vertices whose normal turns less than half toward the front, pass S | pass T: face 46.0 % | 58.7 %, cheeks 36.4 % | 61.4 %, orbits 26.3 % | 62.9 % (median toward the front: cheeks 0.68 | 0.42, orbits 0.86 | 0.42). Pass T's levers that turned the face back toward its sides, cut the orbits and hollowed the cheeks did it.
- Second, the head's new depth: the baked occlusion's median, face 135 | 118, orbits 172 | 152, forehead 167 | 140 (of 255).
- Also MEASURED in this pass's clay: the face leaned (brow and forehead before, mouth and chin behind); 64 % of the cheeks' surface faced down, away from the hall's light.

2. The head in this clay (take U13; values in `xs_U20.txt`), against pass T's (take U0 = pass T's values):
- Pass T's turn of the face 0.024 to 0.006, cheeks' hollow 0.032 to 0.002, orbit 0.0075 to 0.002, cheek line nearly off, brow arch 0.0045 to 0.002, lid mound 0.004 to 0.0025 with one thin slit and no lid line.
- New: the face stood upright (mouth and chin brought forward 0.006 H, brow back 0.003 H), so the chin overhangs the neck; the neck's front set back under a jaw line that rises from the chin toward the ear (jaw's lower edge by code: 0.802 H at the mid line, 0.810 at 0.024 H beside it, 0.824 at 0.036, 0.834 at 0.042); the jaw and the chin drawn in (lower face less square); the skull's back fuller behind the ear (0.010 H) with the nape drawn in under it; nose's foot narrower (0.30) ; chin's ball 0.008 H higher than pass T's.
- By code, clay U0 | U13 (share of the surface, by area, under half toward the front): orbits 80.0 % | 37.7 %; cheeks 71.1 % | 65.6 %; cheeks facing down: 59.8 % in U13 (64 % before the face was stood upright).
- Cap, first take (point 3): band 0.912 to 0.934 H at the front (0.022 H high; pass T 0.015 built), lowered 0.008 H at the sides and 0.016 H at the back, so it rises to the front; the dome's sides lower (exponent 0.6 for 0.5, and its foot goes down with the band).

3. Not reached in this clay, plainly:
- The cheeks still turn away more than pass S's did (65.6 % of their surface under half toward the front); whether the face's light is back is UNKNOWN until the front film (chain U20 runs now).
- Ears: only drawn in a little (1.15 for 1.3); still thick, not yet clean.
- Lids: plainer than pass T's, not yet T-E's clean lids. The nose stands only 0.010 H before the lips; from the side the chin is strong.
- The back of the neck is still uneven in profile.

Next, in this order: the front film beside T-E with the face's numbers; cap, arms (laid on T-E's rows again after the easing), collar (lower rims), gold (upper arms' chroma); look view; tables.

Reports and scripts: the pass T final report lies word for word at `reports/king7/passT-final.md` on `agent/king7-mpfb` (commit `e42224e1`). I took the scripts branch as my own branch for reports, because the asset branch takes only the nine asset files; say so if they should lie elsewhere. This text: `reports/king7/passU-clay1.md` on the same branch (commit named in the mail). Gate: `tools/still-fresh.test.mjs` red on the asset branch, pushed as it is. Sheets 0, paid calls 0, nothing published.
