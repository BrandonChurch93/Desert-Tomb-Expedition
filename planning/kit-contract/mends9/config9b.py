#!/usr/bin/env python3
# Ninth round, last pass (C207, and the wording of NINTH-ROUND-3.md for the Desert's look key):
# the manager's own edits to config/showcase.json of both kits.
# usage: config9b.py check | apply
#   check  works on mends9/preview/<S|D>/config/showcase.json (the config as the writers' mends leave it; run preview.py first)
#          and writes the result back into the preview only
#   apply  works on the kit drafts in the two clones (run after engine.py apply)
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
    assert not any(ch in new for ch in FORBIDDEN), (what, 'the new text holds a quote, a backslash or a backtick')
    done.append(what)
    return s.replace(old, new)

def edit(c, k):
    e = c['elevenlabs']
    # ---- capNote
    n = e['capNote']
    n = rep(n, "The cap is the most credits this project may spend, and it exists only when Brandon has stated it.",
            "The cap is the most credits this project may spend. No cap exists without Brandon's words: capWords holds them, and says where the number in force is not one he named himself.",
            'capNote: opening')
    n = rep(n, "and buys nothing more on rows 2 to 5 until the addendum; no other work waits (kit/12-SOUND.md, 5. Spending).",
            "and buys nothing more on rows 2 to 5 until the addendum; no other work waits. Row 1 goes on: the sound test is how he hears both models (kit/12-SOUND.md, 5. Spending).",
            'capNote: row 1 goes on')
    n = rep(n, "Where the opener names a smaller number than cap, no paid call takes the running total past the opener's number until the manager's addendum (kit/08-BUILD-ORDER.md, Phase 0).",
            "Where the ElevenLabs line of the opener he pasted names a smaller number than cap, or no number, no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum (kit/08-BUILD-ORDER.md, Phase 0).",
            'capNote: the opener')
    e['capNote'] = n
    # ---- keysPendingWords
    c['keysPendingWords'] = rep(c['keysPendingWords'],
            "On that word every picture that stood in keysPending is a key (keys), and keysPending is empty. A picture the manager adds later comes by addendum, and stands in keysPending until Brandon has seen it.",
            "The manager moved every picture that stood in keysPending to keys on Dec 2, 2026, before a build had started, and each unit's pictures from its pending list to its keys list (units), so that the kit he starts is the kit his paste speaks of; keysPending is empty and so is every pending list. A picture the manager adds later comes by addendum, and stands in keysPending until Brandon's own words on it are in the config.",
            'keysPendingWords: the end')
    # ---- soundTest.note
    n = e['soundTest']['note']
    n = rep(n, "credits are counted from sound/cues.json at statedPrices: modelTest, bracketTest and list add up to planned; limit is cap less heldForNotes, and what is left under it pays the remakes of row 1.",
            "credits are counted at statedPrices: modelTest and list from sound/cues.json at statedPrices.soundCreditsPerSecond, and bracketTest is bracketTest.plannedCredits; the three add up to planned; limit is cap less heldForNotes, and what is left under it pays the remakes of row 1.",
            'soundTest.note: credits')
    n = rep(n, "Rows 2 to 5 are bought only once approvedWords holds his words (capNote).",
            "Rows 2 to 5 are bought only once approvedWords holds his words (capNote): it holds them when it does not begin with the words Not approved yet.",
            'soundTest.note: approvedWords')
    e['soundTest']['note'] = n
    assert e['soundTest']['approvedWords'].startswith('Not approved yet.')
    cr = e['soundTest']['credits']
    assert cr['modelTest'] + cr['bracketTest'] + cr['list'] == cr['planned'], cr
    assert cr['bracketTest'] == e['bracketTest']['plannedCredits']
    assert cr['limit'] == e['cap'] - e['heldForNotes']
    # ---- sourceRepo
    sr = e['sourceRepo']
    assert list(sr.keys()) == ['name', 'private', 'path', 'folders', 'note'], list(sr.keys())
    assert list(sr['folders'].keys()) == ['source', 'ship', 'packs', 'videos', 'music'], sr['folders']
    sr['folders'] = {'source': sr['folders']['source'], 'ship': sr['folders']['ship'], 'packs': sr['folders']['packs'],
                     'videos': sr['folders']['videos'], 'mix': 'mix', 'music': sr['folders']['music']}
    n = sr['note']
    n = rep(n, "The lead creates it in Phase 0, on the word of the opener's sentence that names it, and clones it at path, which this repo ignores.",
            "The lead creates it in Phase 0, on the word of the opener's sentence that names it, and clones it at path, which this repo ignores. Where that sentence is missing from the opener he pasted, the repo is not created and no paid call is made until the manager's addendum (kit/08-BUILD-ORDER.md, Phase 0).",
            'sourceRepo.note: the missing sentence')
    n = rep(n, "the packs, the samplers and the videos of the sound test, and his music file unchanged.",
            "the packs, the samplers and the videos of the sound test, the stems and the mixed soundtracks, and his music file unchanged.",
            'sourceRepo.note: folders')
    n = rep(n, "The live world loads packs: several sounds in one file, with an index, each no larger than repo.hostedFileMaxMb, copied into public/audio/ at build time; public/audio/ is ignored by this repo too.",
            "The live world loads packs: several sounds in one file, each no larger than repo.hostedFileMaxMb, copied into public/audio/ at build time; public/audio/ is ignored by this repo too. No pack holds one sound alone. packIndex is the pack index: a text file in this repo that names each pack, each sound in it, and that sound's start and length.",
            'sourceRepo.note: packs')
    n = rep(n, "the rows of ASSETS.md and the pack index.",
            "the rows of ASSETS.md and the pack index (packIndex).",
            'sourceRepo.note: text only')
    e['sourceRepo'] = {'name': sr['name'], 'private': sr['private'], 'path': sr['path'], 'folders': sr['folders'],
                       'packIndex': 'audio/packs.json', 'note': n}
    # ---- bracketTest.note
    e['bracketTest']['note'] = rep(e['bracketTest']['note'],
            "its clips are heard in the sound test and nowhere else, and none ships in the world or in the film (voice stays none).",
            "its clips are heard in the sound test and nowhere else, and none ships in the world or in the film (voice stays none). The three clips are kept as they came, each with its results of the checks (checks) on its record, and none is made again; the rules of a sound-effects call, a set length and a set ending among them, are not asked of them.",
            'bracketTest.note: the clips')
    # ---- mix.note
    c['mix']['note'] = rep(c['mix']['note'],
            "settled by Brandon's ear at Review stop 3, in the whole-film preview, the first mix he hears.",
            "settled by Brandon's ear at Review stop 3, in the whole-film preview, the first mix he hears; the videos of the sound test and the samplers are single sounds, not a mix.",
            'mix.note')
    # ---- review.note
    c['review']['note'] = rep(c['review']['note'],
            "What waits at stop 2 is everything after the sound test: rows 2 to 5 of elevenlabs.order, and the full cap (elevenlabs.capAfterSoundTest).",
            "What waits at stop 2 is everything after the sound test: rows 2 to 5 of elevenlabs.order, and the full cap (elevenlabs.capAfterSoundTest); and while those rows wait for his approval, the final render and BUILD COMPLETE wait for them (kit/08-BUILD-ORDER.md, The three review stops).",
            'review.note')
    # ---- music.note
    c['music']['note'] = rep(c['music']['note'],
            "what its licence allows for the file published by itself is not known to the build (the manager's call (Dec 2, 2026)).",
            "what its licence allows for the file published by itself is not known to the build (the manager's call (Dec 2, 2026)). Where the private sound repo does not exist when his file arrives, the file is kept at the same path in the lead's workspace, which this repo ignores, and is pushed once the repo exists; it is never committed to this repo.",
            'music.note')
    # ---- the Desert's look key
    if k == 'D':
        assert 'wordsReading' in c['keys']['LOOK']
        c['keys']['LOOK']['note'] = rep(c['keys']['LOOK']['note'],
            "Brandon's own pick, of Dec 1, 2026, and the target of the look.",
            "One of the two pictures Brandon named as his favorites on Dec 1, 2026 (words); the manager took it as the single target, because Brandon said he could not tell the two apart (wordsReading). It is the target of the look.",
            'keys.LOOK.note (Desert)')
    else:
        assert 'wordsReading' not in c['keys']['LOOK']
    assert 'units' not in c['keys']['LOOK']
    return c

def main():
    for k, repo in KITS.items():
        done.clear()
        p = (HERE / 'preview' / k / 'config/showcase.json') if MODE == 'check' else (ROOT / repo / 'planning/kit-draft/config/showcase.json')
        raw = p.read_text(encoding='utf-8')
        c = json.loads(raw)
        assert json.dumps(c, indent=2, ensure_ascii=False) + '\n' == raw, 'config does not round-trip before the edit'
        assert 'packIndex' not in c['elevenlabs']['sourceRepo'], 'already applied'
        # the three mends of the config's own writer must be in (the engine, or the preview, has applied them)
        assert "hours is settled by Brandon's words of Dec 2, 2026 (pickedOn)" in c['quality']['note'], 'the config writer\'s mends are not in yet'
        c = edit(c, k)
        out = json.dumps(c, indent=2, ensure_ascii=False) + '\n'
        assert json.loads(out) == c
        assert '<FILL' not in out
        p.write_text(out, encoding='utf-8')
        print(f'{MODE.upper()} {k}: {len(done)} edits; written to {p}')
        for d in done: print('   ', d)

main()
