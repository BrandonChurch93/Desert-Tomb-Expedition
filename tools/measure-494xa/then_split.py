#!/usr/bin/env python3
"""Job 494xa (measure only), ruling 538xi item 3: a T4 result whose run carried a second part ("then": the same drive
again with another page address, on the same machine) is written out as a result file of its own, <label>-then.json,
in the same form as a run's result, so that the table tools read both parts the same way. Nothing is measured here.

Usage: then_split.py <result.json> ...     (writes beside each: <name>-then.json; prints one line per file)
"""
import json, sys
for p in sys.argv[1:]:
    d = json.load(open(p)); t = d.get('then')
    if not isinstance(t, dict) or not isinstance(t.get('summary'), dict):
        print(f"{p}: no second part came back whole: {str(t)[:300]}"); continue
    o = {k: d.get(k) for k in ('machine', 'limit_s', 'tree', 'overlay', 'page_code', 'stamp', 'generated')}
    o['gpu_util'] = t.get('gpu_util') or []
    o.update({'label': t.get('label'), 'tool': t.get('tool'), 'args': d.get('args'), 'env': d.get('env'), 'second_part_of': d.get('label'),
              'exit': t.get('exit'), 'wall_s': t.get('wall_s'), 'log': t.get('log') or '', 'summary': t['summary'], 'frames_gz_b64': t.get('frames_gz_b64') or '',
              'driver_cache_before': t.get('driver_cache_before'), 'driver_cache_after': t.get('driver_cache_after')})
    q = p[:-5] + '-then.json'; json.dump(o, open(q, 'w'))
    s = t['summary']
    print(f"{q}: exit {t.get('exit')}, wall {t.get('wall_s')} s, page address asked '{s.get('pageQuery')}', page address at the end '{s.get('pageSearch')}', driver cache before: {t.get('driver_cache_before')!r}, after: {t.get('driver_cache_after')!r}")
