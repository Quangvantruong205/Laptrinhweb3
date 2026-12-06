# Đối chiếu ERD tham khảo với thiết kế dự án

**Phiên bản:** 3.0 (05/12/2026)  
**Nguồn tham khảo:** `docs/diagrams/reference/ecommerce_database_erd.svg` — *E-commerce Database ERD – Full Detail*, 13 nhóm, **41 bảng, 296 cột**  
**Đối chiếu với:** lược đồ Flyway V1 → V3 của 5 service (nạp thật lên MySQL 8.0) · công cụ: `scripts/erd_compare.py`

## 1. Nguyên tắc đối chiếu

- ERD là **tài liệu tham khảo nghiệp vụ**, vẽ cho **một database chung** (khóa `BIGINT`, khóa ngoại xuyên suốt mọi nhóm). Dự án **không** sao chép ERD thành database chung. Giữ nguyên: 5 database theo service, không khóa ngoại liên database, UUID `CHAR(36)`, tiền VND nguyên `DECIMAL(14,0)`.
- Một khóa ngoại của ERD **vượt ranh giới service** (ví dụ `orders.user_id → users`, `order_items.variant_id → product_variants`) được chuyển thành ba thứ: **tham chiếu logic** (lưu id ngoài, không FK), **snapshot** khi ý nghĩa lịch sử quan trọng (tên, SKU, giá trong đơn), **API nội bộ hoặc sự kiện** để kiểm tra khi cần.
- Mỗi bảng ERD được xếp vào đúng **service sở hữu** dữ liệu đó; không bảng nào có hai service cùng ghi.
- Cách làm: phân tích tự động 41 bảng của ERD, nạp V1–V3 của 5 service lên MySQL, so từng cột kèm bảng tên đồng nghĩa (ví dụ `order_code` = `order_number`, `paid_at` = `completed_at`). Kết quả: **21 bảng có bảng tương ứng, 20 bảng không có**.

### Thang quyết định và ưu tiên

| Quyết định | Ý nghĩa |
|---|---|
| **MVP** | Làm trong 12 tuần (có chỗ trong lược đồ và kế hoạch) |
| **Phase 2** | Có giá trị nghiệp vụ nhưng không thuộc 5 ưu tiên của nhóm; làm khi MVP đã nghiệm thu |
| **Không triển khai** | Ngoài phạm vi đồ án, hoặc mâu thuẫn với quyết định đã chốt |

Ưu tiên theo thứ tự nhóm đã chốt: **1** Auth, Product, Inventory, Order lõi · **2** đặt hàng, COD, giữ hàng, hủy đơn · **3** đóng gói, giao hàng, theo dõi (giả lập) · **4** Flash Sale · **5** monitoring, test tải, resilience, hiệu năng · **Nên có** = làm nếu kịp trong 12 tuần · **—** = không thuộc MVP.

### Bản đồ nhóm ERD → service

```mermaid
flowchart LR
    subgraph ERD[ERD tham khảo - 13 nhóm]
        E1[User and Security]
        E2[Product Catalog]
        E3[Product Variant]
        E4[Price Management]
        E5[Supplier and Purchasing]
        E6[Inventory]
        E7[Cart and Wishlist]
        E8[Promotion]
        E9[Orders]
        E10[Payment and Shipping]
        E11[Reviews]
        E12[Return and Refund]
        E13[System]
    end
    AUTH[Auth Service - auth_db]
    PROD[Product Service - product_db]
    INV[Inventory Service - inventory_db]
    ORD[Order Service - order_db]
    FS[Flash Sale Service - flashsale_db, không có trong ERD]
    P2[Phase 2]
    NO[Không triển khai]
    E1 --> AUTH
    E1 -->|địa chỉ giao hàng| ORD
    E2 --> PROD
    E3 --> PROD
    E3 -->|thuộc tính EAV| NO
    E4 --> P2
    E5 --> NO
    E6 --> INV
    E6 -->|lô hàng, giá vốn| NO
    E7 --> ORD
    E8 -->|mã giảm giá| P2
    E9 --> ORD
    E10 --> ORD
    E11 --> P2
    E12 --> ORD
    E13 --> P2
```

