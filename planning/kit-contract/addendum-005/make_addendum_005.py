#!/usr/bin/env python3
"""Write addendum 005 (the calls by mail of the night, the sound test, and what a part is made of) into both repos
from one template and name it at the end of each repo's kit/addenda/README.md.
It changes no config key and rewrites no kit file. Nothing is written unless every line it points at is found exactly once
by the words it begins with, every heading, rule and config key it names exists, and every rule of its own that it names exists.
Usage: make_addendum_005.py "<clock time, e.g. 12:40 AM MT>" [--repos <folder that holds both clones>] [--dry]"""
import sys, subprocess, re, json
from pathlib import Path

here = Path(__file__).resolve().parent
ws = here.parent.parent
now = sys.argv[1]
assert re.fullmatch(r"\d{1,2}:\d{2} (AM|PM) MT", now), now
root = Path(sys.argv[sys.argv.index('--repos') + 1]) if '--repos' in sys.argv else ws / 'repos'
DRY = '--dry' in sys.argv
REPOS = ['Swamp-Temple-Expedition', 'Desert-Tomb-Expedition']
MGR = 'https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230'
NAME = '005-calls-of-the-night-sound-test-parts.md'
N001 = 'kit/addenda/001-hosting-pushes-opener.md'
N002 = 'kit/addenda/002-this-chat-first-cap-compilation.md'
N004 = 'kit/addenda/004-the-card-second-version.md'
S = 'kit/12-SOUND.md'
LINE4_START = "- `004-the-card-second-version.md`, from the manager, Dec 2, 2026, after the build started: the card again."
LINE5 = ("- `" + NAME + "`, from the manager, Dec 3, 2026, after the build started: the calls that came by mail on the night of Dec 2, as one text for both builds. "
         "Working rules, git and hosting, the walk table and its proofs, pictures and the cut, buying sound and counting credits, prompts and the tests, "
         "the checks that need no ears, the sound test as it goes to Brandon, and, in its Part J, what a part is made of before its row reads `built`. "
         "It changes no config key and rewrites no kit file. It is read whole when it arrives and with the whole readings of a phase; Part A of 004 stays what is read after a compaction.")

