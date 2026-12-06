# inventory-service — Kho, giữ chỗ và phân bổ Flash Sale

**Database:** `inventory_db` (migration `V1` baseline + `V2__reservation_restock.sql` + `V3__low_stock_threshold_and_movement_actor.sql`) — `inventory_locations`, `inventory_stock`, `reservations`, `inventory_movements`, `flash_sale_allocations`, `flash_sale_user_limits`, `outbox_events`, `inbox_messages`

**Sở hữu:** số lượng tồn theo `(variant_id, location_id)`, reservation, allocation Flash Sale, giới hạn mua theo người dùng, nhật ký biến động. Đây là nơi **duy nhất** được sửa tồn kho.

**API công khai:** `GET /api/v1/inventory/availability` (chỉ trạng thái thô `IN_STOCK` / `LOW_STOCK` / `OUT_OF_STOCK`, theo ngưỡng sắp hết)

**API nội bộ:** `POST /internal/v1/reservations/batch` (tất cả hoặc không), `POST /internal/v1/orders/{orderId}/reservations/confirm` (xác nhận cả đơn, tất cả hoặc không), `POST .../reservations/{id}/confirm`, `POST .../reservations/{id}/release`, `POST /internal/v1/orders/{orderId}/reservations/release` (= **trả hàng về kho**: `HELD → RELEASED`, `CONFIRMED → RESTOCKED`, còn lại bỏ qua), `POST /internal/v1/flash-allocations`, `POST /internal/v1/flash-allocations/{campaignItemId}/close`

**API admin:** `GET /api/v1/admin/inventory`, `PUT /api/v1/admin/inventory/stock`, `PATCH /api/v1/admin/inventory/stock/{variantId}/{locationId}` (ngưỡng sắp hết), `POST /api/v1/admin/inventory/adjustments` (lý do bắt buộc, idempotent theo `adjustmentId`), `GET /api/v1/admin/inventory/low-stock`, `GET /api/v1/admin/inventory/movements`, `GET /api/v1/admin/inventory/locations`

**Sự kiện phát:** `inventory.reservation-expired` — **nhận:** `order.confirmed` (lưới an toàn), `order.cancelled` (**release hoặc restock theo trạng thái reservation**), `order.expired`

**Tác vụ nền:** worker hết hạn reservation (~30 giây, `SKIP LOCKED`), job đối soát R1–R4, publisher outbox, dọn inbox/outbox cũ.

**Quy tắc khóa (bắt buộc):** allocation → user limit → stock → (dòng reservation khóa sau cùng, đọc không khóa trước để biết allocation); các dòng sắp theo `variant_id`; retry ≤ 3 lần với lỗi 1213/1205.

**Phần Flash Sale (có thể tắt):** package `flashsale/` (allocation, userlimit), nhánh `FLASH_SALE` trong `reservation/`, bảng `flash_sale_allocations` + `flash_sale_user_limits` + cột `flash_available_qty` (vẫn nằm trong migration lõi, rỗng/0 khi tắt). Công tắc: `fashion.features.flash-sale.enabled`.

**Tham chiếu:** báo cáo tuần 1 mục 3.3; `docs/business/DATABASE_DESIGN.md` mục 3.3, 5, 6.

**Trả hàng về kho (V2):** reservation `CONFIRMED → RESTOCKED` khi đơn bị hủy hoặc hàng quay về người gửi: `on_hand += q`, `regular_available += q`; flash: allocation `sold −= q`, `released += q` (hàng về kho **thường**), hạn mức mua `purchased −= q`; movement `RESTOCK` (duy nhất theo reservation ⇒ chỉ một lần). Quy tắc đầy đủ: `docs/business/DATABASE_DESIGN.md` mục 5.7–5.8.

**Sở hữu dữ liệu Flash Sale:** các bảng `flash_sale_allocations`, `flash_sale_user_limits` và cột `flash_available_qty` do **Inventory** ghi (Flash Sale chỉ gọi API nội bộ). Flash Sale tách ở mức code/feature, chưa tách ở mức database; lý do ở `DATABASE_DESIGN.md` mục 3.6.

**V3:** ngưỡng sắp hết theo dòng tồn kho (`NULL` = mặc định `fashion.inventory.low-stock-default`); nhật ký kho ghi `actor_type`, `actor_id`, `note`; điều chỉnh thủ công bắt buộc admin + lý do, chỉ đụng bucket thường, không làm âm kho (`DATABASE_DESIGN.md` §5.9). Danh mục API đầy đủ: `docs/api/API_CATALOG.md` §4.
