#!/usr/bin/env python3
# Job 494xa: prints the cause table of a cause run (DTE_CAUSE=1) as plain lines, one per frame of one second or more.
# Usage: cause_table.py <result.json> [...]. "a>b" is before>after the frame; draw calls and triangles are
# "frame before > the long frame > frame after". GPU objects are counted at the WebGL calls (create minus delete).
import json, sys
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery', '8': 'Burial Chamber', '9': 'Burial Chamber (mask lift)'}
n = lambda v: '?' if v is None else f'{v:,}'
for p in sys.argv[1:]:
    d = json.load(open(p)); s = d['summary']
    print(f"== {d['label']} | {s['draw']} | {(s.get('gl') or {}).get('unmaskedRenderer')} | wall {d['wall_s']} s | trace events {s.get('traceEvents')} | mesh read cost {s.get('meshReadCostMs')} ms x {s.get('meshReads')}")
    for i, c in enumerate(s.get('causeTable') or [], 1):
        gc = (c.get('gcMs') or {}); comp = (c.get('compileMs') or {})
        gcms = gc.get('MinorGC', 0) + gc.get('MajorGC', 0); cms = comp.get('V8.CompileCode', 0) + comp.get('V8.OptimizeCode', 0)
        where = ('escape, ' if c['escape'] else '') + NAMES.get(str(c['area']), str(c['area']))
        print(f"{i}. {where} | state {c['state']} | page {c['tS']:.1f} s | frame {n(c['ms'])} ms | links {c['programsLinked']} | in shader build calls {n(c['shaderCallMs'])} ms | programs {n(c['programs'][0])}>{n(c['programs'][1])} | textures {n(c['textures'][0])}>{n(c['textures'][1])} | buffers {n(c['buffers'][0])}>{n(c['buffers'][1])} | vertex arrays {n(c['vertexArrays'][0])}>{n(c['vertexArrays'][1])} | draw calls {n(c['drawCalls'][0])}>{n(c['drawCalls'][1])}>{n(c['drawCalls'][2])} | triangles {n(c['triangles'][0])}>{n(c['triangles'][1])}>{n(c['triangles'][2])} | scene meshes {n(c['sceneMeshes'][0])}>{n(c['sceneMeshes'][1])} | GC {gcms} ms | script compile {cms} ms | torches {c.get('torchesLit')} | scorpion {['asleep', 'awake', '?', 'dead'][c.get('scorpion') or 0]} hits {c.get('scorpionHits')} | mask {c.get('mask')}")
