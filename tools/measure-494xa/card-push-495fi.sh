#!/bin/bash
# NOT SUBMITTED. Job 494xa, order 495fi (measure only). Carries a built checkout to the rented card, or to a
# local folder for the offline test. Only what the recorder needs: the build inputs the page-code hash is taken
# from (so the recorder does not rebuild), dist/, tools/, cut/, sound/, references/approved (the config check
# asks for the approved pictures), the node modules, this job's tools.
# Usage: card-push-495fi.sh <checkout with a built dist/> <local folder>
#        card-push-495fi.sh <checkout with a built dist/> ssh <user@host> <port> <folder on the card>
# The ssh form uses the key ~/.ssh/dte_494xa_card_ed25519 (the private key never leaves this machine and is
# never printed). It is run only after the lead mails LIVE with the address.
co="$(cd "$1" && pwd)" || exit 2; me="$(cd "$(dirname "$0")" && pwd)"
[ -s "$co/dist/build-record.json" ] || { echo "no built dist in $co"; exit 2; }
LIST="src public config world parts cut sound audio tools dist references/approved index.html package.json package-lock.json vite.config.ts tsconfig.json"
have=""; for f in $LIST; do [ -e "$co/$f" ] && have="$have $f"; done
if [ "$2" = ssh ]; then
  [ -n "$3" ] && [ -n "$4" ] && [ -n "$5" ] || { echo "usage: ... ssh <user@host> <port> <folder>"; exit 2; }
  S="ssh -i $HOME/.ssh/dte_494xa_card_ed25519 -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=20 -p $4 $3"
  $S "mkdir -p '$5'" || exit 1
  for part in 1 2 3; do
    case $part in 1) tar -C "$co" --exclude=tools/_bo_diag_record.mjs -chf - $have ;; 2) tar -C "$co" -chf - node_modules ;; 3) tar -C "$me/../.." -cf - tools/measure-494xa/card-job-495fi.sh tools/measure-494xa/card-setup-495fi.sh ;; esac | $S "tar -C '$5' -xf -" || { echo "part $part not carried"; exit 1; }
  done
  tar -C "$HOME/.cache" -cf - ms-playwright/chromium-1255 ms-playwright/chromium_headless_shell-1255 | $S "mkdir -p ~/.cache && tar -C ~/.cache -xf -" || { echo "browser not carried"; exit 1; }
  echo "carried to $3:$5"
else
  [ -n "$2" ] || { echo "usage: card-push-495fi.sh <checkout> <local folder>"; exit 2; }
  mkdir -p "$2" || exit 1
  tar -C "$co" --exclude=tools/_bo_diag_record.mjs -chf - $have | tar -C "$2" -xf - || exit 1
  tar -C "$co" -chf - node_modules | tar -C "$2" -xf - || exit 1
  tar -C "$me/../.." -cf - tools/measure-494xa/card-job-495fi.sh tools/measure-494xa/card-setup-495fi.sh | tar -C "$2" -xf - || exit 1
  echo "carried to $2: $(find "$2" -type f | wc -l) files, $(du -sm "$2" | cut -f1) MB"
fi
