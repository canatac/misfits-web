#!/usr/bin/env bash
# Checks the site after a deploy: the version served, then the routes that
# broke in the past. Usage: verify-web.sh <base URL> <commit>
set -euo pipefail

BASE="${1:?base URL}"
SHA="${2:?commit}"
ATTEMPTS="${ATTEMPTS:-20}"
PAUSE="${PAUSE:-3}"

status() { curl -s -o /dev/null --max-time 10 -w '%{http_code}' "$@" || true; }

# until_ok <name> <command>: the command, retried until it succeeds.
until_ok() {
  local name="$1" i
  shift
  for i in $(seq 1 "$ATTEMPTS"); do
    if "$@"; then
      echo "PASS: $name"
      return 0
    fi
    sleep "$PAUSE"
  done
  echo "::error::$name"
  return 1
}

served_version() {
  local label
  label="$(curl -fsSL --max-time 10 "$BASE/build-meta" 2>/dev/null \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).webLabel)}catch{}})' || true)"
  [ "$label" = "misfits-web@$SHA" ]
}

auth_enforced() {
  case "$(status "$BASE/api/emails")" in 401 | 307) return 0 ;; *) return 1 ;; esac
}

# 000 is no answer at all, 5xx a gateway without the web behind it.
registered() {
  case "$(status "$@")" in 000 | 404 | 5??) return 1 ;; *) return 0 ;; esac
}

until_ok "/build-meta serves misfits-web@$SHA" served_version
until_ok "/api/emails asks for a login (#730, #436)" auth_enforced
until_ok "/api/compose/send is registered (#818)" \
  registered -X POST -H 'Content-Type: application/json' -d '{}' "$BASE/api/compose/send"
until_ok "/api/health is registered (#887)" registered "$BASE/api/health"
