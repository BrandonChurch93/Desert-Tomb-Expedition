# Addenda

Numbered changes made after the kit was written, named `NNN-topic.md` from `001`. The newest beats older addenda and kit files on its topic. The Builder reads all of them every task, compaction and phase, never edits them, and logs how each was applied in `kit/PROGRESS.md`.

Four things in this project change only here:

- The Quest stage. This kit is the showcase version only: the world at full quality and the film made from it. The plan for the version that runs smoothly on Quest headsets arrives in this folder as addenda, after this version is finished and approved. Until such an addendum exists, nothing of the Quest stage is built except `QUEST.md`, the hand-over notes.
- `method.scenery` and `method.heroMeshes` in `config/showcase.json`. Each changes only by an addendum from the manager that quotes Brandon's own words on the spend, with their date. The build never signs up for a service and never spends on one. An addendum that switches splat scenery on also records the paid call that made each splat file (`kit/03-METHOD.md`, Where image generation and other tools help).
- `world/inventory.json`, `world/layout.json` and `sound/cues.json`. The build reads them and never edits them. A change to any of them is an addendum that names the file, the entry and the new value. Where the config carries that file's sha256 (`world`), it is changed in the same commit.
- `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords` in `config/showcase.json`, once a build has started. Each changes only by an addendum from the manager that quotes Brandon's own words with their date, committed together with the config change. The addendum that sets the cap also sets `elevenlabs.heldForNotes`. `npm run sound` buys only once the config holds the number, and it buys the first pass only once `elevenlabs.soundModelWords` no longer begins "Not picked yet." A number or a pick typed in the build chat is logged under "Notes from Brandon" in `kit/PROGRESS.md` and passed on in one `FOR THE MANAGER:` line; the Builder edits no config and buys nothing on it (`kit/12-SOUND.md`, 5. Spending). Before a build has started the manager fills the cap by an edit to the config.

A call by the manager on how the build is done counts as an addendum from the moment it is said in the chat (`kit/00-README.md`, Which file wins). The Builder logs it under "Calls by the manager" in `kit/PROGRESS.md`. The four things above are not changed that way: each needs its file in this folder.

Once a build has started, two more changes come as addenda, each with Brandon's words and their time: a pending picture's entry moving from `keysPending` to `keys`, and a change to `messages.look`. Before a build has started the manager makes both by an edit to the config.

None yet.
