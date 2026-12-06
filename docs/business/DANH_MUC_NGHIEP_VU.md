# Danh mục nghiệp vụ và phạm vi triển khai

**Phiên bản:** 3.0 (05/12/2026)  
**Mục đích:** bản đồ toàn bộ nghiệp vụ của hệ thống — mỗi nghiệp vụ thuộc service nào, làm gì trong MVP, để lại gì cho Phase 2, không làm gì, dữ liệu nằm ở đâu và còn điều gì phải chốt. Đây là khung để viết báo cáo và để phân tích sâu từng nghiệp vụ (theo khung 20 mục) trong `docs/analysis/<nghiệp vụ>/`.

**Ký hiệu**

| Ký hiệu | Ý nghĩa |
|---|---|
| ✅ | Đã có trong thiết kế (tài liệu, lược đồ hoặc API) |
| ➕ | Bổ sung ở v3.0 để thiết kế hoàn chỉnh — đã đưa vào thiết kế, nhóm có thể bỏ nếu không đồng ý |
| ⏳ | Phase 2 — làm sau khi MVP đã nghiệm thu |
| ✖ | Không triển khai |
| ❓ | Cần nhóm xác nhận (giá trị đang dùng là giả định, ghi rõ bên cạnh) |

Ưu tiên MVP theo thứ tự nhóm đã chốt: **1** Auth, Product, Inventory, Order lõi · **2** đặt hàng, COD, giữ hàng, hủy đơn · **3** đóng gói, giao hàng, theo dõi (giả lập) · **4** Flash Sale · **5** monitoring, test tải, resilience · **Nên có** = làm nếu kịp trong 12 tuần.

## 1. Bản đồ tổng quan

| # | Nghiệp vụ | Service / module sở hữu | Phạm vi | Ưu tiên | Tài liệu chi tiết |
|---|---|---|---|---|---|
| 1 | Tài khoản và khách hàng | Auth (`user`, `role`, `token`); Order (`address`, `wishlist`) | MVP | 1 | `ARCHITECTURE.md` §9 · `DATABASE_DESIGN.md` §3.1 |
| 2 | Danh mục và sản phẩm | Product (`category`, `product`, `image`, `attribute`, `collection`) | MVP | 1 | `DATABASE_DESIGN.md` §3.2 |
| 3 | Biến thể, màu, size, SKU | Product (`variant`) | MVP | 1 | `DATABASE_DESIGN.md` §1, §3.2 |
| 4 | Tìm kiếm và lọc | Product (`search`) | MVP | 1 | mục 3.4 bên dưới |
| 5 | Giá bán và khuyến mãi | Product (giá), Flash Sale (giá sale), Order (snapshot) | MVP + Phase 2 | 1 / 4 | `DOI_CHIEU_ERD.md` §6 |
| 6 | Giỏ hàng | Order (`cart`) | MVP | 1 | `DATABASE_DESIGN.md` §3.4 |
| 7 | Checkout và đặt hàng | Order (`checkout`, `saga`) | MVP | 2 | `ARCHITECTURE.md` §5.2 |
| 8 | Thanh toán | Order (`payment`) | MVP | 2 | `ORDER_LIFECYCLE.md` §4.2, §6.1–6.2 |
| 9 | Quản lý tồn kho | Inventory | MVP | 1 | `DATABASE_DESIGN.md` §3.3, §5 |
| 10 | Flash Sale | Flash Sale + Inventory + Order | MVP (sau cổng quyết định) | 4 | `docs/flash-sale/README.md` |
| 11 | Đóng gói và giao hàng | Order (`fulfillment`, `shipment`) | MVP | 3 | `ORDER_LIFECYCLE.md` §4.3, §6.3 |
| 12 | Theo dõi hành trình đơn hàng | Order (`order`, `shipment`) | MVP | 3 | `ORDER_LIFECYCLE.md` §5, §9 |
| 13 | Hủy đơn | Order (`cancellation`) + Inventory | MVP | 2 | `ORDER_LIFECYCLE.md` §6.4–6.5 |
| 14 | Đổi trả và hoàn tiền | Order (`returns`, `payment`) | Khung MVP + Phase 2 | 2 (hoàn tiền khi hủy) | `ORDER_LIFECYCLE.md` §6.6 |
| 15 | Quản trị hệ thống | Mọi service (API admin) | MVP | 1–3 | `docs/api/API_CATALOG.md` |
| 16 | Thông báo | notification-worker | MVP tối thiểu + Phase 2 | Nên có | `ARCHITECTURE.md` §7 |
| 17 | Thống kê và báo cáo | Order, Inventory (đọc dữ liệu của mình) | Phase 2 | — | mục 3.17 |
| 18 | Đánh giá sản phẩm (từ ERD tham khảo) | Product (`review`) | Phase 2 | — | `DOI_CHIEU_ERD.md` |

