#!/usr/bin/env python3
# A word-level list of what changed between two preview folders. usage: wordsdiff.py <before> <after> > list.txt
import sys, pathlib, difflib, re, json
A, B = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
CTX = 160
def words(s): return re.findall(r'\S+\s*', s)
def show(k, rel, la, lb, label):
    wa, wb = words(la), words(lb)
    sm = difflib.SequenceMatcher(None, wa, wb, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == 'equal': continue
        before = ''.join(wa[:i1])[-CTX:]
        after = ''.join(wa[i2:])[:CTX]
        print(f'=== {k} {rel} {label}')
        print('  ...' + before)
        print('  [-] ' + ''.join(wa[i1:i2]))
        print('  [+] ' + ''.join(wb[j1:j2]))
        print('  ' + after + '...')
        print()
for k in ('S', 'D'):
    for pb in sorted((B / k).rglob('*')):
        if not pb.is_file(): continue
        rel = pb.relative_to(B / k)
        pa = A / k / rel
        if not pa.exists(): print(f'=== {k} {rel}: new file\n'); continue
        try: ta, tb = pa.read_text(encoding='utf-8'), pb.read_text(encoding='utf-8')
        except UnicodeDecodeError: continue
        if ta == tb: continue
        if str(rel).endswith('.json'):
            ja, jb = json.loads(ta), json.loads(tb)
            def walk(x, y, path):
                if isinstance(x, dict) and isinstance(y, dict):
                    for key in sorted(set(x) | set(y)):
                        if key not in x: print(f'=== {k} {rel} {path}.{key}: new key\n  [+] {json.dumps(y[key], ensure_ascii=False)[:600]}\n')
                        elif key not in y: print(f'=== {k} {rel} {path}.{key}: key gone\n')
                        else: walk(x[key], y[key], f'{path}.{key}')
                elif isinstance(x, list) and isinstance(y, list) and len(x) == len(y):
                    for i, (u, v) in enumerate(zip(x, y)): walk(u, v, f'{path}[{i}]')
                elif x != y:
                    if isinstance(x, str) and isinstance(y, str): show(k, rel, x, y, 'key ' + path.lstrip('.'))
                    else: print(f'=== {k} {rel} key {path.lstrip(".")}\n  [-] {json.dumps(x, ensure_ascii=False)[:600]}\n  [+] {json.dumps(y, ensure_ascii=False)[:600]}\n')
            walk(ja, jb, '')
            continue
        la, lb = ta.split('\n'), tb.split('\n')
        sm = difflib.SequenceMatcher(None, la, lb, autojunk=False)
        for tag, i1, i2, j1, j2 in sm.get_opcodes():
            if tag == 'equal': continue
            if tag == 'replace' and (i2 - i1) == (j2 - j1):
                for o in range(i2 - i1): show(k, rel, la[i1 + o], lb[j1 + o], f'line {j1 + o + 1}')
            else:
                print(f'=== {k} {rel} lines {j1 + 1} to {j2} ({tag})')
                for l in la[i1:i2]: print('  [-] ' + l)
                for l in lb[j1:j2]: print('  [+] ' + l)
                print()
