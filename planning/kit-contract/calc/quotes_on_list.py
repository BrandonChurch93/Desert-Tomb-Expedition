#!/usr/bin/env python3
"""The check behind the ruling on quotes (eighth round; widened in the ninth). Four questions, for both kits:

A. Is every sentence the kits give in quote marks as Brandon's, with its date, on the list of the contract
   (KIT-DESIGN.md, section 4), whole or as an unbroken part of a listed quote?
   Ninth round: his words of Dec 2, 2026 are quoted whole or not at all; the one part that may stand apart is named on the list.
B. Does any run of six or more of his words in a row stand in a kit outside the listed quotes?
   B needs the manager's own file of his chat messages, which is not in any repo. Without it B is skipped and says so.
   The repos' addresses and the two projects' names are left out of B: they are names, not talk.
C. Is every sentence given straight after the words "the manager's own words:" on the list of the manager's own words
   (KIT-DESIGN.md, section 4b), word for word? And does none of those sentences stand in quote marks without that mark?
D. Does every quote of Dec 2, 2026 that names him stand whole?

It prints counts and places. It never prints words of his that are not on the list.
Usage: quotes_on_list.py <KIT-DESIGN.md> <kit folder> [<kit folder> ...] [--messages <file>]
A kit folder is either <repo>/planning/kit-draft or the repo's root once the kit has moved there."""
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
a = text.index("## 4. Brandon's words"); b = text.index('\n## 4b.', a); c = text.index('\n## 5.', b)
LIST = re.findall(r'"([^"\n]{12,})"', text[a:b])
LIST_W = [words(q) for q in LIST]
OWN = re.findall(r'"([^"\n]{12,})"', text[b:c])
d2 = text.index('\nDec 2, 2026 (both projects', a)
DEC2 = re.findall(r'"([^"\n]{12,})"', text[d2:b])
APART = [q for q in DEC2 if any(q != o and q in o for o in DEC2)]      # the one part that may stand apart
DEC2_WHOLE = [q for q in DEC2 if q not in APART]
print(f'The list: {len(LIST)} quotes of his in section 4 of {design.name} ({len(DEC2_WHOLE)} of them of Dec 2, 2026, quoted whole or not at all; {len(APART)} part may stand apart); '
      f'{len(OWN)} sentences of the manager\'s own in section 4b.')

def inside_list(ws):
    n = len(ws)
    return any(any(L[i:i + n] == ws for i in range(len(L) - n + 1)) for L in LIST_W)

SKIP = {'layout.json', 'inventory.json', 'cues.json'}
def kit_name(kd):
    return kd.parts[-3] if kd.name == 'kit-draft' and len(kd.parts) >= 3 else kd.name
def kit_files(kd):
    if kd.name == 'kit-draft':
        roots = [kd]
    else:
        roots = [kd / 'AGENTS.md', kd / 'README.md', kd / 'kit', kd / 'config']
    for r in roots:
        ps = [r] if r.is_file() else sorted(r.rglob('*')) if r.is_dir() else []
        for p in ps:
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

# his words of Dec 2, 2026 are always given with their time, so the third pattern finds them; "the manager's call, Dec 2, 2026" is not an opening of his
INTRO = re.compile(r'(?:Dec 1, 2026[^"\n]{0,160}|And [0-9:]+ [AP]M MT[^"\n]{0,40}|[0-9]{1,2}:[0-9]{2} [AP]M MT[^"\n]{0,60}): $')
OWNMARK = "the manager's own words: "
HIS = ('Brandon', 'is words', 'our words', 'is message', 'our message', 'is answer', 'our answer')
def quotes_of(ln):
    """Every quoted stretch of a line, paired in order, with its kind: 'his' (dated and his), 'own' (marked as the manager's own) or None.
    A quote that follows another after a single space carries the same kind on: that is how a message of several paragraphs is printed."""
    ln = straight(ln)
    pos = [i for i, ch in enumerate(ln) if ch == '"']
    out = []; kind = None; prev_end = None
    for s, e in zip(pos[0::2], pos[1::2]):
        pre = ln[:s]
        if prev_end is not None and ln[prev_end + 1:s] == ' ' and kind in ('own', 'his'): k = kind
        elif pre.endswith(OWNMARK): k = 'own'
        elif INTRO.search(pre) and any(h in ln for h in HIS): k = 'his'
        else: k = None
        kind = k; prev_end = e
        out.append((k, ln[s + 1:e]))
    return out, len(pos) % 2

