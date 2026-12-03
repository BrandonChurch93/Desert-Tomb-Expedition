import json, math, sys, itertools
sys.path.insert(0, '.')
from clear import check_line, seg_pt
L = json.load(open('<manager's machine>/repos/Swamp-Temple-Expedition/world/layout.json'))
def area(i): return [a for a in L['areas'] if a['id'] == i][0]
KINDS = {'pillar','tree','statue','prop','wall','plinth','platform','step'}
wade = [p['p'] for p in area('2')['path']][3:] + [p['p'] for p in area('2a')['path']]
def off_path(p): return min(seg_pt((wade[i-1][0], wade[i-1][2]), (wade[i][0], wade[i][2]), p)[0] for i in range(1, len(wade)))
Y=-1.2; best=[]
for az, bx, bz in itertools.product([42.6,42.7,42.8,42.9,43.0], [3.8,3.9,4.0,4.1,4.2], [35.0,35.1,35.2,35.3,35.4,35.5]):
    pts = [[-4.0,Y,55.0],[-9.0,Y,48.0],[-7.0,Y,az],[bx,Y,bz],[4.4,Y,28.5]]
    rows = check_line(L, pts, 0.45, -1.6, -1.0, KINDS, {'1','2','2a','3'}, skip=('Alligator (wake)',))
    worst = rows[0][0]
    a=(-7.0,az); b=(bx,bz); s=math.hypot(b[0]-a[0], b[1]-a[1])
    d,k = seg_pt(a,b,(0,40.6))
    body = min(off_path((b[0]-(b[0]-a[0])*t/s, b[1]-(b[1]-a[1])*t/s)) for t in [i*0.1 for i in range(39)])
    past = s*(1-k)
    best.append((round(worst,3), round(d,2), round(body,2), round(past,2), az, bx, bz, rows[0][4]))
best.sort(key=lambda r: (-(r[0]>=0.30), -(r[2]>=1.0), r[1]))
for r in best[:14]: print(r)
