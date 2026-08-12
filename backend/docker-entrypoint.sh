#!/bin/sh
set -e

echo "[entrypoint] applying migrations"
node dist/infrastructure/database/migrate.js

if [ "${RUN_SEED:-false}" = "true" ]; then
  echo "[entrypoint] seeding database"
  node dist/infrastructure/database/seed.js
fi

exec "$@"
