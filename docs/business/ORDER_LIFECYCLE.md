# Vòng đời đơn hàng — thanh toán COD, đóng gói, giao hàng, hủy đơn, đổi trả

**Phiên bản tài liệu:** 3.0 (cập nhật 05/12/2026) · **Schema:** `order_db` V3, `inventory_db` V3 (V1 = baseline `schema.sql` v2.1)  
**Phạm vi:** toàn bộ nằm trong `order-service` (và một thay đổi nhỏ ở `inventory-service`). **Không thêm microservice mới.**

Tài liệu này là nguồn chuẩn cho ba trạng thái của đơn hàng, các quy tắc chuyển trạng thái, luồng hủy đơn và khung đổi trả. `ARCHITECTURE.md` và `DATABASE_DESIGN.md` tham chiếu về đây.

## 1. Bốn quyết định đã chốt

| # | Quyết định | Cách thể hiện trong thiết kế |
|---|---|---|
| 1 | **COD** | `payment_attempts` nhận phương thức `COD`. Khi đặt hàng, thanh toán ở trạng thái **chờ thu tiền** (`AWAITING_COLLECTION`); khi giao thành công và thu tiền thì chuyển `PAID`. Do Payment Module quản lý. |
| 2 | **Đổi trả / hoàn tiền** | Chỉ làm **khung**: trạng thái, bảng dữ liệu, điểm mở rộng. Không làm giao diện và xử lý chi tiết. |
| 3 | **Đóng gói và giao hàng** | Admin cập nhật trạng thái trên trang quản trị **và** có job giả lập hãng vận chuyển. Có lịch sử thay đổi trạng thái; mọi chuyển trạng thái đều kiểm tra điều kiện. |
| 4 | **Hủy đơn** | Khách hủy được khi đơn **chưa đóng gói xong**. Từ `PACKED` trở đi không hủy theo luồng thường; trường hợp sau đó đi qua luồng đổi trả/hoàn tiền. Hủy phải giải phóng/trả hàng về kho và cập nhật thanh toán. |

## 2. Rà soát xung đột trước khi triển khai

Bốn quyết định trên **mâu thuẫn** với thiết kế v2.2 ở các điểm sau; mỗi điểm đã được xử lý bằng migration V2 hoặc cập nhật tài liệu.

| # | Xung đột phát hiện | Xử lý |
|---|---|---|
| X1 | **COD xác nhận giữ hàng ngay khi đặt**, nên hủy trước đóng gói phải trả hàng đã `CONFIRMED` về kho. Thiết kế cũ chỉ cho `HELD → RELEASED/EXPIRED` và bảo admin nhập kho tay (`ARCHITECTURE` mục 5.4, `DATABASE_DESIGN` mục 5.7). | Inventory V2: thêm trạng thái reservation `RESTOCKED`, movement `RESTOCK`, và giao dịch **trả hàng về kho** tự động (mục 6.4). Bỏ quy định "admin nhập tay". |
| X2 | `orders.status` đang **trộn ba loại trạng thái**: thanh toán (`PAID`, `PENDING_COD`), giao hàng (`PROCESSING`, `SHIPPED`). | Order V2: `status` đổi tên `order_status` và chỉ còn vòng đời đơn; thanh toán nằm ở `payment_status`; giao hàng nằm ở `shipments.shipment_status`. |
| X3 | Thiết kế cũ nói "COD không tạo payment attempt", và CHECK chỉ cho `BANK_TRANSFER`/`MOCK_ONLINE`. | Order V2: cho phép `COD`; tạo attempt `INITIATED` khi đặt hàng, `SUCCEEDED` khi thu tiền. |
| X4 | `payment_attempts.status` chưa có trạng thái "hủy hiệu lực"; `payment_status` cũ (`UNPAID/PENDING/FAILED`) không phân biệt chờ thanh toán online với chờ thu COD. | Thêm `VOIDED` cho attempt; `payment_status` mới có `AWAITING_PAYMENT`, `AWAITING_COLLECTION`, `VOIDED`, `REFUND_PENDING`. |
| X5 | Hủy đua với đóng gói / thanh toán / xác nhận sự kiện: thiết kế cũ chưa nêu cách phân xử. | Quy tắc compare-and-set + khóa dòng đơn + `version` (mục 7). Đã chạy thử 200 lần đua. |
| X6 | Không có nơi lưu **lịch sử** chuyển trạng thái, và không có API admin xử lý đơn. | Bảng `order_status_history`, API admin (mục 9). |
| X7 | Sơ đồ checkout ghi `PENDING_COD`; test T9, T10 dùng `PAID`/`EXPIRED` theo nghĩa cũ. | Cập nhật `ARCHITECTURE.md` mục 5.2, 5.4, 16.2. |
| X8 | `schema.sql` v2.1 chưa có bảng nào cho vận đơn, hoàn tiền, đổi trả. | Order V2 thêm `shipments`, `order_status_history`, `return_requests`, `refunds`. |

## 3. Ba trạng thái tách biệt

