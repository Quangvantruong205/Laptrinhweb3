# Danh sách công việc còn lại

**Cập nhật:** 07/12/2026  
**Căn cứ:** `business/ARCHITECTURE.md` §15–16 · `business/DANH_MUC_NGHIEP_VU.md` · `business/ORDER_LIFECYCLE.md` §14 · `api/API_CATALOG.md` · `flash-sale/README.md` · `business/YEU_CAU_VA_DAP_UNG.md`

Mỗi việc có một mã (ví dụ `INV-03`) dùng để giao việc, đặt tên nhánh, tạo issue và ghi vào PR.

**Ký hiệu**

- **A**: Gateway, Eureka, Auth, Product, frontend khách. **B**: Inventory, Order, Flash Sale, RabbitMQ (theo gợi ý ARCH §15.1). Trang quản trị tồn kho, đơn hàng, Flash Sale giao cho B để cân khối lượng.
- **Cỡ**: S ≤ ½ ngày · M 1–2 ngày · L 3–5 ngày.
- **Nghiệm thu**: mã kịch bản test phải đạt (T1–T17 và T53–T60 ở ARCH §16.2; T18–T52 ở ORDER_LIFECYCLE §14).
- **(nên có)**: làm nếu kịp. **(cắt được)**: bỏ trước tiên khi trễ, theo ARCH §15.3.

## 0. Hiện trạng

| Phần | Đã có | Còn thiếu |
|---|---|---|
| Tài liệu | Kiến trúc v3.0, danh mục nghiệp vụ, vòng đời đơn hàng, API catalog, thiết kế database, đối chiếu ERD, báo cáo tuần 1 và tuần 4 | SRS, sơ đồ của nhóm, báo cáo cuối kỳ, kịch bản demo chi tiết |
| Database | Flyway: auth V1–V2, product V1–V2, inventory V1–V3, order V1–V3, flashsale V1; `tests/db` 131/131 đạt; truy vấn R1–R4, O1–O5; seed `product_db` | Seed tồn kho, tài khoản, đơn mẫu (phần B của INF-08) |
| Backend | Maven multi-module (Spring Boot 3.5.16, Spring Cloud 2025.0.3, Maven Wrapper 3.10.2) cho 8 service và `platform-commons`; lớp main và `application.yml` từng service; cổng mặc định: eureka 8761, gateway 8080, auth 8081, product 8082, inventory 8083, order 8084, flash-sale 8085, notification 8086 (đổi bằng `SERVER_PORT`); `platform-commons` (ProblemDetail và mã lỗi, correlation ID, JWT resource server, service token, phân trang, `Clock`) và `platform-test` (Testcontainers, token cho test); bảo mật từng service (public path, trusted caller); Eureka có basic auth và profile `demo`; Gateway: route `lb://`, JWT, chặn `/internal/**`, header user, correlation ID, lỗi ProblemDetail, CORS, retry GET, công tắc Flash Sale; Spotless; **auth-service hoàn chỉnh (AUTH-01…06)**: đăng ký, đăng nhập RS256, refresh xoay vòng + phát hiện dùng lại, logout, hồ sơ, đổi mật khẩu, admin khóa/mở khóa, tài khoản admin từ `.env`; **product-service hoàn chỉnh (PRD-01…06, PRD-09)**: cây danh mục, tìm không dấu, lọc màu/size/giá, sắp xếp, phân trang, chi tiết có ảnh theo màu, bộ sưu tập cho trang chủ (FEATURED, BEST_SELLER, NEW_ARRIVALS), admin sản phẩm/biến thể/ảnh/danh mục/bộ sưu tập, nội bộ `variants/batch-get`; **cache Redis (PRD-07)**: chi tiết sản phẩm 10 phút, cây danh mục 1 giờ, "không tìm thấy" 60 giây, TTL cộng ngẫu nhiên, xoá cache sau commit khi admin sửa, Redis lỗi thì đọc DB | Mã nghiệp vụ (INV, ORD, FS…), COM-05…08, rate limit và circuit breaker ở Gateway (GW-04, GW-05) |
| Hạ tầng | `.env.example`, `.env.prod.example`, `scripts/init-dev-env.sh` và `gen-dev-keys.sh`; Compose lõi (MySQL 8.4 UTC, Redis 7.4, RabbitMQ 4.4) + file dev mở cổng trên `127.0.0.1`; `mysql/init` chế độ `single`/`split`; cấu hình Redis; Dockerfile dùng chung cho service Spring; **Compose cả hệ thống (INF-07)**: 8 service + frontend (Nginx chuyển `/api` sang gateway), profile `flash-sale`, chạy được `--scale` (T16 đạt), khoá JWT mount dạng secret, tài khoản `split` cho datasource/Flyway; CI GitHub Actions (build + test + Spotless, lint + build frontend, build thử image, gitleaks); seed sản phẩm hai bản (`infrastructure/seed`: tham chiếu theciu.vn và bản công khai ảnh Unsplash) | `rabbitmq/definitions.json` (INF-03), seed phần B của INF-08, monitoring; chạy CI lần đầu trên GitHub |
| Frontend | Vite + React 19 + TypeScript + Tailwind v4 + React Router 7 (lazy route, 404, khôi phục vị trí cuộn); đủ giao diện khách theo theciu.vn: trang chủ, danh sách/lọc danh mục/sắp xếp/phân trang, tìm kiếm, Sale + khối Flash Sale đếm ngược, Collections, chi tiết sản phẩm (ảnh, màu/size, size guide, tồn theo cửa hàng), giỏ hàng, checkout (phí giao, voucher, COD/chuyển khoản/cổng giả lập), đăng nhập/đăng ký, tài khoản (hồ sơ, sổ địa chỉ, đơn hàng), blog, giới thiệu, membership, chi nhánh, tuyển dụng, FAQ, 7 trang chính sách. **FE-02, FE-03:** API client qua Gateway (`shared/api`: gắn token, tự refresh, một lần refresh mỗi lúc kể cả giữa các tab, ProblemDetail → `ApiError`), TanStack Query, đăng ký/đăng nhập/đăng xuất và sửa hồ sơ qua Auth, `RequireAuth` cho `/account` và `/checkout`. **FE-04…06:** trang chủ, menu, danh sách/lọc/tìm kiếm, Sale, Collections và chi tiết sản phẩm đọc API Product qua Gateway; giỏ lưu theo biến thể (`variantId`). Flash Sale làm sau cùng nên `getFlashSale()` trả `null` (chưa có chiến dịch), trang Sale chỉ hiện sản phẩm giảm giá hoặc "Chương trình Sale off sắp diễn ra!"; tồn theo cửa hàng (chờ INV-07), giỏ và đơn còn dùng mock hoặc localStorage; đang dùng ảnh theciu.vn (`IMAGE_SOURCE = 'reference'`, seed `product_db.sql`). **ADM-01, ADM-02, ADM-05:** trang quản trị `/admin` (chặn khi không có `ROLE_ADMIN`): tổng quan, sản phẩm (lọc, tạo nháp, sửa thông tin và thuộc tính, biến thể, ảnh, đổi trạng thái, gắn bộ sưu tập), danh mục hai cấp, bộ sưu tập (thêm, sắp xếp sản phẩm), người dùng (lọc, khoá/mở khoá). FE-14 đã đủ các trang tĩnh | Nối API thật cho Flash Sale, tồn kho, giỏ, đơn, `Idempotency-Key`, trạng thái/hủy đơn, đổi mật khẩu, quản trị tồn kho và đơn hàng (ADM-03, ADM-04), test component |
| Kiểm thử | Test mức database; `./mvnw verify` 139 test: platform-commons, Testcontainers (MySQL, Redis, RabbitMQ), smoke test bảo mật và Flyway của 6 service, Eureka, Gateway (route, JWT, retry, correlation, CORS, công tắc Flash Sale), auth-service 32 test (T58, T59, refresh đồng thời), product-service 51 test (tìm kiếm, lọc, chi tiết, bộ sưu tập, admin, batch-get, cache T15); kiểm tra đầu-cuối Auth và Product qua Gateway; T16 (2 bản product-service qua Compose) | Test nghiệp vụ của service, concurrency, e2e, tải, resilience |

