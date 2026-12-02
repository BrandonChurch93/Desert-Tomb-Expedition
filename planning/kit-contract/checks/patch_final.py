#!/usr/bin/env python3
"""Brings check_kits.py to the final state of the kits (ninth round, Dec 2, 2026). Run once, from kitgen/checks/.
Every old text must stand exactly once in check_kits.before-final.py; the result is written to check_kits.py."""
from pathlib import Path
here = Path(__file__).resolve().parent
src = (here/'check_kits.before-final.py').read_text()
E = []
def rep(old, new): E.append((old, new))

rep(r'''"""Manager's cross-kit checks on both planning/kit-draft trees. Read-only."""''',
    r'''"""Manager's cross-kit checks on both kits, as made final on Dec 2, 2026. Read-only.
It reads a preview (KIT_PREVIEW=<folder that holds S/ and D/>), the draft folder, or, once the kit is at the root, the repo itself."""''')

rep(r'''             "what the credits kept for your notes are for", "Does the motion clip look like"]''',
    r'''             "what the credits kept for your notes are for", "Does the motion clip look like",
             # ninth round: the kit made final
             "Not set yet", "Draft. Nothing generated", "While liftedWords is open", "these six as they read", "The five slots a start needs",
             "Five open lines", "The sixth open line", "The first five", "after the final resolution, with the measured numbers",
             "its line under Status stays", "or the stop is owed as", "what making the whole first pass again on the other model would cost",
             "until Brandon gives a number", "any call to ElevenLabs needs the cap", "the account is not read while", "mean its pending picture"]''')

rep(r"""'sound/cues.json': 'c15da6e49d6e6f7a18fd742e9ced17da5ed5707030440f025b7f914899c7b879',""",
    r"""'sound/cues.json': '7a3e19ae08544a6dc17cc156f2a60c5f7067eebe506367cd3a254615a41d8146',""")
rep(r"""'sound/cues.json': 'cdb39f3e17193760987fa4228f74fba9ced3d60577d54d413a432c446fda3ccf',""",
    r"""'sound/cues.json': 'af92d66d0f1f87a800b4dcf117caabd714b9bea4629ed1b2a612b3b261f753eb',""")

rep(r'''KIT_TOP = {'AGENTS.md', 'README.md', 'kit', 'config', 'world', 'sound'}''',
    r'''KIT_TOP = {'AGENTS.md', 'kit', 'config', 'world', 'sound'}   # the README at the root is the repo's page; it is read apart (the root page, at the end)
PREVIEW = bool(os.environ.get('KIT_PREVIEW'))
# Brandon's words of Dec 2, 2026 (W1 to W4) and the manager's own words to him (M1 to M3, RB1 to RB4), as KIT-DESIGN.md, sections 4 and 4b, lists them
W1 = "For the sound on 11 labs, don't forget on model v4 were able to put brackets and explain the sounds like [this]"
W2 = "I think I'm OK with a 15,000 budget each. But I think we need to have a sound test upfront probably wants the first like a couple thousand tokens are spent. They can put together videos of the sound effects and I can listen to them before proving more budget spend so I think we need like a beginning cap of like two or 3000 and then once that sounds good and as approved then they get access to the full 15,000 to finish the project."
W3 = "I noticed that the chats aren't actually working? Is that because you're still riding the plan?"
W4 = "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan."
M1 = "Yes, that is the reason. The two project chats finished their part last night (pictures and maps) and have nothing to build from until the plan is final. The plans are written as drafts here and were checked through the night. They stay drafts under your hold from yesterday, and each build starts on your word."
M2 = "What is left before the builds can start, all yours:"
M3 = "The two final picture sets from last night."
RB1 = "Pictures: both final sets are approved and become the targets."
RB2 = "36 hours of quality time each, one 4K film each, three review stops each."
RB3 = "Sound: 15,000 credits each, with a first cap of 3,000 each for the sound test and the rest after you approve it."
RB4 = "Your hold on the final plans is lifted."
MGR = (M1, M2, M3, RB1, RB2, RB3, RB4)
W123 = f'"{W1}" "{W2}" "{W3}"'
YES = f'Brandon, Dec 2, 2026, 10:50 AM MT: "{W4}"'
SILENCE = "He has not answered the read-back, and silence is not his yes."
_here = Path(__file__).resolve().parent
_design = [q for q in (_here.parent/'KIT-DESIGN.md', _here/'KIT-DESIGN.md') if q.exists()]
if _design:
    _d = _design[0].read_text()
    for _n, _s in (('W1', W1), ('W2', W2), ('W3', W3), ('W4', W4), ('M1', M1), ('M2', M2), ('M3', M3), ('R1', RB1), ('R2', RB2), ('R3', RB3), ('R4', RB4)):
        if '"' + _s + '"' not in _d: P(f"the checker's own {_n} is not in {_design[0].name} word for word")
else: print('note: KIT-DESIGN.md is not beside the checks; the words the checker carries were not compared with it')
def strings_of(o, out):
    if isinstance(o, dict):
        for v in o.values(): strings_of(v, out)
    elif isinstance(o, list):
        for v in o: strings_of(v, out)
    elif isinstance(o, str): out.append(o)
    return out
def marked(t, at):
    """True if the quoted sentence that opens at t[at] stands straight after the words that mark it as the manager's own, alone or in a row of such sentences."""
    head = t[:at]
    while True:
        for s in MGR:
            q = '"' + s + '" '
            if head.endswith(q): head = head[:-len(q)]; break
        else: break
    return head.endswith("the manager's own words: ")''')