| | `order_status` | `payment_status` | `shipment_status` |
|---|---|---|---|
| **Trả lời câu hỏi** | Đơn đang ở giai đoạn nào của vòng đời? | Tiền đang ở đâu? | Hàng đang ở đâu? |
| **Lưu ở** | `orders.order_status` | `orders.payment_status` (+ `payment_attempts.status` cho từng lần thử) | `shipments.shipment_status` |
| **Do module nào sở hữu** | `order` | `payment` | `fulfillment` (đóng gói) và `shipment` (vận chuyển) |
| **Giá trị** | `CREATING`, `PENDING_PAYMENT`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `EXPIRED`, `FAILED` | `AWAITING_PAYMENT`, `AWAITING_COLLECTION`, `PAID`, `VOIDED`, `REFUND_PENDING`, `REFUNDED` | `PENDING`, `PACKING`, `PACKED`, `SHIPPED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `DELIVERY_FAILED`, `RETURNED_TO_SENDER`, `CANCELLED` |

**Nguyên tắc:** mỗi trạng thái chỉ do module sở hữu thay đổi; các module khác yêu cầu qua interface tầng `application`. Trạng thái hiển thị cho khách (`displayStatus`, mục 5) **được tính ra**, không lưu.

### 3.1 Ý nghĩa `order_status`

| Giá trị | Ý nghĩa |
|---|---|
| `CREATING` | Saga đang tạo đơn (chưa giữ chỗ xong). |
| `PENDING_PAYMENT` | Đã giữ chỗ (reservation `HELD`), chờ khách thanh toán online/chuyển khoản. |
| `CONFIRMED` | Đã xác nhận để xử lý (reservation `CONFIRMED`): COD ngay khi đặt, online sau khi thanh toán. Từ đây tiến độ vật lý do `shipments` theo dõi. |
| `COMPLETED` | Đã giao thành công **và** đã thu đủ tiền. |
| `CANCELLED` | Đã hủy (khách, admin hoặc hệ thống do giao thất bại). |
| `EXPIRED` | Hết hạn thanh toán (reservation hết hạn khi đang `PENDING_PAYMENT`). |
| `FAILED` | Tạo đơn thất bại (hết hàng, lỗi saga). |

### 3.2 Ý nghĩa `payment_status`

| Giá trị | Ý nghĩa |
|---|---|
| `AWAITING_PAYMENT` | Chờ khách thanh toán online/chuyển khoản. |
| `AWAITING_COLLECTION` | **Chỉ COD:** chờ thu tiền khi giao. |
| `PAID` | Đã thanh toán (online) hoặc đã thu tiền mặt (COD). |
| `VOIDED` | Không còn hiệu lực vì đơn hủy/hết hạn/thất bại **khi chưa thu tiền**. |
| `REFUND_PENDING` | Đã thu tiền, đang hoàn (hoàn chưa xong hoặc thất bại chờ thử lại). |
| `REFUNDED` | Đã hoàn tiền xong. |

### 3.3 Ý nghĩa `shipment_status`

| Giá trị | Ý nghĩa | Giai đoạn |
|---|---|---|
| `PENDING` | Đã tạo vận đơn, chờ kho xử lý | Đóng gói |
| `PACKING` | Kho đang lấy hàng, đóng gói | Đóng gói |
| `PACKED` | Đã đóng gói xong, chờ bàn giao | Đóng gói |
| `SHIPPED` | Đã bàn giao cho hãng vận chuyển (có mã vận đơn) | Vận chuyển |
| `IN_TRANSIT` | Đang trung chuyển | Vận chuyển |
| `OUT_FOR_DELIVERY` | Đang giao đến khách | Vận chuyển |
| `DELIVERED` | Giao thành công | Kết thúc |
| `DELIVERY_FAILED` | Lần giao không thành công (còn lượt thử lại) | Vận chuyển |
| `RETURNED_TO_SENDER` | Hết lượt giao, hàng quay về kho | Kết thúc |
| `CANCELLED` | Vận đơn bị hủy do đơn bị hủy trước khi đóng gói xong | Kết thúc |

## 4. Quy tắc chuyển trạng thái hợp lệ

Mọi chuyển trạng thái đi qua **một điểm duy nhất** ở tầng `application` của module sở hữu, kiểm tra theo các bảng dưới đây. Chuyển không có trong bảng bị từ chối `409 INVALID_STATE_TRANSITION` và **không** ghi lịch sử. Việc kiểm tra bằng enum + bảng chuyển (có unit test duyệt toàn bộ cặp trạng thái); cơ sở dữ liệu là lớp bảo vệ thứ hai (CHECK, xem mục 8).

### 4.1 `order_status`

```mermaid
stateDiagram-v2
    [*] --> CREATING
    CREATING --> PENDING_PAYMENT: giữ chỗ xong, thanh toán online
    CREATING --> CONFIRMED: giữ chỗ và xác nhận xong, COD
    CREATING --> FAILED: hết hàng hoặc lỗi saga
    PENDING_PAYMENT --> CONFIRMED: thanh toán thành công
    PENDING_PAYMENT --> CANCELLED: khách hoặc admin hủy
    PENDING_PAYMENT --> EXPIRED: hết hạn giữ chỗ
    CONFIRMED --> COMPLETED: đã giao và đã thu tiền
    CONFIRMED --> CANCELLED: hủy trước khi đóng gói xong hoặc giao thất bại
    COMPLETED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
    FAILED --> [*]
```

| Từ | Đến | Ai kích hoạt | Điều kiện | Tác dụng kèm theo (cùng một giao dịch) |
|---|---|---|---|---|
| `CREATING` | `PENDING_PAYMENT` | Checkout | Giữ chỗ thành công, phương thức không phải COD | `payment_status` giữ `AWAITING_PAYMENT`; ghi history |
| `CREATING` | `CONFIRMED` | Checkout | Giữ chỗ **và xác nhận** thành công, COD | `payment_status` giữ `AWAITING_COLLECTION`; tạo attempt COD `INITIATED`; tạo shipment `PENDING`; `confirmed_at`; outbox `order.created`, `order.confirmed` |
| `CREATING` | `FAILED` | Checkout/saga | Inventory từ chối hoặc lỗi không phục hồi được | `payment_status → VOIDED` (cùng câu UPDATE) |
| `PENDING_PAYMENT` | `CONFIRMED` | Payment | Thanh toán thành công **và** Inventory xác nhận được reservation | `payment_status → PAID`; tạo shipment `PENDING`; `confirmed_at`; outbox `order.paid`, `order.confirmed` |
| `PENDING_PAYMENT` | `CANCELLED` | Cancellation (khách/admin) | Đơn còn `PENDING_PAYMENT` | `payment_status → VOIDED`; attempt đang mở → `VOIDED`; outbox `order.cancelled` |
| `PENDING_PAYMENT` | `EXPIRED` | Consumer `inventory.reservation-expired` | Reservation hết hạn | `payment_status → VOIDED`; attempt đang mở → `VOIDED`; outbox `order.expired` |
| `CONFIRMED` | `COMPLETED` | Shipment (khi `DELIVERED`) | Shipment `DELIVERED` | COD: thu tiền, `payment_status → PAID` (xem 6.3); `completed_at`; outbox `order.completed` |
| `CONFIRMED` | `CANCELLED` | Cancellation | Cửa sổ hủy hợp lệ (mục 6.4), hoặc hệ thống hủy do `RETURNED_TO_SENDER` | Xem bảng hiệu ứng ở mục 6.4 |

`COMPLETED`, `CANCELLED`, `EXPIRED`, `FAILED` là trạng thái cuối của `order_status`. (Sau `COMPLETED`, đổi trả chỉ thay đổi `payment_status`, mục 6.6.)

### 4.2 `payment_status`

```mermaid
stateDiagram-v2
    [*] --> AWAITING_PAYMENT: đơn online
    [*] --> AWAITING_COLLECTION: đơn COD
    AWAITING_PAYMENT --> PAID: thanh toán thành công
    AWAITING_PAYMENT --> VOIDED: đơn hủy, hết hạn hoặc thất bại
    AWAITING_COLLECTION --> PAID: giao thành công và thu tiền
    AWAITING_COLLECTION --> VOIDED: đơn hủy hoặc hàng quay về kho
    PAID --> REFUND_PENDING: hủy đơn đã thanh toán hoặc đổi trả được duyệt
    REFUND_PENDING --> REFUNDED: hoàn tiền thành công
    VOIDED --> [*]
    REFUNDED --> [*]
```

| Từ | Đến | Ai kích hoạt | Điều kiện | Ghi chú |
|---|---|---|---|---|
| (khởi tạo) | `AWAITING_PAYMENT` / `AWAITING_COLLECTION` | Checkout | Theo phương thức; COD ⇒ `AWAITING_COLLECTION` | CHECK trong DB ép `AWAITING_COLLECTION` ⇔ COD |
| `AWAITING_PAYMENT` | `PAID` | Payment | Attempt `SUCCEEDED`; đơn còn `PENDING_PAYMENT` | Cùng câu UPDATE với `order_status → CONFIRMED` |
| `AWAITING_PAYMENT` | `VOIDED` | Cancellation/Expiry/Checkout | Chưa thu tiền | Attempt `INITIATED → VOIDED` |
| `AWAITING_COLLECTION` | `PAID` | Payment (khi giao thành công) | Shipment `DELIVERED` | Attempt COD `INITIATED → SUCCEEDED` |
| `AWAITING_COLLECTION` | `VOIDED` | Cancellation | Hủy trước đóng gói xong, hoặc `RETURNED_TO_SENDER` | Attempt COD `INITIATED → VOIDED` |
| `PAID` | `REFUND_PENDING` | Payment | Đơn bị hủy khi đã thu tiền, hoặc đổi trả được duyệt | Tạo `refunds` (`PENDING`) |
| `REFUND_PENDING` | `REFUNDED` | Payment (refund processor) | Refund `SUCCEEDED` | Attempt `SUCCEEDED → REFUNDED` |

Trạng thái attempt (`payment_attempts.status`): `INITIATED → SUCCEEDED | FAILED | VOIDED`; `SUCCEEDED → REFUNDED`. Một attempt `FAILED` (thanh toán online thất bại) **không** đổi `payment_status` của đơn; khách có thể thử lại đến khi hết hạn giữ chỗ.

### 4.3 `shipment_status`

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> PACKING: admin bắt đầu đóng gói
    PENDING --> CANCELLED: đơn bị hủy
    PACKING --> PACKED: admin xác nhận đã đóng gói
    PACKING --> CANCELLED: đơn bị hủy
    PACKED --> SHIPPED: admin bàn giao cho hãng
    SHIPPED --> IN_TRANSIT: hãng nhận hàng
    IN_TRANSIT --> OUT_FOR_DELIVERY: hãng đi giao
    OUT_FOR_DELIVERY --> DELIVERED: giao thành công
    OUT_FOR_DELIVERY --> DELIVERY_FAILED: giao không thành công
    DELIVERY_FAILED --> OUT_FOR_DELIVERY: giao lại, tối đa 3 lượt
    DELIVERY_FAILED --> RETURNED_TO_SENDER: hết lượt giao
    DELIVERED --> [*]
    RETURNED_TO_SENDER --> [*]
    CANCELLED --> [*]
```

