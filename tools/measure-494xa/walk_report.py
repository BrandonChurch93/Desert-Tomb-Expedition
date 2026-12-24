#!/usr/bin/env python3
# Job 494xa (orders 20 and 21): the figures of one whole-game headset walk (the repository's own drive
# tools/emulator-full-playthrough-494tc.mjs, started through run-with-probe.mjs) from the result file of its job.
# Usage: walk_report.py <result.json> [folder to write full.log, run-<mode>.json, frames.jsonl, returned-whole.json into]
# Reads only; changes nothing in the result. Every figure printed is read from the file.
import base64, collections, gzip, hashlib, json, os, statistics, sys

AREAS = {'9': 'Escape start at the mask', '1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars',
         '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber'}
path = sys.argv[1]
text = open(path).read()
d = json.loads(text)
s = d['summary']
raw = gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode()
rows = [json.loads(l) for l in raw.splitlines() if l.strip()]
tj = list(d['tool_json'].items())[0]
tool = json.loads(tj[1]) if isinstance(tj[1], str) else tj[1]
if len(sys.argv) > 2:
    out = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'full.log'), 'w').write(d['log'])
    json.dump(tool, open(os.path.join(out, os.path.basename(tj[0])), 'w'), indent=1)
    open(os.path.join(out, 'frames.jsonl'), 'w').write(raw)
    open(os.path.join(out, 'returned-whole.json'), 'w').write(text)
    for n in ['full.log', os.path.basename(tj[0]), 'frames.jsonl', 'returned-whole.json']:
        b = open(os.path.join(out, n), 'rb').read()
        print(f'file {os.path.join(out, n)} | {len(b):,} B | sha256 {hashlib.sha256(b).hexdigest()}')
print(f"label {d['label']} | tool {d['tool']} {d['args']} | limit {d['limit_s']} s | job exit {d['exit']} | job wall {d['wall_s']} s")
print(f"machine {d['machine']['gpu']} | cores {d['machine']['cpu'].splitlines()[0]} | renderer {s['gl']['unmaskedRenderer']} | context lost {s['gl']['contextLost']}")
t = d.get('tree') or {}
print(f"tree {t.get('name')} | files in checkout {t.get('files_in_checkout')} | in dist on the T4 {t.get('files_in_dist_now')} | identical {t.get('identical')} | different {t.get('different')} | missing {t.get('missing')} | only on the T4 {t.get('only_here')}")
print(f"build record as laid: commit {(t.get('build_record') or {}).get('commit')} | code {(t.get('build_record') or {}).get('codeHash')} | clean {(t.get('build_record') or {}).get('workingTreeClean')}")
print(f"page code file {d.get('page_code')} | stamp {d.get('stamp')}")
print(f"carried {d.get('carried')}")
for k, v in (d.get('driver_files') or {}).items():
    print(f"  on the T4: {k} sha256 {v}")
print(f"page {s['pageSearch']} | size {s['size']['width']}x{s['size']['height']} | link throttled {s['link']['throttled']} | cause run {s['causeRun']} | browser {s['browserVersion']}")
st = tool['steps']
print(f"RESULT completed {tool['completed']} | steps passed {sum(1 for x in st if x['ok'])} of {len(st)} | failed {[x['step'] for x in st if not x['ok']]} | set-backs {tool['setBacks']} | page errors {tool['pageErrors'] if not isinstance(tool['pageErrors'], list) else len(tool['pageErrors'])} | forbidden calls {tool['forbiddenCalls']} | first stop {tool['firstStop']} | ticks {tool['gameTicks']} | game s {tool['gameSeconds']} | tool wall s {tool['wallSeconds']} | mode {tool['mode']} | emulator {tool['emulator']}")
print('steps: ' + ', '.join(x['step'] for x in st))
P = s['presenting']; A = P['all']
print(f"session frames {A['frames']:,} in {A['sumS']} s | median {A['medianMs']} ms ({round(1000 / A['medianMs'], 1)} a second) | 95th {A['p95Ms']} | 99th {A['p99Ms']} | worst {A['worstMs']} ms ({round(1000 / A['worstMs'], 2)} a second) | over 250 ms {A['over250']} | over 500 ms {A['over500']} | over 1 s {A['over1000']}")
t0 = [m['t'] for m in s['marks'] if m['label'] == 'session_start'][0]
pres = [r for r in rows if r[0] >= t0]
c = collections.Counter(int((r[0] - t0) // 1000) for r in pres)
per = [c.get(i, 0) for i in range(int((pres[-1][0] - t0) // 1000))]
print(f"frames per whole second of the session ({len(per)} s): median {statistics.median(per)} | lowest {min(per)} | seconds with no frame end {per.count(0)} | under 30: {sum(1 for x in per if x < 30)}")
sm = s['samples']
ready = next((x['t'] for x in sm if x.get('s')), None)
print(f"page open to the first game state read: {ready} ms | page open to session start: {t0} ms | last file of the first load done at {max((v.get('lastDoneS') or 0) for v in s['net']['byFolder'].values())} s (all folders, whole run)")
f1 = pres[1] if pres[0][1] < 100 and len(pres) > 1 and pres[1][1] > pres[0][1] else pres[0]
print(f"first rows after session start: {pres[:3]}")
big = max(pres[:5], key=lambda r: r[1])
print(f"session start to the end of its longest opening frame: {round(big[0] - t0, 1)} ms | that frame {big[1]} ms, work {big[3]} ms, programs {big[4]}, shader call ms {big[5]}")
before = [r for r in rows if r[0] < t0]; i = pres.index(big); after = pres[i + 1:]; upto = pres[:i + 1]
print(f"shader builds (program-link calls / ms inside shader build calls): before session start {sum(r[4] for r in before)} / {sum(r[5] for r in before)} | from session start to the end of that frame {sum(r[4] for r in upto)} / {sum(r[5] for r in upto)} | after it {sum(r[4] for r in after)} / {sum(r[5] for r in after)} | frames after it with a build {sum(1 for r in after if r[4])}, the longest of them {max([r[1] for r in after if r[4]] or [0])} ms")
print('frames over 1 s in the session:')
for f in P['longFrames']:
    print(f"  {AREAS.get(str(f['area']), f['area'])} | {f['phase']} | {f['ms']:,} ms | at {f['tS']} s | state {f['state']} | programs {f['programsLinked']} | shader ms {f['shaderCallMs']} | {f['sinceAreaFirstSeenS']} s after the area was first seen")
print('frames over 1 s before the session (loading view):')
for f in s['notPresenting']['longFrames']:
    print(f"  {f['ms']:,} ms at {f['tS']} s | programs {f['programsLinked']} | shader ms {f['shaderCallMs']}")
print('by area (frames | median / 95th / worst ms | over 1 s):')
for ph, key in [('way in', 'walkByArea'), ('run out', 'escapeByArea')]:
    for a, v in P[key].items():
        print(f"  {ph}: {v['name']} | {v['frames']:,} | {v['medianMs']} / {v['p95Ms']} / {v['worstMs']} | {v['over1000']}")
g = d.get('gpu_util') or []
if g:
    u = [x[1] for x in g]; m = [x[3] for x in g]
    print(f"GPU reads {len(g):,} over {round((g[-1][0] - g[0][0]) / 1000, 1)} s | busy share median {statistics.median(u)} %, highest {max(u)} % | GPU memory highest {max(m):,} MiB")
print('log tail: ' + ' || '.join(d['log'].strip().splitlines()[-4:-2])[:400])
