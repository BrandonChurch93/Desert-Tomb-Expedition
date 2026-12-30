import json,sys,re
d=json.load(open(sys.argv[1]))
def find(o,key,path=''):
    if isinstance(o,dict):
        for k,v in o.items():
            if k==key: yield path+'/'+k,v
            else: yield from find(v,key,path+'/'+k)
    elif isinstance(o,list):
        for i,v in enumerate(o[:50]): yield from find(v,key,path+'/'+str(i))
for p,v in find(d,'readyWait'):
    print('PATH',p, list(v.keys()))
    print('cardChanges', len(v.get('cardChanges') or []))
    for r in v.get('cardChanges') or []: print('  ',r)
    print('cardLast', v.get('cardLast'))
    print('cardLog')
    for r in v.get('cardLog') or []: print('  ',r)
    for k in v:
        if k not in('cardChanges','cardLast','cardLog','cardStills'): print(k, str(v[k])[:300])