| Từ | Đến | Actor được phép | Điều kiện / tác dụng |
|---|---|---|---|
| `PENDING` | `PACKING` | ADMIN | — |
| `PACKING` | `PACKED` | ADMIN | `packed_at` |
| `PACKED` | `SHIPPED` | ADMIN | Server sinh `tracking_number`, chọn `carrier_code` theo `shipping_method` (STANDARD → `MOCK_STANDARD`, EXPRESS → `MOCK_EXPRESS`), `shipped_at`, `next_simulation_at` |
| `SHIPPED` | `IN_TRANSIT` | ADMIN, CARRIER_SIMULATOR | — |
| `IN_TRANSIT` | `OUT_FOR_DELIVERY` | ADMIN, CARRIER_SIMULATOR | — |
| `OUT_FOR_DELIVERY` | `DELIVERED` | ADMIN, CARRIER_SIMULATOR | `delivered_at`; kích hoạt thu COD và hoàn tất đơn (6.3) |
| `OUT_FOR_DELIVERY` | `DELIVERY_FAILED` | ADMIN, CARRIER_SIMULATOR | `delivery_attempts + 1` |
| `DELIVERY_FAILED` | `OUT_FOR_DELIVERY` | ADMIN, CARRIER_SIMULATOR | Chỉ khi `delivery_attempts < 3` |
| `DELIVERY_FAILED` | `RETURNED_TO_SENDER` | ADMIN, CARRIER_SIMULATOR | Khi `delivery_attempts = 3` hoặc admin quyết định; `returned_at`; hệ thống hủy đơn (6.5) |
| `PENDING`, `PACKING` | `CANCELLED` | SYSTEM (từ Cancellation) | Chỉ do hủy đơn; `cancelled_at` |

Không cho phép: nhảy cóc (ví dụ `PENDING → SHIPPED`), đi lùi, hay chuyển ra khỏi trạng thái cuối. **Từ `PACKED` trở đi, shipment không thể `CANCELLED`.**

### 4.4 Ma trận hợp lệ giữa `order_status` và `payment_status`

Ma trận này được cưỡng chế bằng CHECK `chk_orders_status_matrix` trong DB, nên một lỗi logic ở tầng ứng dụng cũng không ghi được cặp sai.

| `order_status` ↓ \ `payment_status` → | AWAITING_PAYMENT | AWAITING_COLLECTION | PAID | VOIDED | REFUND_PENDING | REFUNDED |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `CREATING` | ✔ (online) | ✔ (COD) | | | | |
| `PENDING_PAYMENT` | ✔ | | | | | |
| `CONFIRMED` | | ✔ | ✔ | | | |
| `COMPLETED` | | | ✔ | | ✔ | ✔ |
| `CANCELLED` | | | | ✔ | ✔ | ✔ |
| `EXPIRED` | | | | ✔ | ✔ | ✔ |
| `FAILED` | | | | ✔ | | |

**Quy tắc ghi:** luôn cập nhật `order_status` và `payment_status` **trong cùng một câu UPDATE** (một lần flush của entity); cập nhật từng cột riêng sẽ vi phạm ma trận và bị DB từ chối.

Quan hệ với shipment (kiểm bằng truy vấn đối soát O1–O3): `CONFIRMED` ⇒ có shipment đang xử lý; `COMPLETED` ⇔ shipment `DELIVERED`; các đơn chưa vào xử lý hoặc đã `EXPIRED/FAILED` ⇒ không có shipment; đơn `CANCELLED` chỉ có shipment `CANCELLED` hoặc `RETURNED_TO_SENDER`.

## 5. Trạng thái hiển thị cho khách (`displayStatus`, tính ra)

| Điều kiện | `displayStatus` |
|---|---|
| `PENDING_PAYMENT` | Chờ thanh toán |
| `CONFIRMED` + shipment `PENDING` | Đã xác nhận, chờ xử lý |
| `CONFIRMED` + `PACKING` | Đang đóng gói |
| `CONFIRMED` + `PACKED` | Đã đóng gói, chờ bàn giao |
| `CONFIRMED` + `SHIPPED`/`IN_TRANSIT`/`OUT_FOR_DELIVERY` | Đang giao hàng |
| `CONFIRMED` + `DELIVERY_FAILED` | Giao không thành công, sẽ giao lại |
| `COMPLETED` | Hoàn tất |
| `CANCELLED` | Đã hủy (kèm tiến độ hoàn tiền nếu có) |
| `EXPIRED` | Hết hạn thanh toán |
| `FAILED` | Đặt hàng thất bại |

API chi tiết đơn trả thêm `allowedActions.canCancel` (đúng cửa sổ hủy ở 6.4) và `allowedActions.canRequestReturn` (luôn `false` trong MVP).

## 6. Luồng nghiệp vụ

### 6.1 Đặt hàng COD

1. Checkout như `ARCHITECTURE.md` mục 5.2: TX1 tạo đơn `CREATING` (`payment_status = AWAITING_COLLECTION`) + saga; lấy snapshot; giữ chỗ theo lô.
2. COD: Order gọi Inventory **xác nhận theo lô cho cả đơn** ngay (`/internal/v1/orders/{orderId}/reservations/confirm`, tất cả hoặc không, idempotent).
3. TX2 (một giao dịch): đơn `CREATING → CONFIRMED`; tạo `payment_attempts` COD `INITIATED` (số tiền = `grand_total`, tham chiếu `COD-<orderNumber>`); tạo `shipments` `PENDING`; ghi history (ORDER, PAYMENT, SHIPMENT); outbox `order.created`, `order.confirmed`.
4. Kết quả: `order_status = CONFIRMED`, `payment_status = AWAITING_COLLECTION`, `shipment_status = PENDING`, reservation `CONFIRMED`.

Nếu bước 3 lỗi sau khi đã confirm, saga bù trừ bằng `reservations/release` theo lô. Endpoint này nay hiểu là **"trả hàng về kho"**: `HELD → RELEASED`, `CONFIRMED → RESTOCKED`, đã trả rồi thì bỏ qua.

### 6.2 Đặt hàng online và thanh toán

