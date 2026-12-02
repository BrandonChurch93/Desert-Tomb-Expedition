# Addendum 001 · Hosting, a failed push, an edited opener, the first cap, the shared rules

From the manager, the Desert/Swamp VR manager, Dec 2, 2026, 3:54 PM MT, before the build started. The manager's chat: https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230 (`manager.chat`).

Why it exists. On Dec 2, 2026 Partner checked this kit before the start line went to Brandon, and passed it with one addendum. The check asked for four parts, A to D; this addendum has five. Part A carries words of Brandon's that are newer than the kit. Parts B, C and D close three gaps that the check found. Part E is the manager's own, found while this was written.

What is whose:

- Brandon's: the one paragraph quoted under Part A. Nothing else here is his wording.
- Partner's: what that check ruled, given here in the manager's words. A line with no mark is one of its rulings.
- The manager's: every line or group marked as the manager's call, and Part E.
- If Brandon says otherwise, in this chat, the manager's or Partner's, his word replaces any of it.

What it changes. It changes no key of `config/showcase.json` and rewrites no kit file; the list at the end of `kit/addenda/README.md` now names it. Where a line of the kit says otherwise, this addendum holds (`kit/00-README.md`, Which file wins), and every part of it alike. Against the house rules only Part A holds. It rests on Brandon's words of Dec 2, 2026, which come first in that order; so the whole of Part A, with its lines marked as the manager's call, holds against each house rule it touches, in the copy here and in any newer copy. The ones it is known to touch are four, and the list under Part A names them: the two on publishing the review page, the one on sending the package at the finish, and the deploy check. Parts B to E set no house rule aside: where the lead finds that a line of theirs and a house rule differ, the house rule holds and the manager is told in one line. Each part ends with the lines it bears on, by their numbers as the kit stood at commit 5c21609. A line not listed that says the same is read the same way.

What a builder does differently from the kit text, in short. Each line points at its rule, and the rule is what counts:

- The working site is never published so that it opens without an account, and a look without an account that is refused is the pass, not a fault (Part A, rules 4 to 6).
- `vercel.json`, with its two locks shut, is in the first commit the build pushes (Part A, rules 23 and 24).
- Nothing of this build is put up on Vercel before Brandon's go, given in this chat after the asking has reached him. Connecting is meant to put nothing up by itself (Part A, rules 29 and 30).
- `README.md` never names a Perplexity address (Part A, rule 39).
- `BUILD COMPLETE` never waits for Vercel. What is open is finished in the Vercel pass, which the "Live address" line of `kit/PROGRESS.md` keeps as owed (Part A, rules 32 to 37).
- Nothing is bought while the private sound repo has not taken the newest push (Part B).
- The opener check compares the whole pasted block, and any difference holds every paid call until the manager's addendum (Part C).
- Phase 0 copies five of the six shared files (Part E).

## Part A · Where things are hosted

Brandon, Dec 2, 2026, 1:23 PM MT, in Partner's chat: "We also need to go through all our projects and see what links actually take us to perplexity how much rather host the review pages and things like that myself on sale that includes the interactive sites, the review pages, and so on everything should point of our sale and nothing to perplexity. This is something he can audit and get back with you on."

That is the second of the two paragraphs of his message, whole. Partner's chat: https://www.perplexity.ai/computer/tasks/bdbb2938-8540-483e-906c-8485c8c301e1. The manager passes it on from the manager's chat, linked above. It is newer than the kit and than the two house rules that have the build publish the review page itself (`kit/shared/HOUSE-RULES.md`, Portfolio Live link). Where they differ, his newer words come first.

How it is read, by Partner and the manager. He dictates his messages, and none of this reading is his wording. Sale is Vercel, where his other projects are. What a visitor opens belongs on his own Vercel, the world and its review page alike, and no link that a visitor follows goes to a Perplexity address. The audit he speaks of is of his existing projects. It belongs to whoever keeps the portfolio and is no work of this build.

What changes, in short:

