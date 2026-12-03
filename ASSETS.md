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

- Used for: working pictures (a look to aim at) and, where the kit allows it, a picture that becomes a texture (`kit/03-METHOD.md`, Where image generation and other tools help; `kit/06-ASSETS.md`, Generated and working pictures).
- What the workspace calls it, MEASURED Dec 2, 2026 by reading the workspace's own `media` skill, with nothing generated: the tool is `generate_image`, the image generation built into Perplexity Computer. Its models, by the names the workspace gives:

| Name in the workspace | What the workspace says it is | Maker |
| --- | --- | --- |
| `gpt_image_2_6_flare` | GPT Image 2.6 Flare | OpenAI |
| `gpt_image_2_6_sunburst` | GPT Image 2.6 Sunburst | OpenAI |
| `nano_banana_2_1` | Nano Banana 2.1 (a call that asks for `nano_banana_2` is served by it) | Google |
| `nano_banana_pro` | Nano Banana Pro | Google |
| `seedream_5` | Seedream 5 Pro (`dola-seedream-5-0-pro-260628`) | ByteDance |

- A call that names no model runs on one of the two GPT Image models, and the workspace does not say which one ran; such a picture's row can only say "the default model". A row that must name its model has to ask for the model by name.

Perplexity's terms. Which set governs depends on the kind of account, and this file does not record which kind is in use. All pages read Dec 2, 2026, all MEASURED unless marked.

| Set of terms | Address | What the page says of its date |
| --- | --- | --- |
| Enterprise Terms and Conditions (an account of an organization) | https://www.perplexity.ai/hub/legal/enterprise-terms-of-service , sections 1.1, 1.3, 1.4, 1.6, 7.2 | "Last updated August 3, 2026" |
| Enterprise Agentic-Specific Terms (they name "the Computer functionality") | https://www.perplexity.ai/hub/legal/enterprise-agentic-specific-terms | "Last updated August 3, 2026" |
| Terms of Service in force today (an account of a person) | https://www.perplexity.ai/hub/legal/terms-of-service-prior-2026-01-23 , sections 1.1, 5.1, 5.2, 6.4; reached by the link "Read the current Terms" at the head of the next page | "Last updated January 23, 2026" |
| Terms of Service that take over on January 1, 2027 | https://www.perplexity.ai/hub/legal/terms-of-service , sections 1.2, 5.1, 5.2, 6.4, 8.1 | "Effective: January 1, 2027" |
| Acceptable Use Policy (part of every set above) | https://www.perplexity.ai/hub/legal/aup , sections 2, 3, 4 | "Effective: January 1, 2027; Read the current AUP". The version in force today was not read. |
| Third-Party Models & Terms | https://www.perplexity.ai/hub/legal/third-party-models | "Last updated November 25, 2025" |

No terms written for generated pictures, or for what Computer makes, were found apart from these. Looked for: the list of documents on https://www.perplexity.ai/hub/legal , a search of perplexity.ai for terms of Computer and of generated content, and the help page "What is Computer?" (https://www.perplexity.ai/help-center/en/articles/13837784-what-is-computer , STATED through a summary: it says nothing of who owns what Computer makes).

An account of an organization (Enterprise terms), in the terms' own words:

- Who the terms are with: "the organization on whose behalf you are accessing or using the Services (“Customer”)".
- 1.1: "Customer may, on a non-exclusive, non-sublicensable and non-transferable basis during the term of this Agreement, use the Services for Customer’s business purposes."
- 1.3.1: "As between Perplexity and Customer, and to the extent permitted by applicable law, Customer (i) retains all ownership rights in Input and (ii) owns all Output. Perplexity asserts no ownership rights in any Output and, to the extent it obtains any such rights by operation of law or otherwise, hereby assigns such rights to Customer."
- 1.6: "Customer agrees to comply with Third-Party Terms, to the extent applicable to Customer’s use of the Service."
- 7.2: "OUTPUTS MAY NOT BE SUBJECT TO PROTECTION UNDER INTELLECTUAL PROPERTY LAW".
- The Agentic-Specific Terms add nothing on who owns a picture. They say what a user does through Computer is the user's own doing: "all Actions taken by Agentic Features are deemed to be taken by the applicable Authorized User and not by Perplexity".
- (a) and (b): no sentence of these terms limits where Output may be shown, and none names a public web page or a film. The owner they name is the organization, not the person at the keyboard.

An account of a person, today and until January 1, 2027, in the terms' own words:

- 5.1: "We hereby permit you to use the Services for your personal, non-commercial use only".
- 5.2(e), in the list of what a user may not do: "exploit the Services for any commercial purpose, including without limitation communicating or facilitating any commercial advertisement or solicitation".
- 1.1.2: "You may not (i) publish any Output generated by the Services without clearly citing the Services, or (ii) misrepresent the source of any Output or the fact that it was generated by artificial intelligence."
- 6.4.1: "the Company does not claim any ownership in Your Content; provided that, the Company or its affiliates and their respective licensors own and will continue to own the Services and any and all other software or technology that was used to generate any Output." "Your Content" is what the user puts in; the terms do not say in so many words who owns Output.
- (a) and (b): publishing is not forbidden, but it is tied to two limits: personal, non-commercial use only, and no Output published "without clearly citing the Services".

An account of a person, from January 1, 2027, in the terms' own words:

- 5.1: "We hereby permit you to use the Services for purposes that comply with these Terms and our Acceptable Use Policy". The words "non-commercial" and "citing" are no longer on the page.
- 1.2(b): "You may not misrepresent the source of any Output or the fact that it was generated by artificial intelligence."
- 1.2(a): "Your use of the Perplexity Engine, including any Outputs, may also be subject to license and use restrictions set forth in a third-party LLM license, if applicable."
- 6.4(a): the same sentence as 6.4.1 above. Who owns Output is still not said in so many words, and commercial use is not named at all.

For every kind of account, the Acceptable Use Policy (the version effective January 1, 2027), in its own words. A user may not:

- section 2: "Create content that you subsequently claim was created solely by humans, or otherwise misrepresent the provenance of information or content";
- section 3: "Remove watermarks, metadata or other indicia intended to identify outputs as artificially generated or manipulated, or circumvent abuse protections or safety filters, whether Perplexity’s or those of a third party";
- section 4: "The Services may use AI models provided by third parties. When using the Services, therefore, you must comply with those parties’ acceptable usage policies."

The model makers' terms. Each is a contract between the maker and its own customer; a user of the workspace is not that customer, and reaches these terms only through the sentences of Perplexity's terms quoted above. All read Dec 2, 2026, MEASURED.

| Maker | Is it on Perplexity's list of third-party terms | Page read | In the terms' own words |
| --- | --- | --- | --- |
| OpenAI (the two GPT Image models) | Yes, as "GPT, DALL-E and o models", with the address openai.com/policies/business-terms. The list does not name GPT Image. | OpenAI Services Agreement, https://openai.com/policies/business-terms , sections 4.1, 4.3, 4.4; "Updated: December 1, 2025", "Effective: January 1, 2026" | 4.1: "As between Customer and OpenAI, to the extent permitted by applicable law, Customer: (a) retains all ownership rights in Input; and (b) owns all Output. OpenAI hereby assigns to Customer all OpenAI’s right, title, and interest, if any, in and to Output." 4.3: "Customer is solely responsible for all use of the Outputs and for evaluating the accuracy and appropriateness of Output for Customer’s use case." |
| Google (the two Nano Banana models) | Yes, as "Gemini and Veo models", with the addresses developers.google.com/terms and ai.google.dev/gemini-api/terms. The list does not name Nano Banana. | Gemini API Additional Terms of Service, https://ai.google.dev/gemini-api/terms , Use of Generated Content, and Disclaimers; "Effective March 23, 2026" | "Some of our Services allow you to generate original content. Google won't claim ownership over that content. You acknowledge that Google may generate the same or similar content for others and that we reserve all rights to do so." "You're responsible for your use of generated content, and for the use of that content by anyone you share it with." "Use discretion before relying on, publishing, or otherwise using content provided by the Services." |
| ByteDance (Seedream 5 Pro) | No. The list has no row for ByteDance or Seedream. | BytePlus General Terms for AI Services, https://docs.byteplus.com/en/docs/legal/AI-Services-terms , section 2.1; "Last updated: August 28, 2026 11:39:50". BytePlus is ByteDance's service for developers. | 2.1: "To the extent permitted by applicable law, as between you and BytePlus, you own the Output generated in response to your Input, and BytePlus does not claim ownership of such Output." and "Any intellectual property rights or other lawful rights or interests in underlying data or content embodied in the Output remain with BytePlus, its Affiliates, or the relevant third-party rights holder." |

- None of the three pages names commercial use of a generated picture, a public web page or a film, and none sets a limit on them. Each maker also has a usage policy on what may be made at all (Perplexity's list gives openai.com/policies/usage-policies and policies.google.com/terms/generative-ai/use-policy); those were not read.
- UNKNOWN: through which service of ByteDance the workspace reaches Seedream, and so whether the BytePlus terms above are the ones that apply. Looked for: a row on Perplexity's list of third-party terms; there is none.
- UNKNOWN: whether Perplexity's list, dated November 25, 2025, is complete for the image models the workspace offers on Dec 2, 2026.

Which of the kit's three cases holds (`kit/06-ASSETS.md`, Terms of the tools):

- The terms forbid use in a public world on the web or in a published film: no. Nothing read says so, for any kind of account.
- The terms clearly allow it: for an account of an organization, as far as terms go. The organization "owns all Output", may use the Services for its "business purposes", and no sentence limits where Output is shown. What stays open there is not in any terms read: that the owner is the organization and not the person. That is UNKNOWN and is Brandon's to know.
- A clear restriction: for an account of a person, until January 1, 2027. "personal, non-commercial use only", and nothing published "without clearly citing the Services". This is the case the kit sends to "For Brandon to decide" and to the manager in one line.
- Silent or unclear: for an account of a person from January 1, 2027 (commercial use and the owner of Output are not named), and for Seedream on every kind of account.

Limits that matter to this build, for every kind of account:

- Say that it was generated. No generated picture, and no texture made from one, may be passed off as made by hand. A line in `CREDITS.md` and in each picture's row here that says the picture was generated, and by which model, meets the sentences quoted above. The name of the service is not an address, so this does not collide with the rule that `README.md` and the finished pages name no Perplexity address.
- Leave the marks in. The Acceptable Use Policy forbids removing "watermarks, metadata or other indicia intended to identify outputs as artificially generated". Whether turning a generated picture into a texture (a new size, a new format) counts as removing its metadata is UNKNOWN: the policy does not say. Until it is settled, keep each generated picture exactly as it came beside whatever is made from it, and crop or paint out no visible mark.
- Name the model. Ask for the model by name, so the row can say which maker's terms apply, and do not use `seedream_5` for a picture that ships while its terms are UNKNOWN.
- Sameness. Every set of terms read says another user may be given the same or a similar picture.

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
