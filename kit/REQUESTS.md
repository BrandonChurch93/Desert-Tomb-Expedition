# Requests

Changes that one team needs in the other team's folders. Started in Phase 0 (`kit/08-BUILD-ORDER.md`, Phase 0, step 15) with no request in it. The rules are `kit/shared/quality-bar.md`, rules 46 to 49, and `kit/05-ARCHITECTURE.md`, Folders. Where this file and they differ, they hold.

## How it is kept

- One owner a folder. From the blockout on, the build team and the quality team own separate folders, and neither edits the other's (`kit/05-ARCHITECTURE.md`, Folders, says which folder is whose).
- A team that needs a change across that line writes it here. The lead passes it on [rule 48]. The team that owns the folder makes the change; the team that asked never does.
- A fault found in the other team's folders is written here as well, with its number in `kit/FAULTS.md` (`kit/07-QUALITY-BAR.md`, What to do with a critic's issues).
- A request has a number, the date and time it was written (Mountain Time), who asks, whose folder it is, the path, what is needed and why, and its state: `open`, `passed on`, `done` or `declined`. A request that is done names the commit that did it. A request that is declined gives the reason. A line is never taken out: its state changes.
- A request never asks for a change to `world/` or `sound/`, which change only by an addendum in `kit/addenda/`, or to `references/`, which is never rewritten (`kit/05-ARCHITECTURE.md`, Folders). Such a need goes to the manager on a line that starts `FOR THE MANAGER:`.

## The requests

One line a request:

| No. | Written (MT) | From | To (owner of the folder) | Path | What is needed, and why | State | Passed on, done or declined: when, commit, reason |
| --- | --- | --- | --- | --- | --- | --- | --- |

No request yet.
