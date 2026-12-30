import json,sys,gzip,base64
N = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Canyon'}
def one(d,name):
    S=d['summary']
    rows=[json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
    t0=[m['t'] for m in S['marks'] if m['label']=='session_start'][0]
    sm=[x for x in S['samples'] if x.get('a') is not None and 't' in x]
    r=[x for x in rows if x[0]>t0]
    def where(t):
        b=[x for x in sm if x['t']<=t]; s=b[-1] if b else sm[0]
        return (N.get(str(s['a'])), s.get('s'))
    print('==',name,'tree',(d.get('tree') or {}).get('name') or d.get('tree_name'),'session start page ms',round(t0))
    print(' over 100:', [(round((x[0]-t0)/1000,2), x[1], x[3], x[4], where(x[0])) for x in r if x[1]>100])
    # scorpion fight start
    fs=[x['t'] for x in sm if x.get('s')=='gallery_scorpion_fight']
    if fs:
        a=fs[0]; near=[x for x in r if a-3000<=x[0]<=a+1500]
        print(' scorpion fight first sample at', round((a-t0)/1000,2),'s | frames in 3 s before..1.5 s after:',len(near),'longest',max(x[1] for x in near), 'over 100:', [(round((x[0]-t0)/1000,2),x[1]) for x in near if x[1]>100])
    g=[x for x in r if where(x[0])[0]=='Gallery of Kings']
    print(' Gallery frames',len(g),'over100',sum(x[1]>100 for x in g),'over50',sum(x[1]>50 for x in g),'sum over 100',round(sum(x[1] for x in g if x[1]>100)))
    mk=[(round((m['t']-t0)/1000,2),m['label']) for m in S['marks'] if m['t']>t0]
    print(' marks n',len(mk), [m for m in mk if 'torch' in m[1]][:20])
for f in sys.argv[1:]:
    D=json.load(open(f)); one(D,D['label'])
    for m in D.get('more') or []:
        if 'summary' in m: one(m,D['label']+' walk '+str(m.get('walk_no')))
