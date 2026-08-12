#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
EMAIL="smoke-$(date +%s)@kanggo.test"
PASSWORD="demo1234"

echo "==> health"
curl -sf "$BASE_URL/api/health" | grep -q '"status":"ok"'

echo "==> register"
REG=$(curl -sf -X POST "$BASE_URL/api/auth/register" \
  -H 'Content-Type: application/json' \
  -d "{\"name\":\"Smoke\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
TOKEN=$(echo "$REG" | sed -n 's/.*"access_token":"\([^"]*\)".*/\1/p')
test -n "$TOKEN"

echo "==> login 401 with wrong password"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"wrongpass\"}")
test "$CODE" = "401"

echo "==> create task"
CREATE=$(curl -sf -X POST "$BASE_URL/api/tasks" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Smoke task","deadline":"2026-12-31"}')
TASK_ID=$(echo "$CREATE" | sed -n 's/.*"id":"\([^"]*\)".*/\1/p')
test -n "$TASK_ID"

echo "==> create 422 empty title"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/api/tasks" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"   "}')
test "$CODE" = "422"

echo "==> list + filter + search"
curl -sf -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/tasks?status=pending&search=Smoke" \
  | grep -q 'Smoke task'

echo "==> update"
curl -sf -X PUT "$BASE_URL/api/tasks/$TASK_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Smoke updated","status":"in-progress"}' | grep -q 'Smoke updated'

echo "==> delete"
curl -sf -X DELETE "$BASE_URL/api/tasks/$TASK_ID" \
  -H "Authorization: Bearer $TOKEN" | grep -q 'success'

echo "==> unauthorized without token"
CODE=$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/api/tasks")
test "$CODE" = "401"

echo "SMOKE OK"