## 1. Quy ước làm việc

- Nhánh `main` luôn build được. Mỗi việc một nhánh `feat/<mã>-<mô-tả>` (ví dụ `feat/inv-03-reservation-batch`), mở PR, người còn lại review rồi mới merge.
- Commit dạng `<mã>: <nội dung>` (ví dụ `INV-03: giữ chỗ theo lô`). Tác giả commit là thành viên nhóm, không thêm trailer `Co-Authored-By`.
- Trước khi mở PR: `./mvnw verify` (gồm test và kiểm tra định dạng Spotless; sửa định dạng bằng `./mvnw spotless:apply`), trong `frontend/` chạy `npm run lint && npm run build`. CI (`.github/workflows/ci.yml`) chạy lại các bước này, build thử image eureka-server và quét bí mật bằng gitleaks.
- Chỉ viết comment khi lý do không tự thấy được từ code; không viết JSDoc lặp lại tên hàm, không comment chia mục.
- Đổi hợp đồng API thì sửa `docs/api/API_CATALOG.md` trong cùng PR. Frontend dựng trước bằng dữ liệu giả theo catalog, nối API thật khi backend xong.
- Không commit `.env`, `*.pem`. Trước khi chuyển repo sang công khai hoặc triển khai: đặt `IMAGE_SOURCE = 'demo'` trong `frontend/src/shared/config/site.ts` và nạp `infrastructure/seed/sql/product_db.demo.sql`; repo công khai thì bỏ dữ liệu tham chiếu (`product_db.sql`, `home/data/reference`). Ảnh và dữ liệu theciu.vn chỉ dùng để đối chiếu nội bộ.
- Sau mỗi bài test có ghi dữ liệu: chạy R1–R4 và O1–O5, kết quả phải là 0 dòng.

## 2. Lộ trình theo tuần

