# Assets

Project: Desert Tomb Expedition.

What this file is: the list of every tool whose terms the build rests on, and of every file the build did not write by hand: generated pictures, generated sounds, the music, outside files and built assets. The rules for it are in `kit/06-ASSETS.md`. Where this file and a kit file differ, the kit file holds.

Labels (`kit/shared/HOUSE-RULES.md`, Reporting): MEASURED means read by the writer of the row on the page named, on the date given. STATED means someone else's report, or a page read only through a summary. UNKNOWN means not known, with what was looked for. Nothing here is legal advice: a row quotes the terms and says what was read, and no more.

Times are Mountain Time. A quote is word for word from the page named. "Date read" is the day the page was opened, not the day the terms were written.

## Terms of the tools

Written in Phase 0 by the helper agent on the branch `agent/terms`, Dec 2, 2026, between 6:07 PM and the last commit of that branch. Every page was read that day unless a row says otherwise. No account was opened, no terms were accepted, nothing was signed in to and nothing was generated for this.

The two uses the kit asks about, for each tool: (a) what the tool makes, used in a public world on the web; (b) what the tool makes, used in a published film.

### ElevenLabs

- Used for: every generated sound of the world and the film, on the sound-effects models `eleven_text_to_sound_v3` and `eleven_text_to_sound_v2` (`kit/12-SOUND.md`). Also the three clips of the bracket test, on the speech model `eleven_v4`, heard by Brandon only and never shipped.
- The plan of Brandon's account: Creator, status active. MEASURED by the lead on Dec 2, 2026, 6:01 PM MT, by a free read of the account's subscription record through the saved credential.

The pages read, all on Dec 2, 2026:

| Page | Address | What the page says of its date |
| --- | --- | --- |
| Terms of Service (the version at this address is headed "non-EEA") | https://elevenlabs.io/terms-of-use , sections 2(c), 4(a), 4(c) | "Last Updated: 09 October 2026" (MEASURED) |
| ElevenCreative Terms | https://elevenlabs.io/creative-terms , sections 3 and 4, and Exhibit 4 (Sound Effects), sections 1 to 3 | "Last updated: 09 October 2026" (MEASURED) |
| ElevenAPI Terms | https://elevenlabs.io/elevenapi-terms , sections 1.2 and 4.1 | "Last updated: October 09, 2026" (MEASURED) |
| Prohibited Use Policy | https://elevenlabs.io/use-policy , section 12 | "Last Updated: 09 October 2026" (MEASURED) |
| Service-Specific Terms (a list of six sets of terms) | https://elevenlabs.io/service-specific-terms | "Last Updated: 09 October 2026" (MEASURED) |
| Pricing | https://elevenlabs.io/pricing , the plan cards | no date on the page |
| Voice Library Addendum | https://elevenlabs.io/vla , section 2 | "Last Updated 6 March 2026" (MEASURED) |

What the terms say, in their own words:

- Who may use it commercially. Terms of Service, section 2(c), MEASURED: "(i) if you access or use our Services free of charge (such a user, a “Free User”), you may only use the Services for non-commercial purposes; (ii) if you access or use our Services through a paid subscription plan (such a user, a “Paid User”), you may use the Services for commercial purposes, but in either case, your access and use of the Services and any Output must still comply with the Prohibited Use Policy."
- What a Creator plan may do commercially. Pricing page, MEASURED: the Starter card reads "Everything in free, plus" and then "Commercial License"; the Creator card reads "Everything in Starter, plus". So Creator is a paid subscription plan and carries the commercial licence that Starter has. The pricing page says no more than that about what the licence covers; the terms above and below do.
- Who owns the sound. Terms of Service, section 4(c)(ii), MEASURED: "Except as expressly set forth herein, as between you and ElevenLabs, you retain all rights in and to your Output." Section 4(a), MEASURED: "We may enable you to download Output from some (but not all) of the Services; in such cases, you are permitted to use such Output outside of the Services but always subject to these Terms and our Prohibited Use Policy."
- (a) A public world on the web, and (b) a published film: both are in one sentence. ElevenCreative Terms, Exhibit 4 (Sound Effects), section 2 (Use of Output), MEASURED: "You may use, reproduce, modify, distribute, publicly perform, and display Output, including by incorporating it into films, trailers, advertising, video, games, applications, and other productions, subject to the Underlying ElevenLabs Agreement and the Prohibited Use Policy, and for commercial purposes only where your plan permits commercial use."
- The limit, same section, the next sentence, MEASURED: "You may exercise those rights only in respect of Output combined with other material, and you may not sell, resell, license, sublicense, distribute, or otherwise commercially exploit Output, or any part of it, on a standalone basis, or make Output available as isolated audio files or samples, or as part of any sound, sample, effects, or music library or other collection of sounds."
- The outcome for the two uses: allowed for (a) and for (b), on a paid plan, for a sound-effects sound that is combined with other material. Forbidden: a sound offered by itself, as a file, a sample or part of a library or collection of sounds.

