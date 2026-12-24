#!/usr/bin/env python3
# Job 494xa (Orders No. 3 job 8 d): the frames in which the page warms a room up ahead of time, seen from outside.
# The page does not hand out its warm-up queue's own counters, and nothing under src/ is edited. So a warm-up build is
# recognised at the WebGL calls: the page's warm-up queue builds through three.js's compileAsync, and only that path
# asks the driver "is the build done yet" (getProgramParameter COMPLETION_STATUS_KHR); the draw path never does.
# The probe of a build-counter run (env DTE_CAUSE=1) notes that ask per program (summary.progUse rows [7] count,
# [8] page time of the first ask). A program counts as WARM-UP BUILT when the first ask comes in the frame of its link
# or the next one. A WARM-UP FRAME is a frame of the walk in (headset session on, not the escape) with at least one
# such link; it is "pure" when every link in it is a warm-up build (no first-sight build fell into the same frame).
# With a second file (the "before" build, same drive) each warm-up build is also sorted by what the before build did
# with the same program (same material name and same text hashes):
#   QUEUE   the before build also built it through the warm-up path
#   DRAW    the before build built it on the draw path (at first sight): this build pulled it forward
#   ABSENT  the before build never built it
# Usage: warmup_frames.py <run.json> [<before.json>] [frames listed, default 10]
import json, sys, gzip, base64, bisect, collections
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Escape start at the mask'}

def kind(u):
    if u[2] == 0: return 'NEVER'
    if not u[6]: return 'ONCE'
    if not u[6].get('0'): return 'OFF'
    return 'PICTURE'

def load(p):
    d = json.load(open(p)); s = d['summary']; sm = s['samples']; ll = s.get('linkList') or []; use = s.get('progUse') or []
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
    ends = [r[0] for r in rows]; uby = {u[0]: u for u in use}
    fr = lambda t: min(bisect.bisect_left(ends, t), len(rows) - 1)
    links = []   # (frame index, key, name, warm-up built, use row)
    for l in ll:
        u = uby.get(l[1])
        if not u or abs(u[1] - l[0]) > 50: continue          # a link of an earlier page of the same run
        i = fr(l[0]); asked = len(u) > 8 and u[7] and u[8]
        warm = bool(asked) and fr(u[8]) - i <= 1
        links.append((i, l[2] + ' | ' + l[7], l[2].split(' / ')[0], warm, u))
    has = any(len(u) > 7 for u in use)
    return d, sm, rows, links, has

def stats(tag, L):
    if not L: print(f"   {tag}: none"); return
    g = sorted(f['gap'] for f in L)
    print(f"   {tag}: {len(L)} frames, {sum(f['n'] for f in L)} programs, longest {g[-1]:.0f} ms, median {g[len(g) // 2]:.0f} ms, over 100 ms: {sum(1 for v in g if v > 100)}, 250 ms or more: {sum(1 for v in g if v >= 250)}, 1 s or more: {sum(1 for v in g if v >= 1000)}, sum {sum(g) / 1000:.1f} s")

args = [a for a in sys.argv[1:] if not a.isdigit()]; show = next((int(a) for a in sys.argv[1:] if a.isdigit()), 10)
d, sm, rows, links, has = load(args[0])
print(f"== {d['label']} | page {d.get('page_code')} | wall {d['wall_s']} s | exit {d['exit']} | links {len(links)}")
if not has:
    print('   this run was made before the probe noted the warm-up path: no warm-up figure'); sys.exit(0)
before = None
if len(args) > 1:
    bd, _, _, blinks, bhas = load(args[1]); before = {}
    for (_, k, _, w, _) in blinks: before.setdefault(k, 'QUEUE' if w else 'DRAW')
    print(f"   before: {bd['label']} | page {bd.get('page_code')} | links {len(blinks)}{'' if bhas else ' | made before the probe noted the warm-up path, so QUEUE cannot be told from DRAW'}")
