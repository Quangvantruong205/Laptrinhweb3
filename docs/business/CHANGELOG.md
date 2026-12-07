# Lịch sử thay đổi bộ thiết kế

Hai dòng phiên bản độc lập: **bộ tài liệu** (v2.x, v3.x — theo nội dung) và **lược đồ** (theo migration Flyway của từng service, xem `DATABASE_DESIGN.md` §10).

## v3.1 — 07/12/2026: hợp đồng chi tiết của Auth

Chốt các chi tiết còn để ngỏ khi triển khai AUTH-01…06; không đổi quyết định đã có.

| # | Thay đổi | Lý do |
|---|---|---|
| 1 | Mã lỗi Auth trong `ARCHITECTURE.md` §8.2 | Bảng mã lỗi chưa có mã của Auth |
| 2 | Payload Auth trong `API_CATALOG.md` §2: đăng ký trả cặp token (`201`), đổi mật khẩu trả cặp token mới, logout kết thúc họ token của phiên | Catalog mới chỉ liệt kê endpoint |
| 3 | Mật khẩu 8–72 byte UTF-8 | BCrypt chỉ đọc 72 byte; Spring Security từ chối chuỗi dài hơn thay vì cắt |
| 4 | Refresh token 7 ngày (`JWT_REFRESH_TTL_DAYS`), lưu SHA-256 của 32 byte ngẫu nhiên | Thời hạn chưa được chốt |
| 5 | Migration auth **V2** seed `ROLE_USER`, `ROLE_ADMIN`; tài khoản admin tạo lúc khởi động từ biến môi trường | Không để mật khẩu hay hash của mật khẩu biết trước trong Git |
| 6 | Admin không đổi được trạng thái tài khoản của chính mình | Tránh khóa nhầm admin duy nhất |

## v3.0 — 05/12/2026: thiết kế hoàn chỉnh

Hợp nhất mọi phân tích, rà soát và quyết định thành một bộ thiết kế thống nhất. Không thêm microservice, không đổi quyết định đã chốt.

| # | Thay đổi | Lý do / nguồn |
|---|---|---|
| 1 | Tài liệu mới `DOI_CHIEU_ERD.md`: đối chiếu 41 bảng của ERD tham khảo với lược đồ, quyết định MVP / Phase 2 / Không triển khai cho từng nghiệp vụ, 6 điểm kiểm tra trọng tâm | Yêu cầu đối chiếu ERD (ERD chỉ để tham khảo, không gộp thành database chung) |
| 2 | Tài liệu mới `DANH_MUC_NGHIEP_VU.md`: 18 nghiệp vụ, sở hữu, phạm vi, dữ liệu, 12 câu hỏi cần xác nhận | Khung phân tích nghiệp vụ 17 mục của nhóm + đánh giá sản phẩm từ ERD |
| 3 | Tài liệu mới `docs/api/API_CATALOG.md`: nguồn chuẩn cho mọi endpoint (công khai, admin, nội bộ) | Gom API đang rải ở nhiều tài liệu |
| 4 | Migration `inventory` **V3**: `low_stock_threshold`; nhật ký kho có `actor_type`, `actor_id`, `note`; `reference_id` bắt buộc; CHECK điều chỉnh kho phải có admin và lý do | ERD: `low_stock_threshold`, `created_by`, `note`; trạng thái "Sắp hết" chưa có ngưỡng; điều chỉnh kho không kiểm toán được |
| 5 | Migration `order` **V3**: `order_items.list_price` (≥ `unit_price`) | ERD: giá niêm yết trên dòng đơn; đơn Flash Sale cần giá gốc để hiển thị và báo cáo |
| 6 | Quy tắc điều chỉnh kho thủ công (`DATABASE_DESIGN.md` §5.9) và trạng thái tồn kho công khai theo ngưỡng (§3.3) | Hai điểm trước đây chỉ có tên, chưa có quy tắc |
| 7 | Xác nhận giữ hàng **theo lô cho cả đơn** (`/internal/v1/orders/{orderId}/reservations/confirm`) | Xác nhận từng dòng có thể để lại đơn nửa xác nhận nửa hết hạn |
| 8 | Bắt đầu thanh toán + cổng thanh toán giả lập ký HMAC | Thiết kế cũ có callback ký HMAC nhưng chưa có ai gửi callback ngoài môi trường dev |
| 9 | API tài khoản: hồ sơ, đổi mật khẩu, admin khóa/mở khóa; API admin sản phẩm, ảnh, danh mục, bộ sưu tập; danh sách sắp hết, nhật ký kho | Hoàn thiện nghiệp vụ 1, 2, 9, 15 |
| 10 | Địa chỉ theo 2 cấp hành chính (tỉnh/thành, phường/xã); `district` chỉ giữ cho địa chỉ cũ | Chính quyền địa phương 2 cấp từ 01/07/2025 |
| 11 | Tách lịch sử thay đổi khỏi các tài liệu sang `CHANGELOG.md`; thêm `docs/README.md` làm mục lục | Tài liệu đọc như thiết kế hiện hành, không lẫn ghi chú thay đổi |
| 12 | Kiểm thử database mở rộng: 131/131 đạt (thêm nâng cấp V2 → V3 với dữ liệu cũ, ràng buộc V3, điều chỉnh kho đồng thời) | Kiểm chứng V3 |
| 13 | Bộ test bổ sung T53–T60 (`ARCHITECTURE.md` §16.2) | Kiểm thử các bổ sung v3.0 |