rep(r'''    if os.environ.get('KIT_PREVIEW'): kd = Path(os.environ['KIT_PREVIEW'])/('S' if name == 'swamp' else 'D')''',
    r'''    if PREVIEW: kd = Path(os.environ['KIT_PREVIEW'])/('S' if name == 'swamp' else 'D')''')

rep(r'''    want = {'README.md': 2, 'config/showcase.json': 6, 'kit/10-KICKOFF.md': 4, 'kit/CLOCK.json': 1}
    if slots != want: P('slots are', slots, 'expected', want)
    else: print('  slots ok:', slots)
    for k in ['hold.liftedWords', 'quality.hours', 'review.words', 'keysPendingWords', 'film.finalResolution', 'elevenlabs.cap']:
        try:
            v = get(cfg, k)
            if '<FILL' not in json.dumps(v): P('slot', k, 'is not a <FILL: ', str(v)[:80])
        except KeyError: P('slot key missing', k)''',
    r'''    if slots: P('open slots are left:', slots)
    else: print('  slots ok: none is left')
    # the stamp of the ninth round stands as {T9} in a preview only; no other stamp in braces is left anywhere
    for p in files(kd):
        if p.suffix not in ('.md', '.json'): continue
        t = p.read_text(errors='replace')
        for m in re.finditer(r'\{T\d*\}', t):
            if m.group(0) == '{T9}' and PREVIEW: continue
            P(f'the stamp {m.group(0)} is not filled in {p.relative_to(kd)}:{t.count(chr(10), 0, m.start()) + 1}')
    # what the slots hold now: the numbers
    for k, want in (('quality.hours', 36), ('film.finalResolution', '4K only'), ('elevenlabs.cap', 3000), ('elevenlabs.capAfterSoundTest', 15000), ('elevenlabs.heldForNotes', 600)):
        try:
            v = get(cfg, k)
            if v != want or type(v) is not type(want): P(k, 'is', repr(v)[:80], 'expected', repr(want))
        except KeyError: P('key missing', k)
    # what the slots hold now: the five that his answer of 10:50 AM MT fills. Each begins with his words, carries the message it answers whole,
    # says that the read-back is not answered, and names the line of the opener that his paste stands for
    yes = {'hold.liftedWords': [M1, RB4], 'quality.pickedOn': ['He named no number of hours himself', RB2], 'review.words': ['He did not name the number of stops himself', RB2],
           'keysPendingWords': [M2, M3, RB1, "until Brandon's own words on it are in the config"], 'film.finalResolutionWords': ['He did not name the resolution himself', RB2]}
    for k, extra in yes.items():
        try: v = str(get(cfg, k))
        except KeyError: P('key missing', k); continue
        if not v.startswith(YES + ' '): P(k, 'does not begin with his words of Dec 2, 2026, 10:50 AM MT, whole:', v[:80])
        if W123 not in v: P(k, 'does not carry his message of 10:42 AM MT whole, in its three paragraphs')
        if SILENCE not in v: P(k, 'does not say that he has not answered the read-back')
        if 'his paste is his word for' not in v or 'kit/10-KICKOFF.md, Start the build' not in v: P(k, 'does not name the line of the opener that his paste stands for')
        for w in extra:
            if w not in v: P(k, 'does not carry:', w[:70])
    cw = str(cfg['elevenlabs'].get('capWords', ''))
    if not cw.startswith('Brandon, Dec 2, 2026, 10:42 AM MT, whole, in its three paragraphs: ' + W123 + ' '): P('elevenlabs.capWords does not begin with his message of 10:42 AM MT, whole:', cw[:80])
    for w in (f'Brandon, Dec 2, 2026, 10:50 AM MT, in answer to the manager\'s reply of about 10:47 AM MT: "{W4}"', 'The full cap, 15,000, is his own number', 'For the first cap he named no single number',
              '"a beginning cap of like two or 3000"', RB3, SILENCE, 'it is not his number', 'he may change it there before he pastes, and his paste is his word for it'):
        if w not in cw: P('elevenlabs.capWords does not carry:', w[:70])
    ex = cfg.get('hold', {}).get('exchange')
    if not isinstance(ex, list) or len(ex) != 4: P('hold.exchange is not the four parts of the exchange of Dec 2, 2026')
    else:
        if not ex[0].startswith('Brandon, Dec 2, 2026, 10:42 AM MT, to the manager, whole, in its three paragraphs: ' + W123): P('hold.exchange, part 1, is not his message of 10:42 AM MT, whole')
        if any(w not in ex[1] for w in (M1, M2, M3)) or 'Past its opening that reply is not kept word for word.' not in ex[1] or "By the manager's own account" not in ex[1]: P("hold.exchange, part 2, does not hold the opening of the manager's reply and mark the rest as an account")
        if ex[2] != f'Brandon, Dec 2, 2026, 10:50 AM MT, in answer: "{W4}"': P('hold.exchange, part 3, is not his answer of 10:50 AM MT, whole:', ex[2][:80])
        if any(w not in ex[3] for w in (RB1, RB2, RB3, RB4)) or 'Brandon has not answered it. Silence is not his yes' not in ex[3] or 'his paste is his word for it' not in ex[3]: P('hold.exchange, part 4, is not the read-back with what rests on it')
    # a sentence of the manager's own stands only in quotes, and only straight after the words that mark it; 3,000 is never called his number
    for p in files(kd):
        if p.suffix not in ('.md', '.json'): continue
        texts = strings_of(json.load(open(p)), []) if p.suffix == '.json' else [p.read_text(errors='replace')]
        for t in texts:
            for s in MGR:
                for m in re.finditer(re.escape(s), t):
                    quoted = t[m.start()-1:m.start()] == '"' and t[m.end():m.end()+1] == '"'
                    if not quoted or not marked(t, m.start() - 1): P(f"a sentence of the manager's is not marked as the manager's own words in {p.relative_to(kd)}: {s[:50]}")
            for m in re.finditer(r'\b(his|your) number\b', t):
                if not t[:m.start()].endswith('not '): P(f'"{t[max(0, m.start()-60):m.end()]}" in {p.relative_to(kd)}: a number is called his')''')

