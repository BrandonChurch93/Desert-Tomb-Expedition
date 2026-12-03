# Assets

Project: Desert Tomb Expedition.

What this file is: the list of every tool whose terms the build rests on, and of every file the build did not write by hand: generated pictures, generated sounds, the music, outside files and built assets. The rules for it are in `kit/06-ASSETS.md`. Where this file and a kit file differ, the kit file holds.

Labels (`kit/shared/HOUSE-RULES.md`, Reporting): MEASURED means read by the writer of the row on the page named, on the date given. STATED means someone else's report, or a page read only through a summary. UNKNOWN means not known, with what was looked for. Nothing here is legal advice: a row quotes the terms and says what was read, and no more.

Times are Mountain Time. A quote is word for word from the page named. "Date read" is the day the page was opened, not the day the terms were written.

## Terms of the tools

Written in Phase 0 by the helper agent on the branch `agent/terms`, Dec 2, 2026, between 6:07 PM and the last commit of that branch. Every page was read that day unless a row says otherwise. No account was opened, no terms were accepted, nothing was signed in to and nothing was generated for this.

Checked by the lead before this file reached `main`, Dec 2, 2026, 6:28 to 6:34 PM MT: the sentences that the rows of ElevenLabs, the picture generator and the two hosts rest on were searched for word for word in each page as the lead fetched it that evening. MEASURED: 79 phrases on 21 pages, each found; and 11 words or names that a row says are not on a page, each not found there. The rows of Blender, ffmpeg, the code, Spark and World Labs Atlas were not checked that way, except for three of their sentences, which were found.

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
| Acceptable Use Policy that takes over on January 1, 2027 (part of every set above) | https://www.perplexity.ai/hub/legal/aup , sections 2, 3, 4 | "Effective: January 1, 2027" |
| Acceptable Use Policy in force today | https://www.perplexity.ai/hub/legal/aup-prior-2025-07-08 , sections 2, 3, 4; reached by the link "Read the current AUP" at the head of the page above | "Last updated July 8, 2025" |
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

For every kind of account, the Acceptable Use Policy, in its own words. The three sentences below stand word for word in both versions, the one in force today and the one effective January 1, 2027. A user may not:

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

- Used for: models, skeletons, actions, pre-broken pieces and the baked light, made by scripts under `pipeline/` with Blender 4.5.17 LTS run with no window. Blender stays on the build machine. Only the files it writes reach the world and the film. The version number is STATED by the lead's brief: Blender is not installed on the machine this row was written on.
- Terms read: https://www.blender.org/about/license/ , the whole page: the opening lines and the parts on the licence, on your artwork and on "Add-ons (Python scripts)". The page carries no date. Read Dec 2, 2026. The page speaks of Blender as a whole and names no version.
- The licence of the tool, MEASURED: "Blender is released under the GNU General Public License (GPL, or “free software”)." "The source code we develop at blender.org is default being licensed as GNU GPL Version 2 or later." "All the components that together make Blender are compatible under the newer GNU GPL Version 3 or later. That is also the license to use for any distribution of Blender binaries."
- Who owns what is made with it, which answers (a) a public world on the web and (b) a published film together, MEASURED: "What you create with Blender is your sole property. All your artwork – images or movie files – including the .blend files and other data files Blender can write, is free for you to use as you like." And: "That means that Blender can be used commercially by artists, by studios to make animation films or VFX, by game artists to work on commercial games".
- The outcome for the two uses: allowed for (a) and for (b). The page sets no limit on files made with Blender.
- UNKNOWN: that the licence file of the 4.5 release says the same. Looked for: the file `COPYING` on the release branch, https://projects.blender.org/blender/blender/raw/branch/blender-v4.5-release/COPYING . It answered with a robot check (403) and was not read.

A limit that matters to this build, and that the kit seems not to know:

- The scripts. The same page, under "Add-ons (Python scripts)", MEASURED: "Blender's Python API is an integral part of the software, used to define the user interface or develop tools for example. The GNU GPL license therefore requires that such scripts (if published) are being shared under a GPL compliant license."
- The build's Blender scripts under `pipeline/` call that API, and this repo is public and has no licence file (MEASURED Dec 2, 2026 on GitHub: visibility public, no licence detected). By the page's words a published script of that kind is to be shared under a licence the GPL is compatible with. A repo with no licence gives no one that.
- UNKNOWN: whether the page means every script that calls the API or only add-ons offered to others. Its heading says add-ons; its sentence says "such scripts (if published)". The page does not settle it.
- This does not touch the kit's rule that nothing under a GPL licence ships to the browser (`AGENTS.md`; `kit/06-ASSETS.md`, Third-party files): the scripts run at build time and never ship. It touches only the licence of the script files in the public repo, and no kit file names a licence for this repo's own files.

### ffmpeg and ffprobe

- Used for: every video and every sound measurement. `ffmpeg` writes the film (H.264 picture through `libx264`, AAC sound through ffmpeg's own `aac` encoder; STATED by the lead's brief) and `ffprobe` measures files. Build time only: no ffmpeg program and no ffmpeg library ships in the site.
- Terms read, all on Dec 2, 2026:

| Page | Address | What the page says of its date |
| --- | --- | --- |
| FFmpeg License and Legal Considerations | https://ffmpeg.org/legal.html , the whole page: "FFmpeg License", "License Compliance Checklist", "Trademark", "Patent Mini-FAQ" | no date on the page |
| The licence file of the release 8.0.1 | https://github.com/FFmpeg/FFmpeg/blob/n8.0.1/LICENSE.md (the tag `n8.0.1`, read as the raw file) | no date in the file |
| The head of the source file of the `aac` encoder, release 8.0.1 | https://github.com/FFmpeg/FFmpeg/blob/n8.0.1/libavcodec/aacenc.c , lines 1 to 20 | "Copyright (C) 2008 Konstantin Shishkov" |
| GNU's questions and answers on the GPL, which the legal page points to as "the GPL FAQ" | https://www.gnu.org/licenses/gpl-faq.html , the answers named `#WhatCaseIsOutputGPL` and `#GPLOutput` | "Updated: $Date: 2026/01/13 15:26:29 $" |

