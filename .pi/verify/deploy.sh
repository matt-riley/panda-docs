#!/usr/bin/env bash
# Exercise the actual workflow step without making a Cloudflare deployment.
set -euo pipefail
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
ruby -ryaml -e '
  wf = YAML.load_file(ARGV.fetch(0))
  trigger = wf.fetch("on") { wf.fetch(true) }
  abort unless trigger.keys == ["workflow_dispatch"]
  abort unless trigger.dig("workflow_dispatch", "inputs", "confirm", "default") == false
  job = wf.fetch("jobs").fetch("deploy")
  abort unless job.fetch("if") == "github.repository == \x27matt-riley/panda-docs\x27 && github.ref == \x27refs/heads/main\x27 && inputs.confirm"
  print job.fetch("steps").last.fetch("run")
' .github/workflows/deploy.yml > "$work/step"

export REAL_PNPM="$(command -v pnpm)"
export DEPLOY_SENTINEL="$work/deploy-called"
printf '%s\n' '#!/bin/bash' \
  'if [[ "$1 $2" == "alchemy deploy" ]]; then printf "%s\n" "$*" > "$DEPLOY_SENTINEL"; else exec "$REAL_PNPM" "$@"; fi' \
  > "$work/pnpm"
chmod +x "$work/pnpm"
export PATH="$work:$PATH" CI=true

status=0
env -u CLOUDFLARE_ACCOUNT_ID -u CLOUDFLARE_API_TOKEN -u CLOUDFLARE_API_KEY \
  bash -e -o pipefail "$work/step" >"$work/missing.log" 2>&1 || status=$?
grep -q 'Missing: CLOUDFLARE_ACCOUNT_ID' "$work/missing.log"
test "$status" -ne 0
test ! -e "$DEPLOY_SENTINEL"
echo 'Missing credentials blocked deploy.'

CLOUDFLARE_ACCOUNT_ID=00000000000000000000000000000000 \
  CLOUDFLARE_API_TOKEN=fixture-not-a-real-token \
  bash -e -o pipefail "$work/step" >"$work/present.log" 2>&1 || {
    cat "$work/present.log" >&2
    exit 1
  }
grep -Fx 'alchemy deploy --stage live_mattriley --yes --no-input' "$DEPLOY_SENTINEL"
