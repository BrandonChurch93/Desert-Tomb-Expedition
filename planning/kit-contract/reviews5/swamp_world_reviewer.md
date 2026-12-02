Fifth check, World, Swamp Temple Expedition kit draft. Written 2:40 AM MT, Dec 2, 2026. Started 2:35 AM MT. Read-only: no draft file edited, no commit, no push, no paid service, no picture opened.

Counts: 22 old findings: 21 FIXED, 0 PARTLY, 0 NOT FIXED, 1 RULED. New findings: 7 (0 STOPS A BUILD, 4 MISLEADS, 3 WORDING).

Paths are under planning/kit-draft/. Line numbers are as the files stand now.

Old findings

1. FIXED. world/layout.json area 9 has four obstacles (L7718 on); kit/02-SUBJECT.md L269-272; config danger.causes (L767 on, seven causes).
2. FIXED. config views, alligator.test (L343) and hands.test (L375): beside "none", lookTargets, fovDegrees, format; kit/07-QUALITY-BAR.md L153, L155.
3. FIXED. 02 L41 ("on the way in"), L118, L460; config L959; layout area 9. One line elsewhere was missed: see N5.
4. FIXED. kit/04-LOOK.md L52; 02 L173 (row 9, Notes) and L186.
5. FIXED. 02 L60, L61.
6. FIXED. layout area 5 obstacle, [0, 0, -0.6] (L3206); 02 L81, L267; config danger.causes, the log.
7. FIXED. kit/06-ASSETS.md L84; 02 L532; 04 L52, L74, L79.
8. FIXED. 02 L119; config L932.
9. FIXED. layout area 6 obstacle note; 02 L278; config L943.
10. FIXED. 02 L7; 06 L75-76.
11. FIXED. 02 L124, L126, L462, L463; config creatures.small (bats, things under the water).
12. FIXED. 07 L56; config creatures.small (fireflies).
13. FIXED. 02 L106.
14. FIXED. 02 L188; 04 L102.
15. FIXED. 02 L168 (row 5), L173 (row 9), and the note under the table.
16. FIXED. 02 L182; 04 L54; 06 L93.
17. RULED. C46: the entry with id "layout" stays; 06 L75 and 02 L496 say "SP1 to SP16 and the layout entry".
18. FIXED. No file cites "The pending pictures" (only the heading itself, 06 L15).
19. FIXED. 04 L19 ("rules 3 to 3d").
20. FIXED. 02 L5 and 04 L18 ("approved or pending picture"); 04 L112, L114 are covered by L117.
21. FIXED. 02 L529-537, nine lines.
22. FIXED. 02 L60, L61.

New findings

N1. MISLEADS. The three logs cannot be passed in one go on the layout's own path line at the layout's own numbers.
- Files: world/layout.json L2790 (area 5 note) and the three log solids; 02 L81 and L276.
- Texts: "swings across the corridor about 0.8 m to each side", "about 3 s a swing", each log "1.6 long ... lying along the corridor", against "a walker who goes as the first log swings clear meets each next log swinging clear". The path points between the logs are on the axis ([0, 0, -3.4], [0, 0, -5.4]).
- My sum, not a run: a log 0.45 thick that swings 0.8 m each way is back on the axis every 1.5 s, and is clear of a walker 0.5 m wide on the axis for about 0.9 s of each half swing. At 1.3 m/s the walker is beside a 1.6 m log for 1.2 to 1.5 s. So on the axis the first log hits him. Kept against one wall he is clear for about 2.2 s and the sum works for all three. I took an even swing and a body 0.5 m wide; no file gives the body's width (N3).
- What a builder does wrong: builds the starting numbers, walks the path line, and the way-in list of npm run walk is set back at the first log; or tunes at random.
- Fix in one line: say the walker passes along one wall, or give a wider or slower swing as the starting number.

N2. MISLEADS. The escape rule's test is told four ways, and the gauntlet has only half of it.
- kit/05-ARCHITECTURE.md L280: "keeps moving toward the way out at a quarter of the speed the config gives".
- kit/03-METHOD.md L225: "keeps moving toward the way out at a slow walk".
- 07 L51: "keeps moving toward the way out more slowly than the layout's speeds".
- kit/09-QA-GAUNTLET.md L36: "never gets a walker who keeps moving toward the way out". It has no line that a walker who stops or turns back is caught and set back to that room's point.
- C68 says 05 takes "the words kit/09-QA-GAUNTLET.md and kit/03-METHOD.md now use"; neither has "a quarter".
- What a builder does wrong: writes three tests at three speeds; and a build in which a stopped walker is never caught passes the gauntlet.
- Fix: "a quarter of the speed the config gives" in 03 and 07; add the stopped and the turned-back walker to row 7 of 09.