| Tuần | A | B | Điều kiện qua mốc |
|---|---|---|---|
| 1 | SET-01, SET-04, SET-05, INF-01, INF-02, INF-04…06, COM-01…04, COM-09, EUR-01, GW-01…03 | INF-03, COM-05…08 · chung: SET-02, SET-03 | Compose lõi chạy, service mẫu lên Eureka |
| 2 | AUTH-01…06, FE-01…03, INF-07 (thêm dần từng service) | INV-01, INV-03 kèm test đồng thời | **M1:** đăng ký/đăng nhập JWT qua Gateway |
| 3 | PRD-01…06, PRD-09, FE-04…06, INF-08 (phần sản phẩm) | INV-02, INV-04…08 | **M2:** duyệt, lọc, chọn màu/size |
| 4 | FE-14, ADM-01, ADM-02, ADM-05, PRD-07 | INV-09, INV-11, TEST-02 (phần kho), ADM-03, INF-08 (phần kho) | **M3:** T3, T38, T42 đạt; R1–R4 sạch |
| 5–6 | FE-07…12, TEST-05 | ORD-01…11 | **M4:** T3–T8, T23, T27–T28, T31–T35 |
| 7 | FE-16, FE-17, TEST-11, DOC-02, DOC-05 | ORD-12…17, ORD-20, ADM-04, NOTI-01, TEST-03, TEST-04 | **M5:** T18–T26, T36–T37, T43–T46, T49–T51 · cuối tuần: FS-00 |
| 8–9 | GW-06, FE-15, DOC-03, DOC-06 | INV-10, FS-01…05, FS-07, ORD-19, ADM-06, TEST-07, DOC-06 | **M6:** T1–T2, T11–T13, T39 |
| 10 | GW-04, GW-05, INF-10, PRD-08, FE-13, TEST-08 (T14–T17) | ORD-18, FS-06, TEST-06, TEST-08 (T7, T40) | **M7:** T14–T17, T40–T41 |
| 11 | TEST-09, DOC-04, DOC-06 | TEST-09, DOC-04, DOC-06 | Báo cáo có số liệu thô và kết quả đối soát |
| 12 | DOC-07…09, OPT-01 (nếu kịp) | DOC-07…09 | Đóng băng mã đầu tuần, tập demo ít nhất 2 lần |

DOC-01 (báo cáo tuần) làm hằng tuần, cả hai cùng viết.

Flash Sale làm sau cùng vì đụng tới giá, giỏ, đơn và tồn kho; trước đó frontend coi như không có chiến dịch nào.

## 3. Danh sách việc

### 3.1 Khởi động — SET

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| SET-01 | `git init`, repo GitHub để private, bảo vệ nhánh `main`, tạo issue cho từng mã trong tài liệu này | A | S | — | Repo không chứa `.env`, khóa, `node_modules`, `dist` |
| SET-02 | Chốt 12 câu hỏi Q1–Q12 (`DANH_MUC_NGHIEP_VU.md` §4), cập nhật tài liệu và `.env.example` | A+B | S | — | Không còn giá trị "giả định" |
| SET-03 | Cùng rà bất biến tồn kho, thứ tự khóa và vòng đời đơn trước khi code | A+B | S | — | Cả hai giải thích được luồng checkout |
| SET-04 | Maven multi-module: parent `pom.xml` (Java 21, Spring Boot 3.x, Spring Cloud BOM), 8 service + `platform-commons`, Maven Wrapper; khởi tạo theo `services/<tên>/README.md` | A | M | SET-01 | `./mvnw verify` chạy toàn repo |
| SET-05 | GitHub Actions: build + test backend, `npm ci && npm run build` frontend; gitleaks; Spotless/ESLint | A | S | SET-04 | CI xanh trên PR |

### 3.2 Hạ tầng — INF

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| INF-01 | `infrastructure/docker/docker-compose.yml` lõi: MySQL 8 (UTC), Redis, RabbitMQ + management; network, volume, healthcheck | A | M | SET-01 | 3 container `healthy` |
| INF-02 | Chạy thử `mysql/init/01-create-databases.sh` ở chế độ `single` và `split` | A | S | INF-01 | 5 database; mỗi tài khoản chỉ vào được database của mình |
| INF-03 | `rabbitmq/definitions.json`: exchange `commerce.events`, queue theo consumer, retry + DLQ | B | S | INF-01 | Khớp bảng sự kiện ARCH §7 |
| INF-04 | Cấu hình Redis (mật khẩu, `maxmemory-policy`) | A | S | INF-01 | — |
| INF-05 | Script sinh cặp khóa RS256 cho dev theo `infrastructure/keys/README.md` | A | S | — | Khóa bị `.gitignore` chặn |
| INF-06 | Dockerfile multi-stage dùng chung cho service Spring (Maven → JRE), `-Xmx256m`, healthcheck actuator | A | S | SET-04 | Image chạy được |
| INF-07 | Đưa 8 service + frontend vào Compose: không `container_name`, không publish cổng service nghiệp vụ, `depends_on: service_healthy`, `restart: unless-stopped`, `mem_limit`, profile `flash-sale` | A | M | INF-06, EUR-01 | `docker compose up --scale inventory-service=2` chạy; T16 |
| INF-08 | Seed demo: danh mục, khoảng 30 sản phẩm, biến thể, ảnh tự tạo (A); tồn kho 3 vị trí, tài khoản admin/user, vài đơn mẫu (B) | A+B | M | PRD-01, INV-01 | Nạp được từ máy sạch |
| INF-09 | Script trong `scripts/`: up, down, reset database, seed, chạy R1–R4/O1–O5 | B | S | INF-07 | — |
| INF-10 | Prometheus + Grafana: scrape actuator, dashboard request/latency/DLQ (cắt được) | A | M | INF-07 | — |

