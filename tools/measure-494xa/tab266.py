# Job 494xa, Orders 266/270: largest frames at the named places per run of a walk result, and the links there. Usage: tab266.py <json> [then.json]
import json, gzip, base64, sys, collections, re
d = json.load(open(sys.argv[1]))
if len(sys.argv) > 2: d = dict(d); d['then'] = json.load(open(sys.argv[2]))
KEY = ['pillars_mirrors_aligned', 'keyroom_entry', 'keyroom_trap_active', 'keyroom_unlocked', 'gallery_entry', 'gallery_approaching', 'gallery_scorpion_fight', 'gallery_scorpion_defeated', 'burial_entry', 'burial_lit', 'burial_unlocked', 'burial_lid_open', 'escape_burial_start', 'escape_burial_run', 'escape_gallery_start', 'escape_gallery_run']
print('machine', d.get('machine'))
for nm, o in (('run1', d), ('run2', d.get('then')), ('third', d.get('third'))):
    if not o or not isinstance(o.get('summary'), dict): print(nm, 'absent'); continue
    s = o['summary']; ll = s.get('linkList') or []; sm = s['samples']
    ss = next(m['t'] for m in s['marks'] if m['label'] == 'session_start')
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(o['frames_gz_b64'])).decode().splitlines() if l.strip()]
    pres = [r for r in rows if sm[r[2]].get('p')]
    by = collections.defaultdict(list)
    for r in pres: by[sm[r[2]]['s']].append(r[1])
    print('=====', nm, (o.get('tree') or {}).get('name'), '| exit', o.get('exit'), '| frames', len(pres), '| before session', sum(1 for v in ll if v[0] < ss), 'after', sum(1 for v in ll if v[0] >= ss))
    for k in KEY:
        v = sorted(by.get(k, []), reverse=True)
        print('    %-26s n=%4d top %s | >100: %d'% (k, len(v), [round(x) for x in v[:4]], sum(1 for x in v if x > 100)))
    bh = [v for v in ll if re.search('bowl|iron_holder', v[2])]
    print('    bowl/holder programs before session', sum(1 for v in bh if v[0] < ss), '| fpeum53 before', any('fpeum53' in v[7] and v[0] < ss for v in bh), '| fm71vw1 before', any('fm71vw1' in v[7] and v[0] < ss for v in bh))
    for v in ll:
        if v[0] >= ss:
            fr = next((r for r in rows if r[0] - r[1] <= v[0] <= r[0]), None)
            st = sm[fr[2]]['s'] if fr else None
            if st in ('pillars_mirrors_aligned', 'gallery_entry', 'gallery_scorpion_defeated', 'burial_entry', 'burial_lit', 'keyroom_entry', 'keyroom_trap_active') or re.search('explorer|bowl|iron_holder', v[2]):
                print('      link', st, round((v[0] - ss) / 1000, 1), v[2][:56], v[7], 'frame', round(fr[1]) if fr else None)
    f = max((r for r in pres if sm[r[2]]['s'] == 'gallery_scorpion_defeated'), key=lambda r: r[1], default=None)
    if f:
        t1 = f[0]; t0 = t1 - f[1]
        print('    scorpion-defeated frame', round(f[1]), 'at', round((t1 - ss) / 1000, 1), '| links within 1 s:', [v[2].split(' /')[0][:34] for v in ll if t0 - 1000 <= v[0] <= t1 + 1000], '| in frame:', [v[2][:30] for v in ll if t0 <= v[0] <= t1])
