#!/usr/bin/env python3
# Ninth round: write the kit files as they would read after every data file, into preview/<S|D>/, touching no kit.
import sys, os, pathlib, shutil
HERE = pathlib.Path(__file__).resolve().parent
sys.argv = ['engine.py', 'none']
src = (HERE / 'engine.py').read_text(encoding='utf-8').split("if __name__ == '__main__':")[0]
exec(src)
out = HERE / 'preview'
if out.exists(): shutil.rmtree(out)
bad = 0
for k, root in KITS.items():
    cache = {}
    for rel in OWNER:
        p = root / rel
        if p.exists(): cache[rel] = p.read_text(encoding='utf-8')
    for m in M:
        if k not in m['kits']: continue
        t = cache[m['file']]
        c = t.count(m['old'])
        if c != m['count']:
            bad += 1; print(f'BAD {k} #{m["n"]} {m["entry"]} {m["file"]} ({m["owner"]}): old found {c} times, expected {m["count"]}: {m["old"][:100]!r}')
            continue
        cache[m['file']] = t.replace(m['old'], m['new'])
    for rel, t in cache.items():
        q = out / k / rel
        q.parent.mkdir(parents=True, exist_ok=True)
        q.write_text(t, encoding='utf-8')
    # the files no data file owns are linked in as they stand, so that a search covers the whole kit
    for p in root.rglob('*'):
        if p.is_file() and '.git' not in p.parts:
            rel = p.relative_to(root)
            q = out / k / rel
            if not q.exists():
                q.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(p, q)
print(f'PREVIEW: {len(M)} mends, {bad} bad, written to {out}')