bad = 0
for kd in drafts:
    name = kit_name(kd)
    found = {}; own = {}; unmarked = {}; odd = []
    for p in kit_files(kd):
        rel = str(p.relative_to(kd))
        for n, ln in enumerate(lines_of(p), 1):
            qs, unbalanced = quotes_of(ln)
            if unbalanced and ('Brandon' in ln or OWNMARK in ln): odd.append((rel, n))
            for k, qt in qs:
                if k == 'his': found.setdefault(qt, set()).add(rel)
                elif k == 'own': own.setdefault(qt, set()).add(rel)
                elif qt in OWN: unmarked.setdefault(qt, set()).add(rel)
    whole = [q for q in found if q in LIST]
    part = [q for q in found if q not in LIST and inside_list(words(q))]
    off = [q for q in found if q not in LIST and not inside_list(words(q))]
    print(f'\nA. {name}: {len(found)} different dated quotes of his; {len(whole)} are a listed quote whole, {len(part)} are an unbroken part of one, {len(off)} are not on the list.')
    for q in sorted(part, key=lambda q: sorted(found[q])[0]):
        print(f'   part of a listed quote, in {", ".join(sorted(found[q]))}: "{q}"')
    for q in off:
        bad += 1
        print(f'   NOT ON THE LIST, in {", ".join(sorted(found[q]))} ({len(words(q))} words; not printed)')
    for rel, n in odd:
        bad += 1
        print(f'   QUOTE MARKS DO NOT PAIR in {rel}, {"string" if rel.endswith(".json") else "line"} {n}: the line cannot be checked')
    # C: the manager's own words
    own_off = [q for q in own if q not in OWN]
    print(f'C. {name}: {len(own)} different sentences marked as the manager\'s own words; {len(own) - len(own_off)} are on the list of section 4b word for word, {len(own_off)} are not. '
          f'{len(unmarked)} listed sentences stand in quote marks without the mark.')
    for q in own_off:
        bad += 1; print(f'   MARKED AS THE MANAGER\'S OWN BUT NOT ON THE LIST, in {", ".join(sorted(own[q]))}: "{q[:80]}"')
    for q in unmarked:
        bad += 1; print(f'   THE MANAGER\'S OWN WORDS WITHOUT THE MARK, in {", ".join(sorted(unmarked[q]))}: "{q[:80]}"')
    # D: his words of Dec 2 stand whole
    cut = []
    for q in found:
        if q in LIST: continue
        w = words(q)
        if any(w != words(o) and any(words(o)[i:i + len(w)] == w for i in range(len(words(o)) - len(w) + 1)) for o in DEC2_WHOLE): cut.append(q)
    uses = {q: sorted(found[q]) for q in found if q in DEC2}
    print(f'D. {name}: his words of Dec 2, 2026 are quoted in {len({f for fs in uses.values() for f in fs})} files; {len(cut)} quotes give only part of a paragraph.')
    for q in DEC2:
        print(f'   {"apart" if q in APART else "whole"}: {len(uses.get(q, []))} files: "{q[:60]}{"..." if len(q) > 60 else ""}"')
    for q in cut:
        bad += 1; print(f'   PART OF A PARAGRAPH OF DEC 2, in {", ".join(sorted(found[q]))}: "{q[:80]}"')

if msgs is None or not msgs.exists():
    print('\nB. Skipped: the file of his chat messages is not here. It is on the manager\'s machine only.')
else:
    raw = msgs.read_text(encoding='utf-8')
    chunks = [c.split('\n', 1)[1] if '\n' in c else '' for c in raw.split('\n## chunk ')[1:]]
    # the last chunk runs on into the sections of Dec 2: cut it there
    chunks = [c.split('\n## ')[0] for c in chunks]
    # his messages of Dec 2, 2026: the body of each section headed with the day and "written to the manager chat" or "written to the Partner chat", up to the manager's own sub-sections
    for sec in raw.split('\n## Dec 2, 2026')[1:]:
        head, _, body = sec.partition('\n')
        if 'written to the manager chat' in head or 'written to the Partner chat' in head: chunks.append(body.split('\n### ')[0].split('\n## ')[0])
    N = 6
    # names are not talk: the repos' addresses and the two projects' names stand in his messages and in the kits alike
    NAMES = re.compile(r'https://github\.com/\S+|Swamp Temple Expedition|Desert Tomb Expedition')
    grams = set()
    for c in chunks:
        w = words(c)
        for i in range(len(w) - N + 1): grams.add(tuple(w[i:i + N]))
    print(f'\nB. His chat messages: {len(chunks)} messages, {len(grams)} different runs of {N} words.')
    for kd in drafts:
        name = kit_name(kd)
        runs = on = 0; offs = []
        for p in kit_files(kd):
            for k, ln in enumerate(lines_of(p), 1):
              # a run never crosses a quote mark: his message of several paragraphs is printed as several quotes in a row
              for seg in straight(NAMES.sub(' . ', ln)).split('"'):
                w = words(seg); i = 0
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