# placeholder -> (file, the words its one line begins with)
LINES = {
    'l_004_r1': (N004, 'Rule 1. After a compaction, in this order:'),
    'l_004_r17': (N004, 'Rule 17. Licences of what ships'),
    'l_004_r18': (N004, 'Rule 18. Details of an account'),
    'l_001_look': (N001, '5. After every publish, look once without an account,'),
    'l_002_c1': (N002, '1. Review stop 2 stays as the kit has it:'),
    'l_002_c2': (N002, '2. Added to it: the sound test compilation,'),
    'l_002_c4': (N002, '4. It is made in the step that makes the videos,'),
    'l_002_c12': (N002, '12. Which clip of the model test was which'),
    'l_wakeup': ('AGENTS.md', '- The wake-up: the lead sets one repeating wake-up in Phase 0,'),
    'l_rhythm': ('AGENTS.md', '- Rhythm: no more than `work.statusMaxGapMinutes` minutes between statuses'),
    'l_links': ('kit/shared/status.md', 'Links (optional):'),
    'l_validated': ('kit/05-ARCHITECTURE.md', '- `config/showcase.json` holds every number, id, name and path, validated at startup.'),
    'l_shot_label': ('kit/05-ARCHITECTURE.md', '- The rough cut needs no 3D:'),
    'l_relabel': ('kit/05-ARCHITECTURE.md', '- A stand-in flags itself in code and in a `standins` view.'),
    'l_walk_table': ('kit/08-BUILD-ORDER.md', '1. The walk as a state table,'),
    'l_proofs': ('kit/08-BUILD-ORDER.md', '2. Prove the table by program,'),
    'l_cut_bars': ('kit/08-BUILD-ORDER.md', '3. The cut list, kept in `cut/`:'),
    'l_sheet': ('kit/08-BUILD-ORDER.md', 'Before work on the look-sample unit starts, its owner writes its sheet,'),
    'l_stop1_when': ('kit/08-BUILD-ORDER.md', 'Review stop 1 is delivered when the sample is'),
    'l_stop1_gets': ('kit/08-BUILD-ORDER.md', 'Brandon receives, as Review stop 1:'),
    'l_grid': ('kit/01-BRIEF.md', '- Before the music file arrives, the cut is laid on a marked grid:'),
    'l_p19a': ('kit/01-BRIEF.md', '- Along the way: statuses with the live address,'),
    'l_p19b': ('kit/01-BRIEF.md', "- The card's files and words go out with the portfolio package at delivery,"),
    'l_p17': ('kit/01-BRIEF.md', '- Nobody in the build can hear. How a sound sounds stays UNKNOWN'),
    'l_p50a': ('kit/02-SUBJECT.md', 'See `kit/shared/HOUSE-RULES.md`, Seeing the work (rule 5a:'),
    'l_p50b': ('kit/02-SUBJECT.md', '- Quality levels: the three tiers in `tiers`.'),
    'l_p25': ('kit/09-QA-GAUNTLET.md', '- The portfolio package went to the portfolio chat'),
    'l_p27': ('kit/09-QA-GAUNTLET.md', '- `audio/LEDGER.csv` adds up:'),
    'l_better': ('kit/03-METHOD.md', 'This file sets what must be true of any technique,'),
    'l_register': ('kit/03-METHOD.md', '`parts/PARTS.json` lists every part, its unit, its state'),
    'l_standin': ('kit/03-METHOD.md', '- A stand-in is a plain unlit placeholder'),
    'l_places': ('kit/03-METHOD.md', '- Planned: every place is modelled by headless Blender scripts'),
    'l_surfaces': ('kit/03-METHOD.md', '- Surfaces are generated and photographed data:'),
    'l_p9': ('kit/03-METHOD.md', '- Deployment: the repo builds to a static `dist/`'),
    'l_no_row': (S, '- A sound the world turns out to need that is not on the list'),
    'l_buyer': (S, '- One buyer at a time.'),
    'l_refuses': (S, '- If the account refuses `elevenlabs.soundModel` or does not list it,'),
    'l_prompt': (S, '- The prompt. One sound a call'),
    'l_free_fix': (S, '- A take that fails a check (section 6) gets the free fixes first'),
    'l_remake': (S, '- A file that still fails is remade once'),
    'l_row1': (S, '| 1 | The sound test,'),
    'l_bracket': (S, '- The bracket test (`elevenlabs.bracketTest`).'),
    'l_charged': (S, '- One rule for every paid call.'),
    'l_account': (S, "- The account's remaining credits are read at the start"),
    'l_failed_call': (S, '- A failed paid call.'),
    'l_hear': (S, 'Nobody in the build can hear. A status never says'),
    'l_peak': (S, '- No clipping:'),
    'l_blind': (S, '- Blind description:'),
    'l_s9_model': (S, '- The model test: one short video'),
    'l_s9_bracket': (S, '- The bracket test: one short video'),
    'l_s9_samplers': (S, '- The samplers of the sound test:'),
    'l_s9_stop2': (S, '- Review stop 2 is the sound test'),
}
# words that must stand in the line a placeholder points at (so that the rule speaks of the right thing)
MUST = {'l_shot_label': 'a small shot label under each, never across it', 'l_relabel': 'A relabel never passes.',
        'l_better': 'If you find a better technique that meets the same bar, use it and log it in `kit/PROGRESS.md`.',
        'l_surfaces': 'Never a shape or a pattern written in code', 'l_standin': 'holds its score at 4 or less',
        'l_stop1_when': 'never while a stand-in is left in the look-sample unit or shows in anything the stop shows',
        'l_stop1_gets': '`quality.clipSeconds` seconds along the performer', 'l_sheet': 'The sheet adds nothing',
        'l_p9': 'Repos (deploy check)', 'l_p19a': 'screenshots and the newest finished preview', 'l_p50b': 'The live page runs at `rough`',
        'l_p17': 'The first sound he hears is the sound test', 'l_p27': 'went to Brandon as Review stop 2', 'l_refuses': 'no sound call is made',
        'l_register': '`stand-in`, `built`, `fallback`', 'l_blind': 'description'}
