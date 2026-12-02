# Desert Tomb Expedition - World Layout - Manager's rulings

Written 11:14 PM MT, Dec 1, 2026, by the manager, on the layout delivered at 11:00 PM MT (29 choices). These are layout calls (the manager's). None changes the story, a room's purpose or a creature. What Brandon is told is listed at the end.

A note on length, which changes several reasons in the choices list: the film is three minutes or less and is cut from the walk ("maybe with some cuts not like beginning to end", his words, 2:58 PM). The walk itself is meant to be long ("at least 10 or 15" minutes, same message; the approved outline has about 22 minutes). So a longer route is never a fault, and nothing is shortened to fit the film.

## Changed from the layout as drawn

1. Choice 1, the ending view. Keep the slot canyon and the closed court. Picture 13 is being remade by the manager (scene iteration); the layout does not bend to it. The last view of the walk is taken from the canyon mouth, looking out over open sand to the camp lamp under the stars. Give two cameras with no picture yet: 13a in the court looking back at the front as it falls (the camera of 02, at night), 13b at the canyon mouth looking out to the camp.
2. Choice 18, the canyon. About 20 m long, 2.5 m wide, walls over 15 m, with one bend of about 30 degrees roughly 8 m in from the mouth, so the tomb front cannot be seen from the camp and is a reveal inside the canyon. The last 12 m run straight onto the court, as 02 has it.
3. Choice 21, the camp. Move the camp out onto open sand, about 30 m from the canyon mouth (the reading from the width of the gap in 01). Re-solve camera 01.
4. Choices 2 and 24, the burial chamber and the sarcophagus. Scale the chamber and everything in it by 1.25: chamber about 6.25 wide by 7.5 long; ceiling 4.2; sarcophagus about 1.5 wide by 2.75 long, box 0.75 and lid 0.25 high (1.0 in all), on the raised stepped floor as 10 shows it, foot toward the door. The gold mask stays life size. Reason: the outline calls for a great stone sarcophagus; 1.5 by 2.75 is the size of a real royal one, and the room stays the size of a real burial chamber. List the differences this leaves against 10 and 11.
5. Choice 22, the burial chamber floor. One floor level, as recommended. 10 is a raised view; it is a target for the room, not for the height of the eye.
6. Choice 11, the far door of the hall of pillars. Frame about 4.0 wide by 6.0 high, two leaves that slide apart into the wall (choice 12 as recommended, the slide lengthened to suit).
7. Choice 10, the far door of the blade bridge. The doorway stays open and plain inside, as drawn, with the key room's drop slab behind it. Keep the gilded surround, the sun disc above it and the two pillars on the far ledge as 06 shows them. Only the shut gilded leaves of 06 are not built. List it as a difference.
8. Choices 25 and 26, the fires. No fire inside the tomb burns before the walker lights it. This holds the settled point "every room inside starts dark and the walker lights it".
   - The walker's torch is lit at the oil lamp on the map table in the camp (new: a `lit_by` of "camp lamp"), not at the ramp brazier.
   - The ramp brazier is unlit on arrival and is lit by the walker.
   - The blade bridge: add a stone oil gutter along the left wall at ledge height, from a small oil basin on the near ledge to the far ledge, joined to the two fire bowls there. The walker touches the torch to the basin and the fire runs along the wall to the two bowls, so the crossing is lit as 06 shows it. Mark the gutter and basin "not pictured, the manager's call".
   - Key room wall torches and the burial chamber troughs: lit by the walker, as marked.
9. Choice 27, the gallery torches. Sixteen, one on each pillar after the first, all lit by the walker's touch. No torch catches by itself. Keep the planned path at eight stops on alternate sides; mark the other eight "may be lit, not on the planned path".

## Accepted as recommended or as drawn

Choices 3 and 4 (the scorpion at the far end, waiting in the dark end bay; 09 is a look target only), 5, 6, 7, 8, 9, 12, 13, 14, 15, 16, 17, 19, 20, 23 (as drawn, and longer after rulings 2 and 3), 28, 29.

## Cameras

The part-passes and fails that remain after the second pass are listed in the layout file as differences, one line each, in the form "look target only for <the thing>". They go into the kit under Settled differences.

## Told to Brandon (plain words, with the map)

- One Desert picture (13, the ending outside) is being remade, because it showed the tomb front on an open cliff and the approved outline has it at the end of a slot canyon.
- The torch is lit at the camp lamp, so that no fire is already burning inside a sealed tomb.
- The burial chamber is drawn at the size of a real royal burial chamber, with a sarcophagus of real royal size.

## Third pass, asked 11:33 PM MT, Dec 1 (delivered 11:46 PM MT)

Changed:

1. The canyon's bend is 35 degrees, not 30. At 30 the sight line from the tomb front was cut off only about 1 m inside the mouth. MEASURED at 35 degrees, by casting rays in plan through the cliff blocks: from the carved front the farthest point reached in the bent leg is 2.58 m inside the mouth; from the court end of the straight leg, 2.03 m. So the front cannot be seen from the camp or from the mouth, and it is a reveal inside the canyon.
2. The two ending pictures have cameras. 13a (the front falling, seen from the court) sits 0.10 m from the camera of 02, 32.4 degrees, mean 18 px, worst 60 px: PASS. 13b (the last view from the canyon mouth to the camp) stands 6.0 m inside the mouth, 23.2 degrees, a long lens: PART.
3. Where 01 and 13b disagree on the camp, 01 wins. From the mouth the layout's order, left to right, is lamp, table, open crate, tent; picture 13b draws the reverse. 13b is the target for the last view's light, sky, sand and the lamp far off, and not for the order of the things in the camp. It has a line in the layout's differences.
4. The old picture 13 (the tomb front on an open cliff) is retired: its camera, fit and match sheet are dropped, with one line under `retired`.
5. Totals unchanged by the bend: way in 240 m, escape 143 m (the path points sum to 142.5 m), whole 382 m.

Cameras after the third pass: pass 02, 05, 06, 08, 09, 13a; part 01, 03, 04, 07, 10, LOOK, 13b; fail 11, 12. 15 cameras, 15 match sheets. sha256 of the layout: b13ea3b00896bcd1a3a73e1f69b82854ac4328857955852946070d9155c170a8.

## The scorpion's test view (12:33 AM MT, Dec 2)

`scorpion.test` is not taken from the set-back point. It is a view at the walker's eye on the centre line of the gallery aisle, looking toward the burial end, 7.5 m from the scorpion, at the tick it stands whole in the torchlight. The set-back point (z -70.2) is unchanged. The walker fights at the path point [0, -3.5, -96.0]; the scorpion comes out of the end bay to within striking reach of it, not onto it. The rule is C29 of the kit's contract changes.

## Test views against the walker's eye (12:33 AM MT, Dec 2)

MEASURED from the layout: no Desert test view stands more than 1 m below the walker's eye. `burial.test` is a raised view (the camera of picture 10 stands 3.1 m over the floor) and is judged by every critic, as any test view is. The earlier call "burial, a raised view, R1 only" is undone (C27).

## Told to Brandon, added

- Pictures 13a and 13b were shown to him about 11:31 PM MT, Dec 1 (the Final Picture Set, Sheet 2), with the reason the old 13 was remade.

## Rulings of Dec 2 (the fourth review of the kit drafts)

The layout is not edited: its sha256 stays b13ea3b00896bcd1a3a73e1f69b82854ac4328857955852946070d9155c170a8. Each ruling below is read from it or lives in `kit/02-SUBJECT.md` and the config (`CONTRACT-CHANGES.md` C56 to C63). All are the manager's calls (Dec 2, 2026).

1. The treasury is 6 m long (away from the hall), 5 m wide, 2.6 m high. The kit had length and width the wrong way round.
2. The torch's iron holders. The outline Brandon read has one in every room; the layout places none and no picture shows one. The builder places at least one in every inside room, beside the way and within reach, and one within reach of each stop where both hands are wanted: at the door seal (the stop at [0, -0.1, 1.1]) an iron stake with a ring, the dig's own, driven into the sand beside the door, so nothing is fixed to the carved front; at the sarcophagus (the stop at [-1.312, -3.0, -110.25]) a standing iron holder on the platform. Plain black iron, of the make of the room's wall-torch brackets. Each one is logged.
3. The key rides in the canvas satchel on the left hip, empty since the sun disc was set in the door seal. The mask is carried in the main hand to the end.
4. The key room. The ceiling gets the walker when the spike tips reach his eyes (0.75 m of travel for a walker standing at 1.65 m). The builder sets how fast it comes down and logs it; the planning number is about 20 s from the key lifted to the catch. After that set-back the walker stands at [0, -3.5, -65.0] and the room is as first found: both slabs up, the ceiling at rest, the key back on the pedestal, the gears free; wall torches he lit stay lit. Jamming the gears stops the ceiling and lifts both doors, which lock open; the slab stays where it stopped; the pry bar comes free. Picture 07 is the last moment before the catch.
5. The scorpion comes out of the dark end bay when the torch on right pillar 7 (z -94.85) is lit or the walker passes that pillar, whichever comes first. After a set-back (to [0, -3.5, -70.2]) it is whole again in the end bay and comes out when the walker next passes z -94.85. Torches lit stay lit.
6. What an opening lets in follows the hour: the day's last light on the way in; in the escape the sun shaft and the mirror beam are gone and the roof hole lets in a pale cool shaft of moonlight. The pale shafts of picture 03 are daylight through the tomb doorway at the top of the ramp, behind the walker. The dusty light above the far door in picture 06 is the two fire bowls' light on dust and smoke; no opening is built there. The bright haze in the doorway of picture 12 is dust in torchlight.
7. The escape is one obstacle a room. Set-back points, read from the layout's escape path and doors: the burial chamber [-1.312, -3.0, -111.125] (beside the sarcophagus, mask in hand); the gallery [0, -3.5, -104.5]; the key room [0, -3.5, -71.0]; the bridge room [0, -3.5, -65.0], with the bridge whole again; the hall of pillars [0, -3.5, -53.0]; the ramp [0, -3.5, -28.0]. The sand gets the walker when it closes over his eyes; it gains only when he stops or turns back, and a walker who keeps moving toward the way out is never caught. A standing walker has about 20 s in any room (a planning number; the builder sets it for each room and logs it). On the span the stone breaks away piece by piece from the far-ledge end, behind him as he crosses and under him if he stands: a fall. The blades fall into the shaft before he reaches each; none strikes. Nothing that falls lands on the walker. The tomb front follows the walker, not a clock, and never shuts him in. Outside the doorway nothing catches.
8. An unreachable thing comes back: the torch to the other hand, lit if it was lit; the pry bar to its belt loop; the sun disc and the key to the satchel; the mask on the ground in front of the walker.
9. Picture 13b is seen from 6 m inside the canyon mouth (camera [1.147, 0.45, 23.638]); the walk ends at the mouth itself, [4.589, -1.2, 28.553].
10. Scarabs are a builder's point: in the treasury and the burial chamber, real size, a few at a time, still until the light reaches them, then away into cracks, never onto the walker. Logged.

Written 2:02 AM MT, Dec 2.