## v2.3 — 01/12/2026: đơn hàng, thanh toán, giao hàng, hủy đơn

Triển khai bốn quyết định của nhóm; toàn bộ trong `order-service` (+ một thay đổi nhỏ ở `inventory-service`), **không thêm microservice**. Xem **`ORDER_LIFECYCLE.md`**.

| # | Quyết định | Kết quả |
|---|---|---|
| 1 | COD | `payment_attempts` nhận `COD`; chờ thu tiền khi đặt, thu khi giao thành công |
| 2 | Đổi trả/hoàn tiền | Chỉ khung: `return_requests`, `refunds`, trạng thái, điểm mở rộng; API trả `501` trong MVP |
| 3 | Đóng gói/giao hàng | Admin cập nhật + job giả lập hãng vận chuyển; `shipments`, `order_status_history`; chuyển trạng thái có kiểm tra |
| 4 | Hủy đơn | Chỉ khi chưa đóng gói xong; trả hàng về kho (`RESTOCKED`), cập nhật thanh toán/hoàn tiền |

Rà soát trước khi làm phát hiện **8 xung đột** với thiết kế v2.2 và đã xử lý hết (bảng ở `ORDER_LIFECYCLE.md` mục 2), nổi bật: COD xác nhận giữ hàng ngay nên hủy phải trả được hàng đã `CONFIRMED`; `orders.status` đang trộn trạng thái thanh toán và giao hàng.

Cùng đợt này (đã đồng ý ở bước rà soát cấu trúc): làm rõ quyền sở hữu dữ liệu Flash Sale (`DATABASE_DESIGN.md` mục 3.6), đổi package `allocation` → `allocationcoordinator` bên Flash Sale, tách `.env` dev/prod và tài khoản DB migration/runtime, `.gitignore` chặn `.env.*` và khóa, đưa Flash Sale xuống sau phần giao hàng trong kế hoạch.

**Hai dòng phiên bản độc lập:** *bộ tài liệu* (v2.3) và *lược đồ* (theo Flyway: `V1` baseline = `schema.sql` v2.1, `V2` ở `order_db` và `inventory_db`).

## v2.2 — 22/11/2026: tiếng Việt, đối chiếu đề bài

Bản v2.1 (tiếng Anh) đề xuất **bỏ Eureka** và dự phòng bằng **modular monolith**, tức là **lệch khỏi thiết kế ban đầu** (thiết kế gốc có Eureka trong MVP và là Microservices). Bản 2.2 khôi phục đúng thiết kế ban đầu và bổ sung các mục đề nêu. Phần "Mô hình tham khảo" trong đề chỉ để tham khảo, không bắt buộc làm theo.

| # | Thay đổi | Lý do |
|---|---|---|
| 1 | Eureka Server trở lại trong MVP; Gateway/Feign gọi theo tên service, chạy ≥ 2 instance để demo cân bằng tải | Đúng thiết kế ban đầu; đề cũng nêu "Eureka Server, API Gateway" |
| 2 | Bỏ phương án modular monolith; thay bằng thứ tự cắt phạm vi **không đụng vào thành phần lõi** | Giữ kiến trúc Microservices đã chốt |
| 3 | Thêm mục Rate Limiting (Gateway + Redis, token bucket) và Caching (cache-aside, TTL, jitter, xóa khi admin sửa) | Đề yêu cầu cả hai |
| 4 | Thêm Logging & Error Handling: log JSON, `traceId` xuyên service/RabbitMQ, lỗi theo RFC 7807 `ProblemDetail`, bảng mã lỗi | Đề yêu cầu |
| 5 | Thêm Availability & Recovery: bảng tình huống lỗi → cơ chế → kết quả, healthcheck, circuit breaker | Đề (nếu có) — nên làm |
| 6 | Thêm hướng dẫn Docker (multi-stage, healthcheck, `--scale`) và Cloud tùy chọn | Đề: Docker; Cloud (nếu có) |
| 7 | Kế hoạch 12 tuần có Eureka/Gateway ngay tuần 1, thêm tuần viết báo cáo, phân công 2 người; mở rộng bộ test lên T1–T17 (rate limit, cache, scale, phục hồi) | Chuẩn bị Báo cáo/Demo/Phản biện |
| 8 | Tài liệu mới `YEU_CAU_VA_DAP_UNG.md` | Gom bằng chứng chấm điểm và chuẩn bị phản biện |

