import json, sys, gzip, base64, statistics
# Order 314: the figures of each walk of the one call (walk 1 at top level, walks 2.. under "more"). Usage: x314.py <result.json>
N = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '5': 'Blade Bridge'}
D = json.load(open(sys.argv[1]))
mem = [l for l in D['machine']['cpu'].split('\n') if 'MemTotal' in l]; kb = int(mem[0].split()[1])
print('call exit', D.get('exit'), '| host', f'{kb/1048576:.0f} GiB ({kb} kB)', '|', D['machine']['gpu'], '| env', D['env'][:200], '| generated', D.get('generated_296'))
def one(no, d, tree):
    print('=' * 10, 'walk', no, '| tree', (tree or {}).get('name'), (tree or {}).get('identical'), '/', (tree or {}).get('files_in_checkout'), 'different', len((tree or {}).get('different') or []), 'missing', len((tree or {}).get('missing') or []), '| page', d.get('page_code'), '| built', (d.get('stamp') or '')[18:30], '| exit', d.get('exit'), 'wall_s', d.get('wall_s'), '| error', d.get('error'))
    S = d.get('summary')
    if not isinstance(S, dict): print('   NO SUMMARY', str(S)[:200]); print((d.get('log') or '')[-800:]); return
    tjk = [k for k in (d.get('tool_json') or {}) if k.startswith('work/494tc/run-')]
    if tjk:
        tj = json.loads(d['tool_json'][tjk[0]]); st = tj['steps']
        print('   steps', len(st), 'ok', sum(1 for x in st if x.get('ok')), '| last', st[-1]['area'], st[-1]['step'], st[-1]['detail'][:90], '| completed', tj.get('completed'), '| firstStop', str(tj.get('firstStop'))[:120], '| wallS', tj.get('wallSeconds'), '| setBacks', tj.get('setBacks'), 'pageErrors', len(tj.get('pageErrors') or []), '| side', tj.get('sideTest296'))
    else: print('   NO run json', list((d.get('tool_json') or {}).keys()))
    print('   log:', [l[:200] for l in (d.get('log') or '').splitlines() if '494XA296 | short walk' in l or 'SUMMARY' in l][-2:])
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
    t0 = [m['t'] for m in S['marks'] if m['label'] == 'session_start'][0]
    sm = [x for x in S['samples'] if x.get('a') is not None and 't' in x]
    r = [x for x in rows if x[0] > t0]; dt = sorted(x[1] for x in r)
    def at(t):
        b = [x for x in sm if x['t'] <= t]; return b[-1] if b else sm[0]
    lit = [x['t'] for x in sm if x.get('s') == 'pillars_lit']; al = [x['t'] for x in sm if x.get('s') == 'pillars_mirrors_aligned']
    w0 = lit[-1] if lit else (al[0] if al else None)
    print(f"   Enter VR {S['readyWait']['pageMsAtReady']/1000:.1f} s | session s {(r[-1][0]-t0)/1000:.1f} | frames {len(r)} | median {statistics.median(dt):.1f} | page work median {statistics.median(x[3] for x in r):.1f} | over100 {sum(v>100 for v in dt)} over250 {sum(v>250 for v in dt)} over500 {sum(v>500 for v in dt)} over1000 {sum(v>1000 for v in dt)} | console {S['console']['byType']}")
    gl = [l for l in (S['console'].get('lines') or []) if 'GL_INVALID_OPERATION' in l.get('text', '') or 'glBlitFramebuffer' in l.get('text', '')]
    print('   console GL lines (Order 317): total', sum(l.get('n', 1) for l in gl), '| first', min([l['firstS'] for l in gl], default=None), 's | last', max([l['lastS'] for l in gl], default=None), 's')
    for l in (S['console'].get('lines') or []): print('     ', l.get('n'), 'x', l.get('type'), '|', l.get('firstS'), 'to', l.get('lastS'), 's |', l.get('text', '')[:170])
    for x in sorted(r, key=lambda x: -x[1])[:5]:
        s = at(x[0]); print(f"   top: {x[1]} ms (work {x[3]}) at {x[0]/1000:.1f} s | {N.get(str(s['a']), s['a'])} | {s.get('s')} | x {s.get('x')} z {s.get('z')}")
    print('   samples from pillars_lit on:', [(round(x['t']/1000,1), x['a'], x['s'], x.get('z')) for x in sm if lit and x['t'] >= lit[0]])
    if w0 is None: print('   NO door window (no pillars_lit / pillars_mirrors_aligned sample)'); return
    wd = [x for x in r if x[0] >= w0]
    wa = [x for x in r if al and x[0] >= al[0]]
    print(f"   door window A (from the last pillars_lit sample, {w0/1000:.1f} s, to the end): frames {len(wd)} | worst {max(x[1] for x in wd)} | over100 {sum(x[1]>100 for x in wd)} over250 {sum(x[1]>250 for x in wd)}")
    if wa: print(f"   door window B (from the first pillars_mirrors_aligned sample, {al[0]/1000:.1f} s, to the end): frames {len(wa)} | worst {max(x[1] for x in wa)} | over100 {sum(x[1]>100 for x in wa)}")
    for x in sorted(wd, key=lambda x: -x[1])[:4]:
        s = at(x[0]); print(f"   door: {x[1]} ms (work {x[3]}) at {x[0]/1000:.1f} s | {N.get(str(s['a']), s['a'])} | {s.get('s')} | z {s.get('z')}")
one(1, D, D.get('tree'))
for m in D.get('more') or []: one(m.get('walk_no'), m, m.get('tree'))
