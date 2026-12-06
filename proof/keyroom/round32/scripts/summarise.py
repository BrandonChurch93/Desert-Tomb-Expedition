import re,sys
mode=None;stand=None;rows={};order=[];torder=[]
lines=open(sys.argv[1]).read().split('\n')
i=0
while i<len(lines):
    l=lines[i]
    if l.startswith('===================='): mode=l.split()[1]
    elif l.startswith('-- '): stand=l[3:].split(':')[0]; (stand in order) or order.append(stand)
    else:
        m=re.match(r'    (.{34}) frame (in |OUT) ray meets (\S+)',l)
        if m and i+1<len(lines):
            t=m.group(1).strip(); (t in torder) or torder.append(t)
            n=lines[i+1]
            tot=re.search(r'light arriving ([\d.]+)',n)
            tp=re.search(r'torch_carried_light ([\d.]+)',n)
            rows[(stand,t,mode)]=(m.group(2).strip(),m.group(3),float(tot.group(1)) if tot else 0.0,float(tp.group(1)) if tp else 0.0)
    i+=1
print('Light arriving on the face the ray from the walking eye meets (engine units: intensity x falloff x N.L, summed; no shadow maps are drawn).')
print('A code measurement, not a picture and not a brightness. H = as the walk holds the torch; C = deliberately carried (hands mount); K = set in holder_keyroom.')
print('"torch" = the share from the one torch\'s own flame light. "frame" = whether the aim point lies inside the walking camera\'s frame at that tick.\n')
for s in order:
    print(s)
    print(f"  {'aim point':34} {'frame':5} {'first opaque thing':28} {'H':>7} {'C':>7} {'C torch':>8} {'K':>7} {'K torch':>8}")
    for t in torder:
        h=rows.get((s,t,'H'));c=rows.get((s,t,'C'));k=rows.get((s,t,'K'))
        b=h or c or k
        if not b: continue
        f=lambda r,j: f"{r[j]:7.2f}" if r else '      -'
        note='' if not (h and c and h[1]!=c[1]) else f'  (C meets {c[1]})'
        print(f"  {t:34} {b[0]:5} {b[1][:28]:28} {f(h,2)} {f(c,2)} {f(c,3):>8} {f(k,2)} {f(k,3):>8}{note}")
    print()