## 2. Bảng đối chiếu

| # | Nghiệp vụ trong ERD (bảng) | Dự án đã có | Còn thiếu so với ERD | Service chịu trách nhiệm | Ưu tiên | Quyết định |
|---|---|---|---|---|---|---|
| 1 | Tài khoản (`users`) | `auth_db.users`: email, mật khẩu băm, họ tên, SĐT, trạng thái | `avatar_url`, `email_verified` (+ luồng xác minh email) | Auth | 1 | **MVP** (đã có); ảnh đại diện, xác minh email → **Phase 2** |
| 2 | Vai trò, phân quyền (`roles`, `user_roles`) | `roles(role_code, description)`, `user_roles` | `roles.name`, `user_roles.assigned_at` | Auth | 1 | **MVP** (đã có); hai cột thiếu → **Không triển khai** (giá trị thấp) |
| 3 | Địa chỉ giao hàng (`addresses`) | `order_db.customer_addresses` — Order sở hữu, không phải Auth | `postal_code` | Order | 1 | **MVP** (đã có); `postal_code` → **Không triển khai**; địa chỉ theo 2 cấp hành chính (tỉnh/thành, phường/xã), `district` để trống cho địa chỉ mới |
| 4 | Danh mục (`categories`) | Cây danh mục cha–con | `image_url` | Product | 1 | **MVP** (đã có); ảnh danh mục → **Phase 2** (MVP dùng ảnh tĩnh ở frontend) |
| 5 | Thương hiệu (`brands`, `products.brand_id`) | Không có | Toàn bộ | — | — | **Không triển khai** (cửa hàng một thương hiệu) |
| 6 | Sản phẩm (`products`) | `products` (slug, mô tả, trạng thái vòng đời) | `short_description`, `featured` | Product | 1 | **MVP** (đã có); `featured` đã thay bằng collection `FEATURED`; `short_description` → **Không triển khai** |
| 7 | Một sản phẩm nhiều danh mục (`product_categories`) | Một `category_id` + `collections` để gom nhóm chéo | Bảng nhiều–nhiều | — | — | **Không triển khai** (collections đảm nhận) |
| 8 | Ảnh sản phẩm (`product_images`) | `product_images` + FK kép bảo đảm ảnh màu thuộc đúng sản phẩm | `is_primary` | Product | 1 | **MVP** (đã có); ảnh chính = `sort_order` nhỏ nhất, không thêm cột |
| 9 | Biến thể/SKU (`product_variants`) | SKU, màu, size, giá, giá gạch, trạng thái | `barcode`, `weight` | Product | 1 | **MVP** (đã có); mã vạch, cân nặng → **Không triển khai** (không có POS, phí ship không tính theo cân) |
| 10 | Thuộc tính biến thể dạng EAV (`attributes`, `attribute_values`, `variant_attribute_values`) | Màu và size là cột; `product_attributes` cho chất liệu, form | Mô hình EAV | — | — | **Không triển khai** (đã chốt: thời trang có hai trục màu – size) |
| 11 | Lịch sử giá (`product_price_history`) | Giá ở biến thể; giá lúc bán được snapshot trong đơn | Lịch sử và giá theo khoảng thời gian | Product | — | **Phase 2** (audit giá); giá khuyến mãi theo thời gian do Flash Sale đảm nhận |
| 12 | Nhà cung cấp, đơn nhập (`suppliers`, `purchase_orders`, `purchase_order_items`) | Nhập kho bằng `INITIAL_STOCK` và `STOCK_ADJUSTMENT` | Toàn bộ | — | — | **Không triển khai** (nghiệp vụ mua hàng/ERP ngoài phạm vi) |
| 13 | Tồn kho (`inventories`) | `inventory_stock` theo (biến thể, vị trí), 4 bucket, CHECK bất biến | Ngưỡng sắp hết | Inventory | 1 | **MVP — bổ sung `low_stock_threshold` (V3)** |
| 14 | Lô hàng và giá vốn FIFO (`inventory_batches`, `order_item_cost_allocations`, `order_items.unit_cost_at_sale`, `inventory_transactions.batch_id/unit_cost`) | Không có | Toàn bộ | — | — | **Không triển khai** (kế toán giá vốn ngoài phạm vi) |
| 15 | Nhật ký kho (`inventory_transactions`) | `inventory_movements`: delta và số dư cả 4 bucket, idempotent theo tham chiếu | Người thực hiện, ghi chú | Inventory | 1 | **MVP — bổ sung `actor_type`, `actor_id`, `note`; `reference_id` bắt buộc (V3)** |
| 16 | Giỏ hàng (`carts`, `cart_items`) | Một giỏ ACTIVE mỗi người dùng; dòng giỏ theo biến thể | `session_token`, `expires_at` (giỏ khách vãng lai) | Order | 1 | **MVP** (đã có, bắt buộc đăng nhập); giỏ khách vãng lai → **Phase 2** (cần xác nhận) |
| 17 | Yêu thích (`wishlists`, `wishlist_items`) | Một danh sách mỗi người dùng | `wishlists.name` (nhiều danh sách) | Order | Nên có | **MVP** (nên có); nhiều danh sách → **Không triển khai** |
| 18 | Mã giảm giá (`coupons`, `coupon_products`, `coupon_categories`, `coupon_usages`, `orders.coupon_id`) | Có cột `discount_total`, `discount_amount` nhưng chưa có nguồn giảm giá | Toàn bộ | Order (module `coupon`) | — | **Phase 2** |
| 19 | Đơn hàng (`orders`) | 3 trạng thái tách biệt, snapshot người nhận, idempotency, mốc thời gian | `recipient_email`, `tax_amount`, `coupon_id` | Order | 1–2 | **MVP** (đã có); email người nhận → **Phase 2** cùng thông báo; thuế tách riêng → **Không triển khai** (giá đã gồm VAT); coupon → **Phase 2** |
| 20 | Dòng đơn hàng (`order_items`) | Snapshot tên, SKU, màu, size, ảnh, giá, giảm giá, chiến dịch | Giá niêm yết, giá vốn | Order | 2 | **MVP — bổ sung `list_price` (V3)**; giá vốn → **Không triển khai** |
| 21 | Lịch sử trạng thái đơn (`order_status_history`) | Dòng thời gian cho ORDER, SHIPMENT, PAYMENT (RETURN, REFUND dành sẵn), có `seq`, actor | — | Order | 2–3 | **MVP** (đã có từ V2) |
| 22 | Thanh toán (`payments`) | `payment_attempts`: COD, chuyển khoản, online giả lập; INITIATED → SUCCEEDED/FAILED/VOIDED/REFUNDED | — | Order (`payment`) | 2 | **MVP** (đã có từ V2) |
| 23 | Vận chuyển (`shipments`) | `shipments`: 10 trạng thái, hãng giả lập, mã vận đơn, lượt giao | Phí ship theo vận đơn | Order (`fulfillment`, `shipment`) | 3 | **MVP** (đã có từ V2); phí khách trả nằm ở `orders.shipping_fee` là đủ |
| 24 | Đánh giá sản phẩm (`reviews`, `review_images`) | Không có | Toàn bộ | Product (module `review`) + kiểm tra "đã mua" qua Order | — | **Phase 2** |
| 25 | Đổi trả (`returns`, `return_items`) | `return_requests` (khung, theo cả đơn) | Đổi trả theo dòng | Order (`returns`) | — | **MVP: khung**; theo dòng → **Phase 2** |
| 26 | Hoàn tiền (`refunds`) | `refunds`: lý do, idempotency (hủy đơn — đã dùng; đổi trả — khung) | Kênh hoàn tiền | Order (`payment`) | 2 | **MVP** (đã có); kênh hoàn tiền → **Phase 2** cùng đổi trả |
| 27 | Thông báo trong ứng dụng (`notifications`) | `notification-worker` (log hoặc email giả lập, không có DB) | Hộp thư thông báo | notification-worker (cần DB riêng nếu làm) | — | **Phase 2** |
| 28 | Nhật ký thao tác (`audit_logs`) | Lịch sử trạng thái đơn, nhật ký kho, log JSON có `traceId` | Bảng audit chung | Mỗi service tự giữ | — | **Phase 2** (theo từng service); bảng audit tập trung dùng chung → **Không triển khai** |

