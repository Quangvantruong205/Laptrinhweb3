# Database

- `schema-reference.sql` — bản chụp **V1 baseline đóng băng** (`schema.sql` v2.1), chỉ để đối chiếu; **không cập nhật** khi có migration mới.
- Migration thật nằm trong **từng service**: `services/<tên>/src/main/resources/db/migration/` (Flyway).
- Mô tả bảng/ràng buộc: `docs/business/DATABASE_DESIGN.md`; vòng đời đơn hàng: `docs/business/ORDER_LIFECYCLE.md`.

## Sổ migration

| Service | Migration | Nội dung |
|---|---|---|
| auth, product, flash-sale, inventory, order | `V1` | Baseline khởi tạo = `schema.sql` v2.1 |
| inventory | `V2__reservation_restock.sql` | Reservation `RESTOCKED` + `restocked_at`; movement `RESTOCK` (trả hàng về kho khi hủy đơn đã xác nhận) |
| inventory | `V3__low_stock_threshold_and_movement_actor.sql` | `low_stock_threshold`; `actor_type`, `actor_id`, `note` trong nhật ký kho; `reference_id` bắt buộc; CHECK điều chỉnh có admin và lý do |
| order | `V2__order_fulfillment_shipment_payment_returns.sql` | Tách `order_status`/`payment_status`; COD và `VOIDED` cho `payment_attempts`; bảng `shipments`, `order_status_history`, `return_requests`, `refunds` |
| order | `V3__order_item_list_price.sql` | `order_items.list_price` (≥ `unit_price`) |

## Quy ước

- Chạy V1 → V2 → V3 liền khi dựng database mới (không cần đợi giai đoạn sau).
- **Không sửa migration đã chạy**; thay đổi mới thêm `V4__...`.
- Mỗi migration mở đầu bằng `SET NAMES utf8mb4;`.
- MySQL không có DDL giao dịch: nếu migration hỏng giữa chừng, khôi phục từ bản sao lưu (hoặc tạo lại database dev) rồi chạy lại.
- V2 giả định chưa có dữ liệu thật; có script ánh xạ trạng thái cũ → mới cho dữ liệu dev (đã kiểm thử với 21 tổ hợp) nhưng **không** tạo `shipments` cho đơn cũ.
- Kiểm thử: `tests/db/` (migration và ràng buộc), `tests/reconciliation/` (R1–R4 kho, O1–O5 đơn hàng).
