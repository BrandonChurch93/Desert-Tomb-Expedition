#!/usr/bin/env python3
"""Write addendum 007 (the card, third version; figures; one cue row) into both repos from one template, one file of
its own parts for each project and the step lines of rule 5 (step_lines_007.md), and name it at the end of each repo's
kit/addenda/README.md. In the same step it changes the description of one cue in sound/cues.json and in its copy in
planning/, appends one sentence to the cue file's "changed" key, and nothing else: no config key and no kit file.
Nothing is written unless every line it points at is found exactly once by the words it begins with, every heading,
part, rule, config key and file it names exists, and the cue file changed in the one cue and the one key only.
Usage: make_addendum_007.py "<clock time, e.g. 3:40 AM MT>" [--repos <folder that holds both clones>] [--dry]
--dry writes nothing into a repo; the addendum and the cue file go to tmp_hist/007_dry_<Repo>/ instead."""
import sys, subprocess, re, json, hashlib
from pathlib import Path

here = Path(__file__).resolve().parent
ws = here.parent.parent
now = sys.argv[1]
assert re.fullmatch(r"\d{1,2}:\d{2} (AM|PM) MT", now), now
root = Path(sys.argv[sys.argv.index('--repos') + 1]) if '--repos' in sys.argv else ws / 'repos'
DRY = '--dry' in sys.argv
REPOS = ['Swamp-Temple-Expedition', 'Desert-Tomb-Expedition']
PROJECT = {'Swamp-Temple-Expedition': 'Swamp Temple Expedition', 'Desert-Tomb-Expedition': 'Desert Tomb Expedition'}
MGR = 'https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230'
NAME = '007-the-card-third-version-figures-cue-row.md'
N001 = 'kit/addenda/001-hosting-pushes-opener.md'
N002 = 'kit/addenda/002-this-chat-first-cap-compilation.md'
N004 = 'kit/addenda/004-the-card-second-version.md'
N005 = 'kit/addenda/005-calls-of-the-night-sound-test-parts.md'
N006 = 'kit/addenda/006-a-status-and-its-turn-cue-list.md'
LINE6_START = "- `006-a-status-and-its-turn-cue-list.md`, from the manager, Dec 3, 2026, after the build started:"
LINE7 = ("- `" + NAME + "`, from the manager, Dec 3, 2026, after the build started: the card, third version. Its Part A is what is read after a compaction now, "
         "as the next thing done and before any other step, in the place of Part A of 004: a smaller reading with a cap on everything it reads, and short binding lines "
         "for the five everyday kinds of step. This file is no longer part of that reading. Its Part B is this project's own, on figures and the human base. "
         "Its Part C changes the words of one cue in `sound/cues.json` and its copy in `planning/`, and no config key or kit file.")

# placeholder -> (file, the words its one line begins with)
LINES = {
    'l_004_a_first': (N004, '## Part A · The card'),
    'l_004_b_first': (N004, '## Part B · The rest of the call, mended'),
    'l_004_r5': (N004, 'Rule 5. Whole readings'),
    'l_004_r8': (N004, 'Rule 8. So that the card is met.'),
    'l_004_r9': (N004, 'Rule 9. The first line under "Status"'),
    'l_004_r14': (N004, 'Rule 14. Content credentials'),
    'l_005_r1': (N005, "Rule 1. The lead's notes are read after every compaction"),
    'l_005_r2': (N005, 'Rule 2. Rule 1 of addendum 004 is counted so.'),
    'l_006_card': (N006, 'This file is read whole when it arrives and with the whole readings of a phase.'),
    'l_006_r9': (N006, 'Rule 9. What this addendum adds to the list'),
    'l_memory': ('AGENTS.md', '- At the start of every task and after every compaction, read from disk:'),
    'l_bo_1': ('kit/08-BUILD-ORDER.md', '1. Fetch and merge the build branch.'),
    'l_bo_3': ('kit/08-BUILD-ORDER.md', '3. Carry on from the state in `kit/PROGRESS.md`'),
    'l_hero_planned': ('kit/03-METHOD.md', '- Planned: sculpted by Blender script from their sheets.'),
    'l_hero_test': ('kit/03-METHOD.md', '- Verification test (the early test, Phase 3): one hero thing in the look-sample unit:'),
    'l_hero_fallback': ('kit/03-METHOD.md', '- Named fallback: the script route stands, with tighter framing'),
}
OWN_LINES = {
    'Desert-Tomb-Expedition': {'l_006_r16': (N006, 'Rule 16. The first bay (rule 58 of addendum 005).')},
    'Swamp-Temple-Expedition': {},
}
# words that must stand in the line a placeholder points at (so that the rule speaks of the right thing)
MUST = {'l_004_r8': 'this sentence has to stand in it', 'l_004_r9': 'names this addendum and its Part A',
        'l_004_r14': 'Whether the version in force until then has the line is UNKNOWN',
        'l_005_r1': 'kept to what the steps in hand need', 'l_005_r2': 'A slip is logged only for a step made with the summary in hand',
        'l_hero_test': 'in a close still at the film tier beside its sheet', 'l_006_card': 'Part A of addendum 004 stays what is read after a compaction',
        'l_006_r9': 'Its prompts are written after addendum 007', 'l_memory': 'every file in `kit/addenda/`',
        'l_bo_1': 'Read `AGENTS.md`', 'l_bo_3': 'after a compaction', 'l_hero_planned': 'proportions measured on the sheet by code',
        'l_hero_fallback': 'seen from further off', 'l_006_r16': ''}
