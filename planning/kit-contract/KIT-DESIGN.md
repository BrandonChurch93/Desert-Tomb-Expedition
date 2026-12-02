# Kit design: Swamp Temple Expedition and Desert Tomb Expedition

Written by the Desert/Swamp VR manager, Dec 1, 2026, about 11:00 PM MT. This is the contract every kit file is written from, so that files written by different helpers agree. It is not part of either kit.

Status of the kits: DRAFT, ON HOLD. Brandon has not lifted his hold on the final plan ("Hold off on writing the finalize plan", Dec 1, 3:29 PM MT; "let's just hold off on the final plan so all questions have been answered", Dec 1, 7:06 PM MT). Filling the settled parts is preparation. Nothing starts from a draft.

## 1. Where things are

- Kit template: `<manager's machine>/tmp_prior/studio-workflow/kit-template/` (README.md, AGENTS.md, kit/00 to 10, PROGRESS.md, CLOCK.json, addenda/README.md).
- Shared rules: `<manager's machine>/tmp_prior/studio-workflow/HOUSE-RULES.md`, `PERPLEXITY-FACTS.md`, `shared/` (quality-bar.md, status.md, openers.md, closing-blocks.md). Commit f3d58b2. It has no `anchors/` folder (MEASURED Dec 1, 2026).
- Model kit, the same studio, the same headset toolkit, written today: `<manager's machine>/tmp_prior/VR-Poker/` (AGENTS.md, kit/00 to 14, config/showcase.json), commit 77b3ef8. Use it as the model for depth, tone and section names. Its files 11, 13, 14 and FAULTS.md are that project's own and are not copied. Its 12-SOUND.md is the model for our 12-SOUND.md.
- Project repos (clones, both PUBLIC on GitHub):
  - `<manager's machine>/repos/Swamp-Temple-Expedition` (https://github.com/BrandonChurch93/Swamp-Temple-Expedition, branch main)
  - `<manager's machine>/repos/Desert-Tomb-Expedition` (https://github.com/BrandonChurch93/Desert-Tomb-Expedition, branch main)
- In each clone: `planning/` (`<Project> - Adventure Outline - Draft 2.md`, `<Project> - Final Picture Set.md`, `<Project> - Plan Inputs.md`, `<Project> - World Inventory.md` and `.json`, `<Project> - World Layout Brief.md`, `<Project> - Sound List and Budget.md`, `<Project> - Sound Cues.json`, `ElevenLabs Sound Effects - Model and Price Research.md`, `research/`), and `references/drafts/` (round-1, round-2, scene-round-1 to 3, design-studies, final-set).
- Subject tables already made from the World Inventory: `<manager's machine>/kitgen/parts/swamp/02-tables.md`, `<manager's machine>/kitgen/parts/desert/02-tables.md`.
- Research: `<manager's machine>/planning/research/Desert and Swamp - World-Making Research.md`, `<manager's machine>/planning/research/prior_webxr_builds.md`, and `<manager's machine>/planning/research/spikes/<name>/RESULTS.md` (atlas-runner, creature-motion, hero-mesh-test, spark-on-iwsdk, splat-software-render, torch-on-splats, water-on-splats, breaking-splat-rooms when it lands).
- World Layout (being made now by two helpers, due about midnight): `<manager's machine>/layout/<swamp|desert>/planning/<Project> - World Layout.json` and `.md`. Until it is delivered and ruled on, sizes are the World Inventory's ESTIMATED ones.
- Where a kit draft is written: `<clone>/planning/kit-draft/` with `AGENTS.md`, `kit/`, `config/showcase.json` inside it. Paths inside the kit text are written as they will be after the move to the repo root (`AGENTS.md`, `kit/...`, `config/showcase.json`), never with the `planning/kit-draft/` prefix.
- Writers do not commit, push, deploy, make accounts, call paid services or generate pictures. The manager commits.
- Do not read or quote `<manager's machine>/tmp_hist/`. Quote Brandon only from section 4 below, word for word, with the date and time given there.

## 2. The two projects

| | Swamp Temple Expedition | Desert Tomb Expedition |
|---|---|---|
| Slug | `swamp-temple-expedition` | `desert-tomb-expedition` |
| Repo | https://github.com/BrandonChurch93/Swamp-Temple-Expedition | https://github.com/BrandonChurch93/Desert-Tomb-Expedition |
| Planning chat | https://www.perplexity.ai/computer/tasks/985a0d52-bb3a-4b42-b75a-b1a39f6b9bdb | https://www.perplexity.ai/computer/tasks/b97a69d2-162e-45a9-b290-95244c9f643c |
| Build chat title | Swamp Temple Expedition (Building) | Desert Tomb Expedition (Building) |
| In one line (outline) | You land in a drowned swamp at last light, cut your way into a temple the jungle has swallowed, take the idol at its heart, and get out as the swamp takes the temple back. | You leave a dig camp at sunset, open a tomb cut into a canyon wall, light your way through its gold halls and traps to the burial chamber, and run for the surface when the tomb starts to bury itself. |
| Walk length (outline's estimate) | about 22 minutes (the route minutes add to 22; the outline's total line says about 21) | about 22 minutes |
| Tools | machete, lantern (hooks on the belt), sheath | pry bar, torch (sets in wall holders), brush, sun disc |
| Creature to fight | one giant spider, hall of roots | one giant scorpion, gallery of kings |
| Presence, never fought | a big alligator | none |
| Trap run | swinging spiked logs | darts on the ramp, blades over the bridge, spiked ceiling in the key room |
| What is taken | the jade idol | the gold burial mask |
| Ending | the temple floods and sinks; run back out to the boat | the tomb caves in and fills with sand; run back out under the stars |
| His look pick | `references/drafts/round-2/Swamp Temple Expedition - R2 A2 - 2720x1530.png` | `references/drafts/round-2/Desert Tomb Expedition - R2 1B - 2720x1530.png` |
| Look-sample unit | `boardwalk` | `gallery` |
| Seed (planner's number) | 1936 | 1922 |
| Sound list | 160 cues, 373 files, 9,777 credits first pass (11 credits a second, MEASURED on his account for the v2 model, 159 calls, Nov 25 to 29, 2026; the v3 price is UNKNOWN) | 171 cues, 9,560 credits first pass (STATED) |

Manager: "Desert/Swamp VR manager", chat https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230

Kind of project (both): interactive 3D piece that also gets a film. This kit is the showcase version only: the world at full quality and the film made from it. The version that runs smoothly on Quest headsets is a later stage with its own plan, added under `kit/addenda/` after this one is finished and approved.

## 3. What is Brandon's and still open

Changed by the ninth round (Dec 2, 2026, written here at 12:19 PM MT), and the entries win over everything else in this section (`CONTRACT-CHANGES.md`, C181 to C194): Brandon answered on Dec 2, 2026, and all six slots are filled. `hold.liftedWords`, `quality.hours` (36) with `quality.pickedOn`, `film.finalResolution` ("4K only") with the new `film.finalResolutionWords`, `review.words` and `keysPendingWords` hold his words and what they answer; `elevenlabs.cap` is 3000, the first cap, for the sound test, with `elevenlabs.capWords`, and the full cap is in the new `elevenlabs.capAfterSoundTest` (15000). No slot marker is left in either kit: the search finds nothing. Six keys, not five, change only by the manager's addendum once a build has started; the sixth is `elevenlabs.soundTest.approvedWords`. The table and the paragraphs below are kept as the record of how the slots stood while the kits were drafts.

These stay as slots, so that `rg -n "<FILL" AGENTS.md kit/ config/` lists exactly what is his. Each slot is written once in `config/showcase.json` and once in the opener of `kit/10-KICKOFF.md` where the opener has that field (and `quality.hours` once more in `kit/CLOCK.json`, as the template has it). Every other file names the config key and never repeats the slot.

| Slot | Config key | Slot text |
|---|---|---|
| The hold on the final plan (added 6:28 AM MT, Dec 2; C114) | `hold.liftedWords` | `<FILL (Brandon's words, with date): his word lifting the hold on the final plan, in words that name it.>` |
| Quality hours | `quality.hours`, `quality.pickedOn` | `<FILL (Brandon's words, with date): 12, 24 or 36 hours. The manager recommended 36 on Dec 1, 2026.>` |
| Final resolution | `film.finalResolution` | `<FILL (Brandon's words, with date): Ask before final render, 4K only, 1080p only, or Both. The manager recommended one 4K film on Dec 1, 2026.>` |
| ElevenLabs cap | `elevenlabs.cap`, `elevenlabs.capWords` | `<FILL (Brandon's words, with date): the credit cap for this project. The manager proposed 15,000 on Dec 1, 2026.>` |
| Review stops | `review.words` | `<FILL (Brandon's words, with date): his answer on the review stops. The manager proposed the three in review.stops on Dec 1, 2026.>` |
| His last look at the pictures | `keysPendingWords` | `<FILL (Brandon's words, with date): his last look at the scene and thing pictures in keysPending. Until then keys holds his own pick alone.>` |

The count after the seventh check (C114): six slots in each config, four in the opener of each `kit/10-KICKOFF.md`, one in each `kit/CLOCK.json`. The hold's slot is in the config alone.

Changed by the seventh check, and the entries win over the paragraph below: the sound model is the manager's pick and no row of buying waits for a pick of Brandon's (C116: `soundModelWords` reads "Brandon has named no model. ..."); `elevenlabs.heldForNotes` reads "Not set yet. ..." until the cap is his, and no paid call is made while the cap or it holds no number (C117).

How a slot is filled (changed 1:52 AM MT, Dec 2; `CONTRACT-CHANGES.md` C41 and C47). Before a build has started the manager fills it by an edit to the config. The number alone goes in `quality.hours` or `elevenlabs.cap`; Brandon's words with their date go in `quality.pickedOn` or `elevenlabs.capWords`, which until then read "Not picked yet. ..." and "Not set yet. ...". Once a build has started, `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords` change only by the manager's addendum, which quotes his words with their date. A number or a pick typed in the build chat is logged, sent to the manager in one line, and starts no buying. The model pick has its own key (C66): `elevenlabs.soundModelWords` reads "Not picked yet. ..." until Brandon picks, and only the model test is bought while it does.

No other `<FILL` may remain in a draft. If a writer cannot fill something else from the sources, it writes its best call, marks it "the planner's call (Dec 1, 2026)", and lists it in its report to the manager. It never invents words of Brandon's and never adds a limit he did not state.

Not slots, asked during the build:

- The exact prompt text typed at the start of the With Prompt cut. Asked at the rough cut (Phase 1). It holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it (C43).
- The music file. None yet: Brandon hand-picks royalty-free music. The cut is made on a marked grid until his file arrives; then it is mapped with the `beat-sync` skill and the cut is re-timed in whole bars. The final render waits for his file.
- The resolution, asked before the final render with the measured numbers; then, in a later status, the render host (C120: one question a message).

## 4. Brandon's words (quote only these, exactly, with the date)

Dec 1, 2026, Mountain Time, except the list headed "Dec 2, 2026" below. Typing and voice-typing slips are his; keep them, and add a plain reading in the kit's own words where a slip hides the meaning.

General (both projects):

- 1:07 PM: "I want to make an interactive VR showcase here, a world you can walk around in with WebXR"
- 1:32 PM: "an environment you can walk around in and interact with things I want it to feel like exploring"
- 2:58 PM: "the whole thing should be put together in a three minute or less showcase video maybe with some cuts not like beginning to end obviously we would want a few more minutes of gameplay than that. I'd say maybe at least 10 or 15"
- 2:58 PM: "Also make sure this is something the quest does strongly. There will be two versions here similar to how we're gonna do the poker chat a ultra high-quality version that we make the showcase out of and then once the showcase is finished and approved another version that's actually playable and in the browser on quest."
- 3:09 PM: "the goal is to build the film and the other deliverables for the portfolio first and then once that has been approved, we will go ahead and start with the secondary version that will launch on quest headsets live in the browse"
- 3:23 PM, on danger: "like bone lab has some really awesome stuff for like walking a bridge and having to like dodge like axis swinging from the ceiling and stuff I would definitely want that vibe"
- 3:23 PM: "it doesn't have to be everywhere it's not a video game. It's like an actual experience. Could be just one or two offs."
- 3:23 PM, on sound: "we can spend tokens on 11 lab on both of these will need to set a budget, but the sounds have to be like real cold not like silly or when cool. This is like film type sound effects think Indiana Jones and so on we won't use 11 laps for any musical audio that will be handpicked by me royalty free"
- 3:29 PM, on the outlines: "Your plans sound awesome! Everything looks good to me."
- 3:29 PM, on the pictures: "we can keep iterating from there until they're perfect, and we use those as our actual quality metrics that we're building towards."
- 3:29 PM, the hold on the final plan: "Hold off on writing the finalize plan"
- 7:06 PM, the hold on the final plan: "let's just hold off on the final plan so all questions have been answered"
- 3:44 PM, the manager: "Just a heads up, you are the manager of both of these projects keep eyes on those projects if they're ever stalled or waiting on me for something please let me know. You are a manager as mentioned so you are welcome to make calls and I'll go with your recommendation so things can keep moving if something is big and impactful towards the application that needs my decision. Please reach out to me. These projects should never stop working until the project is finished."
- 4:34 PM, the bar: "remember what we're really doing here is making a visual showcase. The end product should be so visually appealing that a user is just shocked that it's possible that this was made with AI."
- 4:34 PM, the scenes: "I'll leave it to you to keep iterating all the different scenes that you were explaining earlier once everything is done share with me here all of the scenes for the desert and the jungle so I can review and make sure that we're aligned"
- 6:26 PM, pick-up messages: "would be cool if we got like messages at the beginning, telling you to pick up your stuff from the camp, for example like your crowbar in your light and then if you drop them on the ground, you have like an onscreen thing that says to pick them up I'll be good for user experience"
- 6:26 PM, the film: "the actual showcase video it's going to be created with AI not me so we need to really work on that so it looks like an actual human is doing stuff and not a robot. That's probably gonna take some trial and error, which is totally fine. Just wanted to point that out now and buy more human like I don't mean it just makes a bunch of noticeable mistakes. It needs to feel fluent smooth with style."
- 7:06 PM, sound: "environments like this I feel like audio is super important, walking through sand, walking through water, walking on a platform, fire burning, the sounds of the environment and wildlife and so on I feel like all these are super important."
- 7:06 PM, sound: "if we can pick up one a pot in the tomb and throw it it should have a breaking sound nothing just sound animated or fun. It's just sound realistic like a movie"
- 11:51 PM, on the pictures he had just been sent: "These look great!" What he had been sent one minute before: the floating-words picture of the pick-up messages (Desert `DS Message 2D`) and Desert picture sheet 2 with the two new ending pictures (`S13`, `S13b`). The manager reads it as covering those and nothing more. It is not his last look on the picture sets, it settles no number, and it does not lift the hold. Quote it only for the look of the pick-up messages and for `S13` and `S13b` having been seen by him.

Swamp only:

- 1:26 PM: "walking through the amazon, or maybe a swamp and you have a machete and can cut your pass and do other types of interactions"
- 2:58 PM: "a swamp/jungle temple where you're walking through a swamp to get to the jungle temple you can cut vines out the way with your machete"
- 3:23 PM, the ending: "I wish the ending was a bit better though like the temple starts to collapse or something when you grab the idle and you have to like escape out of there."
- 3:23 PM, the alligator and the water: "I think it'd be cool if you saw like a big alligator swimming by you also would think it would be cool on the part where you're like in the water if the character does wanna put their head under the water there is stuff down there it's not just plain maybe a little fish is swimming around or something."
- 3:48 PM, after Look Round 1: "it would be nice if the bridge was like broken, and we had to walk through the water. I think that would be like really cinematic"
- 4:34 PM, his look pick (Round 2, picture A2, the heavier treatment): "I think I like the heavier treatment. I appreciate the sunrays poking through. I like when experiences do stuff like that with lighting. It really makes it feel more atmospherical and real."

Desert only:

- 2:58 PM: "I really like the Desert tomb idea, you can start off on the exterior and enter into the tomb, very Indiana Jones style."
- 3:23 PM, the inside: "I think the inside of the desert tomb would have to be spectacular. It's esophaguses gold just this beautiful underground area. It would be cool if there were other torches that we could lie along the way to really like illuminated room to be able to see all the beautiful visuals in there" (voice-typed; read as: sarcophaguses, gold; other torches we could light along the way)
- 3:23 PM, the scorpion: "I think it should be like a single giant scorpion or something maybe two of them throughout that would be kind of cool hit it with the Prybar"
- 3:57 PM, after Look Round 1: "on the ground. You can see the dust. I think that looks really good, but on E the gold on the actual statues really pops. It looks great. I think the pillars also look better on E."
- 4:34 PM, his look pick (Round 2, pictures 1A and 1B): "For the Desert to my favorites are 1 AM one B I really can't tell the difference between them. Everything else looks great as well." (voice-typed; read as: my favorites are 1A and 1B. The manager took 1B as the single target on Dec 1, 2026, because he could not tell them apart.)

Dec 2, 2026 (both projects; added in the ninth round, at 12:19 PM MT, before any kit file used them). His message of 10:42 AM MT has three paragraphs; each is quoted whole or not at all. His message of 10:50 AM MT is one paragraph and is quoted whole or not at all:

- 10:42 AM, the first paragraph, on brackets: "For the sound on 11 labs, don't forget on model v4 were able to put brackets and explain the sounds like [this]" (Voice-typed; read as: on ElevenLabs' v4 model a sound can be described in square brackets.)
- 10:42 AM, the second paragraph, on the budget and the sound test: "I think I'm OK with a 15,000 budget each. But I think we need to have a sound test upfront probably wants the first like a couple thousand tokens are spent. They can put together videos of the sound effects and I can listen to them before proving more budget spend so I think we need like a beginning cap of like two or 3000 and then once that sounds good and as approved then they get access to the full 15,000 to finish the project." (Voice-typed; read as: 15,000 credits for each project; a sound test first, inside a first cap of about 2,000 or 3,000 credits; the test comes to him as videos he can listen to; nothing more is spent until he has approved it; then the build may use the full 15,000.)
- 10:42 AM, the third paragraph, on the idle chats: "I noticed that the chats aren't actually working? Is that because you're still riding the plan?" (Voice-typed; read as: he asks whether the project chats are idle because the manager is still writing the plan.)
- 10:50 AM, in answer to the manager's reply of about 10:47 AM: "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan." (Read as: yes to what the manager's reply said; the builds are to begin as soon as the plan is done.)
- 1:23 PM, written in Partner's chat, not the manager's (added at 3:17 PM MT, Dec 2, after the kits were final, for addendum 001, before any kit file used it). The message has two paragraphs. The first is about the portfolio and is not on this list. The second is quoted whole or not at all: "We also need to go through all our projects and see what links actually take us to perplexity how much rather host the review pages and things like that myself on sale that includes the interactive sites, the review pages, and so on everything should point of our sale and nothing to perplexity. This is something he can audit and get back with you on." (Voice-typed. Read as, by Partner and the manager: sale is Vercel, where his other projects are; he would far sooner have the review pages and the interactive sites on his own Vercel; every link a visitor follows goes to his Vercel and none to Perplexity; the audit is of his existing projects and belongs to whoever keeps the portfolio, who reports to Partner. In a kit file it is given with the words in Partner's chat between its time and the quote, and with the links to Partner's chat and the manager's chat on the lines around it.)
- The one part of a paragraph that may be printed apart, and only in a file that also prints the second paragraph whole: "a beginning cap of like two or 3000". He named no single number for the first cap; 3,000 is the manager's recommendation inside those words, and is never called his number.

His words of Dec 1, 11:51 PM, above, stay as they are read there. What changed on Dec 2 is in the config: `hold.liftedWords`, `hold.exchange`, `keysPendingWords`.

## 4b. The manager's own words to Brandon, Dec 2, 2026 (never his; printed only word for word, and only straight after the words `the manager's own words: `)

The opening of the manager's reply of about 10:47 AM MT, kept word for word (read back from the chat's own history on Dec 2, 2026, 12:07 PM MT). Past its opening the reply is not kept word for word: a kit file gives the rest only as the manager's own account, and says that it is an account.

- M1: "Yes, that is the reason. The two project chats finished their part last night (pictures and maps) and have nothing to build from until the plan is final. The plans are written as drafts here and were checked through the night. They stay drafts under your hold from yesterday, and each build starts on your word."
- M2: "What is left before the builds can start, all yours:"
- M3: "The two final picture sets from last night."

The manager's read-back, sent to him between 10:50 and 10:53 AM MT, four lines, kept word for word:

- R1: "Pictures: both final sets are approved and become the targets."
- R2: "36 hours of quality time each, one 4K film each, three review stops each."
- R3: "Sound: 15,000 credits each, with a first cap of 3,000 each for the sound test and the rest after you approve it."
- R4: "Your hold on the final plans is lifted."

He has not answered the read-back. Silence is not his yes: nothing in a kit rests on the read-back alone. What it settles beyond his own words is named in the opener he pastes, and his paste is his word for it.

## 5. What Brandon receives (both projects; `<Project>` is the full name)

1. The film, two cuts: `<Project> - With Prompt - <Res>.mp4` and `<Project> - Without Prompt - <Res>.mp4`. At most 180 seconds with the prompt opening (`film.maxSeconds`, his words of 2:58 PM). 30 frames a second.
2. The film's public review page, made new at the end from `review/`, the final film at the top, opened signed out.
3. `<Project> - Portfolio Looping Video - <Res>.mp4` (6 to 9 seconds) and `<Project> - Portfolio Screenshot - <Res>.png`.
4. The world at its live address, as the film was recorded from it: the whole adventure, walkable at a desktop with mouse and keys. Entering it from a headset uses the same page through WebXR; how it runs on a real Quest is UNKNOWN and is the Quest stage's work. On the portfolio the Live link goes to this page and its button reads "Try it out"; the film's button reads "How it's made".
5. `README.md` (addresses, how to run, the MacBook Pro render steps, credits) and `QUEST.md` (hand-over notes for the Quest stage: every measured number, and for each method what would have to change for the headset).
6. The sounds, with the credit ledger, and the repo at its final commit.

Names follow house rules 11 to 15. `<Res>` is the size asked before the final render (`film.finalResolution`). Previews: `<Project> - Preview NN - <What> - 1280x720.mp4`.

Not in this plan: the Quest version; any number measured on a real headset; multiplayer; saving progress; a voice or narrator; generated music; any language but English.

## 6. Units

A unit is a piece that gets its own quality rounds. One per area of the route, one per fought or featured creature, and one for the things in the walker's hands.

Swamp (`units`, in route order):

| id | Name | Area | Scene pictures (pending) | Other pictures (pending) |
|---|---|---|---|---|
| `landing` | The landing | 1 | 01 | |
| `boardwalk` | The boardwalk | 2 | 02 | key `LOOK` (Round 2 A2, his pick). Look-sample unit |
| `crossing` | The crossing | 2a | 03 | |
| `causeway` | The causeway | 3 | 04 | heads G, H |
| `gate` | The gate | 4 | 05 | temple front J, disc C |
| `logrun` | The log run | 5 | 06 | |
| `roots` | The hall of roots | 6 | 07, 08 | |
| `flooded` | The flooded room | 7 | 09, 10 | ring head I |
| `sideroom` | The side room | 7a | 11 | |
| `heart` | The heart | 8 | 12, 12b | idol D |
| `escape` | The escape | 9 | 13, 14 | |
| `alligator` | The alligator | 1, 2, 2a, 9 | 02 (a look target for the animal; its test view is not the camera of 02, see below) | alligator F |
| `spider` | The spider | 6 | 08 | spider E |
| `hands` | In your hands | all | | machete A, lantern B |

Desert (`units`, in route order):

| id | Name | Area | Scene pictures (pending) | Other pictures (pending) |
|---|---|---|---|---|
| `camp` | The dig camp | 1 | 01 | |
| `front` | The canyon and the tomb front | 2 | 02 | |
| `ramp` | The entry ramp | 3 | 03 | |
| `pillars` | The hall of pillars | 4 | 04 | |
| `treasury` | The treasury | 4a | 05 | |
| `bridge` | The blade bridge | 5 | 06 | |
| `keyroom` | The key room | 6 | 07 | |
| `gallery` | The gallery of kings | 7 | 08, 09 | key `LOOK` (Round 2 1B, his pick), kings D, E. Look-sample unit |
| `burial` | The burial chamber | 8 | 10, 11 | mask F |
| `escape` | The escape | 9 | 12, 13, 13b | |
| `scorpion` | The scorpion | 7 | 09 (a look target for the animal; its test view is not the camera of 09, see below) | scorpion G, H |
| `hands` | In your hands | all | | torch A, pry bar B, sun disc C |

Check every picture id, letter and file name against `<Project> - Final Picture Set.md` before using it; that file wins over these tables. What the walker's own hands and arms look like is not settled by any picture (see the subject tables); the kit says so and gives the planner's call: plain bare hands in the look of the pictures' period, no gloves unless a picture shows them, pending Brandon's eye at Review stop 1.

Why the look-sample units: Swamp `boardwalk` is his own pick and holds most of what the outside shares (black water, fog, rays through the canopy, rotten wood, moss, giant trunks, the stone heads far off, the alligator). Desert `gallery` is his own pick and holds most of what the inside shares (gold, painted stone, fire light, hanging dust, the star ceiling, the scorpion).

Test views and the walker's eye (changed 12:33 AM MT, Dec 2; `CONTRACT-CHANGES.md` C27 to C29):

- A unit's test view, `<unit>.test`, is the camera of its first scene picture as `world/layout.json` gives it, wherever that camera stands. Two are not a picture's camera, because from the picture's camera the animal cannot be judged: Swamp `alligator.test` and Desert `scorpion.test`. Each is at `walk.eyeHeightM`, has no picture taken at its camera, and is placed by the builder, who records the place and the tick in `kit/PROGRESS.md`.
- Swamp `alligator.test`: from the walker's stop at the broken end of the boardwalk (the layout's path point, [0, -0.7, 40.6]), looking down at the water just past the end of the deck, at the tick the alligator glides past below with its eyes shining in the lantern. `S02` and `T-F` are look targets for the animal, not for where it swims.
- Desert `scorpion.test`: on the centre line of the gallery aisle, looking toward the burial end, 7.5 m from the scorpion (the distance `S09` shows it at), at the tick it has come out of the dark end bay and stands whole in the torchlight. The walker fights from the layout's path point "The scorpion fight", [0, -3.5, -96.0]; the scorpion comes to within striking reach of that point, not onto it. The set-back point stays the gallery door from the key room. `S09`, `T-G` and `T-H` are look targets for the animal, not for where it stands.
- A low view is a test view whose camera stands more than 1 m below the walker's eye. MEASURED from the layouts, there are three, all Swamp: `roots.test`, `spider.test` and `escape.test` (one camera, 0.28 m over the floor). A low view's test still is judged by R1 only. Each of the three units also has a walker's still, `<unit>.walker`: the same place in plan, heading, state and tick, raised to `walk.eyeHeightM`, level, `formats.captureFovDegrees` wide, film tier, `formats.sceneStill`, no picture beside it. Every critic but R1 judges it, and R3's crops and the texels measure read it in place of the test still.
- Every other test view is judged by every critic, the raised ones included (Swamp `crossing.test`, `causeway.test`; Desert `burial.test`).
- `hands.test` is the walker's own view, at `walk.eyeHeightM`, of both hands with the tools held up, taken in the look-sample unit on the performer's path, in that unit's light (Swamp: on the boardwalk in the shadow of the trunks, where the lantern's light shows; Desert: in the gallery with the torch lit, the torch and the pry bar held up; the sun disc is set in the door seal long before the gallery, so `T-C` is judged on plain grey and in the part of the hands clip taken at the tomb front). The builder places it and records it (C39, C51).
- A view that stands at no picture's camera (Swamp `alligator.test`, `hands.test`; Desert `scorpion.test`, `hands.test`; the three `.walker` views) has `beside: "none"`, a list `lookTargets` of the pictures the critics read for the look of the thing, `fovDegrees: "formats.captureFovDegrees"` and `format: "formats.sceneStill"` (C51). `beside` names one picture and is never a list. A `.walker` view's look targets are its unit's pictures, the first of them the picture its unit's test view sits beside (`roots.walker`: `S07`, `S08`; `spider.walker`: `S08`, `T-E`; `escape.walker`: `S13`, `S14`), read for the look of the place and of the thing in it, not for the camera (C67). At Review stop 3 a unit with no picture at its camera is shown as its still with its look targets beside it, marked as look targets (C72).
- There is no "match still". A further picture of a unit is judged by its compare still (`kit/07-QUALITY-BAR.md`). No unit is passed on a still alone.

## 7. Keys (approved pictures)

- `keys` in the config holds only what Brandon picked himself: one entry, id `LOOK`, the Round 2 picture above, with his 4:34 PM words. That file is copied to `references/approved/` with `MANIFEST.sha256` when the kit is made final.
- `keysPending` lists every scene and thing picture the manager accepted under his delegation (his 4:34 PM words, "I'll leave it to you to keep iterating all the different scenes"), with file, sha256 and unit, exactly as `<Project> - Final Picture Set.md` lists them. The picture files are in the round and design-studies folders under `references/drafts/`, at the paths the Final Picture Set gives; `references/drafts/final-set/` holds only the three sheets. An entry moves from `keysPending` to `keys` by the manager's edit to the config, with his words and the time, before a build has started; once a build has started, by addendum. They become keys only on his last look (`keysPendingWords`). The kit is not final until then.
- In the kit text, call a picture by its id: `LOOK`; `S01`, `S02` and so on for the scene pictures (the Final Picture Set's own numbers with an S in front; Swamp has `S01` to `S14` and `S12b`, Desert `S01` to `S13` and `S13b`); `T-A`, `T-B` and so on for the things (the Final Picture Set's own letters; Swamp A to J, Desert A to H). The Final Picture Set gives each file and the first 16 characters of its sha256; the config carries the full sha256, computed from the file.
- Desert `S13` and `S13b` (changed 11:35 PM MT): `S13` is the round 4 remake, `references/drafts/scene-round-4/Desert Tomb Expedition - SR4 13a Front Falls Take 2 - 2752x1536.png` (sha256 `19703bfc7b41b6e8cfd69e4af6a9533c5d0788a5d57293c693758b73d05d8a4a`). `S13b` is new, `references/drafts/scene-round-4/Desert Tomb Expedition - SR4 13b Last View Take 3 - 2752x1536.png` (sha256 `01a86df27d7ca47fadcdc5e73fc6f8dabae9f7c9fa3e315b6f588667f2d3f4eb`). Both belong to unit `escape` and both are 2752x1536, not 2720x1530. The earlier `S13` (`scene-round-2/Desert Tomb Expedition - SR2 13 Escape Outside B - 2720x1530.png`) is retired: it showed the tomb front on an open cliff, and the route has it in the canyon court of `S02`. It stays in `references/drafts/` and is no key and no pending key. `S13` shows the front falling, seen from the canyon; `S13b` shows the last view, out of the canyon mouth over open sand to the camp lamp under the stars. Where the camp stands and how it is turned is as `world/layout.json` gives it, not as `S13b` draws it.
- Missing views (31 for Swamp, 37 for Desert, listed in the subject tables): the builder makes a working picture for each before it builds that view, in the look of the keys, and logs it. A working picture guides the build. It is never a critic target and never shown to Brandon as approved.
- Words and a key disagree: the key wins, except on the settled points in section 8.

## 8. Settled points (`settled` in the config; on these the kit beats the picture)

The manager's rulings of Dec 1, 2026, each following Brandon's words or the outline (his answer to the outlines, 3:29 PM: "Your plans sound awesome! Everything looks good to me."). They are the manager's calls under his 3:44 PM words, not his approvals, and no file may write them as approved by him. Numbering, the same in every file (changed 11:20 PM MT: the prefix is SP, because S10 to S13 clashed with the scene pictures' ids): the four points under "Both projects" are SP1 to SP4 in the order listed; the project's own points follow from SP5 in the order listed (Swamp SP5 to SP16, Desert SP5 to SP19). Pictures keep `S01` and so on. In the config each is `{id, point, from}` as in the VR Poker config. Every `from` starts "the manager's ruling (Dec 1, 2026)" and says what it follows. A point that rests on a pending picture names the picture's id; no other point is marked pending. Brandon was told of them in the note "Desert and Swamp - Manager's Calls - Dec 1 Night" (11:30 PM MT); his word changes any of them. The settled points are not "pending his last look"; only a point that rests on a pending picture waits with that picture (C46). `settled` also holds one entry whose id is `layout`: it is not an SP point; it records the layout's rulings and its sha256.