The rule the kit draws from this (`kit/06-ASSETS.md`, Terms of the tools; `kit/12-SOUND.md`, 10. Where the sound files live), repeated here because it binds every row of sound below: the build offers no sound on its own, not as a download, not as a sample, not as a library. No generated sound is committed to this repo as a file of its own, and none is published at an address by itself.

The kit's quotes of Dec 2, 2026, checked by a word-for-word search of the text of each page as fetched on Dec 2, 2026 at 6:11 PM MT. All stand word for word:

| The kit's phrase | Where it stands today | Result |
| --- | --- | --- |
| "may use the Services for commercial purposes" | Terms of Service, 2(c)(ii) | stands |
| "as between you and ElevenLabs, you retain all rights in and to your Output" | Terms of Service, 4(c)(ii) | stands |
| "Except as expressly set forth herein, as between you and ElevenLabs, you retain all rights in and to your Output." | Terms of Service, 4(c)(ii) | stands |
| "by incorporating it into films, trailers, advertising, video, games, applications, and other productions" | ElevenCreative Terms, Exhibit 4, section 2 | stands |
| "for commercial purposes only where your plan permits commercial use" | the same sentence | stands |
| "only in respect of Output combined with other material" | Exhibit 4, section 2, second sentence | stands |
| "make Output available as isolated audio files or samples, or as part of any sound, sample, effects, or music library or other collection of sounds" | the same sentence | stands |
| each page "last updated 09 October 2026" | the head of both pages | stands |

Output of a speech model (the three clips of the bracket test, `eleven_v4`):