N3. MISLEADS. The last gap of the round door is about 0.5 m and no file gives the width of the walker's body.
- Files: world/layout.json L7599 and L2260 ("a gap about 0.5 m wide ... x -1.5 to -1.0"); 02 L293; config danger.note.
- Searched config, kit and layout for radius, capsule, shoulder, body width: nothing. config walk has eye height, speeds and step length only.
- What a builder does wrong: gives the walker a usual body of 0.5 to 0.6 m and the escape list of npm run walk stops at the door, which "never shuts him in".
- Fix: a body width in walk (0.4 m or under), or a wider last gap.

N4. MISLEADS. A thing dropped in the rising water of the escape is not covered.
- Files: 02 L311 and config messages.unreachable list three kinds of place: "in the deep pool of the flooded room past its kerb, in the water beside the boardwalk or the causeway away from the path, behind a shut door". 02 L311 adds "The crossing is not such a place: it is waist-deep".
- In the escape the flooded room is chest-deep and climbing (layout: 1.4 m over the ledge), the hall and log run knee-deep and rising. No file says whether the idol dropped there is within reach. A walker who stops for it is caught (C53), and only the heart's set-back says "idol in hand".
- What a builder does wrong: has to pick one of three answers himself, or ask.
- Fix: one line: where the water is over waist-deep the idol comes back at its returnsTo; or after a set-back the idol is in the hand.

N5. WORDING. AGENTS.md L34: "one giant spider ... and one big alligator that is seen and never fought". Config L959 and 02 L41 now have one on the way in and two in the escape. Fix: add "on the way in; two in the escape".

N6. WORDING. The 95 s of the escape holds 6 s that are not on foot.
- config walk.measuredNote: "escapeM is the escape on foot, the idol to the boat" and "escapeSeconds is 84 s of walking and wading and 11 s of planned stops".
- world/layout.json area 9 path: the stops on foot are 2 s (the door) and 3 s (into the boat); the other 6 s is the last look back, at [2.3, -1.1, 38.0], on the boat leg. On foot alone it is 89 s, and the whole is 362 s, not 368.
- kit/01-BRIEF.md L64 and kit/10-KICKOFF.md L124 print 6:08 as "on foot ... without the boat leg".
- This stood in the fourth check and I passed it then. Fix: say the 11 s includes the last look from the boat.

N7. WORDING. Two cells keep the inventory's words beside the ruling that changed them.
- 02 L173, row 9, Main light: "Inside: daylight through the roof hole, pale gold-white"; the Notes cell of the same row: "the last daylight through the roof holes ... paler than on the way in".
- 02 L118, How many: "\"alligators\" (more than one) in area 9", then the ruling of two.
- The file's rule keeps old words and appends "Ruled", so a builder who reads the whole cell is right; one who reads the first cell is not.

Where check_kits.py is blind

- It recomputes no length, time or count from world/layout.json, world/inventory.json or sound/cues.json. I recomputed: way in 138.85 m with 142 s of stops, escape 72.64 m, boat 36.22 m, side room 8.16 m, waded 36.21 m; they match the config.
- It does not compare a point or a "z" printed in a kit file with the layout. I did: every [x, y, z] in AGENTS.md, kit/*.md and the config is a point of the layout. The one z that is not in the layout is the bats' line, z -17.0 (config L1000, 02 L124, L136); C54 put it in the config only.
- It does not check cue ids, picture ids, SP ids or unit ids. I did for cue, picture and SP ids: all exist.
- It does not compare one file's words with another's (N2, N5), and it does no sums (N1, N6).
- Its list of gone words is fixed, so an old figure it does not list would pass.
- It checks config keys only when written with a dot inside backticks.

Not reached, and why (time)

- world/inventory.json counts against 02 (pieces, views no picture shows).
- kit/12-SOUND.md, kit/01-BRIEF.md and kit/10-KICKOFF.md read only by search. By search the five ElevenLabs keys are listed together in 05 L105, 08 L184, 12 L83, AGENTS.md L227 and kit/addenda/README.md L10, and the first mix is at Review stop 3 in config mix.note, 12 L195 and L205, 10 L78-79. I did not read those passages in full.
- The open slots: counted by the script only (config 5, kickoff 4, CLOCK 1, and README.md 2 at the draft's root, which the script expects).
- Review stop 3 for the units with no picture at their camera (C72) in kit/08-BUILD-ORDER.md.
- The owner's quotes were not checked again.