Rulings of Dec 2, 2026 (the fourth round, `CONTRACT-CHANGES.md` C52 to C63) make no new SP id. They live in `world/layout.json` (Swamp), `kit/02-SUBJECT.md`, `kit/07-QUALITY-BAR.md` and the config, and are listed under each project below.

Rulings of Dec 2, 2026 (the fifth round, `CONTRACT-CHANGES.md` C76 to C92) make no new SP id either, and no layout is edited. They live in the config (`walk.bodyWidthM`, `danger.note`, `messages`), `kit/02-SUBJECT.md` (How danger works; The pick-up messages), `kit/05-ARCHITECTURE.md` (The state) and the tests of `kit/07-QUALITY-BAR.md` and `kit/09-QA-GAUNTLET.md`. In short, and the entries win over this summary: the walker's body is 0.4 m wide (C80). The escape test is three scripted walkers in each room: one stops, one turns back, one keeps moving at a quarter of the walking speed (C76). A set-back in the escape puts the room back as it stood when the walker came into it on the way out, and the point is that of the room furthest toward the way out that he has come into (C83). A thing under the rising water or sand of the escape is out of reach; the idol and the mask come back to the walker's hand, and are in it after any set-back in the escape (C82). Swamp: the three logs are passed along a wall, not on the axis, with a pass line for `npm run walk` (C81); the round door's last gap stays at least 0.1 m wider than the body (C80). Desert: the key room's point in the escape is [0, -3.5, -70.0] (C84); the brush comes back to the belt and has its dropped words (C89). A paid model service is switched on only with the licence of its outputs quoted, and one whose licence limits where outputs may be shown is Brandon's to decide in his own words (C91).

