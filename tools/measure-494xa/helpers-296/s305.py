import json, sys, gzip, base64
# Order 305: one block per walk: build, steps, seconds, median, counts over 250/500/1000 ms, worst frame with place and phase, per-place counts. Usage: s305.py <result.json>...
N = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Canyon'}
for f in sys.argv[1:]:
    d = json.load(open(f)); S = d['summary']; P = S['presenting']; a = P['all']
    tj = json.loads(d['tool_json'][[k for k in d['tool_json'] if k.startswith('work/494tc/run-')][0]])
    steps = tj['steps']; ok = sum(1 for x in steps if x.get('pass') or x.get('ok') or x.get('result') == 'PASS' or x.get('status') == 'PASS')
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
    t0 = [m['t'] for m in S['marks'] if m['label'] == 'session_start'][0]
    sm = [x for x in S['samples'] if 'a' in x and 't' in x]
    te = min([x['t'] for x in sm if x.get('esc')] or [1e12])
    big = []
    for r in rows:
        if r[0] > t0 and r[1] > 250:
            b = [x for x in sm if x['t'] <= r[0]]
            s = b[-1] if b else sm[0]
            big.append((round(r[0] / 1000, 1), r[1], r[3], 'escape' if r[0] >= te else 'way in', N.get(str(s['a']), str(s['a'])), s.get('s')))
    v = sorted(x[1] for x in rows if x[0] > t0)
    mem = [l for l in d['machine']['cpu'].split('\n') if 'MemTotal' in l]
    print(f"{d['label']} | tree {d['tree']['name']} | page {d['page_code']} | steps passed {ok} of {len(steps)} completed {tj.get('completed')} | walk s {tj.get('wallSeconds')} | Enter VR s {S['readyWait']['pageMsAtReady']/1000:.1f} | setBacks {tj.get('setBacks')} pageErrors {len(tj.get('pageErrors') or [])}")
    print(f"   frames {a['frames']} median {a['medianMs']} p95 {a['p95Ms']} | over250 {a['over250']} over500 {a['over500']} over1000 {a['over1000']} | worst {a['worstMs']} | host {mem[0].split()[1] if mem else '?'} kB | {d['machine']['gpu']} | net {S['net']['files']} files {S['net']['totalBytes']} B | console {S['console']['byType']}")
    for ph in ('walkByArea', 'escapeByArea'):
        print('   ' + ph[:-6] + ': ' + ' | '.join(f"{N.get(k,k)} {x['over250']}/{x['over500']}/{x['over1000']} w{x['worstMs']} m{x['medianMs']}" for k, x in sorted(P[ph].items())))
    for b in big: print('   >250:', b)
