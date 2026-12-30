import json, sys, gzip, base64
# Order 329: per whole walk of one call (walk 1 top level, others under "more"): places, stops, set-backs, page errors, failed
# requests, times, Enter VR, frame figures (count, median, p95, over 100/250/500/1000 ms, worst and where), link calls, the
# mirror-count readings, the card during the wait. Usage: r329.py <result.json>...
N = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Canyon'}
def pct(v, p): return v[min(len(v) - 1, int(len(v) * p))]
def one(no, d, top):
    S = d['summary']
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
    t0 = [m['t'] for m in S['marks'] if m['label'] == 'session_start'][0]
    sm = [x for x in S['samples'] if x.get('a') is not None and 't' in x]
    te = min([x['t'] for x in sm if x.get('esc')] or [1e12])
    r = [x for x in rows if x[0] > t0]; pre = [x for x in rows if x[0] <= t0]
    def where(t):
        b = [x for x in sm if x['t'] <= t]; s = b[-1] if b else sm[0]
        return ('escape' if t >= te else 'way in', N.get(str(s['a']), str(s['a'])), s.get('s'))
    tj = [json.loads(v) for k, v in (d.get('tool_json') or {}).items() if k.startswith('work/494tc/run-')]
    tj = tj[0] if tj else {}
    st = tj.get('steps') or []; P = S['presenting']['all']; rw = S.get('readyWait') or {}; net = S.get('net') or {}
    mem = [l for l in top['machine']['cpu'].split('\n') if 'MemTotal' in l]
    v = sorted(x[1] for x in r); w = max(r, key=lambda x: x[1])
    print(f"walk {no} | tree {(d.get('tree') or {}).get('name') or d.get('tree_name')} | page {d.get('page_code')} | steps {sum(1 for x in st if x.get('pass') or x.get('ok'))}/{len(st)} completed {tj.get('completed')} error {tj.get('error')} | setBacks {tj.get('setBacks')} pageErrors {tj.get('pageErrors')} | walk s {tj.get('wallSeconds')} | session s {round((r[-1][0]-t0)/1000,1)}")
    print(f"   net files {net.get('files')} bytes {net.get('totalBytes')} failed {net.get('failed')} httpErrors {net.get('httpErrors')} | console {S['console']['byType']} {[ (l['type'], l['text'][:90]) for l in S['console'].get('lines', [])]}")
    print(f"   frames {len(r)} (probe {P['frames']}) median {P['medianMs']} p95 {P['p95Ms']} | over100 {sum(x[1]>100 for x in r)} over250 {sum(x[1]>250 for x in r)} over500 {sum(x[1]>500 for x in r)} over1000 {sum(x[1]>1000 for x in r)} | sum over 100: {round(sum(x[1] for x in r if x[1]>100))} ms | worst {w[1]} ms at {round((w[0]-t0)/1000,1)} s {where(w[0])} work {w[3]} links {w[4]}")
    by = {}
    for x in r:
        if x[1] > 100: k = where(x[0])[:2]; by[k] = by.get(k, 0) + 1
    print('   over-100 frames by place:', sorted(by.items(), key=lambda z: -z[1]))
    print('   frames over 250:', [(round((x[0]-t0)/1000,1), x[1], where(x[0]), 'work', x[3]) for x in r if x[1] > 250])
    print(f"   link calls: in session {sum(x[4] for x in r)} | before session {sum(x[4] for x in pre)}")
    print(f"   Enter VR: allowed at page ms {rw.get('pageMsAtReady')} | waited {rw.get('waitMs')} ms | allowed when first looked: {rw.get('atStart')} | card then: {str((rw.get('card') or {}).get('card'))[-45:]!r} | preparedAtEnd {S.get('preparedAtEnd')}")
    print('   card stills:', rw.get('cardStills'))
    cl = rw.get('cardLog') or []; print('   card log (wait s, page ms, line, button disabled):', cl[:3], '...', cl[len(cl)//2-1:len(cl)//2+2], '...', cl[-3:], '| n', len(cl))
    print('   card lines seen:', sorted({str(c[2]) for c in cl}, key=lambda z: (len(z), z)))
    o = tj.get('order296') or {}
    for X in o.get('mirrors') or []:
        print('   mirror turn', X.get('turn'), '| turned', X.get('turned'), X.get('aligned'), '| pos', X.get('pos'), '| nearest dark mirror m', X.get('toNearestDarkMirrorM'), '| yaw', X.get('walkerYaw'), '| look', X.get('look'), '| words', X.get('words'), '| sprites', [(s['at'], s['size'], s.get('fromWalkerM'), s.get('inViewLeftRight'), s.get('wholeInViewLeftRight'), s.get('heightDeg'), s.get('heightPx')) for s in (X.get('seen') or {}).get('sprites', [])], '| error', X.get('error'))
    print('   stills:', [x.get('name') + (' ERR ' + x['error'] if x.get('error') else '') for x in o.get('stills') or []], '| pics', list((d.get('pictures_b64') or {}).keys()))
    p = S.get('prompts') or {}
    print('   words seen in session:', [t for t, e in sorted((p.get('seen') or {}).items(), key=lambda x: x[1]['t'])])
    print('   host', mem[0].split()[1] if mem else '?', 'kB |', top['machine']['gpu'])
for f in sys.argv[1:]:
    D = json.load(open(f)); print('==', D['label'])
    one(1, D, D)
    for m in D.get('more') or []:
        if 'summary' in m: one(m.get('walk_no'), m, D)
        else: print('walk', m.get('walk_no'), m.get('tree_name'), 'NO SUMMARY', m.get('error'))
