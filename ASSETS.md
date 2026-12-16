# Assets

Project: Desert Tomb Expedition.

What this file is: the list of every tool whose terms the build rests on, and of every file the build did not write by hand: generated pictures, generated sounds, the music, outside files and built assets. The rules for it are in `kit/06-ASSETS.md`. Where this file and a kit file differ, the kit file holds.

Labels (`kit/shared/HOUSE-RULES.md`, Reporting): MEASURED means read by the writer of the row on the page named, on the date given. STATED means someone else's report, or a page read only through a summary. UNKNOWN means not known, with what was looked for. Nothing here is legal advice: a row quotes the terms and says what was read, and no more.

Times are Mountain Time. A quote is word for word from the page named. "Date read" is the day the page was opened, not the day the terms were written.

| `public/assets/gallery/architecture/end_wall_south.glb` | Own Blender build (`pipeline/blender/gallery_architecture/`) | Built Gallery south end wall mesh (`gallery.painted-side-walls-of-the-gallery`) |
| `public/assets/camp/camp_hero.glb`, `public/assets/camp/camp_albedo.png`, `public/assets/camp/camp_normal.png`, `public/assets/camp/camp_orm.png` | Own Blender build (`pipeline/blender/camp/`) | Built Expedition Camp hero GLB + 2048px PBR maps (`camp.*`) |
| `public/assets/props/camp_journal_lantern.glb`, `public/assets/props/camp_journal_lantern_albedo.png`, `public/assets/props/camp_journal_lantern_normal.png`, `public/assets/props/camp_journal_lantern_orm.png` | Own Blender build (`pipeline/blender/props/`) | Built Camp oil lamp / journal lantern GLB + PBR maps (`camp.oil-lamp-on-the-table`) |
| `public/assets/camp/tomb_front_hero.glb`, `public/assets/camp/front_albedo.png`, `public/assets/camp/front_normal.png`, `public/assets/camp/front_orm.png` | Own Blender build (`pipeline/blender/camp/`) | Built Tomb Front hero GLB + PBR maps (fallback referenced by `src/world/camp/loader.ts`) |
| `public/assets/front/slot_canyon.glb`, `public/assets/front/slot_canyon_albedo.png`, `public/assets/front/slot_canyon_normal.png`, `public/assets/front/slot_canyon_orm.png` | Own Blender build (`pipeline/blender/front/build_slot_canyon.py`) | Built Tomb Front slot canyon & cliff walls GLB and 1024px stratified sandstone PBR maps (`front.slot-canyon`) |
| `public/assets/front/tomb_facade.glb`, `public/assets/front/tomb_facade_albedo.png`, `public/assets/front/tomb_facade_normal.png`, `public/assets/front/tomb_facade_orm.png` | Own Blender build (`pipeline/blender/front/build_tomb_facade.py`) | Built Tomb Front carved facade, 11-star frieze, and upper cliff GLB and 1024px sandstone PBR maps (`front.tomb-front-carved-face-in-the-cliff-with-a-star-`) |
| `public/assets/front/sand_drifts.glb`, `public/assets/front/sand_wisps.glb`, `public/assets/front/sand_drifts_albedo.png`, `public/assets/front/sand_drifts_normal.png`, `public/assets/front/sand_drifts_orm.png` | Own Blender/Python build (`pipeline/blender/front/build_sand_drifts.py`, `pipeline/blender/front/build_sand_wisps.py`) | Built Tomb Front court & corridor sand drifts + weathered flagstones GLB, curved falling-sand curtain wisps GLB (`front_sand_wisp_1`, 144 tris, reusing shared `falling_sand/` maps), and 512px PBR maps (`front.sand-drifts-heaps-and-cones`) |
| `public/assets/front/loose_rocks.glb`, `public/assets/front/slot_canyon_albedo.png`, `public/assets/front/slot_canyon_normal.png`, `public/assets/front/slot_canyon_orm.png` | Own Blender build (`pipeline/blender/front/build_loose_rocks.py`, `pipeline/blender/front/build_slot_canyon.py`) | Built Tomb Front loose boulders GLB reusing slot canyon PBR maps per Ruling 487 Option A (`front.loose-rocks-and-boulders`) |
| `public/assets/front/seated_colossi.glb`, `public/assets/front/seated_colossi_albedo.png`, `public/assets/front/seated_colossi_normal.png`, `public/assets/front/seated_colossi_orm.png` | Own Blender build (`pipeline/blender/front/build_seated_colossi.py`) | Built Tomb Front twin seated sandstone colossi GLB and 768px sandstone PBR maps (`front.seated-stone-figures-at-the-tomb-front`) |
| `public/assets/front/tomb_door_slab.glb`, `public/assets/front/tomb_door_albedo.png`, `public/assets/front/tomb_door_normal.png`, `public/assets/front/tomb_door_orm.png` | Own Blender/Python build (`pipeline/blender/front/build_tomb_door.py`) | Built Tomb Front monolithic carved sandstone door slab with 16-ray wedge solar socket ring GLB and 512px sandstone PBR maps (`front.tomb-door-slab-with-its-round-socket-ring`) |
| `public/assets/exterior/desert_horizon.glb`, `public/assets/exterior/maps/desert_horizon_albedo.png`, `public/assets/exterior/maps/desert_horizon_normal.png`, `public/assets/exterior/maps/desert_horizon_orm.png` | Stand-in (no committed generator script in repo; `pipeline/blender/exterior/` absent) | 360-degree desert valley horizon & mesas GLB + 2048px PBR maps (`exterior.desert-horizon`, stand-in per Rule 56 / Ruling 489) |
| `public/assets/pillars_treasury/hall_pillars.glb`, `public/assets/pillars_treasury/hall_pillars_albedo.png`, `public/assets/pillars_treasury/hall_pillars_normal.png`, `public/assets/pillars_treasury/hall_pillars_orm.png` | Own Blender build (`pipeline/blender/pillars_treasury/`) | Built Hall of Pillars GLB + PBR maps (`pillars.painted-gilded-columns-and-pillars`) |
| `pipeline/pillars/bake_hall_pillars_maps.py` | Own build (`pipeline/pillars/bake_hall_pillars_maps.py`) | Deterministic PBR map bake script for Hall of Pillars columns (`pillars.painted-gilded-columns-and-pillars`) |
| `pipeline/pillars/build_hall_pillars.py` | Procedural zero-bpy builder for `hall_pillars.glb` and `hall_pillars_normal.png` (`pillars.painted-gilded-columns-and-pillars`) | Original project script | MIT (this repo) |
| `public/assets/pillars_treasury/hall_walls.glb`, `public/assets/pillars_treasury/hall_walls_soot_mask.png`, `public/assets/pillars_treasury/hall_ceiling_mask.png` | Own build (`pipeline/pillars/build_hall_walls.py`) | Built Hall of Pillars sandstone block walls & ceiling GLB + soot/ceiling masks (`pillars.sandstone-block-walls`) |
| `public/assets/pillars_treasury/hall_stonework.glb`, `public/assets/pillars_treasury/hall_stonework_albedo.png`, `public/assets/pillars_treasury/hall_stonework_roughness.png`, `public/assets/pillars_treasury/hall_stonework_bump.png` | Own build (`pipeline/pillars/build_hall_stonework.mjs`) | Built Hall of Pillars column plinths, curbs, benches & stonework GLB + PBR maps (`pillars.round-stone-blocks-under-the-hall-columns`) |
| `public/assets/pillars_treasury/hall_far_door.glb`, `public/assets/pillars_treasury/hall_far_door_surround_albedo.png`, `public/assets/pillars_treasury/hall_far_door_surround_emissive.png`, `public/assets/pillars_treasury/hall_far_door_surround_bump.png`, `public/assets/pillars_treasury/hall_far_door_slab_albedo.png`, `public/assets/pillars_treasury/hall_far_door_slab_bump.png`, `public/assets/pillars_treasury/hall_sun_seal_albedo.png` | Own build (`pipeline/pillars/build_hall_far_door.mjs`) | Built Hall of Pillars monumental far door surround, twin stone leaves & split gold sun seal GLB + PBR maps (`pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame`) |
| `public/assets/pillars_treasury/hall_mirrors_props.glb`, `public/assets/pillars_treasury/hall_bronze_albedo.png`, `public/assets/pillars_treasury/hall_bronze_roughness.png`, `public/assets/pillars_treasury/hall_bronze_bump.png`, `public/assets/pillars_treasury/hall_mirror_face_albedo.png`, `public/assets/pillars_treasury/hall_mirror_face_emissive.png` | Own build (`pipeline/pillars/build_hall_mirrors_props.mjs`) | Built Hall of Pillars bronze mirrors on stands & wall sconces GLB + PBR maps (`pillars.bronze-mirrors-on-stands`) |
| `public/assets/pillars_treasury/hall_oil_beds.glb`, `public/assets/pillars_treasury/hall_oil_bed_emissive.png`, `public/assets/pillars_treasury/hall_oil_bed_roughness.png` | Own build (`pipeline/pillars/build_hall_oil_beds.mjs`) | Built Hall of Pillars sculpted concave oil-trough beds, sand drifts & floor debris GLB + cracked-pitch ember/roughness PBR maps (`pillars.oil-troughs`) |
| `public/assets/burial/chamber/burial_oil_basins.glb`, `public/assets/burial/chamber/burial_oil_basins_albedo.webp` | Own build (`pipeline/burial/build_oil_basins.py`) | Built Burial Chamber back-channel and twin short oil-trough liquid-pool slabs GLB + neutral albedo WebP (`pillars.oil-troughs`, Area 8) |
| `public/assets/burial/chamber/burial_smoke_veil.glb`, `public/assets/burial/chamber/burial_smoke_veil.webp` | Own build (`pipeline/burial/build_smoke_veil.py`) | Built Burial Chamber rising smoke veil GLB card (6.0 × 2.85 m) + baked 512×256 RGBA WebP map (`burial.chamber-smoke-veil`, Area 8, Ruling 538z) |
| `public/assets/pillars_treasury/hall_sun_shaft.glb`, `public/assets/pillars_treasury/hall_sun_shaft_alpha.png`, `public/assets/pillars_treasury/hall_sun_dust_atlas.png` | Own build (`pipeline/pillars/build_hall_sun_shaft.py`) | Built Hall of Pillars sun shaft cone GLB + skylight-to-column alpha & dust mote maps (`pillars.hole-in-the-roof-with-its-sun-shaft`) |
| `public/assets/pillars_treasury/hall_sand_drift_albedo.png`, `public/assets/pillars_treasury/hall_cobweb_albedo.png` | Own build (`pipeline/pillars/bake_hall_sand_cobweb_maps.mjs`) | Pre-baked 256×256 RGBA wind-blown sand drift and corner cobweb drape maps for Hall of Pillars (`pillars.oil-troughs`) |
| `public/assets/hands/hand_left.glb`, `public/assets/hands/hand_right.glb`, `public/assets/hands/hands_albedo.png`, `public/assets/hands/hands_normal.png`, `public/assets/hands/hands_orm.png` | Own Blender/MPFB build (`pipeline/blender/hands/`) | Built walker hands GLBs + 2048px PBR maps (`hands.walker-hands`) |
| `public/assets/tools/torch/torch.glb`, `public/assets/tools/torch/maps/torch_albedo.png`, `public/assets/tools/torch/maps/torch_normal.png`, `public/assets/tools/torch/maps/torch_orm.png` | Own Blender build (`pipeline/blender/tools/`) | Built carried torch GLB + PBR maps (`hands.in-the-hand-torch`) |
| `public/assets/tools/prybar/prybar.glb`, `public/assets/tools/prybar/maps/prybar_albedo.png`, `public/assets/tools/prybar/maps/prybar_normal.png`, `public/assets/tools/prybar/maps/prybar_orm.png` | Own Blender build (`pipeline/blender/tools/`) | Built carried pry bar GLB + PBR maps (`hands.in-the-hand-pry-bar`) |
| `public/assets/tools/disc/disc.glb`, `public/assets/tools/disc/maps/disc_albedo.png`, `public/assets/tools/disc/maps/disc_normal.png`, `public/assets/tools/disc/maps/disc_orm.png` | Own Blender build (`pipeline/blender/tools/`) | Built carried bronze sun disc GLB + PBR maps (`hands.in-the-hand-bronze-sun-disc`) |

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
| `src/world/treasury/spec.ts` | Wall torch lighting the cedar chests and offerings, with a darker rear corner. | staging in code, not judged | Falloff-only trial on `agent/treasury-r13-lighting` at `e18336f3b5308f4867c06d8c57ff812725ee637a`; fitted by the lead. | [Treasury wall torch](reports/treasury/wall-torch-reach.md). Keep the original colour, flame animation, carried light and shadow settings. |
| `public/assets/pillars_treasury/treasury_rough_{albedo,normal,orm}.png` | Small surface maps for the playable treasury shell. Its shape, interactive props and the full-size film originals do not change. | staging in code, not judged | Budget-only pattern from `agent/treasury-r10-budget` at `4337495d094e51d8131173d07752454867edca4f`; independent lead fitting on main. | Run `python3 tools/treasury-shell-maps.py` on the three original 2048-square treasury PNGs: average colour in linear light (1024), average and renormalize tangent normals (512), average material channels as linear data (256). Source provenance and checks: `reports/treasury/playing-shell-resolution.md`. |
| `public/assets/pillars_treasury/treasury_fallen_figure.glb`, `public/assets/pillars_treasury/treasury_fallen_figure_rough.glb`, `public/assets/treasury/fallen_figure_albedo.png`, `public/assets/treasury/fallen_figure_roughness.png`, `public/assets/treasury/fallen_figure_bump.png`; `src/world/treasury/fallenFigureAsset.ts` | Leaning royal figure with bowed head, rayed crown, hands and pleated robe. Rough for play (`_rough.glb` + albedo), full for preview/film (`.glb` + lossless 256x256 albedo, roughness, bump). The existing stand-in is the fallback. | built (`treasury.small-gold-statue-with-a-rayed-crown-toppled-aga`) | MPFB human; art: `agent/treasury-figure-r14-art` at `423c4cb9`; exported models: `agent/treasury-figure-r16-port` at `a6ee5f56`; external lossless PBR maps: `tools/treasury-fallen-figure-maps.py` (`candidate/treasury-fallen-figure-maps-533b-v3`). | Run `python3 tools/treasury-fallen-figure-maps.py` to reproduce the 3 lossless 256x256 PNG maps (`54,834 B` total) byte for byte. Check the installed meshes against the room with `src/world/treasury/fallenFigureContact.test.ts` and `src/world/treasury/fallenFigureAsset.test.ts`. |
| `src/world/pillars/{geometry,materials,index}.ts`, `src/world/mechanisms/mechanismLoader.ts` | Split one-metre solar seal on the sliding gilded leaves. The bronze mirrors remain unchanged. | staging in code, not judged | Separate seal and collar/rays adapted from `agent/pillars-r5-art-main` at `faa8cb36`; not a whole-branch merge. | Turn a capped half-boss and collar for each leaf; add twelve tapered rays per side and reuse the hammered-gold atlas. The reflected beam shades the relief only while the halves intercept it. No new lights or texture sheets. Run `node tools/pillars-sun-check.mjs out/work/sun-seal installed` for the loaded-room comparison poses. |
| `src/world/keyroom/exitSlab.ts` | Dark worn drop slab with a recessed frame and disc facing the key room. No changes to the entry, trap or room lighting. | staging in code, not judged | Far-face art from `agent/keyroom-integ-r20` at `9428d6f1`, scoped integration `a55b9185` | The deterministic relief is generated on the slab's own face; the runtime mount preserves the existing jamb recess and travel. Reproduce the isolated room study with `tools/keyroom-exit-check.mjs`; compare the fixed poses side by side, unmarked. |
| `public/assets/keyroom/sand_curtains.glb` | Own deterministic GLB build (`pipeline/keyroom/build_sand_curtains.mjs`) | Built Key Room slab-edge pouring sand curtains GLB (`keyroom_sand_curtains`, 288 tris, 8,620 B, paired with shared Blender-rendered `public/assets/shared/falling_sand/curtain_rgba.png` map; `keyroom.pouring-sand-curtains`) |
| `public/assets/keyroom/pedestal.glb`, `public/assets/keyroom/pedestal_albedo.webp`, `public/assets/keyroom/pedestal_normal.webp` | Own deterministic GLB + WebP PBR build (`pipeline/keyroom/build_pedestal.py`) | Built Key Room rough-hewn chiseled sandstone pedestal GLB (`keyroom_pedestal_stone` 2,664 tris + `keyroom_pedestal_mechanism` 12 tris, 124,720 B) and 512x512 WebP sandstone albedo (11,964 B) and tangent-space normal (67,506 B) maps loaded by `src/world/keyroom/pedestalLoader.ts` (`keyroom.pedestal`, Ruling 526d) |
| `public/assets/keyroom/exit_haze.glb`, `public/assets/keyroom/exit_haze.webp` | Own deterministic GLB + WebP build (`pipeline/keyroom/build_exit_haze.py`) | Built Key Room far-door volumetric dust haze & diagonal torchlight shafts card GLB (`keyroom_exit_haze`, 2 tris, 1,108 B) and 256x256 RGBA WebP map (7,616 B) loaded by `src/world/keyroom/exitHazeLoader.ts` (`keyroom.exit-haze`, Ruling 528c) |
| `src/world/treasury/{geometry,materials,textures}.ts` | Vaulted cedar chest with hinged lid, gold-and-lapis scorpion jewel and square-cornered folded linen. | staging in code, not judged | Chest-only port from `agent/treasury-r4` at `fcb15e34`; refined jewel and cloth from `agent/treasury-r5-5519673c` at `a1dc466d`, tests `cfe699a1`, installed `0c5b9aa0`. | Generate the jointed tail, hinged legs, claws and cloth in the treasury unit. Use `chestArt.test.ts` for contact and clearance; `tools/treasury-exhibit-check.mjs` draws closed, revealed and taken with the production shell. |
| `src/hands/nearLightKnee.ts` | Carried torch: black iron straps, tan linen, and a brass collar; the wood and hands retain their original response. | staging in code, not judged | `agent/hands-torch-basket` at `810e6a5d`; corrected isolated source `lead/torch-basket-isolated-152` at `8e691215`; matched world pictures `agent/hands-torch-basket-v3-proofs` at `21b292ae` | Use the existing head-height and packed metalness signals only on the carried, burning torch. The unlit and stowed variants keep their former response. No new texture or geometry. |
| `public/assets/gallery/architecture/end_wall.glb` and `maps/end_wall_{albedo,orm}.png` in the same architecture directory | Flush sandstone threshold beneath the gallery doorway into the burial chamber. Supersedes only this wall in the older whole-hall row. | stand-in | `agent/gallery-r45b-sill` at `4a662be0f95b8796dcf41291a4de0c26c800067e` | `reports/gallery-floor/45b-sill-RECIPE.md`; shared placement counts and manifest rebuilt, no camera or route change. |
| `public/assets/gallery/architecture/beam.glb` and `maps/beam_{albedo,normal,orm}.png` in the same architecture directory | Two carved stone beams with darker recesses and a closer fit over the capitals. This supersedes only the beams in the older whole-hall row. | stand-in | `agent/gallery-r45b-beam` at `a43b791b6b5a72c2d0ea58a228ab2d5725692ba6` | `reports/gallery-floor/45b-beams-RECIPE.md` reproduces the four installed exports and their metadata. No other architecture, light, placement or generator is imported. |
| `public/assets/gallery/air/cobweb_drapes.glb`, `public/assets/gallery/air/maps/cobweb_drapes_albedo.png`, `public/assets/gallery/air/maps/cobweb_drapes_film.png` | The hall's hung cobweb drapes (`gallery.cobweb-drapes`): 22 triangles in 14 sheets, a thread map and a dust-film map, 2048 x 1024 each. | built | `candidate/gallery-drapes-483b` at `bb5303c793c0c0706d64f72bcdd182077dbae26d` | `pipeline/blender/gallery_hall/make_cobweb_drapes.py` (Blender 4.5.17, Cycles; reads `cobweb_drapes_seed_chance.npz` beside it). MEASURED Dec 14 2026: a re-run writes the three files byte for byte. |
| `public/assets/gallery/air/floor_mist.glb`, `public/assets/gallery/air/maps/floor_mist_shape.png`, `public/assets/gallery/air/maps/floor_mist_density.png` | The hall's floor mist (`gallery.floor-mist`): 46 cards (5 sheets, 34 billows, 7 banks), 92 triangles, a shape map (512 x 376) and a mist map (1024 x 488), both grey. The page keeps only how the mist drifts, how it thins with distance and how the torches light it (`src/world/gallery/polish.ts`). | built | `candidate/gallery-mist-481b` at `5407f4533292aec342b27c9c411fa1607053d493` | `pipeline/blender/gallery_hall/make_floor_mist.py` (Blender 4.5.17, Cycles; reads `floor_mist_cards.json` and `floor_mist_seed_chance.npz` beside it). MEASURED Dec 15 2026: two re-runs write the three files byte for byte. |
| `public/assets/gallery/air/floor_dust_bank.glb` | The cards of the hall's floor dust banks (`gallery.floor-dust-bank`): ten upright cards `gallery_floor_dust_bank_0` .. `_9`, one mesh of 2 triangles hung ten times, 7.6 m wide and 1.55 m high, standing on the floor (y -3.5) on the hall's middle line at z -73.2 .. -89.2; 1,920 B. They carry `maps/lit_air_dust.png` (its own line of this table). Read by the hall's air reader (`src/world/gallery/polish.ts`) and hung on the banks in `src/world/gallery/fire/litAir.ts`, which has no card of its own. | built | `candidate/gallery-dust-bank-model-512` at `fd41f197d55b29aac009792fe867dc95b6ca710f` | `pipeline/blender/gallery_hall/make_floor_dust_bank.py` (Blender 4.5.17). MEASURED Dec 15 2026: two re-runs write the file byte for byte. |
| `public/assets/gallery/architecture/sand.glb`, `public/assets/gallery/architecture/maps/sand_albedo.png`, `public/assets/gallery/architecture/maps/sand_normal.png`, `public/assets/gallery/architecture/maps/sand_orm.png`, `public/assets/gallery/architecture/lightmaps/pack_0.png`, `public/assets/gallery/architecture/lightmaps/pack_1.png`, `public/assets/gallery/architecture/lightmaps/pack_2.png`, `public/assets/gallery/architecture/lightmaps/pack_3.png` | The sand drifts along both side walls of the hall (`gallery.sand-drifts-along-the-walls`), a parts row of their own from Dec 15 2026: one model of 1,722 triangles, placed once, with its three surface maps and the hall's four baked light sheets. The model also holds the low heap under the crack. Every file here was already hosted and is unchanged (each also stands on the hall's own line of this table); until then the model was counted under the long crack's row. Read by `src/world/gallery/architecture/loader.ts`. | built | `candidate/gallery-drift-floor-rows-512` at `b470e4bf284d68073e39909f6b7a60571adb0b58` | Maps: `pipeline/blender/gallery_hall/t34_sand_ripples.py`; light sheets: `pipeline/blender/gallery_hall/remake_lightmap_pack_0.py` .. `_3.py`. No script for `sand.glb` is kept in this tree. |
| `public/assets/gallery/architecture/floor.glb`, `public/assets/gallery/architecture/maps/floor_albedo.png`, `public/assets/gallery/architecture/maps/floor_normal.png`, `public/assets/gallery/architecture/maps/floor_orm.png`, `public/assets/gallery/architecture/lightmaps/pack_0.png`, `public/assets/gallery/architecture/lightmaps/pack_1.png`, `public/assets/gallery/architecture/lightmaps/pack_2.png`, `public/assets/gallery/architecture/lightmaps/pack_3.png` | The hall's flagstone floor (`gallery.floor-flagstones`), a parts row of its own from Dec 15 2026: one model of 2 triangles, placed once, with its three surface maps and the hall's four baked light sheets. Every file here was already hosted and is unchanged (each also stands on the hall's own line of this table); until then the model was counted under `ramp.stone-floor-slabs`, whose files are the Entry Ramp's. Read by `src/world/gallery/architecture/loader.ts`. | built | `candidate/gallery-drift-floor-rows-512` at `b470e4bf284d68073e39909f6b7a60571adb0b58` | Maps: `pipeline/blender/gallery_hall/remake_floor_albedo.py`, `remake_floor_normal.py`, `remake_floor_orm.py`; light sheets: `pipeline/blender/gallery_hall/remake_lightmap_pack_0.py` .. `_3.py`. No script for `floor.glb` is kept in this tree. |
| `public/assets/gallery/air/rolling_floor_dust.glb` | The hall's rolling floor dust (`gallery.rolling-floor-dust`): 3 horizontal sheets (`gallery_rolling_floor_dust_0..2`), 6 triangles, 7.2 m by 24.0 m at world heights -3.44 m, -3.26 m, -3.04 m and z = -81.5 m, sharing the Blender-made dust map `public/assets/gallery/air/maps/lit_air_dust.png` with zero new shaders (`src/world/gallery/fire/litAir.ts`). | built | `candidate/gallery-rolling-floor-dust-526c` | `pipeline/blender/gallery_kings/make_rolling_floor_dust.py` (Blender 4.5.17). MEASURED Dec 15 2026: two re-runs write `rolling_floor_dust.glb` (2,708 B, sha256 `2bcc5fce624ffac80067969df40cec6e317ca4ea33ab0b7c2fb23d4f99e92694`) byte for byte. |
| `public/assets/gallery/air/shaped_haze_veil.glb` | The hall's shaped mid-hall haze veils (`gallery.shaped-haze-veil`): 5 vertical sheets (`gallery_shaped_haze_veil_0..4`), 10 triangles, 7.4 m by 1.46 m at world height -2.77 m and z = -78.5, -80.5, -82.5, -84.5, -86.5 m, sharing the Blender-made dust map `public/assets/gallery/air/maps/lit_air_dust.png` with zero new shaders (`src/world/gallery/fire/litAir.ts`). | built | `candidate/gallery-shaped-haze-veil-494bw` | `pipeline/blender/gallery_kings/make_shaped_haze_veil.py` (Blender 4.5.17). MEASURED Dec 15 2026: two re-runs write `shaped_haze_veil.glb` (4,412 B, sha256 `c7f067506a6dcdaedc8eabd68516ba2698ad0c93d706fbdefc3a95185839ac1d`) byte for byte. |
| `public/assets/gallery/air/void_curtain.glb`, `public/assets/gallery/air/maps/void_curtain_albedo.png` | The dark cloth across the hall's far end (`gallery.void-curtain`): 2 triangles, 9.6 m by 6.6 m, with its colour map, 16 x 16 of one colour (0x020203). Flat by intent: a light blocker, not a surface and not built art (lead's Ruling 490ad item 4b). | light blocker | `candidate/gallery-curtain-484b` at `1fca48d284f293ff61acc4b708d26ae608bdf68d` | `pipeline/blender/gallery_hall/make_void_curtain.py` (Blender 4.5.17). MEASURED Dec 14 2026: two re-runs write both files byte for byte. |
| `public/assets/gallery/architecture/lightmaps/pack_{0,1,2,3}.png`, `public/assets/gallery/architecture/maps/ceiling_orm.png`, `public/assets/gallery/architecture/maps/cobweb_{albedo,normal,orm}.png`, `public/assets/gallery/architecture/maps/ceiling_crack_{albedo,normal,orm}.png`, `public/assets/gallery/architecture/maps/floor_{normal,orm}.png`, `public/assets/gallery/architecture/maps/torch_holder_albedo.png` | Dec 14, 2026 deterministic remakes of 14 Area 7 gallery architecture maps & Cycles lightmaps (supersedes those 14 files in the older whole-hall row; restores 6 gallery rows to `built`). | built (`gallery.star-painted-ceilings`, `gallery.painted-side-walls-of-the-gallery`, `gallery.beams-along-the-gallery-with-a-row-of-small-upri`, `gallery.gilded-pillars`, `gallery.wall-torches-in-holders`, `gallery.cobwebs`) | `candidate/kings-stack-489` at `0f7d859967cb4aefd35abf2128a72c5929547f18` | `pipeline/blender/gallery_hall/remake_{lightmap_pack_0..3,ceiling_orm,cobweb_*,ceiling_crack_*,floor_normal,floor_orm,torch_holder_albedo}.py` (shared helpers `remake_lightmap_core.py`, `remake_maps_util.py`; Blender 4.5.17 Cycles CPU 72 samples / 8 diffuse bounces for lightmaps). MEASURED Dec 14, 2026: all 14 outputs verified 100% byte-for-byte SHA-256 identical across 2 independent runs; Judge FULL LOOK PASS across `gallery.look` and `gallery.test` (rough + film). |
| `public/assets/gallery/air/maps/lit_air_dust.png` | The hall's lit dust, motes and embers (`gallery.rolling-floor-dust`, `gallery.floor-dust-bank`, `gallery.shaped-haze-veil`, `gallery.lit-air-motes`, `gallery.near-field-embers`): one grey 8-bit map, 208 x 476, of 39 tiles (18 density strips, 18 shape tiles, 3 spark tiles). Each row's cards are a made model once that row is built, each on its own line of this table (`rolling_floor_dust.glb`, `shaped_haze_veil.glb`, `lit_air_motes.glb`, `floor_dust_bank.glb`); a row whose cards are still shaped in the page's code (`src/world/gallery/fire/litAir.ts`) stays stand-in in `parts/PARTS.json`. | built with each row that uses it (the state of each row is in `parts/PARTS.json`) | `candidate/gallery-dust-maps-490` at `5bc267dcb8fc03b0af64e16f5be4e9507cf7b334` | `pipeline/blender/gallery_hall/make_lit_air_dust.py` (Blender 4.5.17, Cycles). MEASURED Dec 14 2026: two re-runs write the file byte for byte. |
| `public/assets/gallery/air/lit_air_motes.glb` | The hall's drifting torch-pool dust motes (`gallery.lit-air-motes`, node `gallery_lit_air_motes`): 768 points (16 torches x 48 motes, glTF `mode=0` POINTS) with per-mote anchor positions and deterministic drift/size/torch attributes, the cloud of bare points the motes were drawn from until Dec 16 2026. The page no longer loads it (the motes are the made cards of `lit_air_mote_cards.glb`, next line); the file stays because `src/world/gallery/fire/litAirMotes.test.ts` reads it. | not loaded (replaced within `gallery.lit-air-motes`) | `candidate/gallery-lit-air-motes-528b` | `pipeline/blender/gallery_kings/make_lit_air_motes.py` (Blender 4.5.17). MEASURED Dec 15 2026: two runs write the file byte for byte (25,920 B, SHA-256 `64c45e1db74fbe97e7eb9a74d6f234202870816f2c2c11018a4b01683f37090a`). |
| `public/assets/gallery/air/lit_air_mote_cards.glb` | The hall's drifting torch-pool dust motes (`gallery.lit-air-motes`, mesh `gallery_lit_air_mote_cards`): 768 square cards (16 torches x 48 motes), each of four points and two triangles with one UV set, each point with its pool's anchor, its drift numbers and its torch. The page (`src/world/gallery/fire/litAir.ts`) drifts each card, turns it to the eye, sizes it on screen as it sized the point it replaces and lays the mote tile of `maps/lit_air_dust.png` on it; no new shader program. | built (`gallery.lit-air-motes`) | `candidate/gallery-lit-air-mote-cards-538` | `pipeline/blender/gallery_hall/make_lit_air_mote_cards.py` (Blender 4.5.17). MEASURED Dec 16 2026: two runs write the file byte for byte (170,764 B, SHA-256 `ae8c9b4ef0ee03907439b80985a9dee8244b35765c10798f3ff84357d5836369`). |
| `public/assets/gallery/air/maps/sand_mound_dust.png` | The dust the falling sand throws up round the mound under the ceiling crack (`gallery.the-long-crack-in-the-gallery-ceiling-with-its-s`, mesh `gallery_sand_mound_dust`): one grey 8-bit map, 196 x 104, of 2 tiles (the puff's dust, a strip that goes round, over its still shape). | stand-in | `candidate/gallery-dust-maps-490` at `5bc267dcb8fc03b0af64e16f5be4e9507cf7b334` | `pipeline/blender/gallery_hall/make_lit_air_dust.py` (Blender 4.5.17, Cycles; the same run writes both dust maps). MEASURED Dec 14 2026: two re-runs write the file byte for byte. |
| `public/assets/gallery/air/sand_stream.glb` | The card the falling sand stream is drawn on (`gallery.the-long-crack-in-the-gallery-ceiling-with-its-s`, mesh `gallery_sand_stream`): 2 triangles, 1.8 m by 6.2 m, from the crack in the ceiling down onto the top of the sand cone. The sand on it is the shared falling-sand maps' (`public/assets/shared/falling_sand`); the page has no plane of its own. | stand-in | `candidate/gallery-sand-stream-model-504` | `pipeline/blender/gallery_hall/make_sand_stream.py` (Blender 4.5.17). MEASURED Dec 15 2026: two runs write the file byte for byte (960 B, SHA-256 `3cf2fb736e7b6b7638efe4b44654a6f26505f17bcb715d8d4126c950674bfd77`). |
| `public/assets/gallery/air/near_field_embers.glb` | Exported glTF 2.0 `POINTS` cloud for `gallery.near-field-embers` (`gallery_near_field_embers`, 230 vertices, attributes `POSITION`, `_A_SPEED`, `_A_PHASE`, `_A_SIZE`, `_A_DRIFT_AMP`), paired with `public/assets/gallery/air/maps/lit_air_dust.png` (core + halo ember tiles). Loaded by `src/world/gallery/fire/litAir.ts`; fallback if the GLB fails to load is an empty 0-vertex `THREE.Points` buffer (no code-built ember cloud). | built (Ruling 533c) | `candidate/gallery-near-field-embers-533c` | `pipeline/gallery/build_near_field_embers.py` (pure Python). MEASURED Dec 15 2026: two runs write the file byte for byte (7,896 B, SHA-256 `458d1c1ebc2937f1ff2d7451a3d5f7907372550691583f41bdd623fd600a9c7a`). |
| `public/assets/gallery/architecture/ceiling_crack.glb`, `public/assets/gallery/architecture/maps/ceiling_crack_{albedo,normal,orm}.png` | The made crack line of the gallery ceiling (`gallery.the-long-crack-in-the-gallery-ceiling-with-its-s`): 28 triangles, flat, 11.2 m along the hall. Kept in the repo and no longer fetched by the page: the crack on screen is the opening shaped by `src/world/gallery/polish.ts`, and this model was fetched, built and hidden on every load. | stand-in | `candidate/gallery-crack-line-not-fetched-505` | Files unchanged (3,636 B, 134 B, 77 B, 75 B). MEASURED Dec 15 2026 on a probe at playable detail: shown in place of the opening it is a flat black line along the hall, where the approved picture has the crack across the hall with the sand falling from it. |
| `public/assets/gallery/fire/soot_arc_rgba.png` | The soot arc on the wall over each wall torch (`gallery.wall-torches-in-holders`). | built | `candidate/soot-arc-486` at `a8368663e0f8b118ab586b013bf7a384e9ccd612` | `pipeline/blender/gallery/build_soot_arc_map.py` (STATED by its commit: rendered in Blender Cycles). |
| `public/assets/gallery/air/torch_fan_cards.glb`, `public/assets/gallery/air/maps/torch_fan_body.png` | The torch light fans of the hall (the catch of torchlight in the air beside each wall torch, `gallery.wall-torches-in-holders`): two cards of 2 triangles each, `gallery_torch_fan_near` (3.8 m wide, 4.4 m long) and `gallery_torch_fan_mid` (4.4 m wide, 5.4 m long), hanging from the torch, 1,880 B; and the map of a fan's body, 64 x 128, 8-bit grey, 1,756 B (across: from the fan's middle line out to twice its half-spread; down: from the torch to the fan's foot; a texel holds the square root of the light there). Read by the hall's air reader (`src/world/gallery/polish.ts`) and hung on the fans in `src/world/gallery/fire/litAir.ts`, which has no card and no body of its own; the shader keeps each fan's spread, lean, rays, drifting dust, colour and flicker. The map is synthesised: no photograph and no scan is in it. | built | `candidate/gallery-torch-fans-537` at `cff81ccf4ff781b579dab0f355c8fead7a43689b` | `pipeline/blender/gallery_hall/make_torch_fan.py` (Blender 4.5.17): the body is laid down as a sheet of glowing faces, one to a texel, and baked by Cycles through an orthographic camera. MEASURED Dec 15 2026: three runs write both files byte for byte. |
| `public/assets/gallery/air/torch_fire_shapes.glb` | The shapes of a wall torch's fire (`gallery.wall-torches-in-holders`): nine meshes with no material, 134,696 B: the flame's five shells (`gallery_torch_flame_outer`, `_mid`, `_lick`, `_lick2`, `_core`), the smoke's and the hot air's columns (`gallery_torch_smoke`, `gallery_torch_haze`), the soot's arc on the pillar (`gallery_torch_soot_arc`) and the glow's ball (`gallery_torch_glow_ball`). They are the shapes the page wrote until now, point for point and triangle for triangle, without the flame shells' two flat end caps (under 0.4 mm across) and the ball's two points that no triangle used. Read by the hall's air reader (`src/world/gallery/polish.ts`) and hung on the 16 torches in `src/world/gallery/fire/torchFire.ts`, which has no shape of its own; the page's programs still move and blend the shared flame, glow and smoke maps and the soot map on them. The sparks stay points written in the page. | built | `candidate/gallery-torch-fire-shapes-538x` at `ba6a5b7ce9aa3daba124cb9d874549a0e9a6b0b9` | `pipeline/blender/gallery_hall/make_torch_fire_shapes.py` (Blender 4.5.17): the script works each shape out, builds it as a mesh, exports it, and writes each point's facing and UV into the file in full (Blender's exporter rounds them). MEASURED Dec 15 2026: three runs write the file byte for byte. |
| `public/assets/hands/`, `public/assets/tools/torch/`, `public/assets/tools/prybar/` | The paired explorer hands, carried pitch torch and pry bar with their baked surface maps; the sun disc's existing mesh is unchanged. | stand-in | `agent/hands-look` at `e271c3e8` | `reports/hands/r30-integration.md`; script-free outputs copied by the lead. |
| `public/assets/gallery/architecture/beam.glb`, `public/assets/gallery/architecture/ceiling.glb`, `public/assets/gallery/architecture/ceiling_crack.glb`, `public/assets/gallery/architecture/cobweb.glb`, `public/assets/gallery/architecture/end_wall.glb`, `public/assets/gallery/architecture/floor.glb`, `public/assets/gallery/architecture/king1/fires_left2_king1.json`, `public/assets/gallery/architecture/king1/fires_left2_king1.png`, `public/assets/gallery/architecture/king1/fires_left3_king1.json`, `public/assets/gallery/architecture/king1/fires_left3_king1.png`, `public/assets/gallery/architecture/king1/fires_left4_king1.json`, `public/assets/gallery/architecture/king1/fires_left4_king1.png`, `public/assets/gallery/architecture/king1/fires_right2_king1.json`, `public/assets/gallery/architecture/king1/fires_right2_king1.png`, `public/assets/gallery/architecture/king1/fires_right3_king1.json`, `public/assets/gallery/architecture/king1/fires_right3_king1.png`, `public/assets/gallery/architecture/king1/model.json`, `public/assets/gallery/architecture/king1/sheets.json`, `public/assets/gallery/architecture/lightmaps/lightmaps.json`, `public/assets/gallery/architecture/lightmaps/pack_0.png`, `public/assets/gallery/architecture/lightmaps/pack_1.png`, `public/assets/gallery/architecture/lightmaps/pack_2.png`, `public/assets/gallery/architecture/lightmaps/pack_3.png`, `public/assets/gallery/architecture/manifest.json`, `public/assets/gallery/architecture/maps/beam_albedo.png`, `public/assets/gallery/architecture/maps/beam_normal.png`, `public/assets/gallery/architecture/maps/beam_orm.png`, `public/assets/gallery/architecture/maps/ceiling_albedo.png`, `public/assets/gallery/architecture/maps/ceiling_crack_albedo.png`, `public/assets/gallery/architecture/maps/ceiling_crack_normal.png`, `public/assets/gallery/architecture/maps/ceiling_crack_orm.png`, `public/assets/gallery/architecture/maps/ceiling_normal.png`, `public/assets/gallery/architecture/maps/ceiling_orm.png`, `public/assets/gallery/architecture/maps/cobweb_albedo.png`, `public/assets/gallery/architecture/maps/cobweb_normal.png`, `public/assets/gallery/architecture/maps/cobweb_orm.png`, `public/assets/gallery/architecture/maps/end_wall_albedo.png`, `public/assets/gallery/architecture/maps/end_wall_normal.png`, `public/assets/gallery/architecture/maps/end_wall_orm.png`, `public/assets/gallery/architecture/maps/floor_albedo.png`, `public/assets/gallery/architecture/maps/floor_normal.png`, `public/assets/gallery/architecture/maps/floor_orm.png`, `public/assets/gallery/architecture/maps/pillar_albedo.png`, `public/assets/gallery/architecture/maps/pillar_normal.png`, `public/assets/gallery/architecture/maps/pillar_orm.png`, `public/assets/gallery/architecture/maps/plinth_albedo.png`, `public/assets/gallery/architecture/maps/plinth_normal.png`, `public/assets/gallery/architecture/maps/plinth_orm.png`, `public/assets/gallery/architecture/maps/sand_albedo.png`, `public/assets/gallery/architecture/maps/sand_normal.png`, `public/assets/gallery/architecture/maps/sand_orm.png`, `public/assets/gallery/architecture/maps/torch_albedo.png`, `public/assets/gallery/architecture/maps/torch_holder_albedo.png`, `public/assets/gallery/architecture/maps/torch_holder_normal.png`, `public/assets/gallery/architecture/maps/torch_holder_orm.png`, `public/assets/gallery/architecture/maps/torch_normal.png`, `public/assets/gallery/architecture/maps/torch_orm.png`, `public/assets/gallery/architecture/maps/wall_side_albedo.png`, `public/assets/gallery/architecture/maps/wall_side_normal.png`, `public/assets/gallery/architecture/maps/wall_side_orm.png`, `public/assets/gallery/architecture/pillar.glb`, `public/assets/gallery/architecture/placement.json`, `public/assets/gallery/architecture/plinth.glb`, `public/assets/gallery/architecture/plinth_broken.glb`, `public/assets/gallery/architecture/sand.glb`, `public/assets/gallery/architecture/torch.glb`, `public/assets/gallery/architecture/torch_holder.glb`, `public/assets/gallery/architecture/wall_side.glb` | The hall of `gallery` (Area 7): 13 models, 33 surface maps, the baked light of the hall's torches in 4 packed sheets, 5 fire sheets for King 1 with the record of the mesh they were baked on (`king1/model.json`), the placings and the manifest. PNG is the logged fallback (no `toktx` on the build host). | built (`gallery.broken-plinth-and-rubble-under-the-toppled-king`, `gallery.the-long-crack-in-the-gallery-ceiling-with-its-s`, `gallery.star-painted-ceilings`, `gallery.plinths-under-the-kings`, `gallery.painted-side-walls-of-the-gallery`, `gallery.beams-along-the-gallery-with-a-row-of-small-upri`) | `agent/gallery-architecture`, `1f4563c3` | The scripts under `pipeline/blender/gallery/architecture/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). Surfaces from the six Poly Haven sets and the generated sheets named above. |
| `public/assets/gallery/bay1/fires_left2_king1.json`, `public/assets/gallery/bay1/fires_left2_king1.webp`, `public/assets/gallery/bay1/fires_left3_king1.json`, `public/assets/gallery/bay1/fires_left3_king1.webp`, `public/assets/gallery/bay1/fires_left4_king1.json`, `public/assets/gallery/bay1/fires_left4_king1.webp`, `public/assets/gallery/bay1/fires_right2_king1.json`, `public/assets/gallery/bay1/fires_right2_king1.webp`, `public/assets/gallery/bay1/fires_right3_king1.json`, `public/assets/gallery/bay1/fires_right3_king1.webp`, `public/assets/gallery/bay1/king_left1.glb`, `public/assets/gallery/bay1/manifest.json`, `public/assets/gallery/bay1/maps/king_left1_albedo.webp`, `public/assets/gallery/bay1/maps/king_left1_normal.webp`, `public/assets/gallery/bay1/maps/king_left1_orm.webp`, `public/assets/gallery/bay1/sheets.json` | The first king of `T-D` (left 1): model, three surface maps, manifest, and his five fire sheets with their tables and `sheets.json`, baked on his mesh at `ae2f89d` (STATED by his builder: with the hall's emitter), which `src/world/gallery/bay1/loader.ts` reads. Figure on the MPFB route (base under CC0, shaped by script). | built (`gallery.gold-kings-eight-designs`) | `agent/blender-gallery-bay1`, `a57f55ec` | The scripts under `pipeline/blender/gallery/` and `pipeline/blender/look/` on that branch at that commit (those that import `bpy` stay on the branch: addendum 004, rule 13); `pipeline/blender/look/generated/RECIPE.md` there for the generated sheet. |
| `public/assets/gallery/kings/king7/king7.glb`, `public/assets/gallery/kings/king7/king7_rough.glb`, `public/assets/gallery/kings/king7/king7_albedo.webp`, `public/assets/gallery/kings/king7/king7_fires_left2.json`, `public/assets/gallery/kings/king7/king7_fires_left2.webp`, `public/assets/gallery/kings/king7/king7_fires_right2.json`, `public/assets/gallery/kings/king7/king7_fires_right2.webp`, `public/assets/gallery/kings/king7/king7_normal.webp`, `public/assets/gallery/kings/king7/king7_orm.webp`, `public/assets/gallery/kings/king7/manifest.json` | King 7 of `T-E` (right 1): full model, rough-tier LOD (`king7_rough.glb`, 10,889 tris, UV1 stripped), three surface maps, 2 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | built (`gallery.gold-kings-eight-designs`) | `agent/king7-mpfb`, `98152504` | The scripts under `pipeline/blender/gallery/kings/king7/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/gallery/kings/king6/king6.glb`, `public/assets/gallery/kings/king6/king6_albedo.webp`, `public/assets/gallery/kings/king6/king6_fires_left2.json`, `public/assets/gallery/kings/king6/king6_fires_left2.webp`, `public/assets/gallery/kings/king6/king6_fires_left3.json`, `public/assets/gallery/kings/king6/king6_fires_left3.webp`, `public/assets/gallery/kings/king6/king6_normal.webp`, `public/assets/gallery/kings/king6/king6_orm.webp`, `public/assets/gallery/kings/king6/manifest.json` | King 6 of `T-E` (left 2): model, three surface maps, 2 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | built (`gallery.gold-kings-eight-designs`) | `agent/king6-mpfb`, `d1a86647` | The scripts under `pipeline/blender/gallery/kings/king6/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/gallery/kings/king2/king2.glb`, `public/assets/gallery/kings/king2/king2_rough.glb`, `public/assets/gallery/kings/king2/king2_albedo.webp`, `public/assets/gallery/kings/king2/king2_fire_right2.json`, `public/assets/gallery/kings/king2/king2_fire_right2.webp`, `public/assets/gallery/kings/king2/king2_fire_right3.json`, `public/assets/gallery/kings/king2/king2_fire_right3.webp`, `public/assets/gallery/kings/king2/king2_normal.webp`, `public/assets/gallery/kings/king2/king2_orm.webp`, `public/assets/gallery/kings/king2/manifest.json` | King 2 of `T-D` (right 2): full model, rough-tier LOD (`king2_rough.glb`, 6,105 tris, UV1 stripped), three surface maps, 2 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | built (`gallery.gold-kings-eight-designs`) | `agent/king2-mpfb`, `65ce467b` | The scripts under `pipeline/blender/gallery/kings/king2/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/gallery/kings/king3/fires_left_3.json`, `public/assets/gallery/kings/king3/fires_left_3.webp`, `public/assets/gallery/kings/king3/fires_left_4.json`, `public/assets/gallery/kings/king3/fires_left_4.webp`, `public/assets/gallery/kings/king3/fires_right_3.json`, `public/assets/gallery/kings/king3/fires_right_3.webp`, `public/assets/gallery/kings/king3/fires_right_4.json`, `public/assets/gallery/kings/king3/fires_right_4.webp`, `public/assets/gallery/kings/king3/king3.glb`, `public/assets/gallery/kings/king3/manifest.json`, `public/assets/gallery/kings/king3/maps/king3_albedo.webp`, `public/assets/gallery/kings/king3/maps/king3_normal.webp`, `public/assets/gallery/kings/king3/maps/king3_orm.webp` | King 3 of `T-D` (left 3, leaning): model, three surface maps, 4 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | built (`gallery.gold-kings-eight-designs`) | `agent/king3-mpfb`, `8e6a1541` | The scripts under `pipeline/blender/gallery/kings/king3/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/gallery/kings/king4/fires_left_4.json`, `public/assets/gallery/kings/king4/fires_left_4.webp`, `public/assets/gallery/kings/king4/fires_left_5.json`, `public/assets/gallery/kings/king4/fires_left_5.webp`, `public/assets/gallery/kings/king4/fires_right_4.json`, `public/assets/gallery/kings/king4/fires_right_4.webp`, `public/assets/gallery/kings/king4/fires_right_5.json`, `public/assets/gallery/kings/king4/fires_right_5.webp`, `public/assets/gallery/kings/king4/king4.glb`, `public/assets/gallery/kings/king4/manifest.json`, `public/assets/gallery/kings/king4/maps/king4_albedo.webp`, `public/assets/gallery/kings/king4/maps/king4_normal.webp`, `public/assets/gallery/kings/king4/maps/king4_orm.webp` | King 4 of `T-D` (left 4): model, three surface maps, 4 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | built (`gallery.gold-kings-eight-designs`) | `agent/king4-mpfb`, `dd85b594` | The scripts under `pipeline/blender/gallery/kings/king4/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/gallery/kings/king5/fires_left_4.json`, `public/assets/gallery/kings/king5/fires_left_4.webp`, `public/assets/gallery/kings/king5/fires_left_5.json`, `public/assets/gallery/kings/king5/fires_left_5.webp`, `public/assets/gallery/kings/king5/fires_right_4.json`, `public/assets/gallery/kings/king5/fires_right_4.webp`, `public/assets/gallery/kings/king5/fires_right_5.json`, `public/assets/gallery/kings/king5/fires_right_5.webp`, `public/assets/gallery/kings/king5/king5.glb`, `public/assets/gallery/kings/king5/manifest.json`, `public/assets/gallery/kings/king5/maps/king5_albedo.webp`, `public/assets/gallery/kings/king5/maps/king5_normal.webp`, `public/assets/gallery/kings/king5/maps/king5_orm.webp` | King 5 of `T-E` (right 4): model, three surface maps, 4 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | built (`gallery.gold-kings-eight-designs`) | `agent/king5-mpfb`, `91bca6bc` | The scripts under `pipeline/blender/gallery/kings/king5/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/gallery/kings/king8/king8.glb`, `public/assets/gallery/kings/king8/king8_albedo.webp`, `public/assets/gallery/kings/king8/king8_fires_left3.json`, `public/assets/gallery/kings/king8/king8_fires_left3.webp`, `public/assets/gallery/kings/king8/king8_fires_left4.json`, `public/assets/gallery/kings/king8/king8_fires_left4.webp`, `public/assets/gallery/kings/king8/king8_fires_right3.json`, `public/assets/gallery/kings/king8/king8_fires_right3.webp`, `public/assets/gallery/kings/king8/king8_fires_right4.json`, `public/assets/gallery/kings/king8/king8_fires_right4.webp`, `public/assets/gallery/kings/king8/king8_normal.webp`, `public/assets/gallery/kings/king8/king8_orm.webp`, `public/assets/gallery/kings/king8/manifest.json` | King 8 of `T-E` (right 3): model, three surface maps, 4 fire sheets with their tables, manifest. Figure on the MPFB route (base under CC0, shaped by script). | built (`gallery.gold-kings-eight-designs`) | `agent/king8-mpfb`, `7062ae97` | The scripts under `pipeline/blender/gallery/kings/king8/` on that branch at that commit; those that import `bpy` stay on the branch (addendum 004, rule 13). |
| `public/assets/escape/sand_mounds.glb`, `public/assets/shared/falling_sand/curtain_rgba.png`, `public/assets/shared/falling_sand/grains_rgba.png`, `public/assets/shared/falling_sand/plume_rgba.png`, `public/assets/escape/maps/sand_flood_albedo.webp`, `public/assets/escape/maps/sand_flood_roughness.webp`, `public/assets/escape/maps/sand_flood_bump.webp`, `public/assets/escape/sand_flood_maps_manifest.json` | Area 9 (`escape`) falling-sand curtains/grains/plumes (shared Blender 4.5.17 LTS Cycles RGBA maps) and seamless 512x512 Cycles WebP sand-flood PBR maps (`albedo`, `roughness`, `bump`). | built (`escape.sand-streams`) | `candidate/shared-falling-sand-maps` (`2dbd88e8`) and `candidate/escape-sand-flood-489` (`fa45114a`) | `pipeline/blender/shared/build_falling_sand_maps.py` and `pipeline/blender/escape/build_sand_flood_maps.py`. |
| `public/assets/escape/fallen_king_waist_break.glb`, `public/assets/escape/maps/fallen_king_waist_break_albedo.png`, `public/assets/escape/maps/fallen_king_waist_break_normal.png`, `public/assets/escape/maps/fallen_king_waist_break_orm.png`, `public/assets/escape/fallen_king_waist_break_manifest.json` | Area 9 (`escape`) fallen king waist-break fracture cavity + bronze shards GLB (432 tris, 1 draw call) and Cycles-baked 512px PBR maps (`albedo`, `normal`, `orm`). | built (`escape.king-lying-broken-across-the-aisle`) | `candidate/fallen-king-break-489` (`07565ac9`) | `pipeline/blender/escape/build_fallen_king_waist_break.py`. |
| `public/assets/escape/falling_blocks.glb`, `public/assets/escape/maps/falling_blocks_albedo.png`, `public/assets/escape/maps/falling_blocks_normal.png`, `public/assets/escape/maps/falling_blocks_orm.png`, `public/assets/escape/broken_pillar_drums.glb`, `public/assets/escape/maps/broken_pillar_drums_albedo.png`, `public/assets/escape/maps/broken_pillar_drums_normal.png`, `public/assets/escape/maps/broken_pillar_drums_orm.png`, `public/assets/escape/doorway_masonry.glb`, `public/assets/escape/maps/doorway_masonry_albedo.png`, `public/assets/escape/maps/doorway_masonry_normal.png`, `public/assets/escape/maps/doorway_masonry_orm.png`, `public/assets/escape/collapse_flagstones.glb`, `public/assets/escape/maps/collapse_flagstones_albedo.webp`, `public/assets/escape/collapse_ceiling_depth.glb`, `public/assets/escape/maps/collapse_ceiling_depth_albedo.webp` | Area 9 (`escape`) falling ceiling slabs, broken pillar drums, collapsed doorway masonry, foreground collapse rubble flagstones (`collapse_flagstones.glb`, 1,076 tris), and overhead ceiling-vault remnant (`collapse_ceiling_depth.glb`, 10 tris) with WebP albedo maps. | built (`escape.falling-ceiling-pieces`) | `candidate/escape-falling-ceiling-pieces-509g` | `pipeline/blender/escape/build_collapse_flagstones_and_ceiling.py` and `public/assets/escape/manifest.json`. |
| `public/assets/escape/debris_spark.glb`, `public/assets/escape/maps/debris_spark_albedo.webp` | Area 9 (`escape`) airborne collapse debris spark billboard card (`debris_spark.glb`, 4 verts, 2 tris) and 128x128 lossless RGBA warm ember-spark sprite map (`debris_spark_albedo.webp`). | built (`escape.debris-sparks`) | `candidate/escape-debris-sparks-494bq` | `pipeline/escape/build_debris_sparks.py` (`src/world/escape/debrisSparksAsset.ts`). |

| `public/assets/escape/night_sky_dome.png`, `public/assets/escape/night_sky_dome_manifest.json` | Area 9 (`escape`) equirectangular desert night sky dome texture with Milky Way band and starfield baked by Blender script. | built (`escape.night-sky-with-the-band-of-the-galaxy`) | `candidate/escape-row-flips-stack-511l` (`a48139b0`) | `pipeline/blender/escape/build_night_sky_dome_map.py`. |
| `public/assets/escape/doorway_frame.glb`, `public/assets/escape/maps/doorway_frame_albedo.png`, `public/assets/escape/maps/doorway_frame_normal.png`, `public/assets/escape/maps/doorway_frame_orm.png` | Area 9 (`escape`) fractured sandstone doorway frame at the end of the gallery (Blender 4.5.17 LTS GLB + 1024px Cycles PBR maps, manifest `public/assets/escape/manifest.json`). | built (`escape.doorway-at-the-end-of-the-gallery`) | `candidate/escape-row-flips-stack-511l` (`a48139b0`) | Blender 4.5.17 LTS Escape hero batch (`public/assets/escape/manifest.json`). |
| `public/assets/escape/fractured_lintels.glb`, `public/assets/escape/maps/fractured_lintels_albedo.png`, `public/assets/escape/maps/fractured_lintels_normal.png`, `public/assets/escape/maps/fractured_lintels_orm.png` | Area 9 (`escape`) fractured sandstone lintel pieces with carved star frieze over the blocked doorway (Blender 4.5.17 LTS GLB + 1024px Cycles PBR maps, manifest `public/assets/escape/manifest.json`). | built (`escape.broken-lintel-pieces-over-the-blocked-doorway`) | `candidate/escape-row-flips-stack-511l` (`a48139b0`) | Blender 4.5.17 LTS Escape hero batch (`public/assets/escape/manifest.json`). |

Landed onto `main` on Dec 3, 2026, file by file from the branch `agent/gallery-landing`, which joins the branches named in the rows (addendum 004, rule 13; addendum 005, rule 56): first at its commit `ba3575b`, a second time at its commit `348b0a6`, a third time at its commit `3327029`, a fourth time at its commit `bf4c083`, a fifth time at its commit `7e7762a`, a sixth time at its commit `79b5bc4`, a seventh time at its commit `ff9cc10`, and an eighth time at its commit `c853208`, to which the commits in the rows now belong. The flames and the lit air of the hall are code under `src/world/gallery/fire/` (branch `agent/gallery-fire`, commit `ab79c1e`) and have no file of their own here. No row here says that a part is finished: every part of `gallery` is in work.
## Gallery look and dust comparison

Status 163, Work in Progress 2277, full-frame from left: approved `LOOK`, unchanged `gallery.look` at `6081cefe` (1761), and the fifth dust trial at `adbc518d` (2144). Each is reduced to 960 × 540 with Lanczos, joined edge to edge, without overlays or edits to originals. The renders are preserved on `agent/gallery-light-proofs-r37a` at `afbeae06`. This comparison is not an art installation.

## Pillar hall doorway and independently rotating mirrors

The doorway uses stepped, UV-mapped stone piers and a cornice around the existing moving gilt leaves. The existing far lights follow the flame positions of the two bowls. The four head sizes share one instanced face and one instanced bezel. Geometry, render recipes, omissions and isolated measurements: `reports/pillars/door-pockets-and-mirror-heads.md`. Ported from `agent/pillars-r7` at `bb66725b` and `3ebf2db2`; no reflected-bronze finish or new texture. Before/after proof strips place unchanged same-camera renders side by side, without annotation. Approved reference files are untouched.

## Gallery reflection diagnostic pictures

Status 167, Work in Progress 2915–2923: these are lossless views of renderer pixels, not new artwork or a visual grade. The original `*.rgba` members and their records remain unaltered in `proof/keyroom/round22/diag/{diag-runs-r22,late-r22}.tar.gz` at `a865b832d5d416316b86a940d5c30046e801d44e`. The ordinary runs are 128 × 72; the two late runs are 1280 × 720.

To reproduce a view, take the member bytes in order, confirm their SHA-256 against the companion `record.json`, and require exactly width × height × 4 bytes. Open as unsigned 8-bit RGBA with Pillow `Image.frombytes("RGBA", (width, height), raw)`, then save as PNG with `compress_level=4`. No flip, resizing, color change, overlay, or extra processing. Reopen the PNG and compare its RGBA bytes with the original member. Identical readbacks share a picture; differing ones are kept, including both large runs.

### Burial Chamber Gold Sheet Walls, Star Vault & Trim (`burial.gold-sheet-walls-of-the-burial-chamber`)

- Script: `pipeline/burial/build_gold_walls.py` (pure Python, zero `bpy`, deterministic two-run byte-identical SHA-256).
- `public/assets/burial/chamber/burial_side_sun_disks.glb` — side-wall winged sun disks (2,800 tris, 1 draw call).
- `public/assets/burial/chamber/burial_star_vault_cove.glb` — continuous starry barrel-vault cove (192 tris, 1 draw call).
- `public/assets/burial/chamber/burial_gold_albedo.png` — hammered gold sheet walls albedo (1024×1024, 617.5 texels/m).
- `public/assets/burial/chamber/burial_gold_normal.png` — hammered gold sheet walls normal (1024×1024, 617.5 texels/m).
- `public/assets/burial/chamber/burial_gold_orm.png` — hammered gold sheet walls ORM (1024×1024, 617.5 texels/m).
- `public/assets/burial/chamber/burial_star_albedo.png` — starry midnight-blue ceiling albedo (1024×1024, 409.6 texels/m).
- `public/assets/burial/chamber/burial_star_normal.png` — starry midnight-blue ceiling normal (1024×1024, 409.6 texels/m).
- `public/assets/burial/chamber/burial_star_orm.png` — starry midnight-blue ceiling ORM (1024×1024, 409.6 texels/m).
- `public/assets/burial/chamber/burial_trim_albedo.png` — basalt & gold-leaf trim albedo (512×256, 914.1 texels/m).
- `public/assets/burial/chamber/burial_trim_normal.png` — basalt & gold-leaf trim normal (512×256, 914.1 texels/m).
- `public/assets/burial/chamber/burial_trim_orm.png` — basalt & gold-leaf trim ORM (512×256, 914.1 texels/m).
- Loaded by `src/world/burial/chamber/loader.ts`. Marked `built` in `parts/PARTS.json` after Judge COMBINED PASS on `096369a4`.

### Burial Chamber Sarcophagus Foot Lock (`burial.lock-at-the-foot-of-the-sarcophagus`)

- Script: `pipeline/burial/build_sarcophagus_lock.py` (pure Python, zero `bpy`, deterministic two-run byte-identical SHA-256).
- `public/assets/burial/chamber/burial_sarcophagus_lock.glb` — sculpted cast-bronze escutcheon backplate, cartouche sub-plate, latch-bar flanges, four corner rivets, beveled collar & recessed keyhole barrel (720 tris, 1 draw call).
- `public/assets/burial/chamber/burial_bronze_albedo.png` — aged burnished cast-bronze albedo (512×512 RGB sRGB).
- `public/assets/burial/chamber/burial_bronze_normal.png` — aged cast-bronze normal (512×512 RGB linear Y-up).
- `public/assets/burial/chamber/burial_bronze_orm.png` — aged cast-bronze ORM (512×512 RGB linear AO/Rough/Metal).
- Loaded by `src/world/burial/chamber/loader.ts` (`BURIAL_SARCOPHAGUS_LOCK_ASSET_PATHS`). Source branch `candidate/burial-sarcophagus-lock-494g`, commit `fa748be2e38fad1e81629da7b6df089982987e5a`.
| `pipeline/sources/polyhaven/coast_sand_01/coast_sand_01_{diff,rough,disp}_1k.png` (1K Diffuse `2,025,894 B` sha256 `15e4834930b4fda7283ad1094c4f3b4e61d5fcf2c8e4036a79036d6d4166cb6f`; 1K Rough `434,618 B` sha256 `68944690fc6f3e7e7d222a6c602411490e7b23a2afca102a3dd319b4f7073736`; 1K Disp `2,274,259 B` sha256 `48d74299e526339aeb1f0748308a78963a04882e9c0e22b2d17fc247b884a9d7`; total `4,734,771 B`) | https://polyhaven.com/a/coast_sand_01 | CC0 (https://polyhaven.com/license) | None required; credited to Rob Tuytel / Poly Haven | Dec 14, 2026 |

### Burial Chamber Gilded Offering Mounds (`burial.dark-heaps-of-small-pieces-beside-the-platform`)

- Script: `pipeline/burial/build_treasure_piles.py` (pure Python, zero `bpy`, deterministic).
- `public/assets/burial/mummy/treasure_piles.glb` — flanking gilded offering mounds beside the dais platform (5,488 tris, 1 draw call, 1 material, POSITION/NORMAL/TEXCOORD_0/TANGENT).
- `public/assets/burial/mummy/treasure_piles_albedo.png` — 2048×2048 8-bit RGB PBR albedo (coins/rubble, gilded cedar chests, hammered bronze vessels, veined alabaster jars).
- `public/assets/burial/mummy/treasure_piles_normal.png` — 2048×2048 8-bit RGB tangent-space normal map.
- `public/assets/burial/mummy/treasure_piles_orm.png` — 2048×2048 8-bit RGB ORM map (R=AO, G=Roughness, B=Metalness).
- Loaded by `src/world/burial/mummyLoader.ts`; playable WebP twins regenerated via `tools/build-playable-webp.py`.

### Burial Chamber Sarcophagus Box (`burial.sarcophagus-box`)

- `public/assets/burial/chamber/burial_sarcophagus_base.glb` — Blender-built carved dark granite sarcophagus box and stepped plinth with gold relief trim (1,046 tris, 3 materials: `burial_granite`, `burial_gold`, `burial_trim`, UV1 Cycles baked firelight).
- `public/assets/burial/chamber/burial_granite_albedo.png` — dark granite sarcophagus albedo map.
- `public/assets/burial/chamber/burial_granite_normal.png` — dark granite sarcophagus normal map.
- `public/assets/burial/chamber/burial_granite_orm.png` — dark granite sarcophagus ORM map.
- `public/assets/burial/chamber/burial_light_fires.png` — Cycles 96-sample baked firelight sheet (1024×1024, UV1).
- Loaded by `src/world/burial/chamber/loader.ts` (manifest `src/world/burial/chamber/sarcophagusBaseAssetPaths.ts`); hides code stand-in `burial_sarcophagus_box`. Marked `built` in `parts/PARTS.json`.

### Burial Chamber Sarcophagus Lid (`burial.sarcophagus-lid`)

- `public/assets/burial/chamber/burial_sarcophagus_lid.glb` — Blender-built sliding carved dark granite sarcophagus lid with gold relief trim and chamfered top slab (838 tris, UV1 Cycles baked firelight, slides `+x` from rest centre `[0, -2.125, -110.25]`).
- `public/assets/burial/chamber/burial_granite_albedo.png` — dark granite sarcophagus lid albedo map.
- `public/assets/burial/chamber/burial_granite_normal.png` — dark granite sarcophagus lid normal map.
- `public/assets/burial/chamber/burial_granite_orm.png` — dark granite sarcophagus lid ORM map.
- `public/assets/burial/chamber/burial_light_fires.png` — Cycles 96-sample baked firelight sheet (1024×1024, UV1).
- Loaded by `src/world/burial/chamber/loader.ts` (manifest `src/world/burial/chamber/sarcophagusLidAssetPaths.ts`); hides code stand-in `burial_sarcophagus_lid`. Marked `built` in `parts/PARTS.json`.

### Burial Chamber Platform with Two Steps (`burial.platform-with-two-steps`)

- `public/assets/burial/chamber/burial_chamber.glb` — Blender-built Burial Chamber shell including the two-stepped sandstone dais platform supporting the sarcophagus (3,264 tris total chamber mesh, `burial_stone` material, UV1 Cycles baked firelight).
- `public/assets/burial/chamber/burial_stone_albedo.png` — weathered sandstone dais and floor albedo map.
- `public/assets/burial/chamber/burial_stone_normal.png` — weathered sandstone dais and floor normal map.
- `public/assets/burial/chamber/burial_stone_orm.png` — weathered sandstone dais and floor ORM map.
- `public/assets/burial/chamber/burial_light_fires.png` — Cycles 96-sample baked firelight sheet (1024×1024, UV1).
- Loaded by `src/world/burial/chamber/loader.ts` (manifest `src/world/burial/chamber/platformAssetPaths.ts`); hides code stand-in `burial_dais_stone`. Marked `built` in `parts/PARTS.json`.

### Burial Chamber Doorway (`burial.doorway-of-the-burial-chamber`)

- `public/assets/burial/chamber/burial_chamber.glb` — Blender-built Burial Chamber shell including the carved Egyptian sandstone doorway jambs and monolithic lintel framing the south chamber entrance (3,264 tris total chamber mesh, `burial_stone` material, UV1 Cycles baked firelight).
- `public/assets/burial/chamber/burial_stone_albedo.png` — carved sandstone doorway jambs albedo map.
- `public/assets/burial/chamber/burial_stone_normal.png` — carved sandstone doorway jambs normal map.
- `public/assets/burial/chamber/burial_stone_orm.png` — carved sandstone doorway jambs ORM map.
- `public/assets/burial/chamber/burial_light_fires.png` — Cycles 96-sample baked firelight sheet (1024×1024, UV1).
- Loaded by `src/world/burial/chamber/loader.ts` (manifest `src/world/burial/chamber/doorwayAssetPaths.ts`); hides code stand-in `burial_door_jambs`. Marked `built` in `parts/PARTS.json`.

### Burial Chamber Wrapped Body (`burial.wrapped-body`)

- `public/assets/burial/mummy/mummy.glb` — Blender-built wrapped pharaoh body lying face-up in the sarcophagus cavity (10,410 tris, 1 draw call, 1 material; MPFB v2.0.18 CC0 base mesh).
- `public/assets/burial/mummy/mummy_albedo.png` — 2048×2048 non-periodic aged linen wrappings albedo map.
- `public/assets/burial/mummy/mummy_normal.png` — 2048×2048 tangent-space linen normal map.
- `public/assets/burial/mummy/mummy_orm.png` — 2048×2048 ORM map (R=AO, G=Roughness, B=Metalness).
- `public/assets/burial/mummy/mummy_pillow_necklaces.glb` — Deterministic Python-built (`pipeline/burial/build_mummy_pillow_necklaces.py`) crumpled antique linen bolster pillow (2,992 tris) and draped lapis/turquoise/antique-gold beaded chest necklaces (5,668 tris, raycast flush onto `mummy.glb`), replacing procedural `PlaneGeometry`/`TubeGeometry`/`SphereGeometry` adornments.
- `public/assets/burial/mummy/mummy_beads_albedo.webp` — 128×128 baked 4-quadrant sRGB PBR albedo atlas (cord, lapis lazuli, turquoise, antique gold).
- `public/assets/burial/mummy/mummy_beads_orm.webp` — 128×128 baked 4-quadrant linear ORM atlas (R=AO, G=Roughness, B=Metalness).
- Loaded by `src/world/burial/mummyLoader.ts` (`BURIAL_PROP_URLS.mummy`, `BURIAL_MUMMY_PILLOW_NECKLACES_URLS`); hides code stand-in `burial_wrapped_body`. Marked `built` in `parts/PARTS.json`.

### Burial Chamber Four Tall Stands (`burial.tall-stands`)

- `public/assets/burial/chamber/burial_chamber.glb` — Blender-built Burial Chamber shell including the four tall bronze brazier stands flanking the sarcophagus platform (3,264 tris total chamber mesh, `burial_bronze` material, UV1 Cycles baked firelight).
- `public/assets/burial/chamber/burial_bronze_albedo.png` — aged burnished cast-bronze albedo map.
- `public/assets/burial/chamber/burial_bronze_normal.png` — aged cast-bronze normal map.
- `public/assets/burial/chamber/burial_bronze_orm.png` — aged cast-bronze ORM map.
- `public/assets/burial/chamber/burial_light_fires.png` — Cycles 96-sample baked firelight sheet (1024×1024, UV1).
- Loaded by `src/world/burial/chamber/loader.ts` (manifest `src/world/burial/chamber/tallStandsAssetPaths.ts`); hides code stand-in `burial_braziers_iron`. Marked `built` in `parts/PARTS.json`.

### Burial Chamber Treasure Chests (`treasury.chests` — Burial Chamber)

- `public/assets/burial/chamber/burial_chests.glb` — 8 tiered dark-wood treasure chests with arched domed lids along the left and right Burial Chamber walls (`pipeline/burial/build_chests.py`, 416 tris, 1 draw call).
- `public/assets/burial/chamber/burial_chests_albedo.webp` — aged cedar plank albedo texture (256×256 RGB WebP).
- Loaded by `src/world/burial/chamber/chestsAsset.ts` and wired into `chamberReady` in `src/world/burial/index.ts`.

### Dig Camp 15-Part GLB + WebP PBR Stack (`camp.*`, Ruling 505d(4))

All 60 files below were built on `candidate/camp-stack-496` (`127b1f565867684d175c071b37cbbdadb62b3a38`, Judge look pass on record Dec 15 2026, joined in `415f4a25d30f0822e9a139898abbf1fe6aa7022a`), loaded by `src/world/camp/loader.ts` (manifest `src/world/camp/assetManifest.ts`), and registered `built` in `parts/PARTS.json`:

- **camp.canvas-ridge-tent** (109138 B): `public/assets/camp/camp_canvas_tent.glb`, `public/assets/camp/camp_canvas_tent_albedo.webp`, `public/assets/camp/camp_canvas_tent_normal.webp`, `public/assets/camp/camp_canvas_tent_orm.webp`.
- **camp.open-crate-lined-with-straw** (78990 B): `public/assets/camp/camp_open_crate.glb`, `public/assets/camp/camp_open_crate_albedo.webp`, `public/assets/camp/camp_open_crate_normal.webp`, `public/assets/camp/camp_open_crate_orm.webp`.
- **camp.folding-trestle-map-table** (29054 B): `public/assets/camp/camp_map_table.glb`, `public/assets/camp/camp_map_table_albedo.webp`, `public/assets/camp/camp_map_table_normal.webp`, `public/assets/camp/camp_map_table_orm.webp`.
- **camp.map-laid-flat-on-the-table** (35700 B): `public/assets/camp/camp_flat_map.glb`, `public/assets/camp/camp_flat_map_albedo.webp`, `public/assets/camp/camp_flat_map_normal.webp`, `public/assets/camp/camp_flat_map_orm.webp`.
- **camp.oil-lamp-on-the-table** (42682 B): `public/assets/camp/camp_oil_lamp.glb`, `public/assets/camp/camp_oil_lamp_albedo.webp`, `public/assets/camp/camp_oil_lamp_normal.webp`, `public/assets/camp/camp_oil_lamp_orm.webp`.
- **camp.shovel** (22398 B): `public/assets/camp/camp_shovel.glb`, `public/assets/camp/camp_shovel_albedo.webp`, `public/assets/camp/camp_shovel_normal.webp`, `public/assets/camp/camp_shovel_orm.webp`.
- **camp.small-barrel-or-box-in-the-tent-mouth** (28916 B): `public/assets/camp/camp_tent_barrel.glb`, `public/assets/camp/camp_tent_barrel_albedo.webp`, `public/assets/camp/camp_tent_barrel_normal.webp`, `public/assets/camp/camp_tent_barrel_orm.webp`.
- **camp.closed-camp-crates** (115958 B): `public/assets/camp/camp_closed_crates.glb`, `public/assets/camp/camp_closed_crates_albedo.webp`, `public/assets/camp/camp_closed_crates_normal.webp`, `public/assets/camp/camp_closed_crates_orm.webp`.
- **camp.rolled-maps** (30492 B): `public/assets/camp/camp_rolled_maps.glb`, `public/assets/camp/camp_rolled_maps_albedo.webp`, `public/assets/camp/camp_rolled_maps_normal.webp`, `public/assets/camp/camp_rolled_maps_orm.webp`.
- **camp.stones-holding-the-map-down** (21560 B): `public/assets/camp/camp_map_stones.glb`, `public/assets/camp/camp_map_stones_albedo.webp`, `public/assets/camp/camp_map_stones_normal.webp`, `public/assets/camp/camp_map_stones_orm.webp`.
- **camp.metal-cans** (38246 B): `public/assets/camp/camp_metal_cans.glb`, `public/assets/camp/camp_metal_cans_albedo.webp`, `public/assets/camp/camp_metal_cans_normal.webp`, `public/assets/camp/camp_metal_cans_orm.webp`.
- **camp.red-rock-cliffs** (127598 B): `public/assets/camp/camp_red_rock_cliffs.glb`, `public/assets/camp/camp_red_rock_cliffs_albedo.webp`, `public/assets/camp/camp_red_rock_cliffs_normal.webp`, `public/assets/camp/camp_red_rock_cliffs_orm.webp`.
- **camp.dunes-and-sand-ground** (108972 B): `public/assets/camp/camp_sand_dunes.glb`, `public/assets/camp/camp_sand_dunes_albedo.webp`, `public/assets/camp/camp_sand_dunes_normal.webp`, `public/assets/camp/camp_sand_dunes_orm.webp`, `public/assets/camp/camp_desert_pebbles.glb`, `public/assets/camp/camp_desert_pebbles_albedo.webp`, `public/assets/camp/camp_desert_pebbles_normal.webp`, `public/assets/camp/camp_desert_pebbles_orm.webp`.
- **camp.the-rayed-sun-shape-on-smaller-things** (10396 B): `public/assets/camp/camp_sun_shape.glb`, `public/assets/camp/camp_sun_shape_albedo.webp`, `public/assets/camp/camp_sun_shape_normal.webp`, `public/assets/camp/camp_sun_shape_orm.webp`.
- **camp.ground-shadows** (38586 B): `public/assets/camp/camp_ground_shadows.png`, `public/assets/camp/camp_ground_shadows_playable.webp`.
- **camp.desert-haze-wisps** (43170 B): `public/assets/camp/camp_desert_haze.png`, `public/assets/camp/camp_desert_haze_playable.webp` (baked via `pipeline/camp/bake_desert_haze.py`, Ruling 507e(2b) #2).

### Burial Chamber Dried Flower Garlands (`burial.dried-flower-garlands`)

- `public/assets/burial/garlands/dried_flower_garlands.glb` — Standalone pure-Python built (`pipeline/burial/build_dried_flower_garlands.py`, zero `bpy`) two continuous woven dried lotus and persea-leaf funerary garlands hugging the wrapped mummy and linen bolster inside the sarcophagus (7,680 tris, 1 draw call, 1 material).
- `public/assets/burial/garlands/dried_flower_garlands_albedo.png` — 1024×1024 dried botanical atlas albedo map (outer parchment/ochre lotus petals, inner sepia/dried-rose petals, persea leaf bracts, woody calyx buds).
- `public/assets/burial/garlands/dried_flower_garlands_normal.png` — 1024×1024 tangent-space Y-up botanical vein and scale normal map.
- `public/assets/burial/garlands/dried_flower_garlands_orm.png` — 1024×1024 ORM map (R=AO, G=Roughness, B=Metalness).
- Loaded by `src/world/burial/garlandsLoader.ts` (`BURIAL_GARLANDS_URLS`), replacing the code-drawn procedural garlands in `mummyLoader.ts` and hiding code stand-in `burial_body_garlands`. Marked `built` in `parts/PARTS.json`.

### Blade Bridge Chasm Shell (`bridge.shaft`)

- `public/assets/bridge_keyroom/bridge.glb` — Blender-built Blade Bridge chasm shell (`bk_bridge_shell_1`, `bk_bridge_shell_2`: walls, ledges, far wall with doorway, ceiling), authored in-repo (`c312e3ef0b6520d1c20a001759796a4aad6cfff4`).
- `public/assets/bridge_keyroom/blocks_albedo.png` — 2048×2048 baked sandstone block masonry albedo map.
- `public/assets/bridge_keyroom/blocks_normal.png` — 2048×2048 baked sandstone block masonry normal map.
- `public/assets/bridge_keyroom/blocks_orm.png` — 2048×2048 baked sandstone block masonry ORM map.
- `public/assets/bridge_keyroom/slab_albedo.png` — 2048×2048 baked dressed sandstone slab albedo map.
- `public/assets/bridge_keyroom/slab_normal.png` — 2048×2048 baked dressed sandstone slab normal map.
- `public/assets/bridge_keyroom/slab_orm.png` — 2048×2048 baked dressed sandstone slab ORM map.
- Loaded by `src/world/bridge/index.ts` via `src/world/bridge_keyroom/loader.ts` (manifest `src/world/bridge/assetManifest.ts`); hides code stand-ins `bridge_chasm_walls`, `bridge_ledges_stone`, `bridge_far_wall_stone`, `bridge_ceiling_stone`. Marked `built` in `parts/PARTS.json`.

### Blade Bridge Ledges (`bridge.ledges-at-the-two-ends-of-the-bridge`, Ruling 530a)

- Uses the Blender-built near and far ledges inside `bk_bridge_shell` in `public/assets/bridge_keyroom/bridge.glb` (authored by `pipeline/blender/bridge_keyroom/build_bridge_keyroom.py` on `agent/bridge-keyroom-blender`, committed `c312e3ef0b6520d1c20a001759796a4aad6cfff4`) with `public/assets/bridge_keyroom/blocks_{albedo,normal,orm}.png` and `public/assets/bridge_keyroom/slab_{albedo,normal,orm}.png`.
- Loaded by `src/world/bridge/index.ts` via `src/world/bridge_keyroom/loader.ts` (manifest `src/world/bridge/assetManifest.ts`); hides code stand-in `bridge_ledges_stone` across day and escape states at both rough and film tiers (if `bridge.glb` fails to load, the procedural code-drawn `bridge_ledges_stone` fallback remains visible). Marked `built` in `parts/PARTS.json`.

### Blade Bridge Stone Slabs (`bridge.stone-bridge-of-about-5-slabs`, Ruling 510h)

- `public/assets/bridge_keyroom/bridge_slabs.glb` — 5 sculpted rough-hewn limestone bridge deck slabs (`bridge_deck_plank_0`..`bridge_deck_plank_4`, 920 tris total, 1.60 m width with 1.12 m worn central paving + 2×0.24 m weathered shoulders and recessed underside keel rib).
- `public/assets/bridge_keyroom/bridge_slabs_albedo.webp` — 512×512 weathered limestone albedo map.
- `public/assets/bridge_keyroom/bridge_slabs_roughness.webp` — 512×512 weathered limestone roughness map.
- `public/assets/bridge_keyroom/bridge_slabs_bump.webp` — 512×512 weathered limestone relief and fissure bump map.
- Loaded by `src/world/bridge/slabsLoader.ts` (deferred inside `buildBridgeUnit` under the `bridge_keyroom` load group behind the tomb door; 0 B in first download) and registered `built` in `parts/PARTS.json`.

### Blade Bridge Half-Moon Bronze Blades (`bridge.half-moon-bronze-blades`, Ruling 510h)

- **bridge.half-moon-bronze-blades** (173876 B, deferred `bridge_keyroom/` load group, 0 B first download): `public/assets/bridge_keyroom/bridge_blade.glb` (123888 B, 1136 tris, shared across all 4 pendulum blades), `public/assets/bridge_keyroom/bridge_blade_albedo.webp` (15128 B), `public/assets/bridge_keyroom/bridge_blade_roughness.webp` (11178 B), `public/assets/bridge_keyroom/bridge_blade_bump.webp` (23682 B). Loaded by `src/world/bridge/bladesLoader.ts` using standard `THREE.MeshStandardMaterial` (0 new shader programs).

### Iron Wall, Stake, and Standing Torch Holders (`ramp.iron-wall-holders-for-the-walker-s-own-torch`, Ruling 509b)

Owned and maintained by Hands under Ruling 509b (part id unchanged). Generated deterministically by `pipeline/hands/build_torch_holders.py`, loaded by `src/hands/torchHolderLoader.ts` (manifest `src/hands/assetManifest.ts`), and registered `built` in `parts/PARTS.json`:

- `public/assets/hands/torch_holder_standing.glb` — sculpted hand-forged standing tripod iron torch cresset beside the Burial Chamber sarcophagus (`holder_sarcophagus`, 5,606 tris).
- `public/assets/hands/torch_holder_wall.glb` — sculpted hand-forged wall-mounted iron torch sconce with riveted escutcheon backplate, scroll brace, and catch cup (1,834 tris).
- `public/assets/hands/torch_holder_stake.glb` — sculpted driven forged-iron sand stake holder at the Tomb Front door seal (888 tris).
- `public/assets/hands/holder_iron_albedo.webp` — 512×512 tileable hammered wrought-iron albedo map with forge-scale patina and subtle crevice oxide.
- `public/assets/hands/holder_iron_normal.webp` — 512×512 tangent-space hammered peen-dimple normal map.
- `public/assets/hands/holder_iron_orm.webp` — 512×512 ORM map (R=AO, G=Roughness, B=Metalness).

- **hands.in-the-hand-key** (1551192 B; 62844 B added WebP maps): `public/assets/mechanisms/tomb_key.glb`, `public/assets/mechanisms/tomb_key_albedo.webp`, `public/assets/mechanisms/tomb_key_normal.webp`, `public/assets/mechanisms/tomb_key_orm.webp`.

### Hero Giant Scorpion (`scorpion.*`, Ruling 511b #3)

- **scorpion.giant-scorpion** (3552383 B): `public/assets/creatures/scorpion/scorpion.glb`, `public/assets/creatures/scorpion/scorpion_albedo.png`, `public/assets/creatures/scorpion/scorpion_normal.png`, `public/assets/creatures/scorpion/scorpion_orm.png` (loaded by `src/creatures/scorpionLoader.ts`, manifest `public/assets/creatures/scorpion/manifest.json`, commit `bf29449609c4e67851b0d1e6d4a4b2780469990b`).
- **scorpion.giant-scorpion-dust-fx** (52497 B): `public/assets/creatures/scorpion/scorpion_dust_atlas.png` (256×128 RGBA 2-tile contact-shadow & displaced sand-collar dust atlas built deterministically by `pipeline/rstop1/build_scorpion_dust_sprite.py`, loaded by `src/creatures/scorpionLoader.ts`, manifest `public/assets/creatures/scorpion/manifest.json`, Ruling 531e).

### Key Room Built Architectural Assets (`keyroom.spiked-ceiling-slab`, `keyroom.ceiling-spikes`, `keyroom.plain-stone-slab-doors-of-the-key-room`)

- `public/assets/bridge_keyroom/keyroom.glb` — Blender-built Key Room architectural and trap meshes (`bk_keyroom_slab`, `bk_keyroom_spike`, `bk_keyroom_doorframes`, `bk_keyroom_door_entry`, `bk_keyroom_door_exit`), authored in-repo (`4af42c4a6350f654726c3d850a600d496bc928df`).
- `public/assets/bridge_keyroom/metal_albedo.png` — 2048×2048 baked bronze spike metal albedo map.
- `public/assets/bridge_keyroom/metal_normal.png` — 2048×2048 baked bronze spike metal normal map.
- `public/assets/bridge_keyroom/metal_orm.png` — 2048×2048 baked bronze spike metal ORM map.
- Uses the already-listed `public/assets/bridge_keyroom/blocks_albedo.png`, `public/assets/bridge_keyroom/blocks_normal.png`, `public/assets/bridge_keyroom/blocks_orm.png`, `public/assets/bridge_keyroom/slab_albedo.png`, `public/assets/bridge_keyroom/slab_normal.png`, `public/assets/bridge_keyroom/slab_orm.png` maps.
- Loaded by `src/world/keyroom/index.ts` via `src/world/bridge_keyroom/loader.ts` (manifest `src/world/keyroom/assetManifest.ts`). Marked `built` in `parts/PARTS.json` (metadata-only flip, zero pixel change, Ruling 511f Item 4).

### Entry Ramp Built Architecture (`ramp.painted-side-walls-of-the-ramp`, `ramp.painted-standing-figures-on-the-ramp-walls`, `ramp.rayed-sun-discs-at-wall-or-door-size`, `ramp.scorpion-shapes-that-are-not-alive`, `ramp.stone-floor-slabs`, Ruling 513c)

Authored in-repo (`0d055755336d9f24ac39af2342bf7cf8b5939612`, manifest refreshed `84b3a660cc0905ee1014192e18e4e090f34b5e63`), loaded by `src/world/ramp/loader.ts` (manifest `src/world/ramp/assetManifest.ts`), and registered `built` in `parts/PARTS.json` (metadata-only flip, zero pixel change):

- `public/assets/ramp/ramp.glb` — Blender-built Entry Ramp architectural shell (`ramp_arch_1` flagstone floor slabs, `ramp_arch_2` painted side walls with standing figures, rayed sun discs, and painted scorpions, `ramp_arch_3` ceiling, `ramp_arch_4` sand drift).
- `public/assets/ramp/maps/wall_albedo.jpg` — baked painted sandstone side-wall fresco albedo map (standing figures, rayed sun discs, scorpions, hieroglyph frieze).
- `public/assets/ramp/maps/wall_normal.jpg` — baked painted sandstone side-wall tangent-space normal map.
- `public/assets/ramp/maps/floor_albedo.jpg` — baked Entry Ramp limestone flagstone floor albedo map.
- `public/assets/ramp/maps/floor_normal.jpg` — baked Entry Ramp limestone flagstone floor tangent-space normal map.
- `public/assets/ramp/lightmaps/pack_0.png` — Cycles baked Entry Ramp lightmap atlas 0.
- `public/assets/ramp/lightmaps/pack_1.png` — Cycles baked Entry Ramp lightmap atlas 1.

### Entry Ramp Built Ceiling (`ramp.flat-stone-ceiling-of-the-ramp`, Ruling 534b/534e)

Authored in-repo (`0d055755336d9f24ac39af2342bf7cf8b5939612`, manifest refreshed `84b3a660cc0905ee1014192e18e4e090f34b5e63`), loaded by `src/world/ramp/loader.ts` (manifest `src/world/ramp/assetManifest.ts`), mapped in `src/parts/register.ts` (`ramp_arch_3`), and registered `built` in `parts/PARTS.json` (metadata-only flip, zero new hosted assets, zero pixel change):

- `public/assets/ramp/ramp.glb` — Blender-built Entry Ramp architectural shell (`ramp_arch_3` flat stone ceiling slabs; hides code stand-in `ramp_ceiling_corbelled`).
- `public/assets/ramp/maps/ceiling_albedo.jpg` — baked Entry Ramp flat stone ceiling slab albedo map (`54,171 B`).
- `public/assets/ramp/maps/ceiling_normal.jpg` — baked Entry Ramp flat stone ceiling slab tangent-space normal map (`102,865 B`).
- `public/assets/ramp/lightmaps/pack_0.png`, `public/assets/ramp/lightmaps/pack_1.png` — Cycles baked Entry Ramp lightmap atlases.
### Treasury (Area 4a) built assets

- **treasury.carved-wall-of-about-6-panels-stars-a-sun-disc-s** (9469189 B): `public/assets/pillars_treasury/treasury.glb`, `public/assets/pillars_treasury/treasury_albedo.png`, `public/assets/pillars_treasury/treasury_normal.png`, `public/assets/pillars_treasury/treasury_orm.png`, `public/assets/pillars_treasury/treasury_rough_albedo.png`, `public/assets/pillars_treasury/treasury_rough_normal.png`, `public/assets/pillars_treasury/treasury_rough_orm.png`.
- **treasury.spoked-wheel** (119772 B): `public/assets/treasury/spoked_wheel.glb`, `public/assets/treasury/spoked_wheel_albedo.png`, `public/assets/treasury/spoked_wheel_normal.png`, `public/assets/treasury/spoked_wheel_orm.png`.
- **treasury.rough-rock-ceiling-of-the-treasury** (9469189 B): `public/assets/pillars_treasury/treasury.glb`, `public/assets/pillars_treasury/treasury_albedo.png`, `public/assets/pillars_treasury/treasury_normal.png`, `public/assets/pillars_treasury/treasury_orm.png`, `public/assets/pillars_treasury/treasury_rough_albedo.png`, `public/assets/pillars_treasury/treasury_rough_normal.png`, `public/assets/pillars_treasury/treasury_rough_orm.png`.
- **treasury.chests** (244901 B): `public/assets/treasury/hero_chest.glb`, `public/assets/treasury/hero_chest_albedo.png`, `public/assets/treasury/hero_chest_normal.png`, `public/assets/treasury/hero_chest_orm.png`.
- **treasury.clay-jars-and-vases** (642644 B): `public/assets/treasury/clay_jars.glb`, `public/assets/treasury/clay_jars_albedo.png`, `public/assets/treasury/clay_jars_normal.png`, `public/assets/treasury/clay_jars_orm.png`.
- **treasury.gold-bowls-and-vessels** (195881 B): `public/assets/treasury/bronze_artifacts.glb`, `public/assets/treasury/bronze_artifacts_albedo.png`, `public/assets/treasury/bronze_artifacts_normal.png`, `public/assets/treasury/bronze_artifacts_orm.png`, `public/assets/treasury/scorpion_jewel.glb`, `public/assets/treasury/scorpion_jewel_albedo.png`, `public/assets/treasury/scorpion_jewel_normal.png`, `public/assets/treasury/scorpion_jewel_orm.png`.
- **treasury.bangles-and-strings-of-beads** (137695 B): `public/assets/treasury/bangles_beads.glb`, `public/assets/treasury/bangles_beads_albedo.png`, `public/assets/treasury/bangles_beads_normal.png`, `public/assets/treasury/bangles_beads_orm.png`.
- **treasury.coins** (107016 B): `public/assets/treasury/coins.glb`, `public/assets/treasury/coins_albedo.png`, `public/assets/treasury/coins_normal.png`, `public/assets/treasury/coins_orm.png`.
- **treasury.small-scorpions** (93316 B): `public/assets/treasury/small_scorpion.glb`, `public/assets/treasury/small_scorpion_albedo.png`, `public/assets/treasury/small_scorpion_normal.png`, `public/assets/treasury/small_scorpion_orm.png`.
- **treasury.scarabs** (73565 B): `public/assets/treasury/scarab.glb`, `public/assets/treasury/scarab_albedo.png`, `public/assets/treasury/scarab_normal.png`, `public/assets/treasury/scarab_orm.png`.
- **treasury.cobwebs** (76462 B; Ruling 512m #4 / 533b 2b): `public/assets/treasury/cobwebs.glb` (22,448 B, 576 tris, 9 sculpted 3D sagging catenary cobweb drapes with baked `COLOR_0` torchlight tint generated deterministically by `pipeline/treasury/build_cobwebs.py`), `public/assets/treasury/cobwebs_albedo.png` (53,507 B, 384×384 RGBA gossamer filament texture), `public/assets/treasury/cobwebs_normal.png` (253 B, 128×128 flat normal map), `public/assets/treasury/cobwebs_orm.png` (254 B, 128×128 flat ORM map); loaded by `src/world/treasury/cobwebsAsset.ts` via `THREE.MeshBasicMaterial` (zero new shader programs, 0 B first download), replacing code stand-in `treasury_cobwebs`.
- **treasury.wall-dust-veil** (17372 B; Ruling 509g / 534f(1)): `public/assets/treasury/wall_dust_veil.glb` (2,788 B, 64-tri gently contoured 4.70 m × 1.94 m dust veil mesh generated deterministically by `pipeline/blender/treasury/build_wall_dust_veil.py`), `public/assets/treasury/wall_dust_veil_albedo.png` (14,077 B, 256×128 RGBA dusty limestone veil map), `public/assets/treasury/wall_dust_veil_normal.png` (253 B), `public/assets/treasury/wall_dust_veil_orm.png` (254 B); loaded by `src/world/treasury/wallDustVeilAsset.ts` (zero new shader programs, 0 B first download), replacing code stand-in `treasury_wall_dust_veil` while preserving SP8 brush-clearing visibility.
- **treasury.amphora-dust-drifts** (37180 B; Ruling 538as item 2): `public/assets/treasury/amphora_dust_drifts.glb` (19,000 B, 672-tri sculpted 3-collar asymmetric dust-drift mesh with baked micro-ripples and soft perimeter skirts generated deterministically by `pipeline/blender/treasury/build_amphora_dust_drifts.py`), `public/assets/treasury/amphora_dust_drifts_albedo.png` (3,956 B, 128×128 RGB dusty limestone sand drift albedo), `public/assets/treasury/amphora_dust_drifts_normal.png` (8,510 B, 128×128 RGB tangent-space ripple & grain normal map), `public/assets/treasury/amphora_dust_drifts_orm.png` (5,714 B, 128×128 RGB AO/roughness/metallic map); loaded by `src/world/treasury/amphoraDustDriftsAsset.ts` (zero new shader programs, 0 B first download), replacing code-built `LatheGeometry` + untextured `jarDustDrift` stand-in `treasury_amphora_dust_drifts`.

### Carried Solid Gold Burial Mask (`hands.in-the-hand-gold-burial-mask`, Ruling 512d)

- `public/assets/burial/mask/mask.glb` — 18,338-triangle sculpted solid-gold funerary mask GLB (MPFB v2.0.18 CC0 base mesh + `pipeline/blender/mask/build_mask.py`, 646,420 B, 1 draw call).
- `public/assets/burial/mask/mask_albedo.png` — 2048×2048 baked hammered gold, lapis, turquoise, and carnelian albedo map (3,849,648 B; playable WebP built by `tools/build-playable-webp.py`).
- `public/assets/burial/mask/mask_normal.png` — 2048×2048 baked tangent-space normal map (2,650,190 B; playable WebP built by `tools/build-playable-webp.py`).
- `public/assets/burial/mask/mask_orm.png` — 2048×2048 baked ORM map (2,208,253 B; playable WebP built by `tools/build-playable-webp.py`).
- Loaded lazily in the browser on first render of the carried mask (and eagerly in capture mode) via `src/hands/heroLoader.ts` (`HERO_TOOL_SPECS` `id: 'mask'`, `ensureHeroToolUpgradedInBrowser`, manifest `src/hands/assetManifest.ts`; 0 B in first download behind the tomb door) and registered `built` in `parts/PARTS.json`.

### Entry Ramp Corner Cobwebs (`ramp.cobwebs`, Ruling 513c C1)

- `public/assets/ramp/cobwebs.glb` — 8,700 B deterministic quantized (`KHR_mesh_quantization`) curved 3D corner-draped cobweb mesh (`ramp_corner_cobwebs_merged`, 416 tris, 1 draw call) generated by `pipeline/ramp/build_cobwebs.py` for the four upper wall-to-ceiling corbel corners of Area 3.
- Reuses the already-hosted `public/assets/pillars_treasury/hall_cobweb_albedo.png` (256×256 RGBA corner-anchored cobweb texture, `+0 B` new maps) with a standard `THREE.MeshBasicMaterial` (removing the custom `ShaderMaterial`, `-1` shader program).
- Loaded in parallel by `src/world/ramp/loader.ts` (deferred inside `ramp_corridors`; `0 B` first download) and registered `built` in `parts/PARTS.json`.

### Entry Ramp Atmospheric Depth Haze, Brazier Smoke Wisps & Wall Torch Soot Plumes (`ramp.depth-haze`, Ruling 538ai(a)/(f))

- `public/assets/ramp/ramp_depth_haze.glb` (4,044 B, 56 verts, 28 tris, 1 draw call, SHA-256 `72dd6613c1a8fa6bd1cbc4284a5aba89ad8a1d46fc8e6f6a51e8cf5ca1b3876a`) — deterministic built merged mesh (`ramp_depth_haze_merged`) with linear `COLOR_0` RGBA vertex colors generated by `pipeline/ramp/build_depth_haze.py` (2-run byte-identical).
- `public/assets/ramp/ramp_depth_haze.webp` (11,836 B, 256×128 RGBA lossless WebP, SHA-256 `5bf2e2ccdf6c742a631e2b30b21dfec0228c294bd48b48cae4aa575680f86bb2`) — deterministic 2-panel atlas (left `u=0.01..0.49` far-corridor atmospheric depth haze, right `u=0.51..0.99` rising brazier smoke wisp & wall-torch soot plume).
- Loaded in parallel by `src/world/ramp/loader.ts` (`mountRampDepthHaze`, deferred inside `ramp_corridors`; `0 B` first download; `0` new shader programs), replacing code-drawn `createRampDepthHaze()` stand-in, and registered `built` in `parts/PARTS.json`.

### Hands Canvas Satchel (`hands.canvas-satchel`, Ruling 512d)

- `public/assets/hands/canvas_satchel.glb` (46,680 B, 1,236 verts, 984 tris, 1 draw call, SHA-256 `331a92c8a9b59f2b1eafb65e34da576397051f6bb6809fedadb89127e8c93af6`) — Weathered khaki expedition duck-canvas satchel with saddle-leather flap trim, twin vertical closure straps, antique brass buckles, side D-rings, and canvas shoulder strap (deterministic GLB 2.0, byte-for-byte identical across 2 runs).
- `public/assets/hands/canvas_satchel_albedo.webp` (11,476 B, 512x512 sRGB) — Woven canvas, oiled leather trim, and antique brass albedo map.
- `public/assets/hands/canvas_satchel_normal.webp` (69,628 B, 512x512) — Tangent-space normal map.
- `public/assets/hands/canvas_satchel_orm.webp` (10,872 B, 512x512) — AO/Roughness/Metallic map (zero emissive).
- Wired via on-demand loader `src/hands/satchelLoader.ts` (`loadCanvasSatchelAsset`) and `src/hands/assetManifest.ts` (`HANDS_BUILT_ASSETS['hands.canvas-satchel']`). Marked `built` in `parts/PARTS.json` (Ruling 512d; zero edits to `src/scenes/blockout.ts`, `+0 B` first download).


### Dig Camp Sunset Sunbeams (`camp.sunset-sunbeams`, Ruling 528c)

Authored in-repo via pure-Python generator (`pipeline/camp/bake_sunset_sunbeam.py`, zero `bpy`), loaded by `src/world/camp/materials.ts` (manifest `src/world/camp/assetManifest.ts`), and registered `built` in `parts/PARTS.json`:

- `public/assets/camp/camp_sunset_sunbeam.webp` — 256×128 baked RGBA sunset solar bloom + feathered diagonal crepuscular sunbeams map.

- **treasury.small-gold-statue-with-a-rayed-crown-toppled-aga** (1766426 B): `public/assets/pillars_treasury/treasury_fallen_figure.glb`, `public/assets/pillars_treasury/treasury_fallen_figure_rough.glb`, `public/assets/treasury/fallen_figure_albedo.png`, `public/assets/treasury/fallen_figure_roughness.png`, `public/assets/treasury/fallen_figure_bump.png`.

### Carried Archaeological Soft-Bristle Brush (`hands.in-the-hand-brush`, Ruling 512d)

- `public/assets/props/brush.glb` — 1,368-triangle sculpted archaeological soft-bristle brush GLB (Blender `pipeline/blender/props/build_props.py`, 46,912 B, 1 draw call).
- `public/assets/props/brush_albedo.png` — 1024×1024 baked wood-handle, brass-ferrule, and bristle albedo map (386,761 B; playable WebP built by `tools/build-playable-webp.py`).
- `public/assets/props/brush_normal.png` — 1024×1024 baked tangent-space normal map (652,786 B; playable WebP built by `tools/build-playable-webp.py`).
- `public/assets/props/brush_orm.png` — 1024×1024 baked ORM map (464,616 B; playable WebP built by `tools/build-playable-webp.py`).
- Loaded in the browser via `src/hands/heroLoader.ts` (`HERO_TOOL_SPECS` `id: 'brush'`, `camp_extras` deferred group in live mode and eagerly in capture mode; manifest `src/hands/assetManifest.ts`) and registered `built` in `parts/PARTS.json`.


### Blade Bridge Far Gilded Doorway, Sun Disc, and Flanking Pillars (`bridge.far-door-of-the-bridge-room-gilded-frame-and-two`, Ruling 513i)

- `public/assets/bridge_keyroom/bridge_far_door_gilded.glb` — crafted hammered antique gold doorway surround, flared Egyptian cavetto cornice, domed sun disc with 18 wavy rays, and two 10-sided flanking gilded lotus columns (712 tris, <= 892 stand-in count).
- `public/assets/bridge_keyroom/bridge_far_door_gilded_albedo.webp` — 512×512 3-zone burnished Egyptian antique amber-gold architectural relief albedo map (sun disc & rays, fluted jambs/lintel/cornice, flanking gilded columns).
- `public/assets/bridge_keyroom/bridge_far_door_gilded_roughness.webp` — 512×512 burnished antique gold roughness map (gleaming 0.16–0.32 metallic crests, 0.65–0.78 antique bronze crevices).
- `public/assets/bridge_keyroom/bridge_far_door_gilded_bump.webp` — 512×512 architectural fluting, sun-disc bezel, and hammered planishing bump map.
- Loaded by `src/world/bridge/index.ts` via `src/world/bridge/farDoorGildedLoader.ts` in the deferred `bridge_keyroom` group (0 B in first download, plain `THREE.MeshStandardMaterial`, 0 new shader programs).

- **keyroom.ceiling-cavity** (26004 B): `public/assets/keyroom/ceiling_cavity.glb` (paired with existing `public/assets/bridge_keyroom/blocks_albedo.png`).

### Explorer Sleeve & Stitched Cuff-Hem Maps (`hands.walker-hands`, Ruling 507f/535g)

- `public/assets/hands/sleeve_albedo.webp` (4,248 B), `public/assets/hands/sleeve_normal.webp` (4,698 B), `public/assets/hands/sleeve_roughness.webp` (550 B) — baked 256×256 woven khaki-linen expedition shirt sleeve PBR maps (`pipeline/hands/bake_sleeve_maps.py`).
- `public/assets/hands/cuff_hem_albedo.webp` (1,736 B), `public/assets/hands/cuff_hem_normal.webp` (3,780 B) — baked 128×128 rolled cuff hem & double-stitch PBR maps (`pipeline/hands/bake_sleeve_maps.py`).
- Loaded via `TextureLoader` in `src/hands/loader.ts` (`HANDS_SLEEVE_MAP_URLS`, replacing code-drawn `DataTexture` generators on `explorer_cuff_canvas_pbr` and `explorer_cuff_leather_pbr`) and registered under `HANDS_BUILT_ASSETS['hands.walker-hands']` (`15,012 B` total).

### Gallery Hall (Area 7) ceiling crack opening built assets (`gallery.the-long-crack-in-the-gallery-ceiling-with-its-s`, Ruling 534i)

- **gallery.the-long-crack-in-the-gallery-ceiling-with-its-s** (203549 B added): `public/assets/gallery/air/ceiling_opening.glb` (199292 B, 6 meshes: `gallery_ceiling_opening_stone`, `gallery_ceiling_opening_lip`, `gallery_sand_mound`, `gallery_sand_mound_core`, `gallery_ceiling_opening_sand`, `gallery_sand_mound_dust`), `public/assets/gallery/air/maps/ceiling_opening_grain.png` (4257 B, 64x64 RGB), built deterministically by `pipeline/gallery/build_ceiling_crack_opening.py` (license: project original).

### Entry Ramp Tripod Brazier, Embers, and Made Flame Tongue (`ramp.braziers-and-fire-bowls`, Ruling 513d)

Generated deterministically by `pipeline/ramp/bake_ramp_brazier.py` (original project artwork, two-run SHA-256 identical; `206,530 B` total, deferred with Area 3 Entry Ramp -> `0 B` first download), loaded by `src/world/ramp/brazierLoader.ts` with plain `THREE.MeshStandardMaterial` (0 new shader programs; replaces `'ramp.brazier.v13'`) and reusing the shared hosted flame maps under `public/assets/shared/flame/`:

- `public/assets/ramp/ramp_brazier.glb` (`115,032 B`) — sculpted hammered antique bronze tripod brazier (`ramp_brazier_body`) and glowing charcoal/ember bed (`ramp_brazier_embers`).
- `public/assets/ramp/ramp_brazier_flame.glb` (`14,540 B`) — sculpted 3-lobe fluted flame tongue mesh (`ramp_brazier_flame_tongue`).
- `public/assets/ramp/ramp_brazier_albedo.webp` (`11,882 B`) — 512×512 hammered antique bronze, forged-iron tripod, sand-dusted scroll feet, and charcoal albedo map.
- `public/assets/ramp/ramp_brazier_normal.webp` (`36,780 B`) — 512×512 hammered bronze dimple, forged iron, and craggy charcoal tangent-space normal map.
- `public/assets/ramp/ramp_brazier_roughness.webp` (`9,454 B`) — 512×512 PBR roughness map.
- `public/assets/ramp/ramp_brazier_emissive.webp` (`18,842 B`) — 512×512 warm rim fire-bounce and incandescent ember fissure emissive map.

### Blade Bridge Stone Oil Basin, Wall Gutter & Ember Beds (`bridge.oil-basin-and-gutter`, Ruling 513i)

- `public/assets/bridge_keyroom/bridge_oil_basin_gutter.glb` — sculpted octagonal stone oil basin, cantilevered left-wall stone gutter with 4 tapered corbels, far floor oil channel + cover slab, and 3 glowing ember mounds (340 tris total <= 376 stand-in budget).
- `public/assets/bridge_keyroom/bridge_oil_basin_gutter_albedo.webp` — 256×256 carved sandstone & soot-darkened oil trough albedo map.
- `public/assets/bridge_keyroom/bridge_oil_basin_gutter_roughness.webp` — 256×256 sandstone & oily trough roughness map.
- `public/assets/bridge_keyroom/bridge_oil_basin_gutter_bump.webp` — 256×256 ashlar mortar & chisel relief bump map.
- Loaded by `src/world/bridge/oilBasinGutterLoader.ts` (deferred inside `buildBridgeUnit` under the `bridge_keyroom` load group behind the tomb door; 0 B in first download, 0 new shader programs) and registered `built` in `parts/PARTS.json`.

### Hands Gold & Lapis Scorpion/Scarab Jewel (`hands.in-the-hand-gold-scorpion-jewel`, Ruling 512d)

- `public/assets/props/scarab_relic.glb` (78,980 B, 2,152 tris, 1 draw call) — Blender-built gold and lapis scarab/scorpion relic GLB (`pipeline/blender/props/build_props.py`, manifest `public/assets/props/manifest.json`).
- `public/assets/props/scarab_relic_albedo.png` (444,738 B) — 1024x1024 baked sRGB albedo map.
- `public/assets/props/scarab_relic_normal.png` (389,222 B) — 1024x1024 baked tangent-space normal map.
- `public/assets/props/scarab_relic_orm.png` (653,116 B) — 1024x1024 baked ORM map (AO/Roughness/Metallic).
- Wired via `src/hands/heroLoader.ts` (`HERO_TOOL_SPECS` `id: 'jewel'`) and `src/hands/assetManifest.ts` (`HANDS_BUILT_ASSETS['hands.in-the-hand-gold-scorpion-jewel']`). Marked `built` in `parts/PARTS.json` (Ruling 512d; zero edits to `src/scenes/blockout.ts`).


#### Entry Ramp Gold Stars on Blue (`ramp.bands-and-fields-of-gold-stars-on-blue`, Ruling 517b)

- Uses the already-listed `public/assets/ramp/ramp.glb` (`ramp_arch_2`), `public/assets/ramp/maps/wall_albedo.jpg` (top band and base field of five-pointed gold stars on dark Egyptian blue), `public/assets/ramp/maps/wall_normal.jpg`, `public/assets/ramp/lightmaps/pack_0.png`, and `public/assets/ramp/lightmaps/pack_1.png`, loaded by `src/world/ramp/loader.ts` (manifest `src/world/ramp/assetManifest.ts`). Marked `built` in `parts/PARTS.json` (metadata-only flip, zero new hosted bytes, zero pixel change, zero new shaders).


#### Entry Ramp Wall-Trap Darts (`ramp.darts`, Ruling 517b)

Authored in-repo via deterministic pure-Python GLB 2.0 + 512×512 WebP PBR builder (`736` triangles, `146,028 B` total, lazy on-demand loader `src/world/ramp/dartLoader.ts`, `+0 B` first download, zero new shaders):

- `public/assets/ramp/trap_dart.glb` — barbed cast-bronze leaf arrowhead with conical socket, tapered seasoned acacia wood shaft, twin linen sinew whipping collars, and 3 swept natural feather fletching vanes (`0.28 m` length, sized for the `0.12 m` Entry Ramp dart holes).
- `public/assets/ramp/trap_dart_albedo.webp` — 512×512 PBR base-color atlas (acacia wood grain, aged hammered bronze with verdigris patina, wrapped linen cord, barred feather fletching).
- `public/assets/ramp/trap_dart_normal.webp` — 512×512 tangent-space normal map.
- `public/assets/ramp/trap_dart_orm.webp` — 512×512 packed AO/roughness/metalness map.

### Dig Camp Sunset Sky Backdrop (`camp.sunset-sky-backdrop`, Ruling 528c)

Authored in-repo via pure-Python generator (`pipeline/camp/bake_sunset_sky.py`, zero `bpy`), loaded by `src/world/camp/materials.ts` (manifest `src/world/camp/assetManifest.ts`), and registered `built` in `parts/PARTS.json`:

- `public/assets/camp/camp_sunset_sky.webp` — 512×256 baked RGBA golden-dusk sky gradient, cirrus cloud wisps, and far-horizon mesa silhouettes map.

### Dig Camp Sunlit Dust Motes (`camp.sunlit-dust-motes`, Ruling 528c)

Authored in-repo via pure-Python generator (`pipeline/camp/bake_dust_motes.py`, zero `bpy`), loaded by `src/world/camp/materials.ts` (manifest `src/world/camp/assetManifest.ts`), and registered `built` in `parts/PARTS.json`:

- `public/assets/camp/camp_dust_mote.webp` — 64×64 baked RGBA sunlit golden dust-grain shimmer map.

### Blade Bridge Articulated Iron Pull Chain (`bridge.bridge-pull-chain`, Ruling 536e)

- `public/assets/bridge_keyroom/bridge_pull_chain.glb` (88,532 B, 3,488 tris, 1 draw call) — forged 13-link oval wrought-iron pull chain with forge-weld collars and heavy forged pull ring (`pipeline/bridge/build_pull_chain.py`).
- `public/assets/bridge_keyroom/bridge_pull_chain_albedo.webp` (1,366 B) — 256×256 hammered wrought-iron & warm oxide sRGB albedo map.
- `public/assets/bridge_keyroom/bridge_pull_chain_roughness.webp` (1,752 B) — 256×256 hammered iron roughness map.
- `public/assets/bridge_keyroom/bridge_pull_chain_bump.webp` (2,304 B) — 256×256 hammer-dimple & forge-scale bump map.
- Loaded by `src/world/bridge/pullChainLoader.ts` (deferred inside `buildBridgeUnit` behind the tomb door; 0 B in first download, 0 new shaders) and registered `built` in `parts/PARTS.json`.

### Hands Explorer Belt & Pry-Bar Loop (`hands.belt-with-a-loop-for-the-pry-bar`, Ruling 512d)

- `public/assets/hands/belt_loop.glb` (41,540 B, 1,154 verts, 562 tris, 1 draw call, SHA-256 `d5a8abe35d8510baea0993dc268fba4e5a21a3668b295fed74a300582b573e5d`) — Explorer worn saddle-leather utility belt with stitched hanging pry-bar holster loop, antique brass buckle frame/prong, and brass rivets (deterministic GLB 2.0, byte-for-byte identical across 2 runs).
- `public/assets/hands/belt_loop_albedo.webp` (10,856 B, 512x512 sRGB) — Leather pebble grain, waxed linen stitching, and antique brass albedo map.
- `public/assets/hands/belt_loop_normal.webp` (46,834 B, 512x512) — Tangent-space normal map.
- `public/assets/hands/belt_loop_orm.webp` (13,080 B, 512x512) — AO/Roughness/Metallic map (zero emissive).
- Wired via on-demand loader `src/hands/holsterLoader.ts` (`loadBeltLoopAsset`) and `src/hands/assetManifest.ts` (`HANDS_BUILT_ASSETS['hands.belt-with-a-loop-for-the-pry-bar']`). Marked `built` in `parts/PARTS.json` (Ruling 512d; zero edits to `src/scenes/blockout.ts`, `+0 B` first download).

### Entry Ramp Wall Torches in Holders (`ramp.wall-torches-in-holders`, Ruling 513d C6)

Authored in-repo by deterministic bake script `pipeline/ramp/bake_ramp_wall_torch.py`, loaded by `src/world/ramp/wallTorchLoader.ts` into `src/world/ramp/index.ts`, and registered `built` in `parts/PARTS.json`:

- `public/assets/ramp/ramp_wall_torch.glb` — sculpted Entry Ramp wall torch assembly (`ramp_wall_torch_iron` forged-iron arched backplate with 4 dome rivets, S-scroll bracket, and twin clamping collars; `ramp_wall_torch_wood` turned cedar shaft with charred top; `ramp_wall_torch_bronze` hammered antique-bronze lotus fire-cup and inner ember bed).
- `public/assets/ramp/ramp_wall_torch_flame.glb` — sculpted 3-tongue 3D torch flame mesh (`ramp_wall_torch_flame`) animated by the runtime shader.
- `public/assets/ramp/ramp_wall_torch_albedo.webp` — 512×512 baked wall torch PBR albedo atlas (forged iron, cedar wood grain, hammered antique bronze).
- `public/assets/ramp/ramp_wall_torch_normal.webp` — 512×512 baked wall torch tangent-space normal map.
- `public/assets/ramp/ramp_wall_torch_roughness.webp` — 512×512 baked wall torch roughness map.
- `public/assets/ramp/ramp_wall_torch_emissive.webp` — 512×512 baked wall torch ember-bed emissive map.
### Blade Bridge Forged-Iron Pendulum Chains (`bridge.iron-chains`, Ruling 536e)

- `public/assets/bridge_keyroom/bridge_iron_chains.glb` — sculpted twin hand-forged oval-link iron pendulum chain pair (55 alternating links per side, 110 links total, 5,280 tris <= stand-in budget, beveled 4-sided forged bar section with organic weld swell, shared across all 4 pendulum blades / 8 hanging chains).
- `public/assets/bridge_keyroom/bridge_iron_chains_albedo.webp` — 256×256 hand-forged wrought iron & subtle oxide patina albedo map.
- `public/assets/bridge_keyroom/bridge_iron_chains_roughness.webp` — 256×256 burnished forged shoulder & matte scale roughness map.
- `public/assets/bridge_keyroom/bridge_iron_chains_bump.webp` — 256×256 hammer dimple, forge-weld striation & pitting bump map.
- Loaded by `src/world/bridge/ironChainsLoader.ts` (deferred inside `buildBridgeUnit` under the `bridge_keyroom` load group behind the tomb door; 0 B in first download, plain `THREE.MeshStandardMaterial`, 0 new shader programs) and registered `built` in `parts/PARTS.json`.

| `public/assets/keyroom/{shell_ashlar,frame_stone,monolith_stone}_{albedo,normal}.webp` | Own deterministic WebP bake (`pipeline/keyroom/bake_shell_maps.mjs`) | Baked static WebP sandstone albedo + tangent-space normal maps (`124,878 B` total across 6 files, Pillow WebP q=92 method=6) for `bk_keyroom_shell` and `bk_keyroom_doorframes` loaded in `src/world/keyroom/textures.ts` (Ruling 537e; deferred behind tomb door, 0 new shaders, EQUAL look). |
| `public/assets/keyroom/slab_monolith_dress.glb`, `public/assets/keyroom/slab_monolith_albedo.webp`, `public/assets/keyroom/slab_monolith_normal.webp` | Own deterministic GLB + WebP PBR build (`pipeline/keyroom/build_slab_monolith_dress.py`) | Built Key Room spiked ceiling slab monolith dress GLB (`keyroom_slab_monolith_dress`, 1,460 tris, 50,540 B) and 512x512 WebP chiseled sandstone albedo (10,400 B) and tangent-space normal (63,754 B) maps loaded by `src/world/keyroom/slabMonolithLoader.ts` (`keyroom.slab-monolith-dress`, Ruling 528c) |
### Blade Bridge Baked Cobweb Veil Map (`bridge_cobwebs`, Ruling 537f)

- `public/assets/bridge_keyroom/bridge_cobwebs_albedo.webp` (14,608 B) — baked 512×512 RGBA gossamer catenary silk cobweb map replacing the procedural `cobweb.onBeforeCompile` shader (`-1` shader program).
- Loaded by `src/world/bridge/cobwebsLoader.ts` (deferred inside `buildBridgeUnit` under the `bridge_keyroom` load group behind the tomb door; 0 B in first download; `parts/PARTS.json` untouched).

### Key Room Gear-Recess Grease Decal & Gear Pair (`keyroom.gear-pair-one-large-and-one-small-in-a-wall-rece`, Ruling 538c)

- `public/assets/mechanisms/keyroom_gears.glb` (1,864,296 B) — Blender-built rigged bronze gear pair GLB (`keyroom_gear_large` and `keyroom_gear_small`) loaded by `src/world/mechanisms/mechanismLoader.ts`.
- `public/assets/keyroom/recess_grease.glb` (1,236 B) and `public/assets/keyroom/recess_grease_albedo.webp` (5,162 B) — own deterministic GLB + 128×128 RGBA WebP oil/grease spill decal (`pipeline/keyroom/build_recess_grease.py`) for `keyroom_recess_grease` (4 tris), loaded by `src/world/keyroom/recessGreaseLoader.ts` (deferred behind the tomb door; 0 B in first download; 0 new shader programs).
### Blade Bridge Baked Sunbeam & Doorway Haze Atlas (`bridge_lit_air_glow`, Ruling 537f)

- `public/assets/bridge_keyroom/bridge_lit_air_glow.webp` (15,288 B) — baked 512×256 RGBA atmospheric sunbeam cone, crepuscular ray ribbons, sunlit dust specks, and far doorway threshold haze atlas replacing the procedural `BRIDGE_AIR_FRAG` `ShaderMaterial` (`-1` shader program).
- Loaded by `src/world/bridge/air.ts` (`litAir.loadAsset()`, deferred inside `buildBridgeUnit` under the `bridge_keyroom` load group behind the tomb door; 0 B in first download; `parts/PARTS.json` untouched).

### Entry Ramp Built Trap Stone (`ramp.raised-trap-stone`, Ruling 538l re-cut of `b5f7d98e`)

- `public/assets/ramp/trap_stone.glb` (12,940 B, 324 tris, generated by `pipeline/ramp/build_trap_stone.py`) — carved worn sandstone pressure slab replacing `buildWornPressureSlabGeometry()` on `ramp_trap_stone` in `src/world/ramp/loader.ts`. Reuses hosted `public/assets/ramp/maps/stone_albedo.jpg`, `public/assets/ramp/maps/stone_normal.jpg`, `public/assets/ramp/lightmaps/pack_0.png`, and `public/assets/ramp/lightmaps/pack_1.png` (`+0 B` new maps, `0` new shader programs).

### Blade Bridge Baked Entry Brink & Far Coping Atlases (`bridge_entry_brink`, Ruling 537f / 538n)

- `public/assets/bridge_keyroom/bridge_entry_brink_albedo.webp` (37,366 B) — baked 1024×512 sRGB limestone albedo + crevice/wall/arch AO + hairline cracks + far brazier ash & tripod foot soot atlas.
- `public/assets/bridge_keyroom/bridge_entry_brink_roughness.webp` (13,340 B) — baked 1024×512 linear roughness atlas.
- `public/assets/bridge_keyroom/bridge_entry_brink_emissive.webp` (12,152 B) — baked 1024×512 sRGB brink lip catchlight, oil-gutter graze & far brazier warm bounce/arris highlight atlas (total 62,858 B across 3 files, replacing `entryBrink.onBeforeCompile`, `-1` shader program).
- Loaded by `src/world/bridge/entryBrinkLoader.ts` (deferred inside `buildBridgeUnit` under the `bridge_keyroom` load group behind the tomb door; 0 B in first download; `parts/PARTS.json` untouched).

### Blade Bridge Baked Tripod Fire Bowls & Flame Plume Atlas (`bridge_fire_bowls_bronze`, `bridge_fire_bowls_standin`, `bridge_flame_cores`, `bridge_flame_outers`, Ruling 537f / 538s)

- `public/assets/bridge_keyroom/bridge_fire_bowls_albedo.webp` (1,300 B) and `public/assets/bridge_keyroom/bridge_fire_bowls_emissive.webp` (3,418 B) — baked 256×256 cylindrical hammered antique bronze patina, flute, AO, and molten rim-catchlight maps replacing `fireBowlBronze.onBeforeCompile` (`-1` shader program).
- `public/assets/bridge_keyroom/bridge_flame_plume.webp` (15,642 B) — baked 512×256 RGBA roaring multi-tongue flame core (left half) and outer tongue (right half) atlas replacing both `createPlumeMaterial` `ShaderMaterial`s (`-2` shader programs; `-3` shader programs total).
- Loaded by `src/world/bridge/braziersFlamesLoader.ts` (deferred inside `buildBridgeUnit` under the `bridge_keyroom` load group behind the tomb door; 0 B in first download; `parts/PARTS.json` untouched).

### Gallery Broken Plinth & Toppled King Rubble (`gallery.broken-plinth-and-rubble-under-the-toppled-king`, Ruling 538b)

- `public/assets/gallery/kings/king3/king3_rubble.glb` (191,628 B, 5,820 verts, 8,480 tris, 1 draw call, SHA-256 `c71362c209016699487c44ffe539f49b44f616ad0af0929d2ad28ab6c4743fe1`) — deterministic offline-built fractured sandstone blocks (30 blocks: 4 large chunks, 20 floor blocks, 6 plinth-top wedges) and 760 floor gravel chips with baked warm firelight vertex colors and box-projected UVs (`pipeline/gallery/build_king3_rubble.py`, zero `bpy`, byte-for-byte identical across 2 runs).
- Loaded by `src/world/gallery/kings/loader.ts` (deferred inside `gallery_kings_far` behind the tomb door; 0 B in first download, 0 new shader programs) paired with hosted `public/assets/gallery/kings/shared/rubble_stone_albedo.png` and `public/assets/gallery/architecture/plinth_broken.glb` + remade `maps/plinth_{albedo,normal,orm}.png` + `lightmaps/pack_0..3.png`, and registered `built` in `parts/PARTS.json`.

### Entry Ramp Built Dart-Hole Bezels (`ramp.dart-holes`, Ruling 538l / 538q / 538ac re-cut of `3f3ccf42`)

- `public/assets/ramp/dart_holes.glb` (2,976 B, 56 verts, 28 tris, 1 draw call) — recessed Entry Ramp side-wall dart-hole bezels (`ramp.dart-holes`, 14 holes) loaded by `loadRampDartBezels()` in `src/world/ramp/loader.ts`.
- `public/assets/ramp/maps/dart_holes_albedo.webp` (6,230 B, 128×128 lossless RGBA WebP) — carved sandstone dart-hole bore and bevel map (`0` new shader programs, deferred behind the tomb door).

- **keyroom.recess-sill-stone** (106,076 B, deferred Key Room asset behind the tomb door, 0 B first download): `public/assets/keyroom/recess_sill_stone.glb` (59,628 B, 1,248 tris, 13 sculpted hand-hewn sandstone ashlar sill/jamb/lintel blocks with baked AO, mortar seams, and sill grease stain), `public/assets/keyroom/recess_sill_albedo.webp` (17,812 B, 512x512 dressed desert limestone albedo), `public/assets/keyroom/recess_sill_normal.webp` (28,636 B, 512x512 tangent normal). Built by `pipeline/keyroom/build_recess_sill_stone.py` and loaded by `src/world/keyroom/recessSillLoader.ts` onto `materials.recessStone` (0 new shader programs).

- **keyroom.right-sand-mound** (123,342 B, deferred Key Room asset behind the tomb door, 0 B first download): `public/assets/keyroom/right_sand_mound.glb` (26,504 B, 1,034 tris, 10 sculpted floor sand mounds and pedestal/wall-base windblown dust drifts), `public/assets/keyroom/right_sand_mound_albedo.webp` (96,838 B, 512x512 RGBA feathered desert limestone sand). Built by `pipeline/keyroom/build_right_sand_mound.py` and loaded by `src/world/keyroom/rightSandMoundLoader.ts` onto `materials.sandMound` (0 new shader programs).

### Blade Bridge Baked Painted Pillar Collars & Dados (`bridge_far_pillars_painted`, Ruling 537f / 538s)

- `public/assets/bridge_keyroom/bridge_far_pillars_painted_albedo.webp` (49,042 B) — baked 512×512 3-strip mirror-symmetric sRGB lapis/carnelian/turquoise/gold pigment + cylindrical wrap shadow, seam AO, antique-gold fillets & soot patina atlas.
- `public/assets/bridge_keyroom/bridge_far_pillars_painted_emissive.webp` (2,592 B) — baked 256×256 sRGB brazier firelight bounce & inner portal rim catchlight atlas.
- `public/assets/bridge_keyroom/bridge_far_pillars_painted_orm.webp` (13,512 B) — baked 256×256 linear roughness (G) + metalness (B) atlas.
- `public/assets/bridge_keyroom/bridge_far_pillars_painted_bump.webp` (8,810 B) — baked 256×256 linear bump height atlas (total 73,956 B across 4 files, replacing `paintedPillar.onBeforeCompile`, `-1` shader program).
- Loaded by `src/world/bridge/farPillarsPaintedLoader.ts` (deferred inside `buildBridgeUnit` under the `bridge_keyroom` load group behind the tomb door; 0 B in first download; `parts/PARTS.json` untouched).

- **keyroom.torch-soot-plumes** (6,802 B, deferred Key Room asset behind the tomb door, 0 B first download): `public/assets/keyroom/torch_soot_plumes.glb` (1,916 B, 10 tris, 5 wall-hugging torch soot plume and bracket contact-shadow decal quads), `public/assets/keyroom/torch_soot_plume.webp` (4,886 B, 256x256 RGBA feathered rising charcoal soot plume). Built by `pipeline/keyroom/build_torch_soot_plumes.py` and loaded by `src/world/keyroom/torchSootPlumesLoader.ts` onto `materials.torchSootPlume` (0 new shader programs).

### Entry Ramp Built Ceiling Corbels (`ramp.flat-stone-ceiling-of-the-ramp`, Ruling 538p re-cut of `e8917265`)

- `public/assets/ramp/ceiling_corbels.glb` (88,836 B, 1 draw call) — quantized Entry Ramp ceiling corbels, soffit shadow-reveal lips, doorway jambs/lintels, and brazier cinder scatter replacing procedural `createRampCeilingCorbels()` in `src/world/ramp/loader.ts`.
- `public/assets/ramp/maps/corbels_albedo.webp` (4,922 B, 128×128 WebP) — carved sandstone corbel albedo texture (`THREE.MeshBasicMaterial`, `0` new shader programs, deferred behind tomb door, `0 B` added to first download).

### Burial Chamber Built Canopic Jars (`burial.canopic-jars`, Ruling 538aj)

- `public/assets/burial/chamber/burial_canopic_jars.glb` (121,712 B, 2,963 verts, 4,170 tris across `burial_canopic_jars_alabaster` and `burial_canopic_gold_accents`, SHA-256 `3b3785601c53977fc621980962ecdce68dcdb2d68f88ddff9dd7decd3c3a5ff2`) — 4 turned Egyptian alabaster canopic jars with deity stopper heads (falcon, jackal, baboon, royal) and gilded trim collars/headdresses, built deterministically by `pipeline/burial/build_canopic_jars.py` (zero `bpy`, 2-run SHA-256 identical).
- `public/assets/burial/chamber/burial_canopic_alabaster_albedo.webp` (1,912 B, 256×256 sRGB WebP, SHA-256 `dcec4da0bf8c22185040edf7d4a1dc861b81be79b709b5f3d27c7adfe624a71f`) — warm banded Egyptian calcite/alabaster albedo map.
- Loaded deferred behind the tomb door by `loadBurialCanopicJarsAsset()` in `src/world/burial/chamber/canopicJarsAsset.ts` onto existing `burial_canopic_jars_alabaster` and `burial_canopic_gold_accents` meshes (0 B first download, 0 new shader programs).

### Blade Bridge Oil Basin & Gutter Ember-Bed Map (`bridge.oil-basin-and-gutter`, Ruling 538s)

- `public/assets/bridge_keyroom/bridge_oil_basin_ember_albedo.webp` (672 B) — baked 128×128 seamless sRGB charcoal-ember grain map applied as `map` and `emissiveMap` on `bridge_oil_basin_ember_beds_built` in `src/world/bridge/oilBasinGutterLoader.ts` (deferred behind the tomb door; 0 B in first download; 0 new shader programs; `parts/PARTS.json` untouched).

### Burial Chamber Upper-Dais Canopic Jar Props (`burial.tomb-prop-canopic-jar`, Ruling 538bj)

- `public/assets/props/canopic_jar.glb` (84,644 B, 1,326 verts, 2,524 tris, 1 draw call, SHA-256 `a4e6f3ec6678fe4a27e600910b95d0d13d9c66ffe85db52d7e7fd9d53d151fe8`) — Blender-authored Egyptian canopic jar prop (`pipeline/blender/props/build_props.py`), placed at the twin Burial Chamber upper dais corners (`burial_dais_fl_canopic_jar`, `burial_dais_fr_canopic_jar`) by `src/world/props/dressWorld.ts` and loaded by `src/world/props/loader.ts`.
- `public/assets/props/canopic_jar_albedo.png` (482,362 B, 1024×1024 sRGB PNG, SHA-256 `86edeb8f19362fac768372ded50cb1f678d545f207a5cfa380c9d2edf545545a`), `public/assets/props/canopic_jar_normal.png` (473,827 B, 1024×1024 PNG, SHA-256 `56bedc3bd3de75c5c0fd2b1b7843f41c2399a260a36a16d217a688909327da72`), `public/assets/props/canopic_jar_orm.png` (590,803 B, 1024×1024 PNG, SHA-256 `0db32459914b634d70c87393303d002a550052f9a8643aaf4b5032702e715fde`) — existing hosted PBR maps (`+0 B` added to site or first download, `0` new shader programs).

| `public/assets/keyroom/exit_slab.glb`, `public/assets/keyroom/exit_slab_{albedo,normal,roughness}.webp` | Own deterministic GLB + WebP PBR bake (`pipeline/keyroom/build_exit_slab.mjs`) | Built Key Room carved exit drop-slab GLB (`hero_door_keyroom_exit`, 12 tris, 1,796 B) and 512x1024 WebP relief albedo (37,100 B), normal (79,322 B), and roughness (10,222 B) maps (`128,440 B` total) loaded by `src/world/keyroom/exitSlabLoader.ts` (`keyroom.plain-stone-slab-doors-of-the-key-room`, Ruling 538bg; deferred behind tomb door, 0 new shaders, EQUAL look). |

### Burial Chamber Ceiling Haze (`burial.chamber-haze`, Ruling 538ag / 538bp)

- `public/assets/burial/chamber/burial_chamber_haze.glb` (2,016 B, 25 verts, 32 tris, 1 draw call) and `public/assets/burial/chamber/burial_chamber_haze.webp` (5,912 B, 256×256 lossless linear RGBA ceiling haze map) — deterministic offline-built ceiling smoke haze (`pipeline/burial/build_chamber_haze.py`, 2-run SHA-256 identical) loaded deferred via `src/world/burial/chamber/chamberHazeAsset.ts` in `src/world/burial/index.ts` (`-1` live shader program, `+0 B` first download).

### Burial Chamber Built Floor Rubble Scatter (`burial.floor-rubble-scatter`, Ruling 538bj)

- `public/assets/burial/chamber/burial_floor_rubble.glb` (76,112 B, 1,800 verts, 2,880 tris, 1 draw call, SHA-256 `636cadf7c5592783689b1de24f1243a1921ae6266cdaed03f3337e2f7d63ea81`) — 180 faceted fractured-limestone and charcoal-ash rubble chips grounded to the exact dais, lower step, and foreground flagstone planes (`y = -3.00, -3.25, -3.50`), replacing procedural `OctahedronGeometry` + `mergeGeometries` in `src/world/burial/chamber/loader.ts`. Built deterministically by `pipeline/burial/build_floor_rubble.py` (zero `bpy`, 2-run SHA-256 identical).
- `public/assets/burial/chamber/burial_floor_rubble_albedo.webp` (3,970 B, 128×128 sRGB WebP, SHA-256 `eb5bf8754e6678ee6ecc25c1228d09c83b57a92b323f55fc6ee0aaab146f6f4b`) — weathered tomb limestone and charcoal-fleck albedo map (`THREE.MeshLambertMaterial`, `0` new shader programs, deferred behind tomb door, `0 B` added to first download).
### Key Room Remaining Built Hardware, Reveals, Key Contact Shadow & Cobwebs (Ruling 538bg)

- `public/assets/keyroom/iron_hardware.glb` (169,284 B) — deterministic forged-iron brackets, counterweights, slab suspension chains (`keyroom.spiked-ceiling-slab`), and gear-recess suspension chain (`keyroom.recess-chain-iron`).
- `public/assets/keyroom/forged_iron_albedo.webp` (1,610 B), `public/assets/keyroom/forged_iron_roughness.webp` (3,586 B), `public/assets/keyroom/forged_iron_bump.webp` (5,872 B) — 256×256 baked forged-iron PBR maps.
- `public/assets/keyroom/exit_inner_reveal.glb` (15,040 B) — carved sandstone inner reveal of far exit doorway (`keyroom.exit-inner-reveal`).
- `public/assets/keyroom/exit_reveal_albedo.webp` (9,320 B), `public/assets/keyroom/exit_reveal_bump.webp` (8,792 B) — 256×256 baked sandstone ashlar albedo and bump maps.
- `public/assets/keyroom/left_wall_seam_masonry.glb` (3,448 B) — left-wall gear-recess seam masonry backing reusing hosted `public/assets/keyroom/shell_ashlar_albedo.webp` and `public/assets/keyroom/shell_ashlar_normal.webp` (`keyroom.left-wall-seam-masonry`).
- `public/assets/keyroom/key_contact_shadow.glb` (1,152 B), `public/assets/keyroom/key_contact_shadow.webp` (3,974 B) — pedestal bronze key contact shadow (`keyroom.key-contact-shadow`).
- `public/assets/keyroom/cobwebs.glb` (1,720 B), `public/assets/keyroom/cobweb_threads.webp` (17,972 B) — Key Room corner & recess cobwebs (`ramp.cobwebs`, replaces custom `onBeforeCompile` shader with baked WebP map).
- All 12 files (`241,770 B` total) built deterministically by `pipeline/keyroom/build_remaining_standins.mjs` (2-run SHA-256 identical) and loaded deferred behind the tomb door by `src/world/keyroom/remainingStandinsLoader.ts` (0 B first download, -1 custom shader program).

### Burial Chamber Doorway Haze (`burial.doorway-haze`, Ruling 538bw / 538cc)

- `public/assets/burial/chamber/burial_doorway_haze.glb` (1,236 B, 4 verts, 2 tris, 1 draw call, SHA-256 `a16739dc2dcb19f8c625c125ac7ac9f44145936d1124877cf1398d5b0292d551`) and `public/assets/burial/chamber/burial_doorway_haze.webp` (5,382 B, 256×256 lossless linear RGBA doorway amber mist map, SHA-256 `38ed0a4e7956582d90b9f05e609d1f5cd863a58aa769e3a3c757521fac89b3f4`) — deterministic offline-built doorway firelight mist (`pipeline/burial/build_doorway_haze.py`, 2-run SHA-256 identical) loaded deferred via `src/world/burial/chamber/doorwayHazeAsset.ts` in `src/world/burial/index.ts` (`-1` live shader program, `+0 B` first download).

### Key Room Floor Rubble & Sand-Banked Stone Chips (`keyroom.rubble-and-sand`, Ruling 538ci)

- `public/assets/keyroom/rubble_and_sand.glb` (70,416 B, 2,040 verts, 680 tris, 34 grounded flat-faceted fractured sandstone chunks, SHA-256 `1f98ff8a1f46e5bacf2803812526c37b47a6518edd1a02734240093bf3766b79`) — deterministic sculpted sandstone rubble built by `pipeline/keyroom/build_rubble_and_sand.mjs` (2-run SHA-256 identical).
- `public/assets/keyroom/rubble_sandstone_albedo.webp` (4,738 B, 256×256 sRGB WebP, SHA-256 `4bb6899034d26a232cb54fed4dac5a1f868159cb121215e8863d0a0daeeae3d0`) — baked weathered dark umber-ochre sedimentary sandstone albedo with grounded base contact-AO.
- `public/assets/keyroom/rubble_sandstone_bump.webp` (9,646 B, 256×256 linear WebP, SHA-256 `eac6bfa9c1ae7e350f3dc770e5789de9615d0c2ec604c5d179ea9f5fb2db8d20`) — baked sedimentary strata and fracture relief bump map.
- Loaded deferred behind the tomb door by `src/world/keyroom/rubbleSandLoader.ts` (`84,800 B` total asset size, `0 B` first-download asset bytes, `0` new shader programs).
