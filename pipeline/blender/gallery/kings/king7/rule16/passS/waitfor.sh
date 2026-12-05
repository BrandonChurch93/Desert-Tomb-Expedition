#!/bin/bash
# waitfor.sh <file> <pattern> [tries of 3 s]
for i in $(seq 1 ${3:-9}); do grep -q "$2" "$1" 2>/dev/null && break; sleep 3; done; grep "$2" "$1" | tail -1 | cut -c1-100; TZ=America/Boise date +%H:%M:%S
