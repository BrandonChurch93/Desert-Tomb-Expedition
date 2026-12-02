#!/usr/bin/env python3
"""The check behind the ruling on quotes (eighth round). Two questions, for both kit drafts:

A. Is every sentence the drafts give in quote marks as Brandon's, with its date, on the list of the contract
   (KIT-DESIGN.md, section 4), whole or as an unbroken part of a listed quote?
B. Does any run of six or more of his words in a row stand in a draft outside the listed quotes?
   B needs the manager's own file of his chat messages, which is not in any repo. Without it B is skipped and says so.
   The repos' addresses and the two projects' names are left out of B: they are names, not talk.

It prints counts and places. It never prints words of his that are not on the list.
Usage: quotes_on_list.py <KIT-DESIGN.md> <kit-draft folder> [<kit-draft folder> ...] [--messages <file>]"""
import sys, re, json, pathlib

args = sys.argv[1:]
msgs = None
if '--messages' in args:
    i = args.index('--messages'); msgs = pathlib.Path(args[i + 1]); del args[i:i + 2]
design, drafts = pathlib.Path(args[0]), [pathlib.Path(a) for a in args[1:]]

def straight(s):
    return s.replace('\u2019', "'").replace('\u2018', "'").replace('\u201c', '"').replace('\u201d', '"')
def words(s):
    return re.findall(r"[a-z0-9']+", straight(s).lower())

text = design.read_text(encoding='utf-8')
a = text.index("## 4. Brandon's words"); b = text.index('\n## 5.', a)
LIST = re.findall(r'"([^"\n]{12,})"', text[a:b])
LIST_W = [words(q) for q in LIST]
print(f'The list: {len(LIST)} quotes in section 4 of {design.name}.')

def inside_list(ws):
    n = len(ws)
    return any(any(L[i:i + n] == ws for i in range(len(L) - n + 1)) for L in LIST_W)

SKIP = {'layout.json', 'inventory.json', 'cues.json'}
def kit_files(kd):
    for p in sorted(kd.rglob('*')):
        if p.is_file() and p.suffix in ('.md', '.json') and 'shared' not in p.parts and p.name not in SKIP:
            yield p
def lines_of(p):
    t = p.read_text(encoding='utf-8', errors='replace')
    if p.suffix == '.json':
        out = []
        def walk(o):
            if isinstance(o, dict):
                for v in o.values(): walk(v)
            elif isinstance(o, list):
                for v in o: walk(v)
            elif isinstance(o, str): out.append(o)
        walk(json.loads(t))
        return out
    return t.split('\n')

DATED = re.compile(r'(?:Dec 1, 2026[^"\n]{0,160}|And [0-9:]+ [AP]M MT[^"\n]{0,40}|[0-9]{1,2}:[0-9]{2} [AP]M MT[^"\n]{0,60}): "([^"\n]{8,})"')
bad = 0
for kd in drafts:
    name = kd.parts[-3] if len(kd.parts) >= 3 else str(kd)
    found = {}
    for p in kit_files(kd):
        for ln in lines_of(p):
            if 'Brandon' not in ln and 'is words' not in ln: continue
            for m in DATED.finditer(ln):
                found.setdefault(m.group(1), set()).add(str(p.relative_to(kd)))
    whole = [q for q in found if q in LIST]
    part = [q for q in found if q not in LIST and inside_list(words(q))]
    off = [q for q in found if q not in LIST and not inside_list(words(q))]
    print(f'\nA. {name}: {len(found)} different dated quotes of his; {len(whole)} are a listed quote whole, {len(part)} are an unbroken part of one, {len(off)} are not on the list.')
    for q in sorted(part, key=lambda q: sorted(found[q])[0]):
        print(f'   part of a listed quote, in {", ".join(sorted(found[q]))}: "{q}"')
    for q in off:
        bad += 1
        print(f'   NOT ON THE LIST, in {", ".join(sorted(found[q]))} ({len(words(q))} words; not printed)')

if msgs is None or not msgs.exists():
    print('\nB. Skipped: the file of his chat messages is not here. It is on the manager\'s machine only.')
else:
    raw = msgs.read_text(encoding='utf-8')
    chunks = [c.split('\n', 1)[1] if '\n' in c else '' for c in raw.split('\n## chunk ')[1:]]
    N = 6
    # names are not talk: the repos' addresses and the two projects' names stand in his messages and in the drafts alike
    NAMES = re.compile(r'https://github\.com/\S+|Swamp Temple Expedition|Desert Tomb Expedition')
    grams = set()
    for c in chunks:
        w = words(c)
        for i in range(len(w) - N + 1): grams.add(tuple(w[i:i + N]))
    print(f'\nB. His chat messages: {len(chunks)} messages, {len(grams)} different runs of {N} words.')
    for kd in drafts:
        name = kd.parts[-3] if len(kd.parts) >= 3 else str(kd)
        runs = on = 0; offs = []
        for p in kit_files(kd):
            for k, ln in enumerate(lines_of(p), 1):
                w = words(NAMES.sub(' . ', ln)); i = 0
                while i <= len(w) - N:
                    if tuple(w[i:i + N]) in grams:
                        j = i
                        while j + 1 <= len(w) - N and tuple(w[j + 1:j + 1 + N]) in grams: j += 1
                        run = w[i:j + N]; runs += 1
                        if inside_list(run): on += 1
                        else: offs.append((str(p.relative_to(kd)), k, len(run)))
                        i = j + N
                    else: i += 1
        print(f'   {name}: {runs} runs of {N} or more of his words in a row; {on} lie inside a listed quote; {len(offs)} do not.')
        for f, k, n in offs:
            bad += 1
            print(f'      OUTSIDE THE LIST: {f}, {"string" if f.endswith(".json") else "line"} {k}, {n} words (not printed)')
print(f'\nNot on the list, in all: {bad}')