### 3.3 Thư viện dùng chung — COM (`libs/platform-commons`)

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| COM-01 | `ProblemDetail` + bảng mã lỗi, exception handler chung, lỗi validation | A | M | SET-04 | Đúng định dạng lỗi ở API catalog §1 |
| COM-02 | Correlation ID: nhận `X-Correlation-Id`, đưa vào MDC (`traceId`), log JSON, log request; chuyển tiếp qua Feign và header RabbitMQ | A | S | SET-04 | Một traceId xuyên Gateway → service → consumer |
| COM-03 | Resource server JWT RS256 bằng khóa công khai, map `ROLE_USER`/`ROLE_ADMIN`, lấy user hiện tại | A | M | INF-05 | 401/403 đúng |
| COM-04 | Token nội bộ giữa service (HMAC, TTL ≤ 5 phút, mỗi service gọi một secret) + interceptor Feign; bảo vệ `/internal/**` | A | M | COM-03 | Gọi `/internal/**` thiếu token → 401 |
| COM-05 | Feign: truyền traceId, `ErrorDecoder` → ProblemDetail, mặc định Resilience4j (timeout, retry, circuit breaker) | B | M | COM-01 | — |
| COM-06 | Transactional outbox: ghi cùng giao dịch, publisher `SKIP LOCKED` + publisher confirm, dọn dòng cũ sau 7 ngày | B | L | INF-03 | Tắt RabbitMQ rồi bật lại không mất sự kiện |
| COM-07 | Inbox `(consumer_name, message_id)` cùng giao dịch; retry có backoff → DLQ; log/metric khi DLQ > 0 | B | M | COM-06 | T8 |
| COM-08 | Idempotency-Key: lưu khóa + `request_hash` + phản hồi; khác body → `422 IDEMPOTENCY_KEY_REUSED` | B | M | COM-01 | T4, T5 |
| COM-09 | Phân trang, `Clock` UTC, cấu hình Jackson, base test Testcontainers (MySQL, Redis, RabbitMQ) | A | S | SET-04 | — |

### 3.4 Eureka và API Gateway — EUR, GW

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| EUR-01 | Eureka Server (dashboard có basic auth), cấu hình client chung; profile demo: lease ngắn, tắt self-preservation | A | S | SET-04 | Tắt một instance thấy bị loại nhanh |
| GW-01 | Route `lb://` cho 5 service theo API catalog, CORS cho frontend, timeout | A | M | EUR-01 | Gọi được mọi API qua Gateway |
| GW-02 | Filter JWT: kiểm tra chữ ký/hạn, `/api/v1/admin/**` cần `ROLE_ADMIN`, chặn `/internal/**` từ ngoài, chuyển thông tin user xuống service | A | M | COM-03, GW-01 | 401/403 (demo bước 3); T51 |
| GW-03 | Tạo `X-Correlation-Id` nếu chưa có, access log, lỗi thống nhất dạng ProblemDetail (kể cả 503 khi service chết) | A | S | COM-02, GW-01 | — |
| GW-04 | Rate limit bằng Redis theo IP và user; ngưỡng riêng cho login, checkout, flash sale; `429 RATE_LIMITED` + `Retry-After` | A | M | INF-04, GW-02 | T14 |
| GW-05 | Circuit breaker + fallback cho các route đọc | A | S | GW-01 | T17 |
| GW-06 | Route Flash Sale bật/tắt theo công tắc | A | S | GW-01, FS-01 | Tắt cờ: route biến mất, lõi vẫn chạy |

### 3.5 Auth Service — AUTH

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| AUTH-01 | Khởi tạo service, Flyway V1, entity user/role/refresh token, seed role và tài khoản admin | A | M | SET-04, INF-01 | Service lên Eureka |
| AUTH-02 | Đăng ký (validate, BCrypt), đăng nhập trả access token RS256 15 phút + refresh token | A | M | AUTH-01, INF-05 | Đăng nhập qua Gateway |
| AUTH-03 | Refresh xoay vòng; dùng lại token đã thu hồi → thu hồi cả họ token; logout | A | M | AUTH-02 | — |
| AUTH-04 | `GET/PUT /users/me`, đổi mật khẩu (thu hồi mọi refresh token) | A | S | AUTH-02 | T58 |
| AUTH-05 | Admin: danh sách user, đổi trạng thái `ACTIVE`/`LOCKED`/`DISABLED` | A | S | AUTH-02 | T59 |
| AUTH-06 | Unit + integration test cho các luồng trên | A | M | AUTH-02…05 | — |

