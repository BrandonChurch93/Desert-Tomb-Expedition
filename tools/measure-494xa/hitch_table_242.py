#!/usr/bin/env python3
# Job 494xa, Order 242: hitch list (every presenting frame over 250 ms), texture peak, console lines.
# Usage: walk242.py <result.json> [markdown out]
import json, gzip, base64, sys, bisect
D = json.load(open(sys.argv[1])); out = []
def P(*a): print(*a)
def run(name, d):
    s = d.get('summary')
    if not isinstance(s, dict): P(name, 'NO SUMMARY'); return None
    sm = s['samples']
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip()]
    ss = next((m['t'] for m in s['marks'] if m['label'] == 'session_start'), None)
    names = {k: v['name'] for k, v in s['presenting']['walkByArea'].items()}
    pres = [r for r in rows if sm[r[2]].get('p')]
    T = [r[0] for r in rows]
    def at(t):  # the last frame row ending at or before t
        i = bisect.bisect_right(T, t) - 1; return rows[max(i, 0)]
    tb = s.get('texBytes') or {}; ser = tb.get('series') or []; ST = [x[0] for x in ser]
    def mib(t):
        i = bisect.bisect_right(ST, t) - 1; return ser[i][2] if i >= 0 else None
    res = [x for x in (s.get('resources') or []) if isinstance(x[0], (int, float))]
    lt = (s.get('longTasks') or {}).get('all') or []
    ll = s.get('linkList') or []
    def kind(l):
        k = max((('emulator', l['emuMs']), ('GL call', l['glMs']), ('game code', l['appMs']), ('GC', l['gcMs']), ('other', l['otherMs'])), key=lambda z: z[1]); return k[0]
    hit = [r for r in pres if r[1] > 250]
    L = []
    for n, r in enumerate(hit, 1):
        t1 = r[0]; t0 = t1 - r[1]; x = sm[r[2]]
        b = at(t0 - 1000); a = at(t1 + 1000); pb = at(t0 - 1)
        lk = [v for v in ll if t0 - 1000 <= v[0] <= t1 + 1000]; lkin = [v for v in ll if t0 - 5 <= v[0] <= t1 + 5]
        rs = [v for v in res if t0 - 1000 <= v[0] <= t1 + 1000]
        lts = [l for l in lt if l['startMs'] + l['ms'] >= t0 - 1000 and l['startMs'] <= t1 + 1000 and l['ms'] >= 50]
        own = max((l for l in lt if min(l['startMs'] + l['ms'], t1) - max(l['startMs'], t0) > 0), key=lambda l: min(l['startMs'] + l['ms'], t1) - max(l['startMs'], t0), default=None)
        L.append(dict(n=n, s=round((t1 - ss) / 1000, 1), page=round(t1 / 1000, 1), area=x.get('a'), room=names.get(str(x.get('a')), '?'), step=x.get('s'), tick=x.get('tick'), ms=round(r[1]),
            tex=(b[7], pb[7], r[7], a[7]), mib=(mib(t0 - 1000), mib(t1), mib(t1 + 1000)), prog=(b[6], a[6]), links=len(lk), linksIn=len(lkin), linkNames=[str(v[2])[:44] for v in (lkin or lk)[:3]],
            res=(len(rs), round(sum(v[2] for v in rs) / 1048576, 2), [v[3] for v in sorted(rs, key=lambda v: -v[2])[:2]]),
            lts=(len(lts), max((l['ms'] for l in lts), default=0)),
            own=(None if not own else dict(ms=own['ms'], kind=kind(own), emu=own['emuMs'], gl=own['glMs'], app=own['appMs'], gc=own['gcMs'], top=[(t[0], t[1], t[2][:28]) for t in own.get('top', [])[:2]]))))
    P('=' * 10, name, '| session_start', ss, '| presenting', len(pres), '| over 250:', len(hit), '| last tick', pres[-1] and sm[pres[-1][2]].get('tick'))
    for h in L: P(json.dumps(h)[:900])
    pk = tb.get('peak'); pp = tb.get('peakParts') or {}
    P('texBytes: alive now', tb.get('alive'), 'byCount', tb.get('aliveByCount'), 'MiB now', tb.get('MiB'), '| peak', pk, '| peakParts t', pp.get('tMs'), pp.get('MiB'), '| unknown', tb.get('unknownFormats'), 'errors', tb.get('errors'), 'sizeCalls', tb.get('sizeCalls'), '| series', len(ser), '| error', s.get('texBytesError'))
    P('  peak byFormat', json.dumps(pp.get('byFormat'))[:700]); P('  peak top', json.dumps(pp.get('top'))[:900])
    P('  now byFormat', json.dumps((tb.get('now') or {}).get('byFormat'))[:700])
    mx = max(rows, key=lambda r: r[7]); P('  textures alive by count: max', mx[7], 'at page', round(mx[0] / 1000, 1), 's, MiB then', mib(mx[0]), '| at session start', at(ss)[7], mib(ss), '| last', rows[-1][7], mib(rows[-1][0]))
    P('  MiB at session second 30/60/90/120/150:', [(k, at(ss + k * 1000)[7], mib(ss + k * 1000)) for k in (30, 60, 90, 120, 150)])
    P('resources', len(res), '| bytes MiB', round(sum(v[2] for v in res) / 1048576, 1), '| finishing after session start:', sum(1 for v in res if v[0] > ss), round(sum(v[2] for v in res if v[0] > ss) / 1048576, 1), 'MiB | last at session s', round((max(v[0] for v in res) - ss) / 1000, 1) if res else None)
    c = s.get('console') or {}; P('console byType', c.get('byType'))
    for l in c.get('lines') or []: P('   ', l.get('type'), 'x', l.get('n'), 'first', l.get('firstS'), 'last', l.get('lastS'), '|', l.get('text')[:330])
    return dict(L=L, ss=ss, tb=tb, n=len(pres))
R = {}
R['run 1'] = run('FIRST (tip)', D)
if 'then' in D: R['run 2'] = run('THEN (tip again)', D['then'])
if 'third' in D: R['third run (base tree)'] = run('THIRD (base tree)', D['third'])
if len(sys.argv) > 2:
    md = []
    for k, v in R.items():
        if not v: continue
        md.append(f"\n## {k}: {len(v['L'])} frames over 250 ms of {v['n']} presenting frames\n")
        md.append('| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |')
        md.append('|---|---|---|---|---|---|---|---|---|---|')
        for h in v['L']:
            o = h['own']; ot = 'none recorded' if not o else f"{o['ms']} ms, mostly {o['kind']} (emulator {o['emu']}, GL {o['gl']}, game code {o['app']}, GC {o['gc']})" + (f"; top {o['top'][0][1]} in {o['top'][0][2]} {o['top'][0][0]} ms" if o['top'] and o['kind'] != 'emulator' else '')
            md.append(f"| {h['n']} | {h['s']} | {h['area']} {h['room']} | {h['step']} ({h['tick']}) | {h['ms']} | {h['tex'][0]} / {h['tex'][1]} / {h['tex'][2]} / {h['tex'][3]} | {h['mib'][0]} / {h['mib'][1]} / {h['mib'][2]} | {h['prog'][0]} -> {h['prog'][1]} ({h['links']}; {h['linksIn']}{': ' + ', '.join(h['linkNames']) if h['linksIn'] else ''}) | {h['res'][0]}, {h['res'][1]} MiB{', ' + ', '.join(h['res'][2]) if h['res'][2] else ''} | {ot} |")
    open(sys.argv[2], 'w').write('\n'.join(md) + '\n')
