#!/usr/bin/env python3
# Ninth round: the manager's own edits to the data files of both kit drafts.
#   config/showcase.json   the slots, the caps, the sound test, the bracket test, where the sound files live, the keys
#   kit/CLOCK.json         the quality hours
#   sound/cues.json        its status and the test list (and its two copies under planning/)
#   references/approved/   the pictures of the final set, copied byte for byte, with MANIFEST.sha256
# usage: config9.py check | apply
import sys, json, pathlib, hashlib, shutil, subprocess, os, math
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from words9 import *

ROOT = pathlib.Path('<manager's machine>/repos')
WS_PLANNING = pathlib.Path('<manager's machine>/planning')
MC = "the manager's call (Dec 2, 2026)"
MODE = sys.argv[1]

P = {
 'S': dict(repo='Swamp-Temple-Expedition', name='Swamp Temple Expedition', sound_repo='Swamp-Temple-Expedition-Sound',
           test='A04 A07 L01 L02 L05 L10 L11 C01 C05 C11 C12 C16 C17 C19 F02 F03 F04 F05 F06 F08 F09 F10 F15 F16 H02 H04 H05 H06 H07 H09 H12 H15 H17 H18 H20 H21 P02 P03 P07 P11 P13 P14 M01 M02 M05 M06 M09 M10 M11 M14 E01 E06 E08 E11 E12 B01 B02 U03 U04 U05'.split(),
           key_events="the round door, the log run, the spider, the rings, the idol and the escape (the Sound List's words; they are in groups M, C, P and E)"),
 'D': dict(repo='Desert-Tomb-Expedition', name='Desert Tomb Expedition', sound_repo='Desert-Tomb-Expedition-Sound',
           test='A04 A08 A19 L01 L05 L06 L08 L09 L10 C01 C03 C04 C05 C09 C10 C12 F01 F02 F03 F04 F06 F07 F10 H01 H04 H05 H07 H08 H09 H10 H13 H15 H16 H17 H18 H19 H26 P01 P04 P07 P10 P11 P12 P17 P18 P25 M01 M04 M05 M06 M09 M15 M18 M22 M24 M28 M32 M33 E02 E03 E05 E07 E10 E13 U03 U04 U06'.split(),
           key_events="the slab, the darts, the oil fire, the mirrors and door, the bridge and blades, the ceiling, the scorpion, the sarcophagus and the escape (the Sound List's words; they are in groups M, C and E)"),
}
FIRST_CAP, FULL_CAP, HELD_FIRST, HELD_FULL = 3000, 15000, 600, 2000
BRACKET_CHARS, BRACKET_RATE = 60, 0.4483

def up(x): return int(math.floor(x + 0.5))   # the kit rounds a half up
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def after(d, key, new, value):
    out = {}
    for k, v in d.items():
        out[k] = v
        if k == key: out[new] = value
    assert new in out, (key, new)
    return out
def clock():
    return subprocess.check_output(['date', '+%-I:%M %p'], env=dict(os.environ, TZ='America/Boise')).decode().strip()

def rest(account_sentence, own, opener, tail=''):
    return (HEAD + " " + account_sentence + " " + READBACK + q(own) + " " + NOANS + " " + opener + tail)

def edit_config(c, cues, proj):
    name = proj['name']
    # ---------------- the hold
    assert c['hold']['liftedWords'].startswith('<FILL'), 'already applied?'
    c['hold'] = {
     'liftedWords': (HEAD + " The manager's reply began, in " + OWN + q(M1) + " His answer names the plan and asks for the builds to begin once it is done: that is his word lifting the hold. "
                     + READBACK + q(R4) + " " + NOANS + " So the opener he pastes says it too (kit/10-KICKOFF.md, Start the build: The hold on the final plan is lifted.), and his paste is his word for it."),
     'exchange': [
        B1042 + ", to the manager, whole, in its three paragraphs: " + MSG1042,
        ACCOUNT,
        B1050 + ", in answer: " + q(W4),
        ("The manager's read-back to him, 10:50 to 10:53 AM MT, Dec 2, 2026, four lines, each in " + OWN + q(R1) + " " + q(R2) + " " + q(R3) + " " + q(R4)
         + " Brandon has not answered it. Silence is not his yes: what the read-back settles beyond his own words is named in the opener he pastes (kit/10-KICKOFF.md, Start the build), and his paste is his word for it."),
     ],
     'note': ("Brandon held the final plan on Dec 1, 2026. 3:29 PM MT: \"Hold off on writing the finalize plan\". 7:06 PM MT: \"let's just hold off on the final plan so all questions have been answered\". "
              "He lifted the hold on Dec 2, 2026, 10:50 AM MT: his words, and what they answer, are in liftedWords, and the whole exchange of that morning is in exchange, in order. "
              "Only his own words lift a hold of his. A yes to the pictures, to the numbers or to the review stops is not that word. "
              "The kit was made final by the manager on Dec 2, 2026, after that word. The start check stays as a rule (kit/08-BUILD-ORDER.md, Before Phase 0, in every task): "
              "nothing starts from a kit whose liftedWords does not hold his words with their date. " + MC[0].upper() + MC[1:] + "."),
    }
    # ---------------- the quality hours
    three = ("By the manager's own account of that reply, which is not kept word for word past its opening, it listed three numbers as still his: "
             "36 hours of quality time each, one 4K film each, and three review stops each.")
    c['quality']['hours'] = 36
    c['quality']['pickedOn'] = rest(three + " He named no number of hours himself: 36 is the manager's recommendation of Dec 1, 2026, and his answer is his yes to it.", R2,
                                    "So the opener he pastes names the number (kit/10-KICKOFF.md, Start the build: Quality clock: 36 hours), and his paste is his word for it.")
    old = "hours is Brandon's to pick and is the only clock of the build (kit/CLOCK.json); no phase has an hour box."
    assert old in c['quality']['note']
    c['quality']['note'] = c['quality']['note'].replace(old, "hours is Brandon's pick (pickedOn) and is the only clock of the build (kit/CLOCK.json); no phase has an hour box.")
    # ---------------- the review stops
    c['review']['words'] = rest("By the manager's own account of that reply, which is not kept word for word past its opening, it listed three review stops each as still his and named them: "
                                "the first finished area, his sound test, the whole piece. The second is his own idea: the second paragraph of his 10:42 AM MT message, above, asks for a sound test he can listen to before more is spent. "
                                "He did not name the number of stops himself: three is the manager's proposal of Dec 1, 2026, and his answer is his yes to it.", R2,
                                "So the opener he pastes names the three (kit/10-KICKOFF.md, Start the build: Review stops), and his paste is his word for them.")
    s2 = c['review']['stops'][1]
    assert s2['id'] == 2 and s2['phase'] == 5
    s2['phase'] = 2
    s2['shows'] = "the sound test: the model test, marked A and B, with no model name; the bracket test, named as what it is; one sampler for each group of the test list; the credits spent of the first cap"
    s2['holds'] = "every further paid ElevenLabs call, except the remakes his own notes on the test ask for"
    n = c['review']['note']
    a = "The three stops are the manager's proposal (Dec 1, 2026), pending Brandon's word in review.words."
    b = "By stop 2 the first pass and its remakes are bought; what waits there is the credits kept for his notes (elevenlabs.heldForNotes). The words of stops 1 and 2 are the manager's call (Dec 2, 2026)."
    assert n.count(a) == 1 and n.count(b) == 1 and n.endswith(b)
    n = n.replace(a, "The three stops are the manager's proposal of Dec 1, 2026, settled by Brandon's words of Dec 2, 2026 (review.words); the second, the sound test, is his own (elevenlabs.capWords).")
    n = n.replace(b, "Stop 2 is the sound test (elevenlabs.soundTest). It is delivered in the first status after row 1 of elevenlabs.order ends, in Phase 2 or in whatever phase the build then is; "
                     "the numbers of the stops are names and not an order, and stop 2 is likely to reach him before stop 1. What waits at stop 2 is everything after the sound test: rows 2 to 5 of elevenlabs.order, and the full cap (elevenlabs.capAfterSoundTest). "
                     "His approval reaches this file only by the manager's addendum (elevenlabs.soundTest.approvedWords). "
                     "At a review stop no picture or video sent is taller than about 1.5 times its width, and the REVIEW block, with its one question, is the first message of the stop. "
                     "The words of stops 1 and 2, and how a stop is shown, are the manager's call (Dec 2, 2026).")
    c['review']['note'] = n
    # ---------------- the pictures: every picture of the final set is a key
    look = c['keys']['LOOK']
    a = "Brandon's own pick, and the only key until his last look (keysPendingWords). The file is copied from now to file, with references/approved/MANIFEST.sha256, when the kit is made final."
    assert look['note'] == a
    look['note'] = ("Brandon's own pick, of Dec 1, 2026, and the target of the look. It was the only key until Dec 2, 2026 (keysPendingWords). "
                    "The file was copied from now to file, byte for byte, with references/approved/MANIFEST.sha256, when the kit was made final (Dec 2, 2026).")
    newkeys = {'LOOK': look}; names = {look['file'].split('/')[-1]}
    for k, v in c['keysPending'].items():
        fn = v['file'].split('/')[-1]
        assert fn not in names, fn
        names.add(fn)
        assert v['file'].startswith('references/drafts/'), v['file']
        e = {'file': 'references/approved/' + fn, 'now': v['file'], 'sha256': v['sha256'], 'shows': v['shows'], 'units': v['units']}
        if 'note' in v: e['note'] = v['note']
        assert set(v) <= {'file', 'sha256', 'shows', 'units', 'note'}, (k, set(v))
        newkeys[k] = e
    if proj['repo'].startswith('Swamp'):
        a = "Changed in round 3. The idol's form is the one item the manager flagged for Brandon."
        assert newkeys['S12b']['note'] == a
        newkeys['S12b']['note'] = "Changed in round 3. The idol's form was the one item the manager flagged for Brandon; it is kept as this picture shows it (world.openArt)."
        assert c['world']['openArt'].startswith('Open art item for Brandon')
        c['world']['openArt'] = ("Closed. The one art item that was open for Brandon was the form of the idol in S12b, shown to him on Dec 1, 2026; the manager recommended keeping it. "
                                 "S12b is a key of the final picture set (keysPendingWords), so the form is kept as the picture shows it. A note of his at a review stop can still change it.")
    for k, e in newkeys.items():
        for f in ('note', 'shows'):
            if f in e and k != 'LOOK':
                assert 'pending' not in e[f].lower() and 'last look' not in e[f].lower(), (k, e[f])
    c['keys'] = newkeys
    c['keysPending'] = {}
    c['keysPendingWords'] = rest(
        "The manager's reply listed what was left before the builds could start, in " + OWN + q(M2) + " The first line under that began, in " + OWN + q(M3) + " " + PAST
        + " By the manager's own account it offered him the words Pictures yes for the two sets and noted his words of Dec 1, 2026, 11:51 PM MT on the pictures he had just been sent. "
        "He did not use the offered words: his answer is a yes to the whole reply.", R1,
        "So the opener he pastes says it (kit/10-KICKOFF.md, Start the build: The final picture set of this project is approved, and its pictures are the targets.), and his paste is his word for it.",
        " On that word every picture that stood in keysPending is a key (keys), and keysPending is empty. A picture the manager adds later comes by addendum, and stands in keysPending until Brandon has seen it.")
    for u in c['units'].values():
        u['keys'] = list(u['keys']) + list(u['pending']); u['pending'] = []
    k = 0
    for s in c['settled']:
        f0 = s['from']
        f = f0.replace("rests on the pending scene pictures (keysPendingWords)", "rests on the scene pictures, keys of the final picture set (keysPendingWords)")
        f = f.replace(", a pending picture (keysPendingWords)", ", a key of the final picture set (keysPendingWords)")
        f = f.replace(", pending pictures (keysPendingWords)", ", keys of the final picture set (keysPendingWords)")
        assert 'pending' not in f, f
        if f != f0: k += 1
        s['from'] = f
    print('   settled points whose from changed:', k)
    a = "picture names the pending picture of the thing."
    assert c['hands']['note'].count(a) == 1
    c['hands']['note'] = c['hands']['note'].replace(a, "picture names the picture of the thing, a key of the final picture set (keysPendingWords).")
    a = "That answer covers what he had just been sent and nothing more: it settles no number and does not lift the hold."
    assert c['messages']['lookNote'].count(a) == 1
    c['messages']['lookNote'] = c['messages']['lookNote'].replace(a, "That answer covered what he had just been sent and nothing more: it settled no number and did not lift the hold.")
    # ---------------- the film
    assert c['film']['finalResolution'].startswith('<FILL')
    c['film']['finalResolution'] = '4K only'
    c['film'] = after(c['film'], 'finalResolution', 'finalResolutionWords',
        rest(three + " He did not name the resolution himself: one 4K film is the manager's recommendation of Dec 1, 2026, and his answer is his yes to it. Of the opener's four answers it is 4K only.", R2,
             "So the opener he pastes says it (kit/10-KICKOFF.md, Start the build: Final resolution: 4K only), and his paste is his word for it."))
    a = ("The resolution is asked first, before the final render, and only if finalResolution reads \"Ask before final render\"; the render host is asked in a later status, "
         "with the measured hours and the disk space each way (kit/08-BUILD-ORDER.md, Phase 7; the manager's call (Dec 2, 2026)).")
    assert c['film']['note'].endswith(a)
    c['film']['note'] = c['film']['note'].replace(a,
        "finalResolution reads 4K only (finalResolutionWords): each cut is rendered once, at 3840x2160, and no separate 1080p film is made. "
        "The resolution is asked before the final render only if finalResolution reads \"Ask before final render\", so it is not asked again; "
        "the render host is asked before the final render, with the measured hours and the disk space each way (kit/08-BUILD-ORDER.md, Phase 7; the manager's call (Dec 2, 2026)).")
    a = "The final size comes from film.finalResolution and is asked before the final render."
    assert c['formats']['note'].count(a) == 1
    c['formats']['note'] = c['formats']['note'].replace(a, "The final size comes from film.finalResolution, which reads 4K only: 3840x2160. It is not asked again before the final render.")
    # ---------------- the names of the files he receives
    ef = c['export']['files']
    ef = after(ef, 'soundModelTest', 'soundBracketTest', name + ' - Sound Bracket Test <NN> - 1280x720.mp4')
    ef = after(ef, 'soundBracketTest', 'soundTestSampler', name + ' - Sound Test <NN> - <Group> - 1280x720.mp4')
    c['export']['files'] = ef
    a = "for the final files it is the size asked before the final render (film.finalResolution)."
    b = "The rest are the planner's call (Dec 1, 2026), made on the same pattern."
    en = c['export']['note']
    assert en.count(a) == 1 and en.endswith(b)
    en = en.replace(a, "for the final files it is 3840x2160, because film.finalResolution reads 4K only.")
    en = en.replace(b, "soundModelTest, soundBracketTest and soundTestSampler are the videos of the sound test (Review stop 2), and soundSampler the samplers of everything kept: "
                       "like every file of sound alone they go to Brandon as attachments in the chat and are never committed to this repo or published at an address (kit/12-SOUND.md, 10. Where the sound files live). "
                       + b + " soundBracketTest and soundTestSampler are the manager's call (Dec 2, 2026).")
    c['export']['note'] = en
    # ---------------- the host
    a = "How the world runs on a real Quest is UNKNOWN and is the Quest stage's work."
    assert c['host']['note'].endswith(a)
    c['host']['note'] = c['host']['note'].replace(a,
        "The live address is deployed from the lead's workspace and carries the sound packs. A deploy made from this repo alone builds a silent world, because no generated sound is in this repo, and that is not a failure. "
        "How Brandon's own hosting gets the packs waits on his answer to the question of where generated sound may live (kit/12-SOUND.md, 10. Where the sound files live; the manager's call (Dec 2, 2026)). " + a)
    # ---------------- the music
    assert c['music']['sourceDir'] == 'audio/music/source'
    c['music']['sourceDir'] = 'audio/private/music/source'
    a = "The final render waits for his file."
    assert c['music']['note'].count(a) == 1
    c['music']['note'] = c['music']['note'].replace(a, a + " His file is kept unchanged in the private sound repo (sourceDir; elevenlabs.sourceRepo) and not in this repo: what its licence allows for the file published by itself is not known to the build (the manager's call (Dec 2, 2026)).")
    # ---------------- ElevenLabs
    e = c['elevenlabs']
    assert str(e['cap']).startswith('<FILL') and e['capWords'].startswith('Not set yet.') and str(e['heldForNotes']).startswith('Not set yet.')
    by = {r['id']: r for r in cues['cues']}
    rate = cues['rate_credits_per_second']; assert rate == e['statedPrices']['soundCreditsPerSecond'] == 11
    mt = e['modelTest']['totalCredits']
    assert mt == sum(2 * s['creditsPerModel'] for s in e['modelTest']['sounds'])
    for i in proj['test']: assert i in by, i
    assert len(set(proj['test'])) == len(proj['test'])
    assert not (set(proj['test']) & {'U01', 'U02'})
    lst = sum(by[i]['credits_each'] for i in proj['test']); secs = round(sum(by[i]['seconds'] for i in proj['test']), 1)
    br = up(3 * BRACKET_CHARS * BRACKET_RATE)
    planned = mt + br + lst; limit = FIRST_CAP - HELD_FIRST
    assert planned < limit, (planned, limit)
    groups = []
    for i in proj['test']:
        if by[i]['section'] not in groups: groups.append(by[i]['section'])
    assert groups == list(e['list']['groups'].keys()), (groups, list(e['list']['groups'].keys()))
    proj['numbers'] = dict(modelTest=mt, bracketTest=br, list=lst, cues=len(proj['test']), seconds=secs, planned=planned, limit=limit, left=limit - planned, groups=len(groups))
    e['cap'] = FIRST_CAP
    e['capWords'] = (B1042 + ", whole, in its three paragraphs: " + MSG1042 + " " + B1050 + ", in answer to the manager's reply of about 10:47 AM MT: " + q(W4)
        + " The full cap, 15,000, is his own number: it stands in capAfterSoundTest and is not in force. For the first cap he named no single number: his words, in the second paragraph, are " + q(W2PART)
        + ". 3,000 is the upper of the two, and it is the manager's recommendation. By the manager's own account of its reply, which is not kept word for word past its opening, "
        "the reply asked whether the first cap is 2,000 or 3,000, recommended 3,000, and said that 2,000 would be written if he named none. He named none: his answer is a yes to the whole reply. "
        + READBACK + q(R3) + " " + NOANS + " So 3,000 is inside his words and is what the manager told him; it is not his number. The opener he pastes names it (kit/10-KICKOFF.md, Start the build: ElevenLabs budget), "
        "he may change it there before he pastes, and his paste is his word for it. The cap goes to capAfterSoundTest only by the manager's addendum, after he has heard the sound test and approved it (soundTest.approvedWords).")
    e = after(e, 'capWords', 'capAfterSoundTest', FULL_CAP)
    e['capNote'] = (
        "The cap is the most credits this project may spend, and it exists only when Brandon has stated it. cap holds the cap in force: the first cap, for the sound test (capWords). The full cap is in capAfterSoundTest and is not in force. "
        "While cap holds no number, no call to ElevenLabs of any kind is made, not even a test (house rule 17): events are silent and everything that costs nothing is built. The same holds while heldForNotes holds no number (heldForNotesNote). "
        "Quality is never trimmed to fit the cap: no fewer files, no shorter versions, no dropped sounds, no cheaper settings. If what is to be bought cannot be finished inside the limit, calls stop before the call that would pass it, "
        "and the build reports what is unmade and what it would cost. Once a build has started, six keys change only by the manager's addendum, elevenlabs.cap, elevenlabs.capWords, elevenlabs.heldForNotes, elevenlabs.soundModel, "
        "elevenlabs.soundModelWords and elevenlabs.soundTest.approvedWords: a file in kit/addenda/ that quotes Brandon's own words with their date, committed together with the config change. "
        "The cap is raised only by the addendum that puts his approval of the sound test in soundTest.approvedWords; the same addendum sets cap to capAfterSoundTest, or to another number if he names one, and sets capWords and heldForNotes. "
        "npm run sound buys row 1 of order (the sound test) once this file holds both numbers and the private sound repo exists (sourceRepo); it buys rows 2 to 5 only once soundTest.approvedWords holds his words (orderNote). "
        "A cap or an approval typed in the build chat starts no buying: the builder logs his words with their time in kit/PROGRESS.md under Notes from Brandon, writes one FOR THE MANAGER: line, edits no config, buys nothing on it, and keeps building. "
        "A model named in the build chat changes no config either: the builder logs his words the same way, writes one FOR THE MANAGER: line, and buys nothing more on rows 2 to 5 until the addendum; no other work waits (kit/12-SOUND.md, 5. Spending). "
        "Where the opener names a smaller number than cap, no paid call takes the running total past the opener's number until the manager's addendum (kit/08-BUILD-ORDER.md, Phase 0). The manager's call (Dec 2, 2026).")
    e['heldForNotes'] = HELD_FIRST
    e['heldForNotesNote'] = (
        "The credits kept back for Brandon's notes. It is the manager's number, not Brandon's. Under the first cap it is 600: the sound test (row 1 of order) is bought inside cap less heldForNotes, 2,400 credits, "
        "and the 600 pay the remakes his notes on the test ask for. The addendum that raises the cap sets it to 2,000, the Sound List's number at a cap of 15,000 (the manager's proposal of Dec 1, 2026), "
        "or to another number in proportion to the cap Brandon gives (capNote; the manager's call (Dec 2, 2026)). While it holds no number, no call to ElevenLabs of any kind is made, as with the cap. "
        "The limit for rows 1 to 5 of order is cap less heldForNotes; for row 7 it is cap.")
    assert len(e['words']) == 3
    e['words'] = list(e['words']) + [B1042 + ", on brackets: " + q(W1), B1042 + ", on the budget and the sound test: " + q(W2)]
    e['soundModelWords'] = ("Brandon has named no model. The test list of the sound test and the first pass are bought on elevenlabs.soundModel, the manager's pick (Dec 2, 2026). "
        "He hears both sound-effects models in the sound test, marked A and B, before the first pass is bought. If Brandon names a model, its name goes in elevenlabs.soundModel and his words with their date go here, by the manager's addendum.")
    e['soundModelNote'] = (
        "soundModel is the manager's pick (Dec 2, 2026), made under Brandon's words of Dec 1, 2026, 3:44 PM MT (manager.words). No row of order waits for Brandon to choose a model. "
        "STATED in planning/ElevenLabs Sound Effects - Model and Price Research.md: eleven_text_to_sound_v2 is deprecated and is removed on March 1, 2027. "
        "The model test is part of the sound test (row 1 of order): the same three sounds on both models, bought once cap and heldForNotes each hold a number. Its clips go to Brandon at Review stop 2, marked A and B, with no model name. "
        "Which clip was which is told once he has answered Review stop 2, or sooner if he asks. If a clip on the model in use fails a check that the other model's clip passes, the builder writes one FOR THE MANAGER: line and buying goes on. "
        "Brandon may overrule by ear. If he names a model, the manager's addendum (kit/addenda/) sets soundModel and soundModelWords, committed together with the config change (capNote), and the first pass is bought on it. "
        "The takes of the test list already kept are made again on it only where he asks, from the credits of row 7; if he asks for more than those credits cover, the manager puts the cost to him once. "
        "If he names it in the build chat, the builder logs his words in kit/PROGRESS.md under Notes from Brandon, writes one FOR THE MANAGER: line, edits no config, and buys nothing more on rows 2 to 5 until the addendum; "
        "no other work waits (kit/12-SOUND.md, 5. Spending). STATED by ElevenLabs' own pages, which disagree: whether this model takes the loop switch. The test bed settles it by measuring the join.")
    # the sound test
    e = after(e, 'promptNote', 'soundTest', {
        'cues': proj['test'],
        'seconds': secs,
        'credits': {'modelTest': mt, 'bracketTest': br, 'list': lst, 'planned': planned, 'limit': limit},
        'approvedWords': ("Not approved yet. When Brandon has heard the sound test and approved it, his words with their date go here, by the manager's addendum, "
                          "which in the same commit sets cap, capWords and heldForNotes (capNote). Until then rows 2 to 5 of order are not bought."),
        'note': ("The sound test is Brandon's own (capWords): the first thing bought, and the first sound he hears, as videos. It is row 1 of order: the price test (priceTest), the model test (modelTest), "
                 "the bracket test (bracketTest), then one take of file 1 of every cue in cues, on soundModel, then, after the free fixes, one remake of each test file that failed a check. "
                 "cues is the manager's list (Dec 2, 2026): one file of each cue named, chosen so that every group and every kind of sound is heard. No cue leaves the sound list because of the test. "
                 "seconds is the length of the list, one file a cue. credits are counted from sound/cues.json at statedPrices: modelTest, bracketTest and list add up to planned; limit is cap less heldForNotes, "
                 "and what is left under it pays the remakes of row 1. A take of the test on soundModel, at its row's own length, that passes the checks counts as that row's file and is not bought again. "
                 "When row 1 ends the test goes to Brandon as Review stop 2 (review.stops): the model test, marked A and B; the bracket test, named as what it is; one sampler for each group of the test list; "
                 "the credits spent of the first cap. His notes on the test are worked at once inside the cap in force (row 7 of order), and the stop is delivered again with what changed. "
                 "Rows 2 to 5 are bought only once approvedWords holds his words (capNote). If the price charged differs from statedPrices, buying stops and the manager resizes cues by addendum so that the test fits the first cap (priceTest)."),
    })
    a = ("It is inside the cap. The clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name; they are not put on the Decision needed: line and he is not asked again. "
         "Which clip was which is told at Review stop 2, or sooner if he asks.")
    assert e['modelTest']['note'].count(a) == 1
    e['modelTest']['note'] = e['modelTest']['note'].replace(a, "It is part of the sound test (soundTest) and inside the first cap. The clips go to Brandon at Review stop 2, marked A and B, with no model name. "
                                                               "Which clip was which is told once he has answered Review stop 2, or sooner if he asks.")
    a = "If either differs, buying stops, the whole list is counted again at the charged price and the manager gets the numbers at once (kit/12-SOUND.md, 5. Spending)."
    assert e['priceTest']['note'].endswith(a)
    e['priceTest']['note'] = e['priceTest']['note'].replace(a, "If either differs, buying stops, the whole list and the sound test are counted again at the charged price and the manager gets the numbers at once; "
        "the manager then resizes the test list by addendum so that the sound test fits the first cap, and no cue leaves the sound list (kit/12-SOUND.md, 5. Spending).")
    ms = [s['cue'] for s in e['modelTest']['sounds']]
    e = after(e, 'priceTest', 'bracketTest', {
        'model': 'eleven_v4',
        'sounds': ms,
        'textMaxCharacters': BRACKET_CHARS,
        'voice': "the first voice of the account's own list",
        'creditsPerCharacter': BRACKET_RATE,
        'plannedCredits': br,
        'stopIfFirstCallOverCredits': 60,
        'words': B1042 + ": " + q(W1),
        'wordsReading': READING['W1'],
        'note': ("The bracket test is in the sound test because of his words (words). STATED on ElevenLabs' own pages, read by the manager Dec 2, 2026: eleven_v4 is a speech model, and it takes tags in square brackets; "
                 "the sound-effects generator has its own two models, takes a plain description, and its page says nothing of brackets (kit/12-SOUND.md, 1. What Brandon said, gives the pages). "
                 "So the same three sounds as the model test are each asked once of model, with a text that holds bracket tags only and no word to be spoken, no longer than textMaxCharacters, "
                 "in voice (reading the account's list of voices costs nothing). He hears each beside the same sound from the sound-effects model, each named plainly as what it is. "
                 "plannedCredits is three texts of textMaxCharacters at creditsPerCharacter, a price MEASURED on his account in another build (Nov 27, 2026: 26 credits for 58 characters on eleven_v4; "
                 "https://github.com/BrandonChurch93/Worst-Job-Application-Ever-2/blob/agent/merge55/audio/CREDITS.md) and STATED for this use. If the first call is charged more than stopIfFirstCallOverCredits credits, "
                 "the other two are not made and the manager is told in one FOR THE MANAGER: line. It is the only use of a speech model in the build: its clips are heard in the sound test and nowhere else, "
                 "and none ships in the world or in the film (voice stays none). If the account refuses the model or the call, the test is skipped with one FOR THE MANAGER: line and the rest of the sound test goes on. "
                 "Whether model gives a usable sound from tags alone is UNKNOWN: ElevenLabs' pages show sound tags inside spoken lines only. If Brandon likes the bracket way better, that is a note of his at Review stop 2, "
                 "and the manager answers it by addendum. The manager's call (Dec 2, 2026)."),
    })
    o = e['order']
    assert len(o) == 7 and o[0].startswith('1. The model test') and o[5].startswith('6. Stop: Review stop 2')
    assert o[2] == "3. One take of every Must file outside the beds, key events first: " + proj['key_events'] + ". Then the other Must rows in the order of sound/cues.json", o[2]
    e['order'] = [
        "1. The sound test (elevenlabs.soundTest), inside the first cap less heldForNotes: the price test, which is the first paid call; the model test (elevenlabs.modelTest), on both models; the bracket test (elevenlabs.bracketTest); "
        "one take of file 1 of every cue of elevenlabs.soundTest.cues, on elevenlabs.soundModel; then, after the free fixes, one remake of each test file that failed a check. Then Review stop 2: "
        "rows 2 to 5 are bought only once elevenlabs.soundTest.approvedWords holds Brandon's words",
        "2. One take of every file of every bed (group A) not yet kept",
        "3. One take of every Must file outside the beds not yet kept, key events first: " + proj['key_events'] + ". Then the other Must rows in the order of sound/cues.json",
        "4. One take of every Should file, then of every Could file, not yet kept",
        "5. Remakes of files that failed a check, only after the whole first pass",
        "6. No buying: the samplers of everything kept go to Brandon in the first status after row 5 ends, with the credits spent of the cap. It is not a stop and nothing waits for an answer",
        "7. Brandon's notes, in the order he gives",
    ]
    e['orderNote'] = (
        "The Sound List's own order of spending, with the sound test put first (the manager's call (Dec 2, 2026), on Brandon's words of Dec 2, 2026, 10:42 AM MT, in capWords). "
        "Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order. Row 1 starts when cap and heldForNotes each hold a number in this file and the private sound repo exists (sourceRepo); "
        "it is started at the start of Phase 2. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2), "
        "which reaches this file only by the manager's addendum (soundTest.approvedWords, capNote). Rows 1 to 5 are bought inside cap less heldForNotes, as those two keys then read; row 7 is bought inside cap. "
        "The same seven rows as the table in kit/12-SOUND.md, 5. Spending. Cues U01 and U02, the message sounds, are in no row while messages.look is floating words: they stay in sound/cues.json, are not bought, and their credits stay unspent.")
    e = after(e, 'orderNote', 'sourceRepo', {
        'name': proj['sound_repo'],
        'private': True,
        'path': 'audio/private',
        'folders': {'source': 'sfx/source', 'ship': 'sfx/ship', 'packs': 'packs', 'videos': 'videos', 'music': 'music/source'},
        'note': ("Where the generated sound files live, until Brandon has answered the question of where generated sound may live. The rule: no generated sound is committed to this repo as a file of its own, and none is published at an address by itself. "
                 "STATED in ElevenLabs' creative terms, Exhibit 4 (Sound Effects), section 2 (https://elevenlabs.io/creative-terms, read by the manager Dec 2, 2026): you may not \"make Output available as isolated audio files or samples, "
                 "or as part of any sound, sample, effects, or music library or other collection of sounds\". name is a private repo of Brandon's account. The lead creates it in Phase 0, on the word of the opener's sentence that names it, "
                 "and clones it at path, which this repo ignores. It is not the build repo, which stays public (repo.publicNote). folders are its folders: every take as bought, the files the world's packs are made from, the packs, "
                 "the samplers and the videos of the sound test, and his music file unchanged. No paid call is made until it exists and a test push to it has succeeded. The live world loads packs: several sounds in one file, with an index, "
                 "each no larger than repo.hostedFileMaxMb, copied into public/audio/ at build time; public/audio/ is ignored by this repo too. This repo keeps text only: audio/records/, audio/LEDGER.csv, the rows of ASSETS.md and the pack index. "
                 "Full text: kit/12-SOUND.md, 10. Where the sound files live. The manager's call (Dec 2, 2026)."),
    })
    c['elevenlabs'] = e
    return c

def edit_cues(cues, proj, stamp):
    n = proj['numbers']
    a = ("Draft. Nothing generated. No call to ElevenLabs of any kind is allowed, not even a test, until this project's config holds two numbers: Brandon's cap (elevenlabs.cap) "
         "and the credits kept for his notes (elevenlabs.heldForNotes), which the manager sets with the cap.")
    assert cues['status'] == a
    cues['status'] = ("Final, as the kit is (Dec 2, 2026). Nothing generated. No call to ElevenLabs of any kind is allowed, not even a test, until this project's config holds two numbers: the cap in force (elevenlabs.cap) "
                      "and the credits kept for his notes (elevenlabs.heldForNotes), which the manager sets with the cap. The config holds both: a first cap of 3,000 credits, for the sound test, and 600 kept for his notes. "
                      "The full cap, 15,000 (elevenlabs.capAfterSoundTest), comes into force only by the manager's addendum, after Brandon has heard the sound test and approved it. If this line and the config differ, the config wins.")
    cues['changed'] += (" December 2, 2026, " + stamp + " MT: the status no longer says Draft, and names the first cap and the full cap; sound_test was added, the manager's test list for Brandon's sound test "
                        "(elevenlabs.soundTest in config/showcase.json, which wins if the two differ); budget_note names the cap in force. No cue, count, length or credit changed.")
    a = ("The limits are two keys of config/showcase.json: elevenlabs.cap, which is Brandon's to give, and elevenlabs.heldForNotes, which the manager sets with the cap, in proportion to the cap he gives.")
    assert cues['budget_note'].count(a) == 1
    cues['budget_note'] = cues['budget_note'].replace(a,
        "The limits are two keys of config/showcase.json: elevenlabs.cap, the cap in force (the first cap, for the sound test, until the manager's addendum raises it to elevenlabs.capAfterSoundTest after Brandon has approved the sound test), "
        "and elevenlabs.heldForNotes, which the manager sets with the cap.")
    out = {}
    for k, v in cues.items():
        if k == 'cues':
            out['sound_test'] = {
                'cues': proj['test'], 'seconds': n['seconds'], 'list_credits': n['list'], 'model_test_credits': n['modelTest'], 'bracket_test_credits': n['bracketTest'], 'planned_credits': n['planned'],
                'note': ("The manager's test list for Brandon's sound test (Dec 2, 2026): one take of file 1 of each cue named, so that every group and every kind of sound is heard before more is bought. "
                         "list_credits is one file a cue at rate_credits_per_second; planned_credits adds the model test and the bracket test. The same list and numbers as elevenlabs.soundTest in config/showcase.json, which wins if the two differ. "
                         "No cue leaves the list because of the test."),
            }
        out[k] = v
    return out

def main():
    stamp = clock() if MODE == 'apply' else '{TCFG}'
    for key, proj in P.items():
        repo = ROOT / proj['repo']; kd = repo / 'planning/kit-draft'
        print('=====', proj['repo'])
        cp = kd / 'config/showcase.json'; raw = cp.read_text(encoding='utf-8'); c = json.loads(raw)
        assert json.dumps(c, indent=2, ensure_ascii=False) + '\n' == raw, 'config does not round-trip'
        qp = kd / 'sound/cues.json'; qraw = qp.read_text(encoding='utf-8'); cues = json.loads(qraw)
        assert json.dumps(cues, indent=1, ensure_ascii=False) == qraw, 'cues does not round-trip'
        copies = [repo / 'planning' / (proj['name'] + ' - Sound Cues.json'), WS_PLANNING / (proj['name'] + ' - Sound Cues.json')]
        for cpy in copies: assert cpy.read_text(encoding='utf-8') == qraw, cpy
        kp = kd / 'kit/CLOCK.json'; kraw = kp.read_text(encoding='utf-8'); ck = json.loads(kraw)
        assert json.dumps(ck, indent=2, ensure_ascii=False) + '\n' == kraw, 'CLOCK does not round-trip'
        c = edit_config(c, cues, proj)
        print('   numbers:', proj['numbers'])
        cues2 = edit_cues(cues, proj, stamp)
        assert str(ck['quality']['hours']).startswith('<FILL') and ck['quality']['pickedOn'].startswith('Not picked yet.')
        ck['quality']['hours'] = 36
        ck['quality']['pickedOn'] = c['quality']['pickedOn']
        # the pictures
        ap = repo / 'references/approved'
        todo = []
        for k, e in c['keys'].items():
            src = repo / e['now']; dst = repo / e['file']
            assert src.is_file(), src
            assert sha(src) == e['sha256'], (k, 'sha differs from the config')
            todo.append((k, src, dst, e['sha256']))
        print('   pictures to copy:', len(todo), '; total MB:', round(sum(s.stat().st_size for _, s, _, _ in todo) / 1e6, 1), '; largest MB:', round(max(s.stat().st_size for _, s, _, _ in todo) / 1e6, 1))
        left = [s for s in json.dumps(c, ensure_ascii=False).split('"') if '<FILL' in s]
        assert not left, left
        if MODE != 'apply': continue
        ap.mkdir(parents=True, exist_ok=True)
        lines = []
        for k, src, dst, h in todo:
            shutil.copyfile(src, dst)
            assert sha(dst) == h
            lines.append(h + '  ' + dst.name)
        (ap / 'MANIFEST.sha256').write_text('\n'.join(sorted(lines, key=lambda l: l.split('  ', 1)[1])) + '\n', encoding='utf-8')
        cp.write_text(json.dumps(c, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
        kp.write_text(json.dumps(ck, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
        qtxt = json.dumps(cues2, indent=1, ensure_ascii=False)
        for p in [qp] + copies: p.write_text(qtxt, encoding='utf-8')
        print('   written; stamp', stamp)
    if MODE == 'apply': (HERE / 'TCFG.txt').write_text(stamp)

main()
