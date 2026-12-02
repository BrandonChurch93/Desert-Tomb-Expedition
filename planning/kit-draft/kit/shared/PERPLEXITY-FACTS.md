# How the Perplexity Side Behaves

Written by Partner for whoever writes a handoff. Labels: MEASURED (checked directly), STATED (from Perplexity's documentation or an assistant's report), UNKNOWN (not tested).

Last updated: November 26, 2026 (Mountain Time).

## What Brandon can and cannot see

- A builder's work happens in turns. What reliably stays in the chat is the message the builder delivers, with the files attached to it. STATED, and consistent with every build reviewed.
- Text the builder writes between steps, and pictures drawn in an inline widget while it works, sit in a working view that collapses. Brandon reports that these disappear or cannot be opened in the mobile app. MEASURED as his experience; the exact mobile behaviour is UNKNOWN until the phone test of November 26 is answered.
- So: anything Brandon must see goes in a delivered message, as an attached picture or video file with a clear name.
- A builder can keep itself delivering on a clock by setting a short repeating wake-up that ends each turn with a status. This fixed invisible updates in the Hero build (15-minute loop). MEASURED in that chat.

## Where rules live on the Perplexity side

| Kind of thing | Home |
|---|---|
| A rule true in every chat | Memory notes |
| How to do a type of work | Skills (loaded only when needed) |
| House rules for film and 3D builds | One private Project (proposed, not yet created) |
| Facts about one project | That project's GitHub repo, in its kit |
| Anything on a clock | Automations |

- Memory notes are loaded into new chats automatically. A handoff does not need to repeat them, and should not contradict them. STATED.
- A kit should carry only what is specific to the project. Across 11 film and game repos, about 85% of each main rules file was not project-specific, and the same 17 helper tools were rebuilt each time (1,070 files, about 196,000 lines). MEASURED by a repo review on November 26.

## Rendering

- Cloud build machines have no graphics card; three.js pages are recorded in software, frame by frame. MEASURED (Drawn Frame Recorder notes).
- Builders can run several helper agents in parallel on separate machines. MEASURED across builds.
- A 4K final can take many hours in the cloud. One film's 4K render was costed at 38 to 48 hours. STATED in that chat.

## Hosting limits that affect deliverables

- GitHub blocks any file over 100 MiB and warns above 50 MiB. STATED ([GitHub documentation](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)).
- The portfolio site serves films as plain MP4 files stored in its repo. The largest today is 94.9 MB. MEASURED on November 26. A 4K film will not fit this way.

## Sound

- ElevenLabs credits are shared across the whole account. One build used about a month of credits by regenerating audio. STATED by Brandon.
- A model cannot hear a mix. Claims about how sound feels are UNKNOWN unless Brandon has listened.

## Turns, helpers, wake-ups and compaction (added November 26, 2026, answering note 002)

- Helper agents keep working after the lead's turn ends, and a helper's message starts a new turn for the lead. MEASURED in Partner's own chat on November 26: four helpers finished their work after the lead had ended its turn, and each message woke the lead.
- A helper agent does not see the lead's conversation. It gets only the message it is sent. STATED (Perplexity's tool description). Whether memory notes reach a helper is UNKNOWN.
- After a compaction, the text of a loaded skill is dropped. Its name stays in a "previously loaded" list and it has to be loaded again. MEASURED in Partner's chat on November 26. A repo file has to be read again in the same way.
- A skill saved to Brandon's own skills is private to him. It reaches his organization only if it is submitted there, which is a separate choice at save time. STATED (Perplexity's save options).
- Whether a detached job keeps running across the end of a turn is UNKNOWN. Worst Job Application Ever is measuring it.
- What a wake-up does when it fires while the builder is mid-turn (queue, interrupt or skip) is UNKNOWN.
- GitHub sign-in on a build machine can drop out. MEASURED twice on November 26 in Partner's workspace, for more than 15 minutes each time, while another workspace on the same account could still clone. A build that must fetch shared rules at the start needs a copy it can fall back on.
- A review page published on Perplexity is not public unless it is published that way. MEASURED on November 26 for four builds (401 or a "this artifact is private" wall). MEASURED on November 27, signed out: seven review pages published by their build chats as apps of their own, at addresses of the form `https://www.perplexity.ai/computer/a/<name>-<id>`, open and play the film. The Solar System page, a `pplx.app` site left at organization visibility, answers 401 with the bare text `auth_required` and shows no sign-in screen, so even its owner sees only an error outside the app. The Solar System build then made the page public itself. STATED by the build on November 27: it deployed the page as a site of its own, published that site's library entry, and gave out the library address (`https://www.perplexity.ai/computer/a/<name>-<id>`), not the `pplx.app` address. MEASURED by Partner at 2:36 PM Mountain Time in a browser with no account signed in: that address opens and the film plays. The old `pplx.app` address still answers 401.
- The delivered-status change reached the builds. MEASURED on November 26 from the chats: The Carcass (Status 129, 12:38 PM) and Character Creator (Status 205, 12:58 PM) each delivered a status that opens with the decision needed and says the build keeps running.
- The phone test (attached picture, attached video, inline widget) has no answer yet. UNKNOWN.

