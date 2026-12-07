# Cấu trúc dự án

Xây dựng từ bộ thiết kế v3.0 trong `docs/business/` và báo cáo tuần 1 của Nhóm 8. Không thay đổi quyết định thiết kế đã chốt: 5 service nghiệp vụ, database riêng, Eureka + Gateway, RabbitMQ, Redis, MySQL 8.

## 1. Cây thư mục

```text
fashion-ecommerce-flash-sale/
├── README.md  pom.xml  mvnw  .gitignore  .gitattributes  .editorconfig  .env.example  .env.prod.example
├── .dockerignore  .gitleaks.toml  .github/workflows/ci.yml   (CI: build + test + Spotless, lint/build frontend, image, gitleaks)
├── docs/
│   ├── README.md            mục lục tài liệu
│   ├── PROJECT_STRUCTURE.md
│   ├── business/        README · YEU_CAU_VA_DAP_UNG · DANH_MUC_NGHIEP_VU · ARCHITECTURE · ORDER_LIFECYCLE · DATABASE_DESIGN · DOI_CHIEU_ERD · CHANGELOG (bộ thiết kế v3.0)
│   ├── database/        schema-reference.sql (V1 baseline v2.1, đóng băng)
│   ├── api/             API_CATALOG.md (nguồn chuẩn) · public/ · internal/
│   ├── requirements/    đề bài cuối kỳ (SRS.md sẽ thêm)
│   ├── reports/         tuan-01/ (báo cáo tuần 1) …
│   ├── analysis/        01-tai-khoan-khach-hang … 18-danh-gia-san-pham
│   ├── flash-sale/      phạm vi, điểm chạm, phương án tách rời
│   └── diagrams/        reference/ecommerce_database_erd.svg (ERD tham khảo, không phải lược đồ dự án)
├── libs/
│   ├── platform-commons/     error · logging · security · web · messaging (chỉ mã kỹ thuật)
│   └── platform-test/        Testcontainers, token cho test (chỉ dùng ở scope test)
├── services/
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── auth-service/
│   ├── product-service/
│   ├── inventory-service/
│   ├── order-service/
│   ├── flash-sale-service/   ← có thể tách rời
│   └── notification-worker/  (tùy chọn)
├── frontend/                 React + Vite + TypeScript + Tailwind
├── infrastructure/
│   ├── docker/  mysql/init/  rabbitmq/  redis/  monitoring/  seed/  keys/
├── tests/
│   ├── concurrency/  load/  e2e/  resilience/  reconciliation/
└── scripts/              erd_compare.py (đối chiếu ERD với lược đồ đã nạp)
```

## 2. Bố cục chuẩn của một service

```text
<service>/
├── README.md                       trách nhiệm, bảng sở hữu, API, sự kiện, phụ thuộc
├── pom.xml                         image build từ infrastructure/docker/spring-service.Dockerfile (dùng chung)
└── src/
    ├── main/
    │   ├── java/com/fashionshop/<tên>/
    │   │   ├── <Tên>Application.java
    │   │   ├── config/             Security, Feign, Rabbit, Redis, Resilience4j
    │   │   ├── <tính-năng>/        một thư mục cho mỗi nhóm nghiệp vụ
    │   │   │   ├── api/            controller, request/response DTO
    │   │   │   ├── application/    use case / service điều phối giao dịch
    │   │   │   ├── domain/         entity, enum trạng thái, quy tắc nghiệp vụ
    │   │   │   └── infrastructure/ repository, client, mapper
    │   │   ├── outbox/  inbox/  messaging/   (Order, Inventory)
    │   │   └── common/             tiện ích riêng của service
    │   └── resources/
    │       ├── application.yml
    │       └── db/migration/       V1__… (Flyway)
    └── test/java/…  test/resources/
```

Gói gốc `com.fashionshop` là tên tạm; đổi bằng một lần tìm–thay khi khởi tạo dự án.

## 3. Các tính năng (package) trong từng service

| Service | Package tính năng |
|---|---|
| `auth-service` | `user`, `role`, `token`, `security` |
| `product-service` | `category`, `product`, `variant`, `image`, `attribute`, `collection`, `search`, `internal` |
| `inventory-service` | `location`, `stock`, `reservation`, `movement`, `expiry`, `reconciliation`, `internal`, **`flashsale/allocation`, `flashsale/userlimit`** |
| `order-service` | `cart`, `address`, `wishlist`, `order`, `payment` (`payment/api/callback`, `payment/infrastructure/mock`: cổng thanh toán giả lập, refund processor giả lập), `checkout/saga`, **`checkout/flashsale`**, **`fulfillment`**, **`shipment`** (`shipment/infrastructure/simulator`: job giả lập hãng vận chuyển), **`cancellation`**, **`returns`** (khung), `client` |
| `flash-sale-service` | `campaign`, `item`, `scheduler`, `allocationcoordinator`, `internal` |
| `api-gateway` | `filter`, `ratelimit`, `route`, `error`, `security` |

In đậm ở `inventory-service` và `checkout/flashsale` = phần Flash Sale có thể tắt. `fulfillment`, `shipment`, `cancellation`, `returns` là module **mới trong `order-service`** (không thêm microservice); trách nhiệm chi tiết ở `docs/business/ORDER_LIFECYCLE.md` mục 11. `returns` chỉ là khung (không dùng tên `return` vì là từ khóa Java). Bên Flash Sale, `allocationcoordinator` **điều phối** còn `inventory-service/flashsale/allocation` **thực thi** (xem `docs/business/DATABASE_DESIGN.md` mục 3.6). Tên package Java viết liền, không dùng dấu gạch ngang.

