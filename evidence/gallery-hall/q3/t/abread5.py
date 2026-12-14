import json,sys
rows=[json.loads(l) for l in open(sys.argv[1])]
views=[]
for r in rows:
    if r['view'] not in views: views.append(r['view'])
mean=lambda a: sum(a)/len(a)
for v in views:
    rs=[r for r in rows if r['view']==v]
    print(v)
    for r in rs: print('  leg',r['leg'],r['label'],'median',r['median'],'least',r['least'],'calls',r['drawCalls'],'tris',r['triangles'],'sha',r['sha'])
    m={}
    for r in rs: m.setdefault(r['label'],[]).append(r)
    md={k:mean([x['median'] for x in a]) for k,a in m.items()}; ls={k:min(x['least'] for x in a) for k,a in m.items()}
    sp={k:100*(max(x['median'] for x in a)/min(x['median'] for x in a)-1) for k,a in m.items()}
    print(f"  t5 vs t4: median {100*(md['t5']/md['t4']-1):+.2f}% least {100*(ls['t5']/ls['t4']-1):+.2f}% | t5 vs ccb: median {100*(md['t5']/md['ccb']-1):+.2f}% least {100*(ls['t5']/ls['ccb']-1):+.2f}% | same-build legs apart: "+', '.join(f'{k} {s:.2f}%' for k,s in sp.items()))