## 2. Quan hệ giữa các nghiệp vụ

```mermaid
flowchart LR
    ACC[1 Tài khoản] --> CART[6 Giỏ hàng]
    CAT[2-3 Sản phẩm, biến thể] --> SEARCH[4 Tìm kiếm]
    CAT --> CART
    PRICE[5 Giá, khuyến mãi] --> CO[7 Checkout]
    CART --> CO
    INV[9 Tồn kho] --> CO
    FS[10 Flash Sale] --> CO
    FS --> INV
    CO --> PAY[8 Thanh toán]
    CO --> SHIP[11 Đóng gói, giao hàng]
    PAY --> SHIP
    SHIP --> TRACK[12 Theo dõi]
    CO --> CANCEL[13 Hủy đơn]
    CANCEL --> INV
    CANCEL --> PAY
    SHIP --> RET[14 Đổi trả, hoàn tiền]
    RET --> PAY
    CO --> NOTI[16 Thông báo]
    SHIP --> NOTI
    CO --> REP[17 Báo cáo]
    INV --> REP
```

## 3. Chi tiết từng nghiệp vụ

### 3.1 Tài khoản và khách hàng

**Mục tiêu:** khách tạo tài khoản, đăng nhập an toàn, quản lý hồ sơ và sổ địa chỉ; admin quản lý người dùng.  
**Sở hữu:** Auth (`users`, `roles`, `user_roles`, `refresh_tokens`); Order (`customer_addresses`, `wishlists`).

- ✅ Đăng ký (email + mật khẩu), đăng nhập, làm mới token (xoay vòng, phát hiện dùng lại token đã thu hồi), đăng xuất.
- ✅ Phân quyền `ROLE_USER` / `ROLE_ADMIN`; rate limit chặt cho đăng nhập/đăng ký tại Gateway.
- ✅ Sổ địa chỉ: thêm, sửa, xóa, đặt mặc định.
- ➕ Xem và sửa hồ sơ (họ tên, SĐT); đổi mật khẩu (thu hồi mọi refresh token sau khi đổi).
- ➕ Admin xem danh sách người dùng, khóa/mở khóa (`ACTIVE` ↔ `LOCKED`; `DISABLED` cho tài khoản ngừng dùng); khóa thì thu hồi refresh token, access token còn hiệu lực tối đa 15 phút.
- ➕ Địa chỉ theo **2 cấp hành chính** (tỉnh/thành → phường/xã): từ 01/07/2025 không còn cấp huyện; cột `district` chỉ giữ cho địa chỉ cũ.
- ⏳ Xác minh email, quên/đặt lại mật khẩu (cần gửi email), ảnh đại diện, đăng nhập mạng xã hội.
- ✖ Xác thực hai lớp, SSO doanh nghiệp.
- ❓ Đăng nhập sai nhiều lần: chỉ rate limit (giả định) hay khóa tạm tài khoản? · Phường/xã chọn từ danh mục hành chính hay nhập tự do (giả định: nhập tự do, bắt buộc có tỉnh/thành và phường/xã)?

### 3.2 Danh mục và sản phẩm

**Mục tiêu:** trưng bày sản phẩm theo danh mục và bộ sưu tập; admin quản lý vòng đời sản phẩm.  
**Sở hữu:** Product.

