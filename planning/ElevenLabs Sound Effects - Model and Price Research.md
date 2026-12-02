# ElevenLabs Sound Effects - Model and Price Research

December 1, 2026, 7:37 PM MT. Written by the Desert/Swamp VR manager for Swamp Temple Expedition and Desert Tomb Expedition. Manager chat: https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230

No ElevenLabs call of any kind was made for this research. Everything here comes from ElevenLabs' own pages read today, one third-party test, and the ledgers of your Worst Job build.

Labels: MEASURED is something read from a real result. STATED is something a source says that nobody here has tested. UNKNOWN is not known yet. PROPOSAL is my recommendation.

## Short answer

- The v2, v3 and v4 you know are voice models. Sound effects run on a separate service with its own two models, also called v2 and v3. There is no v4 for sound effects. STATED ([models page](https://elevenlabs.io/docs/overview/models)).
- Neither sound-effect model takes context. A call is one text prompt, a length, a loop switch and a prompt-influence setting. STATED ([API reference](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert)).
- PROPOSAL: Sound Effects v3 for every sound in both projects, after a twelve-clip side-by-side test against v2 that you judge by ear (six clips per project).
- Price: 11 credits for each second asked for. MEASURED on your account on v2. The v3 price on your account is UNKNOWN until the first call.
- Voice: none is planned in either project. If one is ever added, Eleven v4.

## The two sound-effect models

| | Sound Effects v2 | Sound Effects v3 |
|---|---|---|
| Model ID | `eleven_text_to_sound_v2` | `eleven_text_to_sound_v3` |
| Status | Still the default in the API. Deprecated. Removed on March 1, 2027 | Released November 2, 2026. Default in the ElevenLabs app |
| What ElevenLabs says | "outclassed by v3" | Follows prompts with several parts more closely, sounds more natural, less likely to clip on high sounds such as gongs, chimes and whistles, handles vocal and musical sounds better |
| Loop switch | Works | Conflicting, see below |
| Price on your account | 11 credits a second, MEASURED | UNKNOWN |

All STATED unless marked. Sources: [models page](https://elevenlabs.io/docs/overview/models), [sound effects overview](https://elevenlabs.io/docs/overview/capabilities/sound-effects), [changelog of November 2, 2026](https://elevenlabs.io/docs/changelog/2026/11/2).

- ElevenLabs' own caution: "Results vary by prompt, so compare both models on your own prompts before switching" ([models page](https://elevenlabs.io/docs/overview/models)).
- Its developer post calls v3 "an incremental update" and says that because both models run on the same endpoint "an A/B test is cheap" ([Introducing SFX v3 for developers](https://elevenlabs.io/blog/sfx-v3-for-developers)).
- If a call does not name a model it runs on v2. Every call in these projects will name its model.

## What a call takes

Endpoint: `POST https://api.elevenlabs.io/v1/sound-generation`. STATED ([API reference](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert)).

| Setting | Values | Note |
|---|---|---|
| `text` | The prompt | 450 characters at most, STATED in the [product guide](https://elevenlabs.io/docs/eleven-creative/playground/sound-effects). Prompts must be in English, STATED by the third-party test |
| `duration_seconds` | 0.5 to 30 | If left out, the model picks the length |
| `prompt_influence` | 0 to 1, default 0.3 | Higher follows the prompt more closely and varies less between takes |
| `loop` | true or false | Asks for a sound that joins end to start |
| `model_id` | v2 or v3 | Default is v2 |
| `output_format` | Default MP3 44.1 kHz 128 kbps | MP3 192 kbps needs Creator or above. PCM and WAV at 44.1 kHz need Pro or above. The overview says WAV at 48 kHz is for non-looping sounds |

- The reply carries a `character-cost` header with the credits charged. That is how each call's cost is logged.
- There is no field for context, a reference sound, a scene description or an earlier take. The 450 characters are everything the model knows.
- ElevenLabs' prompt advice: describe the action, the setting, the atmosphere and the performance rather than a broad category ([sound effects overview](https://elevenlabs.io/docs/overview/capabilities/sound-effects)).

## Context: voice models compared with sound effects

You said v4 is best for voice because it can be given context, and that you did not think v2 or v3 could. What the pages say:

- Eleven v4 is ElevenLabs' best speech model. STATED ([Eleven v4 page](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4)). It is directed inside the text itself with audio tags such as `[whispering]` or `[Pause, dry amusement]`. It has no Style or Speed sliders and no SSML.
- Eleven v3, the voice model, takes the same audio tags. STATED: "The prompting techniques in Prompting Eleven v4 also apply to Eleven v3" ([best practices](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices)). v4 follows them more reliably.
- The older voice models are not listed as taking audio tags. The speech API has `previous_text` and `next_text` fields that pass the lines before and after for continuity ([speech API reference](https://elevenlabs.io/docs/api-reference/text-to-speech/convert)). The page does not say which models use them.
- No voice model has a separate context or instruction field. Direction is always written into the text.
- None of this carries over to sound effects. The sound-effect models are a different family with no tags and no context.
- MEASURED on Worst Job: speech cost 0.4384 credits a character on Eleven v3 and 0.4483 on Eleven v4 ([Worst Job ledger](https://github.com/BrandonChurch93/Worst-Job-Application-Ever-2/blob/agent/merge55/audio/CREDITS.md)).

## Price

MEASURED, from the [Worst Job credit ledger](https://github.com/BrandonChurch93/Worst-Job-Application-Ever-2/blob/agent/merge55/audio/CREDITS.md), calls of November 25 to 29, 2026, Creator plan:

- 159 sound-effect calls, 157.5 seconds asked for, 1,785 credits.
- Every one of the 159 rows equals 11 times the seconds, rounded to the nearest credit. 0.5 s cost 6, 1 s cost 11, 1.5 s cost 17, a 3 s loop cost 33, a 20 s loop cost 220.
- The ledger's own summary line says 12 a second. It was worked out from one half-second call that cost 6. The 159 rows show 11.
- A loop costs the same as a one-shot.
- No call set a model, so all 159 ran on v2. The longest call was 20 seconds. The 30 second price is my arithmetic from the rate: 330.
- 137 first takes cost 1,576. 22 later takes cost 209, which is 13 percent extra.
- The account's quota read as 131,000 credits a month on November 25, reset December 25.

STATED:

- A third-party test on a Free plan on November 11, 2026 measured 10 credits a second, the same on v2 and v3, and no extra for a loop ([RanThis](https://ranthis.com/guides/elevenlabs-sound-effects)).
- The same test measured a flat 50 credits for a call with no length set, whatever length the model chose, from 1 to 20 seconds.
- ElevenLabs' overview still says "40 credits per second when duration is specified" ([sound effects overview](https://elevenlabs.io/docs/overview/capabilities/sound-effects)). In the app each click makes four sounds ([product guide](https://elevenlabs.io/docs/eleven-creative/playground/sound-effects)), which matches 10 a second for each.

UNKNOWN until measured on the first calls:

- The v3 price on your account.
- Whether a call with no length costs a flat 50 on your account. If it does, long beds could cost far less than 11 a second. It would be tried once, on a bed, and only if the first call confirms the per-second price.
- What is left on your account today. No read has been made, as your rule requires.

## Looping on v3

ElevenLabs' own pages disagree.

- The [models page](https://elevenlabs.io/docs/overview/models) and the [changelog](https://elevenlabs.io/docs/changelog/2026/11/2) say v3 supports the loop switch.
- The [developer post](https://elevenlabs.io/blog/sfx-v3-for-developers), last updated November 30, 2026, says "Looping currently only works with eleven_text_to_sound_v2".
- The third-party test sent a v3 call with the loop switch on and got a clip back at the normal price. It did not measure the seam.
- Plan: the first bed is asked for on v3 with the loop switch on, and the seam is measured. If it is not clean, beds are made without the switch and joined end to start on this side at no cost, as Worst Job did, or made on v2 where your ear prefers it.

## Why v3, and why test first

- v2 is on its way out, and ElevenLabs says v3 sounds more natural.
- MEASURED on Worst Job, v2: some takes arrived clipped, with true peaks above full scale ([Worst Job sound log](https://github.com/BrandonChurch93/Worst-Job-Application-Ever-2/blob/agent/merge55/audio/RECIPE.md)). The third-party test saw the same: v2 clips at the ceiling, v3 clips below it.
- ElevenLabs itself says to compare both on your own prompts. You have not heard v3 on sound effects, and neither have I.
- The test costs 420 credits in the Swamp project and 288 in the Desert project, inside each proposed cap.
- UNKNOWN until you listen: which sounds better. A model cannot hear.

The test:

| Project | Sound | Length | Credits on each model |
|---|---|---|---|
| Swamp | A01 Swamp at dusk, as a loop | 15 s | 165 |
| Swamp | C14 Spider hiss | 1.5 s | 17 |
| Swamp | M07 Round door stops | 2.5 s | 28 |
| Desert | A07 Torch flame, as a loop | 10 s | 110 |
| Desert | P09 Pot smashes on stone | 1.5 s | 17 |
| Desert | C07 Scorpion hiss | 1.5 s | 17 |

Same prompt and length on both models, one take each, twelve clips. They are labelled A and B without the model name. You pick by ear, then I tell you which was which.

## What Worst Job taught that carries over

All from the [Worst Job sound log](https://github.com/BrandonChurch93/Worst-Job-Application-Ever-2/blob/agent/merge55/audio/RECIPE.md) and its prompt file.

- Every effect prompt ended with the same line: "close and dry, recorded in a quiet room, real materials, no music, no melody, no voice". Both projects keep that habit.
- A heavy slab prompt with "a low rush of air" was heard twice as a person belching. The fix reworded the prompt and added "no body sounds". Prompts for heavy and airy sounds here will do the same.
- Ten first takes did not fit their cue and were rebuilt for free by layering paid takes. Layering is the first fix, a paid retake the second.
- Loops were joined end to start on this side and the seam checked by number.
- A listening model can catch a wrong sound (a bell where a relay was asked for). It cannot judge quality. Your ear decides.

## How the sounds are used in the headset

- Most sounds should be single-channel (mono) so the headset can place them. Broad sounds such as rushing water and wind place very well, and a sound needs content above 1500 Hz to be located. Deep rumbles are hard to locate and do not need placing. Echo is an essential cue for distance. A low-pass filter gives the sound of being under water. A sound should come from the right spot, such as steps from the feet. STATED ([Meta, immersive sound design](https://developers.meta.com/vr/design/immersive_sound/)).
- Footsteps: about five files for each kind of step (three to eight), played in random order, with the engine varying pitch and level a little. STATED ([Sound Design Stack Exchange](https://sound.stackexchange.com/questions/19461/footsteps-in-game-audio)).
- A background bed should be a long loop with very few distinct sounds in it, because a dog bark or a door slam is recognised when the loop comes round. Distinct sounds are kept as separate files and played at random times from places in the world. STATED ([Game Audio Learning](https://www.gameaudiolearning.com/knowledgebase/how-to-make-ambiences-for-games)).
- Animal sounds are placed where the animal could be, with random delay, pitch and level so the pattern never repeats. STATED ([Audiokinetic](https://www.audiokinetic.com/en/blog/designing-ambience-systems-in-wwise/)).
- That is why the lists are built as beds, life sounds and one-shots with variations, all recorded dry.
- PROPOSAL, my own choice: each area plays two or three beds of different lengths, so the combined pattern takes minutes to come round even though no file is longer than 30 seconds.
- My arithmetic for the Quest version: a 30 second stereo loop is about 11.5 MB once the browser unpacks it, so long beds are loaded by area and short sounds are kept mono.

## What gets measured on the first calls

1. The price of a v3 call. If it is not 11 a second, the run stops and you get new numbers.
2. Whether your plan can ask for WAV at 48 kHz. If not, MP3 at 192 kbps.
3. Whether v3 honours the loop switch, by measuring the seam.
4. Whether v3 takes arrive unclipped.
5. Once only, the price of a call with no length set.

## Sources

- ElevenLabs sound effects overview: https://elevenlabs.io/docs/overview/capabilities/sound-effects
- ElevenLabs models page: https://elevenlabs.io/docs/overview/models
- ElevenLabs changelog, November 2, 2026: https://elevenlabs.io/docs/changelog/2026/11/2
- ElevenLabs sound effects API reference: https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert
- ElevenLabs sound effects product guide: https://elevenlabs.io/docs/eleven-creative/playground/sound-effects
- ElevenLabs, Introducing SFX v3 for developers: https://elevenlabs.io/blog/sfx-v3-for-developers
- ElevenLabs Eleven v4 page: https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4
- ElevenLabs speech best practices: https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices
- ElevenLabs speech API reference: https://elevenlabs.io/docs/api-reference/text-to-speech/convert
- RanThis, ElevenLabs Sound Effects: 10 Credits a Second, Not 40: https://ranthis.com/guides/elevenlabs-sound-effects
- Worst Job credit ledger: https://github.com/BrandonChurch93/Worst-Job-Application-Ever-2/blob/agent/merge55/audio/CREDITS.md
- Worst Job sound log: https://github.com/BrandonChurch93/Worst-Job-Application-Ever-2/blob/agent/merge55/audio/RECIPE.md
- Meta, immersive sound design for VR: https://developers.meta.com/vr/design/immersive_sound/
- Sound Design Stack Exchange, footsteps in game audio: https://sound.stackexchange.com/questions/19461/footsteps-in-game-audio
- Game Audio Learning, how to make ambiences for games: https://www.gameaudiolearning.com/knowledgebase/how-to-make-ambiences-for-games
- Audiokinetic, designing ambience systems: https://www.audiokinetic.com/en/blog/designing-ambience-systems-in-wwise/
