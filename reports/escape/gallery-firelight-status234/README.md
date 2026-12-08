# Fallen King: Can the Player Get Around It?

Status 234 · Desert Tomb Expedition · December 7, 2026 · Phase 3 graphics

The escape layout leaves room to go around the obstacle. It does not yet show that a player approaching by firelight can see where to turn. The column remains the installed stand-in; the fractured king is a visual candidate, not an installed replacement.

## What the collision test measured

The straight path and the detour start and finish at the same points. The test applied the game's horizontal collision resolver at each sample using a body radius of 0.20 m and height of 1.65 m. Samples were at most 2.5 cm apart; a contact is a sample that touched an obstacle, not a separate collision event during play.

| Route | Distance | Samples | Samples with contact |
|---|---:|---:|---:|
| Straight down the aisle, obstacle inactive | 4.6 m | 185 | 0 |
| Same straight path, obstacle active | 4.6 m | 185 | 62 |
| Side route, obstacle active | 8.4 m | 337 | 0 |

The straight path ran from (0.30, −104.10) to (0.30, −99.50) in world (x, z) metres. Its first contact was at (0.30, −101.725). The detour turned at z = −102.30, followed x = −1.60, and rejoined the aisle at z = −99.50. It added 3.8 m without a sampled contact or correction.

## What the camera did not establish

The planned comparison was the installed column versus the fractured king, from the aisle and from the side route at walking height. Both were to use the same gallery wall fires without a carried torch or inspection light.

The capture saved the route data, then exited with code 137. The media folder was empty and there was no frame-measurement record. None of the four planned stills (3951–3954) exists from this run. The reason for the termination is unknown; older close-ups are not evidence of sightlines here.

## Next check

Use the two fixed viewpoints and the ordinary gallery fires, but load only the geometry and lighting needed to reproduce those sightlines. Keep everything that could hide the obstacle or the turn. Compare the installed column and the candidate under the same conditions before changing the playable world. A continuous player-controlled escape with the mask from camp is a separate test.
