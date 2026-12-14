#!/usr/bin/env python3
"""relink.py <kept build> <build to slim>: lead's ruling of Dec 12, 2:25 AM MT. For every file of <build to slim> whose path exists in <kept build>
and whose bytes are identical BY FULL COMPARISON, a hard link to the kept build's file is made under a temporary name in the same folder and
renamed over the old copy (the path is never missing; a failure leaves the old copy). Nothing else is unlinked; no folder is removed.
The kept build is only read. Both must lie under /dev/shm/q3 (one disk)."""
import os, sys, filecmp
keep, slim = [os.path.realpath(p) for p in sys.argv[1:3]]
assert keep.startswith('/dev/shm/q3/') and slim.startswith('/dev/shm/q3/') and keep != slim
assert os.path.basename(keep) == 'dist_t12' and os.path.basename(slim) in ('dist_l12', 'dist_w7'), 'scope: dist_l12 and dist_w7 against dist_t12 only'
linked = already = differ = only = 0; mb = 0.0
for d, _, fs in os.walk(slim):
    for f in sorted(fs):
        p = os.path.join(d, f); rel = os.path.relpath(p, slim); k = os.path.join(keep, rel)
        if os.path.islink(p) or not os.path.isfile(p): continue
        if not os.path.isfile(k) or os.path.islink(k): only += 1; continue
        sp, sk = os.stat(p), os.stat(k)
        if sp.st_ino == sk.st_ino and sp.st_dev == sk.st_dev: already += 1; continue
        if not filecmp.cmp(p, k, shallow=False): differ += 1; continue
        tmp = os.path.join(d, '.relink_tmp_' + f)
        assert not os.path.lexists(tmp), tmp
        os.link(k, tmp)
        os.rename(tmp, p)          # atomic: the path is never missing
        linked += 1
        if sp.st_nlink == 1: mb += sp.st_size / 1048576
print(f'RELINK {slim} against {keep}: linked {linked}, already one file {already}, different bytes (left alone) {differ}, not in the kept build (left alone) {only}, MB returned {mb:.1f}')
