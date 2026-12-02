#!/usr/bin/env python3
"""Write addendum 001 into both repos from one template, and name it at the end of each repo's kit/addenda/README.md.
The line numbers are found in each repo by the phrases of phrases_001.json; nothing is written if a phrase is not found exactly once.
Usage: make_addendum_001.py "<clock time, e.g. 3:40 PM MT>" [--dry <folder>]"""
import json, sys, subprocess
from pathlib import Path

here = Path(__file__).resolve().parent
ws = here.parent.parent
now = sys.argv[1]
dry = Path(sys.argv[sys.argv.index('--dry') + 1]) if '--dry' in sys.argv else None
REPOS = {'Swamp-Temple-Expedition': '0cb3f65', 'Desert-Tomb-Expedition': '5c21609'}
MGR = 'https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230'
PARTNER = 'https://www.perplexity.ai/computer/tasks/bdbb2938-8540-483e-906c-8485c8c301e1'
def his_paragraph():
    """His paragraph on hosting is read from the list of his words in the contract (KIT-DESIGN.md, section 4), so that it is printed whole and from one place."""
    for line in (here.parent / 'KIT-DESIGN.md').read_text().split('\n'):
        if line.startswith("- 1:23 PM, written in Partner's chat"):
            a = line.index('quoted whole or not at all: "') + len('quoted whole or not at all: "')
            b = line.index('" (Voice-typed', a)
            return line[a:b]
    raise SystemExit('the 1:23 PM paragraph is not on the list of the contract')
P2 = his_paragraph()
GHTIME = '3:33 PM MT'   # when the manager read GitHub's deployments of both repos and fetched the private shared rules (Dec 2, 2026)
NAME = '001-hosting-pushes-opener.md'
LISTLINE = ("In force:\n\n- `" + NAME + "`, from the manager, Dec 2, 2026, before the build started: where things are hosted (Brandon's words of that day, "
            "written in Partner's chat), a failed push, an edited opener, the first cap, and the copy of the shared rules.")

A = [('config/showcase.json', ['c_while', 'c_after', 'c_note', 'c_stop3shows']),
     ('AGENTS.md', ['a_deliv2', 'a_deliv4', 'a_floor1', 'a_floor2', 'a_stop5', 'a_review', 'a_pkg', 'a_packs']),
     ('kit/01-BRIEF.md', ['b_2', 'b_4', 'b_btn']),
     ('kit/05-ARCHITECTURE.md', ['h_hostcheck', 'h_head', 'h_while', 'h_after', 'h_build', 'h_vjson', 'h_limits', 'h_xr', 'h_pub', 'h_live']),
     ('kit/06-ASSETS.md', ['s_hosts', 's_table']),
     ('kit/07-QUALITY-BAR.md', ['q_publish', 'q_fresh']),
     ('kit/08-BUILD-ORDER.md', ['o_deploy', 'o_walk', 'o_recv2', 'o_done2', 'o_world6', 'o_recv6', 'o_done6', 'o_stop3', 'o_reviewblock', 'o_s4', 'o_s5', 'o_s6', 'o_s8', 'o_s9', 'o_recv7', 'o_done7', 'o_links']),
     ('kit/09-QA-GAUNTLET.md', ['g_browser', 'g_each', 'g_row1', 'g_xr', 'g_pub', 'g_live', 'g_soundfiles', 'g_visitor', 'g_deploy', 'g_signed', 'g_readme']),
     ('kit/10-KICKOFF.md', ['k_pkg', 'k_host', 'k_pub']),
     ('kit/12-SOUND.md', ['n_head', 'n_packs', 'n_silent']),
     ('kit/PROGRESS.md', ['p_review', 'p_live', 'p_soundcall'])]
B = [('AGENTS.md', ['a_retry', 'a_fetch', 'a_soundfiles']), ('kit/05-ARCHITECTURE.md', ['h_sound']), ('kit/08-BUILD-ORDER.md', ['o_gate']), ('kit/12-SOUND.md', ['n_ledger', 'n_each'])]
C = [('AGENTS.md', ['a_opener']), ('kit/08-BUILD-ORDER.md', ['o_opener']), ('kit/10-KICKOFF.md', ['k_open..k_notes', 'k_change']),
     ('kit/PROGRESS.md', ['p_hold', 'p_opener', 'p_openercall']), ('README.md', ['root_paste'])]
