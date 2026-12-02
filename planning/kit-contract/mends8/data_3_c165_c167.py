# C165 (Partner B.10, both kits): what "shows" means at Review stop 1, and what Phase 3 builds of other units for it.
# C166: the Swamp's figures and wording. C167: the Desert's figures and wording, and the scorpion where it rests.
# Figures: kitgen/calc/stop1_sight.swamp.out2.txt, stop1_sight.desert.out2.txt, gallery_sight.out.txt.

SHOWS = r'''"Shows" means in a straight line of sight in a frame of the stop, lit or not: the `standins` view decides'''
SHOWS_CFG = r'''Shows means in a straight line of sight in a frame of the stop, lit or not: the standins view decides.'''
P3 = r'''`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)'''
MEAS = r'''MEASURED by the manager on the solids of `world/layout.json`, not in a built scene'''

def MADE(own):
    return (r'''Each is made in a subfolder `sample/` of its unit's two folders (`src/scenes/<unit>/sample/`, `pipeline/blender/<unit>/sample/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those subfolders as it owns the ''' + own + r''' folders, and the rest of each unit's folders stays the build team's; then the subfolders pass to the build team in the same logged line''')

def MADE_LOG(own):
    return (r'''Each is made in a subfolder `sample/` of its unit's two folders. Until "Look lock" is written the quality team owns those subfolders as it owns the ''' + own + r''' folders, and the rest of each unit's folders stays the build team's; then the subfolders pass to the build team in the same logged line.''')

def RULE(own):
    return (r'''The builder checks it in the scene. Which parts a clip has in sight depends on where the performer looks: the builder picks the takes and logs them. In this phase the quality team builds the parts of other units that a frame of the stop has in sight, to the finish the frames of the stop need, and no nearer. Each stays a part of its own unit in `parts/PARTS.json`. ''' + MADE(own) + r''' (the manager's call, Dec 2, 2026; `kit/05-ARCHITECTURE.md`, Folders). A part is `built` when the `standins` view flags none of it in any frame of the stop. Each is finished in Phase 4, with its unit, and is not started over.''')

RUN = r''', and the builder runs it on every frame of the two stills and the two clips before the stop is delivered. '''
BUILDS = r'''the quality team builds in Phase 3 the parts of those units that a frame of the stop has in sight, to the finish the frames of the stop need, and no nearer.'''
KEPT = r'''In Phase 4 the build team finishes each part with its unit and does not start it over: what Phase 3 made is kept and built on, and where the stop had a part only far off it stays as the part's far form'''
PHASE4 = r'''The parts of these units that Phase 3 built for the frames of Review stop 1 (in each unit's `sample/` subfolder) are finished here with their units: the build team finishes each and does not start it over, and what Phase 3 made is kept and built on; where the stop had a part only far off, it stays as the part's far form.'''

# ---------- C165, both kits ----------
addafter('C165', 'AGENTS.md', SD,
 r'''Review stop 1 is not delivered while a stand-in is left in the look-sample unit or shows in anything the stop shows (the manager's call, Dec 2, 2026; `kit/08-BUILD-ORDER.md`, The three review stops).''',
 SHOWS + ' (' + P3 + ').')

add('C165', 'kit/PROGRESS.md', SD,
 r'''- Dec 2, 2026, 6:40 AM MT (the manager's call): Review stop 1 is never delivered while a stand-in''',
 r'''- Dec 2, 2026, 6:40 AM MT, changed Dec 2, 2026, {T8} MT (the manager's call): Review stop 1 is never delivered while a stand-in''')

# ---------- C166, the Swamp ----------
def PS(fig):
    f = (r'''; 42.4 % of the still beside `S02` and 29.8 % of the still beside `LOOK`, the water from 4.9 m''', r'''; 6.7 % and 9.2 %''', r'''; 2.0 % and 4.6 %''') if fig else ('', '', '')
    return (r'''the water beyond the broken end with its trunks, its old posts and the fallen head (unit `crossing`''' + f[0] + r'''), the causeway with its kerbs, its flight, its heads and the vines that close the way (unit `causeway`''' + f[1] + r''') and the temple front with its tiers, its door frame, the tree on its roof and the two trunks beside it (unit `gate`''' + f[2] + ')')