Rulings of Dec 2, 2026 after the writers' reports on the fifth round (`CONTRACT-CHANGES.md` C93 to C98), in short, and the entries win over this summary: `film.promptText` reads "asked at the rough cut" until Brandon's text is put there, and a program tests it by that (C93). Desert: the torch comes back to the walker's hand by the same rule as the mask, lit if it was lit (C94). Small places and texts that stand (C95). Desert: the short form of the escape's cause is "the rising sand in the escape (each room is one obstacle, each with its point in `danger.causes`)", and no file says a walker is set back "to the door he came into that room by" (C96). The escape test has one more list, a walker who turns back through a doorway and stops in the room behind (C97). The Swamp's log figure was calculated again and stands (C98). A service whose terms limit where its outputs may be shown or used is not switched on unless Brandon has decided it in his own words; this holds for scenery from the pictures as for hero meshes (C91, C95).

Rulings of Dec 2, 2026 (the sixth round, `CONTRACT-CHANGES.md` C99 to C106), in short, and the entries win over this summary: the walker's shape is round, seen from above, in both projects (C99). Swamp: a log touches the walker when the log or one of its spikes meets the walker's shape; seen from above a log with its spikes is no wider than 0.75 m and no longer than 1.6 m, the manager's starting shape; the pass is at least five starts in a row, the starts 0.1 s apart through two whole swings; the three logs keep one swing time; the check is run in Phase 2 on stand-in logs of that shape and again in Phase 4 when `logrun` lands (C99, which takes the place of the half-second window of C81). Swamp: the round door's last gap lies in line with the corridor's wall; a walker who keeps heading for it gets through; there is a test, and a knob (the door held open for the walker up to 0.8 m, logged); whether a person on a headset gets through at the first try is UNKNOWN (C100). The escape, both: a room counts as come into when the walker passes its point going out; the first room is the heart (Swamp) or the burial chamber (Desert); in the escape the obstacle is the room of his set-back point, wherever he is caught, and that room is the one put back; the water or sand of a room behind that point does not catch him at or beyond it; one list is run for each doorway between two rooms of the escape (three in the Swamp, five in the Desert); Desert: any fall into the shaft in the escape is a catch to the point the state keeps (C101). A thing that cannot be reached gets no dropped words; at the shut way forward a thing picked up and let go shows its `dropped` words, one never picked up its `leftBehind` words; Desert: with both hands full the hand that held the thing gives way, the other hand where that one holds the torch or the mask, and neither is let fall (C102). Where Phase 5 ends while rows still wait for his cap or his pick, the line of Review stop 2 stays `not reached` and one line under Open items says it is owed (C103). The Builder writes Brandon's prompt text into `film.promptText` when he gives it in the build chat; the manager's addendum does when he gives it to the manager (C104). For a unit whose test view stands at no picture's camera the words are "no picture at its camera", and its still beside its look targets has a name, `export.files.unitStillLookTargets` (C105). Small places: the program test of the model pick in two more lines, the key room's point in the Desert's escape told by its door, the walker's shape shown by the `colliders` view, the rule on a service's terms in two more places, and the order of the scenery switch in `method.sceneryNote` (C106). After the writers' reports: the Swamp's 02 says in words that each log lies along the corridor, with the three spans along z (C107), and each settled line of `kit/PROGRESS.md` whose words changed in this round says when (C108).