rep(r'''    if e.get('soundModelWords') != "Brandon has named no model. The first pass is bought on elevenlabs.soundModel, the manager's pick (Dec 2, 2026). If Brandon names a model, its name goes in elevenlabs.soundModel and his words with their date go here, by the manager's addendum.": P('elevenlabs.soundModelWords:', e.get('soundModelWords'))''',
    r'''    if e.get('soundModelWords') != "Brandon has named no model. The test list of the sound test and the first pass are bought on elevenlabs.soundModel, the manager's pick (Dec 2, 2026). He hears both sound-effects models in the sound test, marked A and B, before the first pass is bought. If Brandon names a model, its name goes in elevenlabs.soundModel and his words with their date go here, by the manager's addendum.": P('elevenlabs.soundModelWords:', e.get('soundModelWords'))''')
rep(r'''    if e.get('heldForNotes') != "Not set yet. The manager sets it with the cap: by the same edit before a build has started, by the same addendum once one has. The manager's proposal in the Sound List (Dec 1, 2026) was 2,000 at a cap of 15,000.": P('elevenlabs.heldForNotes:', e.get('heldForNotes'))
    if not str(e.get('capWords', '')).startswith('Not set yet.'): P('elevenlabs.capWords:', e.get('capWords'))
    if not str(cfg['quality'].get('pickedOn', '')).startswith('Not picked yet.'): P('quality.pickedOn:', cfg['quality'].get('pickedOn'))''',
    r'''    aw = str(e.get('soundTest', {}).get('approvedWords', ''))
    if not aw.startswith('Not approved yet. '): P('elevenlabs.soundTest.approvedWords does not begin "Not approved yet.":', aw[:80])
    if 'Until then rows 2 to 5 of order are not bought.' not in aw: P('elevenlabs.soundTest.approvedWords does not say that rows 2 to 5 wait')
    for w in ('It is the manager\'s number, not Brandon\'s.', 'Under the first cap it is 600', '2,400 credits', 'The addendum that raises the cap sets it to 2,000'):
        if w not in str(e.get('heldForNotesNote', '')): P('elevenlabs.heldForNotesNote does not carry:', w)''')

rep(r'''        if path in ('references/approved', 'references/approved/MANIFEST.sha256', 'references/cache', 'references/working'): continue  # made on his words or by the build''',
    r'''        if path in ('references/cache', 'references/working'): continue  # made by the build
        if path == 'planning/kit-draft': continue  # named as the place where a kit must not sit; the folder goes when the kit moves to the root''')

rep(r'''    if len(row5) != 1 or 'owed' not in row5[0] or '`not reached`' not in row5[0] or 'Open items' not in row5[0]: P('kit/PROGRESS.md, Phase 5 row does not say owed / not reached / Open items')''',
    r'''    if len(row5) != 1 or 'No review stop' not in row5[0] or 'It is not a stop and nothing waits for an answer' not in row5[0] or '`elevenlabs.soundTest.approvedWords`' not in row5[0]: P('kit/PROGRESS.md, Phase 5 row does not say: no review stop / not a stop and nothing waits / approvedWords')''')

rep(r'''    need('one line under Open items', ['kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
    need('With no cap the silent events and the reason are logged as well.', ['kit/08-BUILD-ORDER.md'])
    need('or the stop is owed as `kit/08-BUILD-ORDER.md`, Phase 5, says', ['kit/07-QUALITY-BAR.md'])''',
    r'''    need('one line under Open items', ['kit/08-BUILD-ORDER.md'])
    need('With no cap the silent events and the reason are logged as well.', ['kit/08-BUILD-ORDER.md'])
    need("Where rows 2 to 5 still wait for Brandon's approval of the sound test, that is logged as `kit/08-BUILD-ORDER.md`, Phase 5, says", ['kit/07-QUALITY-BAR.md'])''')

