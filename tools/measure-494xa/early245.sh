#!/bin/bash
# Job 494xa, Order 245: fetches an early result file (first.json or then.json) of the running walk from the private volume, trying until it is there. Usage: early245.sh <label> <first|then> [tries]
label="$1"; name="$2"; n="${3:-10}"; cd /home/user/workspace/dte || exit 1
dst="out/work/494xa/gpu/$label-$name.json"
for i in $(seq 1 "$n"); do
  timeout 280 pplx gpu run -- modal run tools/measure-494xa/job_film.py --mode get --take-id 216 --path "/results/$label/$name.json=$dst" > "out/work/494xa/gpu/early-$label-$name.log" 2>&1
  if [ -s "$dst" ] && python3 -c "import json,sys; json.load(open('$dst'))" 2>/dev/null; then echo "GOT $name $(wc -c < "$dst") bytes $(TZ=America/Denver date '+%-I:%M:%S %p')"; exit 0; fi
  rm -f "$dst"; echo "try $i: not yet $(TZ=America/Denver date '+%-I:%M:%S %p') | $(grep -o 'not a file[^\"]*' out/work/494xa/gpu/early-$label-$name.log | tail -1)"
  [ "$i" -lt "$n" ] && sleep 20
done
exit 1