- ✅ Cây danh mục cha–con; sản phẩm thuộc một danh mục; slug duy nhất.
- ✅ Vòng đời sản phẩm `DRAFT → ACTIVE → INACTIVE / ARCHIVED` (không xóa cứng; xóa sản phẩm còn biến thể bị chặn).
- ✅ Ảnh theo sản phẩm hoặc theo màu (FK kép bảo đảm đúng sản phẩm); ảnh chính = `sort_order` nhỏ nhất.
- ✅ Thuộc tính mô tả (chất liệu, form, thành phần, chi tiết thiết kế).
- ✅ Bộ sưu tập Hàng mới, Bán chạy, Nổi bật (`FEATURED` thay cho cờ `is_featured`); "Đang giảm giá" suy ra từ Flash Sale đang chạy.
- ✅ Trang chi tiết có cache Redis, xóa cache khi admin sửa.
- ➕ API admin sửa sản phẩm, đổi trạng thái; thêm ảnh bằng URL (không cần upload tệp trong MVP).
- ⏳ Ảnh danh mục, lịch sử giá, sản phẩm liên quan (nên có), đánh giá (mục 3.18).
- ✖ Thương hiệu, một sản phẩm nhiều danh mục.
- ❓ "Bán chạy" do admin chọn tay (giả định) hay tự tính từ đơn hàng? · Ẩn sản phẩm khỏi danh sách khi mọi biến thể hết hàng, hay vẫn hiện kèm nhãn "Hết hàng" (giả định)?

### 3.3 Biến thể, màu, size, SKU

**Mục tiêu:** mỗi tổ hợp màu – size là một SKU có giá và tồn kho riêng.  
**Sở hữu:** Product (`product_variants`); tồn kho theo SKU ở Inventory.

- ✅ `color_name`, `size_label` bắt buộc (mặc định `DEFAULT` / `ONE_SIZE` cho phụ kiện); duy nhất `(sản phẩm, màu, size)`; SKU duy nhất.
- ✅ Giá theo biến thể, giá gạch `compare_at_price ≥ price`; trạng thái `ACTIVE / INACTIVE / OUT_OF_CATALOG`.
- ✅ Giỏ hàng, đơn hàng, tồn kho, Flash Sale đều tham chiếu `variant_id`; đơn hàng lưu snapshot màu, size, SKU.
- ⏳ Mã vạch, cân nặng (nếu sau này tính phí ship theo cân).
- ✖ Thuộc tính dạng EAV.
- ❓ Quy tắc đặt SKU (gợi ý `<mã mẫu>-<màu>-<size>`)? · Bảng size theo danh mục hay theo từng sản phẩm?

### 3.4 Tìm kiếm và lọc

**Mục tiêu:** khách tìm đúng sản phẩm nhanh.  
**Sở hữu:** Product.

- ✅ Tìm theo tên bằng `LIKE`; lọc theo danh mục, màu, size, khoảng giá; sắp xếp (mới nhất, giá); phân trang.
- ✅ **Tìm không dấu có sẵn:** cột dùng collation `utf8mb4_0900_ai_ci` (không phân biệt hoa thường, dấu), nên "ao" khớp "Áo", "dam" khớp "Đầm", "quan" khớp "Quần" (đã chạy thử trên MySQL 8.0). Không dùng FULLTEXT vì bộ phân tích mặc định bỏ qua từ ngắn hơn 3 ký tự.
- ✅ Lọc giá theo giá biến thể (khoảng giá của sản phẩm = giá nhỏ nhất đến lớn nhất của các biến thể đang bán).
- ⏳ Gợi ý từ khóa, tìm theo SKU cho khách.
- ✖ Công cụ tìm kiếm riêng (Elasticsearch…).
- ❓ Admin có cần tìm theo SKU không (giả định: có, trong trang quản trị)?

### 3.5 Giá bán và khuyến mãi

**Mục tiêu:** giá rõ ràng, minh bạch phần giảm, khuyến mãi không làm sai tổng tiền.  
**Sở hữu:** Product (giá niêm yết), Flash Sale (giá sale theo chiến dịch), Order (snapshot và tổng tiền).

