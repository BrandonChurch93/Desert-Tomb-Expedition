#!/usr/bin/env python3
"""Write addendum 003 (what is read after a compaction) into both repos from one template and name it at the end of each repo's kit/addenda/README.md.
It changes no config key and rewrites no kit file. Nothing is written unless every phrase it rests on is found exactly once and every heading it names exists.
Usage: make_addendum_003.py "<clock time, e.g. 7:05 PM MT>" "<time of the MANAGER: mail, e.g. 6:51 PM MT>" [--repos <folder that holds both clones>]"""
import sys, subprocess, re
from pathlib import Path

here = Path(__file__).resolve().parent
ws = here.parent.parent
now, mailed = sys.argv[1], sys.argv[2]
for t in (now, mailed):
    assert re.fullmatch(r"\d{1,2}:\d{2} (AM|PM) MT", t), t
root = Path(sys.argv[sys.argv.index('--repos') + 1]) if '--repos' in sys.argv else ws / 'repos'
REPOS = ['Swamp-Temple-Expedition', 'Desert-Tomb-Expedition']
MGR = 'https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230'
NAME = '003-reading-after-a-compaction.md'
N002 = '002-this-chat-first-cap-compilation.md'
LINE2_START = "- `" + N002 + "`, from the manager, Dec 2, 2026, after the build started:"
LINE3 = ("- `" + NAME + "`, from the manager, Dec 2, 2026, after the build started: what is read after a compaction, which is this file, Part A of 003, "
         "the paragraph under Never in `AGENTS.md` and the sections of `kit/PROGRESS.md` that 003 names, and what is read only when a step rests on it. "
         "The addenda are read whole when they arrive and at the start of a phase. It replaces one sentence of addendum 002, Part A, rule 8.")
CARD = ["Status", "Clock", "Phases", "Units", "Notes from Brandon", "Open items", "Review items not done", "For Brandon to decide",
        "Running jobs", "Running agents", "Last report block"]
SECTIONS = CARD + ["Session log", "Sound", "Calls by the manager"]
AGENTS_HEADS = ["Memory", "Sound", "Git", "Supporting agents", "Showing the work", "Stop conditions", "Never"]
PARTS = {'001-hosting-pushes-opener.md': ["## Part A ·", "## Part B ·"], N002: ["## Part A ·", "## Part B ·", "## Part C ·", "## Part D ·"]}

def one_line(path, phrase):
    hits = [i for i, l in enumerate(path.read_text().split('\n'), 1) if phrase in l]
    assert len(hits) == 1, f'{path}: {phrase!r} found {len(hits)} times'
    return hits[0]

tpl = (here / 'template_003.md').read_text()
for name in REPOS:
    repo = root / name
    head = subprocess.run(['git', '-C', str(repo), 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
    kit = repo / 'kit'
    prog = (kit / 'PROGRESS.md').read_text().split('\n')
    for s in SECTIONS:
        assert prog.count('## ' + s) == 1, f'{name}: section {s!r} of kit/PROGRESS.md'
    ag = (repo / 'AGENTS.md').read_text().split('\n')
    for h in AGENTS_HEADS:
        assert ag.count('## ' + h) == 1, f'{name}: heading {h!r} of AGENTS.md'
    for f, heads in PARTS.items():
        text = (kit / 'addenda' / f).read_text().split('\n')
        for h in heads:
            assert sum(1 for l in text if l.startswith(h)) == 1, f'{name}: {f} {h}'
    for f in ('status.md', 'quality-bar.md'):
        assert (kit / 'shared' / f).is_file(), f
    assert len([p for p in (kit / 'shared').iterdir() if p.is_file()]) == 6, 'kit/shared/ does not hold six files'
    never = '\n'.join(ag).split('\n## Never\n', 1)[1].split('\n## ')[0].strip().split('\n')
    assert len(never) == 1 and never[0].startswith('See `kit/shared/quality-bar.md`, Never.'), f'{name}: Never in AGENTS.md is not one paragraph'
    ptext = '\n'.join(prog)
    secs = {('## ' + p).split('\n', 1)[0][3:]: len(('## ' + p).encode()) for p in re.split(r'(?m)^## ', ptext)[1:]}
    card_bytes = sum(secs[c] for c in CARD)
    for h in ('Which file wins',):
        assert sum(1 for l in (kit / '00-README.md').read_text().split('\n') if l.startswith('#') and h in l) == 1, f'{name}: {h}'
    assert sum(1 for l in (kit / '08-BUILD-ORDER.md').read_text().split('\n') if l == '## Before Phase 0, in every task') == 1
    fill = {'now': now, 'mailed': mailed, 'mgr': MGR, 'commit': head,
            'card_bytes': f'{card_bytes:,}', 'prog_bytes': f'{len(ptext.encode()):,}',
            'l_task': str(one_line(kit / '08-BUILD-ORDER.md', 'Read `AGENTS.md`, `kit/00-README.md`, `kit/PROGRESS.md`, `kit/addenda/` and `kit/shared/`.')),
            'l_rule8': str(one_line(kit / 'addenda' / N002, 'After every compaction, `kit/PROGRESS.md`, every addendum and the shared rules are read again from disk, whole.')),
            'l_memory': str(one_line(repo / 'AGENTS.md', '- At the start of every task and after every compaction, read from disk:')),
            'l_progress': str(one_line(kit / 'PROGRESS.md', 'Read it at the start of every task and after every compaction.')),
            'l_readme': str(one_line(kit / 'addenda' / 'README.md', 'The Builder reads all of them every task, compaction and phase'))}
    t = tpl
    for k, v in fill.items():
        assert '[[' + k + ']]' in t, k
        t = t.replace('[[' + k + ']]', v)
    assert '[[' not in t, t[t.index('[['):t.index('[[') + 40]
    out = kit / 'addenda'
    (out / NAME).write_text(t)
    rd = (out / 'README.md').read_text()
    if LINE3 not in rd:
        last = rd.rstrip('\n').split('\n')[-1]
        assert last.startswith(LINE2_START), 'the list at the end of the addenda README does not end with the line for 002'
        (out / 'README.md').write_text(rd.rstrip('\n') + '\n' + LINE3 + '\n')
    print(f"{name}: kit read at {head}; addendum {len(t.split())} words, {len(t.encode())} bytes; Part A {len(t.split('## Part B')[0].split('## Part A')[1].encode())} bytes; lines {fill['l_rule8']}, {fill['l_memory']}, {fill['l_progress']}, {fill['l_readme']}; written to {out / NAME}")
