# order-service — Giỏ hàng, đơn hàng, thanh toán, giao hàng và hủy đơn

**Database:** `order_db` (migration `V1` baseline + `V2` + `V3`) — `carts`, `cart_items`, `wishlists`, `wishlist_items`, `customer_addresses`, `orders`, `order_items`, `payment_attempts`, `checkout_sagas`, `outbox_events`, `inbox_messages`, **`shipments`, `order_status_history`, `return_requests`, `refunds`**

**Sở hữu:** giỏ hàng, địa chỉ, wishlist, đơn hàng (kèm snapshot), thanh toán (COD, online giả lập, hoàn tiền), đóng gói, vận chuyển giả lập, hủy đơn, lịch sử trạng thái, khung đổi trả, saga checkout.

**Không sở hữu:** tồn kho và luật Flash Sale (gọi Inventory và Flash Sale). **Không thêm microservice** cho các nghiệp vụ giao hàng/hủy đơn: tất cả là module trong service này.

## Ba trạng thái tách biệt (nguồn chuẩn: `docs/business/ORDER_LIFECYCLE.md`)

| Trạng thái | Cột | Module sở hữu |
|---|---|---|
| `order_status` | `orders.order_status` | `order` |
| `payment_status` | `orders.payment_status` (+ `payment_attempts.status`) | `payment` |
| `shipment_status` | `shipments.shipment_status` | `fulfillment` (đóng gói), `shipment` (vận chuyển) |

Quy tắc: mỗi trạng thái chỉ module sở hữu được đổi; module khác gọi qua interface tầng `application`, **không** đọc repository của nhau. Mọi chuyển trạng thái qua bảng chuyển hợp lệ + `UPDATE ... WHERE <trạng thái cũ>`; đổi `order_status` và `payment_status` trong **một** câu UPDATE; mỗi lần đổi ghi một dòng `order_status_history`.

## Module

| Package | Trách nhiệm |
|---|---|
| `order` | Chuyển `order_status`, tracking, lịch sử (`domain/history`) |
| `checkout` (`saga`, `flashsale`) | Tạo đơn `CREATING`, điều phối, TX2, phục hồi saga |
| `payment` | COD/chuyển khoản/online giả lập, attempt, `payment_status`, callback giả lập (`api/callback`, ký HMAC), `RefundProcessor` giả lập và cổng thanh toán giả lập (`payment/infrastructure/mock`) |
| `fulfillment` | Xác nhận, chuẩn bị, đóng gói (`PENDING → PACKING → PACKED`) |
| `shipment` | Bàn giao hãng, `SHIPPED … DELIVERED`, giao thất bại, `CarrierSimulatorJob` (`shipment/infrastructure/simulator`) |
| `cancellation` | Cửa sổ hủy, giao dịch hủy, hủy hệ thống khi `RETURNED_TO_SENDER`, phát `order.cancelled` |
| `returns` | **Khung:** enum trạng thái, bảng chuyển, `ReturnPolicy`; chưa có controller/service (không đặt tên `return` vì là từ khóa Java) |
| `cart`, `address`, `wishlist` | Như thiết kế gốc |

## API

**Khách hàng:** `GET/POST /api/v1/cart/items`, `PATCH/DELETE .../{id}`, `GET/POST/PUT/DELETE /api/v1/addresses`, `GET/POST /api/v1/wishlist/items`, `POST /api/v1/orders` (bắt buộc `Idempotency-Key`), `GET /api/v1/orders`, `GET /api/v1/orders/{id}`, `GET /api/v1/orders/{id}/tracking`, `POST /api/v1/orders/{id}/cancel`, `POST /api/v1/orders/{id}/payments` (bắt đầu thanh toán, trả đường dẫn cổng giả lập), `GET /api/v1/mock-gateway/{paymentReference}` + `POST .../approve|decline` (cổng thanh toán giả lập), `POST /api/v1/payments/mock-callback` (HMAC), `POST /api/v1/orders/{id}/mock-payment` (**chỉ profile dev**), `POST /api/v1/orders/flash-sale` (có thể tắt), `POST /api/v1/orders/{id}/return-requests` (dành sẵn, `501`)

**Admin:** `GET /api/v1/admin/orders`, `GET .../{id}`, `GET .../{id}/history`, `POST /api/v1/admin/shipments/{id}/transitions`, `POST /api/v1/admin/orders/{id}/cancel`, `POST /api/v1/admin/refunds/{id}/retry`

## Gọi service khác (Feign, kèm service token)

Product (`variants/batch-get`), Inventory (giữ chỗ theo lô; **xác nhận theo lô cho cả đơn**; `release` = trả hàng về kho), Flash Sale (`validate`).

## Sự kiện

**Phát:** `order.created`, `order.confirmed`, `order.paid`, `order.cancelled`, `order.expired`, `order.completed`, `shipment.status-changed`, `refund.succeeded` — **nhận:** `inventory.reservation-expired`.

## Tác vụ nền

Job phục hồi saga và refund `PENDING` (`status, next_retry_at`), `CarrierSimulatorJob` (`SKIP LOCKED`, chỉ khi bật), publisher outbox, dọn inbox/outbox cũ.

## Cấu hình chính

`fashion.payment.mock-endpoint.enabled` (dev), `fashion.payment.callback-secret`, `fashion.payment.cod.auto-collect`, `fashion.shipment.simulator.*`, `fashion.shipment.max-delivery-attempts` (≤ 3), `fashion.returns.enabled`, `fashion.features.flash-sale.enabled` — xem `.env.example`.

## Flash Sale (có thể tắt)

`checkout/flashsale/`, `client/FlashSaleClient`, `POST /api/v1/orders/flash-sale`, `orders.order_type = FLASH_SALE`.

**Tham chiếu:** `docs/business/ORDER_LIFECYCLE.md` (trạng thái, luồng, API, test T18–T52); `docs/business/DATABASE_DESIGN.md` mục 3.4; `tests/db/`.

**V3:** `order_items.list_price` — giá niêm yết lúc đặt, cạnh `unit_price` (giá thực thu); dòng Flash Sale lấy giá sale nhưng không cao hơn giá niêm yết hiện tại. **Phase 2 (dự kiến đặt tại đây):** module `coupon` (mã giảm giá, ghi lượt dùng cùng giao dịch tạo đơn), báo cáo thống kê, bảng `shipment_tracking_events`. Danh mục API đầy đủ: `docs/api/API_CATALOG.md` §5.