Both projects:

- Pictures show a place at one moment. Where the outline has the walker do something first (cut, brush, light, pry, pull), the place starts in the state before it, and the picture shows the state after it.
- Danger: no health bar, no score, no game over. A hit by a trap or a creature, a fall, or the rising water or sand catching the walker: the picture flashes and the walker is set back to the start of that one obstacle.
- A carried disc is sized to be carried in two hands, as its thing sheet shows it. The socket's inner seat is made to fit the disc; the pictures' larger estimate is the carved surround.
- Sizes: `world/layout.json` wins over an ESTIMATED size read off a picture.

Swamp:

- The crossing is waist-deep through its middle (the outline; his words on putting your head under the water), shallower at the steps. Its length comes from the World Layout.
- The alligator is first seen far off, as in the picture, then glides past the broken end just below the walker (his words: "a big alligator swimming by you"). It is never fought. One on the way in; two in the escape, the big one and one more, the two pairs of eyes of `S14` (C54).
- The vines close the causeway and the gate until they are cut (his words: "cut vines out the way with your machete"). The pictures show them cut or out of frame.
- Hanging roots, not moss, cover the murals in the hall of roots. Cutting them uncovers the murals, and the murals show the order of the rings clearly enough to read.
- The journal's drawing of the door is drawn to match the real gate: one round door.
- Inside light: shafts of light through the roof holes as the pictures show, and the lantern as the walker's own light everywhere else.
- The snapping board is dropped (outline change note of 3:51 PM); the broken boardwalk does that job.
- The last look back: the picture shows the flood part-way. The film ends with only the tree crown above water, as the outline says.
- The boat: the flood lifts it off its mooring and carries it to the causeway, where the walker reaches it (the planner's call for how it gets there; the outline has it waiting at the causeway).
- The look pick `LOOK` is not the target for its alligator, its vine stems or its carved heads; `S02` and `T-F`, `T-G`, `T-H` show them as built (STATED in the Scene Round 1 brief). (SP14)
- The flooded room: the stair comes down into waist-deep water (1.0 m). The waist-deep floor is a wading ledge on three sides: a landing 1.2 m deep at the foot of the stair, a ledge 1.4 m wide along the walker's right wall, and a ledge 1.4 m wide in front of the back wall, widened at its left end to meet the side doorway. Everything else, out to the left wall, is the deep pool: its floor is 2.0 m under the surface, a stone kerb 0.2 m high marks its edge, and the walker is stopped 0.15 m short of the kerb. The pool is looked into, and the walker's head can go under the water at its edge; it is not walked into. The sunken heads, the fish and the ring head under the surface are in the pool. Four rings: back wall left, back wall right, the far half of the right wall (half in the water), and one under the surface at the edge of the landing. The middle head, which has no ring, rides on the far door. Every ring, the far door and the side doorway are reached from the ledge. (SP15, the manager's rulings on the World Layout, 11:18 PM and 11:29 PM MT; `world/layout.json` carries the numbers. Do not write "a sunken pool in its middle": the pool is not in the middle.)
- The escape: in the log run the logs hang dead or lie fallen and are not a trap. Inside, the water rises room by room. Outside, the swamp's level holds and the temple goes down while the causeway holds. (SP16, same ruling)
- The escape, room by room (Dec 2, 2026, C53; in `world/layout.json`, area 9, `obstacles`, and `water.caught`): each room is one obstacle with its own set-back point: the heart [-0.1, -1.0, -45.9], the flooded room [0, -2.2, -38.95], the hall of roots [0, 0, -28.6], the log run [0, 0, -13.0]. The water gets the walker when it closes over his eyes. It gains on a walker who stops or turns back; one who keeps moving toward the way out is not caught, however slowly. After a set-back the room's water starts again from its level. The round door follows the walker, not a clock, and never shuts him in. Nothing that falls lands on the walker. Outside the round door nothing catches. The short form, wherever a file names the cause in one line: "the rising water in the escape (each room is one obstacle: the heart, the flooded room, the hall of roots and the log run, each with its point in `world/layout.json`)".
- Creatures (Dec 2, 2026, C54): the spider's body is 1.2 m across and its span about 2.6 m; after a set-back it is whole, back up in the webs, and drops again a beat after the walker's return; what was cut stays cut. Bats burst once from the vault over the near end of the hall of roots (cue L11), then one now and then (L12). Things under the water in the crossing are a swirl and a dark shape never seen whole (C06), never the alligator. Fireflies are glow, not lights.
- Small points (Dec 2, 2026, C55): inside, the escape keeps the last daylight through the roof holes (`openings`), and dusk begins at the round door; the boardwalk is 1.2 m wide for its first 6.4 m and 1.4 m from the first bend to the break; `S13` is not a target for where the round door is; the stone disc is set down within reach while the machete works at the causeway vines and at the door.
- Ruled with the World Layout and carried by `world/layout.json`: the heart is round, 10 m across; the temple inside is one straight line; one tree with two trunks; the route's lengths. Nothing is shortened to fit the film. The layout is final, sha256 `c5b363922946313996c93cf0f810f841446f8588b9a05dddcf044e4d6f683486` (changed 1:20 AM MT, Dec 2, the fifth pass, patched to 1:33 AM MT, C52: the spider fight at the near end of the hall, the three logs passed in one go with their set-back point on the sill, the escape as four obstacles, two alligators in the escape, and the way in 138.9 m; before that the fourth pass of 12:28 AM MT, `f2c49e455a7dc8dc24bf713d13668280407bfa0f35e43a11b6493a14fc59d5fe`, which held the camera of `S02` on the deck at the broken end with the way in at 129.9 m; before that `040a7149f5b2c5e534b7fa8eb1e7dddd22ec6d97596c78d449eae22efe3b0ce1`) (changed 11:56 PM MT: one line of its `rulings.changed` still said the pool was "in its middle" and was reworded; no number, area, camera or path changed; the earlier value was `164953ca…`), with nine `differences`. Rulings file: `<manager's machine>/layout/swamp/MANAGER-RULINGS.md`.

Desert:

- Every room inside starts dark and the walker lights it (the outline; his words on torches to light along the way). The pictures show each room once its fires are lit.
- The kings in the gallery are standing gold statues on plinths, as his pick shows them, not sarcophagi.
- Four mirrors in the hall of pillars, and oil troughs in front of the columns, as the picture shows.
- The treasury: a gold scorpion jewel is what is taken; the wall is carved and painted relief that the brush clears; the chest starts shut and is pried open.
- The bridge: half-moon blades on pairs of chains, as the picture shows.
- The door seal at the tomb front starts under sand and is brushed clear.
- A dart hit sets the walker back to the top of the ramp. A fall from the bridge sets the walker back to the start of the bridge.
- The escape runs back through the gallery, the key room, the bridge, the hall of pillars, the ramp, the tomb front and the canyon, and ends at the canyon mouth, looking out over open sand to the camp lamp (`S13b`). The walk does not go on to the camp. (SP12, reworded 11:54 PM MT to match the World Layout; the key room named Dec 2, 2026, C62)
- The look pick `LOOK` is not the target for its clean surfaces or for where its scorpion stands; `S08` shows the aisle empty and `S09`, `T-G`, `T-H` show the scorpion (STATED in the Scene Round 1 brief). (SP13)
- Fire: no fire inside the tomb burns before the walker lights it. The walker's torch is lit at the oil lamp on the camp's map table, not at the ramp brazier, which the walker lights. The two fire bowls on the far ledge of the bridge are fed by a stone oil gutter along the wall from a basin on the near ledge, so the crossing is lit as `S06` shows it. (SP14, the manager's ruling on the World Layout, 11:14 PM MT; it changes one line of the outline, "Light your torch at a brazier")
- The sun disc rides in a canvas satchel on the walker's left hip until it is set in the door seal; it stays in the slab and goes down with it. (SP15, the manager's ruling made while the kit was written, about 11:16 PM MT, on a point the World Inventory left open)
- The pry bar comes free from the gears once the far door of the key room has lifted and locked open; the walker takes it back. Jamming the pry bar into the gears stops the ceiling and lifts both slabs, which lock open. (SP16, the same, about 11:16 PM MT: the outline needs the bar again at the sarcophagus lid; that both slabs lift and lock open is the manager's ruling of Dec 2, 2026, C59)
- "Dark" allows the light that comes through an opening `world/layout.json` gives (the roof hole of the hall of pillars, the doorway at the top of the ramp). Every fire starts unlit. (SP17, the manager's ruling on the World Layout, 11:14 PM MT, ruling 8, read with the openings the layout gives)
- The gallery's sixteen torches are each lit by the walker's touch; none catches by itself. (SP18, the same rulings file, ruling 9)
- The far ledge of the bridge keeps the gilded surround, the sun disc and the two pillars of `S06`; the doorway stands open, with the key room's drop slab behind it. Only the shut gilded leaves are not built. (SP19, the same rulings file, ruling 7)
- Rulings of Dec 2, 2026 (C56 to C63; the layout is not edited, its sha256 is unchanged). The treasury is 6 m long (away from the hall), 5 m wide, 2.6 m high. The torch's iron holders: the builder places at least one in every inside room, one at the door seal (an iron stake with a ring in the sand, the dig's own) and one at the sarcophagus (a standing holder), and logs each; no picture shows one, and that is a settled difference. The key rides in the canvas satchel, empty since the sun disc was set; the mask is carried in the main hand. The key room: the ceiling gets the walker when the spike tips reach his eyes; after that set-back the room is as first found, the key back on the pedestal; jamming the gears lifts both doors, which lock open. The scorpion comes out when the torch on right pillar 7 is lit or the walker passes z -94.85. What an opening lets in follows the hour: day's last light on the way in, pale moonlight in the escape. The shafts of `S03` are daylight through the doorway behind the walker; the dusty light of `S06` is the fire bowls' on dust and smoke; the haze of `S12` is dust in torchlight. The escape is one obstacle a room (burial chamber, gallery, key room, bridge room, hall, ramp), set back to the door he came into that room by on the way out, and in the burial chamber to the sarcophagus; the sand gets the walker when it closes over his eyes and gains only when he stops or turns back; on the span the stone goes from under him (a fall); nothing that falls lands on him; the tomb front follows the walker and never shuts him in. The short form: "the rising sand in the escape (each room is one obstacle; the walker is set back to the door he came into that room by on the way out, and in the burial chamber to the sarcophagus)". An unreachable thing returns to its `returnsTo`. `S13b` is seen from 6 m inside the canyon mouth; the walk ends at the mouth. Scarabs are a builder's point.
- Ruled with the World Layout and carried by `world/layout.json`: the ramp slopes 3.5 m down over 28 m; the key room is entered straight from the far ledge; the canyon is 20 m (12 m straight onto the court, one bend of 35 degrees, 8 m more to the mouth), 2.5 m wide, and the camp stands about 30 m out on open sand; the tomb front cannot be seen from the camp or from the mouth (cut off 2.58 m inside the mouth, MEASURED in plan); the far door of the hall of pillars is about 4 x 6 with two leaves that slide apart; the gallery is 8.8 wide, 6.5 high and 34.3 long with eight kings a side; the burial chamber is about 6.25 x 7.5 with a sarcophagus about 1.5 x 2.75 x 1.0, on one floor level; the scorpion waits in a dark end bay at the far end. Pictures `S13` and `S13b` are the round 4 remakes (section 7); the camp stands as `S01` and the layout have it, not as `S13b` draws it. The escape is run at 2.6 m/s. Nothing is shortened to fit the film. The layout is final as of its third pass (11:44 PM MT), sha256 `b13ea3b00896bcd1a3a73e1f69b82854ac4328857955852946070d9155c170a8`, with fourteen `differences`. Rulings file: `<manager's machine>/layout/desert/MANAGER-RULINGS.md`.

Open art item for Brandon, shown to him already: the form of the Swamp idol in `S12b` (the manager recommends keeping it).

## 9. Phases (the same in both kits; other files cite these numbers and names)

| Phase | Name | Who | Brandon receives | Review stop |
|---|---|---|---|---|
| 0 | Ground truth | lead | first status with his look pick and a still of the heavy test scene | no |
| 1 | The adventure on paper and the rough cut | lead and build team | the rough cut made from the pictures on the cut list, and the question for the prompt text | no |
| 2 | Engine and blockout | build team | the whole walk on grey stand-ins at the live address, a preview of the blockout walk, the first motion test clip | no |
| 3 | The look sample | quality team | the look-sample unit as two stills (one beside his look pick, one beside its scene picture), a clip of it, the human-motion test clip | Review stop 1 |
| 4 | The remaining units | build team, quality team | each unit beside its picture as it lands | no |
| 5 | Sound | build team | the whole first pass of the sound list on the model he picked, one sampler a group, with the credits spent (the model test went to him in Phase 2, as soon as it was kept) | Review stop 2 |
| 6 | The whole piece and the film preview | both teams | the whole-film preview, the live address, every unit beside its picture | Review stop 3 |
| 7 | Quality finish and delivery | quality team, lead | the two final cuts, the review page, the portfolio files, the live address | no |

- No hour box on any phase. The only clock is the quality clock.
- From Phase 2 two teams work at once and the lead builds nothing (shared quality bar, rules 46 to 49). Sound buying starts in Phase 2 by the order of spending, if a cap exists; Phase 5 is where it is finished and shown.
- Phase 3 holds the method tests of section 12: scenery, carried light, water (Swamp), fire and gold (Desert), creature motion, the performer.
- In Phase 6 the freeze (rule 52) comes before Review stop 3: the build freezes on the commit the whole-film preview was cut from, and the stop is made from that commit and names it (C48). The freeze binds the teams and the critics, not Brandon: a note of his at stop 3 is worked as a review round and the freeze is logged again. Phase 7 asks the resolution and the render host, renders, makes the public review page new, runs the gauntlet.

Review stops (`review.stops`; the manager's proposal, pending his word; none of them pauses the build):

1. Phase 3. Shows: the look-sample unit as two stills, one beside his look pick and one beside its scene picture (Swamp `boardwalk.look` beside `LOOK` and `boardwalk.test` beside `S02`; Desert `gallery.look` beside `LOOK` and `gallery.test` beside `S08`); a clip of it in motion; the human-motion test clip (walking, looking and picking something up). Delivered only once no stand-in is left in the look-sample unit (C44). Holds: recording the full film. The manager may not release it; only his words do, because he asked to judge the human feel himself.
2. Phase 5. Shows: the whole first pass of the sound list on the model he picked, one sampler a group, with the credits spent of the cap; the model test again beside them. What waits there is the credits kept for his notes (`elevenlabs.heldForNotes`) (C45). Holds: every further paid ElevenLabs call. The model test itself (the same three sounds on each sound model, marked A and B, with no model name) goes to him in the first status after it is kept, from Phase 2 once the cap holds a number; his pick of the model comes before the first pass and is no part of this stop.
3. Phase 6. Shows: the whole-film preview, the live address, one still of every unit at its test view beside its picture, each with its number. Holds: the final render and BUILD COMPLETE. Approving it accepts every unit it shows.

## 10. Stack, folders, commands, modes (contract names)

Stack: TypeScript, Vite, `@iwsdk/core` 1.1.0 with `three` installed as `npm:super-three@0.185.0` (the versions the studio's last headset test and VR Poker use), vitest, playwright-core on the workspace's own pinned Chromium, headless Blender under `pipeline/`, `ffmpeg` and `ffprobe`. Phase 0 pins every version. One render path in every mode and on every machine: WebGL2 core and only the extensions Phase 0 proves portable, so software drawing in the cloud matches a real graphics card. Spark (`@sparkjsdev/spark` 2.4.0) is added only if the scenery addition is switched on (section 12).

Folders (owner in brackets):

```
config/showcase.json   every number, id, name and path the kit sets
world/                 inventory.json and layout.json: the planning data, changed only by addendum
sound/                 cues.json: the sound list (name and description of every cue; the prompts are written in Phase 2 at no cost and kept in audio/records/), changed only by addendum
pipeline/              build-time tools: Blender scripts, bakes, sound buying   (owner per subfolder)
src/core/              renderer, sampler, seeded random, time, post             (quality team: look settings)
src/world/<group>/     shared look: materials, light, water, fire, dust, fog    (quality team)
src/scenes/<unit>/     one folder a unit: staging, mechanisms, timing           (build team)
src/creatures/<id>/    rig, gait and behaviour                                   (build team; surfaces are the quality team's)
src/hands/             tools, grips, holders, the pick-up messages              (build team)
src/walk/              moving, wading, the set-back, state                      (build team)
src/perform/           the performer: the written performance for head and hands (build team)
src/film/              timeline, shots, the cut, the portfolio loop             (build team)
src/capture/           the frame interface
public/                what ships
audio/  cut/           sounds, ledger, music map, cut list                      (build team)
parts/PARTS.json       every part, its unit, its state
tools/                 helper commands
references/            approved/ and drafts/, never rewritten
review/                source of the public review page
deliver/               files for Brandon; large films ignored by git
out/                   kept stills and clips; out/work/ ignored by git
kit/shared/            house rules and shared files, copied in at planning and again at Phase 0
```

The block above is Swamp's. Desert's has no water and no wading: `src/world/<group>/` is "shared look: materials, light, fire, dust, sand" and `src/walk/` is "moving, the set-back, state". Swamp's `src/world/<group>/` is "shared look: materials, light, water, fog, dust" (its only fire is the lantern's flame, under `src/hands/`).

Helper commands (npm scripts; the builder builds them): the template's list unchanged (`build`, `caps`, `budget`, `clock`, `look`, `status`, `still`, `crops`, `compare`, `sheet`, `seq`, `measure`, `pack`, `gate`, `determinism`, `audiomap`, `cut`, `mix`, `animatic`, `film`, `loop`, `stress`, `render:local`, `keep`, `review`, `hostcheck`), plus this project's: `world` (checks `world/` against the config and draws the plan), `walk` (plays a list of inputs through the whole route with no drawing and reports where it ended and how long it took), `perform` (records the performer's take for a shot or the whole film), `sound` (buys by the order and keeps the ledger), `probe` (frame rate on a real graphics card or headset, ending in copyable text).

Modes (`?mode=`): `live` (what a visitor uses; desktop mouse and keys, or a headset through WebXR), `autopilot` (the performer plays the walk for a look, never for recording), `capture` (draws only when asked; every helper command and the final render), `probe`.

Determinism: the world is stepped on a fixed clock from a seed and a list of inputs. The performer is a list of inputs. The same seed and inputs give the same state at every tick, and a drawn frame depends only on its take and tick, in any order, on any day. No `Math.random`, `Date.now` or `performance.now` in anything that reaches a pixel or a decision.

Tiers (`tiers`): `rough` 1 sample (runs live), `preview` 4 samples, `film` 16 samples. A tier changes how a thing is drawn, never what it is, where it is or what it does.

Formats: preview 1280x720 at 30 (`formats.preview`); a judged still is made at the size of the picture it sits beside, read from that picture's file (most are 2720x1530; Swamp `S06` is 2480x1395; Desert `S13` and `S13b` are 2752x1536); a judged still with no picture beside it is made at `formats.sceneStill`, 2720x1530; final size from `film.finalResolution`.

Work numbers (`work`, the same as VR Poker): tries 3, fixAttempts 3, overrunFactor 2, agentWaitMinutes 120, heartbeatMinutes 20, retries 3, statusMaxGapMinutes 30, statusMinGapMinutes 10, agentsAtOnce 10, renderProcessesPerMachine 2, stepMinutes 8, freeDiskGb 10, takesPerAsset 4, studySources 30, tuningLooksPerPartPerRound 12, gauntletPasses 2, statusScreenshots 4 at 1280 on the longest edge, sharePsnrDb 50.

Repo block: url, branch `main`, maxFileMb 50, hostedFileMaxMb 10, public true (house rule: build repos stay public until the build is complete), sharedRulesUrl https://github.com/BrandonChurch93/studio-workflow (private; the lead reads it with Brandon's sign-in; `kit/shared/` is a copy taken at planning from commit f3d58b2; Phase 0 copies again and records the commit).

Host block: while building, the build chat's own app hosting, public so it opens signed out; afterwards Vercel (his other projects are there, STATED in the VR Poker kit); `xrCheck` `xr-spatial-tracking`.

Budgets: `rough` triangles 200,000, draw calls 100, texture 256 MB (STATED starting numbers for a Quest 3 browser, not measured; the Quest stage owns the real ones); `film` no live budget, drawn frame by frame; `site` total 400 MB, largest file 10 MB, first load 25 MB (planner's starting numbers).

## 11. Config keys (top level, in this order)

`version`, `name`, `slug`, `kind`, `plan`, `hold` (C114: `liftedWords`, the slot, and `note`), `seed`, `seedNote`, `repo`, `host`, `quality`, `review`, `manager`, `work`, `units`, `views`, `keys`, `keysPending`, `keysPendingWords`, `settled`, `world`, `walk`, `danger`, `hands`, `messages`, `creatures`, `performer`, `method`, `look`, `clock`, `formats`, `tiers`, `film`, `export`, `elevenlabs`, `music`, `mix`, `budgets`.

Shapes as in the VR Poker config: `units`, `keys` and `keysPending` are objects keyed by id (a unit has `name`, `area`, `lookSample`, `what`, `keys`, `pending`); `settled` is a list of `{id, point, from}` (the SP points and one entry with id `layout`, C46); `review` has `words` and `stops` (each `{id, phase, shows, holds}`, stop 3 also `accepts`). A view id is `<unit>.test`; the look-sample unit also has `<unit>.look`, at the camera of `LOOK`, beside `LOOK` (Swamp `boardwalk.look`, Desert `gallery.look`); the three low views of Swamp also have `<unit>.walker` (`roots.walker`, `spider.walker`, `escape.walker`; section 6, Test views and the walker's eye); the whole film is `whole.film`.

- `quality`: aim 9, minimum 7, hours (slot), pickedOn (the words until the slot is filled, C47), clipSeconds 8, measures {patchesPerView 15, texelsPerPixelMin 1}.
- `manager`: name, chat, words (his 3:44 PM words), checkMinutes 30, toManager `FOR THE MANAGER:`, fromManager `MANAGER:`.
- `views`: one test view a unit (the camera of its first scene picture, from `world/layout.json`), `<unit>.look` for the look-sample unit, plus `whole.film` (always at the preview tier and size). A view at no picture's camera has `beside: "none"` and `lookTargets` (section 6; C51). A camera whose match is weak or fails is still the view's camera; what it is not a target for is listed in `world/layout.json` under `differences` and in `kit/06-ASSETS.md`, Settled differences.
- `world`: paths of `world/inventory.json` and `world/layout.json`, with their sha256. `world.stillOpen` is empty once the layout rulings are in (they are: section 8).
- `walk`: eyeHeightM, bodyWidthM 0.4 (the width of the upright shape under the walker's head, round, seen from above; C80, C99), walkSpeedMps 1.3, wadeSpeedMps 0.7 (Swamp), runSpeedMps 2.6 (the escape, where the floor is dry), stepLengthM, turn rules. Planner's starting numbers; comfort on a real headset UNKNOWN. Length (changed 12:02 AM MT, Dec 2), three things kept apart. `routeMinutesEstimate` 22: the outline's estimate of an unhurried first walk, STATED, not a measurement. `measured`: what `world/layout.json` gives, MEASURED from its path points at `walkSpeedMps` (and `wadeSpeedMps` in water), with the layout maker's planned stops, which are choices and not measurements: `wayInM`, `wayInSeconds`, `escapeM`, `escapeSeconds`, `wholeSeconds`, `sideRoomM`, and for Swamp `wadedM` and `boatLegM`, for Desert `escapeRunSeconds`. Swamp (changed 1:20 AM MT, Dec 2, the layout's fifth pass, C52): 138.9 m in (36.2 waded), 273 s (131 s moving and 142 s of planned stops); escape on foot 72.6 m (42.6 in water), 95 s (84 s and 11 s); whole 211.5 m on foot, 368 s (6:08); side room 8.2 m more; boat leg 36.2 m, not timed. Desert: 240 m in with the treasury (219 without), 394 s; escape 143 m, 120 s walked, 65 s at `runSpeedMps`; whole 514 s (8:34) walked, 459 s (7:39) with the escape run. These are the path walked without stopping to look, so they are the shortest a full pass can be, not how long a visit is. `minPlayMinutes` 10: the floor his 2:58 PM words set ("at least 10 or 15"). The performer's whole unhurried play of the route, every stop and the side room included, runs at least that long. It is measured in Phase 2 on the blockout and again in Phase 6. If it runs short the builder shortens nothing and pads nothing: one `FOR THE MANAGER:` line, and the manager rules (the manager's call, Dec 1, 2026).
- `danger`: healthBar false, gameOver false, setBack "start of the obstacle", flashSeconds. `causes` is a list of `{what, unit, setBackTo, from, cue}`: `cue` is the id of the set-back sound in `sound/cues.json` (Swamp: a fall off the broken end U04, a swinging log U03, the spider's strike U03, and the rising water U04 as four causes, one for each room of the escape, C53; Desert: a dart U03, a blade U03, a fall from the bridge U05, the spiked ceiling U04, the scorpion's strike U03, the rising sand U04 as six causes, one for each room of the escape, and the bridge breaking away under a walker who stops or turns back on it in the escape U05, C62). `returnCue` is the sound of the return (Swamp U05, Desert U06).
- `hands`: the tools, where each rides when not held (belt hook, sheath, iron holder, belt loop; Desert's sun disc in a canvas satchel on the left hip, SP15, and the key in the same satchel once the disc is set, C58), which hand. Desert's holders are placed by the builder (C57). Swamp's stone disc is carried in two hands and set down within reach while the machete works (C55).
- `messages`: his 6:26 PM words; the items that get a pick-up message; the words of each message; where it floats; that the way forward stays shut until the tools are picked up. `neededLater` lists the things taken later in the walk, each with the words shown when it is dropped and its `returnsTo` (C63); the Desert's brush is listed there too, since it has no start message (C89). `unreachable` names the known places a thing cannot be reached from, the escape's rising water or sand among them (C82).
- `creatures`: each creature, its unit, what it does, hits to fall, what it never does.
- `performer`: his 6:26 PM words; the rules of section 13.
- `method`: `scenery` ("baseline" until the manager changes it by addendum), `heroMeshes` ("script" until the manager changes it by addendum), and the notes of section 12.
- `film`: maxSeconds 180 (his words), bodySeconds 165 and fps 30 (planner's), finalResolution (slot), cuts ["With Prompt", "Without Prompt"], moments (the nine "Moments for the film" from the outline, in order), promptText "asked at the rough cut", hookSeconds 3, timing, minShotSeconds 2, cutToleranceFrames 1, shutterDegrees 180, and `loop` {minSeconds 6, maxSeconds 9, crops ["4:3", "1:1"]}. There is no `film.loopSeconds`: every file cites `film.loop.minSeconds` and `film.loop.maxSeconds`.
- `export`: the name of every delivered file (section 5). `export.files.portfolioVideo` is "<Project> - Portfolio Video - 1920x1080.mp4" (house rule 14; C49).
- `elevenlabs`: cap (slot), capWords (the words until the slot is filled, C47), heldForNotes (set by the same addendum or edit that sets the cap, C41), soundModel `eleven_text_to_sound_v3` (proposed; settled by Brandon's pick after the model test, as `kit/12-SOUND.md`, 5. Spending, has it: only the model test is bought before his pick), soundModelWords ("Not picked yet. ..." until he picks, then his words with their date; rows 2 and on of `order` are bought only once it holds them, C66), paidRetries 1 (the one paid remake of a file after a failed check), callRetries 1 (the one retry after a failed call), modelTest (three sounds, each once on v3 and once on v2), statedPrices {soundCreditsPerSecond 11, basis as the Sound Cues file states it}, order, checks, musicGenerated false, voice "none".
- `music`: generated false, his 3:23 PM words, file "None yet", sourceDir `audio/music/source` (where his file is kept; every file that names the folder names this one), `grid` {bpm 120, beatsPerBar 4} (the planner's marked grid the cut is made on until his file arrives), matchLufs -18.
- `mix`: programLufs -18, truePeakMaxDb -1.0, and the bed and event relations the sound writer sets; `mix.rooms` takes each room's size from `world/layout.json`; starting numbers, kept by measurement and settled by Brandon's ear at Review stop 3, in the whole-film preview, the first mix he hears (C64).
- `look`: file `config/look.json`, target `LOOK`, his 4:34 PM words on the bar, and `lightGroups`. The names are fixed here and are the same in the config and in `kit/04-LOOK.md`: Swamp `sun`, `sky`, `openings`, `lantern`, `dusk`; Desert `sun`, `sky`, `openings`, `fires`, `torch`, `night`. `sun` is the direct low sun outside; `sky` is the open sky's soft light outside; `openings` is daylight that comes in through a roof hole or doorway `world/layout.json` gives; `fires` (Desert) are the fixed fires in the world, each on its own: lit by the walker, except the camp's oil lamp, which burns on arrival and is the only one that does; `lantern` and `torch` are the walker's carried light; `dusk` (Swamp) is the outside light of the escape. `night` (Desert) is the light of the night in the escape (C71): outside, a moon high overhead, out of frame in both `S13` and `S13b`, with the stars as its soft light (the manager's call, Dec 1, 2026), the thing the pale cool light on the fallen front and on the open sand comes from; inside, the moon's light through an opening `world/layout.json` gives, the roof hole of the hall of pillars and the doorway at the top of the ramp (C61). There is no fill group: a place is lit only by the sky or by a thing in it.

## 12. Method (kit/03-METHOD.md)

Start from what the studio has already built. The baseline is the Metal Cabin way (the studio's last headset test, on this same stack), improved where it scored 6:

- Rooms and props modelled by headless Blender scripts from `world/layout.json` and the pictures.
- Light path-traced once and kept per lamp or fire, so a room can be lit one fire at a time. This suits the Desert, where the walker lights each room.
- Dim, pooled light and dirty, worn, uneven surfaces. Metal Cabin's 6 was bright and even light and surfaces too clean.
- Surfaces from generated and photographed data (textures, height, normal maps), not shapes written in code. The Carcass scored 4 to 6 with code-shaped surfaces (STATED, its PROGRESS.md).
- The frame-stepped capture of the emulated headset view, the fixed clock, the grip method, the every-tick check.

What Metal Cabin measured (STATED there; repeat in 03-METHOD as the VR Poker kit does): the whole route in under ten hours with eleven agents; 4 to 7 seconds a frame at 1920x1080 in software and 90 to 100 seconds to load; 988,520 triangles and 254 draw calls in the headset view; frames byte-identical across machines; score 6; never run on a real headset. That repo is private, so its files are not copied into these public repos: use its methods and numbers and write the code again.

Each unknown below gets three things in 03-METHOD: the method, the early test and its phase, and the named fallback. Each also gets one line "On the headset later:" saying whether the showcase method can be brought down to a Quest, and if not, why.

| Unknown | Method | Early test | Fallback |
|---|---|---|---|
| Large organic places at a score of 7 or more | Baseline, with sculpted detail baked to maps and scattered pieces (roots, vines, rubble, sand) placed by seed | Phase 3, the look-sample unit | Narrower views: more fog, dark and depth of field where the picture allows it; fewer, better pieces |
| Scenery made from the pictures as splats (an addition, off by default) | A picture is turned into a splat room by World Labs and drawn with Spark beside the meshes | Only if Brandon gives a key: his sign-up and his spend, asked once by the manager. Then Phase 3 makes the look-sample unit both ways and the manager picks by the score | The baseline. At $0 the baseline is the method. The build never signs up and never spends |
| Hero things (kings, mask, idol, stone heads, creatures) | Sculpted by script from their sheets, with generated surface maps | Phase 3, one hero thing in the look-sample unit | A paid picture-to-model service is Brandon's spend, asked once by the manager; without it the script route stands, with tighter framing |
| A carried light over baked rooms | Baked light per fixed fire, plus a real-time light on the torch or lantern that lights surfaces through their normal maps | Phase 3. Desert: the look-sample unit in its dark state. Swamp (the boardwalk has no dark state): the lantern in the trunks' shadow on the boardwalk, and one bay of the log run built ahead | The carried light as a real-time pool with no shadows, and one extra baked set "torch near" per zone |
| Water you wade and look under (Swamp) | A water surface with ripples from the walker, a separate look under the surface, life under it | Phase 3 (the boardwalk has the water) | Calmer water with fewer reflections; the head-under view as a short set piece |
| Fire, gold and dust (Desert) | Fire as light first; gold with real reflections of the lit room; dust in the light shafts | Phase 3 (the gallery has all three) | Reflections from a capture of the room, re-made when a fire is lit |
| Creatures that move like animals | Rigged by script; gait driven by the ground and the target, not a fixed loop | Phase 2, a grey creature in its own hall on the blockout, through every action in `creatures`; Phase 3 with its surface | Shorter looks at it: partly hidden, in shadow, in water |
| Rooms that break, flood and fill | Baseline: the rooms are meshes and break as meshes, pieces pre-broken by script and stepped on the fixed clock; rising water or sand as a moving surface with spray and dust. If splat scenery is switched on: the splats are not cut; the room is swapped for an "after" room under a dust front, with tremor, mesh blocks and sand or water, and every hero falling piece is a mesh from the start | Phase 4, on the escape unit's blockout, judged in motion | Fewer, larger pieces and more dust; cut away in the film |
| A film that looks human-played | The performer, section 13 | Phase 2 clip on stand-ins, Phase 3 clip in the look sample, judged by Brandon at Review stop 1 | Shorter shots cut on action, each showing one clean movement |
| Pick-up messages in a headset | Words that float in the world near the thing: plain letters, warm white, soft shadow, no panel (section 20) | Phase 2, the reading test sets the letter size | The same letters with a stronger shadow. Never a card |
| A real headset | Not in this plan. The emulator is never reported as a headset | none | The Quest stage |

Measured in planning (cite from the RESULTS.md files, with their labels): splat frames in software, 6.25 s at 1920x1080 with 500,000 splats, 20.83 s with 2,000,000, 26.60 s at 3840x2160 with 2,000,000; Spark draws correctly inside an IWSDK 1.1.0 app on a flat screen and in the headset emulator, and the multiview path a real Quest uses is UNKNOWN; a carried light on splats gives a warm pool with no shadows; water on splats, by the tester's own eye: 7 waist-deep from above, 7 under the surface, 7 sun glitter; 6 shallow water, 6 depth tint, 6 the waterline; 5 a mesh boat; 4 the waterline zoomed in, 4 a light net on walls; the two fallbacks 4 (a static cube map) and 3 (no reflection); the free picture-to-model route gave a bare shape scored 3 of 10. STATED by Spark's makers: "Quest 3: 1 million splats or less" (https://sparkjs.dev/docs/performance/). All splat test material was a vendor sample room; none of it ships.

Creature motion, measured in planning (`spikes/creature-motion/RESULTS.md`, Dec 1, 2026): a first rig written in code, grey shapes, no surface. Scorpion 5.6 of 10 and spider 5.3 by the tester's own eye from frames (it could not watch video); no action reached 7. Feet do not slide (largest slide under 0.001 mm), no leg fails to reach, the same frame drawn three times is byte-identical. It reads as a puppet, not a machine. What the tester lists to raise it, none of it built: break the mirror and unison between sides and legs by a few frames; life in held poses (tremor, pincers and fangs working, feet re-planting); follow-through in tail, abdomen and claws; bend and stumble on a hit, not a rigid shove; different timing for each action; a second strike that is not a copy of the first. 03-METHOD carries this list as the starting point for the creatures, and R9 Alive judges it.

Rooms that break, measured in planning (`spikes/breaking-splat-rooms/RESULTS.md`, Dec 1, 2026, a vendor sample room of 500,000 splats, software drawing, stills only): no trick reaches the pass mark of 7 by the tester's own eye. Best: dust drawn as splats (6) and the swap of the room for an "after" room under a dust front (6, with its two half-covered frames at 7). Pieces cut out of the splat room scored 3 to 4: the room is a shell one splat thick, so a piece is a soft sheet with no back and the hole behind it is black. Added to the untouched room, dust and sand as splats sort correctly against it, and mesh blocks hide and are hidden correctly. MEASURED cost: each trick 5.3 to 6.6 s a frame against 6.2 to 6.5 s for the plain room at 960x540; a second splat mesh over the same splats 11.75 s; the swap strip a median of 11.7 s a frame at 1920x1080. UNKNOWN: anything in motion, anything on a Quest 3, a second room file loaded beside the first, a room made from our own pictures.

From the studio's own headset builds (`research/prior_webxr_builds.md`, Dec 1, 2026), rules these kits keep: one render path, WebGL2 through the toolkit's own three.js; no hosted file over `repo.hostedFileMaxMb`; nothing ships that a script cannot rebuild; aim 9, minimum 7, fresh reviewers, two teams; the emulator is never reported as a headset.

One rule of the VR Poker kit is changed here on purpose, in one place only (`kit/03-METHOD.md`, "Where image generation and other tools help"). VR Poker says picture-to-model tools are for small props only, never the room. These kits say: scenery made from the pictures as splats, and hero things from a paid picture-to-model service, are each allowed only when the manager switches them on by addendum after Brandon's own sign-up and spend (`method.scenery`, `method.heroMeshes`). Never for the walker's hands. A splat file is the one thing that ships without a script that can rebuild it for free; the addendum that switches it on records the paid call that made each file. The addendum that switches a model service on names the service and quotes the licence of its outputs; a service whose licence limits where its outputs may be shown or used is not switched on unless Brandon has decided it in his own words, with the limit put to him in the licence's own words (C91).

If splat scenery is switched on (all from `spikes/spark-on-iwsdk/RESULTS.md`): every splat room needs its own plain collision mesh, floor and walls, in place before the walker arrives (MEASURED: with the toolkit's movement on and no floor mesh the walker fell 2,691 m in two minutes); the main script with Spark in it is 9.4 MB against the 10 MB hosted-file limit, so it must be split (MEASURED); the toolkit always asks for multiview and antialiasing and the emulator does not use the multiview path, so Spark on a real Quest is UNKNOWN (the main risk for the Quest stage); walking, grabbing and collisions inside a splat room were not tested.

World Inventory and World Layout become data under `world/`. They change only by addendum.

## 13. The performer (the film must look human-played)

- The film is cut from a written performance for the head and both hands, played through the real world in `capture`, not from a camera path.
- It moves the way a confident person moves: eyes and head lead before the body turns; turns ease in and out; a small rise and fall with each step; pauses to look at things; hands reach in curves and settle; weight shows when lifting. No fake stumbles or fumbles.
- The early motion test: one short clip of walking, looking and picking something up, repeated until Brandon says it feels human. The full film is not recorded before that (Review stop 1).
- How many rounds it takes is UNKNOWN.
- The film shows the nine moments in order, cut, not beginning to end (his 2:58 PM words). Whether the pick-up messages appear in the film: the first one is shown once, in moment 1, and Brandon sees it in the rough cut.

## 14. Quality (kit/07-QUALITY-BAR.md)

- The rules are `kit/shared/quality-bar.md`. The kit adds only the project's own checks, judged views and critics.
- The comparison pictures (`anchors/`) do not exist at commit f3d58b2. So, as the VR Poker kit has it under "Until the sets exist": no unit is scored above 6; `6, clear` is a stand-in and not a pass; only Brandon's word finishes a unit; a unit that stops improving is `parked` after rule 17; approving Review stop 3 accepts every unit it shows. Copy that section's logic, with this project's units.
- Critics: R1 Match (against the key, or the pending picture), R3 Surface and detail, R4 Motion, R5 The whole, R6 Scroll stop, R7 Compression, R8 Interface (the pick-up messages, the hands, the set-back), R9 Alive (the creatures and the performer: does it move like an animal, does it look played by a person).
- Fault kinds this project adds: "Looks like a game" (a health bar, a score, a floating menu, anything arcade); "Moves like a machine" (the performer or a creature); "Light does not come from a thing" (a room lit with no fire, lamp or opening to explain it).
- Judged views: each unit's test view as a still at the film tier and a clip of `quality.clipSeconds` seconds along the performer's path; `whole.film` at the preview tier. The three low views of Swamp are judged as section 6 says (Test views and the walker's eye): the test still by R1 only, the walker's still by every other critic. At a review stop every unit is shown as its test still beside its picture; the walker's stills are for the critics and are not added to a review stop.

## 15. The manager (AGENTS.md, "The manager"; model: the VR Poker section)

- His words: the 3:44 PM quote.
- The manager's messages start with `MANAGER:`. A line for the manager starts with `FOR THE MANAGER:`. The build never waits for the manager.
- The manager decides how: methods, tools, order, troubleshooting, which of two readings holds, whether a fallback is taken. It does not decide what the walker sees, hears or does beyond the kit; that is Brandon's.
- The `BUILD MODE` opener is Brandon's to paste. A `MANAGER:` message never starts a build. A `MANAGER:` message may tell the chat to carry on from `kit/PROGRESS.md` after a task ended early, except after a blocked turn (below).
- A change to the cap, the look, the story, a room, a creature, or what a review stop holds needs Brandon's quoted words with their date.
- House rules 22 and 23 as in the VR Poker kit: the one line goes to the manager; a manager message that quotes Brandon's words and links the manager's chat is treated as his.
- No hold may be released by the manager in these projects.

Blocked turns (a project rule, in AGENTS.md under its own heading):

- The notice, word for word: "[SYSTEM: The model provider's safety classifier blocked a turn, and the blocked part of it has been removed from this conversation. Wait for the user's next message before resuming.]"
- It stopped both planning chats five times on Dec 1, 2026 (STATED by those chats: Desert three, Swamp two). The cause is UNKNOWN. The planner's best reading, not proven: gridded measuring copies of the pictures.
- So: never draw a grid, cells, numbered squares, rulers or lines across a picture or a render, and never open one that has them. Measure from `world/layout.json` and from the scene by code. Compare pictures side by side, unmarked.
- If the notice appears: do what it says. After Brandon's next message, log the step that was under way, do not do that step the same way again, tell the manager in a `FOR THE MANAGER:` line, and go on with other work. A message from the manager does not stand in for Brandon's.
- If a helper agent reports the notice: stop that step, do not try a third way, tell the manager.

## 16. Sound (kit/12-SOUND.md; model: VR Poker 12-SOUND)

- His words: the 3:23 PM and 7:06 PM quotes.
- The direction (the manager's, as the Sound List has it): film-grade, real, the weight of an adventure film; every sound made by a thing in the world and coming from where that thing is; nothing cartoonish, animated or fun; no arcade, game or interface sounds; no stingers, risers or whooshes; no generated music; no voice.
- The list: `sound/cues.json` is a copy of `planning/<Project> - Sound Cues.json`. Its specs are not edited by the build.
- The cap is the slot. Until it holds a number: no call, not even a test (house rule 17). The builder builds everything that costs nothing; events are silent. A cap or a model pick that arrives after a build has started comes in only by the manager's addendum with Brandon's quoted words; `npm run sound` buys only once the config holds the number (C41). The words for nothing spent are "0 credits (no budget set)".
- Order of spending, the price test, the ledger, one buyer, the one remake, quality never trimmed to fit: as VR Poker 12-SOUND sections 4 and 5, with this project's order from the Sound List ("Order of spending") and the model test first.
- Music: Brandon's file, when it arrives, kept under `music.sourceDir` (`audio/music/source`). Treated as cleared (house rule 16).
- The sound model (changed 6:28 AM MT, Dec 2; C116): `eleven_text_to_sound_v3` is the manager's pick (Dec 2, 2026). The model test is bought first, on both models; rows 2 and on follow at once on the model in use. Its clips go to Brandon once, marked A and B; which was which is told at Review stop 2. He may overrule by ear; then the manager's addendum sets the model. What stood here before: Brandon picks it after hearing the model test, and every later row waits for it (the manager's ruling, Dec 1, 11:16 PM MT). `kit/08-BUILD-ORDER.md` and `kit/10-KICKOFF.md` say the same and cite `kit/12-SOUND.md`, 5. Spending.
- Nobody in the build can hear: checks that need no ears. How a sound sounds stays UNKNOWN until Brandon has heard it (the model test when it reaches him, the whole first pass at Review stop 2); how the mix sits stays UNKNOWN until he has heard the whole-film preview at Review stop 3 (C64).
- Two calls of the manager that stand until Brandon speaks (Dec 2, 2026, C50): the walker's own breath and effort are not made, and the live world plays no music. Both are listed in `kit/10-KICKOFF.md`, Things only you decide, as calls he can change.
- The model test is marked A and B, with no model name (C45).

## 17. Writing rules for every kit file

- Plain, brief, concrete. Short sentences. No emojis, no italics, no nested lists. Bold only where the template has it.
- Times in Mountain Time. Label claims MEASURED, STATED or UNKNOWN.
- The project's name is written in full, exactly: "Swamp Temple Expedition", "Desert Tomb Expedition".
- Say "the walker" for the person in the world, and "the performer" for the written performance that plays the walker for the film. Say "the experience" or "the world", not "the game" or "the level".
- Every number lives in `config/showcase.json`; kit files name the key.
- Mark every call that is not Brandon's as "the planner's call (Dec 1, 2026)" or "the manager's call (Dec 1, 2026)", as the VR Poker kit does.
- Keep the template's section order and headings where the template has them. Delete the template's parts for other kinds of project.
- Text that does not depend on the project must be word for word the same in the Swamp and Desert versions of a file.
- A file should be about as long as its VR Poker counterpart needs, not longer. Do not copy VR Poker's poker, talk, face or shop material.

## 18. Section headings (fixed, so that one file can cite another by heading)

Cite another file as `kit/NN-NAME.md`, then the heading, as the VR Poker kit does. Use only these headings as citation targets. A writer may add `###` headings under them.

- `AGENTS.md`: What you are making; The manager; Blocked turns; Memory; Three things that never touch each other (with The floor, Count limits, The clock, The quality check); Waits; Stop conditions; Showing the work; The workspace; Supporting agents; Git; Conventions; Sound; What matters most; Assets; Never.
- `kit/00-README.md`: Reading order; Which file wins; Working protocol; Vocabulary.
- `kit/01-BRIEF.md`: What it is; The idea; The walker and the viewer; The film (with Rules for the opening, The nine moments, Timing); The camera; The soundtrack; What Brandon receives; The card; Not in this project; What the Builder may tune.
- `kit/02-SUBJECT.md`: The world and subject; The route (the Areas table); Mechanisms; Creatures; Things the walker holds or picks up; Light by area; Air and surface effects by area; Materials; What the walker can do; How danger works; The pick-up messages; The app (with The page, Moving and hands, Performance and audio in the app); The units; Views no picture shows; Points the pictures do not settle; Pieces; Framing checks; Settled differences and rejected directions.
- `kit/03-METHOD.md`: What has been measured before; What has to be true of any technique; The parts register and fallback chain (with The fallback chain); Part-by-part methods (with The places, Scenery from the pictures, Hero things, Light and the carried light, Fog and sun shafts (the Swamp only), Water, Fire gold and dust, The creatures, Rooms that break, The hands and the tools, The performer, Words in the world, Determinism and simulation caching); Sound and music; The prompt opening; The live picture; The interface; On the headset later; Where image generation and other tools help. A project keeps only the part headings it has (Water is Swamp's; Fire gold and dust is Desert's; both keep the rest).
- `kit/04-LOOK.md`: 1. The bar; 2. What sells the subject; 3. The light; 4. The lens and camera; 5. Exposure, tone and colour; 6. Glow; 7. Grain and banding; 8. Samples (computed frames); 9. Diagnostic views; 10. The ladder.
- `kit/05-ARCHITECTURE.md`: Stack; Folders; The config; The state; Determinism; Placeholders; The frame interface; Modes; The helper commands (with The quality clock, Status pictures); Recording and rendering; Hosting and the live address; Tests.
- `kit/06-ASSETS.md`: The approved images (with Settled differences); Generated and working pictures; Terms of the tools; Music and sounds; Built assets (with Sizes and formats, Recipes); Third-party files (with Where to look, Rules); What is committed.
- `kit/07-QUALITY-BAR.md`: The standard; Three kinds of automated check (with Machine checks, Measures, Deliverable checks, Sound checks); Freshness; Judged views; Packs; The critics (with Until the sets exist, The severity scale, R1 to R9, The pick); The pass bar; What to do with a critic's issues; Rounds and their limits; The plateau rule; The record round.
- `kit/08-BUILD-ORDER.md`: Before Phase 0, in every task; Phase 0 · Ground truth; Phase 1 · The adventure on paper and the rough cut; Phase 2 · Engine and blockout; Phase 3 · The look sample (quality team); Phase 4 · The remaining units; Phase 5 · Sound (build team); Phase 6 · The whole piece and the film preview; The three review stops; A review round; After the review; Phase 7 · Quality finish and delivery; REVIEW; BUILD COMPLETE; BUDGET REPORT; Extensions.
- `kit/09-QA-GAUNTLET.md`: The product; The picture; The film, sound and card; Hosting and the machine; The repo.
- `kit/10-KICKOFF.md`: Before you start; Start the build; What you will see, in order; Steering while it runs; The three review stops; The limits you have; If you get a QUALITY CHECK; If a task ends early; To ask for a status at any time; After BUILD COMPLETE; If you want more polish after it completes; Things only you decide.
- `kit/12-SOUND.md`: 1. What Brandon said; 2. The direction; 3. The list; 4. Making a sound; 5. Spending; 6. Checks that need no ears; 7. Music; 8. In the world; 9. What Brandon hears.
- `kit/PROGRESS.md` keeps the template's headings and has at least these, spelled so, because `AGENTS.md` and `kit/08-BUILD-ORDER.md` name them: `## Status` (with lines that begin "Build:", "Review stop 1", "Review stop 2", "Review stop 3", "Quality check:", "Wake-up:"); `## Opener`; `## Latest pictures`; `## Sound`; `## Workspace record`; `## Look lock`; `## Decisions made by the Builder`; `## Calls by the manager`; `## Notes from Brandon`; `## Blocked turns`; `## Running jobs`; `## Running agents`; `## From planning (Dec 1, 2026)`. A review stop's line ends in one of three states: `not reached`, `waiting`, `approved`. The "Quality check:" line ends in one of three: `not reached`, `waiting`, `answered`. The "Build:" line takes one of three values, `not started`, `in progress`, `complete` (C49). The "Build:" line of a kit that is not final reads "Build: not started. This kit is a draft and on hold."; the manager rewrites it, and the first lines of `kit/10-KICKOFF.md`, when the kit is made final. The lines Brandon or the manager types to move one: "Review stop <1, 2 or 3> approved." and "Review notes, stop <1, 2 or 3>."
- `kit/addenda/README.md`: four things change only by addendum; the fourth is the ElevenLabs cap, its words, the credits held for notes and the sound model (C41).
- Other files the kit names: `kit/PROGRESS.md`, `kit/CLOCK.json`, `kit/FAULTS.md` and `kit/REQUESTS.md` (made by the builder in Phase 0), `kit/addenda/`, `parts/PARTS.json`, `audio/LEDGER.csv`, `ASSETS.md`, `CREDITS.md`, `README.md`, `QUEST.md`.

Diagnostic views (`setDiagnostic`; names fixed): `standins`, `texels`, `light` (the baked and live light without surfaces), `fires` (which fires are lit; in the Swamp, where no fire stands but the lantern, it shows which sun shafts are on, C55), `water` (Swamp), `colliders`, `path` (the performer's path and the walker's allowed floor), `messages`. These are added to the template's four (`ids`, `albedo`, `normals`, `depth`), which stay.

Under "What matters most" in `AGENTS.md` (in place of the VR Poker kit's "The people"): his 4:34 PM words on the bar. When hours, agents or attention are short, they go first to how the places look (light, surfaces, air), then to the film looking played by a person, then to the creatures, then to everything else. A place is never a stand-in in anything Brandon is asked to judge.

## 19. Writers' report

When done, send `/root` one message: the files you wrote (full paths and sizes); every call you made that is marked "the planner's call"; anything in the sources that disagrees with this document; anything you could not fill; any place where you think this document is wrong. Do not send the file contents. End with exactly: "Kit draft part delivered to the manager."

## 20. The pick-up messages (his 6:26 PM words; the rest is the planner's call, Dec 1, 2026)

- At the start, one message floats beside each thing the walker must carry. Swamp, at the landing: the machete (in the mooring post) and the lantern (on its hook). Desert, at the dig camp: the torch, the pry bar and the sun disc (in the open crate).
- Words (`messages.items`): "Take the machete." "Take the lantern." For Desert: "Take the torch." "Take the pry bar." "Take the sun disc." A message goes when its thing is picked up. His own words for the tools were "crowbar" and "light"; the kit uses the outline's names (he also wrote "Prybar" at 3:23 PM).
- The way forward stays shut until the walker has them all. Swamp: the first vine curtain cannot be cut through. Desert: the sun disc will not turn in the door seal. A walker who gets there without one sees a message that names it and where it was left, for example "Your lantern is still on its hook at the dock." or "Your pry bar is still at the camp."
- Dropped: after `messages.dropSeconds` on the ground a message floats above the dropped thing, for example "Pick up your machete." It stays until the thing is picked up. If the walker goes more than `messages.dropFarM` away, the same words show once at reading distance, in the direction of the thing, then fade.
- A thing that cannot be reached comes back at its `returnsTo` after `messages.returnSeconds`, with no message, so nobody is stuck (changed Dec 2, 2026, C63 and C82). The rule: a thing cannot be reached when it rests where the walker's hand cannot get to it from the floor he is allowed on. The known places (`messages.unreachable`). Swamp: in the deep pool of the flooded room past its kerb, in the water beside the boardwalk or the causeway away from the path, behind a shut door, under the water of the escape. Desert: down the shaft under the blade bridge, behind a shut door or a dropped slab, under the sand of the escape. In the escape a thing under the rising water or sand is out of reach whatever the depth. A tool comes back at its `returnsTo`, which for a tool is where it rides (Desert: the torch to the walker's hand by the mask's rule, lit if it was lit, C94; the pry bar to its belt loop; the sun disc and the key to the satchel; the brush to the belt, C89; Swamp: the machete to its sheath, the lantern to its belt hook). The Swamp's stone disc comes back on the ground in front of the walker, within reach. The idol (Swamp) and the mask (Desert) come back to the walker's hand: the hand that held it, or the other if that one is full; if both are full, what the first hand holds goes to its own `returnsTo`, or is let fall if it has none. After any set-back in the escape the idol or the mask is in the walker's hand (C82).
- Things taken later in the walk get the dropped words too (`messages.neededLater`). Desert: "Pick up the key." and "Pick up the mask." (C63), and "Pick up your brush." for the brush, which is on the belt from the start and has no start message (C89). Swamp: the stone disc and the idol. While the Swamp walker cuts with the machete within reach of a disc he has set down, its dropped words wait; the count of `messages.dropSeconds` starts when the cutting ends (C55).
- Things the walker does not need (the journal, jars, coins, stones, the jewel) get no message.
- Never fixed to the screen. A message floats in the world near the thing, turned to the walker, sized to read at `messages.readDistanceM`. STATED (Plan Inputs): words fixed to the screen are uncomfortable to read in a headset. To be tested in the build, Phase 2.
- The look (the manager's pick from the design study, Dec 1, 2026, about 11:38 PM MT; shown to Brandon at 11:50 PM MT, who answered at 11:51 PM MT, "These look great!"; his eye can still change it): floating words. Plain serif letters in warm white with a soft dark shadow behind them, and nothing else: no panel, box, tag, underline, arrow, glow or icon. `messages.look` is "floating words, warm white, soft shadow, no panel". The letter size is set by a reading test in the build (Phase 2) at `messages.readDistanceM`, not by the study picture. A line never lies across another thing the walker must take: where two things are close, the line moves to the free side of its own thing. The study pictures are in `references/drafts/design-studies/` (Desert `DS Message 2D`; Swamp has no picture of this look, and its two other looks are there for reference only). If Brandon picks another look, the manager changes `messages.look` by a config edit before a build has started, by addendum after a build starts.
- In the film: the first message is shown once, in moment 1. Brandon sees it in the rough cut.
- English only. Planner's starting numbers: dropSeconds 3, dropFarM 4, returnSeconds 8, readDistanceM 1.5.

## 21. The seventh check (closing), Dec 2, 2026

Rulings C109 to C135 in `CONTRACT-CHANGES.md` answer Partner's check of the kit (thirteen items), the four reviewers' closing read and the two builder reads. Where this file and an entry differ, the entry wins. In short: the layouts' times hold planned stops and are short of the ten-minute floor, which is now a named unknown with a fallback the build takes itself (C113); the hold has its own slot (C114); the sound model is the manager's pick (C116); the credits kept for his notes are unset until the cap is his (C117); only his word at Review stop 1 passes the first unknown (C119); one question a message (C120); World Labs Atlas is named with what it buys, its cost and its terms (C122); stop 1 shows no stand-in, whoever's unit it is (C126); the workspace's own picture generator is allowed and is not a spend (C127); the two stills of the look sample have one tick and a told state (C129); the Swamp gains the part Fog and sun shafts (C131); the Desert's kings are placed (C132); unit sheets (C135).