- The licence of the tool. Legal page, MEASURED: "FFmpeg is licensed under the GNU Lesser General Public License (LGPL) version 2.1 or later. However, FFmpeg incorporates several optional parts and optimizations that are covered by the GNU General Public License (GPL) version 2 or later. If those parts get used the GPL applies to all of FFmpeg."
- `libx264` (H.264). The legal page names it once, in its checklist for programs that link against FFmpeg, MEASURED: "Make sure your program is not using any GPL libraries (notably libx264)." The licence file of 8.0.1, MEASURED, lists `libx264` under "The following libraries are under GPL version 2" and says: "When combining them with FFmpeg, FFmpeg needs to be licensed as GPL as well by passing `--enable-gpl` to configure."
- The `aac` encoder. The legal page does not name it: the letters AAC are not on the page (MEASURED). The head of its source file at 8.0.1, MEASURED: "FFmpeg is free software; you can redistribute it and/or modify it under the terms of the GNU Lesser General Public License as published by the Free Software Foundation; either version 2.1 of the License, or (at your option) any later version." So the encoder is part of FFmpeg under the LGPL. The licence file speaks of another AAC library, not used here: "The Fraunhofer FDK AAC and OpenSSL libraries are under licenses which are incompatible with the GPLv2 and v3."
- Which licence the program on the machine carries. MEASURED on the machine this row was written on, Dec 2, 2026, by `ffmpeg -version`: "ffmpeg version 8.0.1-3ubuntu2", and its configuration line holds `--enable-gpl` and `--enable-libx264` and does not hold `--enable-nonfree`. So that program is under the GPL. MEASURED on the lead's machine as well, by the lead, Dec 2, 2026, 6:31 PM MT: the same version line, and its configuration line holds `--enable-gpl` and `--enable-libx264` and does not hold `--enable-nonfree`.
- (a) A public world on the web, and (b) a published film: the legal page says nothing about who owns a file made with ffmpeg or where it may be shown. The words "output" and "encoded" are not on the page (MEASURED). Its checklist is, in its own words, "a checklist for LGPL compliance when linking against the FFmpeg libraries": it is about handing on FFmpeg, and the build hands on none.
- What the GPL's own authors say of files a GPL program writes, MEASURED on GNU's page: "The output of a program is not, in general, covered by the copyright on the code of the program. So the license of the code of the program does not apply to the output, whether you pipe it into a file, make a screenshot, screencast, or video." And: "If the user uses your program to enter or convert her own data, the copyright on the output belongs to her, not you."
- The outcome for the two uses: nothing read forbids either. The film and the sound files ffmpeg writes are not under ffmpeg's licence, by GNU's general answer. That answer is general and is not FFmpeg's own word: from FFmpeg's legal page alone the point is UNKNOWN.

Limits that matter to this build:

- Never hand on ffmpeg. No ffmpeg program or library goes into the repo, the built site or a delivery. If one ever did, the GPL would apply to it and the checklist above would have to be met.
- Patents on H.264 and AAC. The legal page gives no rule for a published film. In its own words, MEASURED: "Q: Does FFmpeg use patented algorithms? A: We do not know, we are not lawyers so we are not qualified to answer this." "Are you a private user working with FFmpeg for your own personal purposes? If so, there is remarkably little reason to be concerned. Are you using FFmpeg in a commercial software product? Read on to the next question..." "Notably, MPEG LA is vigilant and diligent about collecting for MPEG-related technologies." All of that is about software that contains FFmpeg, not about a film file. Whether publishing a film in H.264 and AAC, or serving one from a web page, asks anything of its publisher is UNKNOWN: the page does not say, and no patent pool's page was read.

### The code the world runs on and is tested with

