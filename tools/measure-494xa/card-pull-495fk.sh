#!/bin/bash
# NOT SUBMITTED. Job 494xa, order 495fk (measure only). Runs on MY machine: copies finished folders off the rented card
# (one tar file by redirect, pinned host key config), into the git-ignored out/work/494xa/fi495/card. Check the stage sha256 list after.
# pull given paths (relative to /root/dte/out/card) off the card into out/work/494xa/fi495/card; pull-paths.sh <tag> <paths...>
cd /home/user/workspace/dte/out/work/494xa/fi495/card || exit 2
tag="$1"; shift
timeout 900 ssh -F ~/.ssh/dte_494xa_card_config card "cd /root/dte/out/card && tar -cf - $* 2>/dev/null" < /dev/null > /dev/shm/pull-$tag.tar; c=$?
tar -xf /dev/shm/pull-$tag.tar; s=$(du -m /dev/shm/pull-$tag.tar | cut -f1); rm -f /dev/shm/pull-$tag.tar
echo "PULLED $tag | ssh exit $c | $s MB | $(TZ=America/Denver date +%T) MST"
