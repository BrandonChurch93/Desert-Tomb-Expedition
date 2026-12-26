#!/bin/bash
# NOT SUBMITTED. Job 494xa, order 495fi (measure only). Carries a built checkout to the rented card, or to a
# local folder for the offline test. Only what the recorder needs: the build inputs the page-code hash is taken
# from (so the recorder does not rebuild), dist/, tools/, cut/, sound/, references/approved (the config check
# asks for the approved pictures), the node modules, this job's tools.
# Usage: card-push-495fi.sh <checkout with a built dist/> <local folder>
#        card-push-495fi.sh <checkout with a built dist/> ssh <folder on the card>
# The ssh form uses the key ~/.ssh/dte_494xa_card_ed25519 (the private key never leaves this machine and is
# never printed) and the pinned host key. It is run only after the lead mails LIVE with the address.
co="$(cd "$1" && pwd)" || exit 2; me="$(cd "$(dirname "$0")" && pwd)"
[ -s "$co/dist/build-record.json" ] || { echo "no built dist in $co"; exit 2; }
LIST="src public config world parts cut sound audio tools dist references/approved index.html package.json package-lock.json vite.config.ts tsconfig.json"
have=""; for f in $LIST; do [ -e "$co/$f" ] && have="$have $f"; done
if [ "$2" = ssh ]; then
  # The address, the port, the key and the pinned host key are in ~/.ssh/dte_494xa_card_config (host "card",
  # StrictHostKeyChecking yes, its own known_hosts file). Two streams side by side.
  [ -n "$3" ] || { echo "usage: ... ssh <folder on the card>"; exit 2; }
  S="ssh -F $HOME/.ssh/dte_494xa_card_config card"
  $S "mkdir -p '$3' ~/.cache" || exit 1
  ( tar -C "$co" --exclude=tools/_bo_diag_record.mjs -chf - $have | $S "tar -C '$3' -xf -" ) & p1=$!
  ( tar -C "$co" -chf - node_modules | $S "tar -C '$3' -xf -" && tar -C "$me/../.." --exclude=__pycache__ -cf - tools/measure-494xa | $S "tar -C '$3' -xf -" && tar -C "$HOME/.cache" -cf - ms-playwright/chromium-1255 ms-playwright/chromium_headless_shell-1255 | $S "tar -C ~/.cache -xf -" ) & p2=$!
  wait $p1; e1=$?; wait $p2; e2=$?
  [ $e1 -eq 0 ] && [ $e2 -eq 0 ] || { echo "not carried whole (stream exits $e1, $e2)"; exit 1; }
  echo "carried to card:$3: $($S "find '$3' -type f | wc -l; du -sm '$3' | cut -f1; du -sm ~/.cache/ms-playwright | cut -f1" | tr '\n' ' ') (files, MB, browser MB)"
else
  [ -n "$2" ] || { echo "usage: card-push-495fi.sh <checkout> <local folder>"; exit 2; }
  mkdir -p "$2" || exit 1
  tar -C "$co" --exclude=tools/_bo_diag_record.mjs -chf - $have | tar -C "$2" -xf - || exit 1
  tar -C "$co" -chf - node_modules | tar -C "$2" -xf - || exit 1
  tar -C "$me/../.." -cf - tools/measure-494xa/card-job-495fi.sh tools/measure-494xa/card-setup-495fi.sh | tar -C "$2" -xf - || exit 1
  echo "carried to $2: $(find "$2" -type f | wc -l) files, $(du -sm "$2" | cut -f1) MB"
fi