1. Như 6.1 nhưng ở TX2 đơn thành `PENDING_PAYMENT` (`AWAITING_PAYMENT`), reservation còn `HELD` có hạn.
2. Khách bắt đầu thanh toán: `POST /orders/{id}/payments` tạo attempt `INITIATED` (idempotent theo `Idempotency-Key`) và trả đường dẫn **cổng thanh toán giả lập**; khách chọn thành công hoặc thất bại, cổng giả lập ký HMAC và gửi callback. Chuyển khoản dùng cùng cổng (mô phỏng quét mã QR). Thất bại → attempt `FAILED`, đơn vẫn `PENDING_PAYMENT`, khách thử lại được đến khi hết hạn giữ chỗ. Thanh toán thành công (qua callback có chữ ký, hoặc lối tắt `mock-payment` chỉ bật ở dev): Payment gọi Inventory **xác nhận theo lô cho cả đơn** (không gọi từ xa khi đang giữ khóa dòng), rồi chạy **cập nhật có điều kiện** cho đơn (cùng giao dịch đó đặt attempt `SUCCEEDED`):
   `UPDATE orders SET order_status='CONFIRMED', payment_status='PAID', confirmed_at=NOW(6), version=version+1 WHERE id=? AND order_status='PENDING_PAYMENT' AND payment_status='AWAITING_PAYMENT'`
   - 1 dòng: tạo shipment `PENDING`, ghi history, outbox `order.paid` + `order.confirmed`.
   - 0 dòng (đơn vừa bị hủy/hết hạn): attempt chuyển `FAILED` (mô phỏng: tiền chưa bị thu), không tạo shipment; hàng đã confirm sẽ được trả về kho khi consumer `order.cancelled`/`order.expired` xử lý.
3. Confirm trả `RESERVATION_EXPIRED` → attempt `FAILED`, đơn `EXPIRED` + `VOIDED`; không bao giờ `PAID`.

### 6.3 Đóng gói và giao hàng

**Hai cách cập nhật, cùng một điểm kiểm tra:**

- **Admin** gọi `POST /api/v1/admin/shipments/{shipmentId}/transitions` với `toStatus` và `expectedStatus` (trạng thái UI đang thấy). Lệch ⇒ `409 STATE_CONFLICT`; chuyển sai bảng 4.3 ⇒ `409 INVALID_STATE_TRANSITION`.
- **Job giả lập hãng vận chuyển** (`CarrierSimulatorJob`, chỉ bật khi `fashion.shipment.simulator.enabled=true`): quét shipment `SHIPPED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERY_FAILED` có `next_simulation_at <= now`, nhận dòng bằng `SELECT ... FOR UPDATE SKIP LOCKED`, gọi **cùng** `ShipmentService.transition` với `actor = CARRIER_SIMULATOR`, rồi đặt `next_simulation_at = now + step`. Tỷ lệ giao thất bại cấu hình được để demo `DELIVERY_FAILED`. Kho (PENDING → PACKED → SHIPPED) vẫn do admin thao tác; job chỉ thay hãng vận chuyển.

**Chuyển sang `DELIVERED` (một giao dịch):**

1. CAS: `UPDATE shipments SET shipment_status='DELIVERED', delivered_at=NOW(6), version=version+1 WHERE id=? AND shipment_status='OUT_FOR_DELIVERY'`; 0 dòng ⇒ `STATE_CONFLICT`.
2. **COD:** attempt `INITIATED → SUCCEEDED` (`completed_at`); xem như giả lập "đã thu đủ tiền" (cấu hình `fashion.payment.cod.auto-collect`, mặc định bật).
3. Đơn: `UPDATE orders SET order_status='COMPLETED', payment_status='PAID', completed_at=NOW(6), version=version+1 WHERE id=? AND order_status='CONFIRMED' AND payment_status IN ('AWAITING_COLLECTION','PAID')` (đơn online giữ `PAID`).
4. Ghi history cho SHIPMENT, PAYMENT (nếu COD) và ORDER; outbox `shipment.status-changed`, `order.paid` (COD), `order.completed`.

Gọi `DELIVERED` lần hai bị từ chối (đã ở trạng thái cuối) nên tiền chỉ thu một lần.

### 6.4 Hủy đơn

**Cửa sổ hủy** (cho khách và admin): `order_status ∈ {PENDING_PAYMENT, CONFIRMED}` **và** (chưa có shipment **hoặc** `shipment_status ∈ {PENDING, PACKING}`). Từ `PACKED` trở đi: `409 ORDER_NOT_CANCELLABLE`. Việc xử lý sau đó đi qua đổi trả/hoàn tiền (6.6) sau khi giao; riêng hàng bị trả về người gửi thì hệ thống tự hủy (6.5).

**Giao dịch hủy (hoàn toàn trong Order DB, không gọi từ xa):**

1. `SELECT ... FROM orders WHERE id=? FOR UPDATE`; kiểm tra quyền sở hữu (khách) và cửa sổ hủy.
2. CAS shipment (nếu có): `UPDATE shipments SET shipment_status='CANCELLED', cancelled_at=NOW(6), version=version+1 WHERE id=? AND shipment_status IN ('PENDING','PACKING')`; 0 dòng ⇒ admin vừa đóng gói xong ⇒ rollback, trả `ORDER_NOT_CANCELLABLE`.
3. Cập nhật đơn **một câu UPDATE** theo bảng dưới (cùng `cancelled_at`, `cancelled_by`, `cancel_reason`, `version`).
4. Cập nhật attempt, tạo refund nếu cần, ghi history, outbox `order.cancelled`. Commit.
5. Sau commit (nếu có refund): `RefundProcessor` giả lập xử lý và hoàn tất bằng một giao dịch CAS riêng (6.4.2).
6. Inventory nhận `order.cancelled` và **tự quyết định theo trạng thái reservation** (6.4.1).

| Tình huống | Đơn | `payment_status` | Attempt | Shipment | Refund | Kho (Inventory consumer) |
|---|---|---|---|---|---|---|
| Online chưa thanh toán | `PENDING_PAYMENT → CANCELLED` | `AWAITING_PAYMENT → VOIDED` | `INITIATED → VOIDED` | không có | không | `HELD → RELEASED` |
| COD, shipment `PENDING`/`PACKING` | `CONFIRMED → CANCELLED` | `AWAITING_COLLECTION → VOIDED` | COD `INITIATED → VOIDED` | `→ CANCELLED` | không | `CONFIRMED → RESTOCKED` |
| Online đã thanh toán, `PENDING`/`PACKING` | `CONFIRMED → CANCELLED` | `PAID → REFUND_PENDING → REFUNDED` | `SUCCEEDED → REFUNDED` (khi refund xong) | `→ CANCELLED` | tạo `ORDER_CANCELLED`, số tiền = đã thu | `CONFIRMED → RESTOCKED` |
| Từ `PACKED` trở đi | không đổi | không đổi | không đổi | không đổi | không | không đổi — trả `ORDER_NOT_CANCELLABLE` |

**Nhất quán:** đơn và thanh toán thay đổi **atomic** ở Order DB; tồn kho được trả về **bất đồng bộ** qua outbox → có một cửa sổ ngắn (giây) đơn đã hủy mà kho chưa cộng lại. Đó là eventual consistency có chủ đích; consumer idempotent và outbox tự thử lại, nên không thể "hủy xong mà không bao giờ trả hàng".

#### 6.4.1 Inventory: `order.cancelled` → release hoặc restock

