#!/usr/bin/env python3
# Job 494xa, Lead order file 77: prints what the wrapper read of the game's own Session report at the end of a walk
# (run-with-probe.mjs, sessionReport=1 in the address), and writes the stills of the run beside the result
# (folder <result>-pics/, under out/work/, git-ignored). Usage: sr.py <result.json>
import json, sys, base64, os, re
p = sys.argv[1]; d = json.load(open(p)); s = d['summary']; r = s.get('sessionReport')
tj = next((json.loads(v) for k, v in (d.get('tool_json') or {}).items() if k.endswith('.json')), {})
st = tj.get('steps', [])
mem = re.search(r'MemTotal:\s+(\d+)', str(d.get('machine', {}).get('cpu', '')))
print(f"walk: {sum(1 for x in st if x.get('ok'))}/{len(st)} steps PASS | completed {tj.get('completed')} | setBacks {tj.get('setBacks')} | pageErrors {tj.get('pageErrors')} | walk {tj.get('wallSeconds')} s | ticks {tj.get('gameTicks')} | host {round(int(mem.group(1))/1e6) if mem else '?'} GB | exit {d.get('exit')}")
for x in st:
    if not x.get('ok'): print('  FAILED STEP:', x.get('area'), x.get('step'), str(x.get('detail'))[:200])
print('address:', s.get('pageSearch'), '| window start', (s.get('pageSizeStart') or {}).get('innerWidth'), 'x', (s.get('pageSizeStart') or {}).get('innerHeight'), '| browser', s.get('browserVersion'))
ew = s.get('enterWait') or {}; wa = ew.get('whenActive') if isinstance(ew.get('whenActive'), dict) else {}; ap = ew.get('atPress') if isinstance(ew.get('atPress'), dict) else {}
print(f"Enter VR wait: limit {ew.get('limitS')} s | active {ew.get('active')} after {ew.get('waitedS')} s (page clock {wa.get('pageMs')} ms) | button '{ap.get('button')}' disabled {ap.get('disabled')} | prepare line '{ap.get('prepareLine')}' | __areasPrepared {ap.get('areasPrepared')} __DTE__.prepared {ap.get('dtePrepared')} | at start: {json.dumps(ew.get('atStart'))[:300]} {ew.get('error', '')}")
print('ready flag wait:', json.dumps(s.get('readyWait'))[:400])
lf = s.get('presenting', {}).get('longFrames') or []
print('probe frames over 1 s:', len([f for f in lf if f['ms'] > 1000]), '| worst', max([f['ms'] for f in lf], default=None), '|', [(f['ms'], f['area'], f['state']) for f in lf if f['ms'] > 1000])
if not r: print('NO sessionReport record in the summary'); sys.exit(1)
for k in ('inSession', 'afterEnd', 'opened', 'openedLarge'):
    v = r.get(k) or {}
    print(f"[{k}] link {v.get('link')} shown {v.get('linkShown')} rect {v.get('linkRect')} | panel shown {v.get('panelShown')} rect {v.get('panelRect')} | presenting {v.get('presenting')} | button '{v.get('enterText')}' | card rect {v.get('needsRect')} | window {v.get('inner')} | webdriver {v.get('webdriver')}")
print('session ended by the page button:', r.get('sessionEnded'), r.get('endMs'), 'ms', r.get('endError', ''), '| opened by:', r.get('openedBy'), r.get('pressError', ''), r.get('openError', ''), '| page errors in this step:', r.get('pageErrors'), '| error:', r.get('error'))
a = (r.get('inSession') or {}); b = (r.get('opened') or {})
print('--- report as it stood at the end of the walk, session still on (saved at the escape end):'); print(a.get('body') or '(empty)')
print('--- report after the session ended, panel opened:'); print(b.get('body') or '(empty)')
out = p[:-5] + '-pics'; os.makedirs(out, exist_ok=True)
for n, v in (d.get('pictures_b64') or {}).items(): open(os.path.join(out, n), 'wb').write(base64.b64decode(v))
print('stills:', sorted(os.listdir(out)), 'in', out)