## 4. Ánh xạ nghiệp vụ → service → dữ liệu (theo báo cáo tuần 1)

| Nghiệp vụ | Service | Bảng chính | Gợi ý phân công (ARCHITECTURE §15.1) |
|---|---|---|---|
| Tài khoản, xác thực, phân quyền | auth-service | users, roles, user_roles, refresh_tokens | Thành viên A |
| Danh mục, sản phẩm, biến thể/SKU, ảnh, thuộc tính, bộ sưu tập | product-service | categories, products, product_variants, product_images, product_attributes, collections | A |
| Kho, tồn kho, giữ chỗ, allocation, nhật ký | inventory-service | inventory_stock, reservations, flash_sale_allocations, inventory_movements… | Thành viên B |
| Giỏ hàng, địa chỉ, đơn hàng, thanh toán (COD, hoàn tiền), đóng gói, vận chuyển giả lập, hủy đơn, khung đổi trả, saga | order-service | carts, cart_items, customer_addresses, orders, order_items, payment_attempts, checkout_sagas, shipments, order_status_history, return_requests, refunds | B |
| Chiến dịch Flash Sale | flash-sale-service | flash_sale_campaigns, flash_sale_items | B |
| Định tuyến, JWT, rate limit, đăng ký service | api-gateway, eureka-server | — | A |
| Giao diện khách và admin | frontend | — | A (cả hai khi tích hợp) |
| Test, tài liệu, demo | tests/, docs/ | — | Cả hai |

## 5. Quy tắc phụ thuộc

1. Service chỉ đọc/ghi **database của chính mình**; tài khoản DB riêng cho từng service (`infrastructure/mysql/init`).
2. Gọi giữa service: Feign đồng bộ tới `/internal/**` kèm service token, hoặc sự kiện RabbitMQ. Gateway **không** định tuyến `/internal/**`.
3. `libs/platform-commons` chỉ chứa mã kỹ thuật; **không** chia sẻ entity/DTO nghiệp vụ. Phía gọi tự định nghĩa DTO của Feign client.
4. Hướng gọi hợp lệ (theo `docs/api/API_CATALOG.md`): Order → Product, Inventory, Flash Sale · Flash Sale → Product, Inventory · Inventory → Product. Không có chiều ngược lại và không có vòng; danh sách này khớp với `trusted-callers` trong `application.yml` của service đích.
5. Frontend chỉ gọi `/api/**` qua Gateway.

## 6. Migration

- `V1__create_<tên>_schema.sql` ở mỗi service là **baseline khởi tạo**, trích nguyên văn từ `schema.sql` v2.1 (đã kiểm chứng).
- **V2 đã có:** `order-service/.../V2__order_fulfillment_shipment_payment_returns.sql` (tách `order_status`/`payment_status`, COD + `VOIDED`, `shipments`, `order_status_history`, `return_requests`, `refunds`) và `inventory-service/.../V2__reservation_restock.sql` (`RESTOCKED`, `RESTOCK`). Chạy V1 rồi V2 liền khi dựng database mới.
- **V3 đã có:** `inventory-service/.../V3__low_stock_threshold_and_movement_actor.sql` (ngưỡng sắp hết; người thực hiện và lý do trong nhật ký kho) và `order-service/.../V3__order_item_list_price.sql` (giá niêm yết trên dòng đơn). Chạy V1 → V2 → V3 liền khi dựng database mới.
- Không sửa migration đã chạy; thay đổi mới thêm `V4__…`. `docs/database/schema-reference.sql` là V1 đóng băng, không cập nhật.
- Mỗi migration mở đầu bằng `SET NAMES utf8mb4;` để hằng chuỗi trong ràng buộc CHECK luôn lưu theo utf8mb4, không phụ thuộc client chạy migration (đã kiểm chứng: thiếu dòng này thì CHECK bị lưu theo latin1).
- Tạo database và tài khoản bằng `infrastructure/mysql/init/01-create-databases.sh`.
- Truy vấn đối soát R1–R4 (kho) và O1–O5 (đơn hàng) ở `tests/reconciliation/`; kiểm thử database cho V2 ở `tests/db/`.
- Tài khoản DB: `DB_ACCOUNT_MODE=single` (dev) hoặc `split` (production-like: tài khoản migration có DDL, tài khoản runtime chỉ DML) — xem `infrastructure/README.md`.

## 7. Thứ tự khởi tạo (khớp kế hoạch 12 tuần, ưu tiên của nhóm)

1. Tuần 1: `infrastructure` (MySQL, Redis, RabbitMQ), `eureka-server`, `api-gateway`, `auth-service`, `libs/platform-commons`.
2. Tuần 2–3: `product-service` + giao diện danh mục.
3. Tuần 4: `inventory-service` (lõi, gồm restock) + `tests/concurrency/inventory`.
4. Tuần 5–6: `order-service` — checkout thường, COD, `payment`, `cancellation`, outbox/inbox, worker hết hạn.
5. Tuần 7: `fulfillment`, `shipment` (+ job giả lập), admin đơn, lịch sử trạng thái.
6. **Cổng quyết định Flash Sale** cuối tuần 7 (xem `docs/flash-sale/README.md`), rồi tuần 8–9: `flash-sale-service` và các package `flashsale/`.
7. Tuần 10–11: rate limit, cache, resilience, monitoring, test tải.