Với từng reservation của đơn (xử lý theo `variant_id` tăng dần, khóa theo thứ tự chung — thêm: **dòng reservation được khóa sau cùng**, sau khi đọc không khóa để biết allocation):

| Trạng thái hiện tại | Hành động |
|---|---|
| `HELD` | `RELEASED` (như `DATABASE_DESIGN` mục 5.5) |
| `CONFIRMED` | **`RESTOCKED`** (mục 5.8 của `DATABASE_DESIGN`): `on_hand += q`, `regular_available += q`; flash: allocation `sold −= q`, `released += q`, hạn mức `purchased −= q`; ghi movement `RESTOCK` |
| `RELEASED`, `EXPIRED`, `RESTOCKED` | Bỏ qua (idempotent) |

Hàng flash đã bán **luôn về kho thường**, không quay lại bucket flash. Hạn mức mua của khách được hoàn khi hủy/giao thất bại (đề xuất; xem mục 15).

#### 6.4.2 Hoàn tiền sau khi hủy đơn đã thanh toán

1. Trong giao dịch hủy: `refunds` (`PENDING`, `reason = ORDER_CANCELLED`, `payment_attempt_id` = attempt `SUCCEEDED`, khóa idempotency `CANCEL:<orderId>`); đơn `payment_status = REFUND_PENDING`.
2. Sau commit, `RefundProcessor` (mock, thành công ngay) chạy CAS: refund `PENDING → SUCCEEDED` (`processed_at`), attempt `SUCCEEDED → REFUNDED`, đơn `REFUND_PENDING → REFUNDED`, history, outbox `refund.succeeded`.
3. Nếu tiến trình chết giữa chừng, job phục hồi quét refund `PENDING` quá 1 phút và chạy lại; khóa idempotency bảo đảm không hoàn hai lần. Nếu mock mô phỏng thất bại: refund `FAILED` (có `failure_reason`), đơn giữ `REFUND_PENDING`; admin thử lại bằng `POST /api/v1/admin/refunds/{id}/retry` (đặt lại `PENDING`, xóa `processed_at`).

```mermaid
sequenceDiagram
    actor KH as Khách hàng
    participant O as Order Service
    participant DB as order_db
    participant MQ as RabbitMQ
    participant I as Inventory Service
    KH->>O: POST /orders/{id}/cancel
    O->>DB: SELECT đơn FOR UPDATE, kiểm tra cửa sổ hủy
    O->>DB: CAS shipment sang CANCELLED, 0 dòng thì rollback ORDER_NOT_CANCELLABLE
    O->>DB: UPDATE đơn CANCELLED và payment_status trong một câu
    O->>DB: attempt VOIDED hoặc tạo refund, history, outbox order.cancelled
    O-->>KH: 200 đã hủy
    DB-->>MQ: outbox publisher gửi order.cancelled
    MQ->>I: order.cancelled
    I->>I: reservation HELD thì RELEASED, CONFIRMED thì RESTOCKED, còn lại bỏ qua
    Note over O: sau commit nếu có refund, RefundProcessor hoàn tất REFUND_PENDING sang REFUNDED
```

### 6.5 Giao thất bại và hàng quay về kho

`DELIVERY_FAILED → RETURNED_TO_SENDER` kích hoạt `cancelBySystem(DELIVERY_FAILED)` **trong cùng giao dịch** với việc đổi shipment: đơn `CONFIRMED → CANCELLED` (`cancelled_by = SYSTEM`, `cancel_reason = DELIVERY_FAILED`); COD: `payment_status → VOIDED`, attempt `VOIDED`; online đã thu tiền: `REFUND_PENDING` + refund `DELIVERY_FAILED`; outbox `order.cancelled` ⇒ kho `CONFIRMED → RESTOCKED`. Đường này **không** bị chặn bởi cửa sổ hủy vì hàng đã thật sự quay về.

### 6.6 Khung đổi trả và hoàn tiền (chưa triển khai đầy đủ)

**Đã thiết kế, chưa làm giao diện/xử lý chi tiết.**

- **Điều kiện đủ để yêu cầu (dự kiến):** đơn `COMPLETED`, shipment `DELIVERED`, trong `fashion.returns.window-days` (mặc định 7, cần xác nhận), không có yêu cầu đang mở (DB: duy nhất một yêu cầu mở cho mỗi đơn).
- **Trạng thái `return_status`:**

```mermaid
stateDiagram-v2
    [*] --> REQUESTED
    REQUESTED --> APPROVED: admin duyệt
    REQUESTED --> REJECTED: admin từ chối
    REQUESTED --> CANCELLED: khách rút yêu cầu
    APPROVED --> RECEIVED: kho nhận lại hàng
    APPROVED --> CANCELLED: khách rút yêu cầu
    RECEIVED --> REFUNDED: hoàn tiền thành công
    REJECTED --> [*]
    CANCELLED --> [*]
    REFUNDED --> [*]
```

- **Dữ liệu:** `return_requests` (cả đơn, `resolution = REFUND`; `EXCHANGE` để dành), `refunds` dùng chung với hủy đơn (`reason = RETURN` bắt buộc có `return_request_id`).
- **Điểm mở rộng:** interface `ReturnPolicy` (điều kiện/thời hạn), `RefundProcessor` (mock → cổng thật), sự kiện dành sẵn `return.received` (Order → Inventory) để nhập kho sau kiểm tra chất lượng (**chưa dùng**), bảng `return_request_items` (migration sau) cho đổi trả theo dòng.
- **Trong MVP:** các API trả `501 FEATURE_NOT_AVAILABLE` khi `fashion.returns.enabled=false` (mặc định); module `returns/` chỉ có enum trạng thái, bảng chuyển trạng thái và interface (có unit test cho bảng chuyển), không có controller/service.

## 7. Nhất quán, đồng thời và idempotency

| Vấn đề | Quy tắc |
|---|---|
| Hai thao tác đua trên cùng đơn/shipment (admin đóng gói ↔ khách hủy, thanh toán ↔ hủy, admin ↔ job giả lập) | Compare-and-set bằng `UPDATE ... WHERE <trạng thái cũ>`: 0 dòng ⇒ thua cuộc ⇒ `STATE_CONFLICT`/`ORDER_NOT_CANCELLABLE`. Giao dịch hủy còn khóa dòng đơn (`FOR UPDATE`). Cột `version` dùng cho khóa lạc quan ở tầng JPA. **Đã chạy thử 200 lần đua hủy ↔ đóng gói: đúng một bên thắng mỗi lần, trạng thái cuối luôn nhất quán.** |
| Gọi từ xa trong giao dịch | **Không** gọi từ xa khi đang giữ khóa dòng. Trình tự: kiểm tra → gọi Inventory (idempotent) → giao dịch CAS ngắn → bù trừ nếu CAS thua. |
| Ghi hai cột trạng thái | Cùng một câu UPDATE (DB cưỡng chế ma trận 4.4). |
| Sự kiện trùng/đảo thứ tự | Inbox + xử lý theo trạng thái hiện tại. `order.confirmed` muộn sau `order.cancelled` thấy reservation đã `RELEASED` ⇒ bỏ qua; `order.cancelled` đến sau confirm ⇒ `RESTOCKED`. Đã chạy thử: 10 sự kiện hủy trùng song song chỉ trả hàng đúng một lần; confirm đua với hủy luôn hội tụ về `RELEASED` hoặc `RESTOCKED`. |
| Lịch sử | Mỗi lần đổi trạng thái ghi **một** dòng `order_status_history` trong cùng giao dịch (`entity_type`, `from_status`, `to_status`, `actor_type`, `actor_id`, `reason`, `seq` để sắp xếp ổn định). Chuyển bị từ chối không ghi. Bảng chỉ thêm, không sửa/xóa. |
| Idempotency | Hủy lặp trả cùng kết quả; refund theo `(order_id, idempotency_key)`; attempt COD theo `COD:<orderId>`; callback thanh toán theo `payment_reference`. |
| Đối soát | O1–O5 (mục 4.4) cộng R1–R4 của Inventory; chạy sau mỗi bài test và hằng đêm. |

