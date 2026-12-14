# lc_cross.py: the slowest single frame at every change of the drawn rooms, baseline build against trial build.
import json, sys
def load(p): return [json.loads(l) for l in open(p)]
B = load('/dev/shm/q3/lc/cross_base/cross.jsonl'); T = load('/dev/shm/q3/lc/cross_trial/cross.jsonl')
assert len(B) == len(T)
print('steps', len(B))
rows = []
prev = {}
for b, t in zip(B, T):
    assert b['leg'] == t['leg'] and b['i'] == t['i'] and b['visible'] == t['visible']
    key = b['leg']
    change = prev.get(key) is not None and prev[key] != b['visible']
    lampchange = prev.get(key + 'L') is not None and prev[key + 'L'] != t['lampsOn']
    rows.append(dict(leg=b['leg'], i=b['i'], p=b['p'], vis=b['visible'], change=change, lampchange=lampchange, bms=b['ms'], bms2=b['ms2'], tms=t['ms'], tms2=t['ms2'], bOn=b['lampsOn'], tOn=t['lampsOn'], tOut=t['lampsOut'], same=b['sha'] == t['sha']))
    prev[key] = b['visible']; prev[key + 'L'] = t['lampsOn']
short = dict(camp='ca', front='fr', ramp='ra', pillars='pi', treasury='tr', bridge='br', keyroom='ke', gallery='ga', burial='bu')
for leg in ['there-1', 'back-1', 'there-2', 'back-2']:
    R = [r for r in rows if r['leg'] == leg]
    print(f"== {leg}: steps {len(R)}; whole-leg sum of first frames base {sum(r['bms'] for r in R):.0f} ms trial {sum(r['tms'] for r in R):.0f} ms; steady sum base {sum(r['bms2'] for r in R):.0f} trial {sum(r['tms2'] for r in R):.0f}; worst frame base {max(r['bms'] for r in R):.0f} trial {max(r['tms'] for r in R):.0f}; pictures same hash {sum(r['same'] for r in R)} of {len(R)}")
    for r in R:
        if r['change'] or r['lampchange'] or r['i'] == 0:
            print(f"  i{r['i']:3d} z{r['p'][2]:7.1f} x{r['p'][0]:5.1f} [{','.join(short[v] for v in r['vis'])}] lamps on base {r['bOn']} trial {r['tOn']} | first frame base {r['bms']:6.0f} trial {r['tms']:6.0f} (extra over steady: base {r['bms']-r['bms2']:+5.0f} trial {r['tms']-r['tms2']:+5.0f}) | steady base {r['bms2']:5.0f} trial {r['tms2']:5.0f}")
# hitch table: extra of first frame over the steady one, at steps where the trial's lamp count changed
print('== extra ms of the first frame over the steady frame, top 12 steps of the trial (any step)')
for r in sorted(rows, key=lambda r: -(r['tms'] - r['tms2']))[:12]:
    print(f"  {r['leg']} i{r['i']} z{r['p'][2]:.1f} trial extra {r['tms']-r['tms2']:+.0f} (base extra {r['bms']-r['bms2']:+.0f}) change {r['change']} lampchange {r['lampchange']}")
print('== same, top 12 of the baseline')
for r in sorted(rows, key=lambda r: -(r['bms'] - r['bms2']))[:12]:
    print(f"  {r['leg']} i{r['i']} z{r['p'][2]:.1f} base extra {r['bms']-r['bms2']:+.0f} (trial extra {r['tms']-r['tms2']:+.0f}) change {r['change']} lampchange {r['lampchange']}")
