#!/usr/bin/env python3
# Job 494xa, Order 296: prints the record of the places (out.order296 of the drive), the steps, long frames and failed requests. Usage: p296.py <result.json> [full]
import json, sys, base64, os, re
d = json.load(open(sys.argv[1])); full = len(sys.argv) > 2
tj = next((json.loads(v) for k, v in (d.get('tool_json') or {}).items() if k.endswith('.json')), {})
st = tj.get('steps', [])
s = d.get('summary') if isinstance(d.get('summary'), dict) else {}
gpu = re.search(r'GPU-[0-9a-f-]+', json.dumps(d.get('machine', {})))
print('exit', d.get('exit'), '| wall_s', d.get('wall_s'), '| generated_296:', d.get('generated_296'), '| steps', sum(1 for x in st if x.get('ok')), 'of', len(st), '| completed', tj.get('completed'), '| setBacks', tj.get('setBacks'), '| pageErrors', tj.get('pageErrors'), '| error', tj.get('error'), '| firstStop', tj.get('firstStop'), '| side', tj.get('sideTest296'))
print('tree', json.dumps(d.get('tree'))[:260], '| page_code', d.get('page_code'), '|', gpu.group(0) if gpu else None, '| started', s.get('startedIso'), 'ended', s.get('endedIso'))
print('Enter VR pageMsAtReady', (s.get('readyWait') or {}).get('pageMsAtReady'), '| walk s', tj.get('wallSeconds'), '| ticks', tj.get('gameTicks'))
print('net:', json.dumps(s.get('net'))[:700])
print('console:', json.dumps((s.get('console') or {}).get('byType')), [l.get('text', '')[:110] for l in (s.get('console') or {}).get('lines', []) if l.get('type') in ('error', 'pageerror')][:6])
p = s.get('presenting') or {}
lf = p.get('longFrames') or []
print('probe long frames:', len(lf), [(f.get('ms'), f.get('area'), f.get('state')) for f in sorted(lf, key=lambda f: -f.get('ms', 0))[:8]], '| freezes1to3s', p.get('freezes1to3s'), '| over3s', p.get('freezesOver3s'), '| all', json.dumps(p.get('all'))[:400])
print('walkByArea:', json.dumps(p.get('walkByArea'))[:1500])
for i, x in enumerate(st, 1): print(i, x.get('area'), x.get('step'), 'PASS' if x.get('ok') else 'STOP', str(x.get('detail'))[:170])
n = tj.get('order296') or {}
def slim(o):
    if isinstance(o, dict): return {k: slim(v) for k, v in o.items() if full or k not in ('seenLookingAtSarcophagus', 'rawActs')}
    if isinstance(o, list): return [slim(v) for v in o]
    return o
print(json.dumps(slim(n), indent=1)[:30000])
out = sys.argv[1][:-5] + '-pics'; os.makedirs(out, exist_ok=True)
for k, v in (d.get('pictures_b64') or {}).items(): open(os.path.join(out, k), 'wb').write(base64.b64decode(v))
print('pictures:', sorted((d.get('pictures_b64') or {}).keys()), 'in', out)
