#!/usr/bin/env python3
# Job 494xa: names what was built in each frame that built a shader. Joins the probe's link list of a cause run
# (summary.linkList = [page ms, running number, "material name / material type", 1 if the name is new, define count,
# defines added against the last program of that name, defines removed, text hashes]) to the frames by the page's clock:
# a link belongs to the frame whose gap covers its time.
# Usage: links_table.py <result.json> [area id, default 7] [walk|escape|all, default walk] [least frame ms, default 250]
import json, sys, gzip, base64, bisect, collections
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Escape start at the mask'}
p = sys.argv[1]; area = sys.argv[2] if len(sys.argv) > 2 else '7'; phase = sys.argv[3] if len(sys.argv) > 3 else 'walk'; least = float(sys.argv[4]) if len(sys.argv) > 4 else 250
d = json.load(open(p)); s = d['summary']; sm = s['samples']; ll = s.get('linkList') or []
rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
ends = [r[0] for r in rows]
per = collections.defaultdict(list)
for l in ll:
    i = bisect.bisect_left(ends, l[0])
    if i < len(rows): per[i].append(l)
print(f"== {d['label']} | page {d.get('page_code')} | wall {d['wall_s']} s | exit {d['exit']} | links named {len(ll)} | area {NAMES.get(area, area)} | {phase} | frames of {least:.0f} ms or more")
def fam(name):
    n = name.split(' / ')[0]
    return n
tot = collections.Counter(); totms = collections.Counter(); nfr = 0; nlinks = 0; sumgap = 0; bystate = collections.defaultdict(lambda: [0, 0, 0.0])
for i, r in enumerate(rows):
    x = sm[r[2]] if r[2] < len(sm) else {}
    if not x.get('p') or (area != 'all' and x.get('a') != area): continue
    esc = bool(x.get('esc')) or str(x.get('s')).startswith('escape_')
    if phase != 'all' and (phase == 'escape') != esc: continue
    L = per.get(i, [])
    if L:
        b = bystate[x.get('s')]; b[0] += 1; b[1] += len(L); b[2] += r[1]
    if r[1] < least: continue
    nfr += 1; nlinks += len(L); sumgap += r[1]
    names = collections.Counter(l[2] for l in L)
    for k, v in names.items(): tot[k] += v; totms[k] += r[1] * v / max(1, len(L))
    what = '; '.join(f"{k}{' x' + str(v) if v > 1 else ''}" for k, v in names.most_common(4)) + (f"; and {len(names) - 4} more names" if len(names) > 4 else '')
    ch = ''
    if len(L) == 1 and not L[0][3]: ch = f" | against the last of that name: added {L[0][5][:6]} removed {L[0][6][:6]}"
    print(f"  {r[0] / 1000:7.1f} s | {r[1]:6.0f} ms | state {x.get('s')} | torches {x.get('gt')} | links {len(L):3} | {what if L else 'NO LINK IN THIS FRAME'}{ch}")
print(f"  SUM: {nfr} frames, {sumgap / 1000:.1f} s, {nlinks} links")
print('  BY GAME STATE (every frame with a link, any length): ' + '; '.join(f"{k}: {v[0]} frames, {v[1]} links, {v[2] / 1000:.1f} s" for k, v in bystate.items()))
print('  BY NAME (links, share of the frame time):')
for k, v in tot.most_common(40): print(f"    {v:4} | {totms[k] / 1000:6.1f} s | {k}")
# Short form for whole plays: links_table.py <result.json> all all 1000 prints every frame of a second or more; the
# line "FAMILIES" below sums the programs built in those frames by the first word of the material's name.
fam2 = collections.Counter()
for i, r in enumerate(rows):
    x = sm[r[2]] if r[2] < len(sm) else {}
    if not x.get('p') or r[1] < least or (area != 'all' and x.get('a') != area): continue
    esc = bool(x.get('esc')) or str(x.get('s')).startswith('escape_')
    if phase != 'all' and (phase == 'escape') != esc: continue
    for l in per.get(i, []):
        n = l[2].split(' / ')[0]; fam2[(n.split('_')[0] if ' ' not in n and '_' in n else '(no name) ' + l[2].split(' / ')[-1])] += 1
print('  FAMILIES: ' + ', '.join(f"{k} {v}" for k, v in fam2.most_common()))
