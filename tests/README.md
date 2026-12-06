# tests

Bộ kiểm thử ở mức hệ thống (test đơn vị nằm trong từng service: `src/test`).

| Thư mục | Nội dung | Test (ARCHITECTURE mục 16.2) |
|---|---|---|
| `concurrency/inventory` | Giữ chỗ thường đồng thời, idempotency, đơn nhiều dòng | T3, T4, T5, T6, T8, T12 |
| `concurrency/flash-sale` | **(Flash Sale)** 150 yêu cầu/20 suất, giới hạn theo người dùng, release sau khi đóng, chiến dịch chồng lấn | T1, T2, T11, T13 |
| `load/k6` | Kịch bản tải; ghi rõ cấu hình máy, số instance, số người dùng ảo | báo cáo |
| `e2e` | Luồng đầy đủ qua Gateway: đăng nhập, checkout thường, COD, thanh toán | T9, T10 |
| `resilience` | Tắt/bật service, RabbitMQ, Redis; rate limit; cache | T7, T14–T17, T40 |
| `reconciliation` | Truy vấn R1–R4 (kho) và O1–O5 (đơn hàng); **phải trả 0 dòng** sau mỗi lần test | tất cả |
| `db` | Kiểm thử mức database cho migration V1 → V2, ràng buộc trạng thái, đua hủy/đóng gói, trả hàng về kho, O1–O5, nâng cấp V2 → V3, ngưỡng sắp hết, điều chỉnh kho đồng thời, giá niêm yết (131/131 đạt); chạy `python3 tests/db/test_order_lifecycle_db.py` trên MySQL dùng một lần | T22, T36, T38, T39, T42, T49, T52, ràng buộc của T54–T57 |
| `e2e/order-lifecycle` | Luồng đầy đủ qua Gateway: COD, đóng gói – giao hàng, hủy đơn, hoàn tiền, tracking | T18–T35, T37, T40–T41, T43–T48, T50–T51 |
| `concurrency/order` | Hủy ↔ đóng gói, thanh toán ↔ hủy, admin ↔ job giả lập qua API | T36, T37, T46 |
