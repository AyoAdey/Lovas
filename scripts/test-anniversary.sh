#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
name="lovas-anniversary-test-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run --rm -d --network none --name "$name" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine >/dev/null
for i in $(seq 1 50);do if docker exec "$name" pg_isready -U postgres >/dev/null 2>&1;then break;fi;sleep 1;done
sed '/^set role anon;/,$d' scripts/fixtures/pairing_isolated.sql | docker exec -i "$name" sh -c 'cat >/tmp/bootstrap.sql'
docker cp supabase/migrations/20261227000000_pairing.sql "$name:/tmp/pairing.sql"
docker cp supabase/migrations/20261227010000_communication.sql "$name:/tmp/communication.sql"
docker cp supabase/migrations/20261227040000_anniversary.sql "$name:/tmp/anniversary.sql"
docker exec -i "$name" psql -U postgres -v ON_ERROR_STOP=1 < scripts/fixtures/anniversary_isolated.sql
