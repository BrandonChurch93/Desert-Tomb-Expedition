#!/usr/bin/env python3
"""Write addendum 004 (the card, second version, and the calls that came by mail) into both repos from one template
and name it at the end of each repo's kit/addenda/README.md.
It changes no config key and rewrites no kit file. Nothing is written unless every phrase it rests on is found exactly
once, every heading it names exists, and what it says of files that import bpy is what git shows at HEAD.
Usage: make_addendum_004.py "<clock time, e.g. 7:55 PM MT>" [--repos <folder that holds both clones>]"""
import sys, subprocess, re
from pathlib import Path

here = Path(__file__).resolve().parent
ws = here.parent.parent
now = sys.argv[1]
assert re.fullmatch(r"\d{1,2}:\d{2} (AM|PM) MT", now), now
root = Path(sys.argv[sys.argv.index('--repos') + 1]) if '--repos' in sys.argv else ws / 'repos'
REPOS = ['Swamp-Temple-Expedition', 'Desert-Tomb-Expedition']
MGR = 'https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230'
NAME = '004-the-card-second-version.md'
N001 = '001-hosting-pushes-opener.md'
N002 = '002-this-chat-first-cap-compilation.md'
N003 = '003-reading-after-a-compaction.md'
LINE3_START = "- `" + N003 + "`, from the manager, Dec 2, 2026, after the build started:"
LINE3_OLD = (LINE3_START + " what is read after a compaction, which is this file, Part A of 003, the paragraph under Never in `AGENTS.md` and the sections of "
             "`kit/PROGRESS.md` that 003 names, and what is read only when a step rests on it. The addenda are read whole when they arrive and at the start of a phase. "
             "It replaces one sentence of addendum 002, Part A, rule 8.")
LINE3_NEW = (LINE3_START + " its Part A, the first card, has given way to Part A of 004 and is no longer read after a compaction. Its Part B stands as 004 reads it: "
             "the addenda are read whole when they arrive and at the start of a phase, and the rest is read when a step rests on it. "
             "It replaces one sentence of addendum 002, Part A, rule 8.")
LINE4 = ("- `" + NAME + "`, from the manager, Dec 2, 2026, after the build started: the card again. Its Part A is what is read after a compaction now, "
         "as the next thing done and before any other step, in the place of Part A of 003. With it go this file, the paragraph under Never in `AGENTS.md` "
         "and the sections of `kit/PROGRESS.md` that 004 names. It also mends Part B of 003, says what may be removed to make room on the lead's disk, "
         "and keeps the calls that came by mail that evening: mail to the manager, Blender scripts and `main`, content credentials, who asks Brandon, "
         "scoring until the comparison pictures exist, the licences of what ships, and details of an account.")
CARD = ["Status", "Clock", "Phases", "Units", "Notes from Brandon", "Blocked turns", "Open items", "Review items not done", "For Brandon to decide",
        "Running jobs", "Running agents", "Last report block"]
SECTIONS = CARD + ["Session log", "Sound", "Calls by the manager"]
AGENTS_HEADS = ["The manager", "Blocked turns", "Memory", "Waits", "Stop conditions", "Showing the work", "Supporting agents", "Git", "Sound", "Assets", "Never"]
# rules of addendum 002 that this file names, by the words each begins with
R002 = ["5. The build works in a fresh clone of `repo.branch`, in a new folder.", "6. The picture targets are the files that `keys` names",
        "1. No file is attached to a message from where it lies.", "2. The file in its place is the record",
        "4. Before each commit the lead reads the list of the files in it.", "5. The check of the approved pictures stays first in every task"]
PARTS = {N001: ["## Part A ·", "## Part B ·"], N002: ["## Part A ·", "## Part B ·", "## Part C ·", "## Part D ·"],
         N003: ["## Part A · The card", "## Part B · The rest of the call"]}
# what git must show of files that import bpy on HEAD, outside kit/ and planning/ (the merge that brought them, and their folder)
BPY = {'Swamp-Temple-Expedition': None,
       'Desert-Tomb-Expedition': ('0dd577b', 'pipeline/blender/test/', ['bake_fire.py', 'beauty.py', 'build_hall.py', 'position_bake.py'])}

def git(repo, *a, ok=(0,)):
    r = subprocess.run(['git', '-C', str(repo), *a], capture_output=True, text=True)
    assert r.returncode in ok, f'git {" ".join(a)} in {repo.name}: {r.stderr.strip()[:300]}'
    return r.stdout

def one_line(path, phrase, start=False):
    lines = path.read_text().split('\n')
    hits = [i for i, l in enumerate(lines, 1) if (l.startswith(phrase) if start else phrase in l)]
    assert len(hits) == 1, f'{path}: {phrase!r} found {len(hits)} times'
    return hits[0]