## 8. Dữ liệu mới (Order DB V2, Inventory DB V2)

| Bảng/cột | Nội dung | Ràng buộc chính |
|---|---|---|
| `orders` (đổi) | `status → order_status`; thêm `completed_at`, `cancelled_at`, `cancelled_by`, `version`; `payment_status` giá trị mới | CHECK ma trận 4.4, `AWAITING_COLLECTION ⇔ COD`, trường bắt buộc khi `CANCELLED`/`COMPLETED`/`CONFIRMED` |
| `payment_attempts` (đổi) | thêm `COD`, `VOIDED`; `completed_at`, `failure_reason`, `version` | `INITIATED ⇔ completed_at IS NULL` |
| `order_items` (đổi, **V3**) | thêm `list_price` (giá niêm yết lúc đặt) | `list_price ≥ unit_price`; dòng cũ gán `list_price = unit_price` |
| `shipments` (mới) | Một vận đơn cho mỗi đơn: `shipment_status`, `carrier_code`, `tracking_number`, `delivery_attempts`, mốc thời gian, `next_simulation_at`, `version` | `UNIQUE(order_id)`, `UNIQUE(tracking_number)`, mốc thời gian bắt buộc theo trạng thái, `delivery_attempts ≤ 3`, hãng ∈ `MOCK_STANDARD/MOCK_EXPRESS` |
| `order_status_history` (mới) | Dòng thời gian của ORDER, SHIPMENT, PAYMENT (RETURN, REFUND dành sẵn) | `entity_type`, `actor_type` hợp lệ, `from_status ≠ to_status` |
| `return_requests` (mới, khung) | Yêu cầu đổi trả theo cả đơn | Một yêu cầu **mở** cho mỗi đơn; mốc `decided_at`/`received_at` theo trạng thái |
| `refunds` (mới) | Hoàn tiền cho hủy đơn và đổi trả | `reason = RETURN ⇔ có return_request_id`, `amount > 0`, `PENDING ⇔ processed_at NULL`, `UNIQUE(order_id, idempotency_key)` |
| `inventory_db.reservations` (đổi) | thêm trạng thái `RESTOCKED`, cột `restocked_at` | `RESTOCKED ⇔ restocked_at NOT NULL` |
| `inventory_db.inventory_movements` (đổi) | thêm loại `RESTOCK` | `UNIQUE(reference_type, reference_id, movement_type)` ⇒ trả hàng đúng một lần |

ERD đầy đủ ở `DATABASE_DESIGN.md` mục 2.4. Ánh xạ khi nâng cấp từ V1 (dữ liệu cũ nếu có):

| V1 `status` | V1 `payment_status` | → `order_status` | → `payment_status` |
|---|---|---|---|
| `PENDING_COD`, `PAID`, `PROCESSING`, `SHIPPED` (COD hoặc đã thanh toán) | bất kỳ | `CONFIRMED` | `PAID` nếu đã trả, ngược lại `AWAITING_COLLECTION` |
| các trạng thái trên nhưng chưa thanh toán và không phải COD (dữ liệu bất thường) | | `PENDING_PAYMENT` | `AWAITING_PAYMENT` |
| `CREATING` / `PENDING_PAYMENT` | | giữ nguyên | COD → `AWAITING_COLLECTION`, còn lại `AWAITING_PAYMENT` |
| `COMPLETED` | | giữ nguyên | `REFUNDED` nếu đã hoàn, ngược lại `PAID` |
| `CANCELLED`, `EXPIRED`, `FAILED` | `PAID` / `REFUNDED` / khác | giữ nguyên | `REFUND_PENDING` / `REFUNDED` / `VOIDED` |

Migration **không** tự tạo `shipments` cho đơn cũ; giả định V2 chạy khi chưa có dữ liệu thật (môi trường phát triển). Nếu có dữ liệu thật, cần script bổ sung riêng.

## 9. API

### 9.1 Khách hàng (qua Gateway)

| API | Mô tả |
|---|---|
| `GET /api/v1/orders/{orderId}` | Chi tiết đơn: `orderStatus`, `paymentStatus`, `shipment{status, carrierCode, trackingNumber, packedAt, shippedAt, deliveredAt, deliveryAttempts}`, `displayStatus`, `allowedActions{canCancel, canRequestReturn}` |
| `GET /api/v1/orders/{orderId}/tracking` | Dòng thời gian từ `order_status_history` (ORDER, SHIPMENT, PAYMENT) theo `seq`; chỉ đơn của chính khách |
| `POST /api/v1/orders/{orderId}/cancel` | Body `{reasonCode, note}`; chỉ trong cửa sổ hủy. Lỗi: `409 ORDER_NOT_CANCELLABLE` |
| `POST /api/v1/orders/{orderId}/payments` | Bắt đầu thanh toán online/chuyển khoản: tạo attempt `INITIATED`, trả `paymentReference` và đường dẫn cổng giả lập; bắt buộc `Idempotency-Key`; đơn không ở `PENDING_PAYMENT` → `409 PAYMENT_NOT_ALLOWED` |
| `GET /api/v1/mock-gateway/{paymentReference}`, `POST .../approve`, `POST .../decline` | Cổng thanh toán giả lập (chỉ khi `fashion.payment.mock-gateway.enabled`); chỉ chủ đơn thao tác được; sau khi chọn, cổng ký HMAC và gửi `mock-callback` |
| `POST /api/v1/orders/{orderId}/mock-payment` | **Chỉ bật ở profile dev** (`fashion.payment.mock-endpoint.enabled`); tắt thì trả `404` |
| `POST /api/v1/payments/mock-callback` | Callback cổng thanh toán giả lập, header `X-Signature` = HMAC-SHA256 của nội dung với `fashion.payment.callback-secret`; sai chữ ký ⇒ `401 INVALID_SIGNATURE`; trùng `paymentReference` ⇒ xử lý một lần |
| `POST /api/v1/orders/{orderId}/return-requests` | **Dành sẵn:** `501 FEATURE_NOT_AVAILABLE` trong MVP |

### 9.2 Quản trị (`ROLE_ADMIN`)

| API | Mô tả |
|---|---|
| `GET /api/v1/admin/orders` | Lọc `orderStatus`, `paymentStatus`, `shipmentStatus`, `from`, `to`, `keyword`, phân trang |
| `GET /api/v1/admin/orders/{orderId}` và `.../history` | Chi tiết và lịch sử thay đổi |
| `POST /api/v1/admin/shipments/{shipmentId}/transitions` | Body `{toStatus, expectedStatus, note, carrierCode?}`; kiểm tra bảng 4.3 |
| `POST /api/v1/admin/orders/{orderId}/cancel` | Hủy trong **cùng cửa sổ** như khách (không hủy sau `PACKED`) |
| `POST /api/v1/admin/refunds/{refundId}/retry` | Thử lại hoàn tiền thất bại |
| `GET/POST /api/v1/admin/return-requests/**` | **Dành sẵn:** `501` trong MVP |

