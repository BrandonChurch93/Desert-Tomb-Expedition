#!/usr/bin/env python3
# Ninth round, the confirm pass (C221, C223, C224) and the second confirm pass (C225, one clause of review.note): the manager's own edits to config/showcase.json of both kits.
# usage: config9d.py check | apply
#   check  works on mends9/preview/<S|D>/config/showcase.json, after preview.py, config9b.py check and config9c.py check
#   apply  works on the kit drafts in the two clones, after engine.py apply, config9b.py apply and config9c.py apply
import sys, json, pathlib
HERE = pathlib.Path(__file__).resolve().parent
ROOT = pathlib.Path('<manager's machine>/repos')
MODE = sys.argv[1]
assert MODE in ('check', 'apply')
KITS = {'S': 'Swamp-Temple-Expedition', 'D': 'Desert-Tomb-Expedition'}
FORBIDDEN = '"\\`'
done = []

def rep(s, old, new, what):
    assert isinstance(s, str), what
    assert s.count(old) == 1, (what, 'old found', s.count(old), old[:70])
    assert old != new
    added = new.replace(old, '') if old in new else new
    assert not any(ch in added for ch in FORBIDDEN), (what, 'the new text holds a quote, a backslash or a backtick')
    done.append(what)
    return s.replace(old, new)

REMAKE_OLD = "one remake of each test file that failed a check"
REMAKE_NEW = "one remake of each take of the test list that failed a check"

def edit(c, k):
    e = c['elevenlabs']
    # C221: the hold of the opener check, where the buyer reads it
    e['orderNote'] = rep(e['orderNote'],
        "Row 1 starts when cap and heldForNotes each hold a number in this file and the private sound repo exists (sourceRepo); it is started at the start of Phase 2.",
        "Row 1 starts when cap and heldForNotes each hold a number in this file, the private sound repo exists (sourceRepo) and no hold of the opener check stands (capNote); it is started at the start of Phase 2.",
        'orderNote: the hold of the opener check (C221)')
    e['capNote'] = rep(e['capNote'],
        "sets cap to it and with it heldForNotes and the test list (kit/08-BUILD-ORDER.md, Phase 0).",
        "sets cap to it and with it heldForNotes and the test list (kit/08-BUILD-ORDER.md, Phase 0). That is a hold of the opener check, and so is a missing sentence on the private sound repo: the lead writes it on the Opener hold line under Status in kit/PROGRESS.md, npm run sound makes no paid call unless that line reads none, and a hold written there is changed to none only on the manager's addendum.",
        'capNote: the hold of the opener check (C221)')
    # C223: Review stop 3 delivered again
    c['review']['note'] = rep(c['review']['note'],
        "His approval reaches this file only by the manager's addendum (elevenlabs.soundTest.approvedWords).",
        "His approval reaches this file only by the manager's addendum (elevenlabs.soundTest.approvedWords). Stop 3 is delivered again, with a new whole-film preview, where the film changes after a delivery without a note of his: rows 2 to 5 bought and placed, or the cut re-timed to his music file. The final render waits for his answer to the latest delivery. Where the film of stop 3 carries no generated sound, or not all of it, its block says so in one line, and why; where no more can be bought as things stand, the same line says that the final film is rendered that way if he approves (kit/08-BUILD-ORDER.md, The three review stops).",
        'review.note: stop 3 delivered again (C223; what his approval is taken for, C225)')
    # C224: the price rule as priceTest has it; what row 1 remakes
    n = e['soundTest']['note']
    n = rep(n, "If the price charged differs from statedPrices, buying stops and the manager resizes cues by addendum so that the test fits the first cap (priceTest).",
        "If the price charged on the first call on either sound model differs from statedPrices by one credit or more, buying stops and the manager resizes cues by addendum so that the test fits the first cap (priceTest).",
        'soundTest.note: the price rule (C224)')
    n = rep(n, REMAKE_OLD, REMAKE_NEW, 'soundTest.note: what row 1 remakes (C224)')
    e['soundTest']['note'] = n
    assert isinstance(e['order'], list) and len(e['order']) == 7
    e['order'][0] = rep(e['order'][0], REMAKE_OLD, REMAKE_NEW, 'order row 1: what row 1 remakes (C224)')
    return c

def main():
    for k, repo in KITS.items():
        done.clear()
        p = (HERE / 'preview' / k / 'config/showcase.json') if MODE == 'check' else (ROOT / repo / 'planning/kit-draft/config/showcase.json')
        raw = p.read_text(encoding='utf-8')
        c = json.loads(raw)
        assert json.dumps(c, indent=2, ensure_ascii=False) + '\n' == raw, 'config does not round-trip before the edit'
        assert 'One exception: the remakes his notes at Review stop 2 ask for are row 7' in c['elevenlabs']['orderNote'], 'config9c.py has not run yet'
        c = edit(c, k)
        out = json.dumps(c, indent=2, ensure_ascii=False) + '\n'
        assert json.loads(out) == c
        assert '<FILL' not in out
        assert REMAKE_OLD not in out
        p.write_text(out, encoding='utf-8')
        print(f'{MODE.upper()} {k}: {len(done)} edits; written to {p}')
        for d in done: print('   ', d)

main()
