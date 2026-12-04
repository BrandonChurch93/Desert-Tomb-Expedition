#!/usr/bin/env python3
"""measure_014_part_c.py <layout.json> <showcase.json>

The figures of rules 1 and 7 of addendum 014 that the text of Dec 3, 2026, 7:29 PM MT gives as measured by a helper of
the manager, from the layout's boxes and the config's keys alone. Prints JSON. Writes nothing.
"""
import json, math, sys
L = json.load(open(sys.argv[1])); C = json.load(open(sys.argv[2]))
def solid(area, name):
    s = [x for a in L['areas'] if a['id'] == area for x in a['solids'] if x['name'] == name]
    assert len(s) == 1, name
    assert s[0]['shape'] == 'box' and s[0]['turn_y_deg'] == 0
    return [(round(c - z / 2, 6), round(c + z / 2, 6)) for c, z in zip(s[0]['centre'], s[0]['size'])]
out = {}
# ---- rule 1 ----
void = solid('6', 'Gap high in the right wall')
fire = [f for a in L['areas'] if a['id'] == '6' for f in a['fires'] if f['name'] == 'Gap high in the right wall'][0]
p = fire['p']; patch = [0.35, 0, -16.95]; core = [2.5, 2.63, -18.04]
tall = void[1][1] - void[1][0]; thick = void[0][1] - void[0][0]; wide = void[2][1] - void[2][0]
drop = (p[1] - patch[1]) / (p[0] - patch[0])
out['rule1'] = {
    'p': p, 'void': void, 'tall_m': tall, 'thick_m': thick, 'wide_along_hall_m': wide,
    'fall_per_m_across_from_p': round(drop, 4), 'band_m': round(tall - thick * drop, 3), 'band_lays_m': round((tall - thick * drop) / drop, 2),
    'cut_on_inner_face_lays_across_m': sorted(round(tall / d, 2) for d in (drop, (core[1] - patch[1]) / (2.5 - patch[0]), (p[1] - patch[1]) / (2.5 - patch[0]))),
    'reader_patch_along_hall_m': 0.5,
    'reader_patch_z': [-17.2, -16.7],
    # a beam of one direction (every ray as the line from p to the patch's point) through the opening on the inner face:
    # along the hall the patch is as wide as the opening, and it slants by the beam's own drift over the patch's length across
    'one_direction_beam_patch_wide_along_hall_m': round(wide, 2),
    'one_direction_beam_slant_along_hall_m': round((tall / drop) * abs(patch[2] - p[2]) / (p[0] - patch[0]), 2),
    'one_direction_beam_reach_along_hall_m': round(wide + (tall / drop) * abs(patch[2] - p[2]) / (p[0] - patch[0]), 2),
}
# ---- rule 7 ----
EYE = C['walk']['eyeHeightM']; HALF = C['walk']['bodyWidthM'] / 2; RISE = C['walk']['build']['stepRiseM']
head = solid('3', 'Near left head (wrapped in roots)'); plinth = solid('3', 'Plinth of the near left head'); wing = solid('3', 'Head platform, left wing')
kerb = solid('3', 'Kerb, left'); side = solid('3', 'Flight side wall, left'); bed = solid('2a', 'Bed under the crossing')
steps = [solid('3', 'Flight step %d' % k) for k in range(1, 11)]
FACE_Z = head[2][1]; mid = [(head[0][0] + head[0][1]) / 2, (head[1][0] + head[1][1]) / 2, FACE_Z]
corners = [[x, y, FACE_Z] for x in head[0] for y in head[1]]
W, H = C['formats']['sceneStill']['width'], C['formats']['sceneStill']['height']
HF = C['formats']['captureFovDegrees']; VF = 2 * math.degrees(math.atan(math.tan(math.radians(HF / 2)) * H / W))
def dist(e): return math.dist(e, mid)
def off(e): return math.degrees(math.atan2(abs(e[0] - mid[0]), e[2] - mid[2]))
def spans(e):
    el = [math.degrees(math.atan2(c[1] - e[1], math.hypot(c[0] - e[0], c[2] - e[2]))) for c in corners]
    az = [math.degrees(math.atan2(c[0] - e[0], -(c[2] - e[2]))) for c in corners]
    return round(min(el), 1), round(max(el), 1), round(max(el) - min(el), 1), round(max(az) - min(az), 1)
def fits(e, pts, hf=HF, vf=VF, step=0.5):
    """Whether one aim (yaw, pitch, no roll) holds every point in a frame hf wide and vf high."""
    tx, ty = math.tan(math.radians(hf / 2)), math.tan(math.radians(vf / 2))
    base_yaw = math.degrees(math.atan2(mid[0] - e[0], mid[2] - e[2]))
    y = base_yaw - 40
    while y <= base_yaw + 40:
        pch = -30.0
        while pch <= 60:
            cy, sy, cp, sp = math.cos(math.radians(y)), math.sin(math.radians(y)), math.cos(math.radians(pch)), math.sin(math.radians(pch))
            f = (sy * cp, sp, cy * cp); r = (cy, 0, -sy); u = (-sy * sp, cp, -cy * sp)
            ok = True
            for q in pts:
                d = [q[i] - e[i] for i in range(3)]
                z = sum(d[i] * f[i] for i in range(3))
                if z <= 0 or abs(sum(d[i] * r[i] for i in range(3)) / z) > tx or abs(sum(d[i] * u[i] for i in range(3)) / z) > ty: ok = False; break
            if ok: return True
            pch += step
        y += step
    return False
