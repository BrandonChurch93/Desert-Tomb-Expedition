# The Quality Bar

The quality rules every kit uses. A kit does not restate them; `kit/07-QUALITY-BAR.md` points here by rule number and adds only what is specific to the project. Copied into each project as `kit/shared/quality-bar.md` at Phase 0.

Source: the two "exact kit wording" blocks of `dialogue/004-claude-to-partner.md` (Claude, Nov 26, 2026), copied here word for word on Nov 27, 2026 so they have one home outside a dialogue note. `HOUSE-RULES.md` rules 3 to 3c win where they differ.

Brandon's answers to what 004 left open (Nov 26, 2026, "I'll go with all your recommendations", recorded in `dialogue/005-partner-to-claude.md`):

- Rule 25: "Keep working on quality" with no number adds 12 hours. Confirmed.
- Rule 9: half of the quality hours are held back for the finished film. Confirmed.
- The build work itself has no hour cap. A kit puts no hour box on a build phase unless Brandon states one.
- A 7 means at least as good as the weakest picture from work he has called done: Life of a Sunflower, Warehouse Robot Manager, Halation, Gaming PC Builder, and the Cyberpunk Car Showcase film he accepted on Nov 26, 2026 (house rule 3a).
- Added beside rule 26 (house rule 3c; proposed by Partner as general, to be confirmed by Brandon): his eye beats critic scores. Once he says the work looks good, the picture is final: no further critic rounds or look changes, only the steps that leave the picture alone.
- No kit keeps a blind photo test as a gate.

"Scene" means one part of a film. In an app or a game, read it as one screen, level or character.

## The quality bar

Config: `quality.aim` is 9. `quality.minimum` is 7. `quality.hours` is 12, 24 or 36.
Brandon picks the hours at planning. The kit records his pick with the date.

1. The aim is 9. The minimum is 7. [Brandon, Nov 26, 2026]
2. Every scene has a score from 1 to 10. So does the whole film in motion.
   "How a score is made" says how. [Method]
3. The project's score is the lowest of those. One weak scene makes a weak film. [Method]
4. Nothing below 7 is delivered as finished, marked complete or called a pass.
   [Brandon, Nov 26, 2026]
5. Quality work is never silent. Every status says the project's score, the lowest
   scene by name, and the quality hours used and left. [Brandon, Nov 26, 2026]

### The quality clock

6. Quality work has its own time limit, `quality.hours`. [Brandon, Nov 26, 2026]
7. The clock runs while the quality team is working. It does not run while the build
   waits for Brandon, or while no task is running. [Method, proposed by Partner]
8. It starts when the first scene has no placeholder left in it. [Method]
9. No more than half of the hours are used before the build team has finished.
   The rest is kept for the finished film. [Method]
10. The clock stops quality work only. It never stops the build team.
    [Brandon, Nov 26, 2026]

### What to do at each score

11. Below 7 with hours left: work on the lowest scene first. [Method]
12. At 7 or more with hours left: keep going toward 9. Reaching 7 is not a reason
    to stop. [Brandon, Nov 26, 2026]
13. At 9 or more on every scene and the whole film: quality work is done. [Method]
14. Hours used up at 7 or more: quality work is done. The final message gives the
    score. [Brandon, Nov 26, 2026]
15. Hours used up below 7: run "The quality check". [Brandon, Nov 26, 2026]

### When a scene stops improving

16. Two rounds in a row with no gain on a scene: change how that scene is made.
    A gain is a higher score or fewer open severe faults. [Method]
17. Two more rounds with no gain after that change: say so in the first line of the
    next status, show the scene beside its approved picture, and ask the quality
    check question for that scene alone. Do not wait for the answer. Move to the
    next lowest scene. Come back when Brandon answers or when the other scenes
    are done. [Method, proposed by Partner]

### The quality check

When the quality hours are used up and the project's score is below 7:

18. Stop quality work. Let the build team finish what it has left. Do not render
    the final film. Do not mark the build complete. [Brandon, Nov 26, 2026]
19. Deliver one message. Its first line is exactly:
    QUALITY CHECK: <Project> is at <score> of 10. The minimum is 7. The <hours> hours of quality time are used up.
20. Then, for every scene below 7, lowest first: its score, one screenshot beside
    its approved picture, its open severe faults in one line each, and what was tried.
21. Then the newest preview video of the whole film, attached.
22. Its last line is exactly:
    Reply "Keep working on quality" with a number of hours, or reply "Good, move on".
23. Pause the wake-up so the message is not sent twice. Wait for his answer.

His answer:

24. "Keep working on quality" with hours: add them to the clock, log the new limit,
    and carry on by rules 11 to 17. When they are used up, rules 13 to 15 apply again.
25. "Keep working on quality" with no number: add 12 hours.
    [Method. Brandon to confirm the number]
26. "Good, move on": write "Accepted by Brandon at <score>, <date>" beside every
    scene below 7. Those scenes now count as accepted. Finish the build. The final
    message lists them. [Brandon, Nov 26, 2026]
27. Notes in place of one of the two replies: apply them as his notes. Then ask
    the same question again in the message that answers him. [Method]

### How a score is made

28. The comparison pictures are in `anchors/` in `studio-workflow`. Phase 0 copies
    them into the kit. Two sets, chosen by Brandon:
    - Delivered: stills and short clips from work he has called done.
    - Sent back: stills and short clips he rejected, each with his words.
    A project uses the same four Delivered and four Sent back pictures from start
    to end, picked at planning to suit the kind of product. [Method]
