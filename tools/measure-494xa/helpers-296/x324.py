import json, sys, gzip, base64, collections, bisect, statistics
# Order 324 (freeze cause profile): reads the one call's result and prints, for every presenting frame over 100 ms, its place,
# length and ONE cause bucket, the totals per bucket and per place, the longest frames in detail and the program-build figures.
# Usage: x324.py <result.json> [md]     (md = also print the full per-frame table as Markdown rows)
D = json.load(open(sys.argv[1])); MD = len(sys.argv) > 2
S = D['summary']; fp = S['fp']; F = fp['frames']
rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(D['frames_gz_b64'])).decode().split('\n') if x.strip()]
t0 = [m['t'] for m in S['marks'] if m['label'] == 'session_start'][0]
ses = [r for r in rows if r[0] > t0]
AR = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '5': 'Blade Bridge'}
LINK = {'ProgramGL::postLinkJobImpl', 'ProgramGL::linkJobImpl', 'ShaderTranslateTask::run', 'GLES2DecoderPassthroughImpl::DoLinkProgram', 'LinkTaskGL::getResult', 'Program::MainLinkLoadEvent::wait'}
RAST = ('RasterDecoderImpl::', 'SharedImageStub::')
HARN = ('sessionReport', 'evaluate')
PARSE = ('parse', 'decode', 'transcode', '_onMessage')
NAMES = {'a': 'shader/program compile or link', 'b': 'texture upload or image decode', 'c': 'geometry/buffer upload', 'd': 'model parse/decode', 'e': 'garbage collection', 'f': 'scene work in our own code', 'g': 'other/unknown'}
def gmain(f):
    for t in f['threads']:
        if t['thread'] == 'GPU Process / CrGpuMain': return t
    return {'top': [], 'busyMs': 0, 'long': []}
LL = S['linkList']; PU = {u[0]: u for u in S['progUse']}; ins = [l for l in LL if l[0] > t0]; lt = [l[0] for l in ins]
out = []
for f in F:
    r = rows[f['i']]; g = gmain(f); m = f['main']
    link = sum(x[1] for x in g['top'] if x[0] in LINK); nlink = sum(x[3] for x in g['top'] if x[0] == 'ProgramGL::postLinkJobImpl')
    rast = sum(x[1] for x in g['top'] if x[0].startswith(RAST))
    a = link + (r[20] if len(r) > 20 else 0)
    b = rast + (r[13] if len(r) > 13 else 0); c = r[16] if len(r) > 16 else 0; e = m['gc']
    tot = [(x[0], x[1]) for x in f['totalTop'] if x[1] != '(root)']
    harn = max([x[0] for x in f['totalTop'] if x[1] in HARN] + [0]); harn = min(harn, m['app'])
    parse = sum(x[0] for x in f['selfTop'] if any(p in x[1] for p in PARSE) and x[2])
    fown = max(0, m['app'] - harn - parse)
    known = a + b + c + e + m['app']
    gg = max(0, f['ms'] - known) + harn
    comp = {'a': a, 'b': b, 'c': c, 'd': parse, 'e': e, 'f': fown, 'g': gg}
    bucket = max(comp, key=lambda k: comp[k])
    own = ''
    if bucket == 'f': own = next((x[1] for x in f['totalTop'] if x[1].startswith('build') or x[1] in ('enqueueHigh', 'prebuild', 'ensureNightObjects')), None) or next((x[1] + ' in ' + x[2].split('-')[0] for x in f['totalTop'] if x[2] and 'index' not in x[2] and 'deferUpload' not in x[2]), '')
    if bucket == 'g' and harn > gg / 2: own = "the test's own sessionReport read"
    i = bisect.bisect_right(lt, f['t'] - f['ms'] + 30); cand = ins[max(0, i - max(1, nlink)):i] if nlink else []
    out.append({'f': f, 'r': r, 'comp': comp, 'bucket': bucket, 'link': link, 'nlink': nlink, 'gpuBusy': g['busyMs'], 'wait': m['gl'], 'own': own, 'cand': cand, 'place': AR.get(str(f['area']), str(f['area']))})
