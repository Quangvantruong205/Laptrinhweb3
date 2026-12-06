# infrastructure

| Thư mục | Nội dung |
|---|---|
| `docker/` | `docker-compose.yml` (lõi) — Flash Sale chạy bằng profile `flash-sale`: `docker compose --profile flash-sale up -d` |
| `mysql/init/` | Tạo 5 database và tài khoản riêng cho từng service (mỗi service chỉ truy cập database của mình); chế độ `DB_ACCOUNT_MODE=single` (dev) hoặc `split` (production-like) |
| `rabbitmq/` | Exchange `commerce.events`, queue, DLQ (`definitions.json`) |
| `redis/` | Cấu hình Redis |
| `monitoring/` | Prometheus/Grafana (tùy chọn) |
| `seed/` | Dữ liệu demo: SQL và ảnh **tự tạo** (không dùng ảnh/tài sản của thương hiệu khác) |
| `keys/` | Cặp khóa RS256 cho môi trường dev — **không commit**; hướng dẫn sinh khóa ở `keys/README.md` |

## Quy tắc triển khai (từ ARCHITECTURE mục 14.1)

- Dockerfile multi-stage cho từng service; cấu hình qua `.env`.
- Mỗi service có `healthcheck`; `depends_on` dùng `condition: service_healthy`; `restart: unless-stopped`.
- Để chạy `--scale inventory-service=2`: **không** đặt `container_name`, **không** publish cổng host cho service nghiệp vụ (chỉ Gateway, frontend, Eureka dashboard).
- Giới hạn bộ nhớ JVM (ví dụ `-Xmx256m`) và `mem_limit`.

## Cấu hình và bí mật

- **Hai mẫu cấu hình:** `.env.example` (development) và `.env.prod.example` (production-like, không có giá trị mặc định dùng được). Sao chép thành `.env` rồi điền; **không commit** `.env`. `.gitignore` chặn `.env.*` (trừ hai mẫu), `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks` và mọi tệp trong `keys/`.
- **Phân biệt môi trường:** `SPRING_PROFILES_ACTIVE=dev|prod`; mỗi service có `application.yml` chung và `application-dev.yml` / `application-prod.yml`. Production tắt `fashion.payment.mock-endpoint.enabled` và job giả lập hãng vận chuyển (chỉ bật khi demo).
- **Tài khoản database:**
  - `single` (dev): mỗi service một tài khoản `<svc>_svc` đủ quyền trên database của mình.
  - `split` (production-like): `<svc>_migrate` (DDL, chỉ Flyway dùng lúc khởi động) và `<svc>_app` (chỉ SELECT/INSERT/UPDATE/DELETE, service chạy dùng; vẫn dùng được `SELECT ... FOR UPDATE SKIP LOCKED`). Đặt `DB_ACCOUNT_HOST` thành dải mạng container thay vì `%`. Cấu hình Spring: `spring.datasource.*` dùng tài khoản `_app`, `spring.flyway.user/password` dùng tài khoản `_migrate`.
  - Script từ chối mật khẩu rỗng hoặc có dấu `'`/`\`.
- **JWT:** khóa riêng chỉ mount vào `auth-service`; các service khác chỉ nhận khóa công khai. Trên máy chủ mount khóa dưới dạng secret chỉ đọc, không nhúng vào image.
- **Quét bí mật:** nên bật `gitleaks` (CI hoặc pre-commit) để chặn commit nhầm.