### 3.6 Product Service — PRD

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| PRD-01 | Khởi tạo service, Flyway V1, entity danh mục/sản phẩm/ảnh/thuộc tính/biến thể/bộ sưu tập | A | M | SET-04, INF-01 | — |
| PRD-02 | `GET /products`: tìm không dấu, lọc danh mục/màu/size/giá, sắp xếp, phân trang | A | M | PRD-01 | — |
| PRD-03 | `GET /products/{slug}`: ảnh (theo màu), thuộc tính, biến thể | A | S | PRD-01 | — |
| PRD-04 | Cây danh mục, bộ sưu tập, danh sách cho trang chủ (hàng mới, bán chạy chọn tay theo Q9, đang giảm giá) | A | S | PRD-01 | Thay được dữ liệu tĩnh của trang chủ |
| PRD-05 | Admin: tạo/sửa sản phẩm (từ `DRAFT`), danh mục, bộ sưu tập, biến thể (màu, size, SKU, giá), ảnh bằng URL | A | L | PRD-01 | — |
| PRD-06 | Nội bộ `POST /internal/v1/variants/batch-get` (snapshot giá, SKU, màu, size, ảnh, trạng thái) | A | S | PRD-01, COM-04 | Order, Inventory, Flash Sale gọi được |
| PRD-07 | Cache Redis cho danh mục và chi tiết sản phẩm; xóa cache khi admin sửa | A | M | PRD-03, PRD-05 | T15 |
| PRD-08 | Sản phẩm liên quan (nên có) | A | S | PRD-02 | — |
| PRD-09 | Unit + integration test | A | M | PRD-02…06 | — |

### 3.7 Inventory Service — INV

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| INV-01 | Khởi tạo service, Flyway V1–V3, entity stock/reservation/movement/location; 1 kho online + 2 cửa hàng demo | B | M | SET-04, INF-01 | Migration chạy sạch trên database mới |
| INV-02 | Admin: nhập tồn ban đầu (xác minh biến thể qua PRD-06, có `Idempotency-Key`), xem 4 bucket, danh sách vị trí | B | M | INV-01, PRD-06 | — |
| INV-03 | `POST /internal/v1/reservations/batch`: giữ chỗ cả đơn, tất cả hoặc không, khóa theo thứ tự toàn cục, loại `NORMAL` | B | L | INV-01, COM-04 | T3, T6; viết test đồng thời trước |
| INV-04 | Xác nhận và trả hàng theo lô cho cả đơn và theo từng reservation; dòng hết hạn → `RESERVATION_EXPIRED` | B | M | INV-03 | T42, T53 |
| INV-05 | Worker hết hạn giữ chỗ (`SKIP LOCKED`), outbox `inventory.reservation-expired` | B | M | INV-03, COM-06 | T12 |
| INV-06 | Consumer `order.cancelled`, `order.expired`, `order.confirmed` qua inbox: `HELD → RELEASED`, `CONFIRMED → RESTOCKED` | B | M | INV-04, COM-07 | T8, T38, T40 |
| INV-07 | `GET /inventory/availability` theo ngưỡng; đặt `lowStockThreshold`; danh sách sắp hết | B | S | INV-01 | T56 |
| INV-08 | Điều chỉnh kho (bắt buộc lý do, không làm âm kho thường, `adjustmentId` idempotent), nhật ký kho | B | M | INV-01 | T54, T55 |
| INV-09 | Đối soát R1–R4 (job, endpoint admin hoặc script) | B | S | INV-04 | R1–R4 trả 0 dòng |
| INV-10 | Phần kho của Flash Sale (sau FS-00): `flash-allocations` + close, reservation `FLASH_SALE`, giới hạn theo người dùng, công tắc `fashion.features.flash-sale.enabled` | B | L | INV-03, FS-00 | T1, T2, T11, T39 |
| INV-11 | Unit + integration test | B | M | INV-03…08 | — |