rep(r'''    if hold.get('liftedWords') != "<FILL (Brandon's words, with date): his word lifting the hold on the final plan, in words that name it.>": P('hold.liftedWords is:', hold.get('liftedWords'))
    hn = str(hold.get('note', ''))
    for w in ('3:29 PM MT: "Hold off on writing the finalize plan"', '7:06 PM MT: "let\'s just hold off on the final plan so all questions have been answered"', 'A yes to the pictures, to the numbers or to the review stops is not that word.', 'While liftedWords is open nothing starts from the kit (kit/08-BUILD-ORDER.md, Before Phase 0, in every task).', "The manager's call (Dec 2, 2026)."):
        if w not in hn: P(f'hold.note does not carry: {w}')
    need('`hold.liftedWords`', ['AGENTS.md', 'kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md', 'kit/09-QA-GAUNTLET.md', 'kit/10-KICKOFF.md', 'kit/PROGRESS.md', 'README.md'])
    need('these six as they read', ['kit/08-BUILD-ORDER.md'])
    need('The five slots a start needs', ['kit/09-QA-GAUNTLET.md'])
    need('Five open lines', ['kit/10-KICKOFF.md']); need('The sixth open line', ['kit/10-KICKOFF.md'])
    need('The first five', ['kit/PROGRESS.md'])
    need('prints nothing, or only the ElevenLabs cap', ['README.md'])''',
    r'''    if list(hold.keys()) != ['liftedWords', 'exchange', 'note']: P('the keys of hold are:', list(hold.keys()))
    hn = str(hold.get('note', ''))
    for w in ('3:29 PM MT: "Hold off on writing the finalize plan"', '7:06 PM MT: "let\'s just hold off on the final plan so all questions have been answered"', 'He lifted the hold on Dec 2, 2026, 10:50 AM MT: his words, and what they answer, are in liftedWords, and the whole exchange of that morning is in exchange, in order.',
              'Only his own words lift a hold of his.', 'A yes to the pictures, to the numbers or to the review stops is not that word.', 'The kit was made final by the manager on Dec 2, 2026, after that word.',
              'The start check stays as a rule (kit/08-BUILD-ORDER.md, Before Phase 0, in every task): nothing starts from a kit whose liftedWords does not hold his words with their date.', "The manager's call (Dec 2, 2026)."):
        if w not in hn: P(f'hold.note does not carry: {w}')
    need('`hold.liftedWords`', ['AGENTS.md', 'kit/05-ARCHITECTURE.md', 'kit/08-BUILD-ORDER.md', 'kit/09-QA-GAUNTLET.md', 'kit/10-KICKOFF.md', 'kit/PROGRESS.md'])
    need('these seven keys as they read', ['kit/08-BUILD-ORDER.md'])
    need('No slot is left.', ['kit/09-QA-GAUNTLET.md'])
    need('The opener below has no open line.', ['kit/10-KICKOFF.md'])
    need('five lines that had to be filled before a start are filled', ['kit/PROGRESS.md'])''')

rep(r'''    # 16b "Not picked yet" stands for the quality hours alone''',
    r'''    # 16b "Not picked yet" stands once, where the startup check says what an unfilled quality.pickedOn began with''')
rep(r'''        wantn = {'config/showcase.json': 1, 'kit/CLOCK.json': 1, 'kit/05-ARCHITECTURE.md': 1}.get(rel, 0)''',
    r'''        wantn = {'kit/05-ARCHITECTURE.md': 1}.get(rel, 0)''')

rep(r'''    o1 = "1. The model test (elevenlabs.modelTest), on both models. Its first call is the price test. Its clips go to Brandon once, marked A and B; buying goes on, on elevenlabs.soundModel"''',
    r'''    o1 = "1. The sound test (elevenlabs.soundTest), inside the first cap less heldForNotes: the price test, which is the first paid call; the model test (elevenlabs.modelTest), on both models; the bracket test (elevenlabs.bracketTest); one take of file 1 of every cue of elevenlabs.soundTest.cues, on elevenlabs.soundModel; then, after the free fixes, one remake of each take of the test list that failed a check. Then Review stop 2: rows 2 to 5 are bought only once elevenlabs.soundTest.approvedWords holds Brandon's words"''')
rep(r'''    want_shows = 'the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which'
    if not any(x.get('shows') == want_shows for x in stops): P('review.stops, stop 2, shows is not the entry\'s:', [x.get('shows') for x in stops][1:2])''',
    r'''    want_shows = 'the sound test: the model test, marked A and B, with no model name; the bracket test, named as what it is; one sampler for each group of the test list; the credits spent of the first cap'
    if [x.get('id') for x in stops] != [1, 2, 3]: P('review.stops are not the three stops 1, 2, 3')
    s2 = [x for x in stops if x.get('id') == 2]
    if len(s2) != 1 or s2[0].get('shows') != want_shows: P('review.stops, stop 2, shows is not the entry\'s:', [x.get('shows') for x in s2])
    elif s2[0].get('phase') != 2 or s2[0].get('holds') != 'every further paid ElevenLabs call, except the remakes his own notes on the test ask for': P('review.stops, stop 2: phase or holds changed:', s2[0].get('phase'), s2[0].get('holds'))''')

