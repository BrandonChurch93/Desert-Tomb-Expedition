# Job 494xa, order 495br (cause run with the program list on): which shading programs were built where.
# Reads one or more returned results of a cause run (DTE_CAUSE=1; the returned text of job_run.py) and prints:
#   1. the programs built before ready and from ready to session start (name, point-light count, switches, text hashes);
#   2. every session frame over 1 s with the programs built inside it (the run-out frames), each with: name, point-light
#      count, the count of #define switches, the switches added and removed against the last program built under the
#      same name, the two text hashes with lengths, whether the program was built through compileAsync (the page's
#      warm-up path asks the driver "done yet"; the draw path never does), its draw calls, and every EARLIER link under
#      the same name (when, light count, hashes, same text or not);
#   3. every program of the session built through the warm-up path after session frame 1, grouped by 10 s of page time
#      (the list has no slot name in it; this is the nearest the list can come to "did a warm-up slot run, and when");
#   4. whether the string given as --find (default xrEscapeSunHemiK14) is in the returned log.
# A link row is [page ms, number, name, first under that name (1/0), count of switches, added, removed, hashes, point
# lights]; a use row is [number, link ms, draw calls, first draw, last draw, {fb: draws within 1 s}, {fb: later},
# asks through compileAsync, first ask ms]. The point-light count is the size of the pointLights array in the
# fragment text; the list does not read the counts of directional or hemisphere lights (they are not #defines).
#   python3 tools/measure-494xa/cause_runout.py [--find NAME] <returned.json> [<returned.json> ...]
import base64
import gzip
import json
import sys

args = sys.argv[1:]
find = 'xrEscapeSunHemiK14'
if args and args[0] == '--find':
    find = args[1]
    args = args[2:]


def line(l, use, full=True):
    u = use.get(l[1])
    asks = (u[7] if u and len(u) > 7 and u[7] else 0)
    first_ask = (u[8] if u and len(u) > 8 else None)
    s = f"#{l[1]} at {l[0] / 1000:.3f} s | {l[2]} | point lights {l[8]} | switches {l[4]} | {l[7]}"
    s += f" | {'first under this name' if l[3] else 'name built before'}"
    if full:
        if l[5]:
            s += f" | added {', '.join(l[5])}"
        if l[6]:
            s += f" | removed {', '.join(l[6])}"
    s += f" | built through compileAsync: {'yes (' + str(asks) + ' asks, first at ' + str(first_ask) + ' ms)' if asks else 'no'}"
    if u:
        fbs = {}
        for part in (u[5], u[6]):
            for k, v in part.items():
                fbs[k] = fbs.get(k, 0) + v
        s += f" | draw calls {u[2]}" + (f" (first {u[3]} ms, last {u[4]} ms) by framebuffer (0 = the page's own canvas) {dict(sorted(fbs.items(), key=lambda kv: int(kv[0])))}" if u[2] else '')
    return s


