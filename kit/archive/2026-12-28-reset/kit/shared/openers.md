# Prompt Openers and First-Minute Check

Read this template at task start when the user sends one of the four openers below. In the first minute, verify every `<placeholder>` is replaced with a real value and every listed attachment arrived. If a required field is missing or an attachment did not arrive, stop and ask for the missing item before starting work.

Mode line: every chat runs in Multi-agent. A chat that finds itself without its team tells Partner in one line and keeps working; Partner gives Brandon one list of chats that need his click. (Nov 27, 2026)

## 1. BUILD MODE

```text
BUILD MODE
Project: <User's project name, e.g. Galactic War>
Mode: Multi-agent
Repo: <GitHub repo URL and branch>
Kit path: <e.g. AGENTS.md and kit/>
Final resolution: <Ask before final render | 4K only | 1080p only | Both (1080p for portfolio)>
Render host: <Cloud GPU (house rules 9 and 26; nothing is rendered on Brandon's own computers)>
Music file: <Attached file name or repo path, or "None">
ElevenLabs budget: <0 (no calls) | Exact credit cap for this project>
Quality clock: <12 | 24 | 36 hours>
Review stops: <list, or None>
Notes: <Any extra direction, or "None">
```

## 2. PLAN ONLY

```text
PLAN ONLY
Project: <User's project name>
Repo: <GitHub repo URL, or "New project">
Goal: <What the user wants built or changed>
Deliverables: <Expected files, formats, or milestones>
Constraints: <Time limit, style, or scope boundaries>
```

Rule: Do not edit code, render media, or push commits. Deliver the plan and phase table (one plain line per phase plus what the user receives at each phase), then stop.

## 3. REFERENCE RUN

```text
REFERENCE RUN
Project: <User's project name>
Mode: Multi-agent
Repo: <GitHub repo URL and branch>
Subjects: <List of shots, characters, or scenes to lock>
Style notes: <Reference images attached or described>
```

Rule: Load `reference-derby` and deliver the reference sheets as attached files for user selection.

## 4. SHOWCASE FILM

```text
SHOWCASE FILM
Project: <User's project name, e.g. Cyberpunk Car Showcase>
Mode: Multi-agent
Repo: <GitHub repo URL and branch>
Cuts: <With Prompt and Without Prompt>
Prompt opener text: <Exact prompt text to type, if With Prompt>
Music file: <Attached file name or repo path (royalty-free and cleared)>
Final resolution: <Ask before final render | 4K only | 1080p only | Both (1080p for portfolio)>
ElevenLabs budget: <0 (no calls) | Exact credit cap for this project>
```

Rule: Load `film-finish` before any full render, `beat-sync` when a music track is supplied, `synthetic-query-typing` for the prompt opener, and `film-sound` before any generated audio.