# headings that the file names: (file, the words the heading begins with, after its marks)
P = 'kit/PROGRESS.md'
HEADS = [(P, h) for h in ('Status', 'Notes from Brandon', 'Blocked turns', 'Open items', 'Review items not done', 'For Brandon to decide', 'Running jobs',
                           'Running agents', 'Last report block', 'Latest pictures', 'Session log', 'Clock', 'Phases', 'Units', 'Calls by the manager', 'Sound')] + \
        [('AGENTS.md', h) for h in ('Blocked turns', 'Waits', 'Stop conditions', 'Never', 'Sound', 'Memory', 'Showing the work', 'Supporting agents', 'Git')] + \
        [('kit/00-README.md', 'Which file wins'), ('kit/03-METHOD.md', 'Hero things'), ('kit/06-ASSETS.md', 'Third-party files'),
         (N001, 'Part A · '), (N002, 'Part A · '), (N002, 'Part B · '), (N002, 'Part C · '), (N002, 'Part D · '),
         (N005, 'Part B · '), (N005, 'Part E · '), (N005, 'Part F · '), (N005, 'Part G · '), (N005, 'Part H · '), (N005, 'Part I · '), (N005, 'Part J · '),
         (N006, 'Part B · ')]
# rules of the other addenda that the file names: (file, the words the rule begins with)
RULES = [(N004, 'Rule ' + n + '. ') for n in ('4', '5', '7', '8', '9', '10', '13', '14', '15', '16', '18')] + \
        [(N005, 'Rule ' + n + '. ') for n in ('1', '2', '13', '22', '35', '54', '56', '58', '60')] + \
        [(N006, 'Rule ' + n + '. ') for n in ('1', '2', '3', '4', '5', '6', '8', '9')]
# words given in double quotes as another file's own: each must stand, character for character, in one of the files named
A = 'AGENTS.md'
QUOTES = [
    ((A,), 'a grid, cells, numbered squares, rulers or lines'), ((A,), 'Merge, never rebase.'), ((A,), 'as a file of its own'),
    ((A,), 'at an address by itself'), ((A,), 'and no other agent makes a paid call'), ((A,), 'never trust its report'),
    ((A,), 'never draw a grid, cells, numbered squares, rulers or lines across a picture or a render, and never open one that has them. '
           'Measure from `world/layout.json` and from the scene by code. Compare pictures side by side, unmarked.'),
    ((A,), 'A second question waits for the next status'),
    ((N005,), 'by its pictures, never by its hash'), ((N006,), 'no step follows it'),
    ((N006,), "No hash, path, branch, helper's name or count of files stands outside the Links line."),
    ((N002,), 'No file is attached to a message from where it lies. It is copied into a folder that git ignores, under `out/work/`, and the copy is attached. '
              'That holds for every kind of file and for every message: to Brandon, to the manager, to a helper, and from a helper back.'),
    ((N004,), 'as your first step save this brief word for word to a file that git ignores (under `out/work/`), and read that file again, whole, after your memory is cut.'),
    (('kit/03-METHOD.md',), 'built from proportions measured on the sheet by code'), (('kit/03-METHOD.md',), 'sculpted by Blender script'),
]
# words in double quotes that are names (a heading, a line of the status, a label) or come from outside the repo
NAMES = {'In every brief', 'Latest pictures', 'Open items', 'What landed', 'Phases remaining', 'Wake-up', 'Sound', 'Calls by the manager', 'Last updated July 8, 2025',
         'there is no limitation on what you can do with this combined output', 'script'}