# headings that the file names: (file, the words the heading begins with, after its marks)
HEADS = [('kit/PROGRESS.md', 'Calls by the manager'), ('kit/PROGRESS.md', 'Sound'), ('kit/PROGRESS.md', 'Open items'), ('kit/PROGRESS.md', 'Session log'),
         ('kit/PROGRESS.md', 'Units'), ('AGENTS.md', 'Waits'), ('AGENTS.md', 'Showing the work'),
         ('kit/03-METHOD.md', 'The parts register and fallback chain'), ('kit/03-METHOD.md', 'The fallback chain'), ('kit/03-METHOD.md', 'The places'),
         ('kit/03-METHOD.md', 'The Carcass'), ('kit/05-ARCHITECTURE.md', 'Placeholders'), ('kit/05-ARCHITECTURE.md', 'The config'),
         ('kit/08-BUILD-ORDER.md', 'Phase 1 '), ('kit/08-BUILD-ORDER.md', 'Phase 3 '), ('kit/01-BRIEF.md', 'Timing'),
         ('kit/01-BRIEF.md', 'The nine moments'), ('kit/04-LOOK.md', '4. The lens and camera'), ('kit/07-QUALITY-BAR.md', 'Judged views'),
         (S, '1. '), (S, '3. '), (S, '4. '), (S, '5. '), (S, '6. '), (S, '9. ')]
# rules of the other addenda that the file names: (file, part heading start, the words the rule begins with)
RULES = [(N001, '## Part A ·', n + '. ') for n in ('3', '5', '14', '26', '32', '34')] + \
        [(N002, '## Part C ·', n + '. ') for n in ('1', '2', '4', '8', '12')] + \
        [(N004, None, 'Rule ' + n + '. ') for n in ('1', '13', '14', '17', '18')]
# config keys that the file names and that both configs hold today
KEYS = ['manager.chat', 'manager.words', 'work.statusMaxGapMinutes', 'work.tries', 'formats.captureFovDegrees', 'film.bodySeconds', 'film.promptText',
        'elevenlabs.capWords', 'elevenlabs.promptEnding', 'elevenlabs.promptInfluence', 'elevenlabs.promptMaxCharacters', 'elevenlabs.bracketTest',
        'elevenlabs.soundModel', 'elevenlabs.checks.peakMinDb', 'elevenlabs.checks.lengthToleranceFraction', 'quality.clipSeconds']
# keys that the file has a build add: named here so that the check of backticked keys knows them
ADDED = ['elevenlabs.checks.maxTurnUpDb', 'elevenlabs.soundTest.reviewPeakDb']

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

