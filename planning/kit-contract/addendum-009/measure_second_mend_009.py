import json, math, sys
sys.argv = ['x', '<manager's machine>/tmp_hist/007_tests/Swamp-Temple-Expedition/world/layout.json', '<manager's machine>/tmp/mend_009/layout_before.json']
A = json.load(open(sys.argv[1])); B = json.load(open(sys.argv[2]))
def area(L, i): return [a for a in L['areas'] if a['id'] == i][0]
def solid(L, i, n):
    f = [s for s in area(L, i)['solids'] if s['name'] == n]; assert len(f) == 1; return f[0]
def xz(p): return (p[0], p[2])
H = 'Carved head on the back wall, right (ring)'
for L, nm in ((B, 'before'), (A, 'after')):
    h = solid(L, '7', H); print(nm, h['centre'], h['size'], h.get('turn_y_deg'), h['kind'], h.get('moves'))
    x0, x1 = h['centre'][0]-h['size'][0]/2, h['centre'][0]+h['size'][0]/2
    z0, z1 = h['centre'][2]-h['size'][2]/2, h['centre'][2]+h['size'][2]/2
    print('   box x %.3f..%.3f z %.3f..%.3f  y %.2f..%.2f' % (x0, x1, z0, z1, h['centre'][1]-h['size'][1]/2, h['centre'][1]+h['size'][1]/2))
    P9 = [xz(p['p']) for p in area(L, '9')['path']]; P7 = [xz(p['p']) for p in area(L, '7')['path']]
    def signed(p):  # signed distance of a point to the box: negative inside
        dx = max(x0-p[0], 0, p[0]-x1); dz = max(z0-p[1], 0, p[1]-z1)
        if dx > 0 or dz > 0: return math.hypot(dx, dz)
        return -min(p[0]-x0, x1-p[0], p[1]-z0, z1-p[1])
    for lab, a, b in (('9:3 to 9:4', P9[3], P9[4]), ('9:2 to 9:3', P9[2], P9[3]), ('9:4 to 9:5', P9[4], P9[5]), ('7:6 to 7:7', P7[6], P7[7]), ('7:5 to 7:6', P7[5], P7[6])):
        N = 200000; best = min((signed((a[0]+(b[0]-a[0])*k/N, a[1]+(b[1]-a[1])*k/N)), k/N) for k in range(N+1))
        print('   %s %s -> %s: least signed distance of the centre line %.4f at share %.3f; body (0.2) clearance %.4f' % (lab, a, b, best[0], best[1], best[0]-0.2))
    print('   stop 7:6', P7[6], 'signed', round(signed(P7[6]), 4), 'body', round(signed(P7[6])-0.2, 4), area(L,'7')['path'][6])
# spider and cut webs
A6 = area(A, '6')
for i, p in enumerate(A6['path']): print(i, p['p'], p.get('stop_s'), p.get('note', '')[:80])
for s in A6['solids']:
    if 'pider' in s['name']: print(s['name'], s['centre'], s['size'], json.dumps({k: v for k, v in s.items() if k not in ('name','centre','size')})[:600])
print(json.dumps(A6.get('obstacles'))[:1500])