## 3. Sáu điểm kiểm tra trọng tâm

### 3.1 Reservation (giữ chỗ)

- **ERD:** không có bảng giữ chỗ; chỉ có cột `inventories.reserved_quantity`.
- **Dự án:** bảng `reservations` với 5 trạng thái (`HELD`, `CONFIRMED`, `RELEASED`, `EXPIRED`, `RESTOCKED`), duy nhất theo `(order_id, variant_id)`, `expires_at` là nguồn hết hạn duy nhất, liên kết allocation Flash Sale bằng FK kép.
- **Kết luận:** một con số `reserved_quantity` không biểu diễn được hạn giữ chỗ, idempotency, giải phóng hay trả hàng về kho. **Giữ thiết kế của dự án, không đổi.** Cột `inventory_stock.reserved_qty` tương đương `reserved_quantity` của ERD và luôn bằng tổng reservation `HELD` (đối soát R2).

### 3.2 Inventory Transactions (nhật ký kho)

- **ERD:** `inventory_transactions(variant_id, batch_id, transaction_type, reference_type, reference_id, quantity, unit_cost, created_by, note)`.
- **Dự án:** `inventory_movements` mạnh hơn ở chỗ ghi delta **và** số dư sau của cả 4 bucket (dựng lại được tồn kho từ nhật ký) và duy nhất theo `(reference_type, reference_id, movement_type)` (mỗi biến động chỉ ghi một lần).
- **Thiếu thật sự:** **ai** thực hiện và **vì sao**. Điều chỉnh kho thủ công (`STOCK_ADJUSTMENT`) trước đây không lưu người làm và lý do, nên không kiểm toán được.
- **Quyết định:** V3 bổ sung `actor_type` (`SYSTEM`/`ADMIN`), `actor_id`, `note`; `STOCK_ADJUSTMENT` bắt buộc có admin và lý do (CHECK); `reference_id` bắt buộc để điều chỉnh cũng idempotent (dùng mã điều chỉnh do client sinh). Bản ghi điều chỉnh cũ được đánh dấu rõ "không rõ người thực hiện" thay vì bịa ra. `batch_id`, `unit_cost` → **Không triển khai**.