Read Dec 2, 2026, and brought up to the lockfile (`package.json` and `package-lock.json`) on Dec 2, 2026, 9:07 PM MT. Every version, `license` field and licence file below was read from the installed `node_modules/` on disk (MEASURED). Across the whole `package-lock.json` (173 package entries, counted again on Dec 3, 2026 with the three packages of the headset emulator's row below: `iwer` 2.9.2 and `gl-matrix` 3.4.4, MIT, and `webxr-layers-polyfill` 1.1.0, Apache-2.0, all three dev only and in nothing the site serves; before them 170): 143 MIT, 17 Apache-2.0, 6 `SEE LICENSE IN LICENSE` (the six `@pmndrs/*` packages, each checked on disk below), 2 BSD-3-Clause, 2 ISC, 1 BSD-2-Clause, 1 CC0-1.0, and 1 with no `license` field (`@drawcall/uikitml` 0.1.8, verified MIT upstream below). Zero GPL or AGPL packages. At build time, `vite.config.ts` (`tools/lib/notices.mjs`) writes `dist/THIRD-PARTY-NOTICES.txt` into the built site for every shipped package and font (never committed to the repo; addendum 004, rule 17), checked by `npm run dist-check`.

| Package | Used for | Licence it declares (and copyright line from its installed licence file) | In the built site |
| --- | --- | --- | --- |
| `@iwsdk/core` 1.1.0 (Meta's Immersive Web SDK; source: github.com/facebook/immersive-web-sdk) | the world's runtime | MIT. Installed `LICENSE`: "Copyright (c) Meta Platforms, Inc. and affiliates." | yes |
| `super-three` 0.185.0, installed as `three` (source: github.com/supermedium/three.js) | the three.js build the SDK ships with | MIT. Installed `LICENSE`: "Copyright © 2010-2026 three.js authors" | yes |
| `@iwsdk/locomotor` 1.1.0, `@iwsdk/scene-composition` 1.1.0, `@iwsdk/xr-input` 1.1.0 (depended on by `@iwsdk/core`) | parts of the runtime | MIT, each. Installed `LICENSE` of each: "Copyright (c) Meta Platforms, Inc. and affiliates." | yes, each one the bundle pulls in |
| `elics` 3.4.2, `three-mesh-bvh` 0.9.18, `@preact/signals-core` 1.14.5, `@babylonjs/havok` 1.3.14 (depended on by `@iwsdk/core`) | parts of the runtime | MIT, each. Installed `LICENSE` files: `elics` "Copyright (c) 2022 - present EliXR Games"; `three-mesh-bvh` "Copyright (c) 2018 Garrett Johnson"; `@preact/signals-core` "Copyright (c) 2022-present Preact Team"; `@babylonjs/havok` "Copyright (c) 2023 Babylon.js" | yes, each one the bundle pulls in |
| `@pmndrs/uikit` 1.0.78, `@pmndrs/handle` 6.6.32, `@pmndrs/pointer-events` 6.6.32, `@pmndrs/uikit-horizon` 1.0.78, `@pmndrs/uikit-lucide` 1.0.78, `@pmndrs/uikit-pub-sub` 1.0.78 (depended on by `@iwsdk/core` and `@drawcall/uikitml`) | parts of the runtime (UI kit and icon set) | `package.json` says "SEE LICENSE IN LICENSE" (and "MIT" for `@pmndrs/uikit-pub-sub`). Installed `LICENSE` of each holds the MIT licence text under "Copyright 2024 Bela Bohlender"; all four 2,110-byte licence files (`@pmndrs/pointer-events`, `@pmndrs/uikit`, `@pmndrs/uikit-lucide`, `@pmndrs/uikit-pub-sub`) also carry a second MIT block under "Copyright 2023 Coconut Capital", and `@pmndrs/uikit-horizon` carries a second MIT block under "Copyright (c) 2025 Meta Platforms LLC". | yes, each one the bundle pulls in |
| `@pmndrs/msdfonts` 1.0.78 (depended on by `@drawcall/uikitml`) | 17 MSDF font families redistributed from Google Fonts | `package.json` says "SEE LICENSE IN LICENSE". Installed `LICENSE` (7,045 bytes): 1 font family under Apache License 2.0 ("Copyright 2011 Google Inc. All Rights Reserved.") and 16 font families under SIL Open Font License 1.1 (Inter, Open Sans, Lato, Poppins, Montserrat, Nunito, Raleway, Work Sans, Playfair Display, Merriweather, Libre Baskerville, Crimson Text, Fira Code, Adobe Source Code Pro, Inconsolata, Space Mono). | yes, while the SDK pulls it into the bundle |
| `@drawcall/uikitml` 0.1.8 (depended on by `@iwsdk/core`) | UI markup parser | Installed `package.json` has no `license` field and its npm tarball omits `LICENSE`; verified upstream MIT (`Copyright (c) 2026 Bela Bohlender`) at https://github.com/drawcall-ai/uikitml/blob/main/LICENSE on Dec 2, 2026. | yes, while the SDK pulls it into the bundle |
| `@fontsource/gelasio` 5.3.0 (source: github.com/fontsource/font-files, upstream github.com/SorkinType/Gelasio) | regular-weight serif font (`files/gelasio-latin-400-normal.woff2`) for world-space floating words | SIL Open Font License 1.1 (`OFL-1.1`). Installed `LICENSE`: "Copyright 2022 The Gelasio Project Authors (https://github.com/SorkinType/Gelasio)" | yes |
| `@types/node` 20.19.43, `@types/three` 0.185.4, `@types/webxr` 0.5.24 | types only | MIT, each. Installed `LICENSE`: "Copyright (c) Microsoft Corporation." | no: types hold no running code |
| `pngjs` 7.0.0 | reading and writing PNG pixels in the build's tools and tests | MIT. Installed `LICENSE`: "pngjs original work Copyright (c) 2015 Luke Page & Original Contributors" and "pngjs derived work Copyright (c) 2012 Kuba Niegowski" | no |
| `typescript` 5.9.3 | compiling and type checking | Apache-2.0 (`LICENSE.txt`) | no |
| `vite` 7.3.1 | building and serving | MIT. Installed `LICENSE.md`: "Copyright (c) 2019-present, VoidZero Inc. and Vite contributors" | no, but for Vite's small module-loading helper in the bundle |
| `vitest` 3.2.4 | tests | MIT. Installed `LICENSE.md`: "Copyright (c) 2021-Present Vitest Team" | no |
| `playwright-core` 1.65.0 | driving the browser in tests and for the film | Apache-2.0 (`LICENSE`) | no |
| `iwer` 2.9.2 (Meta's Immersive Web Emulation Runtime; source: github.com/meta-quest/immersive-web-emulation-runtime), a dev dependency, with the two packages it depends on: `gl-matrix` 3.4.4 and `webxr-layers-polyfill` 1.1.0 | the headset emulator of the tests: the tests' browser puts it into the page (`tools/lib/emulator.mjs`); no file of the site imports it. The emulator is never reported as a headset | MIT (`iwer`). Installed `LICENSE`: "Copyright (c) Meta Platforms, Inc. and affiliates." `gl-matrix`: MIT, installed `LICENSE.md`: "Copyright (c) 2015-2025, Brandon Jones, Colin MacKenzie IV." `webxr-layers-polyfill`: Apache-2.0 (`LICENSE`). Read from the installed `node_modules/` on Dec 3, 2026 (MEASURED) | no |
| Chromium, the browser Playwright drives | tests and recording | BSD, three clauses. Licence file read: https://chromium.googlesource.com/chromium/src/+/main/LICENSE , "Copyright 2015 The Chromium Authors". Which build of Chromium the workspace holds, and the licences of the parts inside it, were not read. | no |

- Every declared licence above is one the kit allows (`kit/06-ASSETS.md`, Third-party files: MIT, Apache 2.0, BSD or ISC, and SIL Open Font License 1.1 for fonts). None is GPL or AGPL.
- (a) A public world on the web: the packages marked yes are inside what the world serves. The MIT licence allows that in so many words, MEASURED in each licence file read: "to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software". (b) A published film: a film holds pictures the code drew and no copy of the code; no licence read speaks of pictures a program draws. No limit found.
- Does shipping a built site ask for a notice to be kept: yes, for every package and font family marked yes (addendum 004, rule 17). The MIT licence, MEASURED in each licence file read: "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software." SIL OFL 1.1 and Apache 2.0 likewise ask that their copyright notices and licence text travel with redistributed font files.
- Open until the gate of Phase 1 (the manager's mail of Dec 2, 2026, 9:00 PM MT): the built site today holds no notices file for the shipped packages and fonts, and `@drawcall/uikitml` 0.1.8 carries no `LICENSE` file in its npm tarball. Both are tracked as an open item and closed before the gate of Phase 1 (and before anything is built on Vercel). What the world never draws and does not ship needs no notice.

What must go in `CREDITS.md` and travel with the built site:

- One entry for each package and font family whose code or assets actually ship inside the built site: its name and version, its licence by name, its copyright line as its own licence file gives it, and the words of the licence (MIT, Apache 2.0, SIL OFL 1.1 as applicable).
- The notice has to travel with the built site, not only sit in the repo (either kept in the bundle or served as a notices file beside it).
- The tools that do not ship (Blender, ffmpeg, TypeScript, Vite, vitest, Playwright, Chromium, pngjs) ask for no notice by their licences. Naming them as tools used is a courtesy and is allowed.
- The other lines `CREDITS.md` carries come from the rows above and below: one line that says which pictures were generated and by which model, one line for the generated sound (ElevenLabs), and one line for each outside file with its source and its licence.

### Spark

- Used for: drawing splat scenery in the browser. Off: it is installed and used only if scenery from the pictures is switched on, and `method.scenery` is "baseline".
- Terms read: the licence file of the package at the version the lead names, https://unpkg.com/@sparkjsdev/spark@2.4.0/LICENSE , and the `license` field of `@sparkjsdev/spark` at https://registry.npmjs.org/@sparkjsdev/spark . Source: github.com/sparkjsdev/spark. Read Dec 2, 2026.
- The licence of the tool, MEASURED: MIT, "Copyright © 2025 WORLD LABS TECHNOLOGIES, INC."
- (a) and (b): Spark makes no file; it is code that would sit inside the built site. The MIT licence allows that, and asks for its notice to be kept, in the words quoted in the row of the code above. If Spark is ever switched on, its copyright line and the MIT notice go into `CREDITS.md` and travel with the site like the others.
- The licence of Spark says nothing of the splat files it draws. Those would come from World Labs Atlas, and their terms are the next row.

### World Labs Atlas

- Used for: scenery from the pictures. Off: `method.scenery` is "baseline". Nothing was made with it and no account was touched.
- Terms read: https://docs.atlas.worldlabs.ai/terms-of-service.md , sections 1.12, 2.3, 2.6, 2.7, 2.9, 9.23, 9.30 and 9.31. The page says "Last updated date: 11.10.26". Read Dec 2, 2026.
- Free and low tiers, section 2.3(a), MEASURED: "World Labs retains all rights in and to any Output generated through Low-Tier Access, excluding any portion of Inputs incorporated into the Output. World Labs grants Customer a revocable, non-exclusive, royalty-free, worldwide license to use, reproduce, modify, adapt, translate, and create derivative works from such Output solely for personal, Non-Commercial Use."
- Paid use, section 2.3(b), MEASURED: "As between the Parties and to the extent permitted under Applicable Law, Customer owns Outputs generated through Eligible Paid Access." And, for (a) a public world on the web and (b) a published film together: "Customer may use, reproduce, modify, adapt, publish, translate, create derivative works from, sublicense, distribute, publicly perform and display such Outputs for any purpose, including Commercial Purposes, provided that such use complies with this TOS. For API access, such rights are further subject to Section 1.12 and applicable Order Forms."
- Which is which. Section 9.30, MEASURED: "\"Low-Tier Access\" means use of a free or Standard tier, including a trial, promotional, or other service arrangement that World Labs designates as Low-Tier Access, and any other use of the Services that is not Eligible Paid Access." Section 9.23, MEASURED: "\"Eligible Paid Access\" means use of: (a) an active Pro or higher Subscription Service; (b) paid API access; or (c) paid access other than a Subscription Service that World Labs designates as eligible." Section 2.3(c) fixes the rights by the kind of access in use when the output was made.
- The outcome for the two uses: allowed for (a) and (b) for what paid access makes; not allowed for what free, Standard, trial or promotional access makes, which stays World Labs' and is for personal, non-commercial use only.

The kit's summary (`kit/06-ASSETS.md`, Terms of the tools), checked:

- It stands in substance: the address, the two sections and the date (November 10, 2026) are right; paid use through the developer key is "paid API access", and what it makes is the customer's for any purpose; a room made on free credit never ships.
- The kit gives no quote of these terms, so there is no phrase of the kit's to compare word for word.
- One place where the terms are wider than the kit's words. The kit says "free, trial or promotional credit". The terms also put the "Standard tier" under Low-Tier Access, and everything else that is not Eligible Paid Access. So a paid plan named Standard would not do: only "an active Pro or higher Subscription Service", "paid API access", or access World Labs names as eligible.

What the kit seems not to know, each MEASURED on the same page:

- Section 2.7: "Customer Parties may not misrepresent the origin or method of creation of Output. Upon World Labs' reasonable request, Customer will identify World Labs as the service provider in connection with public distribution or commercial exploitation of Output, in a manner specified by World Labs. Customer Parties may not remove, obscure, or alter any watermark, notice, or provenance data embedded in Output by World Labs or designated by World Labs to be preserved, including for compliance with Applicable Law."
- Section 2.9: "Inputs and Outputs are visible to others only as indicated by the applicable sharing settings, which may default to public for some Account tiers. Customer assumes the risks of Inputs and Outputs made public under those settings." So the pictures passed in, which are Brandon's references, could be shown to others unless the setting is looked at first.
- Section 1.12, which the paid rights are "further subject to", sets rules for use through the developer key, among them that the customer "must use the API in accordance with the Documentation, protect API Credentials, and promptly notify World Labs of suspected compromise".
- Section 2.6: "Customer grants World Labs a non-exclusive, royalty-free, worldwide, fully paid, sublicensable license to use, disclose, anonymize, and analyze Customer Content for World Labs’ internal business purposes, including providing, maintaining, and improving the Services, and developing and training AI Models." The same section lets a customer on paid access opt out of training through the account's settings; read it in full before Atlas is ever switched on.
- Section 9.31 says what "Non-Commercial Use" means, at length; it was opened and is not quoted here.

### The two hosts

Two hosts, as `kit/05-ARCHITECTURE.md` and `kit/addenda/001-hosting-pushes-opener.md` have them: the workspace's own hosting of published sites, where the working site stays private, and Vercel, where the public delivery goes. All pages read Dec 2, 2026. Nothing here says which plan any account is on; where the terms differ by plan, each plan's words are given.

The workspace's own hosting (Perplexity Computer's published sites):

- Terms read: no set of terms of its own was found for the hosting. Looked for: a set of hosting or publishing terms among the Perplexity legal pages read for the row of the picture generator, none of which is one; and a link to terms on the help page on publishing, https://www.perplexity.ai/help-center/en/articles/20260711-publishing-your-website-to-the-web , which says "Last modified on October 6, 2026" and names no terms. So the governing terms are the general ones of the account, quoted in the row of the picture generator above: for an account of an organization the Enterprise Terms and Conditions with the Enterprise Agentic-Specific Terms; for an account of a person the Terms of Service; and the Acceptable Use Policy for both. That these govern the hosting is this row's reading, not a sentence of any page: UNKNOWN in the strict sense.
- What the help page says, MEASURED. A preview is "visible only to you". "Sites published by organization users are visible only to your organization by default. Consumer-published sites are public to everyone by default." A published site can be private, limited to the organization, shared with named people, or public. An organization's admins can turn public publishing off. And: "Sites deployed to Vercel are hosted and governed by Vercel".
- (a) A public world on the web, and (b) a page with a film: the help page allows a public site and says nothing of what kind. The words "commercial" and "size" are not on it (MEASURED). No limit on file size, on traffic, on video or on commercial use was found on any page read: UNKNOWN.
- By kind of account, from the general terms: for an account of a person, until January 1, 2027, the Terms of Service limit the whole service to "personal, non-commercial use only" (quoted with its section in the row of the picture generator), and that would cover a site it hosts. For an account of an organization no such limit was read.
- What this means for the build: little, because the kit already keeps the working site private on this host and never plays the film to the public from it (`kit/addenda/001-hosting-pushes-opener.md`).

Vercel:

| Page | Address | What the page says of its date |
| --- | --- | --- |
| Terms of Service | https://vercel.com/legal/terms , sections 3 (Your Content), 4 (Hobby Plan), 8 (Acceptable Use), 12 (Usage Restrictions) | "Last Updated October 19, 2026" |
| Fair Use Guidelines | https://vercel.com/docs/limits/fair-use-guidelines | "Last updated November 12, 2026" |
| Acceptable Use Policy (made part of the Terms by their section 8) | https://vercel.com/legal/acceptable-use-policy | "Last Updated April 21, 2026" |
| Limits | https://vercel.com/docs/limits , "Static file uploads" | "Last updated September 16, 2026" |

- Commercial use, by plan. Terms, section 4, MEASURED: "We offer a free Hobby plan at our sole discretion." "You shall only use the Services under a Hobby plan for your personal or non-commercial use." Neither the Terms nor the Fair Use Guidelines say what counts as commercial; the word is not on the Fair Use page at all (MEASURED). The paid Pro plan carries no such sentence in the Terms. An Enterprise plan is under its own agreement (the Fair Use page: "your Enterprise Service Agreement"), which was not read.
- How firmly a Hobby site stands. Terms, section 4, MEASURED: "We may shut down and terminate projects or deployments using the Hobby plan without notice for any reason or no reason."
- (a) A public interactive world. Fair Use Guidelines, MEASURED: the "Examples of fair use" list "Static sites", "Frontend apps" and "Single page applications". The world is of that kind. Nothing read forbids it on any plan.
- (b) A page with a film. No page read uses the word "video" (MEASURED on all four). What is said of media: Fair Use Guidelines, under "Never fair use": "Media hosting for hot-linking". Acceptable Use Policy: a user may not "Scrape, proxy, act as a VPN, or host media for hot-linking". No page says what hot-linking is. A film played by its own page on the same site is not, in plain speech, a file hosted for other sites to link to; whether Vercel reads it so is UNKNOWN.
- Sizes and traffic, in general, by plan. Limits page, MEASURED: "When using the CLI to deploy, the maximum size of the source files that can be uploaded is limited to 100 MB for Hobby and 1 GB for Pro." Fair Use Guidelines, MEASURED: the table of typical monthly use gives Hobby "First 100 GB" of Fast Data Transfer and "First 10 GB" of Fast Origin Transfer, and for Pro says "Flat Rate CDN" and "Usage-based"; and "These guidelines are not Pro plan entitlements; Vercel bills Pro usage through included credit and on-demand rates." A film file counts against both the size and the transfer.
- What Vercel may do with what is put on it. Terms, section 3, MEASURED: "In addition, if you are on a Hobby plan or trial Pro plan, you agree that we may use Your Content to train our artificial intelligence (“AI”) and machine learning models, and we may share Your Content with third parties for the purpose of developing and improving their products, including training and improving their AI and machine learning models". And: "If you are on a paid Pro plan, Model Training is not enabled by default and you may opt in to Model Training. You may opt-out of Model Training at any time by adjusting your Team account settings or by upgrading to an Enterprise plan." And: "We may remove or disable any of Your Content at any time for any reason".
- Getting round a limit. Fair Use Guidelines, MEASURED: "Circumventing or otherwise misusing Vercel's limits or usage guidelines is a violation of our fair use guidelines."
- The outcome for the two uses: a public world is allowed on every plan as far as the pages read go; on the Hobby plan only for "personal or non-commercial use". A page with a film is not forbidden by any page read, with the hot-linking sentence and the size and transfer figures as its limits.

What the kit seems not to know:

- The sentence on training. What the public site holds (the world's files, the pictures in it, the film) may be used by Vercel to train models, and shared with others for that, on a Hobby plan or a trial of Pro, unless the setting is turned off in the team's settings. This also bears on the ElevenLabs row: no sound stands alone at a public address in any case, by the kit's rule.
- The 100 MB limit on a Hobby upload by the command line bears on how the film reaches Vercel, which `kit/addenda/001-hosting-pushes-opener.md` (rules 18 and 19) leaves open.

### MPFB (MakeHuman Plugin For Blender)

- Used for: build-time parametric CC0 human base mesh, facial morph targets, and articulated poseable rig for hero figures (starting with King 1 in Bay Left 1), invoked by Blender scripts under `pipeline/blender/`. Installed into `.tools/mpfb/` by `pipeline/install_mpfb.sh` (pinned to `v2.0.18`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`); never committed to the repo and never shipped in the built site.
- Terms read (MEASURED, Dec 3, 2026, 2:10–2:11 AM MT):
  - `https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md` (raw fetched `https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/LICENSE.md`)
  - `https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.ASSETS.md` (raw fetched `https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/LICENSE.ASSETS.md`)
- What the terms say, in their own words (MEASURED):
  - Source code (Section B): "The MPFB source (as defined per the above) is released under GPLv3." ("Copyright (C) 2001-2021 MakeHuman Team (www.makehumancommunity.org)").
  - Bundled assets (Section C): "The assets are defined as any data contributing to the output from MPFB. This includes: The base mesh and proxies; Targets and modifiers; Textures; Clothes (any MHCLO-based asset); Rigs, poses and expressions; JSON data with mesh information. These assets have been released under CC0 1.0 Universal."
  - Output (Section D): "It is the opinion of the MakeHuman team that no output from MPFB contains any trace of program logic. That is, regardless of whether you use the UI as such or if you call functions of MPFB via a script (such as an addon that extends MPFB), what you get is a combination of assets and your own creative input. As the assets have been released under CC0, there is no limitation on what you can do with this combined output."
- Outcome for (a) a public world on the web and (b) a published film: allowed for both; MPFB code stays at build time under `.tools/mpfb/` (never shipped, never committed), and exported hero meshes/renders carry no limitation under CC0 1.0 Universal. The base is a generic figure set by numbers to the sheet's king and is the likeness of no real person.

### A paid picture-to-model service

None is named and none is in use: `method.heroMeshes` is "script" (`kit/03-METHOD.md`, Hero things). There are no terms to read. If one is ever switched on, the manager's addendum names it and quotes the licence of what it makes, and its row is written here before its first file is kept (`kit/06-ASSETS.md`, Terms of the tools).

### What follows for the build

Each line is something the lead must act on. "To Brandon" means an entry under "For Brandon to decide" in `kit/PROGRESS.md` and one line to the manager, which is what `kit/06-ASSETS.md` asks for a clear restriction. "To the manager" means one `FOR THE MANAGER:` line while the work goes on, which is what it asks where terms are silent, unclear or not found. Where no kit file has a rule for the point, the line says so.

1. Picture generator, an account of a person, until January 1, 2027: "personal, non-commercial use only" and nothing published "without clearly citing the Services". A clear restriction, if the workspace is such an account. To Brandon. Which kind of account it is, is his to say.
2. Picture generator, what stays UNKNOWN: who owns a picture under an account of an organization (the terms say the organization does); the terms that reach Seedream; which model answers when none is named; whether making a texture from a picture counts as removing its metadata. To the manager; the work goes on with generated pictures, and the block of the first review stop names the UNKNOWN in one line, as the kit says.
3. Picture generator, to do in any case: ask for the model by name, keep each generated picture as it came, and say in `CREDITS.md` that the pictures were generated. No line needed.
4. ElevenLabs: whether a pack served at a public address is a "collection of sounds" is UNKNOWN. To the manager. The kit already holds every pack off any public address until Brandon has answered where generated sound may live; add the terms' words to that question.
5. ElevenLabs: whether Community Sharing is on in the account is UNKNOWN. To the manager, as a thing only Brandon can look at.
6. ElevenLabs: whether model-specific terms exist for `eleven_v4`, and whether the test voice is a Voice Library voice, are UNKNOWN. To the manager. Nothing changes: the three clips never ship.
7. The licence of this repo. The repo is public and has no licence file. Two rows bear on it: Blender's page asks that published scripts that call its Python API be shared under a GPL compliant licence, and ElevenLabs forbids passing Output on "on terms more permissive than those that apply to you", so any licence ever given to the repo must leave the generated sound out in so many words, and the generated pictures too while their terms are open. No kit file names a licence for the repo's own files. To Brandon: the choice of a licence is his.
8. ffmpeg: the program on the machine is under the GPL (it was built with `--enable-gpl` and `--enable-libx264`). Never put an ffmpeg program or library in the repo, the site or a delivery. No line needed. Run `ffmpeg -version` on the lead's machine and correct the row if the line differs. Done by the lead, Dec 2, 2026, 6:31 PM MT: the line does not differ, and the row says so.
9. ffmpeg: whether publishing a film in H.264 and AAC asks anything of its publisher on account of patents is UNKNOWN; FFmpeg's legal page does not say. To the manager; the work goes on.
10. The code: every package inside the built site is MIT and asks that its copyright line and notice be kept. Put them in `CREDITS.md` and make them travel with the built site. Read every licence again from the lockfile; a package outside MIT, Apache 2.0, BSD or ISC is not installed, by the kit's own rule. No line needed unless one turns up.
11. Spark and World Labs Atlas are off. If the manager ever switches scenery on, the addendum should carry, in the terms' words: that a "Standard tier" is Low-Tier Access and its output never ships; section 2.7 (no misrepresenting how the output was made; naming World Labs on its reasonable request; no removing of marks); and section 2.9 (sharing settings "may default to public for some Account tiers"). To the manager now, in one line, since the kit's summary is narrower than the terms.
12. Vercel, the Hobby plan: "You shall only use the Services under a Hobby plan for your personal or non-commercial use." A clear restriction by plan. To Brandon: whether the public world and the film page are personal or non-commercial use, or go on a paid plan. Which plan his account is on is his to say and is not written here.
13. Vercel, training: on a Hobby plan or a trial of Pro, Vercel "may use Your Content to train" its models and share it with others for that, unless turned off in the team's settings. To Brandon. The kit does not mention it.
14. Vercel, the film: "Media hosting for hot-linking" is never fair use, a Hobby upload by the command line is limited to 100 MB (1 GB for Pro), and transfer is counted. Whether the film played on its own page is within fair use is UNKNOWN. To the manager, inside the route for the film that the lead proposes no later than Review stop 3 (`kit/addenda/001-hosting-pushes-opener.md`, rules 18 and 19).
15. The workspace's own hosting: no terms of its own and no limits were found. UNKNOWN. To the manager. The working site stays private there in any case.
16. Not read, and said so in the rows: the Acceptable Use Policy pages of the model makers; the EU version of ElevenLabs' terms; the words of the Apache 2.0 licence; Blender's licence file for the 4.5 release (a robot check); a Vercel Enterprise agreement. None blocks the work.

## Working and generated pictures

One row for each kept picture the build generates. A working picture's row says "working picture", which view it stands for, which pictures were passed to it, the tool and its version as the workspace names them, and where its `RECIPE.md` is. A generated picture that becomes a texture gets its row and its recipe before it is used (`kit/06-ASSETS.md`, Generated and working pictures, and Recipes). No generated picture is committed before the row of the picture generator, above, is written.

| File | Kind & Target | References passed | Tool & model | Recipe | Date |
| --- | --- | --- | --- | --- | --- |
| `pipeline/blender/look/generated/king_left1_chevron_inlay_gen.png` | Generated surface texture source (untouched original, kept with any metadata intact per rule 14); King 1 chevron/inlay sheath (`gallery.gold-kings-eight-designs`) | `T-D`, `LOOK` | `generate_image` (`nano_banana_pro`) | `pipeline/blender/look/generated/RECIPE.md` | Dec 3, 2026 |
| `pipeline/blender/look/generated/pillar_left2_painted_bands_gen.png` | Generated surface texture source (untouched original, kept with any metadata intact per rule 14); Pillar left 2 painted capital, necking & lower chevron bands (`pillars.painted-gilded-columns-and-pillars`) | `LOOK`, `S08` | `generate_image` (`nano_banana_pro`) | `pipeline/blender/look/generated/RECIPE.md` | Dec 3, 2026 |
| `pipeline/blender/look/generated/wall_left_bay1_painting_gen.png` | Generated surface texture source (untouched original, kept with any metadata intact per rule 14); Bay Left 1 painted plaster wall panel (`gallery.painted-side-walls-of-the-gallery`) | `LOOK`, `S08` | `generate_image` (`nano_banana_pro`) | `pipeline/blender/look/generated/RECIPE.md` | Dec 3, 2026 |

The three pictures and their `RECIPE.md` lie on the work branch `agent/blender-gallery-bay1` at commit `c677056`, untouched, and are not on `main` yet. The maps baked from them are rows of Built assets, below.

## Music

One row for Brandon's own music file when it arrives: logged as cleared, kept unchanged in the private sound repo under `music.sourceDir`, with no licence question raised (`kit/06-ASSETS.md`, Music and sounds; `kit/shared/HOUSE-RULES.md`, rule 16). No music is generated.

none

## Generated sounds

One row for each kept generated sound: the cue id and file number, the tool and model, the date, and its record at `audio/records/<cue-id>.md`. The sound files themselves are in the private sound repo and never in this one (`kit/12-SOUND.md`, 4. Making a sound, and 10. Where the sound files live).

none

## Outside files

One row for each file that comes from outside and was not made by the build (a photograph, a surface set, a sky, a font): the file, its address, its licence, the credit it asks for, and the date. The row is written before the file is used, and its line goes into `CREDITS.md` in the same commit. Only public domain, CC0, or a licence that clearly allows commercial use in a public world on the web and in a published film (`kit/06-ASSETS.md`, Third-party files).

| File | Address | Licence | Credit / notice | Date |
| --- | --- | --- | --- | --- |
| `node_modules/@fontsource/gelasio/files/gelasio-latin-400-normal.woff2` (regular-weight serif font, self-hosted by Vite in `dist/assets/`) | npm `@fontsource/gelasio@5.3.0` (https://registry.npmjs.org/@fontsource/gelasio/-/gelasio-5.3.0.tgz ; upstream https://github.com/SorkinType/Gelasio) | SIL Open Font License 1.1 (`OFL-1.1`), MEASURED in installed `node_modules/@fontsource/gelasio/LICENSE` | "Copyright 2022 The Gelasio Project Authors (https://github.com/SorkinType/Gelasio)" — full OFL-1.1 notice emitted into `dist/THIRD-PARTY-NOTICES.txt` at build time | Dec 3, 2026 |
| `pipeline/blender/look/sources/large_sandstone_blocks_01/` (1K Diffuse, nor_gl, Rough, disp) | https://polyhaven.com/a/large_sandstone_blocks_01 | CC0 (MEASURED on set page and https://polyhaven.com/license) | None required; credited to Rob Tuytel / Poly Haven | Dec 3, 2026 |
| `pipeline/blender/look/sources/old_sandstone_02/` (1K Diffuse, nor_gl, Rough, disp) | https://polyhaven.com/a/old_sandstone_02 | CC0 (MEASURED on set page and https://polyhaven.com/license) | None required; credited to Dimitrios Savva / Poly Haven | Dec 3, 2026 |
| `pipeline/blender/look/sources/blue_plaster_weathered/` (1K Diffuse, nor_gl, Rough, disp) | https://polyhaven.com/a/blue_plaster_weathered | CC0 (MEASURED on set page and https://polyhaven.com/license) | None required; credited to Amal Kumar / Poly Haven | Dec 3, 2026 |
| `pipeline/blender/look/sources/coast_sand_01/` (1K Diffuse, nor_gl, Rough, disp) | https://polyhaven.com/a/coast_sand_01 | CC0 (MEASURED on set page and https://polyhaven.com/license) | None required; credited to Rob Tuytel / Poly Haven | Dec 3, 2026 |
| `pipeline/blender/look/sources/metal_plate_02/` (1K Diffuse, nor_gl, Rough, disp) | https://polyhaven.com/a/metal_plate_02 | CC0 (MEASURED on set page and https://polyhaven.com/license) | None required; credited to Rob Tuytel / Poly Haven | Dec 3, 2026 |
| `pipeline/blender/look/sources/green_metal_rust/` (1K Diffuse, nor_gl, Rough, disp) | https://polyhaven.com/a/green_metal_rust | CC0 (MEASURED on set page and https://polyhaven.com/license) | None required; credited to Rob Tuytel / Poly Haven | Dec 3, 2026 |
| `.tools/mpfb/mpfb2-v2.0.18.tar.gz` (installed by `pipeline/install_mpfb.sh`, never committed; add-on version `v2.0.18`; sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`; external MakeHuman asset packs used: none — bundled MPFB v2.0.18 assets only) | https://github.com/makehumancommunity/mpfb2/archive/refs/tags/v2.0.18.tar.gz (terms: https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md and LICENSE.ASSETS.md) | Code GPLv3 (build-time only, never shipped); bundled human base mesh, targets, and rigs CC0 1.0 Universal; output: "there is no limitation on what you can do with this combined output" (MEASURED Dec 3, 2026, 2:10–2:11 AM MT) | None required under CC0 1.0 Universal; credited to MakeHuman Team (MPFB v2.0.18) | Dec 3, 2026 |

The six surface sets lie on the work branch `agent/blender-gallery-bay1` at commit `c677056`, under `pipeline/blender/look/sources/`, and are not on `main` yet. The add-on is installed at build time into a folder git ignores and is never committed.

## Built assets

One row for each kind of asset the world loads that a script of this repo makes (models, skeletons, actions, pre-broken pieces, baked light, textures, packs): what it is and the script or `RECIPE.md` that makes it again (`kit/06-ASSETS.md`, Built assets). A splat file or a paid hero mesh would be listed here with the paid call that made it, and only if the manager has switched it on by addendum.

| Files | What it is | State | Branch and commit | Script or recipe |
| --- | --- | --- | --- | --- |
| `public/assets/gallery/architecture/beam.glb`, `public/assets/gallery/architecture/ceiling.glb`, `public/assets/gallery/architecture/ceiling_crack.glb`, `public/assets/gallery/architecture/cobweb.glb`, `public/assets/gallery/architecture/end_wall.glb`, `public/assets/gallery/architecture/floor.glb`, `public/assets/gallery/architecture/king1/fires_left2_king1.json`, `public/assets/gallery/architecture/king1/fires_left2_king1.png`, `public/assets/gallery/architecture/king1/fires_left3_king1.json`, `public/assets/gallery/architecture/king1/fires_left3_king1.png`, `public/assets/gallery/architecture/king1/fires_left4_king1.json`, `public/assets/gallery/architecture/king1/fires_left4_king1.png`, `public/assets/gallery/architecture/king1/fires_right2_king1.json`, `public/assets/gallery/architecture/king1/fires_right2_king1.png`, `public/assets/gallery/architecture/king1/fires_right3_king1.json`, `public/assets/gallery/architecture/king1/fires_right3_king1.png`, `public/assets/gallery/architecture/king1/model.json`, `public/assets/gallery/architecture/king1/sheets.json`, `public/assets/gallery/architecture/lightmaps/lightmaps.json`, `public/assets/gallery/architecture/lightmaps/pack_0.png`, `public/assets/gallery/architecture/lightmaps/pack_1.png`, `public/assets/gallery/architecture/lightmaps/pack_2.png`, `public/assets/gallery/architecture/lightmaps/pack_3.png`, `public/assets/gallery/architecture/manifest.json`, `public/assets/gallery/architecture/maps/beam_albedo.png`, `public/assets/gallery/architecture/maps/beam_normal.png`, `public/assets/gallery/architecture/maps/beam_orm.png`, `public/assets/gallery/architecture/maps/ceiling_albedo.png`, `public/assets/gallery/architecture/maps/ceiling_crack_albedo.png`, `public/assets/gallery/architecture/maps/ceiling_crack_normal.png`, `public/assets/gallery/architecture/maps/ceiling_crack_orm.png`, `public/assets/gallery/architecture/maps/ceiling_normal.png`, `public/assets/gallery/architecture/maps/ceiling_orm.png`, `public/assets/gallery/architecture/maps/cobweb_albedo.png`, `public/assets/gallery/architecture/maps/cobweb_normal.png`, `public/assets/gallery/architecture/maps/cobweb_orm.png`, `public/assets/gallery/architecture/maps/end_wall_albedo.png`, `public/assets/gallery/architecture/maps/end_wall_normal.png`, `public/assets/gallery/architecture/maps/end_wall_orm.png`, `public/assets/gallery/architecture/maps/floor_albedo.png`, `public/assets/gallery/architecture/maps/floor_normal.png`, `public/assets/gallery/architecture/maps/floor_orm.png`, `public/assets/gallery/architecture/maps/pillar_albedo.png`, `public/assets/gallery/architecture/maps/pillar_normal.png`, `public/assets/gallery/architecture/maps/pillar_orm.png`, `public/assets/gallery/architecture/maps/plinth_albedo.png`, `public/assets/gallery/architecture/maps/plinth_normal.png`, `public/assets/gallery/architecture/maps/plinth_orm.png`, `public/assets/gallery/architecture/maps/torch_albedo.png`, `public/assets/gallery/architecture/maps/torch_holder_albedo.png`, `public/assets/gallery/architecture/maps/torch_holder_normal.png`, `public/assets/gallery/architecture/maps/torch_holder_orm.png`, `public/assets/gallery/architecture/maps/torch_normal.png`, `public/assets/gallery/architecture/maps/torch_orm.png`, `public/assets/gallery/architecture/maps/wall_side_albedo.png`, `public/assets/gallery/architecture/maps/wall_side_normal.png`, `public/assets/gallery/architecture/maps/wall_side_orm.png`, `public/assets/gallery/architecture/pillar.glb`, `public/assets/gallery/architecture/placement.json`, `public/assets/gallery/architecture/plinth.glb`, `public/assets/gallery/architecture/plinth_broken.glb`, `public/assets/gallery/architecture/sand.glb`, `public/assets/gallery/architecture/torch.glb`, `public/assets/gallery/architecture/torch_holder.glb`, `public/assets/gallery/architecture/wall_side.glb` | The hall of `gallery` (Area 7): 13 models, 33 surface maps, the baked light of the hall's torches in 4 packed sheets, 5 fire sheets for King 1 with the record of the mesh they were baked on (`king1/model.json`), the placings and the manifest. PNG is the logged fallback (no `toktx` on the build host). | in work; the parts' rows in `parts/PARTS.json` stay `stand-in` | `agent/gallery-architecture`, `9e88367` | The scripts under `pipeline/blender/gallery/architecture/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). Surfaces from the six Poly Haven sets and the generated sheets named above. |
| `public/assets/gallery/bay1/fires_left2_king1.json`, `public/assets/gallery/bay1/fires_left2_king1.png`, `public/assets/gallery/bay1/king_left1.glb`, `public/assets/gallery/bay1/manifest.json`, `public/assets/gallery/bay1/maps/king_left1_albedo.png`, `public/assets/gallery/bay1/maps/king_left1_normal.png`, `public/assets/gallery/bay1/maps/king_left1_orm.png` | The first king of `T-D` (left 1): model, three surface maps, manifest, and his single-torch light sheet `fires_left2_king1`, which he draws while the hall's five sheets for him, baked on his mesh at `9dd1e3a` (so `public/assets/gallery/architecture/king1/model.json` records), are stale against his mesh, which at `33aa02c` is unchanged from `e3f9fe8`. Figure on the MPFB route (base under CC0, shaped by script). | in work; the part's row stays `stand-in` | `agent/blender-gallery-bay1`, `33aa02c` | The scripts under `pipeline/blender/gallery/` and `pipeline/blender/look/` on that branch at that commit (those that import `bpy` stay on the branch: addendum 004, rule 13); `pipeline/blender/look/generated/RECIPE.md` there for the generated sheet. |
| `public/assets/gallery/kings/king7/king7.glb`, `public/assets/gallery/kings/king7/king7_albedo.png`, `public/assets/gallery/kings/king7/king7_fires_left2.json`, `public/assets/gallery/kings/king7/king7_fires_left2.png`, `public/assets/gallery/kings/king7/king7_fires_right2.json`, `public/assets/gallery/kings/king7/king7_fires_right2.png`, `public/assets/gallery/kings/king7/king7_normal.png`, `public/assets/gallery/kings/king7/king7_orm.png`, `public/assets/gallery/kings/king7/manifest.json` | King 7 of `T-E` (right 1): model, three surface maps, 2 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | in work; the part's row stays `stand-in` | `agent/king7-mpfb`, `61cc3a7` | The scripts under `pipeline/blender/gallery/kings/king7/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/gallery/kings/king6/king6.glb`, `public/assets/gallery/kings/king6/king6_albedo.png`, `public/assets/gallery/kings/king6/king6_fires_left2.json`, `public/assets/gallery/kings/king6/king6_fires_left2.png`, `public/assets/gallery/kings/king6/king6_fires_left3.json`, `public/assets/gallery/kings/king6/king6_fires_left3.png`, `public/assets/gallery/kings/king6/king6_normal.png`, `public/assets/gallery/kings/king6/king6_orm.png`, `public/assets/gallery/kings/king6/manifest.json` | King 6 of `T-E` (left 2): model, three surface maps, 2 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | in work; the part's row stays `stand-in` | `agent/king6-mpfb`, `c6f644c` | The scripts under `pipeline/blender/gallery/kings/king6/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/gallery/kings/king2/king2.glb`, `public/assets/gallery/kings/king2/king2_albedo.png`, `public/assets/gallery/kings/king2/king2_fire_right2.json`, `public/assets/gallery/kings/king2/king2_fire_right2.png`, `public/assets/gallery/kings/king2/king2_fire_right3.json`, `public/assets/gallery/kings/king2/king2_fire_right3.png`, `public/assets/gallery/kings/king2/king2_normal.png`, `public/assets/gallery/kings/king2/king2_orm.png`, `public/assets/gallery/kings/king2/manifest.json` | King 2 of `T-D` (right 2): model, three surface maps, 2 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | in work; the part's row stays `stand-in` | `agent/king2-mpfb`, `16d0d89` | The scripts under `pipeline/blender/gallery/kings/king2/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/gallery/kings/king3/fires_left_3.json`, `public/assets/gallery/kings/king3/fires_left_3.png`, `public/assets/gallery/kings/king3/fires_left_4.json`, `public/assets/gallery/kings/king3/fires_left_4.png`, `public/assets/gallery/kings/king3/fires_right_3.json`, `public/assets/gallery/kings/king3/fires_right_3.png`, `public/assets/gallery/kings/king3/fires_right_4.json`, `public/assets/gallery/kings/king3/fires_right_4.png`, `public/assets/gallery/kings/king3/king3.glb`, `public/assets/gallery/kings/king3/manifest.json`, `public/assets/gallery/kings/king3/maps/king3_albedo.png`, `public/assets/gallery/kings/king3/maps/king3_normal.png`, `public/assets/gallery/kings/king3/maps/king3_orm.png` | King 3 of `T-D` (left 3, leaning): model, three surface maps, 4 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | in work; the part's row stays `stand-in` | `agent/king3-mpfb`, `125aa08` | The scripts under `pipeline/blender/gallery/kings/king3/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |

Landed onto `main` on Dec 3, 2026, file by file from the branch `agent/gallery-landing`, which joins the branches named in the rows (addendum 004, rule 13; addendum 005, rule 56): first at its commit `ba3575b`, a second time at its commit `348b0a6`, a third time at its commit `3327029`, and a fourth time at its commit `bf4c083`, to which the commits in the rows now belong. The flames and the lit air of the hall are code under `src/world/gallery/fire/` (branch `agent/gallery-fire`, commit `435f33b`) and have no file of their own here. No row here says that a part is finished: every part of `gallery` is in work.
