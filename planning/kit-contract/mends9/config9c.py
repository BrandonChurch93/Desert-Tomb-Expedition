#!/usr/bin/env python3
# Ninth round, after the read of the previews (C215 to C218, C220): the manager's own edits to config/showcase.json of both kits.
# usage: config9c.py check | apply
#   check  works on mends9/preview/<S|D>/config/showcase.json, after preview.py and config9b.py check
#   apply  works on the kit drafts in the two clones, after engine.py apply and config9b.py apply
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

def edit(c, k):
    e = c['elevenlabs']
    # C215: an opener whose ElevenLabs line names a smaller number, or none
    e['capNote'] = rep(e['capNote'],
        "no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum (kit/08-BUILD-ORDER.md, Phase 0).",
        "no paid call is made until the manager's addendum, which, where the line names a number, sets cap to it and with it heldForNotes and the test list (kit/08-BUILD-ORDER.md, Phase 0).",
        'capNote: the opener (C215)')
    # C216: the price test
    n = e['priceTest']['note']
    n = rep(n, "What was charged is compared with statedPrices.soundCreditsPerSecond times the seconds asked for; the first call on the other model is compared the same way. If either differs, buying stops,",
        "That call is the model test's own clip of that sound on that model and is not bought a second time. What was charged is compared with statedPrices.soundCreditsPerSecond times the seconds asked for; a difference of less than one credit is the account's rounding, is logged, and does not stop the buying; the first call on the other model is compared the same way. If either differs by one credit or more, buying stops,",
        'priceTest.note (C216)')
    e['priceTest']['note'] = n
    assert e['priceTest']['seconds'] == 1.5 and e['priceTest']['plannedCredits'] == 17 and e['statedPrices']['soundCreditsPerSecond'] == 11
    # C217: the one exception to the order
    e['orderNote'] = rep(e['orderNote'],
        "Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order.",
        "Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order. One exception: the remakes his notes at Review stop 2 ask for are row 7, and they are bought at once, while rows 2 to 5 still wait.",
        'orderNote (C217)')
    # C218, C220: the ignore file; how the live world gets the pack index
    n = e['sourceRepo']['note']
    n = rep(n, "and clones it at path, which this repo ignores.",
        "and clones it at path, which this repo ignores (.gitignore at the root ships with the kit and holds the lines audio/private/ and public/audio/; the lead checks both before the clone).",
        'sourceRepo.note: the ignore file (C218)')
    n = rep(n, "packIndex is the pack index: a text file in this repo that names each pack, each sound in it, and that sound's start and length.",
        "packIndex is the pack index: a text file in this repo that names each pack, each sound in it, and that sound's start and length. The world's code imports it at build time.",
        'sourceRepo.note: the pack index (C220)')
    e['sourceRepo']['note'] = n
    return c

def main():
    for k, repo in KITS.items():
        done.clear()
        p = (HERE / 'preview' / k / 'config/showcase.json') if MODE == 'check' else (ROOT / repo / 'planning/kit-draft/config/showcase.json')
        raw = p.read_text(encoding='utf-8')
        c = json.loads(raw)
        assert json.dumps(c, indent=2, ensure_ascii=False) + '\n' == raw, 'config does not round-trip before the edit'
        assert c['elevenlabs']['sourceRepo'].get('packIndex') == 'audio/packs.json', 'config9b.py has not run yet'
        c = edit(c, k)
        out = json.dumps(c, indent=2, ensure_ascii=False) + '\n'
        assert json.loads(out) == c
        assert '<FILL' not in out
        p.write_text(out, encoding='utf-8')
        print(f'{MODE.upper()} {k}: {len(done)} edits; written to {p}')
        for d in done: print('   ', d)

main()
