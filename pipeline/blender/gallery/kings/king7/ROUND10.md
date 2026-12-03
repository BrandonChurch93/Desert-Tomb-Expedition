# King 7, round 10: sheet / before / after, measured by code (in work)

Fractions of H unless a unit is named. "Before" is the round 9 take (`ed6309d`); "after" is this round's build.
Sheet: `measure_foot_faces.py`, `measure_r10_sheet.py`, `measure_seam.py`, `measure_face_r9.py`. Mesh and maps:
`measure_foot_faces_mesh.py`, `measure_r10_sheet.py`, `measure_parts_maps.py`, `face_measure` in `build_king7.py`.

## 1. The foot block's faces

| Measure | sheet | before | after |
|---|---|---|---|
| upright edges: radius | 0.034 to 0.038 (the strip of falling light beside each edge, six readings 0.028 to 0.043) | no flat face: one round swell | 0.036 as built |
| the same by the section at 0.045 / 0.060 / 0.075 (left side) | not seen from the front | 0.054 / 0.051 / 0.052 | 0.028 / 0.029 / 0.025 |
| flat front face, half breadth left of the middle (0.045 / 0.060 / 0.075) | not seen from the front | 0.032 / 0.035 / 0.034 | 0.058 / 0.058 / 0.061 |
| gash: lower end (across, up) | 0.036, 0.013 | none | 0.036, 0.013 |
| gash: upper end | 0.087, 0.061 | none | 0.087, 0.061 |
| gash: length, angle from the level | 0.070, 43 degrees | none | 0.070, 43 degrees |
| gash: breadth | 0.0042 | none | 0.0042 |
| gash: depth | UNKNOWN (a flat picture; its light is 0.62 of the face's) | none | 0.0041 at the deepest (STATED: as deep as broad) |
| gash in the maps (its 268 faces) | dark | none | albedo sRGB [39, 30, 22], metalness 0.251, roughness 0.851 |

The section's radius is read with a 0.002 allowance for what counts as the front face, so an arc of 0.036 reads about 0.024 to
0.029 there. The plan is now a rectangle with rounded corners below the hem (the hem's own plan at the top, so there is no step);
the instep is one flat sloped face down to the ridge of round 9. The outline's widths stay round 9's (`FORM.md`).
The ridge's reading at +0.060 is now the gash's (0.036), as the sheet's own +0.075 column is.

## 2. The daggers

| Measure | sheet | before | after |
|---|---|---|---|
| blade, sRGB median (picture right / picture left) | [240, 206, 152] / [124, 85, 41] | albedo [246, 202, 116] | albedo [246, 201, 116] |
| just over the fist (the hilt's end) | [229, 193, 136] / [127, 88, 46] | same gold | same gold |
| the body's gold (upper arms), albedo | sheet's gold median [196, 152, 106] | [246, 201, 115] | [246, 201, 115] |
| metalness | | 0.922 | 0.922 |
| roughness | | 0.333 | 0.459 |
| blade facets that looked inward | | 59 of 120 | 0 of 120 |
| fire sheets' light on the blades' own faces, against the upper arms' | | 0.001 (first take of this round, facets still turned) | 1.79 |
| mid ridge over the blade's plane | | 0.011 m | 0.020 m |

The blades' albedo and metalness were the body's gold already. They read dark because half of their facets were inside out
(see 3), so the fire sheets held no light on them, and because a flat mirror facet shows the dark aisle. The gold's colour and
metalness are left alone; the blades are satin (roughness 0.46) and their ridge is higher.

## 3. The chest above the arms (the neck band)

| Measure | before | after |
|---|---|---|
| the band's own faces: the normal's up-part, area mean | -0.616 (0.9 % of them looked up) | +0.616 (71 % look up) |
| fire sheets' light on them, against the upper arms' | 0.000 | 0.983 |
| albedo sRGB, metalness, roughness (its own faces) | not measured on its own faces (round 9's mesh carried no face numbers) | [245, 201, 117], 0.89, 0.353 |
| faces that look up near the band (band, shoulders): metalness, share under 0.5 | 0.443, 0.579 | 0.859, 0.248 |

Why it read black: not the hall's light code and not the albedo. The band's faces were inside out in the exported mesh. The
build's last step turned every face outward by Blender's own rule, which has no answer for an open sheet, so the band looked
down: the fire sheets held no light on it, and the hall drew its back. That is mended in the build (the band is turned to look
up, each blade facet to look away from the blade's line). The band also keeps only 0.12 of the dust now, so it stays metal.

## 4. The scorpion against the cap

| Measure | sheet | before | after |
|---|---|---|---|
| pincer tips | 0.999 | 1.000 | 1.000 |
| height: the ring's lower edge to the tips | 0.090 | 0.088 | 0.088 |
| the cap's height (ring's lower edge to dome top) | | 0.043 | 0.043 |
| width over the claws (widest row above the dome) | 0.048 | 0.047 | 0.049 |
| the cap's breadth at the ring | 0.120 | 0.124 | 0.124 |
| filled breadth, summed over ten rows 0.960 to 0.996 | 0.180 | 0.165 | 0.187 |
| body's breadth at 0.964 | 0.0131 | 0.0098 | 0.0114 |
| legs' reach across (on the dome) | 0.061 (round 8) | 0.061 as built | 0.061 as built |

Its reach was the sheet's already; its limbs were thin wires. Legs 1.6 times as thick, body 1.24 times as broad and 1.6 times
as deep, arms 1.15, claws 1.05, tail beads 1.25. The legs' thickness on the dome is STATED from the crop (the outline does
not give it).

## 5. The jaw and the seam

| Measure | sheet | before | after |
|---|---|---|---|
| outline width at chin + 0.006 | 0.0744 | 0.0660 | 0.0729 |
| at chin + 0.012 | 0.0818 | 0.0814 | 0.0817 |
| at chin + 0.020 | 0.0875 | 0.0883 | 0.0877 |
| at chin + 0.028 | 0.0948 | 0.0980 | 0.0980 |
| seam between scales and foot block, 0.048 / 0.072 right of the middle | 0.0998 / 0.0998 (level) | 0.1063, level | 0.1063, level |
| the same, left of the middle | UNKNOWN: the foot's shaded side reads as black and the reading runs to the window's end (0.0862 / 0.0859) | | |

The jaw: widening could not reach the lowest row (a factor of 1.34 gave 0.0686), because the chin's underside is round; the
jaw's lower edge beside the chin is brought down by 0.0045 instead. The seam on the sheet's right half is level within 0.0002
between the two stretches, so the mesh's level seam stays; the sheet's dark line lies 0.0065 under the mesh's hem height, which
was read by the outline's rule, and that difference is not settled.

## 6. The old bay files

Removed on this branch (`be03ada`), as `main` has them pruned: `public/assets/gallery/bay1/plinth_left1.glb`, `pillar_left2.glb`,
`torch_left2.glb`, `wall_left_bay1.glb`, `floor_bay1.glb`, `fires_left2.png`. `npx vitest run`: 43 files, 364 tests pass.

## 7. The collar's brushing and the wear

The neck band has fine round brushing in the normal map: rings about the neck's axis, 9 mm apart, 0.25 mm deep. Whether it
reads from the aisle is UNKNOWN. Wear this round: the gash only (the worn lower edge is round 9's).

## In the world

Mean luminance of the face's gold pixels at `gallery.king7.close`, film tier, built fresh: 0.2348 (round 9: 0.234).
Triangles: 37,486 before, 40,974 after (the gash's faces are divided).
