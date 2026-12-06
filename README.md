# Website thời trang nữ & Flash Sale — Microservices

Đồ án cuối môn *Lập trình Web 3* — **Nhóm 8**. Website thương mại điện tử thời trang nữ (biến thể màu/size, tồn kho, giỏ hàng, checkout, COD/thanh toán giả lập) kèm chức năng Flash Sale.

**Công nghệ:** Java 21, Spring Boot 3.x, Spring Cloud (Gateway, OpenFeign, LoadBalancer, Eureka), Spring Security (JWT), Spring Data JPA, Resilience4j, MySQL 8, Redis, RabbitMQ, React + Vite + TypeScript + Tailwind, Docker.

## Cấu trúc

```text
docs/              tài liệu nghiệp vụ, kiến trúc, DB, API, báo cáo, phân tích từng nghiệp vụ
libs/              platform-commons (chỉ mã kỹ thuật dùng chung)
services/          eureka-server, api-gateway, 5 service nghiệp vụ, notification-worker (tùy chọn)
frontend/          React + Vite + TypeScript + Tailwind
infrastructure/    Docker Compose, MySQL init, RabbitMQ, Redis, monitoring, dữ liệu seed, khóa dev
tests/             concurrency, load, e2e, resilience, reconciliation
scripts/           script phát triển và demo
```

Chi tiết và quy ước: **[docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md)**. Phần Flash Sale có thể tách rời: **[docs/flash-sale/README.md](docs/flash-sale/README.md)**. Vòng đời đơn hàng (thanh toán COD, đóng gói, giao hàng, hủy đơn, đổi trả): **[docs/business/ORDER_LIFECYCLE.md](docs/business/ORDER_LIFECYCLE.md)**. Bộ thiết kế v3.0 bắt đầu từ **[docs/business/README.md](docs/business/README.md)**; phạm vi từng nghiệp vụ: **[docs/business/DANH_MUC_NGHIEP_VU.md](docs/business/DANH_MUC_NGHIEP_VU.md)**; danh mục API: **[docs/api/API_CATALOG.md](docs/api/API_CATALOG.md)**.

## Bắt đầu

1. `cp .env.example .env` và đổi các giá trị `CHANGE_ME` (production-like: bắt đầu từ `.env.prod.example`). **Không commit `.env`.**
2. Sinh cặp khóa RS256 dev vào `infrastructure/keys/` (không commit).
3. Khởi tạo từng service bằng Spring Initializr theo `services/<tên>/README.md`, giữ nguyên cây thư mục có sẵn.
4. (Sau khi có `docker-compose.yml`) `docker compose up -d`; chạy cả Flash Sale: `docker compose --profile flash-sale up -d`.

> Hiện tại repository mới có **khung thư mục, tài liệu, Flyway migration (V1 baseline; V2, V3 cho Order và Inventory), truy vấn đối soát và bộ kiểm thử database**. Chưa có `pom.xml`, Dockerfile, `application.yml` hay mã Java.