| | The kit as written | While the build runs | At delivery |
| --- | --- | --- | --- |
| The world | The live address, on the build chat's hosting, public | The working address, on the build chat's hosting (`host.whileBuilding`), private | The live address, on his Vercel (`host.after`), open to anyone |
| The review page | A working page that may stay private, and a public page published from the build chat | The working review page, on the build chat's hosting, private | The public review page, on his Vercel, a page of the same site |
| A look without an account | Must open, after every publish | Must be refused, after every publish | Must open, once, at the two Vercel addresses |
| Sound in the world | The live address carries the packs | The working address carries the packs | The world on Vercel is silent until his answer |

The names:

1. The working address is the site this chat publishes on its own hosting (`host.whileBuilding`), under `name` and `slug`. The working review page is published there as well.
2. The live address is the world's address on Brandon's Vercel (`host.after`). It exists once a Vercel project of his builds this repo.
3. Where the kit names the live address or the deployed address before delivery, it means the working address. A status, a review stop or a `REVIEW` block that is to carry the live address, or to say where everything plays, gives the working address, named as the private working copy.

Private while the build runs:

4. For the whole build, the working review page and the working address are both private: neither is ever published so that it opens without an account, and no public address is given out for either. He has given no word to make a working page of this project public. The shared facts say that a page published from a chat is not public unless it is published that way (`kit/shared/PERPLEXITY-FACTS.md`). So the first publish is made the plain way, and a page is never opened up first and closed afterwards.
5. After every publish, look once without an account, in a fresh browser. The look must be refused: a sign-in wall, a wall that says the page is private, or a bare `auth_required` (`kit/shared/PERPLEXITY-FACTS.md`). Keep the still or the text of the answer. This is the check that `kit/07-QUALITY-BAR.md` asks for after every publish, turned round. If the world or the page shows, take it out of public view at once, by setting it back to private or by taking that publish down, and tell the manager in one line. (the manager's call)
6. "Fix the publishing yourself", in the kit and in the house rules, no longer applies to anything on the build chat's hosting. (the manager's call)

Gates before delivery:

7. Every gate, check and "Done when" that names the live address, the deployed address or a look signed out is met at the working address, looked at signed in. The look signed out that must open is run once, at the two Vercel addresses, at delivery. No gate before `BUILD COMPLETE` waits for Vercel.
8. Whether a browser of the build can open the private working address is UNKNOWN. Phase 0 measures it and logs it. Nobody signs in as Brandon for it, and no credential of his is asked for or used. (the manager's call)
9. If none can, a gate is met on the same built files of the same commit, served inside the workspace, together with the record of the publish, which names that commit. Each piece of evidence says which of the two it was taken on. The status then says that the only look at the hosted copy is Brandon's own, from the thread. (the manager's call)
10. The headset permission (`host.xrCheck`) is measured in Phase 0 at the working address if a browser of the build can open it, and the result is logged either way. The result that counts is the one measured at the live address at delivery. "Publish it a second way" never means publicly, and never on another host. Where no private route allows the feature, tell the manager in one line and carry on. (the manager's call)

The repo deploys on Vercel as it stands:

11. From Phase 0 on the repo holds what Vercel needs to build it with no hand on it: the build command and the output folder in `vercel.json`, as `kit/05-ARCHITECTURE.md` says.
12. The public review page is built into the same site, so that one Vercel project carries both.
13. It is a plain HTML page of its own at its own path, never part of the app, as the kit says. It is not in the built site before Phase 7. Its files are measured and reported apart from `budgets.site`. The delivery commit may add the review page and papers to the frozen commit the film was recorded from, and nothing of the world. (the manager's call)
14. At delivery the portfolio entry's Live link is the live address on Vercel, and "How it's made" goes to the review page's address on Vercel. No link in the public review page, in the portfolio package, in the text for a post or in the finished `README.md` goes to a Perplexity address.

Sound:

15. The packs may load at the private working address, which is deployed from the lead's workspace as the kit says.
16. Until Brandon has answered where generated sound may live, no public address serves a pack. Partner put that question to him on Dec 2, 2026. So the world on Vercel is silent until his answer, and that is not a failure, as the kit says already. How the packs reach Vercel comes with his answer, by addendum.
17. No pack is in anything sent to Vercel, and no deploy to Vercel is made from a workspace: Vercel builds from the public repo, which holds no generated sound. `BUILD COMPLETE` says in one line that the world on Vercel is silent, why, and that the working address is the private copy with sound. (the manager's call)

The film on the public review page (the manager's calls):

18. How the file of the final film reaches Vercel is UNKNOWN. It is too large for the repo (`repo.maxFileMb`) and far over `repo.hostedFileMaxMb`.
19. The lead proposes a route in a `FOR THE MANAGER:` line no later than Review stop 3, with the film's size, measured or worked out from the preview, and with what each route costs and needs. The manager rules by addendum.
20. A route that needs a spend, an account or a credential is Brandon's to give. The build opens no account and spends nothing for it. The public page never plays the film from a Perplexity address.
21. The public review page goes on Vercel only with the final film at its top: the house rule makes the page public once the film is on it, and not before. So until a route is ruled the page is made under `review/` as the kit says, opened from the workspace with the film playing there, and left out of the built site. Once the route is ruled, one marked commit brings it in.

What Vercel costs him (the manager's calls):

22. Builds on Vercel and the deployments it keeps can cost him money. STATED in the studio's shared rules, in a note of Dec 2, 2026 that is newer than `kit/shared/` here; what it comes to on his account is UNKNOWN to the build. The rule there, in short: make the deploys the work needs, and no more than those.
23. So nothing builds on Vercel but a commit of `repo.branch` that the lead marks for it. An agent's branch never builds there. Two settings in `vercel.json` see to it, each a lock of its own: which branches deploy, and the step that skips a build. Outside a marked commit both are shut, for `repo.branch` as for every other branch. They are in the first commit this build pushes (step 3 of Phase 0), shut, so that no push of the build, and no connecting of a project, can put up a build that nobody asked for. The build command and the output folder join the file when the scaffold stands. STATED by Vercel's pages, not tried here: https://vercel.com/docs/project-configuration/git-configuration (which branches deploy: a push to a branch that is switched off starts no deployment), https://vercel.com/docs/project-configuration/vercel-json (the skip step: the build goes on when its command ends with 1 and is skipped when it ends with 0), https://vercel.com/docs/environment-variables/system-environment-variables (what that command can read: the commit's message and its branch) and https://vercel.com/docs/project-configuration/project-settings (the skip step runs when a deployment starts to build; a build it stops is shown as canceled, and still counts as a deployment against his quotas).
24. A marked commit is a commit of `repo.branch`, the last of its push, that opens both locks: its `vercel.json` switches `repo.branch` on, and it carries the mark that the skip step looks for. The commit after it switches the branch off again. What the mark is, the lead chooses and writes in `kit/PROGRESS.md`. It must be one that a new commit can carry on top of a commit already pushed, without changing a file of the world, and one that no other commit can carry by accident: where it is in the commit's message, the step takes it only as a whole line of its own, and no other message holds that line. The skip step ends with 0 in every case but one, the mark found. Where it cannot read the commit, or fails, it still ends with 0, because Vercel builds on any other ending (STATED: https://vercel.com/guides/how-do-i-use-the-ignored-build-step-field-on-vercel). Before the first push the lead runs it by hand both ways, with the values Vercel would hand it, and logs the two endings. On Vercel itself this is seen only once a project is connected, by what Vercel writes on the commits at GitHub: the first marked commit is built, and the commit after it starts nothing. That shows the first lock. The skip step is shown by the hand run, and at his connecting where Vercel starts a build there and stops it. What Vercel writes there for a build that was skipped, or for a push that started none, is UNKNOWN until seen, and the lead logs what it sees.
25. As few marked commits as the work needs: the one of rule 30, the delivery commit, one for each fix that the Vercel pass itself calls for, and one to bring in the review page where rule 21 kept it out. None before his go of rule 30.
26. The deploy check of the house rules is run as `kit/09-QA-GAUNTLET.md` has it. Vercel builds only a marked commit of a connected project. For any other commit there is no build whose status could be read, and the log says why: no project connected, or the commit not marked.

Connecting Vercel is Brandon's step:

27. It is UNKNOWN whether a chat is able to deploy to Brandon's Vercel at all. No one tries it with a credential that he has not handed over himself, and the build asks him for none.
28. The build asks him once to connect a Vercel project to this repo, at Review stop 3, as exact steps in plain words. The steps leave every setting as Vercel proposes it, the Root Directory above all: `vercel.json` lies at the root of the repo and is read only while that stays the Root Directory.
29. The asking is a message of its own, the first after Review stop 3 has been delivered, because a message to him asks one thing. It says: that connecting is meant to put nothing up: Vercel either starts no build at that moment, or starts one that is stopped on purpose and shows there as canceled; that this is as Vercel's pages have it and has not been tried, and that if Vercel builds all the same, the world as it then stands is open to anyone from that moment; that otherwise the world goes up once he says in this chat that the project is connected; that what is up there is open to anyone and has no sound; and that the finished world follows at delivery, and its review page once the film has a way onto it (rule 21). One `FOR THE MANAGER:` line goes with it. (the manager's call)
30. Nothing of this build is put up on Vercel before his go. His go is his word in this chat, given after the asking has reached him, that the project is connected, or, where rule 31 found one connected already, that the build may deploy there. The manager may pass it on, quoted with its date. A word of his that comes before the asking is answered at once with the asking, which is then not sent again at Review stop 3, and the go is his word after it. On his go the lead first reads at GitHub what the connecting did, and logs it. Then it pushes one marked commit and reads at GitHub what Vercel writes on it. One message then tells him what came of it: the live address, where GitHub shows one, or what failed. Where the build passed and GitHub shows no address, that message asks him for it. Where GitHub shows nothing at all within ten minutes, the message says so. The build waits for none of this. Before his go no commit is marked, whatever GitHub shows. (the manager's call)
31. Whether a project is connected is read at GitHub, with no Vercel credential: Vercel writes a deployment or a status on the commits it builds. MEASURED by the manager on Dec 2, 2026, at 3:33 PM MT: GitHub listed no deployment, no status and no check run for this repo, so no Vercel project had built it. Phase 0 reads it again and logs it, and the lead reads it once more before the asking. The read can miss a project of which no build ever ran (rule 24). That does no harm: nothing is up, and rule 30 holds either way. If a project is found connected before the asking has gone out, the manager is told in one line, and the asking then asks him, in place of the connecting and with the same warning, for his word that the build may deploy there. (the manager's call)

Whatever of Vercel is open when all else is done (the manager's calls):

32. `BUILD COMPLETE` never waits for Vercel, whatever is missing: his go, a build there that passes, a look there that opens, or a route for the film. Steps 4, 5, 6 and 8 of Phase 7 are done as far as they go without it: the review page is made and opened from the workspace, and the film plays there; the build of the deploy check is run; `README.md` is finished but for the two addresses; the portfolio package is made ready and not sent.
33. The block lists what is open on Vercel, each with its reason, says which step is his where one is, and names the working address as the private copy. The two lines of the floor in `AGENTS.md` that name a look signed out stay open until the Vercel pass, and the block says so. The lead writes `Vercel pass owed` on the "Live address" line under Status in `kit/PROGRESS.md`, with what is open.
34. The portfolio package is never sent with a Perplexity address in it. It waits for the Vercel pass.
35. The Vercel pass is one more turn. It starts on a word given in this chat that what was open is settled: a word of Brandon's (his go of rule 30, or that he has changed what stood in the way on Vercel), or the manager's addendum where a ruling of the manager's was open. A task that finds `Vercel pass owed` on that line, and such a word in its prompt, does the pass and nothing else; no wake-up is kept for it. In the pass the delivery commit is built on Vercel: where it was pushed without the mark, a marked commit goes on top of it that changes no file of the world. No commit is marked in the pass unless his go of rule 30 has been given: without it the pass does what needs no build there, and the rest stays owed. Row 1 of `kit/09-QA-GAUNTLET.md` and its row on the page permission for a headset are run at the live address without an account, and the whole route is walked there. The world there is silent (rule 16), and no check of the sound is run there. The public review page is opened without an account and the film plays. Then `README.md` gets the two addresses, the package is sent, `Vercel pass owed` is taken off the line, and the last block is printed again with the two addresses. A pass that can settle only a part does that part: where the project is connected and no route for the film is ruled, the world is checked at the live address and `README.md` gets that address, the review page and the package wait, and `Vercel pass owed` stays on the line with what is still open.
36. That turn is part of delivery, not an extension, and the fifth stop condition of `AGENTS.md` does not stop it.
37. If he has given his go in time, the same pass is done in Phase 7, in its steps 4, 5, 6 and 8, and `BUILD COMPLETE` carries the two addresses. Whatever part of it fails there is left open as rules 32 and 33 say.
38. A fix that the Vercel pass calls for may change how the site is built and served (paths, file names, `vercel.json`) and nothing of what the world shows or does. If a fault at the live address can be mended only by changing the world, the pass stops there: one `FOR THE MANAGER:` line with the evidence, and the manager rules.

What is written where (the manager's calls):

39. `README.md` names no Perplexity address, from its first version on. Until delivery it says that the world will be on Vercel and that the working copy is private.
40. `kit/PROGRESS.md` is the build's log. Its "Live address" line keeps the working address, marked as the working address and as private, and the address on Vercel is written beside it once it exists. Its "Review page" line is kept the same way.
41. The links to the manager's chat and to Partner's chat in the kit stay. A message to Brandon in this chat may name the working address, as the private copy with sound.

The lines Part A bears on:

- `config/showcase.json`: 30, 31, 33, 66
- `AGENTS.md`: 17, 19, 103, 104, 153 (the fifth stop condition), 179, 180, 240
- `kit/01-BRIEF.md`: 175, 177, 191
- `kit/05-ARCHITECTURE.md`: 221, 263 (the heading of the section), 267, 268, 272 to 275, 278, 279
- `kit/06-ASSETS.md`: 135, 194
- `kit/07-QUALITY-BAR.md`: 91, 280
- `kit/08-BUILD-ORDER.md`: 51, 96, 105, 106, 212, 218, 219, 230, 266 to 268, 270, 271, 273, 274, 279, 286
- `kit/09-QA-GAUNTLET.md`: 15, 26, 30, 45, 94, 103, 105, 110, 114, 115, 126
- `kit/10-KICKOFF.md`: 179, 180, 218
- `kit/12-SOUND.md`: 217 (the heading of the section), 226, 227
- `kit/PROGRESS.md`: 17, 18, 155
- `kit/shared/HOUSE-RULES.md`: 63 and 65 (the build makes the review page public itself, and mends the publishing itself), 71 (a finished build sends its package), 90 (the deploy check)

## Part B · A failed push

The reason: bought sound that lies on one machine only is money at risk. After Phase 0 the kit logs a failed push and tries again at the next commit. That stays. Added to it:

1. As long as the newest push to the private sound repo, `Desert-Tomb-Expedition-Sound` (`elevenlabs.sourceRepo`), has not gone through, the build makes no paid call.
2. `npm run sound` checks that before each paid call and refuses to buy while it is so. (the manager's call)
3. When pushing to one of the two repos has failed twice in a row, at two commits one after the other, the manager gets one line about it at once, and the paid calls rest until that repo takes a push again.
4. Free work goes on, and nothing else waits.
5. One failed push to the public repo, by itself, does not rest the buying: it is logged and tried again at the next commit, as the kit says, and the next cue may be started. Where `kit/12-SOUND.md` has the ledger row and the record pushed before the next cue is started, that is read so: the push is made before the next cue, and where it fails, rules 1 and 3 say what waits. (the manager's call)

The lines Part B bears on:

- `AGENTS.md`: 138, 210, 215
- `kit/05-ARCHITECTURE.md`: 235
- `kit/08-BUILD-ORDER.md`: 15
- `kit/12-SOUND.md`: 117, 225

## Part C · An edited opener

The opener is Brandon's to paste, and he may change it. The kit's opener check compares five things with the config and keeps building from the config where they differ. The repo's page says that his paste is his word. So that the two agree, this is added to the opener check of Phase 0:

1. Compare the whole pasted block with the block of `kit/10-KICKOFF.md`, Start the build (lines 23 to 34 at the commit named above), line by line.
2. Spacing, line breaks, capital letters and the shape of a quote mark or a dash are not differences. Words he writes outside the block are his words of that day: log them under "Notes from Brandon" and follow them as the kit says. (the manager's call)
3. Any difference is told to the manager at once, in one `FOR THE MANAGER:` line that gives both readings. Both are logged. No config is changed.
4. Until the manager's addendum, each difference is read the cheaper and the less public way, and the build does only what is allowed under both readings. Where neither reading is cheaper or less public, as with the mode or the quality clock, the lead does the work that is the same under both and leaves the rest until the addendum.
5. Until that addendum no paid call is made either. The difference is written on the "Opener hold" line of `kit/PROGRESS.md`, as the kit does for its own two cases, and only the addendum sets that line to `none`.
6. The manager answers by addendum within the hour. Where the answer is Brandon's to give, the addendum says what holds until he has given it. (the second sentence: the manager's call)
7. A deleted sentence on the hold is such a difference. Until the addendum only the free work of Phase 0 is done, and nothing after Phase 0 is started. (what is done meanwhile: the manager's call)

The lines Part C bears on:

- `AGENTS.md`: 60
- `kit/08-BUILD-ORDER.md`: 42
- `kit/10-KICKOFF.md`: 23 to 34 (the opener), 50
- `kit/PROGRESS.md`: 12, 25, 156
- `README.md`: 19 (the repo's page)

## Part D · The first cap, and clock times

1. On the first cap, `kit/10-KICKOFF.md` tells half of it: that the manager told him 3,000. The rest of it, by the manager's own account, which is the account `elevenlabs.capWords` gives (the reply is not kept word for word past its opening): the manager's reply of about 10:47 AM MT asked whether the first cap is 2,000 or 3,000, recommended 3,000, and said that with no figure from him the kit would carry 2,000. He named none. The read-back then told him 3,000, and he has not answered it.
2. The opener names 3,000, and 3,000 stands. It is his to change before pasting, and what he pastes is his word on it. The manager's message that brings him the opener says so in plain words.
3. Where the kit gives a time of day without a zone, it is Mountain Time. That holds for every such time, so it has no line of its own in the list below.

The lines Part D bears on:

- `kit/10-KICKOFF.md`: 13, 45

## Part E · The copy of the shared rules (the manager's call)

Found by the manager while this addendum was written. It stands until Partner or Brandon says otherwise.

1. Step 2 of Phase 0 copies six files of the studio's shared rules into `kit/shared/`. One of them, `PERPLEXITY-FACTS.md`, has gained a section on Brandon's Vercel plan since this kit's copy was taken, and that section holds details of his account. This repo is public, and details of an account of his do not go into it. MEASURED by the manager on Dec 2, 2026, at 3:33 PM MT, on a fresh fetch of the private repo: since the commit this kit's copy was taken at, that file is the only one of the six that has changed, and in it only that section and the line with the date.
2. So Phase 0 copies the other five files as the kit says and leaves `kit/shared/PERPLEXITY-FACTS.md` as it stands here. The lead reads the newer file where it lies, in the private repo, and follows it. `kit/PROGRESS.md` records the commit that was read, and that this one file was not copied, and why.
3. Nothing of that section is written into this repo: no figure of it in a log, a record, a status or a commit message. What the build needs of it is in rules 22 to 26 of Part A, and the manager sends the rest to this chat.
4. Every task goes on reading `kit/shared/PERPLEXITY-FACTS.md` as `AGENTS.md` says. It lacks only that section, which the lead alone needs. If the file has changed in any other way when Phase 0 reads it, the lead still copies nothing of it, writes in `kit/PROGRESS.md`, in its own words and with no detail of an account, what is new for the tasks, and tells the manager in one line.

The lines Part E bears on:

- `AGENTS.md`: 5, 86
- `config/showcase.json`: 27
- `kit/00-README.md`: 9
- `kit/05-ARCHITECTURE.md`: 46
- `kit/08-BUILD-ORDER.md`: 43, 63
- `kit/PROGRESS.md`: 16, 240

## How the Builder logs this

- Under "Calls by the manager" in `kit/PROGRESS.md`: one entry for this addendum, with a line for each part that says how it was applied.
- On the "Live address" and "Review page" lines under Status: as rule 40 of Part A says, with `Vercel pass owed` where rule 33 calls for it.
- On the "Shared rules" line under Status: as Part E says.