def BACK_S(fig):
    f = r'''; 26.8 % of rays all round from the walker's eye, a point every half metre of the boardwalk's path''' if fig else ''
    return r'''the water, the trunks, the dock and the first run of the boardwalk at the landing (unit `landing`''' + f + ')'

add('C165, C166', 'kit/08-BUILD-ORDER.md', ('S',),
 r'''- The far things of the two stills. The stills look down the axis and show the causeway (kerbs, flight, heads; unit `causeway`) and the temple front with the round door and the tree (unit `gate`). The quality team builds those far things in this phase, to the finish the two stills and the clip need as seen from the boardwalk through the fog, and no nearer. Each stays a part of its own unit in `parts/PARTS.json`. They are made in their own units' folders (`src/scenes/causeway/`, `src/scenes/gate/`, `pipeline/blender/causeway/`, `pipeline/blender/gate/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those folders as it owns the boardwalk's; then all pass to the build team in the same logged line (the manager's call, Dec 2, 2026; `kit/05-ARCHITECTURE.md`, Folders). Each is `built` when it holds no flagged pixel in the `standins` view from the two cameras and along the clip. Each is finished for near views in Phase 4, with its unit.''',
 r'''- What the stop has in sight of other units. ''' + SHOWS + RUN + MEAS + r''', with light and fog not counted and each moving piece where the layout has it at rest: the two stills have in sight ''' + PS(True) + r'''. Looking back, the clips have in sight ''' + BACK_S(True) + '. ' + RULE("boardwalk's") + r''' Where the `standins` view flags a room inside the temple through a gap between the temple's boxes in the layout (MEASURED the same way in the still beside `LOOK`: 288 pixels of `roots`, 79 of `sideroom` and 18 of `heart`, of 4,161,600), the builder closes the gap with the temple's own stone and logs it.''')

add('C165, C166', 'kit/08-BUILD-ORDER.md', ('S',),
 r'''The far things of `causeway` and `gate` that Phase 3 built for the stills of Review stop 1 are finished here for near views: the build team finishes each and does not start it over, and what Phase 3 made stays as the part's far form.''',
 PHASE4)

add('C165, C166', 'kit/05-ARCHITECTURE.md', ('S',),
 r'''In Phase 3 the quality team also builds the far parts of `causeway` and `gate` that the look sample's two stills and its clip show, as seen from the boardwalk and no nearer (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)). Each stays a part of its own unit in `parts/PARTS.json` and is finished in Phase 4 with its unit. They are made in their own units' folders (`src/scenes/causeway/`, `src/scenes/gate/`, `pipeline/blender/causeway/`, `pipeline/blender/gate/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those folders as it owns the boardwalk's; then all pass to the build team in the same logged line. In Phase 4 the build team finishes each part for near views and does not start it over: what Phase 3 made stays as the part's far form (the manager's call, Dec 2, 2026).''',
 r'''In Phase 3 the quality team also builds the parts of `crossing`, `causeway`, `gate` and `landing` that a frame of Review stop 1 has in a straight line of sight, to the finish the frames of the stop need and no nearer (''' + P3 + r'''). Each stays a part of its own unit in `parts/PARTS.json` and is finished in Phase 4 with its unit. ''' + MADE("boardwalk's") + '. ' + KEPT + r''' (the manager's call, Dec 2, 2026).''')

add('C165, C166', 'kit/03-METHOD.md', ('S',),
 r'''The far things the two stills and the clip show, the causeway with its kerbs, flight and heads and the temple front with the round door and the tree, belong to the units `causeway` and `gate`. The quality team builds them in Phase 3 too, to the finish those views need as seen from the boardwalk through the fog, and no nearer. Each stays a part of its own unit in `parts/PARTS.json`, is `built` when it holds no flagged pixel in the `standins` diagnostic view from the two cameras and along the clip, and is finished for near views in Phase 4, with its unit (the manager's call, Dec 2, 2026).''',
 r'''The frames of Review stop 1 have parts of other units in a straight line of sight: in the two stills ''' + PS(False) + r''', and, where a clip looks back, ''' + BACK_S(False) + r'''. So ''' + BUILDS + r''' Each stays a part of its own unit in `parts/PARTS.json`, is `built` when the `standins` diagnostic view flags none of it in any frame of the stop, and is finished in Phase 4, with its unit (the manager's call, Dec 2, 2026; ''' + P3 + ').')

