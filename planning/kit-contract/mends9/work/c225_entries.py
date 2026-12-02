# Ninth round, the second confirm pass (four read-only reads of the lines C221 to C224 changed, reports of 1:41 to 1:45 PM MT, Dec 2, 2026).
# No reader reported a blocker. The manager's own amendments, entry C225 of NINTH-ROUND.md: six wordings, each named by a reader in one line.
_APPROVED = r"""and no status and no review block says that Brandon approved the set until the manager's addendum brings his words on it"""
_APPROVED_NEW = r'''and no message to him says that Brandon approved the set until the manager's addendum brings his words on it: where a message would say "its approved picture", it says "its picture"'''
FIXES3 = [
 # 1. What his approval is taken for, where the film of stop 3 carries no generated sound or not all of it.
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""the block of stop 3 says in one line what generated sound the film carries, if any, and why it carries no more, and his approval of that delivery accepts the film as it showed it. Where a paid call can still be made, the block of stop 3 says the same in one line, the final render waits""",
  r"""the block of stop 3 says in one line what generated sound the film carries, if any, why it carries no more, and that the final film is rendered with that sound and no more if he approves; his approval of that delivery then accepts the film as it showed it. Where a paid call can still be made, the block of stop 3 says in one line what generated sound the film carries and that the rest is still to be bought, the final render waits"""),
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""the block of the delivery of stop 3 he approved said what generated sound the film carries and why it carries no more (The three review stops, How they run).""",
  r"""the block of the delivery of stop 3 he approved said what generated sound the film carries, why it carries no more, and that the final film is rendered with that sound and no more (The three review stops, How they run)."""),
 ('C225', 'kit/10-KICKOFF.md', SD,
  r"""Where the film of stop 3 carries no generated sound, or not all of it, its block says so in one line, and why (`kit/08-BUILD-ORDER.md`, The three review stops).""",
  r"""Where the film of stop 3 carries no generated sound, or not all of it, its block says so in one line, and why; where no more can be bought as things stand, the same line says that the final film is rendered that way if you approve (`kit/08-BUILD-ORDER.md`, The three review stops)."""),
 # 2. The cases in which no paid call can be made: the list is not closed, and names the two cases AGENTS.md, Stop conditions, 4, names.
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""a hold of the opener check stands, the private sound repo could not be made, or buying has stopped for the manager's answer (The three review stops, How they run).""",
  r"""a hold of the opener check stands, the private sound repo could not be made, the ElevenLabs key is missing or cannot be used, paid calls fail, or buying has stopped for the manager's answer (The three review stops, How they run)."""),
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""(the config holds no number, a hold of the opener check stands, the private sound repo could not be made, or buying has stopped for the manager's answer)""",
  r"""(the config holds no number, a hold of the opener check stands, the private sound repo could not be made, the ElevenLabs key is missing or cannot be used, paid calls fail, or buying has stopped for the manager's answer)"""),
 # 3. What the freeze lets the teams place: every sound bought after it, as "Stop 2 with no answer" has it, and a remake his notes ask for.
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""The other change it allows them is placing the sounds of rows 2 to 5 of `elevenlabs.order` that are bought after it, where they waited for his approval of the sound test: they fill their events""",
  r"""The other change it allows them is placing the sounds that are bought after it: they fill their events"""),
 ('C225', 'kit/10-KICKOFF.md', SD,
  r"""where the rest of the sound was bought and placed after the preview you saw, because it waited for your approval of the sound test, and where your music file arrived after it.""",
  r"""where the rest of the sound was bought and placed after the preview you saw, and where your music file arrived after it."""),
 # 4. When stop 3 is delivered again: once rows 2 to 5 have ended, as the final render has it (a file may end unmade).
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""the block of stop 3 says so in one line, and stop 3 is delivered again once they are bought and placed. Placing them is a change""",
  r"""the block of stop 3 says so in one line, and stop 3 is delivered again once those rows have ended, each file of them kept and placed or logged as unmade with its reason. Placing them is a change"""),
 # 5. Where the opener's sentence on the pictures is missing: every message to him, and the word to use.
 ('C225', 'kit/08-BUILD-ORDER.md', SD, _APPROVED, _APPROVED_NEW),
 ('C225', 'AGENTS.md', SD, _APPROVED, _APPROVED_NEW),
 ('C225', 'kit/PROGRESS.md', SD, _APPROVED, _APPROVED_NEW),
]
if not os.environ.get('NOFIX'):
    for _x in FIXES3: fix(*_x)