tpl = (here / 'template_004.md').read_text()
for name in REPOS:
    repo = root / name
    head = git(repo, 'rev-parse', '--short', 'HEAD').strip()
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
    t002 = (kit / 'addenda' / N002).read_text().split('\n')
    for r in R002:
        assert sum(1 for l in t002 if l.startswith(r)) == 1, f'{name}: {N002} {r}'
    assert t002[one_line(kit / 'addenda' / N002, R002[0], start=True) - 1].rstrip().endswith('the manager is told in one line before anything is removed.'), f'{name}: the last sentence of 002, Part A, rule 5'
    for f in ('status.md', 'quality-bar.md'):
        assert (kit / 'shared' / f).is_file(), f
    assert len([p for p in (kit / 'shared').iterdir() if p.is_file()]) == 6, 'kit/shared/ does not hold six files'
    never = '\n'.join(ag).split('\n## Never\n', 1)[1].split('\n## ')[0].strip().split('\n')
    assert len(never) == 1 and never[0].startswith('See `kit/shared/quality-bar.md`, Never.'), f'{name}: Never in AGENTS.md is not one paragraph'
    qb = (kit / '07-QUALITY-BAR.md').read_text().split('\n')
    assert qb.count('## The critics') == 1 and qb.count('### Until the sets exist') == 1, f'{name}: kit/07-QUALITY-BAR.md headings'
    assert sum(1 for l in (kit / '00-README.md').read_text().split('\n') if l.startswith('#') and 'Which file wins' in l) == 1, f'{name}: Which file wins'
    bo = (kit / '08-BUILD-ORDER.md').read_text().split('\n')
    assert bo.count('## Before Phase 0, in every task') == 1
    for phrase in ("`kit/sheets/<unit>.md`",):
        assert any(phrase in l for l in ag), f'{name}: AGENTS.md does not name {phrase}'
    assert git(repo, 'check-ignore', 'out/work/x', ok=(0, 1)).strip() == 'out/work/x', f'{name}: out/work/ is not ignored by git'
    assert not any((repo / f).exists() for f in ('LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING')), f'{name}: a licence file exists'
    # files on HEAD that import bpy, outside kit/ and planning/
    got = sorted(l.split(':', 1)[1] for l in git(repo, 'grep', '-l', '-I', '-E', r'^\s*(import bpy|from bpy)', 'HEAD', '--', '.', ':!kit', ':!planning', ok=(0, 1)).split('\n') if l)
    if BPY[name] is None:
        assert got == [], f'{name}: files that import bpy on HEAD: {got}'
        bpy_now = f'At commit {head} no file on `main` imports `bpy` (MEASURED by the manager, with `git grep`, outside `kit/` and `planning/`).'
    else:
        merge, folder, files = BPY[name]
        assert got == [folder + f for f in files], f'{name}: files that import bpy on HEAD: {got}'
        assert subprocess.run(['git', '-C', str(repo), 'merge-base', '--is-ancestor', merge, 'HEAD']).returncode == 0, f'{name}: {merge} is not in HEAD'
        names = ', '.join('`' + f + '`' for f in files[:-1]) + ' and `' + files[-1] + '`'
        bpy_now = (f'At commit {head} four such files are on `main` (MEASURED by the manager, with `git grep`): {names}, under `{folder}`. '
                   f'They came with the merge `{merge}`, before this ruling reached the chat. They stay as they are, and nothing of the history is rewritten.')
    a003 = kit / 'addenda' / N003
    t003 = a003.read_text().split('\n')
    a_first = one_line(a003, '## Part A · The card', start=True)
    b_first = one_line(a003, '## Part B · The rest of the call', start=True)
    a_last = max(i for i in range(a_first, b_first) if t003[i - 1].strip())
    fill = {'now': now, 'mgr': MGR, 'commit': head, 'bpy_now': bpy_now,
            'l_a_first': str(a_first), 'l_a_last': str(a_last),
            'l_003_intro': str(one_line(a003, 'After a compaction the lead reads Part A of this file and no more of it.', start=True)),
            'l_003_r4': str(one_line(a003, 'Rule 4. Whole readings.', start=True)),
            'l_003_r5': str(one_line(a003, 'Rule 5. A turn that begins with the memory uncut', start=True)),
            'l_003_r6': str(one_line(a003, 'Rule 6. The reading is kept small.', start=True)),
            'l_003_r7': str(one_line(a003, 'Rule 7. The first line under "Status"', start=True)),
            'l_003_r9': str(one_line(a003, 'Rule 9. Once, with a status', start=True)),
            'l_memory': str(one_line(repo / 'AGENTS.md', '- At the start of every task and after every compaction, read from disk:', start=True)),
            'l_task1': str(one_line(kit / '08-BUILD-ORDER.md', '1. Fetch and merge the build branch. Read `AGENTS.md`, `kit/00-README.md`, `kit/PROGRESS.md`, `kit/addenda/` and `kit/shared/`.', start=True)),
            'l_task2': str(one_line(kit / '08-BUILD-ORDER.md', '4. Deliver the opening status.', start=True)),
            'l_stop1': str(one_line(repo / 'AGENTS.md', '1. The approved pictures are missing or changed. Check first in every task:', start=True)),
            'l_tomgr': str(one_line(repo / 'AGENTS.md', "If you are able to send a message to another chat, send the same line to the manager's chat as well.")),
            'l_002_r5': str(one_line(kit / 'addenda' / N002, R002[0], start=True)),
            'l_ag_recipe': str(one_line(repo / 'AGENTS.md', '- Every generated or built asset has its recipe committed beside it', start=True)),
            'l_ag_rebuild': str(one_line(repo / 'AGENTS.md', '- Nothing ships that a script cannot rebuild.', start=True)),
            'l_06_recipe': str(one_line(kit / '06-ASSETS.md', 'The script is the recipe.')),
            'l_06_table': str(one_line(kit / '06-ASSETS.md', '| Code, configs, `world/`, `sound/`, pipeline scripts, recipes, prompts', start=True)),
            'l_09_clean': str(one_line(kit / '09-QA-GAUNTLET.md', 'Build from a clean clone and run the planned checks.', start=True)),
            'l_lic': str(one_line(kit / '06-ASSETS.md', '- Code: packages from npm under MIT, Apache 2.0, BSD or ISC licences.', start=True)),
            'l_font': str(one_line(kit / '06-ASSETS.md', 'Fonts under the SIL Open Font License, served from the site itself'))}
    assert int(fill['l_task1']) < int(fill['l_task2']) < int(fill['l_task1']) + 6, 'the steps of Before Phase 0 are not where they were'
    assert '`npm run clock -- --start`' in bo[int(fill['l_task1']) - 1], 'the clock flag is not in step 1'
    h_assets, h_never = ag.index('## Assets') + 1, ag.index('## Never') + 1
    assert h_assets < int(fill['l_ag_recipe']) < int(fill['l_ag_rebuild']) < h_never, 'the two lines on recipes are not under Assets'
    assert '"Wake-up" line under Status' in '\n'.join(ag) and any(l.startswith('- Wake-up:') or l.startswith('Wake-up:') or 'Wake-up:' in l for l in prog), f'{name}: the Wake-up line'
    t = tpl
    for k, v in fill.items():
        assert t.count('[[' + k + ']]') == 1, k
        t = t.replace('[[' + k + ']]', v)
    assert '[[' not in t, t[t.index('[['):t.index('[[') + 40]
    # every "rule N" that this file says of itself exists in it, once
    own = [int(n) for n in re.findall(r'(?m)^Rule (\d+)\. ', t)]
    assert own == list(range(1, 19)), own
    out = kit / 'addenda'
    (out / NAME).write_text(t)
    rd = (out / 'README.md').read_text()
    if LINE4 not in rd:
        last = rd.rstrip('\n').split('\n')[-1]
        assert last == LINE3_OLD, 'the list at the end of the addenda README does not end with the line for 003 as it was written'
        (out / 'README.md').write_text(rd.rstrip('\n')[:-len(LINE3_OLD)] + LINE3_NEW + '\n' + LINE4 + '\n')
    else:
        assert LINE3_NEW in rd and LINE3_OLD not in rd, 'the line for 003 in the addenda README'
    assert not git(repo, 'ls-files', 'kit/sheets').strip() or all(f.endswith('.md') for f in git(repo, 'ls-files', 'kit/sheets').split()), f'{name}: kit/sheets holds something that is no text file'
    # the pictures under planning/ that rule 4 keeps shut exist, so the sentence is about something
    assert any(f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')) for f in git(repo, 'ls-files', 'planning').split('\n')), f'{name}: no picture under planning/'
    part_a = t.split('## Part B')[0].split('## Part A')[1]
    ptext = '\n'.join(prog)
    secs = {('## ' + p).split('\n', 1)[0][3:]: len(('## ' + p).encode()) for p in re.split(r'(?m)^## ', ptext)[1:]}
    print(f"{name}: kit read at {head}; addendum {len(t.split())} words, {len(t.encode())} bytes; Part A {len(part_a.encode())} bytes; "
          f"the card's sections of PROGRESS {sum(secs[c] for c in CARD):,} of {len(ptext.encode()):,} bytes; "
          f"lines 003: {fill['l_a_first']}-{fill['l_a_last']}, {fill['l_003_intro']}, {fill['l_003_r4']}, {fill['l_003_r5']}, {fill['l_003_r6']}, {fill['l_003_r7']}, {fill['l_003_r9']}; "
          f"AGENTS {fill['l_memory']}, {fill['l_stop1']}, {fill['l_tomgr']}, {fill['l_ag_recipe']}, {fill['l_ag_rebuild']}; BUILD-ORDER {fill['l_task1']}, {fill['l_task2']}; "
          f"ASSETS {fill['l_lic']}, {fill['l_font']}, {fill['l_06_recipe']}, {fill['l_06_table']}; QA {fill['l_09_clean']}; 002 {fill['l_002_r5']}; "
          f"bpy on HEAD: {len(got)}; written to {out / NAME}")
