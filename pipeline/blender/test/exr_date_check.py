"""4a, second half: two bakes gave the same points but EXR files that differ in 4 bytes.
The cause is the hour of writing in the EXR header. This writes the kept sheets of both runs
again with a fixed date and compares the files.

Run:  blender -b --factory-startup --python exr_date_check.py -- t1024_s64 repeat_t1024_s64
Writes out/work/bake/exr_date_check.json
"""
import hashlib
import json
import os
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import encode  # noqa: E402

a, b = C.script_args()[:2]
out = {"runs": [a, b], "fixed_date": encode.FIXED_DATE, "forms": {}}
for form in ("raw", "dn"):
    hashes, old = [], []
    for tag in (a, b):
        src = os.path.join(C.RUNS, "%s.%s.halfzip.exr" % (tag, form))
        old.append(hashlib.sha256(open(src, "rb").read()).hexdigest())
        arr = encode._read(src, "half")[..., :3]
        dst = os.path.join(C.OUT, "datecheck_%s_%s.exr" % (tag, form))
        encode._write(dst, np.ascontiguousarray(arr), "half", {"compression": "zip"})
        hashes.append(hashlib.sha256(open(dst, "rb").read()).hexdigest())
        os.remove(dst)
        time.sleep(1.1)      # so the clock has moved on between the two writes
    out["forms"][form] = {"as_first_written_identical": old[0] == old[1], "with_fixed_date_identical": hashes[0] == hashes[1],
                          "sha256_with_fixed_date": hashes}
with open(os.path.join(C.OUT, "exr_date_check.json"), "w") as f:
    json.dump(out, f, indent=1)
print("DATECHECK", json.dumps(out))