rep(r'''    need('Render host: Asked before the final render, after the final resolution, with the measured numbers. Cloud until then', ['kit/10-KICKOFF.md'])''',
    r'''    need('Render host: Asked before the final render, with the measured numbers. Cloud until then', ['kit/10-KICKOFF.md'])''')
rep(r'''        need('the form of the idol in `S12b`', ['README.md'])''',
    r'''        need('the form of the idol in `S12b`', ['kit/10-KICKOFF.md'])''')

rep(r'''    need("still wait for his cap, or for the manager's addendum, its line under Status stays `not reached`", ['kit/PROGRESS.md'])''',
    r'''    need('while rows 2 to 5 wait for his approval, the final render and `BUILD COMPLETE` wait for them', ['kit/PROGRESS.md'])
    need('Where row 1 has not ended, the line of Review stop 2 under Status stays `not reached`, and the same line under Open items says that Review stop 2 is owed.', ['kit/08-BUILD-ORDER.md'])''')

rep(r'''    if cj.get('status') != "Draft. Nothing generated. No call to ElevenLabs of any kind is allowed, not even a test, until this project's config holds two numbers: Brandon's cap (elevenlabs.cap) and the credits kept for his notes (elevenlabs.heldForNotes), which the manager sets with the cap.": P('sound/cues.json, status, is:', cj.get('status'))''',
    r'''    if cj.get('status') != "Final, as the kit is (Dec 2, 2026). Nothing generated. No call to ElevenLabs of any kind is allowed, not even a test, until this project's config holds two numbers: the cap in force (elevenlabs.cap) and the credits kept for his notes (elevenlabs.heldForNotes), which the manager sets with the cap. The config holds both: a first cap of 3,000 credits, for the sound test, and 600 kept for his notes. The full cap, 15,000 (elevenlabs.capAfterSoundTest), comes into force only by the manager's addendum, after Brandon has heard the sound test and approved it. If this line and the config differ, the config wins.": P('sound/cues.json, status, is:', cj.get('status'))''')

rep(r'''    need('what making the whole first pass again on the other model would cost', ['kit/10-KICKOFF.md', 'kit/12-SOUND.md'])''',
    r'''    need("If you name the other model at Review stop 2, the manager's addendum sets it and the first pass is bought on it.", ['kit/10-KICKOFF.md'])
    need("a change of model comes by the manager's addendum, as above", ['kit/12-SOUND.md'])''')
rep(r'''    need('No call to ElevenLabs of any kind, not even a test, until Brandon gives a number.', ['kit/08-BUILD-ORDER.md', 'kit/10-KICKOFF.md', 'kit/12-SOUND.md'])''',
    r'''    need('no call is made, not even a test [HOUSE-RULES 17]', ['kit/08-BUILD-ORDER.md'])
    need('it means no call to ElevenLabs of any kind, not even a test [HOUSE-RULES 17]', ['kit/08-BUILD-ORDER.md'])
    need('No call to ElevenLabs of any kind is made, not even a test, while the cap or the credits kept for your notes holds no number.', ['kit/10-KICKOFF.md'])
    need('While `elevenlabs.cap` holds no number there is no call to ElevenLabs of any kind: no test, no price check, no read of the account [HOUSE-RULES.md rule 17].', ['kit/12-SOUND.md'])''')
rep(r'''    need('any call to ElevenLabs needs the cap and the credits kept for his notes, each a number', ['kit/01-BRIEF.md'])''',
    r'''    need('While either holds no number, no call to ElevenLabs of any kind is made, not even a test [HOUSE-RULES.md rule 17]', ['kit/01-BRIEF.md'])''')
rep(r'''    need('the account is not read while the cap or the credits kept for his notes holds no number', ['kit/06-ASSETS.md'])''',
    r'''    need('it is read from the account in Phase 0, at no cost, now that the cap and the credits kept for his notes each hold a number', ['kit/06-ASSETS.md'])''')
rep(r'''    need('"its picture", "the approved image" and "the approved composition" in this section mean its pending picture, shown as pending.', ['kit/04-LOOK.md'])''',
    r'''    need('mean that pending picture, shown as pending.', ['kit/04-LOOK.md'])''')