29. Each scene has four fixed stills and one fixed clip. [Method]
30. Three fresh reviewers judge each scene. A fresh reviewer is a new agent that
    gets files only. It is not told what the project is, which files come from it,
    or what the builder thinks. File names are neutral. [Method]
31. For each still, the reviewer gets that still mixed with the four Delivered and
    the four Sent back pictures. It puts the nine in order from weakest to strongest,
    four times: for detail up close, for materials, for light, and for the picture
    as a whole. [Method]
32. Motion is judged the same way from the clips, by a reviewer that can watch
    video. If no reviewer can, it is judged from sheets of frames in a row, and
    the status says that motion was not watched. [Method]
33. A script reads where the scene landed:
    Use the first line that fits, reading from the top.
    - Stronger than all four Delivered: 9
    - Stronger than three Delivered: 8
    - Stronger than one or two Delivered: 7
    - Stronger than all four Sent back, weaker than all four Delivered: 6
    - Stronger than two or three Sent back: 5
    - Stronger than one Sent back: 4
    - Weaker than all eight: 3
34. For each of the five things (detail, materials, light, whole picture, motion),
    take the middle of the three reviewers. Where a scene has four stills, take
    its weakest still. The scene's score is the lowest of the five. [Method]
35. A placeholder anywhere in a scene holds its score at 4 or less. An open severe
    fault holds it at 6 or less. [Method, from Partner's floor]
36. So 7 means: at least as good as the weakest picture from work Brandon has called
    done, with no severe fault open. 9 means: better than all of it.
37. Phase 0 tests the scale before the build uses it. Score two Delivered and two
    Sent back pictures that were held out of the sets, twice each, with different
    reviewers. Each Delivered one must score 7 or more both times. Each Sent back
    one must score 6 or less both times. If the test fails, say so in the first
    status, and until the sets are fixed use rule 35 and Brandon's eye. The test
    never blocks the build. [Method]

### The fault list

38. Each scene has one fault list in `kit/FAULTS.md`. It is carried from round to
    round and never started again from nothing. [Method, proposed by Partner]
39. A fault has a number, the scene, the time in the clip, the place in the frame,
    its kind, a cropped picture, and its state: open, fixed or declined.
40. Kinds: Blurry where it should be sharp. Stretched or smeared surface. Visible
    seam or edge. Flicker or pop. Motion that stutters or floats. One thing reads
    as another. Parts pass through each other. Empty or unfinished area. Flat or
    plastic material. Does not match the approved picture. Picture and sound out
    of step. A kit may add kinds. [Method, from what Brandon has sent back]
41. Each round two fresh reviewers look for faults, each alone, with no hint where
    to look. First at phone size and normal speed. Then on paused frames at full size.
    - Severe: both find it at phone size and normal speed.
    - Major: both find it only paused or at full size.
    - Minor: only one of them finds it.
42. A fault is closed only by a fresh reviewer who gets the before and the after of
    that one place and one question: is it still there. The team that made the fix
    never closes it. [Method, proposed by Partner]
43. Every note Brandon writes about the picture goes on the list as severe, in his
    words. Only he, or the check in rule 42, closes it. [Method, proposed by Partner]
44. Faults he named on earlier projects are listed in `anchors/SENT-BACK.md`. Every
    scene is checked for each of them by name before its first score.
    [Method, proposed by Partner]
45. A fault may be declined only when fixing it would move the scene away from
    Brandon's approved picture or a choice he stated. The reason is written beside it.

### Never

The build never lowers the aim or the minimum, never changes how a score is made,
never swaps or removes a comparison picture, never calls a scene below 7 finished
without his "Good, move on", and never reports used-up hours as a pass.

## Two teams

46. From the blockout on, two teams work at the same time. [Brandon, Nov 26, 2026]
    - The build team makes the product: staging, cameras, timing, the cut, the app
      or the game, and the sound.
    - The quality team makes it look right: surfaces, materials, light, detail,
      effects and the color grade.
47. One owner per folder. The build team owns `src/scenes/`, `src/film/`, `cut/`,
    `audio/` and the site or app. The quality team owns `src/world/` and the look
    settings in `src/core/`. Neither team edits the other's folders. [Method]
48. A team that needs a change in the other's folders writes it in
    `kit/REQUESTS.md`. The lead passes it on. [Method]
49. The lead builds nothing. It merges both teams' work, runs the checks, keeps
    the clock and sends the statuses. [Method]
50. The quality team starts on one scene, the look sample. The build team does not
    wait for it. When the look sample reaches 7, or a quarter of the quality hours
    are used, the quality team spreads to every scene that exists. [Method]
51. While the build team is still changing cameras and timing, the quality team
    judges on fixed test views: the study views and one fixed still per scene.
    A score from a film shot counts only after rule 52. [Method, proposed by Partner]
52. When the build team has finished, cameras, timing, the cut and the sound are
    frozen. The quality team works on the frozen film with the hours that are left.
    Quality is the last thing to finish. [Brandon, Nov 26, 2026]
53. The last judged round is on the frozen build, in motion, scene by scene and
    the whole film. Its scores are the final scores. Rules 13 to 15 use them. [Method]
54. A scene is never marked finished while quality hours remain. [Method]
