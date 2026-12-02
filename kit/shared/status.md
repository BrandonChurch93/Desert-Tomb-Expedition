# Status Message Template

Deliver every status as a real chat message with the newest screenshots (2 to 4 small images) and the newest finished preview video attached as files. Show times in Mountain Time (`America/Boise`). Label claims `MEASURED`, `STATED`, or `UNKNOWN`.

```text
Decision needed: <plain question or choice needed from the user, or "None">

Status (<Time> MT): Phase <X> complete (<Phase name>)
What landed: <1 to 2 lines of MEASURED work completed since last status>
Attached: <file names of newest screenshots and newest finished preview video>

Phases remaining:
- Phase <X+1> (<Name>): <one plain line of work> | You receive: <deliverable, e.g. low-resolution preview video of Act 2>
- Phase <X+2> (<Name>): <one plain line of work> | You receive: <deliverable>

Open items: <short list with scores or blockers, or "None">
Renders / ElevenLabs credits used: <MEASURED counts, or "0 credits (no budget set)">
Links (optional): <repo commit/branch, review page if published>
```

## Phase Table Format (in `kit/PROGRESS.md`)

Build this table at the start of the build if the kit lacks one:

| Phase | Plain Summary (one line) | User Receives | Status |
| --- | --- | --- | --- |
| Phase 0 | Verify inputs, repo push, and baseline capture | First status and baseline still | done |
| Phase 1 | Map music beats and rough shot timing | Low-resolution animatic preview | in progress |
| Phase 2 | Build core 3D scene and camera blockout | Keyframe stills + blockout preview | pending |