for src in args:
    j = json.load(open(src))
    s = j['summary']
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(j['frames_gz_b64'])).decode().splitlines() if x.strip()]
    links = s.get('linkList') or []
    use = {u[0]: u for u in (s.get('progUse') or [])}
    t0 = next((m['t'] for m in (s.get('marks') or []) if m.get('label') == 'session_start'), None)
    ready = next((x['t'] for x in s['samples'] if x.get('s')), None)
    samples = [x for x in s['samples'] if x.get('tick') is not None]
    sess = [r for r in rows if t0 is not None and r[0] > t0]
    f1_end = sess[0][0] if sess else None
    print(f"==== {j.get('label')} | cause run {s.get('causeRun')} | links in the list {len(links)} | use rows {len(use)} | ready {ready} ms | session start {t0} ms | session frame 1 ends {f1_end} ms")
    pre_ready = [l for l in links if ready is not None and l[0] <= ready]
    pre_sess = [l for l in links if ready is not None and t0 is not None and ready < l[0] <= t0]
    in_f1 = [l for l in links if t0 is not None and f1_end is not None and t0 < l[0] <= f1_end]
    after = [l for l in links if f1_end is not None and l[0] > f1_end]
    print(f"  counts: before ready {len(pre_ready)} | ready to session start {len(pre_sess)} | inside session frame 1 {len(in_f1)} | after session frame 1 {len(after)}")
    for title, part in (('BEFORE READY', pre_ready), ('READY TO SESSION START', pre_sess), ('INSIDE SESSION FRAME 1', in_f1)):
        print(f"  -- {title}: {len(part)} programs")
        by = {}
        for l in part:
            by[l[8]] = by.get(l[8], 0) + 1
        print(f"     point-light counts (count: programs): {dict(sorted(by.items(), key=lambda kv: (kv[0] is None, kv[0])))}")
        for l in part:
            print('     ' + line(l, use))
    early = {}
    for l in links:
        early.setdefault(l[2], []).append(l)
    print("  -- SESSION FRAMES OVER 1 s, with the programs built inside each")
    long_keys = []
    for r in sess:
        end, dur = r[0], r[1]
        if dur <= 1000:
            continue
        before = [x for x in samples if x['t'] <= end + 0.5]
        after_s = [x for x in samples if x['t'] > end + 0.5]
        b = before[-1] if before else None
        a = after_s[0] if after_s else None
        inside = [l for l in links if end - dur < l[0] <= end]
        print(f"   FRAME {dur:.0f} ms ending at {end / 1000:.3f} s | programs by the frame row {r[4]} | shader ms {r[5]:.0f} | links of the list inside it {len(inside)} | "
              + (f"last sample before: tick {b['tick']}, area {b.get('a')}, state {b.get('s')}, z {b.get('z')}" if b else 'no sample before')
              + (f" | next sample: tick {a['tick']}, area {a.get('a')}" if a else ''))
        for c in (s.get('causeTable') or []):
            if abs(c.get('tS', -1) * 1000 - end) < 2:
                print(f"     cause table (before, after the frame): programs {c.get('programs')} | textures {c.get('textures')} | buffers {c.get('buffers')} | vertex arrays {c.get('vertexArrays')} | draw calls (frame before, this frame, frame after) {c.get('drawCalls')} | triangles {c.get('triangles')} | scene meshes {c.get('sceneMeshes')} | work ms {c.get('workMs')} | garbage collection ms {(c.get('gcMs') or {}).get('MinorGC', 0)} | first link of the frame {inside[0][0] - (end - dur):.0f} ms after the frame began" if inside else '')
        for n, l in enumerate(inside):
            nxt = inside[n + 1][0] if n + 1 < len(inside) else end
            print('     ' + line(l, use) + f" | {nxt - l[0]:.0f} ms to the next link (or to the frame end)")
            long_keys.append((l[2], l[7]))
            prior = [e for e in early[l[2]] if e[1] < l[1]]
            shown = [e for e in prior if e[7] == l[7]] + [e for e in prior if e[7] != l[7]][-3:]
            if len(prior) > len(shown):
                print(f"        earlier under this name: {len(prior)} in all; shown are those with the same two texts and the last 3 others")
            for e in sorted(shown, key=lambda e: e[1]):
                phase = 'before ready' if e[0] <= ready else ('ready to session start' if e[0] <= t0 else ('session frame 1' if e[0] <= f1_end else 'in the session'))
                same = 'THE SAME TWO TEXTS' if e[7] == l[7] else 'other text'
                eu = use.get(e[1])
                easks = eu[7] if eu and len(eu) > 7 and eu[7] else 0
                print(f"        earlier under this name: #{e[1]} at {e[0] / 1000:.3f} s ({phase}) | point lights {e[8]} | switches {e[4]} | {e[7]} | {same} | compileAsync {'yes' if easks else 'no'}")
    pre_keys = {(l[2], l[7]) for l in pre_ready + pre_sess}
    pre_names = {l[2] for l in pre_ready + pre_sess}
    lk = set(long_keys)
    print(f"  -- OVERLAP: programs in the long frames {len(long_keys)} ({len(lk)} different name+text) | of these built before the session with the same name AND the same two texts: {len(lk & pre_keys)} | with the same name only (other text): {len({k for k in lk if k[0] in pre_names and k not in pre_keys})}")
    warm = [l for l in after if (use.get(l[1]) and len(use[l[1]]) > 7 and use[l[1]][7])]
    print(f"  -- AFTER SESSION FRAME 1: {len(after)} programs, of them built through compileAsync (warm-up path) {len(warm)}, on the draw path {len(after) - len(warm)}")
    bins = {}
    for l in warm:
        k = l[0] // 10000
        d = bins.setdefault(k, {})
        d[l[8]] = d.get(l[8], 0) + 1
    for k in sorted(bins):
        near = [x for x in samples if abs(x['t'] - (k * 10000 + 5000)) <= 5000]
        tick = f"ticks {near[0]['tick']} to {near[-1]['tick']}, area {near[0].get('a')} to {near[-1].get('a')}" if near else 'no sample'
        print(f"     {k * 10:>4} to {k * 10 + 10:>4} s: {sum(bins[k].values())} warm-up-path programs, point-light counts {dict(sorted(bins[k].items(), key=lambda kv: (kv[0] is None, kv[0])))} | {tick}")
    if warm:
        lastw = warm[-1]
        b = [x for x in samples if x['t'] <= lastw[0]]
        a = [x for x in samples if x['t'] > lastw[0]]
        print(f"     last warm-up-path program: #{lastw[1]} at {lastw[0] / 1000:.3f} s, {lastw[2]} | between the samples tick {b[-1]['tick'] if b else '?'} (area {b[-1].get('a') if b else '?'}) and tick {a[0]['tick'] if a else '?'} (area {a[0].get('a') if a else '?'})")
    notone = [l for l in warm if any('TONE_MAPPING' in x for x in l[6])]
    print(f"     warm-up-path programs after frame 1 whose switches lose TONE_MAPPING against the last program of the same name: {len(notone)}: " + '; '.join(f"#{l[1]} {l[2].split(' / ')[0]} at {l[0] / 1000:.1f} s" for l in notone))
    print("  -- EVERY LINK whose name holds 'escape' or 'night' (the run-out materials), in order")
    for l in links:
        if 'escape' in l[2] or 'night' in l[2]:
            print('     ' + line(l, use))
    lw = [l for l in warm if (l[2], l[7]) in lk]
    print(f"     warm-up-path programs after frame 1 that have the same name and the same two texts as a long-frame program: {len(lw)}")
    log = j.get('log') or ''
    print(f"  -- the string '{find}' in the returned log: {log.count(find)} times | in the returned summary text: {json.dumps(s).count(find)} times")
    gl = s.get('gl') or {}
    ext = gl.get('extensions')
    print(f"  -- renderer (probe context): {gl.get('unmaskedRenderer')} | engine: {(s.get('engineGl') or {}).get('renderer')}")
    if ext is None:
        print("  -- WebGL extensions: not read in this result")
    else:
        print(f"  -- WebGL extensions offered to a WebGL2 context of the probe's own ({len(ext)}): KHR_parallel_shader_compile {'PRESENT' if 'KHR_parallel_shader_compile' in ext else 'ABSENT'}")
        print('     ' + ', '.join(ext))