def scaled(s): return [[mid[0] + (c[0] - mid[0]) * s, mid[1] + (c[1] - mid[1]) * s, c[2]] for c in corners]
left_x = round(side[0][1] + HALF, 3)   # the walker's middle stands half a body from the flight's side wall
r7 = {'face_middle': mid, 'face_box': {'x': head[0], 'y': head[1], 'z': FACE_Z}, 'head_note': [s for a in L['areas'] if a['id'] == '3' for s in a['solids'] if s['name'] == 'Near left head (wrapped in roots)'][0]['note'],
      'platform_ends_before_face_m': round(wing[2][1] - FACE_Z, 3), 'plinth_before_face_m': round(plinth[2][1] - FACE_Z, 3),
      'eye_in_water_under_platform_top_m': round(wing[1][1] - (bed[1][1] + EYE), 3),
      'frame_deg': {'wide': HF, 'high': round(VF, 2), 'format': [W, H]}, 'left_edge_x': left_x, 'steps': []}
for k, s in enumerate(steps, 1):
    row = {'step': k, 'top_y': s[1][1], 'z': s[2]}
    for name, z in (('near', s[2][0]), ('middle', (s[2][0] + s[2][1]) / 2), ('far', s[2][1])):
        e = [left_x, s[1][1] + EYE, z]
        row[name] = {'eye': [round(v, 3) for v in e], 'm_from_face_middle': round(dist(e), 2), 'deg_off_front': round(off(e), 1), 'box_face_el_lo_hi_span_az_span': spans(e), 'box_face_whole_in_frame': fits(e, corners)}
    r7['steps'].append(row)
e3 = [left_x, steps[2][1][1] + EYE, (steps[2][2][0] + steps[2][2][1]) / 2]
s_fit = max(s / 100 for s in range(10, 101) if fits(e3, scaled(s / 100), step=0.25))
r7['from_third_step_largest_share_of_box_face_whole_in_frame'] = s_fit
# every standing place on the flight (walker's middle half a body from each side wall), within 2.5 m of the face's middle
best = None; within = 0; within_fit = 0
for s in steps:
    z = s[2][0]
    while z <= s[2][1] + 1e-9:
        x = left_x
        while x <= -left_x + 1e-9:
            e = [x, s[1][1] + EYE, z]; d = dist(e)
            ok = fits(e, corners, step=1.0)
            if d <= 2.5: within += 1; within_fit += ok
            if ok and (best is None or d < best[0]): best = (round(d, 2), [round(v, 3) for v in e], round(off(e), 1), steps.index(s) + 1)
            x += 0.2
        z += 0.0875
r7['flight_places_within_2_5_m'] = within; r7['of_them_with_box_face_whole_in_frame'] = within_fit
r7['nearest_flight_place_with_box_face_whole_in_frame'] = best
# the wing: where the walker's middle can stand by the boxes (half a body from the plinth), and how far that is from the head's box
r7['wing'] = {'wing': wing, 'kerb': kerb, 'kerb_high_m': round(kerb[1][1] - wing[1][1], 3), 'walk.build.stepRiseM': RISE, 'kerb_stops_the_body': kerb[1][1] > wing[1][1] + RISE + 1e-9,
              'top_step_top_y': steps[0][1][1], 'rise_step1_to_wing_m': round(wing[1][1] - steps[0][1][1], 3), 'top_step_meets_wing_x': [max(steps[0][0][0], wing[0][0]), min(steps[0][0][1], wing[0][1])],
              'beside_head_feet_x': round(plinth[0][1] + HALF, 3), 'beside_head_m_from_box': round(plinth[0][1] + HALF - head[0][1], 3),
              'before_face_feet_z': [round(plinth[2][1] + HALF, 3), wing[2][1]], 'before_face_m_from_face': [round(plinth[2][1] + HALF - FACE_Z, 3), round(wing[2][1] - FACE_Z, 3)],
              'performer.build.armReachM': C['performer']['build']['armReachM'], 'engine.desktopHandFarM': C['engine']['desktopHandFarM']}
way = [q['p'] for a in L['areas'] if a['id'] == '3' for q in a['path']]
r7['path_x'] = sorted(set(q[0] for q in way)); r7['path_to_near_head_box_m'] = round(abs(head[0][1] - way[1][0]), 3)
r7['path_to_face_middle_m'] = round(min(math.hypot(mid[0] - 0, mid[2] - max(4.0, min(20.0, mid[2]))), 99), 2)
out['rule7'] = r7
print(json.dumps(out, indent=1))