Các sửa đổi nghiệp vụ và lược đồ của v2.1 (COD, giỏ hàng, outbox/inbox cho Inventory, giữ chỗ theo lô, thứ tự khóa, idempotency, kiểm tra tổng tiền…) **vẫn giữ nguyên**. Danh sách đầy đủ nằm trong bảng bên dưới.

## v2.1 — 21/11/2026: sửa lỗi sau rà soát thiết kế v2.0

| # | Vấn đề phát hiện ở bản rà soát | Cách sửa |
|---|---|---|
| 1 | Đơn COD mất giữ chỗ khi hết hạn (chỉ xác nhận khi `order.paid`) | COD xác nhận ngay khi đặt; thêm sự kiện `order.confirmed` |
| 2 | `UNIQUE(user_id)` ở carts chặn giỏ mới sau `CONVERTED` | Một giỏ **ACTIVE** mỗi người dùng (khóa unique trên cột sinh) |
| 3 | `size_label` nullable làm lọt biến thể free-size trùng | `color_name`/`size_label` NOT NULL có giá trị mặc định |
| 4 | Inventory phát/nhận sự kiện nhưng thiếu outbox/inbox | Thêm `outbox_events` + `inbox_messages` vào `inventory_db` |
| 5 | Sơ đồ checkout tạo saga trước order nhưng FK của saga cần order | Tạo order (`CREATING`) + saga cùng lúc, `orderId` sinh sẵn |
| 6 | Một khóa idempotency cho một reservation, trong khi đơn nhiều dòng | Reservation duy nhất `(order_id, variant_id)`; giữ chỗ/release theo lô nguyên tử |
| 7 | Rủi ro deadlock, `released_qty` mơ hồ, bucket flash gộp chung, nhật ký chỉ một bucket | Thứ tự khóa toàn cục; định nghĩa `released_qty`; một allocation ACTIVE/biến thể+vị trí; movement ghi đủ 4 bucket; release sau khi đóng về kho thường |
| 8 | Thanh toán sau khi hết hạn chưa định nghĩa; hai nguồn hết hạn | `RESERVATION_EXPIRED` → order `EXPIRED`; `reservations.expires_at` là nguồn duy nhất |
| 9 | `ON DELETE CASCADE` product→variants trái nguyên tắc xóa mềm | `RESTRICT` |
| 10 | Ảnh có thể trỏ biến thể của sản phẩm khác | FK kép `(variant_id, product_id)` |
| 11 | Không có kiểm tra tổng tiền; tiền có phần thập phân | CHECK `grand_total`/`line_total`; VND nguyên; `currency = 'VND'` |
| 12 | Dùng lại idempotency key với nội dung khác | `request_hash`; `422 IDEMPOTENCY_KEY_REUSED` |
| 13 | Khai báo UTC nhưng dùng múi giờ session; FULLTEXT bỏ qua từ 2 chữ cái | Cấu hình UTC cho MySQL/JDBC; MVP tìm kiếm bằng `LIKE` |
| 14 | API nội bộ và tồn kho chính xác bị lộ | `/internal/**` không định tuyến; service token; tồn kho công khai chỉ trạng thái thô |
| 15 | Bắt tay allocation chưa mô tả; Inventory không biết biến thể mới | Luồng vòng đời chiến dịch, `allocation_status`, API allocate/close nội bộ; admin upsert tồn kho sau khi xác minh |
| 16 | Phạm vi quá lớn cho 2 người/12 tuần | Kế hoạch từng tuần, bảng rủi ro, thứ tự cắt phạm vi |
| 17 | Bộ lọc admission Redis có thể lệch | Bù trừ khi từ chối/release, dựng lại từ DB, đối soát |
| 18 | `products.is_featured` dư thừa | Bỏ; "nổi bật" là một collection |

## v2.0 — bản thiết kế gốc (tiếng Anh)

Bộ thiết kế ban đầu của nhóm: 5 service, database riêng theo service, biến thể màu/size, tồn kho theo vị trí, Flash Sale theo SKU, MySQL là nguồn sự thật, Redis tăng tốc, VND là tiền tệ duy nhất.
