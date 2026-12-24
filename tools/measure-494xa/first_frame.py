#!/usr/bin/env python3
"""Job 494zm: what the first frame of the headset session is made of, read from a cause run's result file
(DTE_CAUSE=1; job_run.py or run-with-probe.mjs). No run is made here.

  python3 tools/measure-494xa/first_frame.py RESULT.json [more.json ...]

For each file: the first frame after the session starts that builds a program; the time inside shader build calls
(compileShader, linkProgram, getProgramParameter, getShaderParameter, getProgramInfoLog), each program with the page
time to the next link call (that gap holds everything done between two link calls, so the gaps add up to the frame
and not to the shader time), whether a program of the same material was built before the session and in which form
(point-light count, fragment text length, async or draw path, drawn or not), and the counts of textures, buffers,
vertex arrays and meshes that the frame adds. Texture, geometry and draw time are not timed by the probe.
"""
import base64, collections, gzip, json, sys

def rows_of(d):
    return [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip()]

def one(path):
    d = json.load(open(path)); s = d['summary']; L = s['linkList']; U = {u[0]: u for u in s['progUse']}
    ss = [m['t'] for m in s['marks'] if m['label'] == 'session_start'][0]
    rows = rows_of(d); fi = next(i for i, r in enumerate(rows) if r[0] > ss and r[4] > 0); r = rows[fi]; b = rows[fi - 1]
    start = r[0] - r[1]; fr = [l for l in L if start <= l[0] <= r[0]]; pre = [l for l in L if l[0] < ss]
    out = []
    out.append(f"**{s['label']}** ({s.get('pageSearch')}; {s['size']['width']}x{s['size']['height']}; {s['gl']['unmaskedRenderer']})")
    out.append('')
    out.append(f"- Session start at {ss / 1000:.2f} s of page time; the frame ends at {r[0] / 1000:.2f} s: {r[1]:.1f} ms long, {r[3]:.1f} ms of it script work.")
    out.append(f"- Inside shader build calls: {r[5]} ms for {r[4]} programs. All the rest of the script work together: {r[3] - r[5]:.0f} ms. Outside script: {r[1] - r[3]:.1f} ms.")
    out.append(f"- Added in the frame (counts at the WebGL calls): programs {b[6]} to {r[6]}, textures {b[7]} to {r[7]}, buffers {b[8]} to {r[8]}, vertex arrays {b[9]} to {r[9]}; {r[10]} draw calls, {r[11]:,} triangles.")
    ct = [c for c in s.get('causeTable', []) if abs(c['tS'] * 1000 - r[0]) < 2]
    if ct:
        c = ct[0]; out.append(f"- Scene meshes {c['sceneMeshes'][0]} to {c['sceneMeshes'][1]}; garbage collection {c.get('gcMs', {}).get('MinorGC', 0) + c.get('gcMs', {}).get('MajorGC', 0)} ms, script compile {c.get('compileMs', {}).get('V8.CompileCode', 0)} ms (browser trace).")
    out.append(f"- Depth or distance material programs in the whole run: {sum(1 for l in L if 'Depth' in l[2] or 'Distance' in l[2])} of {len(L)}.")
    out.append(f"- Before the session: {len(pre)} programs linked, {sum(x[5] for x in rows if x[0] < ss)} ms inside shader build calls.")
    out.append(f"- After this frame to the end of the run: {sum(x[4] for x in rows[fi + 1:])} programs in {sum(1 for x in rows[fi + 1:] if x[4] > 0)} frames, {sum(x[5] for x in rows[fi + 1:])} ms inside shader build calls; longest frame {max(x[1] for x in rows[fi + 1:]):.1f} ms.")
    out.append('')
    out.append('| # | Page time of the link, ms | To the next link, ms | Material | Type | Point lights | Fragment text, chars | Built before the session (lights / chars / path / drawn) |')
    out.append('|---|---|---|---|---|---|---|---|')
    grp = collections.OrderedDict()
    for i, l in enumerate(fr):
        nxt = fr[i + 1][0] if i + 1 < len(fr) else r[0]; gap = nxt - l[0]
        name, typ = (l[2].split(' / ') + ['?'])[:2] if ' / ' in l[2] else (l[2], '?')
        flen = [h for h in l[7].split(' ') if h.startswith('f')][0].split(':')[-1]
        p = [x for x in pre if x[2] == l[2]]
        was = '; '.join(f"{x[8]} / {[h for h in x[7].split(' ') if h.startswith('f')][0].split(':')[-1]} / {'async' if (len(U[x[1]]) > 8 and U[x[1]][8]) else 'draw'} / {'drawn' if U[x[1]][2] else 'never drawn'}" for x in p) or 'no'
        out.append(f"| {i + 1} | {l[0]} | {gap:.0f} | {name} | {typ} | {l[8]} | {flen} | {was} |")
        k = ('built before the session in another form' if p else 'never built before the session')
        g = grp.setdefault(k, [0, 0.0]); g[0] += 1; g[1] += gap
    out.append('')
    out.append(f"- From the frame's start to the first link: {fr[0][0] - start:.0f} ms.")
    for k, g in grp.items(): out.append(f"- {k}: {g[0]} programs, {g[1]:.0f} ms to the next link, together.")
    return '\n'.join(out)

if __name__ == '__main__':
    print('\n\n'.join(one(p) for p in sys.argv[1:]))
