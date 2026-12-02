# Ninth round: what changed in your files (kit_look_writer)

Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.
Clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.

OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.

## Change 212 (C189): `kit/04-LOOK.md`, kits S, D, 1 place a kit

OLD:

```
- The one key is `LOOK`, his own pick.
```

NEW:

```
- `LOOK` is the one picture he picked himself, his look pick.
```

## Change 213 (C189): `kit/04-LOOK.md`, kits D, 1 place a kit

OLD:

```
It is not the target for its clean surfaces or for where its scorpion stands: the pending pictures add the dust, soot, chipped paint, scratches and cobwebs of a real place,
```

NEW:

```
It is not the target for its clean surfaces or for where its scorpion stands: the scene pictures and the thing pictures add the dust, soot, chipped paint, scratches and cobwebs of a real place,
```

## Change 214 (C189): `kit/04-LOOK.md`, kits S, D, 1 place a kit

OLD:

```
are pending pictures, not keys, until his last look (`keysPendingWords`). The manager accepted them under his delegation. This file calls them by id. A unit is built toward its pending pictures and is shown beside them, and nothing calls them approved (`kit/06-ASSETS.md`, The approved images).
```

NEW:

```
are keys of the final picture set (`keysPendingWords`). The manager accepted them under his delegation. This file calls them by id. A unit is built toward its pictures and is shown beside them (`kit/06-ASSETS.md`, The approved images).
```

## Change 215 (C189): `kit/04-LOOK.md`, kits S, D, 1 place a kit

OLD:

```
When words and an approved or pending picture disagree, the approved or pending picture wins except on settled differences.
```

NEW:

```
When words and a key disagree, the key wins except on settled differences. The same holds for a picture that stands in `keysPending`.
```

## Change 216 (C189): `kit/04-LOOK.md`, kits S, D, 1 place a kit

OLD:

```
The rest is what `LOOK` and the pending pictures share, but for line 13, the look of the pick-up messages.
```

NEW:

```
The rest is what `LOOK` and the other keys share, but for line 13, the look of the pick-up messages.
```

## Change 217 (C189): `kit/04-LOOK.md`, kits S, D, 1 place a kit

OLD:

```
A glow in a pending picture whose source is out of frame is given its thing before the view is built, or it is left out.
```

NEW:

```
A glow in a picture whose source is out of frame is given its thing before the view is built, or it is left out.
```

## Change 218 (C189): `kit/04-LOOK.md`, kits S, 1 place a kit

OLD:

```
In the pending pictures it is the orange light on the near walls and the lower left, with its body out of frame.
```

NEW:

```
In the scene pictures it is the orange light on the near walls and the lower left, with its body out of frame.
```

## Change 219 (C189): `kit/04-LOOK.md`, kits D, 1 place a kit

OLD:

```
In the pending pictures it is warm light and moving shadows from below the frame, with its body out of frame.
```

NEW:

```
In the scene pictures it is warm light and moving shadows from below the frame, with its body out of frame.
```

## Change 220 (C189): `kit/04-LOOK.md`, kits D, 1 place a kit

OLD:

```
The pending pictures show each room once its fires are lit (settled point SP1).
```

NEW:

```
The pictures show each room once its fires are lit (settled point SP1).
```

## Change 221 (C189): `kit/04-LOOK.md`, kits S, D, 1 place a kit

OLD:

```
patches of a still against the same patches of `LOOK` or of the unit's pending picture (`kit/03-METHOD.md`, Light and the carried light)
```

NEW:

```
patches of a still against the same patches of `LOOK` or of the unit's picture (`kit/03-METHOD.md`, Light and the carried light)
```

## Change 222 (C189): `kit/04-LOOK.md`, kits S, D, 1 place a kit

OLD:

```
For a unit whose pictures are still pending, "its picture", "the approved image" and "the approved composition" in this section mean its pending picture, shown as pending.
```

NEW:

```
For a unit whose picture stands in `keysPending`, "its picture", "the approved image" and "the approved composition" in this section mean that pending picture, shown as pending.
```