- ✅ Tiền VND nguyên `DECIMAL(14,0)`; giá theo biến thể; giá gạch; giá Flash Sale theo item.
- ✅ Đơn hàng snapshot giá; CHECK `grand_total = subtotal − discount_total + shipping_fee` và `line_total = unit_price × quantity − discount_amount`.
- ➕ `order_items.list_price` (V3): giá niêm yết lúc đặt, cạnh `unit_price` là giá thực thu → hiển thị giá gốc và tính phần giảm do khuyến mãi.
- ➕ Quy tắc đề xuất: dòng Flash Sale lấy giá sale nhưng **không cao hơn** giá niêm yết hiện tại (nếu admin hạ giá thường xuống dưới giá sale thì tính giá thường).
- ⏳ Mã giảm giá (module `coupon` trong Order); lịch sử giá.
- ✖ Thuế tách riêng (giá đã gồm VAT), đa tiền tệ.
- ❓ **Phí giao hàng** chưa có quy tắc: cố định theo phương thức STANDARD / EXPRESS (cấu hình `fashion.shipping.fee.*`, giá trị mẫu trong `.env.example`) hay miễn phí từ một ngưỡng đơn? · Làm tròn giảm giá theo phần trăm thế nào?

### 3.6 Giỏ hàng

**Mục tiêu:** khách gom hàng trước khi đặt.  
**Sở hữu:** Order (`carts`, `cart_items`).

- ✅ Một giỏ `ACTIVE` mỗi người dùng (giỏ `CONVERTED` sau khi đặt không chặn giỏ mới); dòng giỏ theo biến thể, duy nhất `(giỏ, biến thể)`.
- ✅ Giá trong giỏ chỉ để tham khảo; kiểm tra lại giá, trạng thái SKU và tồn kho lúc checkout.
- ⏳ Giỏ khách vãng lai (lưu ở trình duyệt, gộp khi đăng nhập); nhắc giỏ bị bỏ quên.
- ❓ Số lượng tối đa mỗi dòng và số dòng tối đa (giả định: 10 mỗi dòng, 50 dòng, cấu hình được)? · Biến thể ngừng bán trong giỏ: tự xóa hay hiện cảnh báo (giả định: hiện cảnh báo, chặn checkout dòng đó)?

### 3.7 Checkout và đặt hàng

**Mục tiêu:** tạo đơn đúng một lần, giữ hàng nguyên tử, không bán vượt.  
**Sở hữu:** Order (`checkout`, `saga`), gọi Product và Inventory.

- ✅ Bắt buộc `Idempotency-Key` + `request_hash` (cùng key khác nội dung → 422).
- ✅ TX1 tạo đơn `CREATING` + saga trước mọi lời gọi từ xa; snapshot qua `variants/batch-get`; giữ chỗ theo lô **tất cả hoặc không**; TX2 ghi dòng đơn, tổng tiền, outbox.
- ✅ COD: xác nhận giữ hàng ngay khi đặt; online: giữ hàng có hạn chờ thanh toán.
- ✅ Saga phục hồi: trả hàng về kho theo lô khi TX2 lỗi.
- ➕ Xác nhận giữ hàng **theo lô cho cả đơn** (`/internal/v1/orders/{orderId}/reservations/confirm`): nếu một dòng đã hết hạn thì không dòng nào được xác nhận và đơn chuyển `EXPIRED`.
- ❓ Giới hạn số đơn đang chờ thanh toán của một khách (chống giữ hàng ảo)? · Quy tắc phí giao hàng (mục 3.5).

### 3.8 Thanh toán

**Mục tiêu:** ghi nhận tiền chính xác cho COD và thanh toán online giả lập.  
**Sở hữu:** Order (`payment`).