add('C165, C166', 'kit/07-QUALITY-BAR.md', ('S',),
 r'''Here the two stills look down the axis and show the causeway with its kerbs, its flight and its heads (unit `causeway`) and the temple front with the round door and the tree (unit `gate`), and those units are built in Phase 4. So the quality team builds those far things in Phase 3, to the finish the two stills and the clip need as seen from the boardwalk through the fog, and no nearer. Each stays a part of its own unit in `parts/PARTS.json`. It is `built` when it holds no flagged pixel in the `standins` view from the two cameras and along the clip, and it is finished for near views in Phase 4, with its unit.''',
 SHOWS + r'''. Here the two stills look down the axis and have in sight ''' + PS(False) + r''', and a clip that looks back has in sight ''' + BACK_S(False) + r'''; those units are built in Phase 4 (''' + MEAS + r'''; the builder checks it in the scene). So ''' + BUILDS + r''' Each stays a part of its own unit in `parts/PARTS.json`. It is `built` when the `standins` view flags none of it in any frame of the stop, and it is finished in Phase 4, with its unit.''')

add('C165, C166', 'config/showcase.json', ('S',),
 r'''The far things the two stills and the clip show, the causeway (unit causeway) and the temple front with the round door and the tree (unit gate), are built in Phase 3 to the finish those views need, as seen from the boardwalk through the fog, and no nearer; each stays a part of its own unit and is finished for near views in Phase 4 (the manager's call (Dec 2, 2026)).''',
 SHOWS_CFG + r''' The parts of other units that the frames of the stop have in sight, of the units crossing, causeway and gate in the two stills and of landing where a clip looks back, are built in Phase 3 to the finish the frames of the stop need, and no nearer; each stays a part of its own unit and is finished in Phase 4 with its unit, not started over (the manager's call (Dec 2, 2026)).''')

add('C166', 'kit/10-KICKOFF.md', ('S',),
 r'''The two stills look down the boardwalk toward the temple and show the causeway and the temple front. So those far things are built for this stop too, to the finish those views need through the fog; they are finished for near views later, with their own units.''',
 r'''The two stills look down the boardwalk toward the temple, and they have in sight the water beyond the broken end, the causeway and the temple front; a clip that looks back has the landing in sight. So those parts of the places around the boardwalk are built for this stop too, to the finish the stop's frames need; they are finished later, with their own units.''')

add('C165, C166', 'kit/PROGRESS.md', ('S',),
 r'''The two stills of stop 1 look down the axis and show the causeway (kerbs, flight, heads; unit `causeway`) and the temple front with the round door and the tree (unit `gate`). The quality team builds those far things in Phase 3, to the finish the two stills and the clip need as seen from the boardwalk through the fog, and no nearer. Each stays a part of its own unit in `parts/PARTS.json`, is `built` when it holds no flagged pixel in the `standins` view from the two cameras and along the clip, and is finished for near views in Phase 4, with its unit. The far parts are made in their own units' folders. Until "Look lock" is written the quality team owns those folders as it owns the boardwalk's; then all pass to the build team in the same logged line. In Phase 4 the build team finishes each part for near views and does not start it over: what Phase 3 made stays as the part's far form.''',
 SHOWS + r'''. The two stills of stop 1 look down the axis and have in sight ''' + PS(False) + r''', and a clip that looks back has in sight ''' + BACK_S(False) + ' (' + MEAS + r'''; the Builder checks it in the scene). So ''' + BUILDS + r''' Each stays a part of its own unit in `parts/PARTS.json`, is `built` when the `standins` view flags none of it in any frame of the stop, and is finished in Phase 4, with its unit. ''' + MADE_LOG("boardwalk's") + ' ' + KEPT + '.')

# ---------- C167, the Desert ----------
def PD(fig):
    f = r'''; 0.21 % of the still beside `S08` and 0.22 % of the still beside `LOOK`, from 34.8 m''' if fig else ''
    return r'''the burial chamber with its gold back wall, sun disc and star band, its sarcophagus, its raised floor and step, its two short fire troughs and its floor (unit `burial`''' + f + ')'