### 3.3 Payment Attempts (COD)

- **ERD:** `payments(order_id, payment_method, provider, transaction_id, amount, status, paid_at)`.
- **Dự án (V2):** `payment_attempts` tương đương và đầy đủ hơn: COD có attempt riêng (`INITIATED` khi đặt, `SUCCEEDED` khi giao thành công và thu tiền, `VOIDED` khi hủy trước đó), `idempotency_key`, `failure_reason`, `version`. Tương ứng cột: `paid_at` = `completed_at`; `transaction_id` = `payment_reference`.
- **Kết luận:** **không đổi.** ERD cũng có cả `orders.status` lẫn `orders.payment_status` và `shipments.status`, khẳng định quyết định tách ba trạng thái; dự án còn cưỡng chế các cặp `order × payment` hợp lệ bằng CHECK, điều ERD không có. Mã giao dịch của cổng thật chỉ cần khi tích hợp cổng thật (ngoài phạm vi).

### 3.4 Shipment History (lịch sử vận chuyển)

- **ERD:** chỉ có `shipments.status` hiện tại, **không** có bảng lịch sử vận chuyển.
- **Dự án:** mọi lần đổi `shipment_status` ghi một dòng `order_status_history` với `entity_type = 'SHIPMENT'`, người thực hiện (`ADMIN` hoặc `CARRIER_SIMULATOR`) và lý do; trang theo dõi của khách đọc từ đây.
- **Giới hạn:** lịch sử ghi theo **trạng thái**. Các điểm quét của hãng mà không đổi trạng thái (ví dụ "đã đến kho trung chuyển" khi vẫn `IN_TRANSIT`) chưa biểu diễn được.
- **Quyết định:** MVP dùng lịch sử theo trạng thái (đủ cho "theo dõi đơn hàng bằng dữ liệu giả lập"). **Phase 2:** bảng `shipment_tracking_events` trong Order Service (vị trí, mô tả, thời điểm xảy ra, idempotent theo mã sự kiện của hãng), tách dữ kiện của hãng khỏi nhật ký thay đổi trạng thái.

