import json, sys
# Order 325: what the two prompt-line checks of mode main325 recorded. Usage: r325.py <result.json>
d = json.load(open(sys.argv[1])); S = d['summary']
tj = json.loads(d['tool_json'][[k for k in d['tool_json'] if k.startswith('work/494tc/run-')][0]])
o = tj.get('order296') or {}
def cut(x, n=420): s = json.dumps(x); return s if len(s) <= n else s[:n] + '...'
print('KEYS', list(o.keys()))
for k, v in o.items():
    if isinstance(v, dict):
        print('==', k, list(v.keys()))
        for kk, vv in v.items(): print('   ', kk, cut(vv))
    else: print('==', k, cut(v))
p = S.get('prompts') or {}
print('PROMPTS on', p.get('on'), 'reads', p.get('reads'), 'group', p.get('group'), 'err', p.get('err'))
for t, e in sorted((p.get('seen') or {}).items(), key=lambda x: x[1]['t']): print('   seen', repr(t), e)
print('   drawn while presenting:', [x for x in (p.get('drawn') or []) if x[2]][:40])
print('pictures', list(d.get('pictures_b64', {}).keys()))