rep(r'''print('PROBLEMS:', problems)''',
    r'''    # ninth round (Dec 2, 2026): the kit made final. C181 to C225
    # the clock file holds what the config holds
    clk = json.load(open(kd/'kit'/'CLOCK.json'))
    if clk.get('quality', {}).get('hours') != cfg['quality']['hours'] or clk.get('quality', {}).get('pickedOn') != cfg['quality']['pickedOn']: P('kit/CLOCK.json does not hold the hours and the words of quality in the config')
    # the pictures: every key is a file under references/approved/, with the hash the config and the manifest give; nothing is pending
    want_keys = {'swamp': 26, 'desert': 23}[name]
    if len(cfg['keys']) != want_keys: P('keys holds', len(cfg['keys']), 'pictures, expected', want_keys)
    if cfg.get('keysPending') != {}: P('keysPending is not empty:', list(cfg.get('keysPending') or [])[:5])
    for uid, u in cfg['units'].items():
        if u.get('pending'): P('unit', uid, 'still has pending pictures:', u.get('pending'))
        for kk in u.get('keys', []):
            if kk not in cfg['keys']: P('unit', uid, 'names a key that is not in keys:', kk)
    ap = repo/'references'/'approved'
    man = {}
    if not (ap/'MANIFEST.sha256').exists(): P('references/approved/MANIFEST.sha256 is missing')
    else:
        for line in (ap/'MANIFEST.sha256').read_text().splitlines():
            if line.strip():
                h, fn = line.split('  ', 1); man[fn] = h
    key_files = set()
    for kid, kv in cfg['keys'].items():
        f = kv.get('file', '')
        if not f.startswith('references/approved/'): P('keys.' + kid, 'is not under references/approved/:', f); continue
        fn = f[len('references/approved/'):]; key_files.add(fn)
        if not (repo/f).exists(): P('keys.' + kid, 'file is missing:', f); continue
        got = hashlib.sha256((repo/f).read_bytes()).hexdigest()
        if got != kv.get('sha256'): P('keys.' + kid, 'sha256 in the config is not the file\'s')
        if man.get(fn) != got: P('keys.' + kid, 'sha256 in MANIFEST.sha256 is not the file\'s')
        if 'now' in kv:
            if not (repo/kv['now']).exists(): P('keys.' + kid, 'the draft it was copied from is missing:', kv['now'])
            elif hashlib.sha256((repo/kv['now']).read_bytes()).hexdigest() != got: P('keys.' + kid, 'the file is not a byte for byte copy of', kv['now'])
        if not fn.startswith(pn + ' - '): P('keys.' + kid, 'file name does not begin with the project name:', fn)
    if set(man) != key_files: P('MANIFEST.sha256 and keys do not name the same files:', sorted(set(man) ^ key_files)[:4])
    if ap.exists():
        on_disk = {q.name for q in ap.iterdir() if q.name != 'MANIFEST.sha256'}
        if on_disk != key_files: P('references/approved/ holds other files than keys names:', sorted(on_disk ^ key_files)[:4])
    # the sound test: the list, its counted credits, and the limits
    st = e.get('soundTest', {}); cst = cj.get('sound_test', {}); cr = st.get('credits', {})
    if st.get('cues') != cst.get('cues') or st.get('seconds') != cst.get('seconds'): P('elevenlabs.soundTest and sound_test in sound/cues.json do not hold the same list and length')
    if (cr.get('modelTest'), cr.get('bracketTest'), cr.get('list'), cr.get('planned')) != (cst.get('model_test_credits'), cst.get('bracket_test_credits'), cst.get('list_credits'), cst.get('planned_credits')): P('elevenlabs.soundTest.credits and sound_test in sound/cues.json do not hold the same credits')
    by_id = {c['id']: c for c in cj['cues']}
    tl = st.get('cues', [])
    if len(tl) != len(set(tl)) or any(c not in by_id for c in tl): P('the test list names a cue twice, or a cue that is not on the sound list')
    else:
        if sum(by_id[c]['credits_each'] for c in tl) != cr.get('list'): P('the credits of the test list are not one file of each cue:', sum(by_id[c]['credits_each'] for c in tl), 'against', cr.get('list'))
        if round(sum(by_id[c]['seconds'] for c in tl), 1) != st.get('seconds'): P('the seconds of the test list are not one file of each cue:', round(sum(by_id[c]['seconds'] for c in tl), 1), 'against', st.get('seconds'))
        if {c[0] for c in tl} != {c[0] for c in by_id}: P('the test list leaves out a group of the sound list:', sorted({c[0] for c in by_id} - {c[0] for c in tl}))
    mt = e.get('modelTest', {}); bt = e.get('bracketTest', {})
    if mt.get('totalCredits') != cr.get('modelTest') or mt.get('totalCredits') != sum(s['creditsPerModel'] for s in mt.get('sounds', [])) * len(mt.get('models', [])): P('elevenlabs.modelTest.totalCredits is not its sounds on its models, or not the sound test\'s number')
    if cj['totals'].get('model_test_credits') != cr.get('modelTest'): P('totals.model_test_credits in sound/cues.json is not the sound test\'s number')
    if len(mt.get('sounds', [])) != 3 or len(mt.get('models', [])) != 2 or mt.get('models', [None])[0] != e.get('soundModel'): P('the model test is not three sounds on two models, the model in use first')
    if bt.get('sounds') != [s['cue'] for s in mt.get('sounds', [])]: P('the bracket test is not the same three sounds as the model test')
    if bt.get('plannedCredits') != cr.get('bracketTest') or bt.get('model') != 'eleven_v4': P('elevenlabs.bracketTest: plannedCredits or model changed')
    if bt.get('words') != f'Brandon, Dec 2, 2026, 10:42 AM MT: "{W1}"': P('elevenlabs.bracketTest.words is not his first paragraph, whole:', str(bt.get('words'))[:80])
    if cr.get('planned') != (cr.get('modelTest') or 0) + (cr.get('bracketTest') or 0) + (cr.get('list') or 0): P('soundTest.credits.planned is not the three parts together')
    if cr.get('limit') != e['cap'] - e['heldForNotes']: P('soundTest.credits.limit is not cap less heldForNotes')
    elif cr.get('planned', 10**9) > cr['limit']: P('the sound test as planned does not fit the first cap less the credits kept for his notes')
    el = e.get('list', {})
    if (el.get('cues'), el.get('files'), el.get('seconds'), el.get('firstPassCredits')) != (cj['totals']['cues'], cj['totals']['files'], cj['totals']['seconds'], cj['totals']['first_pass_credits']): P('elevenlabs.list and totals in sound/cues.json differ')
    if cj['totals']['first_pass_credits'] != sum(c['credits_total'] for c in cj['cues']): P('totals.first_pass_credits is not the sum of the list')
    whole = cj['totals']['first_pass_credits'] + (cr.get('modelTest') or 0) + (cr.get('bracketTest') or 0)
    if whole > e['capAfterSoundTest'] - 2000: P('the first pass with the two tests,', whole, 'credits, does not fit the full cap less the 2,000 kept for his notes')
    else: print(f'  credits: first pass with the two tests {whole:,} of {e["capAfterSoundTest"] - 2000:,}; the sound test {cr.get("planned"):,} of {cr.get("limit"):,}')
    if cj.get('proposed_cap') != e['capAfterSoundTest']: P('proposed_cap in sound/cues.json is not the full cap')
    # the private sound repo, and the opener that names it
    sr = e.get('sourceRepo', {})
    if sr.get('name') != pn.replace(' ', '-') + '-Sound' or sr.get('private') is not True or sr.get('path') != 'audio/private' or sr.get('packIndex') != 'audio/packs.json': P('elevenlabs.sourceRepo: name, private, path or packIndex changed:', sr.get('name'), sr.get('private'), sr.get('path'), sr.get('packIndex'))
    for w in ('no generated sound is committed to this repo as a file of its own, and none is published at an address by itself', 'No pack holds one sound alone.', 'This repo keeps text only',
              'holds the lines audio/private/ and public/audio/', 'until Brandon has answered the question of where generated sound may live', "The manager's call (Dec 2, 2026)."):
        if w not in str(sr.get('note', '')): P('elevenlabs.sourceRepo.note does not carry:', w[:70])
    need('## 10. Where the sound files live', ['kit/12-SOUND.md'])
    need('A deploy made from this repo alone builds a silent world', ['config'])
    k10 = R('kit/10-KICKOFF.md')
    mo = re.search(r'```\nBUILD MODE\n(Project: .*?)\n```', k10, re.S)
    if not mo: P('kit/10-KICKOFF.md: the opener was not found')
    else:
        op = dict(l.split(': ', 1) for l in mo.group(1).splitlines() if ': ' in l)
        want_op = {'Project': pn, 'Mode': 'Multi-agent', 'Repo': f"{cfg['repo']['url']} (branch {cfg['repo']['branch']})", 'Kit path': 'AGENTS.md and kit/',
                   'Final resolution': cfg['film']['finalResolution'], 'Render host': 'Asked before the final render, with the measured numbers. Cloud until then',
                   'ElevenLabs budget': f"{e['cap']:,} credits. This is the first cap, for the sound test. The full {e['capAfterSoundTest']:,} comes only after Brandon has heard the sound test and approved it",
                   'Quality clock': f"{cfg['quality']['hours']} hours", 'Review stops': 'Three. 1: the first finished area, with the human-motion clip. 2: the sound test. 3: the whole piece'}
        for k, v in want_op.items():
            if op.get(k) != v: P(f'the opener, line "{k}", is: {op.get(k)}')
        if list(op.keys()) != ['Project', 'Mode', 'Repo', 'Kit path', 'Final resolution', 'Render host', 'Music file', 'ElevenLabs budget', 'Quality clock', 'Review stops', 'Notes']: P('the opener\'s lines are:', list(op.keys()))
        for w in ('The hold on the final plan is lifted.', 'The final picture set of this project is approved, and its pictures are the targets.',
                  f"Generated sound files are kept in a private repo that the lead of this chat creates, {sr.get('name')}; none is committed to the public repo as a file of its own or published at an address by itself."):
            if w not in op.get('Notes', ''): P('the opener\'s Notes do not carry:', w[:80])
        if '<' in mo.group(1) or '{' in mo.group(1): P('the opener holds an open place')
        if not str(op.get('Music file', '')).startswith('None yet.'): P('the opener, line "Music file", is:', op.get('Music file'))
    # the log: where the build stands, and the opener check
    need('- Build: not started. The kit is final (Dec 2, 2026): Brandon lifted his hold on the final plan that day (`hold.liftedWords`).', ['kit/PROGRESS.md'])
    need('- Opener hold: not checked', ['kit/PROGRESS.md'])
    need('`npm run sound` makes no paid call unless it reads `none`', ['kit/PROGRESS.md'])
    need('npm run sound makes no paid call unless that line reads none, and a hold written there is changed to none only on the manager\'s addendum', ['config'])
    for w in ('Stop 2 with no answer', 'Stop 3 again for the music', 'Stop 3 while no sound can be bought'): need(w, ['kit/08-BUILD-ORDER.md'])
    need('At a review stop no picture or video sent is taller than about 1.5 times its width.', ['AGENTS.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
    need('The `REVIEW` block, with its one question, is the first message of the stop', ['AGENTS.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
    need('If the row of the picture generator in `ASSETS.md` still holds an UNKNOWN when a review stop is first delivered, whichever of the three that is, the block of that stop names it in one line, with no question', ['kit/08-BUILD-ORDER.md'])
    # the last wordings (C225)
    need('no message to him says that Brandon approved the set until the manager\'s addendum brings his words on it', ['AGENTS.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'])
    need('what generated sound the film carries, if any, why it carries no more, and that the final film is rendered with that sound and no more if he approves', ['kit/08-BUILD-ORDER.md'])
    need('the same line says that the final film is rendered that way if you approve', ['kit/10-KICKOFF.md'])
    need('the same line says that the final film is rendered that way if he approves', ['config'])
    if R('kit/08-BUILD-ORDER.md').count('the ElevenLabs key is missing or cannot be used, paid calls fail') != 2: P('kit/08-BUILD-ORDER.md does not name the missing key and the failing calls in both lists')
    need('placing the sounds that are bought after it', ['kit/08-BUILD-ORDER.md'])
    need('once those rows have ended, each file of them kept and placed or logged as unmade with its reason', ['kit/08-BUILD-ORDER.md'])
    # the root of the repo (not in a preview): the page, and what the repo ignores
    if not PREVIEW:
        if (repo/'planning'/'kit-draft'/'README.md').exists(): P('planning/kit-draft/README.md is still there: the draft\'s page goes when the kit is final')
        gi = (repo/'.gitignore').read_text().splitlines() if (repo/'.gitignore').exists() else []
        for w in ('audio/private/', 'public/audio/'):
            if w not in gi: P(f'.gitignore at the root does not hold the line {w}')
        rt = (repo/'README.md').read_text() if (repo/'README.md').exists() else ''
        if not rt.startswith(f'# {pn}\n'): P('the root README does not begin with the project name')
        for w in ('Stage: the plan is final (Dec 2, 2026). The build has not started.', YES, '`hold.liftedWords`', '`hold.exchange`', '`keysPendingWords`', '`elevenlabs.capWords`',
                  'the opener of `kit/10-KICKOFF.md`', f'"{pn} (Building)"', f"`{sr.get('name')}`", f"{e['cap']:,}", f"{e['capAfterSoundTest']:,}", f"{cfg['quality']['hours']} hours", 'it is not his number',
                  'Brandon has not approved the set in words of his own', 'A deploy made from this repo alone builds a silent world'):
            if w not in rt: P(f'the root README does not carry: {w[:90]}')
        for w in ('<FILL', '{T', 'Stage: Planning', 'Kit draft', 'is a draft', '/home/user', 'custom-cred:', 'KIT-DESIGN', 'CONTRACT-CHANGES'):
            if w in rt: P(f'the root README holds "{w}"')
        for m in re.finditer(r'\b(his|your) number\b', rt):
            if not rt[:m.start()].endswith('not '): P('the root README calls a number his:', rt[max(0, m.start()-60):m.end()])
        for s in MGR:
            if s in rt: P('the root README prints a sentence of the manager\'s to Brandon:', s[:50])
        for m in re.finditer(r'`([a-zA-Z]+(?:\.[A-Za-z0-9_\[\]-]+)+)`', rt):
            key = m.group(1)
            if key.split('.')[0] not in top: continue
            try: get(cfg, key)
            except (KeyError, IndexError, TypeError): P('the root README cites a config key that is absent:', key)
        for m in re.finditer(r'`((?:planning|references|kit|config|world|sound)/[^`]+|AGENTS\.md)`', rt):
            path = m.group(1).rstrip('/')
            where = kd if path.split('/')[0] in ('kit', 'config', 'world', 'sound', 'AGENTS.md') else repo
            if not (where/path).exists(): P('the root README cites a path that is absent:', m.group(1))
print('PROBLEMS:', problems)''')

out = src
for old, new in E:
    n = out.count(old)
    if n != 1: raise SystemExit(f'old text stands {n} times, expected 1:\n{old[:160]}')
    out = out.replace(old, new)
(here/'check_kits.py').write_text(out)
print('edits applied:', len(E), '| lines:', out.count('\n'))
