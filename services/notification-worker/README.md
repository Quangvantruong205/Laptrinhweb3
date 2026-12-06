# notification-worker (tùy chọn)

Worker/module nghe RabbitMQ để gửi thông báo; **không phải** service nghiệp vụ thứ sáu và không có database riêng.

- **Nhận:** `order.created` (xác nhận đặt hàng), `order.confirmed`, `order.paid` (biên nhận, cũng khi COD thu tiền), `order.cancelled`, `order.completed`, `shipment.status-changed` (đóng gói, bàn giao, đang giao, giao thất bại, đã giao), `refund.succeeded`.
- **MVP:** có thể chỉ ghi log hoặc gửi email giả lập (ví dụ MailHog).
- **Chưa có trong thiết kế:** thông báo cho tài khoản (xác minh email, đặt lại mật khẩu) — xem `docs/analysis/16-thong-bao/` khi phân tích.
