#!/bin/bash
# final33.sh: round 33's close. Logs copied, commits list and details written from git and the logs, the final report filled (clock, free room, proof ref, the details' sha256 read, not typed),
# its words counted with the File line, then one commit and push through gitpush33.sh. Prints the mail text's path.
cd /home/user/workspace/dte; W=out/work/king1
find pipeline $W -name __pycache__ -exec rm -rf {} + 2>/dev/null
bash $W/gatesmd33.sh > /dev/null; bash $W/commits33.sh > /dev/null; bash $W/logs33.sh > /dev/null; PYTHONDONTWRITEBYTECODE=1 python3 $W/details33.py; bash $W/logs33.sh > /dev/null
D=$(sha256sum reports/king1/round33-details.md | cut -d' ' -f1); P=$(for i in 1 2 3 4 5; do h=$(git ls-remote origin agent/king1-proofs-round33 2>/dev/null | cut -f1); [ -n "$h" ] && { echo $h; break; }; sleep 3; done); [ ${#P} -eq 40 ] || { echo "proof ref unread"; exit 1; }; grep -q UNREAD $W/r24/commits33.txt && { echo "a ref was unread"; exit 1; }; F=$(df -m --output=avail / | tail -1 | tr -d ' '); C=$(TZ=America/Boise date +%H:%M)
sed "s/@CLOCK@/$C/; s/@FREE@/$F/; s/@PROOF@/$P/; s/@DSHA@/$D/" $W/final33_tpl.md > reports/king1/round33-final.md
N=$({ cat reports/king1/round33-final.md; echo "File: reports/king1/round33-final.md, commit 0000000000000000000000000000000000000000."; } | wc -w); echo "words with the File line: $N"
[ "$N" -lt 250 ] || { echo "too long, not committed"; exit 1; }
grep -c "@" reports/king1/round33-final.md
bash $W/gitpush33.sh "King 1 round 33 final, corrected (proof ref read again after a 503; room slips corrected from the watcher log): far hand isolated, candidate F beside R25 and R32, cause of its darkness in gold tested, failures kept; details, notes, logs" reports/king1/round33-final.md reports/king1/round33-details.md reports/king1/round33-notes.md reports/king1/round33-logs
H=$(git rev-parse HEAD); { cat reports/king1/round33-final.md; echo "File: reports/king1/round33-final.md, commit $H."; } > $W/r24/mail33_final.txt; wc -w < $W/r24/mail33_final.txt
echo "details sha now: $(sha256sum reports/king1/round33-details.md | cut -d' ' -f1) ; in final: $(grep -o 'sha256 [0-9a-f]*' reports/king1/round33-final.md)"
