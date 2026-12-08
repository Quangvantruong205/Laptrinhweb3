# Website thời trang nữ & Flash Sale — Microservices

Đồ án cuối môn *Lập trình Web 3* — **Nhóm 8**. Website thương mại điện tử thời trang nữ (biến thể màu/size, tồn kho, giỏ hàng, checkout, COD/thanh toán giả lập) kèm chức năng Flash Sale.

**Công nghệ:** Java 21, Spring Boot 3.x, Spring Cloud (Gateway, OpenFeign, LoadBalancer, Eureka), Spring Security (JWT), Spring Data JPA, Resilience4j, MySQL 8, Redis, RabbitMQ, React + Vite + TypeScript + Tailwind, Docker.

## Cấu trúc

```text
docs/              tài liệu nghiệp vụ, kiến trúc, DB, API, báo cáo, phân tích từng nghiệp vụ
libs/              platform-commons (chỉ mã kỹ thuật dùng chung), platform-test (hạ tầng cho test)
services/          eureka-server, api-gateway, 5 service nghiệp vụ, notification-worker (tùy chọn)
frontend/          React + Vite + TypeScript + Tailwind
infrastructure/    Docker Compose, MySQL init, RabbitMQ, Redis, monitoring, dữ liệu seed, khóa dev
tests/             concurrency, load, e2e, resilience, reconciliation
scripts/           script phát triển và demo
```

Chi tiết và quy ước: **[docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md)**. Phần Flash Sale có thể tách rời: **[docs/flash-sale/README.md](docs/flash-sale/README.md)**. Vòng đời đơn hàng (thanh toán COD, đóng gói, giao hàng, hủy đơn, đổi trả): **[docs/business/ORDER_LIFECYCLE.md](docs/business/ORDER_LIFECYCLE.md)**. Bộ thiết kế v3.0 bắt đầu từ **[docs/business/README.md](docs/business/README.md)**; phạm vi từng nghiệp vụ: **[docs/business/DANH_MUC_NGHIEP_VU.md](docs/business/DANH_MUC_NGHIEP_VU.md)**; danh mục API: **[docs/api/API_CATALOG.md](docs/api/API_CATALOG.md)**.

## Bắt đầu

Chạy ở thư mục gốc repo (Windows: Git Bash). Chi tiết: **[infrastructure/README.md](infrastructure/README.md)**.

1. `./scripts/init-dev-env.sh`: tạo `.env` với mật khẩu ngẫu nhiên và cặp khóa JWT dev; chạy lại sau khi kéo code mới để thêm biến mới vào `.env`. Tài khoản admin dev nằm ở `AUTH_ADMIN_EMAIL` / `AUTH_ADMIN_PASSWORD`. **Không commit `.env` và khóa.** Production-like: bắt đầu từ `.env.prod.example`.
2. Chạy cả hệ thống: `docker compose up -d --build --wait` (thêm `--profile flash-sale` để chạy Flash Sale). Cửa hàng ở http://localhost:3000, trang quản trị ở http://localhost:3000/admin (tài khoản admin trong `.env`), Gateway ở http://localhost:8080. Dữ liệu mẫu: [infrastructure/seed/README.md](infrastructure/seed/README.md).
3. Hoặc chạy từng phần để phát triển: `docker compose up -d mysql redis rabbitmq`, `./mvnw install -DskipTests`, rồi chạy từng service, ví dụ `./mvnw -pl services/eureka-server spring-boot:run`. Frontend: `cd frontend && npm ci && npm run dev` (http://localhost:5173), gọi Gateway ở `VITE_API_BASE_URL` trong `.env` (mặc định `http://localhost:8080`).

> Hiện trạng và việc còn lại: **[docs/TASKS.md](docs/TASKS.md)** mục 0. Đã có nền tảng (thư viện dùng chung, Eureka, Gateway, bảo mật, CI), auth-service, product-service (có cache Redis), giao diện khách dùng API thật, trang quản trị (sản phẩm, danh mục, bộ sưu tập, người dùng) và Compose cho cả hệ thống; inventory, order và Flash Sale đang được viết.