## Change 223 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
One picture is approved: Brandon's own look pick. Its id is `LOOK` in `keys` in the config. When the kit is made final it is copied to `references/approved/` and pinned by SHA-256 hash in `references/approved/MANIFEST.sha256`.
```

NEW:

```
Every picture of the final picture set is a key (`keysPendingWords`), and `keys` in the config lists them. Each stands in `references/approved/`, a copy, byte for byte, of its file under `references/drafts/` (`now` in its entry of `keys`), and is pinned by SHA-256 hash in `references/approved/MANIFEST.sha256`. The files under `references/drafts/` stay where they are and are never edited. One key is Brandon's own look pick. Its id is `LOOK`.
```

## Change 224 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
| `references/drafts/round-2/
```

NEW:

```
| `references/approved/
```

## Change 225 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
### The pending pictures
```

NEW:

```
### The scene pictures and the thing pictures
```

## Change 226 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
`keysPending` in the config lists the scene pictures and the thing pictures, each with its file, its sha256 and its unit, exactly as
```

NEW:

```
`keys` in the config lists the scene pictures and the thing pictures, each with its file in `references/approved/`, the file it was copied from under `references/drafts/` (`now`), its sha256 and its unit. The pictures and their files under `references/drafts/` are exactly as
```

## Change 227 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- They are not keys. They become keys only on his last look, in his own words (`keysPendingWords`). Then each is copied to `references/approved/`, `MANIFEST.sha256` gets its hash, and its entry moves from `keysPending` to `keys`: by the manager's edit to the config, with Brandon's words and the time, before a build has started; by addendum once a build has started. The kit is not final until then.
```

NEW:

```
- Each is a key of the final picture set (`keysPendingWords`). The opener Brandon pastes to start the build says that the final picture set is approved and that its pictures are the targets, and his paste is his word for it (`kit/10-KICKOFF.md`, Start the build). On Dec 2, 2026 each was copied to `references/approved/`, `MANIFEST.sha256` got its hash, and its entry moved from `keysPending` to `keys`, by the manager's edit to the config, before a build had started. `keysPending` is empty.
```

## Change 228 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- Until then a pending picture is what its unit is built toward and what a still of that unit sits beside. It is always shown as pending and never called approved.
```

NEW:

```
- A key is what its unit is built toward and what a still of that unit sits beside.
```

## Change 229 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- A key is what its unit is built toward and what a still of that unit sits beside.
```

NEW:

```
- A key is what its unit is built toward and what a still of that unit sits beside.
- A picture the manager adds later comes by addendum and stands in `keysPending` (`keysPendingWords`). It is a pending picture and not a key. It becomes a key only on Brandon's own words on it, once the manager's addendum has put them in the config. Then it is copied to `references/approved/`, `MANIFEST.sha256` gets its hash, and its entry moves from `keysPending` to `keys`, by addendum. Until then a pending picture is what its unit is built toward and what a still of that unit sits beside. It is always shown as pending and never called approved.
```

## Change 230 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- Every file below exists at its path and matches the hash the Final Picture Set gives (MEASURED Dec 1, 2026).
```

NEW:

```
- Every file below exists at its path and matches the hash the Final Picture Set gives (MEASURED Dec 1, 2026). Every copy in `references/approved/` matches the sha256 its entry in `keys` gives (MEASURED Dec 2, 2026).
```

## Change 231 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
Scene pictures, in walking order (files under `references/drafts/`):
```

NEW:

```
Scene pictures, in walking order (each file as it stands under `references/drafts/`; its copy in `references/approved/` has the same name, with no folder before it):
```

## Change 232 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
Thing pictures (files under `references/drafts/`):
```

NEW:

```
Thing pictures (files named the same way):
```

## Change 233 (C189): `kit/06-ASSETS.md`, kits S, 1 place a kit

OLD:

```
The idol, close. The idol's form is the one open art item the manager put to Brandon |
```

NEW:

```
The idol, close. The idol's form was the one art item the manager put to Brandon. It is kept as this picture shows it, as the manager recommended |
```

## Change 234 (C189): `kit/06-ASSETS.md`, kits D, 1 place a kit

OLD:

```
That is not his last look, and both stay in `keysPending`.
```

NEW:

```
Both are keys of the final picture set (`keysPendingWords`).
```

