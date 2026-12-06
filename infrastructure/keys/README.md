# infrastructure/keys

Khóa ký JWT (RS256) cho **môi trường phát triển**. Thư mục này chỉ giữ `.gitkeep` và tệp này trong Git; mọi tệp khóa đều bị `.gitignore` chặn.

## Sinh cặp khóa dev

```bash
cd infrastructure/keys
openssl genpkey -algorithm RSA -out jwt-private.pem -pkeyopt rsa_keygen_bits:2048
openssl rsa -pubout -in jwt-private.pem -out jwt-public.pem
chmod 600 jwt-private.pem
```

## Quy tắc

- **Khóa riêng (`jwt-private.pem`) chỉ được mount vào `auth-service`.** Các service khác và Gateway chỉ nhận khóa công khai (`jwt-public.pem`).
- Không bao giờ commit khóa, không nhúng khóa vào Docker image; trên máy chủ mount dưới dạng secret chỉ đọc.
- Khóa production phải sinh riêng, không dùng lại khóa dev; khi nghi ngờ lộ khóa, sinh khóa mới và buộc đăng nhập lại (refresh token cũ bị thu hồi).
- Nên bật quét bí mật (ví dụ `gitleaks`) trong CI hoặc pre-commit để chặn commit nhầm.