### 9.3 Nội bộ (Inventory)

`POST /internal/v1/orders/{orderId}/reservations/release` nay là **"trả hàng về kho"** (`HELD → RELEASED`, `CONFIRMED → RESTOCKED`, còn lại bỏ qua). Cùng logic được consumer `order.cancelled` dùng.

`POST /internal/v1/orders/{orderId}/reservations/confirm` xác nhận **cả đơn** trong một giao dịch: dòng đã `CONFIRMED` bỏ qua; có dòng không còn `HELD` → `409 RESERVATION_EXPIRED`, không đổi gì (`DATABASE_DESIGN.md` §5.4).

### 9.4 Mã lỗi mới

| HTTP | Mã | Ý nghĩa |
|---|---|---|
| 409 | `ORDER_NOT_CANCELLABLE` | Ngoài cửa sổ hủy hoặc đơn đã ở trạng thái cuối |
| 409 | `INVALID_STATE_TRANSITION` | Chuyển trạng thái không có trong bảng |
| 409 | `STATE_CONFLICT` | `expectedStatus` không khớp hoặc thua cuộc đua CAS |
| 409 | `PAYMENT_NOT_ALLOWED` | Đơn không ở trạng thái nhận thanh toán |
| 401 | `INVALID_SIGNATURE` | Callback sai chữ ký |
| 501 | `FEATURE_NOT_AVAILABLE` | Tính năng đổi trả chưa mở |

## 10. Sự kiện RabbitMQ

| Routing key | Phát bởi | Nhận bởi | Ghi chú |
|---|---|---|---|
| `order.created`, `order.confirmed`, `order.paid` | Order | Notification (`order.confirmed` còn tới Inventory làm lưới an toàn) | `order.paid` cũng phát khi COD thu tiền |
| `order.cancelled` | Order | Inventory, Notification | Inventory: **release hoặc restock** theo trạng thái reservation. Payload: `orderId`, `reason`, `cancelledBy`, `previousOrderStatus` |
| `order.expired` | Order | Inventory | Bỏ qua nếu đã xử lý |
| `order.completed` | Order | Notification | **Mới** |
| `shipment.status-changed` | Order | Notification | **Mới** — mỗi lần đổi `shipment_status` |
| `refund.succeeded` | Order | Notification | **Mới** |
| `inventory.reservation-expired` | Inventory | Order | Đơn `PENDING_PAYMENT → EXPIRED` |
| `return.received` | — | — | **Dành sẵn** cho khung đổi trả, chưa dùng |

## 11. Module trong Order Service

| Module | Trách nhiệm | Không được làm |
|---|---|---|
| `order` | Entity đơn, chuyển `order_status` hợp lệ, history, API đơn/tracking | Sửa trực tiếp `payment_attempts`, `shipments` |
| `checkout` (+`saga`, `flashsale`) | Tạo đơn `CREATING`, điều phối Product/Inventory, TX2, phục hồi | Chứa logic thanh toán/giao hàng |
| `payment` | Phương thức COD/chuyển khoản/online giả lập, attempt, `payment_status`, callback giả lập, `RefundProcessor` (mock), refund | Đổi `order_status` trực tiếp (gọi cổng của `order`) |
| `fulfillment` | Quy tắc đóng gói: `PENDING → PACKING → PACKED`, API admin cho kho | Đổi trạng thái vận chuyển sau `PACKED` |
| `shipment` | Vận đơn giả lập, bàn giao hãng, `SHIPPED … DELIVERED`, `CarrierSimulatorJob`, tracking | Đổi `payment_status`, `order_status` trực tiếp |
| `cancellation` | Cửa sổ hủy, giao dịch hủy, hủy hệ thống (`DELIVERY_FAILED`), phát `order.cancelled` | Gọi Inventory đồng bộ |
| `returns` | **Khung:** enum trạng thái, bảng chuyển, interface `ReturnPolicy`; chưa có controller/service | Chứa xử lý chi tiết trong MVP |

Các module trao đổi qua interface tầng `application` (và domain event trong cùng giao dịch); module này không đọc repository của module kia. Có thể thêm test kiến trúc (ArchUnit) để cưỡng chế.

## 12. Cấu hình

| Thuộc tính | Mặc định | Ý nghĩa |
|---|---|---|
| `fashion.payment.mock-endpoint.enabled` | `true` (dev), `false` (prod) | Cho phép khách gọi `mock-payment` |
| `fashion.payment.mock-gateway.enabled` | `true` (dev, demo) | Bật cổng thanh toán giả lập |
| `fashion.payment.callback-secret` | — | Bí mật HMAC cho callback giả lập |
| `fashion.payment.cod.auto-collect` | `true` | Tự thu COD khi `DELIVERED` |
| `fashion.shipment.simulator.enabled` | `true` (dev), `false` (prod) | Bật job giả lập hãng |
| `fashion.shipment.simulator.step-seconds` | 20 | Khoảng cách giữa hai bước giả lập |
| `fashion.shipment.simulator.failure-rate` | 0.0 | Xác suất giao thất bại |
| `fashion.shipment.max-delivery-attempts` | 3 | Không vượt 3 (CHECK trong DB) |
| `fashion.returns.enabled` | `false` | Mở API đổi trả (MVP: khung) |
| `fashion.returns.window-days` | 7 | Thời hạn đổi trả (cần xác nhận) |

## 13. Phân quyền

| Hành động | Khách | Admin | Hệ thống / giả lập |
|---|:-:|:-:|:-:|
| Xem đơn, tracking của mình | ✔ | | |
| Hủy đơn trong cửa sổ hủy | ✔ (đơn của mình) | ✔ | |
| Đóng gói (`PENDING → PACKED`), bàn giao (`SHIPPED`) | | ✔ | |
| Chuyển trạng thái vận chuyển sau `SHIPPED` | | ✔ | ✔ (job giả lập) |
| Xem/lọc mọi đơn, xem lịch sử | | ✔ | |
| Thử lại hoàn tiền | | ✔ | ✔ (job phục hồi) |
| Hủy do giao thất bại, hết hạn giữ chỗ | | | ✔ |

## 14. Kịch bản kiểm thử cần thực hiện

Ký hiệu: **DB** = đã kiểm chứng ở tầng database (`tests/db/test_order_lifecycle_db.py`, 102/102 đạt); **API** = cần viết khi có mã service.

### 14.1 Trạng thái và lịch sử

| ID | Kịch bản | Kỳ vọng | Mức |
|---|---|---|---|
| T18 | Duyệt toàn bộ cặp (từ, đến) của 3 máy trạng thái (unit test enum) | Chỉ các chuyển trong bảng 4.1–4.3 được phép; còn lại `INVALID_STATE_TRANSITION` | API |
| T19 | Đi hết chuỗi `PENDING → … → DELIVERED`; thử nhảy cóc `PENDING → SHIPPED` | Chuỗi đúng thành công; nhảy cóc bị từ chối, không đổi dữ liệu | API |
| T20 | Admin gửi `expectedStatus` cũ | `409 STATE_CONFLICT` | API |
| T21 | Mỗi lần đổi trạng thái | Đúng một dòng history (actor, from, to); chuyển bị từ chối không ghi | API |
| T22 | Ghi cặp `order_status/payment_status` sai ma trận; đổi một cột riêng lẻ | DB từ chối | DB |