per = collections.defaultdict(list)
for L in links: per[L[0]].append(L)
frames = []; tot = collections.Counter(); usek = collections.Counter(); bek = collections.Counter(); useb = collections.defaultdict(collections.Counter)
for i in sorted(per):
    r = rows[i]; x = sm[r[2]] if r[2] < len(sm) else {}
    esc = bool(x.get('esc')) or str(x.get('s')).startswith('escape_')
    if not x.get('p') or esc: continue
    W = [L for L in per[i] if L[3]]; tot['warm-up path'] += len(W); tot['draw path'] += len(per[i]) - len(W)
    if not W: continue
    b = collections.Counter((before.get(L[1], 'ABSENT') if before is not None else '-') for L in W)
    for L in W:
        usek[kind(L[4])] += 1
        if before is not None: useb[before.get(L[1], 'ABSENT')][kind(L[4])] += 1
    bek.update(b)
    names = collections.Counter(L[2] for L in W)
    frames.append(dict(t=r[0], gap=r[1], work=r[3], n=len(W), other=len(per[i]) - len(W), a=x.get('a'), s=x.get('s'), b=b, names=names,
                       nxt=rows[i + 1][1] if i + 1 < len(rows) else 0, sh=r[5] if len(r) > 5 else 0))
print(f"   links on the walk in: {tot['warm-up path']} through the warm-up path, {tot['draw path']} on the draw path")
print('   warm-up builds by later use: ' + ', '.join(f"{k} {v}" for k, v in usek.most_common()) + '  (PICTURE = drawn to the headset picture later than 1 s after the build; OFF = later only off screen; ONCE = only within 1 s of the build; NEVER = no draw call ever)')
stats('WARM-UP FRAMES, all', frames)
pure = [f for f in frames if f['other'] == 0]
stats('WARM-UP FRAMES, pure', pure)
for a in ['1', '2', '3', '4', '4a', '5', '6', '7', '8']:
    L = [f for f in pure if f['a'] == a]
    if L: stats(f"  pure, walker in {NAMES[a]}", L)
def table(L, n):
    print('     page s | frame gap ms | script ms | ms in shader calls | next frame ms | walker in, game state | warm-up links (other links) | before build | names')
    for f in sorted(L, key=lambda f: -f['gap'])[:n]:
        nm = ', '.join(f"{k}{' x' + str(v) if v > 1 else ''}" for k, v in f['names'].most_common(3)) + (f" +{len(f['names']) - 3}" if len(f['names']) > 3 else '')
        bb = ' '.join(f"{k}{v}" for k, v in f['b'].most_common())
        print(f"     {f['t'] / 1000:6.1f} | {f['gap']:6.0f} | {f['work']:6.0f} | {f['sh']:5.0f} | {f['nxt']:6.0f} | {NAMES.get(f['a'], f['a'])}, {f['s']} | {f['n']} ({f['other']}) | {bb} | {nm}")
print(f"   the {show} longest warm-up frames:"); table(frames, show)
if before is not None:
    print('   warm-up builds by what the before build did with the same program: ' + ', '.join(f"{k} {v}" for k, v in bek.most_common()))
    for k in useb: print(f"     {k} by later use: " + ', '.join(f"{a} {b}" for a, b in useb[k].most_common()))
    fwd = [f for f in frames if f['b']['DRAW'] + f['b']['ABSENT'] > 0]
    stats('PULLED-FORWARD FRAMES (a warm-up build the before build made at first sight or not at all), all', fwd)
    fp = [f for f in fwd if f['other'] == 0]
    stats('PULLED-FORWARD FRAMES, pure', fp)
    for a in ['1', '2', '3', '4', '4a', '5', '6', '7', '8']:
        L = [f for f in fp if f['a'] == a]
        if L: stats(f"  pure, walker in {NAMES[a]}", L)
    print(f"   the {show} longest pulled-forward frames:"); table(fwd, show)