tpl = (here / 'template_005.md').read_text()
assert set(re.findall(r'\[\[(\w+)\]\]', tpl)) == set(LINES) | {'now', 'mgr', 'commit'}, sorted(set(re.findall(r'\[\[(\w+)\]\]', tpl)) ^ (set(LINES) | {'now', 'mgr', 'commit'}))
for name in REPOS:
    repo = root / name
    assert not git(repo, 'status', '--porcelain').strip(), f'{name}: the tree is not clean'
    head = git(repo, 'rev-parse', '--short', 'HEAD').strip()
    cfg = json.loads((repo / 'config' / 'showcase.json').read_text())
    fill = {'now': now, 'mgr': MGR, 'commit': head}
    for k, (f, phrase) in LINES.items():
        n, text = one_line(repo / f, phrase)
        if k in MUST:
            assert MUST[k] in text, f'{name}: {f} line {n} does not hold {MUST[k]!r}'
        fill[k] = str(n)
    # the line after the blind description is the one that says when it runs
    sl = (repo / S).read_text().split('\n')
    assert sl[int(fill['l_blind'])].startswith('- The blind description runs only'), f'{name}: the line after the blind description'
    for f, h in HEADS:
        ls = (repo / f).read_text().split('\n')
        assert sum(1 for l in ls if re.match(r'^#+ ' + re.escape(h), l)) == 1, f'{name}: heading {h!r} of {f}'
    for f, part, start in RULES:
        ls = (repo / f).read_text().split('\n')
        if part:
            a = [i for i, l in enumerate(ls) if l.startswith(part)]
            assert len(a) == 1, f'{name}: {f} {part}'
            b = [i for i, l in enumerate(ls) if l.startswith('## ') and i > a[0]]
            seg = ls[a[0]:(b[0] if b else len(ls))]
        else:
            seg = ls
        assert sum(1 for l in seg if l.startswith(start)) == 1, f'{name}: {f} {part or ""} rule {start!r}'
    for k in KEYS:
        assert has_key(cfg, k), f'{name}: config key {k}'
    assert has_key(cfg, 'elevenlabs.soundTest'), f'{name}: elevenlabs.soundTest'
    for f in ('sound/cues.json', 'world/inventory.json', 'parts/PARTS.json', 'ASSETS.md', 'kit/CLOCK.json', 'kit/00-README.md', 'kit/06-ASSETS.md'):
        assert (repo / f).is_file(), f'{name}: {f}'
    assert any('section_name' in l for l in (repo / 'sound' / 'cues.json').read_text().split('\n')[:400]), f'{name}: section_name in sound/cues.json'
    assert sum(1 for l in (repo / 'kit' / '00-README.md').read_text().split('\n') if l.startswith('#') and 'Which file wins' in l) == 1, f'{name}: Which file wins'
    states = json.loads((repo / 'parts' / 'PARTS.json').read_text()).get('states')
    assert states == ['stand-in', 'built', 'fallback'], f'{name}: states of parts/PARTS.json: {states}'
    t = tpl
    for k, v in fill.items():
        assert t.count('[[' + k + ']]') == 1, k
        t = t.replace('[[' + k + ']]', v)
    assert '[[' not in t, t[t.index('[['):t.index('[[') + 40]
    # every rule of its own exists once and in order, and every "rule N" it says of itself is one of them
    own = [int(n) for n in re.findall(r'(?m)^Rule (\d+)\. ', t)]
    assert own == list(range(1, 62)), own
    parts = re.findall(r'(?m)^## Part ([A-J]) · ', t)
    assert parts == list('ABCDEFGHIJ'), parts
    # every dotted key in backticks is a key of the config, or one the file has the build add
    for key in sorted(set(re.findall(r'`([a-z][A-Za-z]*(?:\.[A-Za-z]+)+)`', t))):
        if '/' in key or key.endswith(('.md', '.json', '.py', '.mjs', '.ts', '.csv', '.wav', '.txt')):
            continue
        assert has_key(cfg, key) or key in ADDED, f'{name}: `{key}` is no key of the config'
    # every file named in backticks with a folder exists, or is one the build makes later
    LATER = {'audio/records/model-test.md', 'audio/records/prompt-test.md'}
    for f in sorted(set(re.findall(r'`((?:kit|config|sound|world|parts|audio|tools|pipeline|src)/[^`\s]+\.(?:md|json|csv))`', t))):
        assert (repo / f).is_file() or f in LATER or f == 'kit/addenda/' + NAME, f'{name}: file {f} named and not found'
    out = repo / 'kit' / 'addenda'
    rd = (out / 'README.md').read_text()
    last = rd.rstrip('\n').split('\n')[-1]
    if LINE5 not in rd:
        assert last.startswith(LINE4_START), f'{name}: the list at the end of the addenda README does not end with the line for 004'
    words, size = len(t.split()), len(t.encode())
    if not DRY:
        (out / NAME).write_text(t)
        if LINE5 not in rd:
            (out / 'README.md').write_text(rd.rstrip('\n') + '\n' + LINE5 + '\n')
    else:
        (ws / 'tmp_hist').mkdir(exist_ok=True)
        (ws / 'tmp_hist' / f'005_dry_{name}.md').write_text(t)
    print(f"{name}: kit read at {head}; addendum {words} words, {size} bytes; {len(LINES)} lines found once each; "
          f"{'DRY RUN, written to tmp_hist/005_dry_' + name + '.md' if DRY else 'written to ' + str(out / NAME)}")