total = sum(o['f']['ms'] for o in out)
print('host', round(int(D['machine']['cpu'].split('MemTotal:')[1].split('kB')[0]) / 1048576), 'GiB |', D['machine']['gpu'], '| build', S.get('pageCode') or D.get('page_code'), '| session frames', len(ses), '| median', statistics.median(r[1] for r in ses),
      '| over 100/250/500:', sum(r[1] > 100 for r in ses), sum(r[1] > 250 for r in ses), sum(r[1] > 500 for r in ses), '| over 200:', sum(r[1] > 200 for r in ses), '| worst', max(r[1] for r in ses), '| long-frame time', round(total), 'ms')
print('trace:', S.get('traceEventsAll'), 'events,', S.get('traceBytes'), 'bytes of text, data lost:', S.get('fpDataLoss'), '| store fullest', S.get('fpBufferUse'), '| CPU samples', fp.get('samplesAll'), '| categories', S.get('fpCategories'))
print('\nBUCKETS (one per frame = its largest part) | count | sum of frame lengths ms | share')
for k in 'abcdefg':
    v = [o for o in out if o['bucket'] == k]; s = sum(o['f']['ms'] for o in v); print(f"  ({k}) {NAMES[k]} | {len(v)} | {round(s)} | {round(100 * s / total, 1)} %")
print('\nTIME SPLIT inside all long frames (ms by part, a frame can hold several parts) | ms | share')
for k in 'abcdefg':
    s = sum(o['comp'][k] for o in out); print(f"  ({k}) {NAMES[k]} | {round(s)} | {round(100 * s / total, 1)} %")
print('  page main thread in the long frames: waiting in the read-back for the GPU process', round(sum(o['wait'] for o in out)), 'ms | our own script', round(sum(o['f']['main']['app'] for o in out)), '| GC', round(sum(o['f']['main']['gc'] for o in out)))
print('  GPU process main thread in the long frames: busy', round(sum(o['gpuBusy'] for o in out)), 'ms | of it program link', round(sum(o['link'] for o in out)), '| frames with a finished link', sum(1 for o in out if o['nlink']), '| links finished in them', sum(o['nlink'] for o in out))
print('\nPLACES | long frames | sum ms | worst | buckets by time')
pl = collections.defaultdict(list)
for o in out: pl[o['place']].append(o)
for p, v in sorted(pl.items(), key=lambda kv: -sum(o['f']['ms'] for o in kv[1])):
    bk = collections.Counter()
    for o in v: bk[o['bucket']] += o['f']['ms']
    print(f"  {p} | {len(v)} | {round(sum(o['f']['ms'] for o in v))} | {max(o['f']['ms'] for o in v)} | " + ', '.join(f"({k}) {round(x)} ms" for k, x in bk.most_common()))
st = collections.defaultdict(list)
for o in out: st[(o['place'], o['f']['state'])].append(o)
print('\nPLACE AND GAME STATE (top 8 by time)')
for p, v in sorted(st.items(), key=lambda kv: -sum(o['f']['ms'] for o in kv[1]))[:8]:
    print(f"  {p[0]} / {p[1]} | {len(v)} | {round(sum(o['f']['ms'] for o in v))} ms | worst {max(o['f']['ms'] for o in v)} | from {round(min(o['f']['t'] for o in v) / 1000, 1)} to {round(max(o['f']['t'] for o in v) / 1000, 1)} s")