def BACK_D(fig):
    f = (r'''; 7.5 % of rays all round from the walker's eye, a point every half metre of the clips' path''', r'''; 0.08 %''', r'''; 0.05 %, from 17.1 m''') if fig else ('', '', '')
    return (r'''the wall the gallery shares with the key room, which is a solid of `keyroom` in the layout, and through its open door the key room (unit `keyroom`''' + f[0] + r'''), and beyond it parts of the blade bridge (unit `bridge`''' + f[1] + r''') and the far door and far wall of the hall of pillars (unit `pillars`''' + f[2] + ')')
RESTS = r'''the scorpion is still at rest in its end bay, in the dark, and it is in a straight line of sight from every point of that path, so it is built as it rests before the stop is delivered (the manager's call, Dec 2, 2026).'''

add('C165, C167', 'kit/08-BUILD-ORDER.md', ('D',),
 r'''- A creature is its own unit. It holds stop 1 only if the stop shows it. Here the scorpion is not shown: it is still in its end bay and not seen.''',
 r'''- A creature is its own unit. It holds stop 1 only if the stop shows it. Here the scorpion is shown: where it rests, in the dark end bay, it is in a straight line of sight in both stills and from every point of the clips' path (''' + MEAS + r''': its box in the layout takes 5,630 pixels of the still beside `S08` and 5,822 of the still beside `LOOK`, of 4,161,600, 0.14 % of each, from 32.3 m, and is in sight from all 81 points taken along the path; the end bay is open to the aisle, and no king or plinth hides a 3 m body: only the dark does). So it holds the stop as it rests: it is built in this phase as it lies in its end bay, by the build team with its surface by the quality team, to the finish the frames of the stop need, and no nearer (the manager's call, Dec 2, 2026). It is not lit for the stop: the far end stays black, as `S08` and `LOOK` show it. The builder checks it in the scene.
- What the stop has in sight of other units. ''' + SHOWS + RUN + MEAS + r''', with light not counted and each moving piece where the layout has it at rest: the two stills have in sight, through the far doorway (2.2 m wide and 2.6 m high, 34.2 m from the camera of the still beside `S08`), ''' + PD(True) + r''', and so has a clip that looks down the gallery. Looking back, the clips have in sight ''' + BACK_D(True) + '. ' + RULE("gallery's"))

add('C167', 'kit/08-BUILD-ORDER.md', ('D',),
 r'''the scorpion is still in its end bay and is seen in neither (the manager's call, Dec 2, 2026).''',
 RESTS)

add('C165, C167', 'kit/08-BUILD-ORDER.md', ('D',),
 r'''`keyroom`, `burial`. `scorpion`, begun in Phase 3, is finished with `gallery`.''',
 r'''`keyroom`, `burial`. ''' + PHASE4 + r''' `scorpion`, begun in Phase 3, is finished with `gallery`.''')

addafter('C165, C167', 'kit/05-ARCHITECTURE.md', ('D',),
 r'''the quality team also owns `src/scenes/gallery/` and `pipeline/blender/gallery/`; then they pass to the build team, logged.''',
 r'''In Phase 3 the quality team also builds the parts of `burial`, `keyroom`, `bridge` and `pillars` that a frame of Review stop 1 has in a straight line of sight, to the finish the frames of the stop need and no nearer (''' + P3 + r'''). Each stays a part of its own unit in `parts/PARTS.json` and is finished in Phase 4 with its unit. ''' + MADE("gallery's") + '. ' + KEPT + r'''. The scorpion, which the stop has in sight where it rests, is built for the stop in its own folder, `src/creatures/scorpion/`, by the build team, with its surface by the quality team (the manager's call, Dec 2, 2026).''')

addafter('C165, C167', 'kit/03-METHOD.md', ('D',),
 r'''The way of working that passes there is the way every other unit is made.''',
 r'''The frames of Review stop 1 have parts of other units in a straight line of sight: in the two stills, through the far doorway, ''' + PD(False) + r''', and, where a clip looks back, ''' + BACK_D(False) + r'''. So ''' + BUILDS + r''' Each stays a part of its own unit in `parts/PARTS.json`, is `built` when the `standins` diagnostic view flags none of it in any frame of the stop, and is finished in Phase 4, with its unit. The scorpion is in sight too, where it rests in its dark end bay, and is built as it rests before the stop is delivered (the manager's call, Dec 2, 2026; ''' + P3 + ').')