### 3.8 Order Service — ORD

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| ORD-01 | Khởi tạo service, chạy liền Flyway V1–V3; giỏ hàng (bắt buộc đăng nhập theo Q5, giới hạn theo Q6) | B | M | SET-04, INF-01 | — |
| ORD-02 | Sổ địa chỉ: thêm, sửa, xóa, đặt mặc định (Q7) | B | S | ORD-01 | — |
| ORD-03 | `POST /orders` đơn thường: Idempotency-Key, snapshot giá qua PRD-06 (`list_price`), giữ chỗ qua INV-03, tạo đơn (TX2), phí giao theo Q1 | B | L | ORD-01, COM-08, INV-03, PRD-06 | T4, T5, T6, T57 |
| ORD-04 | Job phục hồi saga: đơn kẹt giữa giữ chỗ và TX2 → release/restock | B | M | ORD-03 | T7 |
| ORD-05 | COD: đơn `CONFIRMED` + `AWAITING_COLLECTION`, attempt COD, shipment `PENDING`, reservation `CONFIRMED` ngay | B | M | ORD-03, INV-04 | T9, T23 |
| ORD-06 | Thanh toán online giả lập: `POST /orders/{id}/payments`, trang cổng approve/decline, callback ký HMAC, xác nhận theo lô; lối tắt `mock-payment` chỉ bật ở dev | B | L | ORD-03, INV-04 | T27, T29, T30, T60 |
| ORD-07 | Consumer `inventory.reservation-expired`: `PENDING_PAYMENT → EXPIRED` + `VOIDED` | B | S | ORD-06, COM-07 | T10, T28 |
| ORD-08 | Ba máy trạng thái (order, payment, shipment), kiểm tra chuyển hợp lệ, lịch sử, `displayStatus`, `allowedActions` | B | M | ORD-01 | T18–T22 |
| ORD-09 | Khách: danh sách, chi tiết, tracking đơn của mình | B | S | ORD-08 | T51 |
| ORD-10 | Hủy đơn (khách và admin) trước `PACKED`, lý do theo Q12, outbox `order.cancelled` | B | M | ORD-08, COM-06 | T31–T33, T35, T37 |
| ORD-11 | Hoàn tiền giả lập `REFUND_PENDING → REFUNDED`; admin thử lại hoàn tiền lỗi | B | M | ORD-10 | T34, T41 |
| ORD-12 | Admin chuyển trạng thái vận đơn (`expectedStatus`); thu COD khi `DELIVERED`; giao thất bại 3 lần → `RETURNED_TO_SENDER` → hủy + trả kho | B | L | ORD-08 | T19–T21, T24–T26, T46 |
| ORD-13 | Job giả lập hãng vận chuyển (`SKIP LOCKED`, `step-seconds`, `failure-rate`) | B | M | ORD-12 | T43–T45 |
| ORD-14 | Admin: hàng đợi đơn lọc theo 3 trạng thái, chi tiết, lịch sử | B | M | ORD-08 | — |
| ORD-15 | Rà đủ sự kiện ở ARCH §7: `order.created/confirmed/paid/cancelled/expired/completed`, `shipment.status-changed`, `refund.succeeded` | B | S | ORD-05…13 | — |
| ORD-16 | Khung đổi trả: khi tắt cờ trả `501 FEATURE_NOT_AVAILABLE` | B | S | ORD-08 | T47, T48 |
| ORD-17 | Đối soát O1–O5 và đối chiếu chéo `order_db` ↔ `inventory_db` | B | S | ORD-10, INV-09 | T49, T50 |
| ORD-18 | Wishlist (nên có, cắt được) | B | S | ORD-01 | — |
| ORD-19 | `POST /orders/flash-sale` (sau FS-00): validate qua Flash Sale, giữ chỗ `FLASH_SALE` | B | M | ORD-03, FS-05, INV-10 | T1, T2 |
| ORD-20 | Unit + integration test | B | L | ORD-03…14 | — |

### 3.9 Flash Sale — FS

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| FS-00 | Cổng quyết định cuối tuần 7: lõi đạt T3–T8, T18–T35, T49 → làm tiếp mức A; chưa đạt → mức B hoặc C (`flash-sale/README.md` §3, §5) | A+B | S | ORD-13 | Ghi quyết định vào báo cáo tuần |
| FS-01 | Khởi tạo service, Flyway V1; admin tạo chiến dịch `DRAFT`, thêm item (bất biến sau `DRAFT`) | B | M | FS-00 | — |
| FS-02 | Publish: `allocationcoordinator` gọi INV-10, lưu `allocation_status`, thử lại; đủ → `SCHEDULED` | B | M | FS-01, INV-10 | T13 |
| FS-03 | Lịch `SCHEDULED → ACTIVE → ENDED`; đóng/hủy chiến dịch → đóng phân bổ | B | M | FS-02 | T11 |
| FS-04 | API khách: chiến dịch đang chạy (cache 5–10 giây), chi tiết chiến dịch | B | S | FS-01 | — |
| FS-05 | Nội bộ `validate` cho Order; ngoài khung giờ → `CAMPAIGN_NOT_ACTIVE` | B | S | FS-01 | — |
| FS-06 | Admission bằng Redis (cắt được) | B | M | FS-03 | — |
| FS-07 | Unit + integration test | B | M | FS-02…05 | — |

### 3.10 Notification Worker — NOTI (nên có)

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| NOTI-01 | Nhận `order.created/paid/cancelled/completed`, `shipment.status-changed`, `refund.succeeded` qua inbox → ghi log email giả lập (hoặc MailHog) | B | M | COM-07, ORD-15 | Thấy thông báo trong log khi demo |