### 14.2 COD và thanh toán

| ID | Kịch bản | Kỳ vọng | Mức |
|---|---|---|---|
| T23 | Đặt COD | `CONFIRMED` + `AWAITING_COLLECTION` + attempt COD `INITIATED` + shipment `PENDING` + reservation `CONFIRMED` | API |
| T24 | COD giao thành công | Một giao dịch: shipment `DELIVERED`, attempt `SUCCEEDED`, `PAID`, đơn `COMPLETED` | API |
| T25 | COD giao thất bại 3 lần | `RETURNED_TO_SENDER` → đơn `CANCELLED` (`DELIVERY_FAILED`), `VOIDED`, kho `RESTOCKED` | API |
| T26 | Gọi `DELIVERED` hai lần | Thu tiền một lần | API |
| T27 | Thanh toán online thành công | `CONFIRMED` + `PAID` + shipment `PENDING` + reservation `CONFIRMED` | API |
| T28 | Thanh toán sau khi hết hạn giữ chỗ (thay T10 cũ) | `RESERVATION_EXPIRED`; đơn `EXPIRED` + `VOIDED`, không bao giờ `PAID` | API |
| T29 | `mock-payment` khi tắt cờ; callback sai/thiếu chữ ký | `404`; `401 INVALID_SIGNATURE` | API |
| T30 | Callback trùng `paymentReference` | Xử lý một lần | API |

### 14.3 Hủy đơn và kho

| ID | Kịch bản | Kỳ vọng | Mức |
|---|---|---|---|
| T31 | Hủy khi `PENDING_PAYMENT` | `CANCELLED` + `VOIDED`; reservation `RELEASED` | API |
| T32 | Hủy COD khi shipment `PENDING`/`PACKING` | `CANCELLED`, attempt `VOIDED`, shipment `CANCELLED`, reservation `RESTOCKED`, tồn kho trở lại | API + DB (giao dịch trả kho) |
| T33 | Hủy khi `PACKED`/`SHIPPED`/`IN_TRANSIT`/… (khách và admin) | `409 ORDER_NOT_CANCELLABLE`, không đổi gì | API |
| T34 | Hủy đơn online đã thanh toán (trước đóng gói) | `REFUND_PENDING → REFUNDED`, refund `SUCCEEDED`, attempt `REFUNDED`, kho `RESTOCKED` | API |
| T35 | Gửi hai yêu cầu hủy | Một lần hủy; lần hai trả kết quả nhất quán | API |
| T36 | Hủy đua với admin đóng gói (200 lần) | Đúng một bên thắng; cuối cùng hoặc (shipment `CANCELLED`, đơn `CANCELLED`, `VOIDED`) hoặc (`PACKED`, `CONFIRMED`) | **DB** |
| T37 | Thanh toán đua với hủy | Không tồn tại đơn "đã thu tiền mà bị hủy không hoàn" | API |
| T38 | `order.cancelled` giao trùng (10 luồng song song) | Trả hàng về kho đúng một lần; stock đúng | **DB** |
| T39 | Hủy đơn Flash Sale đã xác nhận | Hàng về kho thường, allocation `sold → released`, hạn mức mua được hoàn | **DB** |
| T40 | Tắt consumer Inventory, hủy đơn, bật lại | Hàng vẫn được trả về (outbox + inbox) | API |
| T41 | Hoàn tiền thất bại (mô phỏng) rồi thử lại | Giữ `REFUND_PENDING`; thử lại thành công, không hoàn hai lần | API |
| T42 | Xác nhận đua với hủy cho cùng reservation `HELD` | Hội tụ về `RELEASED` hoặc `RESTOCKED`; R1–R4 sạch | **DB** |

### 14.4 Giả lập hãng vận chuyển và admin

| ID | Kịch bản | Kỳ vọng | Mức |
|---|---|---|---|
| T43 | Job tự đẩy `SHIPPED → IN_TRANSIT → OUT_FOR_DELIVERY → DELIVERED` | Mỗi `step-seconds` một bước, có history `CARRIER_SIMULATOR` | API |
| T44 | Hai instance Order cùng chạy job | Mỗi shipment đẩy đúng một bước mỗi lượt (`SKIP LOCKED`) | API |
| T45 | `failure-rate = 1` | `DELIVERY_FAILED` tối đa 3 lần rồi `RETURNED_TO_SENDER`; không vượt 3 lượt | API (+ DB: `delivery_attempts ≤ 3`) |
| T46 | Admin và job cùng chuyển một shipment | Một bên thắng, bên kia nhận `STATE_CONFLICT` | API |

### 14.5 Khung đổi trả, đối soát, quyền

| ID | Kịch bản | Kỳ vọng | Mức |
|---|---|---|---|
| T47 | API đổi trả khi `returns.enabled=false` | `501 FEATURE_NOT_AVAILABLE` | API |
| T48 | Hai yêu cầu đổi trả mở cho một đơn; bảng chuyển `return_status` | DB từ chối cái thứ hai; unit test bảng chuyển hợp lệ | **DB** (một phần) + API |
| T49 | O1–O5 sau mỗi bài test vòng đời | 0 dòng; bắt được dữ liệu sai | **DB** |
| T50 | Khi mọi sự kiện đã xử lý: đơn `CANCELLED`/`EXPIRED` | Không còn reservation `HELD`/`CONFIRMED` (đối chiếu chéo `order_db` ↔ `inventory_db` bằng harness) | API |
| T51 | Khách xem tracking của đơn người khác; khách gọi API admin | `404`/`403` | API |
| T52 | Nâng cấp V1 → V2 với dữ liệu cũ (21 tổ hợp) | Ánh xạ đúng, giữ `updated_at`, mọi CHECK mới thỏa | **DB** |

(T9 và T10 trong `ARCHITECTURE.md` mục 16.2 được thay bằng T23/T26 và T28 theo nghĩa trạng thái mới.)

## 15. Giả định và điểm cần xác nhận

Những mục sau là **đề xuất** nhóm cần chốt; thiết kế hiện đang giả định như cột giữa.

| Điểm | Giả định hiện tại | Nếu khác |
|---|---|---|
| Hoàn hạn mức mua Flash Sale khi hủy/giao thất bại | **Có hoàn** (`purchased_qty` giảm) | Không hoàn nếu muốn chống lạm dụng; đổi một dòng trong giao dịch trả hàng |
| Hàng flash đã bán khi hủy | Về kho **thường** | Về bucket flash nếu chiến dịch còn chạy (cần thêm điều kiện, chưa làm) |
| Thu COD | Tự động khi `DELIVERED` | Bật `auto-collect=false` rồi thêm thao tác xác nhận thu của admin |
| Thời hạn đổi trả | 7 ngày | Sửa `fashion.returns.window-days` |
| Đổi trả theo dòng, đổi hàng (`EXCHANGE`), hoàn một phần | Ngoài MVP | Migration sau (`return_request_items`) |
| Admin hủy sau `PACKED` | **Không cho** | Cần thiết kế riêng (chặn gói hàng, phục hồi kho) |
| Một đơn nhiều lần giao (tách kiện) | Một vận đơn mỗi đơn (`UNIQUE(order_id)`) | Bỏ ràng buộc ở migration sau |
| Allocation Flash Sale `ACTIVE` ngay khi publish (trước `starts_at`) | An toàn nhờ Order luôn gọi `validate` trước | Có thể thêm trạng thái `SCHEDULED` cho allocation ở migration sau |