## Change 235 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
are the overview of the pending pictures as it was put to Brandon on Dec 1, 2026.
```

NEW:

```
are the overview of the scene pictures and the thing pictures as it was put to Brandon on Dec 1, 2026.
```

## Change 236 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
`LOOK` and every pending picture are 2720x1530, except
```

NEW:

```
`LOOK` and every other key are 2720x1530, except
```

## Change 237 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
None of the message pictures is a pending picture or a critic target, and the letter size comes from the reading test in the build, not from a picture.
```

NEW:

```
None of the message pictures is a key or a critic target, and the letter size comes from the reading test in the build, not from a picture.
```

## Change 238 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- Never regenerate, replace or alter the approved image or a pending picture.
```

NEW:

```
- Never regenerate, replace or alter a key or a picture that stands in `keysPending`.
```

## Change 239 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- A view that no picture shows is built from a working picture (below) and judged against the look of `LOOK` and of its unit's pending pictures.
```

NEW:

```
- A view that no picture shows is built from a working picture (below) and judged against the look of `LOOK` and of its unit's pictures.
```

## Change 240 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
They are not pending. Only a point that rests on a pending picture waits for his last look, with that picture:
```

NEW:

```
These points rest on keys of the final picture set (`keysPendingWords`):
```

## Change 241 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- A working picture is made before its view is built, in the look of the key, and kept in `references/working/<unit>/`. Pass `LOOK` and the unit's pending pictures as references, so that what comes back belongs to the same world.
```

NEW:

```
- A working picture is made before its view is built, in the look of the keys, and kept in `references/working/<unit>/`. Pass `LOOK` and the unit's pictures as references, so that what comes back belongs to the same world.
```

## Change 242 (C189): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
it does not block the work, and the approved image and the pending pictures are kept either way.
```

NEW:

```
it does not block the work, and the keys are kept either way.
```