D = [('kit/10-KICKOFF.md', ['k_5', 'k_row'])]
E = [('AGENTS.md', ['a_copies', 'a_reads']), ('config/showcase.json', ['c_shared']), ('kit/00-README.md', ['r_shared']), ('kit/05-ARCHITECTURE.md', ['h_shared']),
     ('kit/08-BUILD-ORDER.md', ['o_shared', 'o_done0']), ('kit/PROGRESS.md', ['p_shared', 'p_again'])]
NOTE = {'h_head': 'the heading of the section', 'n_head': 'the heading of the section', 'a_stop5': 'the fifth stop condition', 'root_paste': "the repo's page"}

def locate(repo):
    out = subprocess.run([sys.executable, str(here / 'locate_001.py'), str(repo), '--json'], capture_output=True, text=True).stdout.strip().split('\n')
    assert out[-1] == 'bad: 0', out[-3:]
    return json.loads(out[-2])

def runs(nums):
    """Sorted numbers; three or more in a row are written as 'a to b'."""
    nums = sorted(set(nums)); parts = []; i = 0
    while i < len(nums):
        j = i
        while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1: j += 1
        if j - i >= 2: parts.append(f'{nums[i]} to {nums[j]}')
        else: parts.extend(str(n) for n in nums[i:j + 1])
        i = j + 1
    return parts

def lines(spec, loc):
    rows = []
    for rel, keys in spec:
        plain = []; noted = []
        for k in keys:
            if '..' in k:
                a, b = k.split('..'); noted.append((loc[a], f'{loc[a]} to {loc[b]} (the opener)'))
            elif k in NOTE: noted.append((loc[k], f'{loc[k]} ({NOTE[k]})'))
            else: plain.append(loc[k])
        items = [(int(p.split(' ')[0]), p) for p in runs(plain)] + noted
        rows.append(f'- `{rel}`: ' + ', '.join(t for _, t in sorted(items)))
    return '\n'.join(rows)

tpl = (here / 'template_001.md').read_text()
for name, commit in REPOS.items():
    repo = ws / 'repos' / name
    head = subprocess.run(['git', '-C', str(repo), 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
    loc = locate(repo)
    cfg = json.loads((repo / 'config' / 'showcase.json').read_text())
    fill = {'now': now, 'mgr': MGR, 'partner': PARTNER, 'commit': commit, 'P2': P2,
            'soundrepo': cfg['elevenlabs']['sourceRepo']['name'],
            'k_open': str(loc['k_open']), 'k_notes': str(loc['k_notes']),
            'hr': f"{loc['hr_given']} and {loc['hr_new']}", 'hrd': str(loc['hr_deploy']), 'hrp': str(loc['hr_pkg']), 'ghtime': GHTIME,
            'linesA': lines(A, loc), 'linesB': lines(B, loc), 'linesC': lines(C, loc), 'linesD': lines(D, loc), 'linesE': lines(E, loc)}
    assert cfg['manager']['chat'] == MGR
    t = tpl
    for k, v in fill.items():
        assert '[[' + k + ']]' in t, k
        t = t.replace('[[' + k + ']]', v)
    assert '[[' not in t, t[t.index('[['):t.index('[[') + 40]
    out = (dry / name if dry else repo) / 'kit' / 'addenda'
    out.mkdir(parents=True, exist_ok=True)
    (out / NAME).write_text(t)
    rd = (repo / 'kit' / 'addenda' / 'README.md').read_text()
    if rd.rstrip('\n').endswith('None yet.'):
        new = rd.rstrip('\n')[:-len('None yet.')] + LISTLINE + '\n'
    else:
        assert LISTLINE in rd, 'the list at the end of the addenda README is neither "None yet." nor the line for 001'
        new = rd
    (out / 'README.md').write_text(new)
    print(f'{name}: head {head} (kit read at {commit}); {len(t.split())} words, {len(t)} characters; written to {out / NAME}')
