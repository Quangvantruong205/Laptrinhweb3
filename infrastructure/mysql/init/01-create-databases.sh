#!/bin/bash
# Creates the 5 databases and the per-service accounts.
# Runs automatically when the MySQL container initialises for the first time (docker-entrypoint-initdb.d).
#
# DB_ACCOUNT_MODE=single (default, development)
#     one account per service with ALL PRIVILEGES on its own database:   <svc>_svc
# DB_ACCOUNT_MODE=split  (production-like)
#     <svc>_migrate : ALL PRIVILEGES on its own database (Flyway only, at start-up)
#     <svc>_app     : SELECT, INSERT, UPDATE, DELETE only (the running service)
# SELECT ... FOR UPDATE [SKIP LOCKED] works for <svc>_app because it holds SELECT and UPDATE.
# Variables: see .env.example / .env.prod.example
set -euo pipefail

export MYSQL_PWD="${MYSQL_ROOT_PASSWORD:-}"
MODE="${DB_ACCOUNT_MODE:-single}"
HOST="${DB_ACCOUNT_HOST:-%}"

case "$MODE" in single|split) ;; *) echo "DB_ACCOUNT_MODE must be 'single' or 'split'" >&2; exit 1 ;; esac

need() {   # need VAR_NAME -> prints the value, aborts when empty or unsafe inside SQL
  local name="$1"; local value="${!name:-}"
  if [ -z "$value" ]; then echo "$name is required" >&2; exit 1; fi
  case "$value" in *\'*|*\\*) echo "$name must not contain ' or \\" >&2; exit 1 ;; esac
  printf '%s' "$value"
}

accounts() {   # accounts <service> <database> <ENV_PREFIX>
  local svc="$1" db="$2" prefix="$3"
  if [ "$MODE" = "single" ]; then
    local pw; pw="$(need "${prefix}_DB_PASSWORD")"
    echo "CREATE USER IF NOT EXISTS '${svc}_svc'@'${HOST}' IDENTIFIED BY '${pw}';"
    echo "GRANT ALL PRIVILEGES ON ${db}.* TO '${svc}_svc'@'${HOST}';"
  else
    local app mig; app="$(need "${prefix}_DB_APP_PASSWORD")"; mig="$(need "${prefix}_DB_MIGRATION_PASSWORD")"
    echo "CREATE USER IF NOT EXISTS '${svc}_app'@'${HOST}' IDENTIFIED BY '${app}';"
    echo "CREATE USER IF NOT EXISTS '${svc}_migrate'@'${HOST}' IDENTIFIED BY '${mig}';"
    echo "GRANT SELECT, INSERT, UPDATE, DELETE ON ${db}.* TO '${svc}_app'@'${HOST}';"
    echo "GRANT ALL PRIVILEGES ON ${db}.* TO '${svc}_migrate'@'${HOST}';"
  fi
}

{
  for db in auth_db product_db inventory_db order_db flashsale_db; do
    echo "CREATE DATABASE IF NOT EXISTS ${db} CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
  done
  accounts auth      auth_db      AUTH
  accounts product   product_db   PRODUCT
  accounts inventory inventory_db INVENTORY
  accounts order     order_db     ORDER
  accounts flashsale flashsale_db FLASHSALE
  echo "FLUSH PRIVILEGES;"
} | mysql -uroot