- Exhibit 4 does not cover them. Its section 1, MEASURED: "References in this Exhibit 4 to Output are to audio generated using Sound Effects, whether you generate it or lawfully obtain it through Community Sharing." So the limit on a sound offered by itself is, by its own words, a limit on sound-effects output.
- What does cover them, MEASURED: the Terms of Service, sections 2(c) and 4(c)(ii), quoted above (a paid user may use the Services commercially; the user retains all rights in the Output), and the Prohibited Use Policy. The ElevenAPI Terms, section 4.1, MEASURED: "Materials you submit and Output generated through any Covered Functionality are Customer Content or Content under the Underlying ElevenLabs Agreement and may be used as that agreement provides."
- No set of terms for Text to Speech is on the list of Service-Specific Terms (MEASURED: the list names ElevenAgents, ElevenCreative, ElevenAPI, Music, Speech to Text and Productions).
- UNKNOWN: whether ElevenLabs has issued terms for the model `eleven_v4` by itself. The ElevenAPI Terms, section 1.2, say that ElevenLabs "publishes Service-Specific Terms and Model-Specific Terms for particular Services and models". Looked for: a search of elevenlabs.io for model-specific terms of Eleven v4, and the list above. None was found; that is not proof that none exists.
- UNKNOWN: whether the voice the test uses (the first of the account's own list) is a voice of the Voice Library, to which the Voice Library Addendum would apply. MEASURED on that addendum: the word "commercial" is not on the page; of people who use a shared voice it says only "others may be able to generate Output with the User Voice Models you have shared in our Library".
- None of this changes what the build does: the three clips are kept in the private sound repo, reach Brandon in the chat, and never ship.

What the kit seems not to know, or leaves open:

- A pack. The terms do not say what "combined with other material" means, nor what a "collection of sounds" is. Whether a pack (several sounds in one file, with an index of each sound's start and length) served at a public address is "Output combined with other material" or "part of any ... collection of sounds" is UNKNOWN: the terms are silent. The kit already keeps every pack off any public address until Brandon has answered where generated sound may live (`kit/addenda/001-hosting-pushes-opener.md`, Part A, rule 16).
- Passing rights on. Prohibited Use Policy, section 12, MEASURED: a user may not be "Making our Services or Output available to your own end users or other third parties on terms more permissive than those that apply to you". So if this repo or the live world is ever given a licence that lets others reuse its files, the generated sound must be left out of that licence in so many words.
- Sharing with other ElevenLabs users. Exhibit 4, section 3, MEASURED: "When you enable sharing, ElevenLabs may select and share individual Outputs it considers suitable, for example based on user engagement, in the community sound effects library." and "ElevenLabs will not make an Output available to other users through Community Sharing unless you have enabled sharing." Whether that setting is on in Brandon's account is UNKNOWN; it was not read. If it is on, a sound made for this build may be offered to other users of ElevenLabs.
- Sameness. Terms of Service, section 10, MEASURED: "the Output generated by you using the Services may not be unique across users".
- Which version of the terms. The page at https://elevenlabs.io/terms-of-use is the version for people who live outside the European Economic Area, Switzerland and the United Kingdom; it names another version for those places (https://elevenlabs.io/terms-of-use-eu), which was not read.

### The workspace's own picture generator

Row not yet written. In progress, Dec 2, 2026.

### Blender

Row not yet written. In progress, Dec 2, 2026.

### ffmpeg and ffprobe

Row not yet written. In progress, Dec 2, 2026.

### The code the world runs on and is tested with

Row not yet written. In progress, Dec 2, 2026.

### Spark

Row not yet written. In progress, Dec 2, 2026.

### World Labs Atlas

Row not yet written. In progress, Dec 2, 2026.

### The two hosts

Row not yet written. In progress, Dec 2, 2026.

### A paid picture-to-model service

None is named and none is in use: `method.heroMeshes` is "script" (`kit/03-METHOD.md`, Hero things). There are no terms to read. If one is ever switched on, the manager's addendum names it and quotes the licence of what it makes, and its row is written here before its first file is kept (`kit/06-ASSETS.md`, Terms of the tools).

### What follows for the build

Not yet written. In progress, Dec 2, 2026.

## Working and generated pictures

One row for each kept picture the build generates. A working picture's row says "working picture", which view it stands for, which pictures were passed to it, the tool and its version as the workspace names them, and where its `RECIPE.md` is. A generated picture that becomes a texture gets its row and its recipe before it is used (`kit/06-ASSETS.md`, Generated and working pictures, and Recipes). No generated picture is committed before the row of the picture generator, above, is written.

none

## Music

One row for Brandon's own music file when it arrives: logged as cleared, kept unchanged in the private sound repo under `music.sourceDir`, with no licence question raised (`kit/06-ASSETS.md`, Music and sounds; `kit/shared/HOUSE-RULES.md`, rule 16). No music is generated.

none

## Generated sounds

One row for each kept generated sound: the cue id and file number, the tool and model, the date, and its record at `audio/records/<cue-id>.md`. The sound files themselves are in the private sound repo and never in this one (`kit/12-SOUND.md`, 4. Making a sound, and 10. Where the sound files live).

none

## Outside files

One row for each file that comes from outside and was not made by the build (a photograph, a surface set, a sky, a font): the file, its address, its licence, the credit it asks for, and the date. The row is written before the file is used, and its line goes into `CREDITS.md` in the same commit. Only public domain, CC0, or a licence that clearly allows commercial use in a public world on the web and in a published film (`kit/06-ASSETS.md`, Third-party files).

none

## Built assets

One row for each kind of asset the world loads that a script of this repo makes (models, skeletons, actions, pre-broken pieces, baked light, textures, packs): what it is and the script or `RECIPE.md` that makes it again (`kit/06-ASSETS.md`, Built assets). A splat file or a paid hero mesh would be listed here with the paid call that made it, and only if the manager has switched it on by addendum.

none
