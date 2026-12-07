#!/bin/bash
# Tạo 5 database và tài khoản cho từng service.
# Tự chạy khi container MySQL khởi tạo lần đầu (docker-entrypoint-initdb.d).
#
# DB_ACCOUNT_MODE=single (mặc định, dùng khi dev)
#     mỗi service một tài khoản có ALL PRIVILEGES trên database của mình:   <svc>_svc
# DB_ACCOUNT_MODE=split  (giống production)
#     <svc>_migrate : ALL PRIVILEGES trên database của mình (chỉ Flyway dùng, lúc khởi động)
#     <svc>_app     : chỉ SELECT, INSERT, UPDATE, DELETE (service dùng khi chạy)
# <svc>_app vẫn chạy được SELECT ... FOR UPDATE [SKIP LOCKED] vì có quyền SELECT và UPDATE.
# Biến môi trường: xem .env.example / .env.prod.example

# File không có quyền thực thi thì entrypoint sẽ source nó; chạy trong subshell để set -u và MYSQL_PWD
# không ảnh hưởng tới entrypoint.
main() (
  set -euo pipefail
  shopt -s inherit_errexit

  export MYSQL_PWD="${MYSQL_ROOT_PASSWORD:-}"
  MODE="${DB_ACCOUNT_MODE:-single}"
  HOST="${DB_ACCOUNT_HOST:-%}"

  case "$MODE" in single|split) ;; *) echo "DB_ACCOUNT_MODE must be 'single' or 'split'" >&2; exit 1 ;; esac

  need() { # in ra giá trị của biến; dừng nếu rỗng hoặc chứa ký tự không an toàn trong SQL
    local name="$1"; local value="${!name:-}"
    if [ -z "$value" ]; then echo "$name is required" >&2; exit 1; fi
    case "$value" in *\'*|*\\*) echo "$name must not contain ' or \\" >&2; exit 1 ;; esac
    printf '%s' "$value"
  }

  accounts() {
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

  # Tạo đủ mọi câu lệnh rồi mới chạy: MySQL không chạy lại script init trên thư mục dữ liệu đã khởi tạo dở
  sql="$(
    for db in auth_db product_db inventory_db order_db flashsale_db; do
      echo "CREATE DATABASE IF NOT EXISTS ${db} CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
    done
    accounts auth      auth_db      AUTH
    accounts product   product_db   PRODUCT
    accounts inventory inventory_db INVENTORY
    accounts order     order_db     ORDER
    accounts flashsale flashsale_db FLASHSALE
    echo "FLUSH PRIVILEGES;"
  )"
  mysql -uroot <<<"$sql"
)

main
