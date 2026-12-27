#!/usr/bin/env bash
# Development only; run from any directory in the repository.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
log=$(mktemp /tmp/lovas-stack-XXXXXX.log)
output=$(mktemp -d /tmp/lovas-preview-XXXXXX)
trap 'rm -f "$log"; rm -rf "$output"' EXIT
npx --yes supabase@2.122.1 start -x realtime,storage-api,imgproxy,studio,edge-runtime,logflare,vector,supavisor,postgres-meta >"$log" 2>&1 || { echo 'Local Supabase did not start. Review your local CLI configuration.'; exit 1; }
npx --yes supabase@2.122.1 migration up --local
key=$(npx --yes supabase@2.122.1 status -o env 2>/dev/null | grep '^ANON_KEY=' | cut -d= -f2- | tr -d '"')
test -n "$key" || { echo 'Local anon key unavailable'; exit 1; }
cd apps/mobile
if [[ ! -d node_modules ]]; then npm ci; fi
EXPO_PUBLIC_LOVAS_DEV_PROXY=1 EXPO_PUBLIC_SUPABASE_ANON_KEY="$key" CI=1 npx expo export --platform web --output-dir "$output"
unset key
printf 'Keep preview port 8081 and test email catcher port 54324 PRIVATE. Stop forwarding database/API ports 54322/54321. Use only fictional @example.com accounts.\n'
node scripts/dev-preview.mjs "$output"