OWN_COUNT = {'Desert-Tomb-Expedition': None, 'Swamp-Temple-Expedition': None}  # read from the own file: its line "=== rules N"
# the one cue whose words change: id, the words before, the words after, the sentence for "changed"
CUE = {
    'Swamp-Temple-Expedition': ('M19', 'The slab lifts and water sluices through the gap.',
                                'The slab sinks into the floor, and water sluices over its top once it is under the surface.',
                                "The words of M19 were changed to follow the layout: the far door is a slab that sinks into the floor "
                                "(the manager's call of December 2, 2026, 10:26 PM MT). No name, count, length or credit changed."),
    'Desert-Tomb-Expedition': ('U04', 'Weight and dark close in. The spiked ceiling, and the rising sand in the escape.',
                               'Stone grinds down and stops with one deep thud, and dry sand pours in until every sound is buried. '
                               'The spiked ceiling, and the rising sand in the escape.',
                               "The words of U04 were changed so that they name the things that sound (stone and sand). No name, count, length or credit changed."),
}
TESTS_FILE = here / 'tests_007.json'
TESTS = json.loads(TESTS_FILE.read_text(encoding='utf-8')) if TESTS_FILE.is_file() else None
assert TESTS or DRY or '--repos' in sys.argv, 'tests_007.json is missing: measure on a copy first, then write it'
STEP = (here / 'step_lines_007.md').read_text(encoding='utf-8').strip('\n')


def git(repo, *a, ok=(0,)):
    r = subprocess.run(['git', '-C', str(repo), *a], capture_output=True, text=True)
    assert r.returncode in ok, f'git {" ".join(a)} in {repo.name}: {r.stderr.strip()[:300]}'
    return r.stdout


def one_line(path, phrase):
    lines = path.read_text().split('\n')
    hits = [i for i, l in enumerate(lines, 1) if l.startswith(phrase)]
    assert len(hits) == 1, f'{path}: {phrase!r} found {len(hits)} times'
    return hits[0], lines[hits[0] - 1]


def has_key(cfg, dotted):
    cur = cfg
    for k in dotted.split('.'):
        if not isinstance(cur, dict) or k not in cur:
            return False
        cur = cur[k]
    return True


