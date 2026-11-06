#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/miguel/dev/miguelgisbert.dev"
OUT="$ROOT/tools/email-outreach/output"
STATE="$OUT/last-daily-$(date +%F)"
LOCK="$OUT/daily.lock"
MINUTE="$(date +%H%M)"

[ "$(date +%u)" -eq 5 ] || exit 0
[ "$MINUTE" -ge 1200 ] || exit 0
[ "$MINUTE" -le 1500 ] || exit 0

exec 9>"$LOCK"
flock -n 9 || exit 0
[ -e "$STATE" ] && exit 0

printf '\n--- daily %s ---\n' "$(date -Is)" >> "$OUT/cron.log"
if /usr/bin/node "$ROOT/tools/email-outreach/agent.js" >> "$OUT/cron.log" 2>&1; then
  touch "$STATE"
fi