- ✅ `payment_status`: `AWAITING_PAYMENT`, `AWAITING_COLLECTION` (chỉ COD), `PAID`, `VOIDED`, `REFUND_PENDING`, `REFUNDED`; attempt: `INITIATED → SUCCEEDED / FAILED / VOIDED`, `SUCCEEDED → REFUNDED`.
- ✅ COD: attempt `INITIATED` khi đặt, `SUCCEEDED` khi giao thành công (thu tiền), `VOIDED` khi hủy.
- ✅ Online: callback giả lập ký HMAC; `mock-payment` chỉ bật ở môi trường dev; thanh toán sau khi hết hạn → `RESERVATION_EXPIRED`, đơn `EXPIRED`, không bao giờ `PAID`.
- ✅ Hoàn tiền khi hủy đơn đã trả (refund processor giả lập, thử lại được).
- ➕ API bắt đầu thanh toán (tạo attempt, trả về trang **cổng thanh toán giả lập**); cổng giả lập cho chọn "Thanh toán thành công / thất bại" rồi tự gửi callback có chữ ký. Chuyển khoản dùng cùng cổng (mô phỏng quét mã QR).
- ✖ Cổng thanh toán thật.
- ❓ Số lần thử thanh toán online tối đa trước khi hết hạn? · Chuyển khoản có cần admin xác nhận tay không (giả định: không, dùng cổng giả lập)?

### 3.9 Quản lý tồn kho

**Mục tiêu:** tồn kho luôn đúng, không âm, không bán vượt, truy vết được mọi thay đổi.  
**Sở hữu:** Inventory (nơi **duy nhất** được sửa tồn kho).

- ✅ Tồn theo (biến thể, vị trí): 1 kho online giao dịch thật, 2 cửa hàng demo chỉ hiển thị; 4 bucket với CHECK bất biến.
- ✅ Giữ chỗ, xác nhận, giải phóng, hết hạn (worker ~30 giây, `SKIP LOCKED`), trả hàng về kho (`RESTOCKED`); thứ tự khóa toàn cục; đối soát R1–R4.
- ✅ Admin nhập tồn ban đầu (sau khi xác minh biến thể với Product).
- ➕ Ngưỡng sắp hết (V3): trạng thái công khai `OUT_OF_STOCK` (0), `LOW_STOCK` (≤ ngưỡng), `IN_STOCK`; ngưỡng riêng từng dòng hoặc mặc định cấu hình; danh sách sắp hết cho admin.
- ➕ Điều chỉnh kho thủ công có **người thực hiện và lý do bắt buộc**, idempotent theo mã điều chỉnh, không cho âm kho thường (V3, `DATABASE_DESIGN.md` §5.9); trang xem nhật ký kho cho admin.
- ⏳ Cảnh báo sắp hết qua thông báo; nhận hàng tại cửa hàng; chuyển kho giữa các vị trí.
- ✖ Nhà cung cấp, đơn nhập, lô hàng, giá vốn FIFO.
- ❓ Ngưỡng mặc định (giả định 5)? · Mọi admin đều được điều chỉnh kho (giả định: có)?

### 3.10 Flash Sale

**Mục tiêu:** bán số lượng giới hạn trong khung giờ, công bằng, không bán vượt dưới tải cao.  
**Sở hữu:** Flash Sale (chiến dịch, item, lịch); Inventory (phân bổ, giới hạn mua, giữ chỗ); Order (đơn flash).

- ✅ Chiến dịch `DRAFT → SCHEDULED → ACTIVE → ENDED / CANCELLED`; item theo SKU, giá sale, số lượng, giới hạn mỗi người; item bất biến sau `DRAFT`.
- ✅ Phân bổ từ kho thường khi publish; một allocation `ACTIVE` mỗi biến thể–vị trí; khóa allocation → user limit → stock; rate limit riêng; `validate` bắt buộc trước giữ chỗ.
- ✅ Hủy đơn flash đã xác nhận: hàng về kho thường, hạn mức mua được hoàn (giả định).
- ✅ Tách rời được bằng công tắc; cổng quyết định cuối tuần 7.
- ⏳ Phân bổ cho nhiều kho; đếm ngược thời gian thực bằng WebSocket.
- ❓ Hoàn hạn mức mua khi hủy (giả định: có)? · Mã giảm giá có áp dụng cho dòng flash (khi làm Phase 2)?

### 3.11 Đóng gói và giao hàng

**Mục tiêu:** đưa đơn đã xác nhận đến tay khách, mọi bước có kiểm tra và lịch sử.  
**Sở hữu:** Order (`fulfillment`: đóng gói; `shipment`: vận chuyển).