print('\nLONGEST FRAMES in detail')
for o in sorted(out, key=lambda o: -o['f']['ms'])[:6]:
    f = o['f']; r = o['r']; g = gmain(f)
    print(f"  {f['ms']} ms at {round(f['t'] / 1000, 2)} s | {o['place']} / {f['state']} | bucket ({o['bucket']}) | page: waiting for the GPU process {f['main']['gl']} ms, our script {f['main']['app']} ms, GC {f['main']['gc']} | GPU process busy {o['gpuBusy']} ms, in program link {round(o['link'], 1)} ms ({o['nlink']} links)")
    print('     page self time:', '; '.join(f"{x[1]} {x[2]}:{x[3]}:{x[4]} {x[0]} ms" for x in f['selfTop'][:5]))
    print('     GPU process self time:', '; '.join(f"{x[0]} {x[1]} ms" for x in g['top'][:4]))
    print('     new in this frame: link calls', r[4], '| programs', r[6], 'textures', r[7], 'buffers', r[8], '| texture calls', r[12], 'KB', r[14], '| buffer calls', r[15], 'KB', r[17])
    print('     last link call(s) before the frame (my matching):', '; '.join(f"{l[2]} (called {round((f['t'] - f['ms'] - l[0]))} ms before the frame began; point lights in shader {l[8]}; drawn in this walk: {'yes, first ' + str(round((PU[l[1]][3] - f['t']) / 1000, 1)) + ' s after' if PU[l[1]][2] else 'never'})" for l in o['cand']) or 'none')
print('\nFRAMES NOT in bucket (a)')
for o in out:
    if o['bucket'] != 'a':
        f = o['f']; print(f"  {f['ms']} ms at {round(f['t'] / 1000, 2)} s | {o['place']} / {f['state']} | ({o['bucket']}) {o['own']} | parts " + ' '.join(f"{k}={round(v)}" for k, v in o['comp'].items() if v >= 1) + ' | top: ' + '; '.join(f"{x[1]} {x[2].split('-')[0]} {x[0]}" for x in f['selfTop'][:3]))
print('\nPROGRAM BUILDS')
gs = [s for s in fp['session'] if s['thread'] == 'GPU Process / CrGpuMain'][0]; pl_ = [x for x in gs['top'] if x[0] == 'ProgramGL::postLinkJobImpl'][0]
print('  link calls by the page: before the session', len(LL) - len(ins), '| in the session', len(ins), '| of those through the warm-up path (completion asked)', sum(1 for l in ins if len(PU[l[1]]) > 7 and PU[l[1]][7]), '| drawn in this walk', sum(1 for l in ins if PU[l[1]][2] > 0), '| never drawn', sum(1 for l in ins if PU[l[1]][2] == 0))
print('  GPU process, whole session: link finishing (ProgramGL::postLinkJobImpl)', pl_[3], 'times,', pl_[1], 'ms, mean', round(pl_[1] / pl_[3], 1), 'ms | thread busy', gs['busyMs'], 'ms of', fp['sessionSpanMs'][1] - fp['sessionSpanMs'][0])
d = [PU[l[1]][3] - l[0] for l in ins if PU[l[1]][2] > 0]; print('  first draw after the link call: median', round(statistics.median(d) / 1000, 1), 's | point lights in shader:', collections.Counter(l[8] for l in ins).most_common())
h = collections.Counter(int((l[0] - t0) // 10000) for l in ins); print('  link calls per 10 s of session:', [h[i] for i in range(7)])
gaps = sorted(o['f']['t'] - o['cand'][-1][0] for o in out if o['cand']); print('  from the last link call to the end of the long frame: median', round(statistics.median(gaps)), 'ms, middle half', round(gaps[len(gaps) // 4]), 'to', round(gaps[3 * len(gaps) // 4]))
if MD:
    print('\n| walk s | place / state | ms | bucket | page waits for GPU ms | our script ms | GPU link ms | note |\n|---|---|---|---|---|---|---|---|')
    for o in out:
        f = o['f']; print(f"| {round(f['t'] / 1000, 2)} | {o['place']} / {f['state']} | {f['ms']} | ({o['bucket']}) | {round(o['wait'])} | {round(f['main']['app'])} | {round(o['link'])} | {o['own'] or (str(o['nlink']) + ' link' + ('s' if o['nlink'] != 1 else '') + ' finished' if o['nlink'] else '')} |")
