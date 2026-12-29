# Job 494xa, Order 257: every figure of the report per run of a walk result (first / then / third). Usage: fig257.py <json> [then.json]
import json, gzip, base64, sys, collections, re
d = json.load(open(sys.argv[1]))
if len(sys.argv) > 2: d = dict(d); d['then'] = json.load(open(sys.argv[2]))
ROOM = {'1': 'Camp', '2': 'Tomb Front', '3': 'Ramp', '4': 'Pillars', '5': 'Bridge', '6': 'Key Room', '7': 'Gallery', '8': 'Burial'}
for nm, o in (('run1', d), ('run2', d.get('then')), ('third', d.get('third'))):
    if not o or not isinstance(o.get('summary'), dict): print(nm, 'absent'); continue
    s = o['summary']; ss = next(m['t'] for m in s['marks'] if m['label'] == 'session_start')
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(o['frames_gz_b64'])).decode().splitlines() if l.strip()]
    sm = s['samples']; pres = [r for r in rows if sm[r[2]].get('p')]
    ms = sorted(r[1] for r in pres); med = ms[len(ms) // 2]
    log = o.get('log') or ''
    steps = re.findall(r'494TC\[controller\] \| area \S+ \| (\S+) \| (PASS|FAIL)', log)
    summ = re.findall(r'494TC\[controller\] \| SUMMARY \|[^\n]*', log)
    lit = re.findall(r'wall_torches_all_494xa \| (PASS|FAIL) \| lit=(\d+) of (\d+)', log)
    ll = s.get('linkList') or []
    before = sum(1 for x in ll if x[0] < ss); after = len(ll) - before
    cons = s.get('console') or {}
    mach = o.get('machine') or {}
    mem = re.findall(r'MemTotal:\s+(\d+) kB', json.dumps(mach))
    tb = s.get('texBytes') or {}; pk = tb.get('peak') or {}
    g = o.get('gpu_util') or []
    print('=====', nm, '| tree', (o.get('tree') or {}).get('name'), '| page_code', str(o.get('page_code'))[:80], '| exit', o.get('exit'), '| wall_s', o.get('wall_s'))
    print('  steps PASS', sum(1 for x in steps if x[1] == 'PASS'), 'of', len(steps), '| FAIL', [x[0] for x in steps if x[1] == 'FAIL'], '| torches', lit)
    print('  ', summ)
    rw = s.get('readyWait') or {}
    print('  Enter VR allowed pageMsAtReady', rw.get('pageMsAtReady'), 'ok', rw.get('ok'), 'atStart', rw.get('atStart'), 'waitMs', rw.get('waitMs'), '| session_start', ss, '| in session s', round((pres[-1][0] - ss) / 1000, 1))
    print('  worst', round(max(ms), 1), '| median', round(med, 2), '| over 100/250/1000:', sum(1 for v in ms if v > 100), sum(1 for v in ms if v > 250), sum(1 for v in ms if v > 1000), 'of', len(ms), '| sum>250 ms', round(sum(v for v in ms if v > 250)))
    print('  tex peak', pk.get('alive'), pk.get('MiB'), '| gpu MiB peak', max((r[3] for r in g), default=None), '| programs entry/end', pres[0][6], pres[-1][6], '| linked before/after session', before, after, '| host MemTotal GB', [round(int(x) / 1048576) for x in mem][:1])
    print('  console', cons.get('byType'), [(l.get('n'), l.get('text')[:70]) for l in (cons.get('lines') or [])])
    last = pres[-1]
    for r in pres:
        if r[1] > 250:
            x = sm[r[2]]; a = str(x.get('area', x.get('a', '?'))); st = str(x.get('state', x.get('s', '')))
            print('    >250:', round((r[0] - ss) / 1000, 1), 's |', ROOM.get(a, a), '|', st, '|', round(r[1]), 'ms', '| last frame' if r is last else '', '| tick', x.get('tick'))