### 3.11 Frontend khách — FE

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| FE-01 | React Router, layout chung, trang 404, cuộn lên đầu khi đổi trang | A | S | — | Liên kết trên header/footer mở đúng trang |
| FE-02 | API client qua Gateway: gắn access token, tự refresh khi 401, đọc ProblemDetail để báo lỗi; TanStack Query; biến `VITE_API_BASE_URL` | A | M | FE-01 | — |
| FE-03 | Đăng nhập, đăng ký, đăng xuất, route cần đăng nhập, trạng thái người dùng trên header | A | M | FE-02, AUTH-03 | — |
| FE-04 | Trang danh sách: danh mục, ô tìm kiếm trên header, lọc màu/size/giá, sắp xếp, phân trang; trang Sale và Collections | A | L | PRD-02, PRD-04 | — |
| FE-05 | Trang chi tiết: thư viện ảnh, chọn màu/size, size guide, tình trạng theo cửa hàng, thêm vào giỏ, mua ngay | A | L | PRD-03, INV-07 | Thêm đúng biến thể vào giỏ |
| FE-06 | Trang chủ đọc dữ liệu từ API thay cho dữ liệu tĩnh | A | S | PRD-04 | — |
| FE-07 | Giỏ hàng: số lượng trên header, trang giỏ, đổi số lượng, xóa dòng | A | M | ORD-01 | — |
| FE-08 | Sổ địa chỉ trong trang tài khoản | A | S | ORD-02 | — |
| FE-09 | Checkout: địa chỉ, phương thức giao (phí theo Q1), COD hoặc online, gửi `Idempotency-Key`, xử lý hết hàng | A | L | ORD-03, ORD-05 | Bấm đặt hai lần chỉ tạo một đơn |
| FE-10 | Trang cổng thanh toán giả lập (`features/mock-gateway`) | A | S | ORD-06 | — |
| FE-11 | Đơn của tôi: danh sách, chi tiết 3 trạng thái + `displayStatus`, dòng thời gian, hủy đơn có lý do | A | M | ORD-09, ORD-10 | — |
| FE-12 | Hồ sơ cá nhân, đổi mật khẩu | A | S | AUTH-04 | — |
| FE-13 | Wishlist (nên có) | A | S | ORD-18 | — |
| FE-14 | Trang tĩnh: giới thiệu, FAQ, chính sách, hệ thống cửa hàng, blog | A | M | FE-01 | — |
| FE-15 | Flash Sale: trang chiến dịch, đếm ngược, hết suất, mua flash; cờ `VITE_FEATURE_FLASH_SALE`; có chiến dịch thì tab ON SALE ở trang chủ không hiện "Chương trình Sale off sắp diễn ra!" (trang Sale đã làm) | A | M | FS-04, ORD-19 | — |
| FE-16 | Hoàn thiện: trạng thái tải/lỗi/rỗng, responsive, a11y cơ bản; đặt `IMAGE_SOURCE = 'demo'` và nạp seed `product_db.demo.sql` trước khi công khai | A | M | FE-04…11 | — |
| FE-17 | Dockerfile frontend (build → Nginx, proxy `/api` sang Gateway) | A | S | INF-06 | — |

### 3.12 Frontend quản trị — ADM

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| ADM-01 | Layout trang quản trị, chặn khi không có `ROLE_ADMIN` | A | S | FE-03 | — |
| ADM-02 | Sản phẩm: danh sách, tạo/sửa, danh mục, bộ sưu tập, biến thể, ảnh, đánh dấu bán chạy | A | L | PRD-05 | — |
| ADM-03 | Tồn kho: 4 bucket theo vị trí, sắp hết, đặt ngưỡng, nhập tồn ban đầu, điều chỉnh có lý do, nhật ký | B | M | INV-02, INV-07, INV-08 | — |
| ADM-04 | Đơn hàng: lọc theo 3 trạng thái, chi tiết, chuyển trạng thái vận đơn, hủy, thử lại hoàn tiền, lịch sử | B | L | ORD-11, ORD-12, ORD-14 | — |
| ADM-05 | Người dùng: danh sách, khóa/mở khóa | A | S | AUTH-05 | — |
| ADM-06 | Flash Sale: chiến dịch, item, publish, đóng | B | M | FS-03 | — |

### 3.13 Kiểm thử — TEST

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| TEST-01 | Khung test hệ thống: chọn công cụ (JUnit + REST-assured hoặc Python cho concurrency/e2e, k6 cho tải), tự chạy R1–R4/O1–O5 sau mỗi bài | A+B | M | INF-07 | Một lệnh chạy được cả bộ |
| TEST-02 | `tests/concurrency/inventory`: T3, T4, T5, T6, T8, T12 | B | M | INV-03…06, ORD-03 | — |
| TEST-03 | `tests/e2e/order-lifecycle`: T18–T35, T37, T40–T41, T43–T48, T50–T51 | B | L | ORD-03…17 | — |
| TEST-04 | `tests/concurrency/order`: T36, T37, T46 qua API | B | M | ORD-10, ORD-12, ORD-13 | — |
| TEST-05 | `tests/e2e`: đăng nhập, duyệt, giỏ, checkout thường, COD, thanh toán; T9, T10 | A | M | FE-09, ORD-06 | — |
| TEST-06 | T53–T57, T60 (B) và T58–T59 (A) ở mức service | A+B | M | INV-08, ORD-06, AUTH-05 | — |
| TEST-07 | `tests/concurrency/flash-sale`: T1, T2, T11, T13, T39 | B | M | FS-03, ORD-19 | T1: đúng 20 giữ chỗ, 130 `SOLD_OUT` |
| TEST-08 | `tests/resilience`: T14–T17 (A), T7 và T40 (B); tắt instance, RabbitMQ, Redis | A+B | M | INF-07, GW-04, GW-05 | — |
| TEST-09 | `tests/load/k6`: checkout thường và flash sale; ghi cấu hình máy, số instance, số VU, thời gian chạy; giữ số liệu thô | A+B | M | TEST-01 | Đủ số liệu cho chương 7 |
| TEST-10 | Chạy lại `tests/db` mỗi khi sửa migration | B | S | — | Giữ 131/131 |
| TEST-11 | Test component frontend (Vitest + Testing Library): chọn biến thể, giỏ, checkout | A | S | FE-05, FE-09 | — |

