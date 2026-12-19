#!/bin/sh
# Replaces the app directory after TraQuity has exited. Arguments:
#   $1 pid of the TraQuity process to wait for
#   $2 app directory (D)
#   $3 new app directory (D')
#   $4 directory that holds the old app during the swap (B)
#   $5 staging directory (S)
#   $6 Java directory to move back after the swap, or empty
#   $7 where to move it to
#   $8 Java directory to delete after the swap, or empty
#   $9 log file to append the outcome to
#   ${10} working directory for the launch
#   remaining arguments: the launch command, or nothing

pid=$1
app=$2
new=$3
previous=$4
staging=$5
java_from=$6
java_to=$7
java_remove=$8
log_file=$9
working=${10}
shift 10

write_log() {
  timestamp=$(date +%Y-%m-%dT%H:%M:%S.000%z | sed 's/\([0-9][0-9]\)$/:\1/')
  printf '%s [update] %s\n' "$timestamp" "$1" >>"$log_file" 2>/dev/null
}

wait_for_exit() {
  tries=0
  while [ "$tries" -lt 120 ]; do
    kill -0 "$pid" 2>/dev/null || return 0
    sleep 0.5
    tries=$((tries + 1))
  done
  return 1
}

move() {
  tries=0
  while [ "$tries" -lt 60 ]; do
    move_error=$(mv "$1" "$2" 2>&1) && return 0
    sleep 0.5
    tries=$((tries + 1))
  done
  return 1
}

if ! wait_for_exit; then
  write_log "TraQuity did not exit within 60 s; the update was not installed"
  rm -rf "$staging"
  exit 1
fi

rm -rf "$previous"
if ! move "$app" "$previous"; then
  write_log "$app could not be moved aside; the update was not installed: $move_error"
  rm -rf "$staging"
  exit 1
fi
if ! move "$new" "$app"; then
  reason=$move_error
  if move "$previous" "$app"; then
    write_log "the new version could not be moved to $app; the previous version was restored: $reason"
  else
    write_log "the new version could not be moved to $app, nor the previous version back; it is in $previous: $reason"
  fi
  rm -rf "$staging"
  exit 1
fi

if [ -n "$java_from" ] && [ -e "$java_from" ]; then
  java_error=$(mv "$java_from" "$java_to" 2>&1) || write_log "the Java runtime could not be moved back to $java_to: $java_error"
fi
[ -n "$java_remove" ] && rm -rf "$java_remove"
rm -rf "$staging"
write_log "the update was installed into $app"

if [ "$#" -gt 0 ]; then
  cd "$working" 2>/dev/null || cd "$app"
  "$@" >/dev/null 2>&1 &
fi

rm -rf "$previous"