addafter('C165, C167', 'kit/07-QUALITY-BAR.md', ('D',),
 r'''so the `standins` view holds no flagged pixel from the cameras of the two stills, along the clip and along the human-motion test clip.''',
 SHOWS + r'''. Here the two stills look down the gallery and have in sight, through the far doorway, ''' + PD(False) + r''', and a clip that looks back has in sight ''' + BACK_D(False) + r'''; those units are built in Phase 4 (''' + MEAS + r'''; the builder checks it in the scene). So ''' + BUILDS + r''' Each stays a part of its own unit in `parts/PARTS.json`. It is `built` when the `standins` view flags none of it in any frame of the stop, and it is finished in Phase 4, with its unit.''')

add('C167', 'kit/07-QUALITY-BAR.md', ('D',),
 r'''the stop does not show the scorpion (Judged views).''',
 r'''the stop shows the scorpion, at rest in its end bay, in the dark (Judged views).''')

add('C167', 'kit/07-QUALITY-BAR.md', ('D',),
 r'''the scorpion is still in its end bay and is seen in neither (the manager's call, Dec 2, 2026).''',
 RESTS)

addafter('C165, C167', 'config/showcase.json', ('D',),
 r'''Stop 1 is delivered only once no stand-in is left in the look-sample unit or shows in anything the stop shows.''',
 SHOWS_CFG + r''' The parts of other units that the frames of the stop have in sight, of the unit burial through the far doorway in the two stills and of keyroom, bridge and pillars where a clip looks back, are built in Phase 3 to the finish the frames of the stop need, and no nearer; each stays a part of its own unit and is finished in Phase 4 with its unit, not started over. The scorpion is in sight where it rests in its end bay, in the dark, and is built as it rests before the stop is delivered (the manager's call (Dec 2, 2026)).''')

add('C167', 'kit/10-KICKOFF.md', ('D',),
 r'''The scorpion is not in this stop: at that point of the walk it is still in its end bay and not seen.''',
 r'''The two stills look down the gallery, and they have in sight the doorway of the burial chamber at the far end and the dark end bay where the scorpion waits; a clip that looks back has the key room in sight, through its open door. So what stands there is built for this stop too, to the finish the stop's frames need, and is finished later, with its own unit. The far end stays dark, as in your pictures, and the scorpion does not come out in this stop.''')

add('C165, C167', 'kit/PROGRESS.md', ('D',),
 r'''A creature holds stop 1 only if the stop shows it: the scorpion is not shown.''',
 SHOWS + r'''. The two stills of stop 1 look down the gallery and have in sight, through the far doorway, ''' + PD(False) + r''', and a clip that looks back has in sight ''' + BACK_D(False) + ' (' + MEAS + r'''; the Builder checks it in the scene). So ''' + BUILDS + r''' Each stays a part of its own unit in `parts/PARTS.json`, is `built` when the `standins` view flags none of it in any frame of the stop, and is finished in Phase 4, with its unit. ''' + MADE_LOG("gallery's") + ' ' + KEPT + r'''. A creature holds stop 1 only if the stop shows it: the scorpion is shown, at rest in its end bay, in the dark, in a straight line of sight in both stills and from every point of the clips' path. It is built as it rests, by the build team with its surface by the quality team, to the finish the frames of the stop need, before the stop is delivered.''')

# the state of the gallery at the tick of the two stills, six places
STATE_OLD = r'''the far end is black, and the scorpion is still in its end bay and not seen'''
STATE_NEW = r'''the far end is black, and the scorpion is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight'''
for _file in ('kit/02-SUBJECT.md', 'kit/04-LOOK.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'config/showcase.json', 'kit/PROGRESS.md'):
    add('C167', _file, ('D',), STATE_OLD, STATE_NEW)

add('C167', 'kit/PROGRESS.md', ('D',),
 r'''- Dec 2, 2026, 6:40 AM MT, changed Dec 2, 2026, 6:44 AM MT (the manager's call): the two stills of the look sample''',
 r'''- Dec 2, 2026, 6:40 AM MT, changed Dec 2, 2026, 6:44 AM MT and {T8} MT (the manager's call): the two stills of the look sample''')