tpl = (here / 'template_007.md').read_text()
for name in REPOS:
    repo = root / name
    assert not git(repo, 'status', '--porcelain').strip(), f'{name}: the tree is not clean'
    head = git(repo, 'rev-parse', '--short', 'HEAD').strip()
    cfg = json.loads((repo / 'config' / 'showcase.json').read_text(encoding='utf-8'))
    project = PROJECT[name]
    assert cfg['name'] == project, cfg.get('name')

    # ---- the data: one cue's words and the "changed" key, in the cue file and its copy
    cid, old, new, sentence = CUE[name]
    cue_path = repo / 'sound' / 'cues.json'
    copy_path = repo / 'planning' / f'{project} - Sound Cues.json'
    raw = cue_path.read_bytes()
    assert raw == copy_path.read_bytes(), f'{name}: sound/cues.json and its copy in planning/ differ before the edit'
    cj = json.loads(raw.decode('utf-8'))
    assert json.dumps(cj, indent=1, ensure_ascii=False).encode('utf-8') == raw, f'{name}: the cue file is not in the form this tool writes'
    before = json.loads(raw.decode('utf-8'))
    hits = [c for c in cj['cues'] if c['id'] == cid]
    assert len(hits) == 1 and hits[0]['description'] == old, (name, cid, hits and hits[0]['description'])
    hits[0]['description'] = new
    added = f" December 3, 2026, {now}: addendum 007. {sentence}"
    assert isinstance(cj['changed'], str) and cj['changed'] == cj['changed'].rstrip() and 'addendum 007' not in cj['changed']
    cj['changed'] = cj['changed'] + added
    # nothing else moved
    assert [k for k in cj] == [k for k in before]
    for k in cj:
        if k == 'cues':
            assert len(cj['cues']) == len(before['cues'])
            for a, b in zip(cj['cues'], before['cues']):
                if a['id'] == cid:
                    assert {x for x in a if a[x] != b[x]} == {'description'} and list(a) == list(b)
                else:
                    assert a == b, a['id']
        elif k == 'changed':
            assert cj[k] == before[k] + added
        else:
            assert cj[k] == before[k], k
    new_raw = json.dumps(cj, indent=1, ensure_ascii=False).encode('utf-8')
    assert not new_raw.endswith(b'\n')
    assert sum(1 for c in cj['cues'] if old in c['description']) == 0
    # the ledger: what the addendum says of the cue's take
    lp = repo / 'audio' / 'LEDGER.csv'
    ledger_rows = [l for l in lp.read_text().split('\n')[1:] if l.strip()] if lp.is_file() else []
    bought = sum(1 for l in ledger_rows if cid in l.split(','))
    assert bought == {'Desert-Tomb-Expedition': 1, 'Swamp-Temple-Expedition': 0}[name], f'{name}: {cid} has {bought} rows in the ledger'
    assert cfg['elevenlabs']['soundTest']['approvedWords'].startswith('Not approved yet'), name
    assert cfg['method']['heroMeshes'] == 'script', name
    assert not (repo / 'CREDITS.md').exists(), f'{name}: CREDITS.md is on main now: the sentence of Part B on it no longer holds'

    # ---- the text
    lines_of = dict(LINES)
    lines_of.update(OWN_LINES[name])
    fill = {'now': now, 'mgr': MGR, 'commit': head, 'name': NAME}
    for k, (f, phrase) in lines_of.items():
        num, text = one_line(repo / f, phrase)
        assert MUST.get(k, '') in text, f'{name}: {f} line {num} does not hold {MUST[k]!r}'
        fill[k] = str(num)
    # Part A of 004 ends on the last line with words before its Part B
    l4 = (repo / N004).read_text().split('\n')
    j = int(fill.pop('l_004_b_first')) - 1
    while not l4[j - 1].strip():
        j -= 1
    fill['l_004_a_last'] = str(j)
    for f, h in HEADS:
        ls = (repo / f).read_text().split('\n')
        assert sum(1 for l in ls if re.match(r'^#+ ' + re.escape(h), l)) == 1, f'{name}: heading {h!r} of {f}'
    # ---- what the Why says of the readings, measured in this repo as it stands
    def section(f, h):
        s = (repo / f).read_text()
        ms = list(re.finditer(r'(?m)^(#+) (.*)$', s))
        hit = [k for k, m in enumerate(ms) if m.group(2).startswith(h)]
        assert len(hit) == 1, f'{name}: heading {h!r} of {f} found {len(hit)} times'
        k = hit[0]
        end = next((n.start() for n in ms[k + 1:] if len(n.group(1)) <= len(ms[k].group(1))), len(s))
        return s[ms[k].start():end]
    r2 = sum(len(section(P, h).encode()) for h in ('Status', 'Notes from Brandon', 'Blocked turns', 'Open items', 'Review items not done',
                                                    'For Brandon to decide', 'Running jobs', 'Running agents', 'Last report block'))
    log_lines = [l for l in section(P, 'Session log').split('\n') if l.strip()]
    r2 += min(len('\n'.join(log_lines[-15:]).encode()), 4000)
    sound = len(section(P, 'Sound').encode())
    paid = sound + len(section('AGENTS.md', 'Sound').encode()) + len(section(N001, 'Part B · ').encode()) + len(section(N006, 'Part B · ').encode()) + \
        sum(len(section(N002, 'Part ' + x + ' · ').encode()) for x in 'BC') + sum(len(section(N005, 'Part ' + x + ' · ').encode()) for x in 'EFGHI')
    if r2 > 22000:
        print(f'{name}: NOTE: what rule 2 reads in kit/PROGRESS.md is {r2} bytes: with 2,000 bytes of notes it passes the cap of rule 3, and the lead trims on arrival')
    fill['r2_kb'], fill['paid_kb'], fill['sound_kb'] = f'{r2 / 1000:.1f}', f'{paid / 1000:.1f}', f'{sound / 1000:.1f}'
    measured = (r2, paid, sound)
    # the line of rule 5 that is new with this file, by its number
    twoq = [l.split('. ')[0] for l in STEP.split('\n') if re.match(r'^\d+\. Where two questions are open', l)]
    assert len(twoq) == 1, twoq
    fill['l_twoq'] = twoq[0]
    aside = re.findall(r'\(line (\d+) aside\)', STEP)
    assert aside == [twoq[0]], ('the line that names the two-questions line', aside, twoq)
    for f, start in RULES:
        assert sum(1 for l in (repo / f).read_text().split('\n') if l.startswith(start)) == 1, f'{name}: {f} rule {start!r}'
    # the sentence of rule 8 of 004, which rule 8 here replaces, stands in 004 as this tool thinks it does
    assert '`After a compaction, before any other step, read Part A of kit/addenda/004-the-card-second-version.md from disk.`' in l4, name
    assert cfg['work']['statusMaxGapMinutes'] == 30 and cfg['work']['statusMinGapMinutes'] == 10, f'{name}: the two gaps of a status'
    assert has_key(cfg, 'work.tries') and has_key(cfg, 'manager.words') and has_key(cfg, 'manager.chat') and has_key(cfg, 'repo.branch'), name
    assert 'draw a grid, a ruler or lines on a picture or a render' in (repo / 'AGENTS.md').read_text(), f'{name}: the paragraph under Never'
    for files, q in QUOTES:
        assert any(q in (repo / f).read_text() for f in files), f'{name}: the words {q[:50]!r} do not stand in {files}'
    for lbl in ('What landed:', 'Phases remaining:', 'Open items:', 'Attached:', 'Links'):
        assert lbl in (repo / 'kit/shared/status.md').read_text(), f'{name}: the status template has no {lbl!r}'
    own = {}
    cur = None
    for l in (here / f'template_007.{name}.md').read_text().split('\n'):
        if l.startswith('=== '):
            cur = l[4:].strip()
            own[cur] = []
        else:
            own[cur].append(l)
    own = {k: '\n'.join(v).strip('\n') for k, v in own.items()}
    assert set(own) == {'part_b', 'part_c', 'why_own', 'changes_data', 'changes_own', 'logs_own'}, sorted(own)
    t = tpl
    assert t.count('[[step_lines]]') == 1
    t = t.replace('[[step_lines]]', STEP)
    for k in ('part_b', 'part_c', 'why_own', 'changes_data', 'changes_own', 'logs_own'):
        assert t.count('[[' + k + ']]') == 1, k
        t = t.replace('[[' + k + ']]', own[k])
    fill['tests_line'] = (TESTS[name] if TESTS else 'NOT MEASURED YET: this text is a copy for measuring and is not the addendum.')
    fill['cue_old'] = old
    fill['cue_new'] = new
    for k, v in fill.items():
        assert t.count('[[' + k + ']]') >= 1, (name, k)
        t = t.replace('[[' + k + ']]', v)
    # the two sizes the Why names are measured on the text as it stands now; they stand outside Part A
    a0 = t[t.index('## Part A · '):t.index('## Part B · ')]
    s0 = a0[a0.index('In the brackets:'):a0.index('Rule 6. ')]
    whole = measured[0] + len(a0.encode()) + len(section('AGENTS.md', 'Never').encode())
    for k, v in (('step_kb', f'{len(s0.encode()) / 1000:.1f}'), ('part_a_kb', f'{len(a0.encode()) / 1000:.1f}'), ('whole_kb', f'{whole / 1000:.1f}')):
        assert t.count('[[' + k + ']]') == 1 and '[[' + k + ']]' not in a0, k
        t = t.replace('[[' + k + ']]', v)
        fill[k] = v
    assert '[[' not in t, t[t.index('[['):t.index('[[') + 40]
    assert t.endswith('\n') and not t.endswith('\n\n'), 'the end of the file'
    # every rule of its own exists once and in order, and every "rule N" it says of itself is one of them
    own_rules = [int(x) for x in re.findall(r'(?m)^Rule (\d+)\. ', t)]
    assert own_rules == list(range(1, len(own_rules) + 1)) and len(own_rules) >= 10, own_rules
    count = len(own_rules)
    assert re.findall(r'(?m)^## Part ([A-Z]) · ', t) == list('ABC')
    for line in t.split('\n'):
        if line.startswith('- `kit/addenda/00'):
            continue  # the lines of What it changes that speak of another addendum's own rules
        for m in re.finditer(r'(its )?[Rr]ules? (\d+)(?: (?:to|and) (\d+))?', line):
            if m.group(1) or re.match(r' of (that )?addendum', line[m.end():]) or re.search(r'addendum 00\d,( Part [A-Z],)? $', line[:m.start()]):
                continue
            for g in (m.group(2), m.group(3)):
                if g:
                    assert 1 <= int(g) <= count, f'{name}: "{m.group(0)}" names no rule of this file: {line[:90]}'
    # the lines of rule 5: numbered from 1 with no gap, each 30 words at most before its source, each with a source in brackets
    a_text = t[t.index('## Part A · '):t.index('## Part B · ')]
    step_nums = [int(x) for x in re.findall(r'(?m)^(\d+)\. ', a_text)]
    assert step_nums == list(range(1, len(step_nums) + 1)) and 15 <= len(step_nums) <= 45, step_nums
    for l in a_text.split('\n'):
        m = re.match(r'^(\d+)\. (.*) \(([^()]*)\)$', l)
        if re.match(r'^\d+\. ', l):
            assert m, f'{name}: step line without a source at its end: {l[:80]}'
            assert len(m.group(2).split()) <= 34, f'{name}: step line {m.group(1)} has {len(m.group(2).split())} words'
            for ref in re.findall(r'\bline (\d+)\b', m.group(2)):
                assert 1 <= int(ref) <= len(step_nums), f'{name}: step line {m.group(1)} names line {ref}'
    part_a_bytes = len(a_text.encode())
    assert part_a_bytes <= 14500, f'{name}: Part A is {part_a_bytes} bytes'
    assert fill['part_a_kb'] == f'{part_a_bytes / 1000:.1f}', (fill['part_a_kb'], part_a_bytes)
    # every run of words in double quotes is one this tool has checked, or the cue's own words, or a name
    known = {q for _, q in QUOTES} | NAMES | {old, new}
    unknown = sorted({q for q in re.findall(r'"([^"\n]+)"', t) if q not in known})
    assert not unknown, f'{name}: words in quotes that nothing checks: {unknown}'
    # every dotted key in backticks is a key of the config
    for key in sorted(set(re.findall(r'`([a-z][A-Za-z]*(?:\.[A-Za-z]+)+)`', t))):
        if '/' in key or key.endswith(('.md', '.json', '.py', '.mjs', '.ts', '.csv', '.wav', '.txt', '.sh')):
            continue
        assert has_key(cfg, key), f'{name}: `{key}` is no key of the config'
    # every file named in backticks exists
    for f in sorted(set(re.findall(r'`((?:kit|config|sound|world|parts|audio|tools|pipeline|src|planning)/[^`<>]+\.(?:md|json|csv))`', t)) | {'AGENTS.md'}):
        assert (repo / f).is_file() or f == 'kit/addenda/' + NAME, f'{name}: file {f} named and not found'
    # every cue id it names is in the list
    ids = {c['id'] for c in cj['cues']}
    for c in sorted(set(re.findall(r'\b([ALCFHPMEBU]\d{2})\b', t))):
        assert c in ids, f'{name}: {c} is named and is no cue'
    # no word of the other project, and nothing that reads as leave to buy
    other = [p for p in PROJECT.values() if p != project][0]
    assert other not in t, f'{name}: names {other}'
    assert 'Nothing in this file allows a paid call.' in t
    out = repo / 'kit' / 'addenda'
    rd = (out / 'README.md').read_text()
    if LINE7 not in rd:
        assert rd.rstrip('\n').split('\n')[-1].startswith(LINE6_START), f'{name}: the list at the end of the addenda README does not end with the line for 006'
    words, size = len(t.split()), len(t.encode())
    sha = hashlib.sha256(new_raw).hexdigest()
    if not DRY:
        (out / NAME).write_text(t)
        if LINE7 not in rd:
            (out / 'README.md').write_text(rd.rstrip('\n') + '\n' + LINE7 + '\n')
        cue_path.write_bytes(new_raw)
        copy_path.write_bytes(new_raw)
        where = 'written to ' + str(out / NAME)
    else:
        d = ws / 'tmp_hist' / f'007_dry_{name}'
        d.mkdir(parents=True, exist_ok=True)
        (d / NAME).write_text(t)
        (d / 'cues.json').write_bytes(new_raw)
        where = 'DRY RUN, written to ' + str(d)
    print(f"{name}: kit read at {head}; addendum {words} words, {size} bytes; Part A {part_a_bytes} bytes, {len(step_nums)} step lines; {count} rules; "
          f"rule 2 reads {measured[0]} bytes of PROGRESS, a paid call's reading {measured[1]}, Sound {measured[2]}; "
          f"{len(lines_of)} lines found once each; cue {cid} reworded; sha256 of sound/cues.json {sha}; {where}")