### 3.14 Tài liệu, báo cáo, demo — DOC

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| DOC-01 | Báo cáo tuần 2–12 (`docs/reports/tuan-xx`) | A+B | S/tuần | — | — |
| DOC-02 | `docs/requirements/SRS.md` từ tài liệu nghiệp vụ | A | M | SET-02 | — |
| DOC-03 | Sơ đồ của nhóm (`docs/diagrams`): container, sequence checkout/COD/hủy/Flash Sale, ERD từng service | A+B | M | — | — |
| DOC-04 | OpenAPI (springdoc) cho từng service + bộ Postman/Bruno dùng khi demo | A+B | S | các API | — |
| DOC-05 | README: chạy từ máy sạch (yêu cầu, `.env`, khóa, `docker compose up`, tài khoản demo) | A | S | INF-07 | Người ngoài làm theo chạy được |
| DOC-06 | Báo cáo cuối kỳ (YEU_CAU_VA_DAP_UNG §4): A viết chương 1, 2, 6 và phần JWT/Gateway/cache/rate limit của chương 5; B viết chương 3, 4, 7 và phần RabbitMQ/outbox/saga của chương 5; cùng viết chương 8 và phụ lục phân công | A+B | L | bắt đầu từ tuần 8 | Có số liệu đo thật và phần hạn chế |
| DOC-07 | `docs/demo.md` theo kịch bản 12 bước (YEU_CAU_VA_DAP_UNG §5), dữ liệu demo dựng sẵn, tập ít nhất 2 lần, quay video dự phòng | A+B | M | INF-08 | — |
| DOC-08 | Ôn phản biện (YEU_CAU_VA_DAP_UNG §6); mỗi người giải thích được checkout và Flash Sale | A+B | S | — | — |
| DOC-09 | Danh sách kiểm tra trước ngày nộp (YEU_CAU_VA_DAP_UNG §7) | A+B | S | tất cả | Mọi mục đã đánh dấu |

### 3.15 Tùy chọn và Phase 2

| Mã | Việc | Người | Cỡ | Cần trước | Nghiệm thu |
|---|---|---|---|---|---|
| OPT-01 | Triển khai cloud: 1 VM, Docker, Caddy HTTPS, firewall chỉ mở 80/443 (cắt đầu tiên) | A | M | INF-07, FE-16 | Truy cập được qua HTTPS |

Phase 2 chỉ bắt đầu khi MVP đạt nghiệm thu, theo thứ tự: báo cáo thống kê → mã giảm giá → email thông báo → đánh giá sản phẩm → đổi trả đầy đủ; sau đó xác minh email, quên mật khẩu, giỏ khách vãng lai, thông báo trong ứng dụng, lịch sử giá, nhật ký thao tác admin.

## 4. Phân công tóm tắt

| Mảng | A | B |
|---|---|---|
| Nền tảng | SET-01, SET-04, SET-05, INF-01, 02, 04…07, 10, COM-01…04, 09 | INF-03, INF-09, COM-05…08 |
| Service | EUR, GW, AUTH, PRD | INV, ORD, FS, NOTI |
| Frontend | FE-01…17, ADM-01, 02, 05 | ADM-03, 04, 06 |
| Kiểm thử | AUTH-06, PRD-09, TEST-05, TEST-11; phần A của TEST-06, TEST-08 | INV-11, ORD-20, FS-07, TEST-02…04, TEST-07, TEST-10; phần B của TEST-06, TEST-08 |
| Chung | SET-02, SET-03, INF-08, TEST-01, TEST-09, FS-00, DOC-01…09 | |

Mỗi PR do người còn lại review, để cả hai đều nắm luồng checkout và Flash Sale khi phản biện.

## 5. Làm song song

- Tuần 1: A dựng nền (SET, INF, Eureka, Gateway, Auth); B làm COM-05…08 rồi INV-01, INV-03 kèm test đồng thời, chỉ cần SET-04 và INF-01.
- B không phải đợi Product: dùng stub (WireMock) cho `variants/batch-get` đến khi PRD-06 xong.
- Frontend không phải đợi backend: dựng trang bằng dữ liệu giả theo API catalog (MSW), nối API thật ở cuối mỗi mốc.
- Điểm phải chờ nhau: COM-01, COM-03, COM-04 (A) trước khi B gọi Feign giữa các service; ORD-03 cần INV-03 và PRD-06; FE-09 cần ORD-03; FS-02 cần INV-10.

## 6. Khi trễ tiến độ

Cắt theo ARCH §15.3, từ trên xuống: OPT-01 → INF-10 → PRD-08 → bộ sưu tập trang chủ → bảng tồn kho theo cửa hàng (phần hiển thị ở FE-05) → wishlist (ORD-18, FE-13) → FS-06. Không cắt: kiến trúc Microservices, Eureka + Gateway, JWT, OpenFeign, RabbitMQ, Redis (cache + rate limit), logging và xử lý lỗi, Docker, các bất biến tồn kho.
