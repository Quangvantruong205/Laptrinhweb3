#!/usr/bin/env bash
# INF-02: mỗi tài khoản service chỉ vào được database của mình; ở chế độ split tài khoản _app không có quyền DDL.
# Kết nối từ một container tạm trong mạng Compose, giống cách service kết nối.
# Giá trị lấy từ biến môi trường trước, sau đó mới tới file .env.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

value() {
  local v="${!1:-}"
  if [[ -z "$v" && -f .env ]]; then v="$(grep -E "^$1=" .env | tail -1 | cut -d= -f2-)"; fi
  printf '%s' "$v"
}

mode="$(value DB_ACCOUNT_MODE)"
mode="${mode:-single}"
container="$(docker compose ps -q mysql)"
[[ -n "$container" ]] || { echo "mysql is not running (docker compose up -d mysql)" >&2; exit 1; }
network="$(docker inspect -f '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}} {{end}}' "$container" | awk '{print $1}')"

accounts=()
for entry in auth:AUTH product:PRODUCT inventory:INVENTORY order:ORDER flashsale:FLASHSALE; do
  name="${entry%%:*}"; prefix="${entry#*:}"; db="${name}_db"
  if [[ "$mode" == single ]]; then
    accounts+=("${name}_svc|$(value "${prefix}_DB_PASSWORD")|$db|ddl")
  else
    accounts+=("${name}_migrate|$(value "${prefix}_DB_MIGRATION_PASSWORD")|$db|ddl")
    accounts+=("${name}_app|$(value "${prefix}_DB_APP_PASSWORD")|$db|dml")
  fi
done

echo "Mode: $mode"
printf '%s\n' "${accounts[@]}" | docker run --rm -i --network "$network" mysql:8.4 bash -c '
  dbs="auth_db product_db inventory_db order_db flashsale_db"
  failed=0
  run() {
    local out
    if out="$(MYSQL_PWD="$2" mysql -h mysql -u "$1" -N -e "$3" 2>&1)"; then echo ok
    else grep -oE "ERROR [0-9]+" <<<"$out" | head -1; fi
  }
  expect() {
    if [ "$1" = "$2" ]; then echo "PASS  $3"; else echo "FAIL  $3 (expected $1, got ${2:-no answer})"; failed=1; fi
  }
  while IFS="|" read -r user pw own kind; do
    expect ok "$(run "$user" "$pw" "USE $own")" "$user uses $own"
    for db in $dbs; do
      [ "$db" = "$own" ] || expect "ERROR 1044" "$(run "$user" "$pw" "USE $db")" "$user is denied $db"
    done
    probe="CREATE TABLE $own.inf02_probe (id INT); DROP TABLE $own.inf02_probe"
    if [ "$kind" = ddl ]; then expect ok "$(run "$user" "$pw" "$probe")" "$user runs DDL on $own"
    else expect "ERROR 1142" "$(run "$user" "$pw" "$probe")" "$user is denied DDL on $own"; fi
  done
  exit $failed
'
