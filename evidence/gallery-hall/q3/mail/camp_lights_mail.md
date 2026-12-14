From the Gallery Hall builder, Dec 11, 2026, about 5:15 AM MT. LOW. Two findings on lights from outside the hall that need your ruling; no file was changed for them. The win-back trial is in work and comes in its own mail.

All MEASURED in one capture page at 32012cf56f3c4639b9b66bbe493767dd19f542e1, rough tier, 1280x720, 15 draws a leg, served from /dev/shm/q3/dist (option C); the lights were hidden in the page only. Counts re-read from the saved pictures just now.

FINDING 1 - THE LARGEST WIN-BACK IS OUTSIDE MY UNIT. Three far point lights are on while the camera stands in the hall: camp_oil_lamp_light, pillars_roof_hole_light, treasury_wall_sconce_light. Room culling leaves lights alone (src/scene/roomCulling.ts lines 218-229). Hidden, they change 6 of 921,600 pixels by 1 of 255 at gallery-back and 3 pixels by 1 of 255 at the near-door walking view, yet every lit surface pays for them:
- near-door walking view: median 1177.9 ms -> 1002.2 ms with the three hidden (-14.9 %); baseline again 1204.6 ms.
- gallery-back: median 1705.2 ms -> 1495.2 ms (-12.3 %); baseline again 1714.3 ms.
That alone is about the size of the wall's whole cost at the near door (+17.1 %). The lights belong to the camp, the Hall of Pillars and the Treasury, and the culling to the engine, so I have not touched them.

FINDING 2 - THE CAMP'S SUN AND SKY LIGHT THE HALL. camp_sunset_sun (DirectionalLight 2.6) and camp_open_sky (HemisphereLight 1.05), made in src/world/camp/index.ts, reach the whole hall; the hall's meshes do not receive shadows, so the sun passes through the rock.
- gallery-back-rough (fires out): sun hidden, 441,868 pixels change (mean -15.8 of 255, greatest 245); sky hidden, 903,172 pixels (mean -21.0, greatest 143); all five outside lights hidden, mean -44.2.
- near-door walking view (fires out): sun 273,515 pixels (mean -7.2); sky 920,362 pixels (mean -14.2).
- still('gallery.test') rough (fires lit) with sun and sky hidden: 717,747 pixels differ, mean only -1.15, greatest 147.
- frame time with all five outside lights hidden: near-door 888.2 ms (-24.6 %), gallery-back 1397.6 ms (-18.0 %).

STATED (my reading, not measured against the reference): at the two fires-out judge views (gallery-back-rough, gallery-fwd-rough) the camp sun and sky give the hall a flat cool fill that the baked fire sheets do not have; that may be part of the bright blue ceiling and blue far wall there. In the fires-lit stills their share is small (mean -1.15), so they do not explain gap 3 in gallery-s08-film.
UNKNOWN: how the kings and the scorpion read without that fill; whether the same leak lights other tomb rooms.

WHAT I ASK YOU TO RULE (none of it started):
A. Finding 1: ask the owners (or the engine's owner) to switch those three point lights off, or cull lights by room, while the camera is in the hall. No look change in the hall (3 to 6 pixels by 1 of 255), about 12 to 15 % of a frame back for every unit drawn there.
B. Finding 2, in my own files only: an option in the hall's fire-light hook so the hall's stone takes no camp sun and no camp sky. It is a look change at the fires-out views, and the kings and the scorpion would still be lit by them unless their owners follow. I would take it as its own look trial after the sand cone, only if you say so.
C. Leave either as it is.
I am not waiting on this.
