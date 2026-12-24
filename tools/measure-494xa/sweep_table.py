#!/usr/bin/env python3
"""Job 494xa (measure only), ruling 538xg item 5: the tables of one sweep-view.mjs run.

Usage: sweep_table.py "<title>=<T4 result.json>"            (the sweep is the job's second tool, under "then")
       sweep_table.py "<title>=<summary.json>,<494xa-sweep-...json>"   (a run on this machine)

Table 1: what the renderer draws in the view from the Gallery's entry door facing north, by unit of the scene.
Table 2: every candidate (drawn and set never to be culled, or drawn with bounds that do not touch the view, or on the
lead's list of names), hidden in turn: objects, triangles, the draw calls and triangles the frame loses when it is
hidden (the renderer's own count, and the probe's count of GL draw calls where a split run gives it), and the GPU
time by timer query with it hidden and shown. The spread of the "shown" readings, which are all the same picture,
is printed as the noise of the method. A software headset session; a T4 is not the chip of a Quest 3.
"""
import json, sys, statistics as st

def best(rows):
    return max(rows, key=lambda r: r.get('framesAll') or 0) if rows else {}

for a in sys.argv[1:]:
    title, p = a.split('=', 1)
    if ',' in p:
        ps, pw = p.split(','); s = json.load(open(ps)); w = json.load(open(pw)); wall = s.get('wallS'); log = ''
    else:
        d = json.load(open(p)); t = d['then']; s = t['summary']; w = t['sweep']; wall = t.get('wall_s')
        if not isinstance(s, dict) or not isinstance(w, dict):
            print(f'{title}: the sweep did not come back whole: summary {str(s)[:200]} | sweep {str(w)[:200]} | {t.get("error")} | exit {t.get("exit")}'); print(str(t.get('log'))[-1500:]); continue
    holds = s.get('holds') or {}; L = w.get('list') or {}; rows = w.get('rows') or []
    gl = (s.get('gl') or {}).get('unmaskedRenderer')
    print(f'## {title}')
    print(f"Renderer: {gl}. Size {s.get('size')}. Wall {wall} s. Placed at {w.get('at')} looking to {w.get('to')}, area {(w.get('atHold') or {}).get('area')}, state `{(w.get('atHold') or {}).get('state')}`, load wait {w.get('loadWaitS')} s, view held {w.get('heldS')} s." + (f" ERROR: {w.get('error')}" if w.get('error') else ''))
    info = w.get('baseInfo') or {}
    if 'renders' not in info:
        print("This run read the renderer's counters as running totals (the game never resets them); its per-frame figures are not usable and are left out."); info = {}
    print(f"Scene: {L.get('scenes')} scene(s), {L.get('renderables')} things that can be drawn, {L.get('drawnObjects')} drawn in this view by the tool's reading of the scene; the renderer's own count for one whole frame (median of {info.get('frames')} frames; all passes of the frame, both eyes): {info.get('calls')} draw calls (from {(info.get('callsSpan') or [None, None])[0]} to {(info.get('callsSpan') or [None, None])[1]}), {info.get('triangles')} triangles, {info.get('points')} points, {info.get('renders')} render pass(es). Eyes: {L.get('eyes')}.")
    v = best(s.get('view') or [])
    if v: print(f"The held view: {v.get('framesAll')} frames, frame gap median/95th {v.get('gapMedianMs')}/{v.get('gapP95Ms')} ms, GPU time by timer query median/95th {v.get('gpuMedianMs')}/{v.get('gpuP95Ms')} ms, GL draw calls per frame {v.get('drawCallsMedian')}, triangles {v.get('trianglesMedian')}.")
    print()
    print('| Unit of the scene | Objects drawn | of them set never to be culled | of them with bounds that do not touch the view | Draw calls for one eye | Triangles for one eye |')
    print('|---|---|---|---|---|---|')
    by = {}
    for r in rows:
        u = by.setdefault(r.get('unit') or '(no unit)', [0, 0, 0, 0, 0])
        u[0] += 1; u[1] += 1 if r.get('neverCulled') else 0; u[2] += 1 if r.get('inView') is False else 0; u[3] += r.get('groups') or 1; u[4] += r.get('tris') or 0
    for k, u in sorted(by.items(), key=lambda x: -x[1][3]):
        print(f'| {k} | {u[0]} | {u[1]} | {u[2]} | {u[3]} | {u[4]} |')
    tot = [sum(u[i] for u in by.values()) for i in range(5)]
    print(f'| all | {tot[0]} | {tot[1]} | {tot[2]} | {tot[3]} | {tot[4]} |')
    print()
    nd = w.get('listedNotDrawn')
    if nd is not None:
        if nd:
            g = {}
            for m in nd: k = (m.get('name') or m.get('path') or m.get('type'), m.get('unit') or '', m.get('why')); g[k] = g.get(k, 0) + 1
            print("On the lead's list of names but NOT drawn in this view: " + '; '.join(f"{k[0]} [{k[1]}] x{n}: {k[2]}" for k, n in sorted(g.items())) + '.')
        else: print("On the lead's list of names but not drawn in this view: none.")
        print()
    sw = w.get('sweep') or []
    timed = any(best(holds.get(f"sw{x['g']}h") or []).get('gpuMedianMs') is not None for x in sw)
    print(f"Candidates found: {w.get('candidatesFound')}; swept: {len(sw)}. Each row: the candidate hidden, then shown again" + (f", {w.get('sweepS')} s each." if w.get('sweepS') else ', six frames each (counts only, no times).'))
    print()
    print('| Candidate (name [unit]) | Objects | Set never to be culled | Bounds do not touch the view | On the lead\'s list | Kind | Material | Triangles (by the scene) | Draw calls a frame lost when hidden (renderer\'s count, all passes, both eyes) | Triangles a frame lost when hidden | GL draw calls per frame hidden / shown (probe) | GPU ms median hidden / shown | GPU ms saved when hidden | Frame gap ms median hidden / shown |')
    print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    shown_gpu = []; tc = tt = 0
    def row(name, x, kh, ks, extra):
        global tc, tt
        h = best(holds.get(kh) or []); sh = best(holds.get(ks) or [])
        dc = x['callsShown'] - x['callsHidden']; dt = x['trisShown'] - x['trisHidden']
        g = (f"{h.get('gpuMedianMs')} / {sh.get('gpuMedianMs')}", f"{sh.get('gpuMedianMs') - h.get('gpuMedianMs'):+.2f}") if h.get('gpuMedianMs') is not None and sh.get('gpuMedianMs') is not None else ('-', '-')
        if sh.get('gpuMedianMs') is not None: shown_gpu.append(sh['gpuMedianMs'])
        glc = f"{h.get('drawCallsMedian')} / {sh.get('drawCallsMedian')}" if h.get('drawCallsMedian') is not None else '-'
        gap = f"{h.get('gapMedianMs')} / {sh.get('gapMedianMs')}" if timed and h else '-'
        print(f"| {name} | {extra} | {dc} | {dt} | {glc} | {g[0]} | {g[1]} | {gap} |")
        return dc, dt
    for x in sw:
        dc, dt = row(x['key'], x, f"sw{x['g']}h", f"sw{x['g']}s", f"{x['objects']} | {x['neverCulled']} | {x['outOfView']} | {x['listed']} | {', '.join(x['types'])} | {', '.join(x['mats'])} | {x['listTris']}" + (f" (+{x['listPoints']} points)" if x.get('listPoints') else ''))
        tc += dc; tt += dt
    print(f"| sum of the rows above | | | | | | | | {tc} | {tt} | | | | |")
    if w.get('sweepAll'):
        x = w['sweepAll']; row('ALL candidates hidden at once', x, 'swALLh', 'swALLs', f"{x['objects']} | | | | | | ")
    print()
    if len(shown_gpu) > 2:
        print(f"Noise of the method: the {len(shown_gpu)} 'shown' readings are the same picture; their GPU medians run from {min(shown_gpu)} to {max(shown_gpu)} ms (mean {st.mean(shown_gpu):.2f}, standard deviation {st.pstdev(shown_gpu):.3f} ms). A saving smaller than about twice that deviation is not told apart from nothing.")
    print()
