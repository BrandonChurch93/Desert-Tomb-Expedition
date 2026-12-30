import json, sys, gzip, base64
# Order 327: per walk of one call (walk 1 top level, others under "more"): frames over 100/250/500 ms, sum of the frames over
# 100 ms, worst frame and where, top three places by frames over 100 ms, link calls counted by the probe in the session and
# before it, page clock when Enter VR was allowed. Usage: x327.py <result.json>...
N = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Canyon'}
def one(no, d, top):
    S = d['summary']
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
    t0 = [m['t'] for m in S['marks'] if m['label'] == 'session_start'][0]
    sm = [x for x in S['samples'] if x.get('a') is not None and 't' in x]
    r = [x for x in rows if x[0] > t0]; pre = [x for x in rows if x[0] <= t0]
    def where(t):
        b = [x for x in sm if x['t'] <= t]; s = b[-1] if b else sm[0]; return N.get(str(s['a']), str(s['a'])), s.get('s')
    by = {}
    for x in r:
        if x[1] > 100:
            k = where(x[0])[0]; e = by.setdefault(k, [0, 0.0, 0]); e[0] += 1; e[1] += x[1]; e[2] += x[4]
    w = max(r, key=lambda x: x[1])
    tj = [json.loads(v) for k, v in (d.get('tool_json') or {}).items() if k.startswith('work/494tc/run-')]
    tj = tj[0] if tj else {}
    st = tj.get('steps') or []
    mem = [l for l in top['machine']['cpu'].split('\n') if 'MemTotal' in l]
    rw = S.get('readyWait') or {}; ew = S.get('enterWait') or {}
    print(f"walk {no} | tree {(d.get('tree') or {}).get('name') or d.get('tree_name')} | page {d.get('page_code')} | steps {sum(1 for x in st if x.get('pass') or x.get('ok'))}/{len(st)} completed {tj.get('completed')} setBacks {tj.get('setBacks')} pageErrors {len(tj.get('pageErrors') or [])} | session {round((r[-1][0]-t0)/1000,1)} s | frames {len(r)}")
    print(f"   over100 {sum(x[1]>100 for x in r)} over250 {sum(x[1]>250 for x in r)} over500 {sum(x[1]>500 for x in r)} | sum of frames over 100 ms {round(sum(x[1] for x in r if x[1]>100))} ms | worst {w[1]} ms at {round((w[0]-t0)/1000,1)} s in session {where(w[0])} links in it {w[4]}")
    print('   places by frames over 100:', sorted(((k, v[0], round(v[1]), v[2]) for k, v in by.items()), key=lambda z: -z[1]))
    print(f"   link calls: in session {sum(x[4] for x in r)} (frames with a link {sum(1 for x in r if x[4])}; over-100 frames with a link {sum(1 for x in r if x[1]>100 and x[4])}) | before session {sum(x[4] for x in pre)} | shader ms in session {sum(x[5] for x in r)}")
    print(f"   Enter VR: pageMsAtReady {rw.get('pageMsAtReady')} waitMs {rw.get('waitMs')} ok {rw.get('ok')} atStart {rw.get('atStart')} | card at ready: {str((rw.get('card') or {}).get('card'))[-40:]!r} | enterWait {json.dumps(ew)[:260]}")
    print('   marks:', [(m['label'], round(m['t'] / 1000, 1)) for m in S['marks']][:8], '| host', mem[0].split()[1] if mem else '?', 'kB |', top['machine']['gpu'])
for f in sys.argv[1:]:
    D = json.load(open(f)); print('==', D['label'])
    one(1, D, D)
    for m in D.get('more') or []:
        if 'summary' in m: one(m.get('walk_no'), m, D)
        else: print('walk', m.get('walk_no'), m.get('tree_name'), 'NO SUMMARY', m.get('error'))
