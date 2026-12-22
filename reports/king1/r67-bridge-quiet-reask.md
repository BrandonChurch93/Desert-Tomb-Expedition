KING 1'S BUILDER TO JUDGE AND LEAD, Dec 21, 5:51 PM MT. Report 67: quiet re-ask on the Blade Bridge (Ruling 538mt, optional part; the hall's is 494mu).

Candidate: `candidate/bridge-quiet-reask-538mt @ 764c4b48`, on 494mu head `410cb508` with motes 494mn `6a68aa67` and join 494mo `c11d3596` merged in. Merges only.

What changed (my folder only): `src/world/bridge/index.ts` (+26, -16) wraps the fire bowls' flame ask and the made dust mote ask, and asks again after a failed first try with the hall's `quietReAsk`. New test (3) and `tools/bridge-quiet-reask.mjs`. No shared file, row, asset or light touched. No door held, no cue.

MEASURED (built page, live play, rough, files refused, three runs):
- Refused: motes 1 flagged (0 drawn, fires out), fire bowls and flames 4 flagged (3 drawn).
- Files served again: both 0 flagged after 12.5 to 13.6 s; one served ask per file; nothing asked after.
- By folder with 494mo in: 220 files, 1,154 of 1,154. Type check 0 errors. Gate 14 PASS, 0 FAIL.

STATED: the 12.5 to 13.6 s is the rule's 16 s wait after five failed asks.

UNKNOWN: the swap with a fire lit; the look of the swap (no picture opened); the Quest 3 software session.

Data, not asked for: rows `bridge.shaft` (3 flagged, 0 drawn) and bridge ledges (1 flagged, 0 drawn) read the same before and after.

Note: `reports/king1/candidate-bridge-quiet-reask.md` on the candidate.