### 3.5 Order Status History (lịch sử trạng thái đơn)

- **ERD:** `order_status_history(order_id, old_status, new_status, note, changed_by)` cho một trạng thái.
- **Dự án (V2):** một dòng thời gian cho cả 3 máy trạng thái (ORDER, SHIPMENT, PAYMENT; RETURN, REFUND dành sẵn), `actor_type`, `seq` để sắp xếp ổn định, chỉ thêm không sửa, ghi trong cùng giao dịch với thay đổi.
- **Kết luận:** **không đổi.** Bao trùm toàn bộ ERD.

### 3.6 Flash Sale

- **ERD:** **không có** Flash Sale. Khuyến mãi trong ERD chỉ là mã giảm giá (`coupons`).
- **Dự án:** Flash Sale là phần mở rộng của nhóm (ưu tiên 4): `flashsale_db` (chiến dịch, item) và các bảng phân bổ, giới hạn mua thuộc `inventory_db` (`DATABASE_DESIGN.md` mục 3.6).
- **Kết luận:** ERD không xác nhận hay phủ định thiết kế Flash Sale. V3 bổ sung `order_items.list_price` để đơn Flash Sale hiển thị giá gốc và tính được phần giảm. Khi làm mã giảm giá ở Phase 2, phải chốt **mã giảm giá có áp dụng cho dòng Flash Sale hay không** (mục 6).

## 4. Dự án có mà ERD không có

| Thành phần | Lý do cần |
|---|---|
| `inventory_locations` và tồn kho theo vị trí | Kho online giao dịch thật và cửa hàng demo hiển thị tồn |
| `reservations` | Giữ chỗ có hạn, idempotent, trả hàng về kho |
| `flash_sale_campaigns`, `flash_sale_items`, `flash_sale_allocations`, `flash_sale_user_limits` | Flash Sale và chống bán vượt |
| `checkout_sagas`, `outbox_events`, `inbox_messages` (Order và Inventory) | Nhất quán giữa các service, giao tin ít nhất một lần |
| `idempotency_key`, `request_hash` | Chống tạo đơn trùng |
| `collections`, `product_attributes` | Trưng bày trang chủ; mô tả chất liệu, form |
| `refresh_tokens` (xoay vòng, phát hiện dùng lại) | Bảo mật JWT |
| CHECK ma trận `order × payment`, bất biến 4 bucket, một yêu cầu đổi trả mở mỗi đơn | Cơ sở dữ liệu chặn trạng thái sai |

## 5. Thay đổi đã áp dụng ở v3.0 (từ ERD)

| Thay đổi | Phát hiện dẫn tới | Nơi áp dụng |
|---|---|---|
| `inventory_stock.low_stock_threshold` (NULL = mặc định cấu hình) | Trạng thái công khai "Sắp hết" đã được nêu nhưng chưa có ngưỡng; admin chưa có danh sách sắp hết | `inventory-service` `V3__low_stock_threshold_and_movement_actor.sql`; quy tắc ở `DATABASE_DESIGN.md` mục 3.3 |
| `inventory_movements.actor_type`, `actor_id`, `note`; `reference_id` bắt buộc; CHECK cho `STOCK_ADJUSTMENT` | Điều chỉnh kho thủ công không lưu người làm và lý do; điều chỉnh không idempotent | Cùng migration trên; giao dịch điều chỉnh ở `DATABASE_DESIGN.md` mục 5.9 |
| `order_items.list_price` (≥ `unit_price`) | Đơn Flash Sale không lưu giá gốc; báo cáo không tính được phần giảm do khuyến mãi | `order-service` `V3__order_item_list_price.sql`; `DATABASE_DESIGN.md` mục 3.4 |