- ✅ Vận đơn tạo cùng lúc đơn `CONFIRMED`; `PENDING → PACKING → PACKED → SHIPPED → IN_TRANSIT → OUT_FOR_DELIVERY → DELIVERED`; giao thất bại tối đa 3 lượt rồi `RETURNED_TO_SENDER` (tự hủy đơn).
- ✅ Admin chuyển trạng thái kèm `expectedStatus`; job giả lập hãng vận chuyển dùng cùng điểm kiểm tra; mã vận đơn và hãng giả lập do server sinh.
- ✅ `DELIVERED` → thu COD và hoàn tất đơn trong cùng giao dịch.
- ⏳ Tách kiện (nhiều vận đơn mỗi đơn), in phiếu đóng gói/nhãn, điểm quét hành trình.
- ✖ Tích hợp hãng vận chuyển thật, tính phí theo cân.

### 3.12 Theo dõi hành trình đơn hàng

**Mục tiêu:** khách biết đơn đang ở đâu mà không cần hỏi shop.  
**Sở hữu:** Order (`order`, `shipment`).

- ✅ `GET /orders/{id}/tracking`: dòng thời gian từ `order_status_history` (ORDER, SHIPMENT, PAYMENT); `displayStatus` tính ra từ ba trạng thái; mã vận đơn giả lập.
- ✅ `allowedActions` cho biết khách còn hủy được không.
- ⏳ Bảng `shipment_tracking_events` (điểm quét có vị trí, mô tả), thông báo theo từng bước.

### 3.13 Hủy đơn

**Mục tiêu:** cho hủy đúng lúc, trả hàng và tiền nhất quán.  
**Sở hữu:** Order (`cancellation`); Inventory xử lý kho qua sự kiện.

- ✅ Cửa sổ hủy: đơn `PENDING_PAYMENT` / `CONFIRMED` **và** vận đơn chưa vượt `PACKING`; từ `PACKED` trở đi trả `ORDER_NOT_CANCELLABLE` (cả khách lẫn admin).
- ✅ Giao dịch hủy trong Order DB (khóa đơn, CAS vận đơn, đổi đơn + thanh toán trong một câu); kho trả về qua `order.cancelled` (`HELD → RELEASED`, `CONFIRMED → RESTOCKED`), idempotent.
- ✅ Hủy hệ thống khi hàng quay về người gửi.
- ❓ Danh sách lý do hủy cho khách chọn (giả định: đổi ý, đặt nhầm, tìm được giá tốt hơn, khác)? · Khách có bắt buộc chọn lý do không?

### 3.14 Đổi trả và hoàn tiền

**Mục tiêu:** xử lý hàng không vừa ý sau khi giao.  
**Sở hữu:** Order (`returns`, `payment`).

- ✅ Hoàn tiền khi **hủy đơn đã thanh toán** (đã triển khai).
- ✅ Khung đổi trả: trạng thái `REQUESTED → APPROVED → RECEIVED → REFUNDED` (+ `REJECTED`, `CANCELLED`), bảng `return_requests` (một yêu cầu mở mỗi đơn), `refunds` dùng chung; API trả `501` khi `fashion.returns.enabled=false`.
- ⏳ Luồng đổi trả đầy đủ (duyệt, nhận hàng, kiểm tra, nhập kho qua `return.received`), đổi trả theo dòng, đổi size (`EXCHANGE`), kênh hoàn tiền cho đơn COD (chuyển khoản).
- ❓ Thời hạn đổi trả (giả định 7 ngày)? · Điều kiện hàng (còn tem mác)? · Ai chịu phí ship đổi trả?

### 3.15 Quản trị hệ thống

**Mục tiêu:** admin vận hành cửa hàng.  
**Sở hữu:** mỗi service cung cấp API admin cho dữ liệu của mình; frontend gom vào một trang quản trị.

- ✅ Sản phẩm, biến thể, tồn kho, chiến dịch Flash Sale, đơn hàng, vận đơn, thử lại hoàn tiền.
- ➕ Người dùng (danh sách, khóa/mở khóa); danh mục và bộ sưu tập (nên có — MVP có thể nạp bằng dữ liệu seed); danh sách sắp hết; nhật ký kho.
- ⏳ Nhật ký thao tác admin theo từng service; nhiều vai trò quản trị (nhân viên kho, chăm sóc khách hàng).
- ✖ Bảng audit tập trung dùng chung cho mọi service.

