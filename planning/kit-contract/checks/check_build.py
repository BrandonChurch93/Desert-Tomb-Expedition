#!/usr/bin/env python3
"""The manager's check of both kits while a build runs. Read-only towards the repos; kept on the manager's machine.

A build owns kit/PROGRESS.md and kit/CLOCK.json and adds its own files. The kit's other files stay as they were made final and change
only by the manager's addenda. So this
  1. lays the kit's own files of a commit (default: origin/main as fetched) in a folder of its own, with
     kit/PROGRESS.md as it stood when the kit was made final, and runs check_kits.py on that;
  2. reports every file of the kit, the config, the world, the public sound data, the references and the planning
     papers that differs now from the kit as made final and was changed by a commit that is not the manager's.
usage: check_build.py [--ref origin/main] [--no-fetch]"""
import subprocess, sys, os, shutil, tempfile
from pathlib import Path
W = Path('/home/user' + '/workspace'); REPOS = W/'repos'; HERE = Path(__file__).resolve().parent
FINAL = {'Swamp-Temple-Expedition': '2423ffb', 'Desert-Tomb-Expedition': '73433df'}   # the last commit before each build's first one
KIT_TOP = ['AGENTS.md', 'kit', 'config', 'world', 'sound']
WATCHED = KIT_TOP + ['references', 'planning', 'README.md']
MINE = ('Addendum ', 'Manager notes')            # how the manager's commits begin
def mine_path(p):
    if p == 'sound/cues.json' or (p.startswith('planning/') and p.endswith(' - Sound Cues.json')): return True   # the manager's edit by addendum 006 (kit/12-SOUND.md, section 3)
    if p.startswith('planning/') and p.endswith(' - Sound Test List Prompts Reading.md'): return True   # the manager's paper, pushed as Manager notes (Swamp d9b3dac)
    return p.startswith('kit/addenda/') or p.startswith('planning/kit-contract/') or p == 'config/showcase.json' or p == 'planning/Desert and Swamp - Manager Notes.md'
args = sys.argv[1:]; ref = 'origin/main'
if '--ref' in args: ref = args[args.index('--ref') + 1]
def git(repo, *a, check=True):
    r = subprocess.run(['git', '-C', str(repo), *a], capture_output=True, text=True)
    if check and r.returncode != 0: raise SystemExit(f'git {" ".join(a)} failed in {repo.name}: {r.stderr.strip()[:300]}')
    return r.stdout
