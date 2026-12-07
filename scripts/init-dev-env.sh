#!/usr/bin/env bash
# Tạo .env từ .env.example, thay mỗi CHANGE_ME bằng giá trị ngẫu nhiên, rồi tạo cặp khoá JWT dev.
# Nếu .env đã có thì chỉ thêm các biến mới xuất hiện trong .env.example, không phải chép tay.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"

with_secret() {
  local line="$1"
  if [[ "$line" =~ ^([A-Z0-9_]+)=CHANGE_ME$ ]]; then
    line="${BASH_REMATCH[1]}=$(openssl rand -hex 24)"
  fi
  printf '%s\n' "$line"
}

umask 077
if [[ -f .env ]]; then
  added=()
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ "$line" =~ ^([A-Z0-9_]+)= ]] || continue
    name="${BASH_REMATCH[1]}"
    if ! grep -q "^${name}=" .env; then
      # Dòng cuối không có ký tự xuống dòng thì dòng thêm vào sẽ bị dính vào nó
      [[ -s .env && -n "$(tail -c 1 .env)" ]] && echo >> .env
      with_secret "$line" >> .env
      added+=("$name")
    fi
  done < .env.example
  if (( ${#added[@]} )); then
    echo "Added to .env: ${added[*]}"
  else
    echo ".env already has every variable of .env.example."
  fi
else
  while IFS= read -r line || [[ -n "$line" ]]; do
    with_secret "$line"
  done < .env.example > .env
  echo "Created .env with random secrets."
fi

"$root/scripts/gen-dev-keys.sh"
