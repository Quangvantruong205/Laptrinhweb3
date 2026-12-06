# Bộ thiết kế — Website thời trang nữ & Flash Sale (v3.0)

Đồ án cuối môn *Chuyên đề Lập trình Web 2* — **Nhóm 8** (2 thành viên, 12 tuần). Website thương mại điện tử thời trang nữ lấy cảm hứng từ luồng mua sắm của theciu.vn: biến thể màu/size, tồn kho theo kho và cửa hàng, giỏ hàng, đặt hàng, COD và thanh toán giả lập, đóng gói – giao hàng – theo dõi giả lập, hủy đơn, khung đổi trả, và **Flash Sale** là phần trình diễn chính về xử lý phân tán.

Phiên bản **3.0 (05/12/2026)** hợp nhất mọi phân tích và rà soát thành một thiết kế hoàn chỉnh. Lịch sử thay đổi: `CHANGELOG.md`.

## Đọc theo thứ tự

| # | Tài liệu | Trả lời câu hỏi |
|---|---|---|
| 1 | `YEU_CAU_VA_DAP_UNG.md` | Đề bài yêu cầu gì, thiết kế đáp ứng ở đâu; báo cáo, kịch bản demo, câu hỏi phản biện |
| 2 | `DANH_MUC_NGHIEP_VU.md` | Hệ thống có những nghiệp vụ nào, service nào sở hữu, MVP / Phase 2 / Không triển khai, câu hỏi còn mở |
| 3 | `ARCHITECTURE.md` | Kiến trúc, ranh giới service, luồng chính, sự kiện, bảo mật, Redis, phục hồi, logging, triển khai, kế hoạch 12 tuần, bộ test |
| 4 | `ORDER_LIFECYCLE.md` | Ba trạng thái đơn/thanh toán/vận chuyển, bảng chuyển hợp lệ, COD, đóng gói – giao hàng, hủy đơn, hoàn tiền, khung đổi trả |
| 5 | `DATABASE_DESIGN.md` | 5 database, ERD, quy tắc bảng, thứ tự khóa, giao dịch, đối soát, sổ migration |
| 6 | `DOI_CHIEU_ERD.md` | ERD tham khảo (41 bảng) đối chiếu với thiết kế: đã có, còn thiếu, quyết định |
| 7 | `../api/API_CATALOG.md` | Toàn bộ endpoint công khai, quản trị, nội bộ |
| 8 | `CHANGELOG.md` | Thay đổi qua các phiên bản và lý do |

Lược đồ thật nằm trong migration Flyway của từng service (`services/<tên>/src/main/resources/db/migration/`); `docs/database/schema-reference.sql` là bản V1 đóng băng để đối chiếu.

## Quyết định thiết kế đã chốt

**Kiến trúc**
1. Microservices: 5 service nghiệp vụ (Auth, Product, Inventory, Order, Flash Sale) + API Gateway + Eureka Server; notification-worker là module nghe sự kiện, không phải service nghiệp vụ. **Không thêm microservice** cho giao hàng, hủy đơn, đổi trả: đó là module trong Order Service.
2. Mỗi service sở hữu database riêng; không khóa ngoại liên database; không đọc database của service khác; mỗi service một tài khoản database.
3. Công nghệ: Java 21, Spring Boot 3.x, Spring Cloud (Gateway, OpenFeign, LoadBalancer, Eureka), Spring Security (JWT), Spring Data JPA, Resilience4j, MySQL 8, Redis, RabbitMQ, React + Vite + TypeScript + Tailwind, Docker. Mô hình tham khảo trong đề và ERD tham khảo **chỉ để tham khảo**.
4. MySQL là nguồn sự thật; Redis cho cache, rate limit, lọc tải — **không** phải sổ cái tồn kho. RabbitMQ giao ít nhất một lần; outbox/inbox ở Order và Inventory.

**Dữ liệu và nghiệp vụ**

