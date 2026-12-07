# infrastructure/keys

Khóa ký JWT (RS256) cho **môi trường phát triển**. Thư mục này chỉ giữ `.gitkeep` và tệp này trong Git; mọi tệp khóa đều bị `.gitignore` chặn.

## Sinh cặp khóa dev

```bash
./scripts/gen-dev-keys.sh          # ở thư mục gốc repo; không ghi đè khóa đang có
./scripts/gen-dev-keys.sh --force  # sinh lại: mọi token đã cấp mất hiệu lực
```

Kết quả: `jwt-private.pem` (RSA 2048, PKCS#8, quyền 600) và `jwt-public.pem` (X.509 `BEGIN PUBLIC KEY`, định dạng mà Spring Security đọc trực tiếp).

## Quy tắc

- **Khóa riêng (`jwt-private.pem`) chỉ được mount vào `auth-service`.** Các service khác và Gateway chỉ nhận khóa công khai (`jwt-public.pem`).
- Không bao giờ commit khóa, không nhúng khóa vào Docker image; trên máy chủ mount dưới dạng secret chỉ đọc.
- Khóa production phải sinh riêng, không dùng lại khóa dev; khi nghi ngờ lộ khóa, sinh khóa mới và buộc đăng nhập lại (refresh token cũ bị thu hồi).
- Nên bật quét bí mật (ví dụ `gitleaks`) trong CI hoặc pre-commit để chặn commit nhầm.