Kiểm chứng: `tests/db/test_order_lifecycle_db.py` (nâng cấp V2 → V3 với dữ liệu cũ, các ràng buộc mới, 10 yêu cầu điều chỉnh trùng mã song song chỉ áp dụng một lần, 8 yêu cầu trừ kho song song trên 5 đơn vị không bao giờ âm kho).

## 6. Danh sách Phase 2 rút ra từ ERD

| Hạng mục | Service, nơi đặt (khi làm) | Ghi chú |
|---|---|---|
| Mã giảm giá | Order, module `coupon`; bảng `coupons`, `coupon_usages` trong `order_db` | Ghi nhận lượt dùng trong **cùng giao dịch** với tạo đơn để giới hạn lượt dùng chính xác; cần chốt quy tắc cộng dồn với Flash Sale |
| Đánh giá sản phẩm | Product, module `review` | Chỉ người đã mua được đánh giá: Product hỏi Order qua API nội bộ |
| Lịch sử giá | Product | Phục vụ audit giá |
| Thông báo trong ứng dụng | notification-worker trở thành service có DB riêng | MVP chỉ ghi log hoặc gửi email giả lập |
| Xác minh email, quên mật khẩu, ảnh đại diện | Auth | Cần gửi email (thông báo) |
| Giỏ khách vãng lai | Frontend (localStorage) + gộp vào giỏ khi đăng nhập | Không cần đổi lược đồ |
| Đổi trả theo dòng, kênh hoàn tiền | Order (`returns`, `payment`) | Khung đã có trạng thái và bảng |
| Điểm quét hành trình vận chuyển | Order (`shipment`), bảng `shipment_tracking_events` | Xem mục 3.4 |
| Nhật ký thao tác admin | Mỗi service một bảng audit riêng | Không dùng bảng chung |
| Ảnh danh mục | Product | MVP dùng ảnh tĩnh |

## 7. Không triển khai (và lý do)

| Hạng mục ERD | Lý do |
|---|---|
| Thương hiệu, sản phẩm thuộc nhiều danh mục | Cửa hàng một thương hiệu; collections đã gom nhóm chéo |
| Thuộc tính EAV | Đã chốt màu và size là cột; EAV làm phức tạp truy vấn và ràng buộc |
| Nhà cung cấp, đơn nhập, lô hàng, giá vốn FIFO | Nghiệp vụ mua hàng/kế toán ngoài phạm vi đồ án |
| Thuế tách riêng | Giá bán lẻ đã gồm VAT |
| `postal_code`, `barcode`, `weight`, `short_description`, `is_primary`, `roles.name`, `user_roles.assigned_at`, nhiều danh sách yêu thích | Không phục vụ nghiệp vụ trong phạm vi; một số đã có cách khác (ảnh chính theo `sort_order`) |
| Bảng audit tập trung, database chung | Vi phạm nguyên tắc mỗi service sở hữu dữ liệu riêng |

## 8. Câu hỏi cần xác nhận

1. Có cho thêm vào giỏ khi **chưa đăng nhập** không? (Thiết kế hiện tại: bắt buộc đăng nhập.)
2. Khi làm mã giảm giá (Phase 2): mã có áp dụng cho **dòng Flash Sale** không?
3. Ngưỡng "sắp hết" mặc định bao nhiêu (`fashion.inventory.low-stock-default`, tạm đặt 5)?
4. Địa chỉ: chọn phường/xã từ **danh mục hành chính mới** (34 tỉnh/thành, không còn cấp huyện từ 01/07/2025) hay nhập tự do trong MVP?
5. Có cần lưu email người nhận trên đơn (để gửi thông báo cho người nhận khác chủ tài khoản) không? Hiện xếp vào Phase 2.
