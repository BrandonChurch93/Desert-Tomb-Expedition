# The film runner and the kings' table (Order 495aw, Ruling 538ys)

Gallery Hall, Thu Dec 24 2026. Every figure is labelled MEASURED (read from a run or a file on this branch), STATED
(read from the code or from a ruling, not run) or UNKNOWN. All drawing here is software drawing on a CPU: it is not a
T4 and not a real Quest 3, and what either of those does stays UNKNOWN.

## Item 1 (measure only): why the kings' table reads tier "rough", and whose it is

What the page shows (MEASURED, film page `?mode=capture&tier=film&scene=blockout`, table read through
`window.__DTE_KING_LOD_STATE__`):

- 17 rows: the 16 kings and the fallen king of the escape. Every row reads tier `rough` and mode `auto`.
- At tick 16,581 13 of the 17 wear the lighter model; kings 7, 6, 2 and king_left1 wear the full one.
- A king changes to the full model at 10 m or nearer and to the lighter one at 11.5 m or farther (fallen king 13 m
  and 14.5 m). Between the two he keeps the model he has.

Why (STATED, from the code at e515e06e):

- `src/world/gallery/kings/lod.ts` starts with `let activeTier = 'rough'`. Only `setKingLodTier` changes it.
- `setKingLodTier` is called only from the Gallery unit's `setTier` (`src/world/gallery/index.ts`).
- `src/core/engine.ts` calls that `setTier` only in the Gallery's own phase-3 views. In the whole-game scene the
  engine's tier change never reaches the Gallery unit, so the table is never told the tier.
- The hall's stone and the mirror read the tier from the page address. The kings' table does not.
- The file's own first lines say film and preview always keep the full model. In the whole game they do not.

What follows for the film:

- The distance is measured from the eye that draws. A king inside the 10 to 11.5 m band wears whatever he wore
  before, so the picture depends on what the page drew earlier. A piece that starts on a fresh page can show a king
  with a different model than the same tick shows in a run that came there by drawing.

Whose it is: the table (`src/world/gallery/kings/lod.ts`) and the Gallery unit are Gallery Hall's files. The call from
the engine is the lead's guarded code. Nothing in `src/` was changed for this order.

Two remedies, neither made here (each needs a ruling):

1. One line in Gallery Hall's own file: start the table's tier from the page address, as the stone does. Film and
   preview pages then keep the full model on every tick and the band no longer matters there. This changes the film
   picture (full models where the lighter ones are drawn now) and costs drawing time; both UNKNOWN until measured.
2. No change to `src/`: the page already offers `window.__DTE_KING_LOD_SET_MODE__('full')`. The recorder could call
   it on film pages. Same picture change as remedy 1.

## Item 2: the runner and the piece-start rule

Files:

- `tools/film-run.mjs`: reads the cut list, the config, the shot map, the film cameras and the camera file; plans one
  piece for each shot; draws pieces one at a time, each on its own page, through `tools/record-walk.mjs`; checks each
  record; joins the frames in film order; judges two folders of frames under Ruling 538ym. It keeps no film take
  unless `--review-stop-1-released` is given (Ruling 538yf).
- `tools/film-shot-map.json`: 32 rows, the eye and the first tick of each shot. A draft: candidate data.
- `tools/film-kings-scout.mjs`: draws every tick through the walker's eye and writes down each king's model changes.
- `tools/film-kings-schedule.json`: what that run measured, ticks 15,046 to 22,450.
- `tools/lib/film-kings.mjs`: the rule itself.
- `tools/record-walk.mjs`: one new flag, `--kings-schedule`. Without it the recorder does what it did.
- `tools/film-run.test.mjs`: the plan, the rule and the join rule, with no browser.

The rule: "the continuous run" is the walk drawn at every tick through the walker's eye, which is how the table is
driven when the game is played. Before a piece's first frame the recorder draws, unrecorded and through the walker's
eye, at the tick of each king's last model change before the piece, in rising order. It then reads the page's table
and refuses the piece if any king wears another model than the schedule says. Why those draws are enough: at the tick
of a king's last change his distance is past a switch point, so the draw sets his model whatever he wore; at every
later warm-up tick the continuous run left him as he was, so the draw does too. The test proves this on 40 made-up
walks.

