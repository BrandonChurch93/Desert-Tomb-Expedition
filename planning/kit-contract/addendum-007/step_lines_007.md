In the brackets: AGENTS is `AGENTS.md` with its heading; 004 r13 is rule 13 of addendum 004; 002 D1 is rule 1 of Part D of addendum 002; quality-bar r30 is `kit/shared/quality-bar.md`, its rule 30.

A picture opened, or handed to a helper or a reviewer:

1. Never draw "a grid, cells, numbered squares, rulers or lines" on a picture or a render, and never open one that has them. No file given to a reviewer has them drawn on it. (AGENTS, Blocked turns and Supporting agents; 004 r4)
2. The targets are the files of `keys`, under `references/approved/`. Open no picture under `planning/` and none from the folders of the planning days. If one seems needed, name it to the manager first. (002 A6; 004 r4)
3. A reviewer is a fresh agent given files only, as copies (line 5), with neutral names. It is not told what the project is, which files come from it, or what the builder thinks. (AGENTS, Supporting agents; quality-bar r30; 002 D1)
4. If the blocked-turn notice appears: pause the wake-up and end the turn. Only Brandon's next message lifts it, not a wake-up and not a mail of the manager's. (AGENTS, Blocked turns)

A file attached, or one made out of a generated picture:

5. Attach no file from where it lies. Copy it under `out/work/` and attach the copy: every kind of file, every message, helpers too. (002 D1)
6. Take a logged or compared sha256, length or size from the file in its place, never from an attached copy. What is committed or hosted later is the file in its place too. (002 D2)
7. A file whose bytes count on arrival (a `keys` picture, take, compared frame, film chunk, kept sound) travels by git or with its sha256, checked there. One that fails is fetched again, not used. (002 D3)
8. Run no tool to take a content credentials block out of a file. Check a delivered file "by its pictures, never by its hash". (004 r14; 005 r22)
9. Making a file out of a generated picture: leave that picture untouched in the repo, and enter the new file in `ASSETS.md` with its recipe. (004 r14)

A commit, a push, a merge, a helper's branch:

10. Fetch and merge before every push. "Merge, never rebase." Never force push or rewrite pushed history. (AGENTS, Git)
11. Never edit or delete a file that lies under `references/`. Before each commit read its list of files and check staged sizes; a changed file under `references/` is put back. (AGENTS, Git; 002 D4)
12. No file over `repo.maxFileMb` MB, none hosted over `repo.hostedFileMaxMb` MB. Commit built assets once a round, after the best take is chosen, and no caches, intermediates or film chunks. (AGENTS, Git)
13. Never commit or print a token, key or password. Commit no credential's handle and nothing that describes an account. (AGENTS, Git; 004 r18; 005 r13)
14. To this repo commit no generated sound, sampler, sound-test video, stem, mix or music file "as a file of its own"; publish none "at an address by itself". Kept sound: the private sound repo. (AGENTS, Git and Never)
15. Until Brandon has chosen the licence: no file that imports `bpy` goes onto `main` or is changed there, and its work branch is not merged into `main`. No licence file and no licence line. (004 r13)
16. What `bpy` scripts make, and the work branch's files with no `bpy`, may go onto `main`, in a lead's commit naming branch and commit. The row and the recipe on `main` name both. (004 r13; 005 r56)
17. A rejected push: fetch, merge, push once more, then log and retry at the next commit. Twice running at one repo: tell the manager at once; paid calls rest until it takes a push. (AGENTS, Git; 001 B3)

A helper started, briefed, or sent a message that changes what it does:

18. Every brief, a reviewer's too, carries the rule on grids word for word, the rule on attached files, and the line on saving it. The sentences under "In every brief" serve for all three. (AGENTS, Blocked turns; 002 D1; 004 r7)
19. A helper goes under Running agents when it starts. Its brief states its time limit, `work.agentWaitMinutes` minutes, and tells it to return what it has at the limit. (AGENTS, Waits)
20. At most `work.agentsAtOnce` agents and `work.renderProcessesPerMachine` render processes a machine. A build agent pushes its work and newest looks to its own branch every `work.heartbeatMinutes` minutes at least. (AGENTS, Supporting agents and Waits)
21. A helper on the lead's machine: first read the free space and count what it writes. A reader takes no clone; one needing a tree shares the lead's objects, never a second full copy. (004 r10)
22. One agent buys sound, "and no other agent makes a paid call". A helper pushes only to its own branch `agent/<folder>`; only the lead pushes to `repo.branch`. (AGENTS, Supporting agents)
23. Give a build agent its pictures and `kit/04-LOOK.md`. Look at what it made yourself: "never trust its report". (AGENTS, Supporting agents)
24. If a helper reports the blocked-turn notice: stop that step, try no third way, and tell the manager in the turn's mail. (AGENTS, Blocked turns; 006 r6)

In every brief:

- never draw a grid, cells, numbered squares, rulers or lines across a picture or a render, and never open one that has them. Measure from `world/layout.json` and from the scene by code. Compare pictures side by side, unmarked.
- No file is attached to a message from where it lies. It is copied into a folder that git ignores, under `out/work/`, and the copy is attached. That holds for every kind of file and for every message: to Brandon, to the manager, to a helper, and from a helper back.
- as your first step save this brief word for word to a file that git ignores (under `out/work/`), and read that file again, whole, after your memory is cut.

A status, a question for Brandon, a line for the manager:

25. A status is its turn's last message, carries its files, and "no step follows it". What was written inside a running turn counts as not said to Brandon. (006 r1, r4)
26. Before it goes out: open steps done or under Status in `kit/PROGRESS.md`, helpers supplied, the wake-up standing, the clock ticked, "Latest pictures" updated, the work pushed. (006 r2; 004 r4; AGENTS, Showing the work)
27. It is written for Brandon alone. It holds the lines of `kit/shared/status.md` in the template's order, with what line 28 names, and no more. (006 r5)
28. Every status gives the phase table, the project's score, the lowest scene by name, the quality hours used and left, and a unit's word `clear`, `parked` or `Accepted by Brandon` with its number. (AGENTS, Showing the work)
29. First line: `Decision needed:` with one question for Brandon, or `None`. An open question stays there in every status until answered or withdrawn (line 30 aside); the next line says the build keeps running. (AGENTS, Showing the work; 006 r4)
30. Where two questions are open, the first line carries the one that keeps more of the build waiting, also over one already there. The other: one line under the status's "Open items", still asked. (this file, What it changes)
31. No `FOR THE MANAGER:` line in any message to Brandon. Such lines go by mail before the status: one mail a turn, 150 words at most, with the commit. Wait for no answer. (006 r6)
32. Plain words: "No hash, path, branch, helper's name or count of files stands outside the Links line." The Attached line keeps the names of its files. (006 r5)
33. "What landed" and "Open items": four lines of 25 words at most. A line of "Phases remaining": 30 words at most, what he receives included, no key and no path. (006 r5)
34. Say of a unit what stands, in these words: stand-in, staging in code, built, fallback. A count of parts, meshes or passed tests says nothing of the look. (005 r60)
35. Never hold a picture back because it looks bad. The newest stills go with the status, as copies (line 5), and a stand-in is named as a stand-in. (AGENTS, Showing the work; 002 D1)
36. Ask Brandon nothing of the licence, Vercel's training switch, ElevenLabs' sharing switch or how generated pictures may be shown: Partner brings those. (004 r15)
37. Times are Mountain Time. A claim is MEASURED, STATED or UNKNOWN. (`kit/shared/status.md`)