5. `products` là mẫu; `product_variants` là SKU (màu + size bắt buộc, có mặc định). Giỏ, đơn, tồn kho, Flash Sale tham chiếu `variant_id`; đơn lưu snapshot (tên, SKU, màu, size, ảnh, giá thực thu, giá niêm yết).
6. VND là tiền tệ duy nhất, lưu đồng nguyên `DECIMAL(14,0)`; giá đã gồm VAT.
7. Tồn kho theo (biến thể, vị trí) với 4 bucket và bất biến `on_hand = regular + flash + reserved`; checkout dùng một kho online mặc định; cửa hàng chỉ hiển thị.
8. Idempotency: đơn theo `(user_id, Idempotency-Key)` + `request_hash`; giữ chỗ theo `(order_id, variant_id)`; biến động kho theo `(reference_type, reference_id, movement_type)`.
9. Mọi giao dịch Inventory khóa theo thứ tự allocation → user limit → stock → dòng giữ chỗ; các dòng sắp theo `variant_id`.
10. Ba trạng thái tách biệt: `order_status`, `payment_status`, `shipment_status`; cặp đơn × thanh toán hợp lệ được CHECK cưỡng chế; mọi chuyển trạng thái có kiểm tra và ghi lịch sử.
11. COD có payment attempt: chờ thu tiền khi đặt, thu khi giao thành công; giữ hàng của đơn COD được xác nhận ngay khi đặt.
12. Hủy đơn chỉ khi vận đơn chưa vượt `PACKING`; hủy thì trả hàng về kho (`RELEASED` hoặc `RESTOCKED`) và cập nhật thanh toán/hoàn tiền.
13. Đóng gói, giao hàng giả lập: admin cập nhật và job giả lập hãng vận chuyển dùng chung một điểm kiểm tra.
14. Đổi trả/hoàn tiền: MVP chỉ có khung (trạng thái, bảng, API trả 501); hoàn tiền khi hủy đơn đã thanh toán đã triển khai.
15. Flash Sale tách ở mức code/feature (công tắc, profile Compose); bảng phân bổ và giới hạn mua thuộc Inventory vì phải khóa cùng giao dịch với tồn kho.

## Phạm vi theo giai đoạn

| Giai đoạn | Nội dung |
|---|---|
| **MVP — ưu tiên 1** | Auth (đăng ký, đăng nhập, JWT, hồ sơ, đổi mật khẩu, admin khóa tài khoản), Product (danh mục, sản phẩm, biến thể, ảnh, tìm kiếm không dấu, lọc), Inventory (tồn kho, giữ chỗ, ngưỡng sắp hết, điều chỉnh có lý do), Order lõi (giỏ, địa chỉ); Eureka + Gateway |
| **MVP — ưu tiên 2** | Đặt hàng, COD, thanh toán giả lập, giữ hàng, hủy đơn, hoàn tiền khi hủy |
| **MVP — ưu tiên 3** | Đóng gói, giao hàng, theo dõi đơn (admin + job giả lập), lịch sử trạng thái, quản trị đơn |
| **MVP — ưu tiên 4** | Flash Sale (sau cổng quyết định cuối tuần 7) |
| **MVP — ưu tiên 5** | Rate limit, cache, resilience, chạy nhiều instance, monitoring, test tải |
| **Nên có** | Yêu thích, bộ sưu tập, sản phẩm liên quan, bảng tồn theo cửa hàng, trang tĩnh, email giả lập |
| **Phase 2** | Mã giảm giá, đánh giá sản phẩm, báo cáo thống kê, xác minh email/quên mật khẩu, giỏ khách vãng lai, đổi trả đầy đủ, điểm quét hành trình vận chuyển, thông báo trong ứng dụng, lịch sử giá, nhật ký thao tác admin |
| **Không triển khai** | Cổng thanh toán và hãng vận chuyển thật, thương hiệu, thuộc tính EAV, nhà cung cấp/đơn nhập, lô hàng và giá vốn FIFO, thuế tách riêng, đa tiền tệ, POS/ERP, Kubernetes |