Limits, said plainly:

- Through a set camera the table follows that camera during the piece. A king inside that camera's band keeps the
  model the piece started with. The rule fixes what that is; it does not make it the same as a one-page run that came
  from another camera.
- The schedule was measured at every tick. A run that draws every second tick can change a king one tick later.
- The mirror picture is retaken at every drawn tick in capture mode (STATED from the code); the pixel proof below is
  the check on it.

## CPU proof at ticks 16,581 and 16,821

All MEASURED on this branch, 640x360, tier rough, 30 frames a second, software drawing (SwiftShader). Frames are
compared tick for tick with `node tools/film-run.mjs --judge <folder A> <folder B>`. No picture was marked.

| Pair | Frames | Same to the byte | Largest count of differing pixels | Largest difference |
| --- | --- | --- | --- | --- |
| Film piece m7-s1 (camera S08, ticks 16,581 to 16,820) drawn alone with the rule, against one page that walks from 16,341 and cuts to S08 at 16,581 | 120 | 120 | 0 | 0 of 255 |
| Camera S08 from 16,821 (120 ticks) drawn alone with the rule, against one page that walks from 16,341 and cuts to S08 at 16,821 | 60 | 60 | 0 | 0 of 255 |
| Walker's eye from 16,581 (120 ticks) drawn alone with the rule, against one page drawn from 16,341 | 60 | 56 | 2 | 1 of 255 |
| Walker's eye from 16,821 (120 ticks) drawn alone with the rule, against the same page | 60 | 54 | 2 | 3 of 255 |
| Walker's eye from 16,821 drawn alone WITHOUT the rule, against the same page | 60 | 0 | 13,370 | 33 of 255 |
| Camera S08 from 16,821 with the rule against the same piece without it | 60 | 0 | 12,097 | 10 of 255 |

At every piece start with the rule the page's table read as the schedule says (17 kings; 15, 13 and 11 on the lighter
model at ticks 16,341, 16,581 and 16,821).

What this shows:

- Without the rule a piece on a fresh page differs from the continuous run in every frame, by far more than Ruling
  538ym allows. With the rule the kings' models are the continuous run's.
- Through camera S08 both pieces are the same to the byte: the film's own piece at 16,581 and the one from 16,821.
- Through the walker's eye a remainder is left: 1 or 2 pixels in 4 and in 6 of 60 frames, by 1 to 3 of 255. It is
  under the 8 of 255 of Ruling 538ym. Whether it stays under 16 pixels in a 1920x1080 frame is UNKNOWN here. Its cause
  is UNKNOWN: it is not a king's model (the table matched), and it is not run-to-run noise (two separate pages with
  the same command gave 120 of 120 frames the same to the byte). Both camera pairs are clean, so it lies in something
  only the walker's eye draws or follows.
- The judge in `tools/film-run.mjs` scales the 16 pixels by the frame's size (1 pixel at 640x360), which is stricter
  than the ruling's words. By that scaled count 3 and 2 of the walker's-eye frames fail.
- One pair in the first set was wrong and is not counted: a film camera's move runs over the length of its shot, so
  the same camera over two different lengths is not the same picture.

Not proven here: the film tier, 1920x1080, a T4, a real Quest 3. All UNKNOWN.

## `npm run film`

The script is wired to the runner. With no flags it prints the plan and fails if the plan does not hold. What the kit
asks of `npm run film` (`kit/08-BUILD-ORDER.md`, Phase 6, step 2) and the runner does not do yet:

1. It draws the walk's ticks itself; it does not cut takes recorded with `npm run perform`.
2. Its defaults are the film tier at 1920x1080. The whole-film preview is the preview tier at 1280x720; the flags
   `--tier preview --size 1280x720` give that.
3. The joined file has no sound. The mix is not put under it.
4. No prompt opening, and nothing says "Without Prompt".
5. The joined file is `<take>/film-body.mp4`, written only with `--review-stop-1-released`. It is not written under
   the preview's name ("Desert Tomb Expedition - Preview <NN> - The Whole Film - 1280x720.mp4") in `out/` or
   `deliver/`.