print('clock:', subprocess.run(['date', '+%-I:%M %p MT, %b %-d, %Y'], env={'TZ': 'America/Boise', 'PATH': '/usr/bin:/bin'}, capture_output=True, text=True).stdout.strip())
tmp = Path(tempfile.mkdtemp(prefix='kitcheck_')); problems = 0
for name, final in FINAL.items():
    repo = REPOS/name
    if '--no-fetch' not in args: git(repo, 'fetch', '-q', 'origin')
    at = git(repo, 'rev-parse', '--short', ref).strip(); head = git(repo, 'rev-parse', '--short', 'HEAD').strip()
    dirty = git(repo, 'status', '--porcelain').strip()
    if head != at and not dirty and ref == 'origin/main':
        git(repo, 'merge', '-q', '--ff-only', 'origin/main', check=False); head = git(repo, 'rev-parse', '--short', 'HEAD').strip()
    print(f'=== {name}: checked at {at} ({git(repo, "log", "-1", "--format=%cd | %s", "--date=format-local:%b %d %H:%M UTC", ref).strip()[:110]}); kit final at {final}; commits since: {git(repo, "rev-list", "--count", f"{final}..{ref}").strip()}')
    if head != at or dirty: print(f'  note: the clone is at {head}{" with changes of its own" if dirty else ""}; references/ and planning/ are read from the clone as it lies')
    out = tmp/name; out.mkdir()
    tracked = [x for x in KIT_TOP if git(repo, 'ls-tree', '--name-only', ref, x).strip()]
    ar = subprocess.Popen(['git', '-C', str(repo), 'archive', ref, *tracked], stdout=subprocess.PIPE)
    subprocess.run(['tar', '-x', '-C', str(out)], stdin=ar.stdout, check=True); ar.wait()
    (out/'kit'/'PROGRESS.md').write_text(git(repo, 'show', f'{final}:kit/PROGRESS.md'))
    gi = git(repo, 'show', f'{ref}:.gitignore', check=False)
    if gi: (out/'.gitignore').write_text(gi)
    for x in sorted(repo.iterdir()):
        if x.name in KIT_TOP or x.name == '.git' or (out/x.name).exists(): continue
        if x.name == 'README.md' and [l for l in git(repo, 'log', '--format=%s', f'{final}..{ref}', '--', 'README.md').splitlines() if l.strip() and not l.startswith(MINE)]:
            # the build writes the root page anew in Phase 0 (addendum 001, Part A, rule 39): the kit's checks of that page are run on it as the kit was made final
            (out/'README.md').write_text(git(repo, 'show', f'{final}:README.md')); continue
        if x.name in ('references', 'planning', 'README.md'): os.symlink(x, out/x.name)
    # 2. who changed what since the kit was final
    changed = [l.split('\t') for l in git(repo, 'diff', '--name-status', final, ref, '--', *WATCHED).splitlines() if l.strip()]
    shared = 0; notes = []
    for st, *paths in changed:
        path = paths[-1]
        # the Builder's own files of the kit: its memory and clock, the two files Phase 0, step 15, starts (kit/08-BUILD-ORDER.md), and the unit sheets (AGENTS.md, Memory)
        if path in ('kit/PROGRESS.md', 'kit/CLOCK.json', 'kit/FAULTS.md', 'kit/REQUESTS.md') or path.startswith('kit/sheets/'): continue
        subj = [l for l in git(repo, 'log', '--format=%h %s', f'{final}..{ref}', '--', path).splitlines() if l.strip()]
        foreign = [l for l in subj if not l.split(' ', 1)[1].startswith(MINE)]
        if path.startswith('kit/shared/'): shared += 1; continue
        if mine_path(path) and not foreign: continue
        if path == 'README.md': notes.append(f'the root page was changed by the build: {"; ".join(foreign)[:160]}'); continue
        problems += 1; print(f'  PROBLEM: {path} ({st}) differs from the kit as made final; commits that are not the manager\'s: {"; ".join(foreign)[:220] or "none, yet it is no file of an addendum"}')
    if shared: notes.append(f'kit/shared/: {shared} files differ (the Builder\'s own copy of the shared rules, Phase 0)')
    for root in ('references', 'world', 'config', 'sound'):
        touched = [l for l in git(repo, 'log', '--format=%h %s', f'{final}..{ref}', '--', root).splitlines() if l.strip() and not l.split(' ', 1)[1].startswith(MINE)]
        still = [c for c in changed if c[-1].startswith(root + '/')]
        if touched and not still: notes.append(f'{root}/ was touched by {len(touched)} commit(s) of the build and stands again as the kit has it: {"; ".join(touched)[:200]}')
        elif touched and root != 'references' and all(mine_path(c[-1]) for c in still): notes.append(f'{root}/ was touched by commit(s) of the build, with no difference left outside the manager\'s files: {"; ".join(touched)[:200]}')
    for n in notes: print('  note:', n)
r = subprocess.run([sys.executable, str(HERE/'check_kits.py')], env={**os.environ, 'KIT_REPOS': str(tmp)}, capture_output=True, text=True)
print(r.stdout.replace(str(tmp), '<the kit as laid out for the check>').rstrip())
if r.returncode != 0: print('check_kits.py ended with', r.returncode, r.stderr[-600:])
shutil.rmtree(tmp, ignore_errors=True)
print('PROBLEMS of the build check (who changed what):', problems)
