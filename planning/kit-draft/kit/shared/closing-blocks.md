# Closing Block Templates

Attach the newest screenshots and preview/final video files directly to the delivered message above the closing block. List every delivered file with its exact name, length, resolution, and size (`MEASURED`). Remove the repeating status follow-through at `BUILD COMPLETE`.

## REVIEW (Milestone Approval Stop)

Use only when a review stop is explicitly requested by the user or kit.

```text
REVIEW
Project: <User's project name>
Milestone complete: <Phase / unit name>
Attached files: <List of attached screenshots and preview video(s) with resolution and length>
Where everything plays (optional): <review URL, or "None">
Music: <Matched / cut range / film length, or "None">
ElevenLabs credits used: <MEASURED spent of cap, or "0 (no budget set)">
Critic status: <Passed threshold, or failing items with scores>
Open items: <Count and worst items, or "None">
For the user to decide: <List, or "None">
Next step: Send notes for changes, or approve to continue to <next phase>.
```

## BUDGET REPORT (Time Budget Checkpoint)

Use when a stated time limit is reached before completion.

```text
BUDGET REPORT
Project: <User's project name>
Time used: <MEASURED hours> of <hours allowed> (as of <Time> MT)
Phase complete: <Last finished phase>
Attached files: <Newest screenshots and newest finished preview video>
Phases remaining:
- <Phase>: <one plain line> | You receive: <deliverable>
Open items: <Count and worst items, or "None">
ElevenLabs credits used: <MEASURED spent of cap, or "0 (no budget set)">
Recommended next step: <1 to 2 lines>
```

## BUILD COMPLETE (Final Handoff)

```text
BUILD COMPLETE
Project: <User's project name>
Delivered files (in order, MEASURED):
1. <File name> | <What it is> | <Length> | <Resolution> | <Size>
Repo and links: <Repo URL / branch>, <Play URL if any>, <Review URL if any>
Music: <Track name and cut timing, or "None">
ElevenLabs credits used: <MEASURED spent of cap, or "0 (no budget set)">
Final critic scores: <MEASURED scores across checks>
Defect check at delivery resolution: <MEASURED pass, or listed visible defects>
Open items / not done: <List, or "None">
What I would improve next: <1 to 3 lines>
```

## EXTENSION (Post-Completion Polish Pass)

Start an extension only when the user asks for polish after `BUILD COMPLETE`. Log the user's notes in `kit/PROGRESS.md`, apply only the requested changes, re-verify affected checks and fine detail at delivery resolution, re-export only affected files with new non-colliding names, commit and push, and close with an updated `BUILD COMPLETE` block noting the extension number.
