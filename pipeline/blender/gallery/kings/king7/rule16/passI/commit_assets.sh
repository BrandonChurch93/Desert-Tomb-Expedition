#!/bin/bash
# pass I: commits King 7's nine asset files only (each by name) onto the asset branch and pushes by fast forward. $1 = message
cd /home/user/workspace/dte; set -e; K=public/assets/gallery/kings/king7
[ "$(git rev-parse --abbrev-ref HEAD)" = "agent/king7-rule16-to-bar" ] || { echo WRONG-BRANCH; exit 1; }
for f in king7.glb king7_albedo.png king7_fires_left2.json king7_fires_left2.png king7_fires_right2.json king7_fires_right2.png king7_normal.png king7_orm.png manifest.json; do git add $K/$f; done
git diff --cached --name-only | grep -v "^$K/" && { echo OTHER-FILES-STAGED; exit 1; } || true
git diff --cached --quiet && { echo NO-CHANGE; exit 0; }
git commit -q -m "$1" -m "Co-authored-by: Perplexity <noreply@perplexity.ai>"
git fetch -q origin agent/king7-rule16-to-bar
git merge-base --is-ancestor origin/agent/king7-rule16-to-bar HEAD
git push -q origin HEAD:agent/king7-rule16-to-bar
echo "pushed $(git rev-parse HEAD | cut -c1-8) remote $(git ls-remote origin refs/heads/agent/king7-rule16-to-bar | cut -c1-8)"
echo "- $(TZ=America/Boise date +%H:%M:%S) pushed agent/king7-rule16-to-bar $(git rev-parse HEAD | cut -c1-8): $1" >> out/work/king7_r16/clock.md
