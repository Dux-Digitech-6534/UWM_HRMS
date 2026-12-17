#!/bin/bash
# UWM HRMS - push every change in the app folder to GitHub (Dux-Digitech-6534/UWM_HRMS) automatically.
# Runs from the frappe user's crontab every 15 minutes. Each run with a change makes ONE commit and pushes it to:
#   development                     always the latest code
#   development-DD-MM-YYYY          the day's branch - every update of the same day lands here (IST date)
#   development-DD-MM-YYYY-HH-MM    a snapshot branch for this update (IST time)
# A push that fails (network / GitHub down) is retried on the next run. Ignored files: see .gitignore
# (build output, node_modules, *.bak backups, signing keys).
set -u
APP=/home/frappe/frappe-bench/apps/uwm_hrms_mobile
LOG=/home/frappe/frappe-bench/logs/uwm_git_autosync.log
MARK=/home/frappe/.uwm_git_last_pushed
export GIT_TERMINAL_PROMPT=0 HOME=/home/frappe
exec 9>/tmp/uwm_git_autosync.lock
flock -n 9 || exit 0
cd "$APP" || exit 0
D=$(TZ=Asia/Kolkata date +%d-%m-%Y)
T=$(TZ=Asia/Kolkata date +%H-%M)
git add -A >/dev/null 2>&1
if ! git diff --cached --quiet; then
  N=$(git diff --cached --name-only | wc -l)
  LIST=$(git diff --cached --name-only | head -20)
  git commit -q -m "Auto-sync ${D} ${T/-/:} IST: ${N} file(s) changed" -m "${LIST}" || exit 0
fi
HEAD_SHA=$(git rev-parse HEAD)
[ "$HEAD_SHA" = "$(cat "$MARK" 2>/dev/null)" ] && exit 0
if git push -q origin "HEAD:refs/heads/development" "HEAD:refs/heads/development-${D}" "HEAD:refs/heads/development-${D}-${T}" >>"$LOG" 2>&1; then
  echo "$HEAD_SHA" > "$MARK"
  echo "$(TZ=Asia/Kolkata date '+%d-%m-%Y %H:%M IST') pushed $(git rev-parse --short HEAD) -> development, development-${D}, development-${D}-${T}" >> "$LOG"
else
  echo "$(TZ=Asia/Kolkata date '+%d-%m-%Y %H:%M IST') PUSH FAILED $(git rev-parse --short HEAD) - retried on the next run" >> "$LOG"
fi