Chi tiết từng nghiệp vụ: `DANH_MUC_NGHIEP_VU.md`. Lý do từng quyết định với ERD: `DOI_CHIEU_ERD.md`.

## Phiên bản

| Thành phần | Phiên bản |
|---|---|
| Bộ tài liệu | 3.0 |
| `auth_db`, `product_db`, `flashsale_db` | Flyway `V1` (baseline = `schema.sql` v2.1) |
| `inventory_db` | `V1` → `V2` (trả hàng về kho) → `V3` (ngưỡng sắp hết, người thực hiện và lý do trong nhật ký kho) |
| `order_db` | `V1` → `V2` (3 trạng thái, COD, vận đơn, lịch sử, hoàn tiền, khung đổi trả) → `V3` (giá niêm yết trên dòng đơn) |

## Đã kiểm chứng (MySQL 8.0.46)

- Lược đồ V1 nạp sạch (32 bảng, 0 khóa ngoại liên database); migration chạy đúng bằng tài khoản của từng service, tài khoản runtime chế độ `split` không ALTER/DROP/CREATE được và không đọc được database khác.
- `tests/db/test_order_lifecycle_db.py`: **131/131 đạt** — nâng cấp V1 → V2 → V3 với dữ liệu cũ (21 tổ hợp trạng thái), ma trận trạng thái, vận đơn, lịch sử, hoàn tiền, khung đổi trả; hủy đơn đua với đóng gói 200 lần (luôn đúng một bên thắng); trả hàng về kho với 10 sự kiện trùng song song; điều chỉnh kho đồng thời không bao giờ âm kho; đối soát R1–R4 và O1–O5.
- Smoke test Flash Sale (150 yêu cầu, 20 suất, giới hạn 2/người): đúng 20 giữ chỗ, không âm kho, không deadlock.
- Tìm kiếm không dấu bằng collation `utf8mb4_0900_ai_ci` ("dam" khớp "Đầm").
- Mọi sơ đồ Mermaid trong bộ tài liệu đều qua bộ phân tích cú pháp.

**Chưa kiểm chứng:** mã Java (chưa có), hành vi thật của RabbitMQ, Redis, Eureka, Gateway; MySQL khác 8.0.x. Các bài test qua API (T18–T60) viết khi có mã service.

## Việc cần làm trước khi code

1. Trả lời 12 câu hỏi ở `DANH_MUC_NGHIEP_VU.md` §4 (phí giao hàng, ngưỡng sắp hết, thời hạn đổi trả…); giá trị đang dùng là giả định.
2. Cả hai thành viên cùng rà soát bất biến tồn kho, thứ tự khóa, ba máy trạng thái của đơn hàng.
3. Khởi tạo từng service bằng Spring Initializr theo `services/<tên>/README.md`; giữ cây thư mục và migration có sẵn. Cấu hình MySQL `default-time-zone='+00:00'` và JDBC `connectionTimeZone=UTC`.
4. Dùng ảnh và dữ liệu demo tự tạo; không dùng tài sản thương hiệu khi chưa được phép.
5. Triển khai theo `ARCHITECTURE.md` §15.1: Eureka + Gateway + Auth → Product → **Inventory cùng test đồng thời** → Order (giỏ, đặt hàng, COD, hủy) → đóng gói, giao hàng → cổng quyết định Flash Sale → Flash Sale → rate limit, resilience, test tải.
6. Tự động hóa T1–T60 và chạy đối soát R1–R4, O1–O5 sau mỗi lần test.
7. Viết báo cáo song song từ tuần 8 theo `YEU_CAU_VA_DAP_UNG.md` §4. Các quy tắc database không cưỡng chế được nằm ở `DATABASE_DESIGN.md` §7.
