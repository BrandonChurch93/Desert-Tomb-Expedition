# Round 26, git-ignored: the live run was stopped before it wrote its own frame list. The list is rebuilt here from the marks the
# harness logged while it ran (frame count, tick, walker place and heading at each leg's start and end) and the files' times.
# tick: 19258 + 4 per frame (equal at every mark). z, x: straight between marks at the walk's step. yaw: known at marks only.
import re, json, os, glob, sys
tag=sys.argv[1]; R='out/work/keyroom_r26/run/'
marks=[]
for line in open(R+tag+'.log'):
    m=re.match(r'\S+ (leg .*?) (\{"n".*\})\s*$', line)
    if m: d=json.loads(m.group(2)); d['what']=m.group(1); marks.append(d)
files=sorted(glob.glob(R+tag+'/f????.*'))
ns=sorted(set(int(os.path.basename(f)[1:5]) for f in files))
t0=marks[0]['tick']; step=1.3*4/60
frames=[]
for n in ns:
    # state after frame n is what a mark with count n+1 shows; between marks z moves by one step a frame while a key is held
    prev=[m for m in marks if m['n']<=n+1]; nxt=[m for m in marks if m['n']>n+1]
    a=prev[-1] if prev else marks[0]; b=nxt[0] if nxt else None
    z=a['z']; x=a['x']; yaw=a['yaw']; known=(a['n']==n+1)
    if b is not None and abs(b['z']-a['z'])>1e-6 and not known:
        k=round(abs(b['z']-a['z'])/step); sgn=1 if b['z']>a['z'] else -1
        j=min(k,max(0,((n+1)-a['n'] if a['n']>0 else n) if 'held' in a['what'] or 'W held' in a['what'] or 'S held' in a['what'] else 0))
        z=a['z']+sgn*step*j; x=a['x']+(b['x']-a['x'])*(j/k if k else 0)
    if b is not None and abs(b['yaw']-a['yaw'])>1e-6 and not known: yaw=None
    ms=os.path.getmtime([f for f in files if os.path.basename(f).startswith('f%04d.'%n)][0])*1000
    frames.append([n,t0+4*n,None if x is None else round(x,4),round(z,4),None if yaw is None else round(yaw,4),-0.1,round(ms)])
json.dump({'tag':tag,'rebuilt':'from the marks in the run log; the run was stopped before it wrote its own list','marks':marks,'frames':frames},open(R+tag+'/result.json','w'),indent=0)
print(len(frames),'frames;',len(marks),'marks'); 
for m in marks: print(m['n'],m['tick'],round(m['z'],3),round(m['yaw'],3),m['what'], 'tick rule holds' if m['tick']==t0+4*max(0,m['n']-1) else 'TICK RULE BROKEN')
