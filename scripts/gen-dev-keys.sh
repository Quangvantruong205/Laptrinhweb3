#!/usr/bin/env bash
# Tạo cặp khoá RS256 cho JWT khi dev (INF-05). Không bao giờ dùng cho production.
set -euo pipefail

dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/infrastructure/keys"
private="$dir/jwt-private.pem"
public="$dir/jwt-public.pem"

if [[ -f "$private" && "${1:-}" != "--force" ]]; then
  echo "Key pair already exists in $dir (use --force to replace it; every issued token becomes invalid)."
  exit 0
fi

umask 077
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$private"
openssl pkey -in "$private" -pubout -out "$public"
chmod 600 "$private"
chmod 644 "$public"
echo "Created $private (PKCS#8) and $public (X.509)."