### 3.16 Thông báo

**Mục tiêu:** báo cho khách các mốc quan trọng.  
**Sở hữu:** notification-worker (nghe RabbitMQ, không có database).

- ✅ Nghe `order.created`, `order.confirmed`, `order.paid`, `order.cancelled`, `order.completed`, `shipment.status-changed`, `refund.succeeded`.
- ✅ MVP: ghi log có cấu trúc, hoặc gửi email giả lập (MailHog) nếu kịp.
- ⏳ Email thật theo mẫu; hộp thư trong ứng dụng (cần database riêng); email người nhận trên đơn.
- ❓ Kênh nào bắt buộc cho buổi demo (log hay email giả lập)?

### 3.17 Thống kê và báo cáo

**Mục tiêu:** chủ shop nắm doanh thu, đơn hàng, hàng bán chạy, hàng sắp hết.  
**Sở hữu:** mỗi service báo cáo trên dữ liệu của mình — Order (doanh thu, đơn theo trạng thái, sản phẩm bán chạy từ snapshot `order_items`, không cần gọi Product); Inventory (sắp hết, biến động kho).

- ✅ Danh sách sắp hết (mục 3.9) và đối soát kho/đơn (R1–R4, O1–O5).
- ⏳ Trang tổng quan: doanh thu theo ngày, số đơn theo trạng thái, top sản phẩm, tỷ lệ hủy, hiệu quả Flash Sale (dùng `list_price − unit_price`). Không cần bảng mới.
- ✖ Kho dữ liệu/BI riêng.
- ❓ Định nghĩa doanh thu (đề xuất: tổng `grand_total` của đơn `COMPLETED` trừ phần đã hoàn tiền, tính theo ngày `completed_at`)?

### 3.18 Đánh giá sản phẩm (từ ERD tham khảo)

- ⏳ Toàn bộ: chỉ khách đã nhận hàng được đánh giá (Product hỏi Order qua API nội bộ), một đánh giá mỗi dòng đơn, ảnh đánh giá, kiểm duyệt.

## 4. Câu hỏi cần xác nhận (tổng hợp)

| # | Câu hỏi | Giả định đang dùng |
|---|---|---|
| Q1 | Phí giao hàng STANDARD / EXPRESS bao nhiêu, có miễn phí từ ngưỡng nào không? | Cấu hình cố định theo phương thức; giá trị mẫu trong `.env.example` |
| Q2 | Ngưỡng "sắp hết" mặc định? | 5 |
| Q3 | Thời hạn đổi trả? | 7 ngày (khung) |
| Q4 | Hoàn hạn mức mua Flash Sale khi hủy? | Có |
| Q5 | Cho thêm vào giỏ khi chưa đăng nhập? | Không (bắt buộc đăng nhập) |
| Q6 | Giới hạn số lượng mỗi dòng giỏ, số dòng tối đa? | 10 và 50, cấu hình được |
| Q7 | Phường/xã nhập tự do hay chọn từ danh mục hành chính mới? | Nhập tự do, bắt buộc tỉnh/thành và phường/xã |
| Q8 | Đăng nhập sai nhiều lần có khóa tạm tài khoản? | Không, chỉ rate limit |
| Q9 | "Bán chạy" chọn tay hay tự tính? | Admin chọn tay |
| Q10 | Định nghĩa doanh thu cho báo cáo (Phase 2)? | Đơn `COMPLETED`, trừ hoàn tiền |
| Q11 | Mã giảm giá có áp dụng cho dòng Flash Sale (Phase 2)? | Chưa chốt |
| Q12 | Danh sách lý do hủy đơn? | Đổi ý, đặt nhầm, tìm được giá tốt hơn, khác |

Các điểm đã giả định trong vòng đời đơn hàng (thu COD tự động khi giao, hàng flash về kho thường, một vận đơn mỗi đơn…) nằm ở `ORDER_LIFECYCLE.md` §15.
