import json,sys
d=json.load(open(sys.argv[1]))
print(list(d.keys()))
tj=d.get('tool_json') or {}
print(list(tj.keys()) if isinstance(tj,dict) else type(tj))
rc=tj.get('work/494tc/run-controller.json')
if isinstance(rc,str): rc=json.loads(rc)
print(type(rc), list(rc.keys())[:40] if isinstance(rc,dict) else None)
o=rc.get('order296') if isinstance(rc,dict) else None
print(list(o.keys()) if isinstance(o,dict) else o)
t=(o or {}).get('torches333')
print('N', len(t) if t else t)
if t:
    print('ROW0', json.dumps(t[0])[:2500])
    for r in t:
        print(r.get('idx'), r.get('side'), r.get('pillar'), 'tries',r.get('tries'),'lit',r.get('lit'))
        for k in ('before','after','after2'):
            x=r.get(k)
            if not x: print('    ',k,None); continue
            print('    ',k, x.get('state'), 'lit',x.get('litCount'),'toFire',x.get('toFireM'),'prybar',x.get('prybar'),'err',x.get('error'), '|', [(a.get('text'),a.get('opacity')) for a in (x.get('words') or [])])
