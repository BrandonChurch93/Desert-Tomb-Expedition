#!/bin/bash
# NOT SUBMITTED, and NOT RUN anywhere yet (it needs the rented card). Job 494xa, order 495fi (measure only).
# Runs ON THE CARD, once, as root, from the carried folder: the libraries Chromium needs, Node 20, then a check
# that the card is seen and that the NVIDIA EGL library is there. It makes no account and pays nothing.
# Usage (on the card): bash tools/measure-494xa/card-setup-495fi.sh          (time limit 15 minutes, set by the caller)
set -u
echo "card-setup: $(date -u) | $(nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader 2>&1 | head -2)"
echo "cores $(nproc) | memory $(free -m | awk 'NR==2{print $2}') MB | disk free here $(df -m . | awk 'NR==2{print $4}') MB"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq && apt-get install -y -qq curl ca-certificates gnupg libegl1 libgles2 libgl1 libglvnd0 libvulkan1 procps python3 > /tmp/card-apt.log 2>&1 || { echo "apt failed"; tail -5 /tmp/card-apt.log; exit 1; }
if ! node --version 2>/dev/null | grep -q "^v2[0-9]"; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash - > /tmp/card-node.log 2>&1 && apt-get install -y -qq nodejs >> /tmp/card-node.log 2>&1 || { echo "node install failed"; tail -5 /tmp/card-node.log; exit 1; }
fi
echo "node $(node --version)"
node node_modules/playwright-core/cli.js install-deps chromium > /tmp/card-deps.log 2>&1 || { echo "browser libraries failed"; tail -5 /tmp/card-deps.log; exit 1; }
B=~/.cache/ms-playwright
mkdir -p "$B/chromium_headless_shell-1255/chrome-headless-shell-linux64"
[ -e "$B/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell" ] || ln -s "$B/chromium-1255/chrome-linux64/chrome" "$B/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell"
"$B/chromium-1255/chrome-linux64/chrome" --version || { echo "the browser does not start"; exit 1; }
egl=$(ls /usr/lib/x86_64-linux-gnu/libEGL_nvidia.so* 2>/dev/null | head -1)
echo "NVIDIA EGL library: ${egl:-NOT THERE (the container was started without the graphics capability; the card cannot draw for Chromium)}"
if [ -n "$egl" ] && ! ls /usr/share/glvnd/egl_vendor.d/*nvidia*.json > /dev/null 2>&1; then
  mkdir -p /usr/share/glvnd/egl_vendor.d
  printf '{"file_format_version":"1.0.0","ICD":{"library_path":"libEGL_nvidia.so.0"}}\n' > /usr/share/glvnd/egl_vendor.d/10_nvidia.json
  echo "wrote /usr/share/glvnd/egl_vendor.d/10_nvidia.json (it was missing)"
fi
echo "card-setup: done. Next: SIZE=1920x1080 DTE_DRAW=gpu bash tools/measure-494xa/card-job-495fi.sh . out/card/proof proof"