## Change 243 (C187): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
his plan now is UNKNOWN: the account is not read while the cap or the credits kept for his notes holds no number (`kit/12-SOUND.md`, 5. Spending), and the builder writes the plan in the row of `ASSETS.md` once it may be read. So the build offers no sound on its own: not as a download, not as a sample, not as a library. Not settled by reading: whether a sound kept as its own file in the public repo (`audio/sfx/source/`, `public/audio/sfx/`; `kit/12-SOUND.md`, 4. Making a sound), or loaded as its own file from the live address, is made available in that sense. The manager settles it before the cap is filled, by an edit to this kit or by addendum. While either holds no number no sound exists, so nothing waits on it (the manager's call, Dec 2, 2026).
```

NEW:

```
his plan now is UNKNOWN: it is read from the account in Phase 0, at no cost, now that the cap and the credits kept for his notes each hold a number (`elevenlabs.cap`, `elevenlabs.heldForNotes`; `kit/12-SOUND.md`, 5. Spending), and the builder writes the plan in the row of `ASSETS.md`. So the build offers no sound on its own: not as a download, not as a sample, not as a library. The rule, until Brandon has answered the question of where generated sound may live: no generated sound is committed to this repo as a file of its own, and none is published at an address by itself (the manager's call, Dec 2, 2026). The sound files live in the private sound repo, cloned at `audio/private/`, which this repo ignores (`elevenlabs.sourceRepo`). The live world loads packs, several sounds in one file, copied into `public/audio/` at build time, and `public/audio/` is ignored by this repo too. Samplers, the videos of the sound test, stems and the mixed soundtrack as files of their own are never committed to this repo and never published at an address: they reach Brandon as attachments in the chat. The film and the previews carry sound mixed into the picture. All of it is in `kit/12-SOUND.md`, 10. Where the sound files live.
```

## Change 244 (C191): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
and the work goes on with generated pictures (the manager's call, Dec 2, 2026).
```

NEW:

```
and the work goes on with generated pictures (the manager's call, Dec 2, 2026). If the row of the picture generator in `ASSETS.md` still holds an UNKNOWN when a review stop is first delivered, whichever of the three that is, the block of that stop names it in one line, with no question.
```

## Change 245 (C187): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
kept unchanged under `music.sourceDir` (`audio/music/source`), and no licence question is raised [HOUSE-RULES.md, 16].
```

NEW:

```
kept unchanged under `music.sourceDir` (`audio/private/music/source`, in the private sound repo and not in this one; `kit/12-SOUND.md`, 10. Where the sound files live), and no licence question is raised [HOUSE-RULES.md, 16].
```

## Change 246 (C185): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
The sound model is `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026), and no row of buying waits on Brandon. The model test is bought first, on both models; every later row follows it at once, on `elevenlabs.soundModel`. The test's clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name. They are not put on the `Decision needed:` line and he is not asked again. If he names a model, the manager's addendum sets it (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
No paid call is made before the private sound repo exists and a test push to it has succeeded (`elevenlabs.sourceRepo`; `kit/12-SOUND.md`, 10. Where the sound files live). The sound model is `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). The sound test is row 1 of `elevenlabs.order`, and it is bought inside the first cap (`elevenlabs.cap`) less the credits kept for his notes. The full cap (`elevenlabs.capAfterSoundTest`) comes into force only by the manager's addendum, once he has approved the sound test (`elevenlabs.soundTest.approvedWords`). The clips of the model test are part of Review stop 2, marked A and B, with no model name, and do not go to him earlier in a status of their own. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. If he names a model, the manager's addendum sets it (`kit/12-SOUND.md`, 5. Spending).
```

## Change 247 (C187): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- Sound the world loads: the format `kit/12-SOUND.md` settles in Phase 0; sources stay lossless under `audio/` where the account allows it.
```

NEW:

```
- Sound the world loads: packs, in the format `kit/12-SOUND.md` settles in Phase 0; sources stay lossless in the private sound repo, under `audio/private/sfx/source/`, where the account allows it (`kit/12-SOUND.md`, 10. Where the sound files live).
```

## Change 248 (C187): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- A bought sound is kept with its record (above). The record holds what was sent, so the sound is never bought a second time to rebuild it.
```

NEW:

```
- A bought sound is kept in the private sound repo, and its record (above) is committed in this one. The record holds what was sent, so the sound is never bought a second time to rebuild it. The packs the world loads are built from `audio/private/sfx/ship/` at build time (`kit/12-SOUND.md`, 10. Where the sound files live).
```

## Change 249 (C187): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
| What the world loads (`public/`), under the caps |
```

NEW:

```
| What the world loads (`public/`), under the caps, but for the sound packs in `public/audio/` |
```

## Change 250 (C187): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
the source of the review page (`review/`), kept sound sources (open until the manager settles the question in the ElevenLabs row of Terms of the tools; until then no sound exists), his music file when it arrives | Study photographs (`references/cache/`), any file over the cap |
```

NEW:

```
the source of the review page (`review/`), and, of the sound, text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md` and the pack index, `audio/packs.json` | Study photographs (`references/cache/`), any file over the cap, and any generated sound as a file of its own: every take, every kept sound file, the packs (`public/audio/`), the samplers, the videos of the sound test, stems and the mixed soundtrack (`audio/private/mix/`). The sound files and his music file are in the private sound repo, cloned at `audio/private/`, which this repo ignores (`elevenlabs.sourceRepo`; `kit/12-SOUND.md`, 10. Where the sound files live) |
```

## Change 251 (C205): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
- There is no voice in this project (`elevenlabs.voice`).
```

NEW:

```
- There is no voice in this project (`elevenlabs.voice`): none in the world and none in the film. The bracket test of the sound test is the one use of a speech model, and its clips are heard there and nowhere else (`elevenlabs.bracketTest`).
```

## Change 252 (C205): `kit/06-ASSETS.md`, kits S, D, 1 place a kit

OLD:

```
All of it is in `kit/12-SOUND.md`, 10. Where the sound files live.
```

NEW:

```
All of it is in `kit/12-SOUND.md`, 10. Where the sound files live. The clips of the bracket test come from a speech model, which Exhibit 4 does not cover. STATED in ElevenLabs' terms of use (https://elevenlabs.io/terms-of-use, read by the manager Dec 2, 2026): "Except as expressly set forth herein, as between you and ElevenLabs, you retain all rights in and to your Output." Whether another term limits a sound made by the speech model is UNKNOWN. The clips are kept as every generated sound is kept, in the private sound repo, and reach Brandon in the chat; none ships.
```
