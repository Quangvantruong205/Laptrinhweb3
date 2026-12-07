# Thiết kế cơ sở dữ liệu — Website thời trang & Flash Sale

**Phiên bản bộ tài liệu:** 3.0 (cập nhật 05/12/2026) · **Phiên bản lược đồ = số Flyway:** `V3` ở `order_db` và `inventory_db`, `V1` ở ba database còn lại. `V1` là baseline khởi tạo, trích từ `schema.sql` v2.1  
**Engine:** MySQL 8 / InnoDB (đã kiểm chứng trên 8.0.x)  
**Quy ước:** UUID `CHAR(36)`; tiền là **đồng VND nguyên** `DECIMAL(14,0)`; thời gian UTC `DATETIME(6)`; số lượng `INT`; dùng trạng thái mềm thay vì xóa cứng cho dữ liệu nghiệp vụ.

> Hai dòng phiên bản độc lập: **bộ tài liệu** (theo nội dung) và **lược đồ** (theo migration Flyway, sổ ở mục 10). Lý do từng thay đổi: `CHANGELOG.md`; luồng nghiệp vụ đơn hàng: `ORDER_LIFECYCLE.md`; đối chiếu ERD tham khảo: `DOI_CHIEU_ERD.md`. Mọi ràng buộc và truy vấn đối soát trong tài liệu này đã được chạy thử trên MySQL 8 (mục 8).

## 1. Quyết định mô hình hóa cốt lõi

### Sản phẩm và biến thể

- `products` là mẫu/kiểu hiển thị trên trang sản phẩm (ví dụ Áo ba lỗ nữ).
- `product_variants` là SKU bán được (ví dụ Áo ba lỗ nữ / Đen / M); sở hữu SKU, màu, size, giá và trạng thái.
- `color_name` và `size_label` là **NOT NULL** (mặc định `DEFAULT` / `ONE_SIZE`). Khóa UNIQUE coi các giá trị NULL là khác nhau, nên cột nullable sẽ cho phép trùng biến thể free-size.
- Giỏ hàng, dòng đơn hàng, tồn kho và Flash Sale tham chiếu `variant_id`.
- Không xóa cứng dữ liệu nghiệp vụ. `product → variants` là `ON DELETE RESTRICT` vì Inventory và Orders giữ tham chiếu ngoài tới id biến thể.

### Tồn kho theo vị trí

Tồn kho khóa theo `(variant_id, location_id)`. Đúng một vị trí được gắn cờ `is_online_default`; checkout online và allocation Flash Sale dùng vị trí này. Dòng cửa hàng chỉ để thông tin trong MVP (nhận hàng tại cửa hàng là tùy chọn).

### Tiền tệ

VND không có đơn vị nhỏ hơn, nên mọi cột tiền là `DECIMAL(14,0)`. `orders.currency` bị ràng buộc là `VND`. Giảm giá và phí ship tính bằng đồng nguyên; làm tròn một lần, tại Order Service, khi tạo snapshot.

### Quyền sở hữu theo service

| Database | Chủ sở hữu | Các bảng |
|---|---|---|
| `auth_db` | Auth Service | users, roles, user_roles, refresh_tokens |
| `product_db` | Product Service | categories, products, product_variants, product_images, product_attributes, collections, collection_products |
| `inventory_db` | Inventory Service | inventory_locations, inventory_stock, flash_sale_allocations, flash_sale_user_limits, reservations, inventory_movements, **outbox_events, inbox_messages** |
| `order_db` | Order Service | carts, cart_items, wishlists, wishlist_items, customer_addresses, orders, order_items, payment_attempts, checkout_sagas, outbox_events, inbox_messages, **shipments, order_status_history, return_requests, refunds** |
| `flashsale_db` | Flash Sale Service | flash_sale_campaigns, flash_sale_items |

Khi phát triển có thể chạy 5 database trên một MySQL instance. Mỗi service có tài khoản DB và lịch sử Flyway riêng. Không có FK liên database hay đọc bảng trực tiếp (script kiểm chứng xác nhận 0 FK liên database).

## 2. Sơ đồ quan hệ thực thể (ERD)

### 2.1 Auth DB

```mermaid
erDiagram
  USERS ||--o{ USER_ROLES : has
  ROLES ||--o{ USER_ROLES : assigned
  USERS ||--o{ REFRESH_TOKENS : owns
  USERS {
    string id PK
    string email UK
    string password_hash
    string status
  }
  ROLES {
    string id PK
    string role_code UK
  }
  USER_ROLES {
    string user_id PK,FK
    string role_id PK,FK
  }
  REFRESH_TOKENS {
    string id PK
    string user_id FK
    string family_id
    string token_hash UK
    string replaced_by_id
    datetime expires_at
  }
```

### 2.2 Product DB

```mermaid
erDiagram
  CATEGORIES ||--o{ PRODUCTS : contains
  CATEGORIES ||--o{ CATEGORIES : parent_of
  PRODUCTS ||--o{ PRODUCT_VARIANTS : has
  PRODUCTS ||--o{ PRODUCT_IMAGES : has
  PRODUCT_VARIANTS ||--o{ PRODUCT_IMAGES : "color images (same product)"
  PRODUCTS ||--o{ PRODUCT_ATTRIBUTES : describes
  COLLECTIONS ||--o{ COLLECTION_PRODUCTS : contains
  PRODUCTS ||--o{ COLLECTION_PRODUCTS : featured_in
  PRODUCTS {
    string id PK
    string category_id FK
    string name
    string slug UK
    string status
  }
  PRODUCT_VARIANTS {
    string id PK
    string product_id FK
    string sku UK
    string color_name
    string size_label
    decimal price
  }
  PRODUCT_IMAGES {
    string id PK
    string product_id FK
    string variant_id FK
    string image_url
  }
```

### 2.3 Inventory DB

```mermaid
erDiagram
  INVENTORY_LOCATIONS ||--o{ INVENTORY_STOCK : stores
  INVENTORY_STOCK ||--o{ FLASH_SALE_ALLOCATIONS : "earmarks (1 ACTIVE per variant+location)"
  INVENTORY_STOCK ||--o{ RESERVATIONS : reserves
  FLASH_SALE_ALLOCATIONS ||--o{ RESERVATIONS : reserves_campaign_stock
  FLASH_SALE_ALLOCATIONS ||--o{ FLASH_SALE_USER_LIMITS : limits
  INVENTORY_STOCK ||--o{ INVENTORY_MOVEMENTS : audits
  INVENTORY_LOCATIONS {
    string id PK
    string code UK
    string location_type
    bool is_online_default
  }
  INVENTORY_STOCK {
    string variant_id PK
    string location_id PK,FK
    int on_hand_qty
    int regular_available_qty
    int flash_available_qty
    int reserved_qty
    int low_stock_threshold
  }
  FLASH_SALE_ALLOCATIONS {
    string id PK
    string campaign_item_id UK
    string variant_id FK
    string location_id FK
    int allocated_qty
    int available_qty
    int reserved_qty
    int sold_qty
    int released_qty
    string status
  }
  RESERVATIONS {
    string id PK
    string order_id UK
    string variant_id UK
    string location_id FK
    string allocation_id FK
    string status
    int quantity
    datetime expires_at
  }
  INVENTORY_MOVEMENTS {
    string id PK
    string reference_id UK
    string movement_type UK
    int delta_regular
    int delta_flash
    int delta_reserved
    string actor_type
    string actor_id
    string note
  }
```

`inventory_db` còn có `outbox_events` và `inbox_messages` (cùng cấu trúc như ở Order DB, không vẽ lại).

### 2.4 Order DB

```mermaid
erDiagram
  CARTS ||--o{ CART_ITEMS : contains
  WISHLISTS ||--o{ WISHLIST_ITEMS : contains
  ORDERS ||--o{ ORDER_ITEMS : contains
  ORDERS ||--o{ PAYMENT_ATTEMPTS : has
  ORDERS ||--o| SHIPMENTS : "fulfilled by"
  ORDERS ||--o{ ORDER_STATUS_HISTORY : logs
  ORDERS ||--o{ RETURN_REQUESTS : "framework"
  ORDERS ||--o{ REFUNDS : has
  PAYMENT_ATTEMPTS ||--o{ REFUNDS : refunded_by
  RETURN_REQUESTS ||--o{ REFUNDS : pays_out
  ORDERS ||--o| CHECKOUT_SAGAS : orchestrates
  CARTS {
    string id PK
    string user_id
    string status
  }
  CART_ITEMS {
    string id PK
    string cart_id FK
    string variant_id
    int quantity
  }
  ORDERS {
    string id PK
    string user_id
    string order_number UK
    string idempotency_key UK
    string request_hash
    string order_status
    string payment_status
    string payment_method
    decimal grand_total
    datetime completed_at
    datetime cancelled_at
    string cancelled_by
    bigint version
  }
  ORDER_ITEMS {
    string id PK
    string order_id FK
    string variant_id
    string sku_snapshot
    decimal list_price
    decimal unit_price
    int quantity
  }
  PAYMENT_ATTEMPTS {
    string id PK
    string order_id FK
    string method
    string status
    decimal amount
    datetime completed_at
  }
  SHIPMENTS {
    string id PK
    string order_id FK,UK
    string shipment_status
    string carrier_code
    string tracking_number UK
    int delivery_attempts
    datetime next_simulation_at
    bigint version
  }
  ORDER_STATUS_HISTORY {
    string id PK
    bigint seq UK
    string order_id FK
    string entity_type
    string entity_id
    string from_status
    string to_status
    string actor_type
  }
  RETURN_REQUESTS {
    string id PK
    string order_id FK
    string return_status
    string resolution
    string reason_code
  }
  REFUNDS {
    string id PK
    string order_id FK
    string payment_attempt_id FK
    string return_request_id FK
    string reason
    decimal amount
    string refund_status
    string idempotency_key UK
  }
  CHECKOUT_SAGAS {
    string id PK
    string order_id FK
    string current_step
    string status
    int retry_count
  }
```

`user_id` trong carts, wishlists, addresses và orders tham chiếu Auth ở mức logic, không có FK liên database. `customer_addresses`, `outbox_events`, `inbox_messages` không vẽ lại. `shipments`, `order_status_history`, `return_requests`, `refunds` và các giá trị trạng thái mới đến từ migration `V2` (xem `ORDER_LIFECYCLE.md`).

### 2.5 Flash Sale DB

```mermaid
erDiagram
  FLASH_SALE_CAMPAIGNS ||--o{ FLASH_SALE_ITEMS : contains
  FLASH_SALE_CAMPAIGNS {
    string id PK
    string name
    datetime starts_at
    datetime ends_at
    string status
  }
  FLASH_SALE_ITEMS {
    string id PK
    string campaign_id FK
    string variant_id
    decimal sale_price
    int planned_qty
    int max_qty_per_user
    string allocation_status
  }
```

`product_id` và `variant_id` là tham chiếu ngoài tới Product Service, không phải khóa ngoại.

## 3. Định nghĩa bảng và quy tắc nghiệp vụ

### 3.1 `auth_db`

- **`users`** — PK UUID; `email` duy nhất và được service chuẩn hóa chữ thường; `password_hash` chỉ là kết quả BCrypt/Argon2; `status` ∈ `ACTIVE | LOCKED | DISABLED`.
  - Khóa tài khoản (`LOCKED`/`DISABLED`) và đổi mật khẩu thu hồi mọi refresh token của người dùng; access token đã cấp hết hiệu lực tự nhiên (tối đa 15 phút). Đăng nhập với trạng thái khác `ACTIVE` bị từ chối.
- **`roles`, `user_roles`** — vai trò `ROLE_USER`, `ROLE_ADMIN`; khóa chính kép với FK cục bộ.
- **`refresh_tokens`** — chỉ lưu hash, không lưu token thô. Mỗi token thuộc một `family_id`; khi refresh, đánh dấu token cũ `revoked_at` và ghi `replaced_by_id`. Nếu một token **đã thu hồi** bị dùng lại, thu hồi cả họ token (phát hiện bị đánh cắp).
  - Token là 32 byte ngẫu nhiên (base64url), `token_hash` là SHA-256 của nó; hạn 7 ngày. Mỗi lần đăng nhập mở một họ mới.

### 3.2 `product_db`

- **`categories`** — `parent_id` tùy chọn (FK cục bộ), `slug` duy nhất, `sort_order`, `status`.
- **`products`** — mẫu sản phẩm; trạng thái `DRAFT | ACTIVE | INACTIVE | ARCHIVED`. Không chứa tồn kho. Không có cờ `is_featured`: "nổi bật" là một collection.
- **`product_variants`** — SKU bán được; `sku` duy nhất và `(product_id, color_name, size_label)` duy nhất; `price`, `compare_at_price` tùy chọn (≥ price); trạng thái `ACTIVE | INACTIVE | OUT_OF_CATALOG`. Có thêm `UNIQUE (id, product_id)` để ảnh dùng FK kép.
- **`product_images`** — `variant_id IS NULL` là ảnh cấp sản phẩm. Khi có giá trị, FK kép `(variant_id, product_id)` đảm bảo biến thể thuộc cùng sản phẩm với ảnh. Dùng ảnh gốc/demo.
- **`product_attributes`** — khóa đã chuẩn hóa (`material`, `fit`, `composition`, `design_detail`), duy nhất theo sản phẩm.
- **`collections`, `collection_products`** — nhóm trưng bày (Hàng mới, Bán chạy, Nổi bật). `ON_SALE` được suy ra từ dữ liệu Flash Sale đang hoạt động, không lưu.
- **Tìm kiếm** — MVP dùng `LIKE` trên `products.name` (`idx_products_name`). Bộ phân tích FULLTEXT mặc định của InnoDB bỏ qua token ngắn hơn `innodb_ft_min_token_size` (3), nên từ tiếng Việt ngắn như "áo" sẽ không bao giờ khớp.

### 3.3 `inventory_db`

- **`inventory_locations`** — `code` duy nhất, loại `ONLINE_WAREHOUSE | STORE`. Đúng một dòng được có `is_online_default = 1` (cưỡng chế bằng khóa UNIQUE trên cột sinh tự động) và chỉ với `ONLINE_WAREHOUSE`. Seed 1 vị trí online và 2–3 cửa hàng demo.
- **`inventory_stock`** — PK `(variant_id, location_id)`.
  - Các bucket: `on_hand_qty`, `regular_available_qty`, `flash_available_qty`, `reserved_qty`.
  - CHECK: tất cả ≥ 0 và `on_hand = regular + flash + reserved`.
  - Dòng được tạo qua admin API của Inventory sau khi biến thể được xác minh với Product Service.
  - `version` dùng để chẩn đoán/sửa tay lạc quan của admin; tính đúng ở đường nóng dựa vào khóa dòng và cập nhật có điều kiện.
  - `low_stock_threshold` (V3): ngưỡng sắp hết riêng của dòng; `NULL` = dùng mặc định `fashion.inventory.low-stock-default`; CHECK ≥ 0.
  - **Trạng thái công khai** (API tồn kho thô, không lộ số lượng), tính trên `regular_available_qty`: `OUT_OF_STOCK` khi bằng 0; `LOW_STOCK` khi ≤ `COALESCE(low_stock_threshold, mặc định)`; còn lại `IN_STOCK`. Suất Flash Sale hiển thị riêng trên trang chiến dịch. Ngưỡng 0 nghĩa là không bao giờ báo "sắp hết".
- **`flash_sale_allocations`** — lượng của một biến thể tại một vị trí được dành cho một item chiến dịch.
  - `allocated = available + reserved + sold + released` (CHECK).
  - **Tối đa một allocation `ACTIVE` cho mỗi `(variant_id, location_id)`** (khóa UNIQUE trên cột sinh `active_slot`). Các chiến dịch chồng lấn trên cùng biến thể và vị trí không thể cùng ACTIVE, nên `stock.flash_available_qty` luôn bằng `available_qty` của allocation ACTIVE duy nhất.
  - Allocation `CLOSED` phải có `available_qty = 0` (CHECK).
  - Ý nghĩa: `available` còn giữ chỗ được; `reserved` đang bị các reservation `HELD` giữ; `sold` đã xác nhận bán; `released` đã trả về kho thường do allocation bị đóng.
  - Allocation phải được chuyển từ tồn kho thường, không tạo ra từ hư không.
- **`flash_sale_user_limits`** — PK `(campaign_item_id, user_id)`. CHECK `reserved + purchased <= max_qty_per_user`. Tạo lười bằng `INSERT ... ON DUPLICATE KEY UPDATE` (không làm gì) rồi `SELECT ... FOR UPDATE`.
- **`reservations`** — một dòng cho mỗi `(order_id, variant_id)` (**UNIQUE**, đây là khóa idempotency). `order_id` do Order Service sinh sẵn trước khi tạo dòng order.
  - `reservation_type` ∈ `NORMAL | FLASH_SALE`; `status` ∈ `HELD | CONFIRMED | RELEASED | EXPIRED | RESTOCKED` (`RESTOCKED` từ V2).
  - Reservation NORMAL không có allocation; FLASH_SALE bắt buộc có, và FK kép buộc biến thể/vị trí của allocation khớp.
  - `expires_at` là hạn giữ chỗ **có thẩm quyền**. `confirmed_at`, `released_at`, `restocked_at` (V2), `release_reason` ghi lại kết quả. `RESTOCKED` ⇔ `restocked_at IS NOT NULL` (CHECK).
- **`inventory_movements`** — nhật ký chỉ thêm (append-only).
  - Mỗi dòng lưu delta có dấu **và** số dư kết quả của cả bốn bucket.
  - CHECK: `delta_on_hand = delta_regular + delta_flash + delta_reserved`, tương tự cho các cột `after_*`.
  - `UNIQUE (reference_type, reference_id, movement_type)` làm mỗi biến động idempotent (`reference_id` là id reservation, hoặc id allocation với allocate/close).
  - Loại: `INITIAL_STOCK`, `STOCK_ADJUSTMENT`, `ALLOCATE_FLASH`, `CLOSE_CAMPAIGN`, `RESERVE_NORMAL`, `RESERVE_FLASH`, `CONFIRM`, `RELEASE`, `EXPIRE`, `RESTOCK` (V2).
  - Từ V3: `reference_id` **bắt buộc**; `actor_type` ∈ `SYSTEM | ADMIN` (mặc định `SYSTEM`), `actor_id` (id admin, hoặc tên service/worker với `SYSTEM`), `note` (lý do). CHECK: `STOCK_ADJUSTMENT` phải có `actor_type = 'ADMIN'`, `actor_id` và `note` không rỗng. Điều chỉnh ghi trước V3 được đánh dấu `UNKNOWN_BEFORE_V3` thay vì bịa người thực hiện.
- **`outbox_events`, `inbox_messages`** — Inventory phát `inventory.reservation-expired` và nhận `order.confirmed`, `order.cancelled`, `order.expired`. PK của inbox là `(consumer_name, message_id)`.

### 3.4 `order_db`

- **`carts`, `cart_items`** — đúng một giỏ **ACTIVE** cho mỗi người dùng (khóa UNIQUE trên cột sinh `active_user_id`; giỏ `CONVERTED` không chặn giỏ mới). Dòng giỏ tham chiếu `variant_id`, duy nhất `(cart_id, variant_id)`. Giá trong giỏ chỉ mang tính tham khảo; kiểm tra lại giá, trạng thái SKU và tồn kho khi checkout.
- **`wishlists`, `wishlist_items`** — tùy chọn; tham chiếu `product_id`; duy nhất `(wishlist_id, product_id)`.
- **`customer_addresses`** — địa chỉ đã lưu; `user_id` là id Auth bên ngoài. Địa chỉ theo **2 cấp hành chính** (tỉnh/thành → phường/xã) vì từ 01/07/2025 không còn cấp huyện: API mới yêu cầu `province` và `ward`, `district` để trống (cột giữ cho địa chỉ cũ). Áp dụng tương tự cho các cột `recipient_*` trên đơn.
- **`orders`** — ba trạng thái tách biệt (chi tiết ở `ORDER_LIFECYCLE.md`):
  - `order_status` (đổi tên từ `status` ở V2) ∈ `CREATING | PENDING_PAYMENT | CONFIRMED | COMPLETED | CANCELLED | EXPIRED | FAILED`: chỉ là vòng đời đơn.
  - `payment_status` ∈ `AWAITING_PAYMENT | AWAITING_COLLECTION | PAID | VOIDED | REFUND_PENDING | REFUNDED`: tiền đang ở đâu. `AWAITING_COLLECTION` chỉ dùng cho COD (CHECK).
  - Trạng thái giao hàng **không** nằm ở bảng này mà ở `shipments.shipment_status`.
  - CHECK `chk_orders_status_matrix` cưỡng chế các cặp `(order_status, payment_status)` hợp lệ; luôn cập nhật hai cột trong **một** câu UPDATE.
  - `id` do ứng dụng sinh **trước** khi gọi Inventory; nó trở thành `order_id` của các reservation.
  - Idempotency: duy nhất `(user_id, idempotency_key)` cùng `request_hash` (SHA-256 của request chuẩn hóa). Gửi lại cùng hash thì trả kết quả đã lưu; cùng key khác hash bị từ chối (422).
  - Địa chỉ và người nhận được snapshot ngay trên đơn.
  - `shipping_method` ∈ `STANDARD | EXPRESS` (giả lập); `payment_method` ∈ `COD | BANK_TRANSFER | MOCK_ONLINE`.
  - CHECK: `currency = 'VND'` và `grand_total = subtotal - discount_total + shipping_fee`.
  - `payment_due_at` chỉ để giao diện/luồng thanh toán dùng; hạn giữ chỗ có thẩm quyền là `expires_at` của reservation.
  - Mốc và thông tin kết thúc (V2): `confirmed_at` bắt buộc khi `CONFIRMED/COMPLETED`; `completed_at` ⇔ `COMPLETED`; khi `CANCELLED` bắt buộc `cancelled_at`, `cancelled_by` ∈ `CUSTOMER | ADMIN | SYSTEM` và `cancel_reason` (`CUSTOMER_REQUEST`, `ADMIN_REQUEST`, `DELIVERY_FAILED`).
  - `version` dùng cho khóa lạc quan (JPA `@Version`).
- **`order_items`** — snapshot bất biến (`product_id`, `variant_id`, tên, SKU, màu, size, ảnh, giá). CHECK `line_total = unit_price * quantity - discount_amount`. Duy nhất `(order_id, variant_id)` (một dòng cho mỗi biến thể). Có thể gắn id chiến dịch bên ngoài.
  - `list_price` (V3): giá niêm yết của biến thể lúc đặt; `unit_price` là giá thực thu (giá sale với dòng Flash Sale). CHECK `list_price ≥ unit_price`. Phần giảm do khuyến mãi = `(list_price − unit_price) × quantity`; `discount_amount` dành cho giảm giá khác (mã giảm giá ở Phase 2). Quy tắc của Order Service: dòng Flash Sale lấy giá sale nhưng không cao hơn giá niêm yết hiện tại. Dòng ghi trước V3 có `list_price = unit_price`.
- **`payment_attempts`** — nhà cung cấp/phương thức, mã tham chiếu, số tiền, trạng thái, khóa idempotency. Với đồ án, kết quả được giả lập.
  - Từ V2: `method` ∈ `COD | BANK_TRANSFER | MOCK_ONLINE`. **COD có attempt**: tạo `INITIATED` khi đặt hàng, `SUCCEEDED` khi giao thành công và thu tiền, `VOIDED` nếu đơn hủy trước đó.
  - `status` ∈ `INITIATED | SUCCEEDED | FAILED | VOIDED | REFUNDED`; `INITIATED ⇔ completed_at IS NULL` (CHECK); thêm `failure_reason`, `version`.
- **`shipments`** (V2) — một vận đơn cho mỗi đơn (`UNIQUE(order_id)`); tạo cùng giao dịch khi đơn thành `CONFIRMED`.
  - `shipment_status` ∈ `PENDING | PACKING | PACKED | SHIPPED | IN_TRANSIT | OUT_FOR_DELIVERY | DELIVERED | DELIVERY_FAILED | RETURNED_TO_SENDER | CANCELLED`.
  - CHECK: mốc `packed_at`/`shipped_at`+`tracking_number`+`carrier_code`/`delivered_at`/`returned_at`/`cancelled_at` bắt buộc đúng theo trạng thái (`delivered_at ⇔ DELIVERED`, tương tự cho `returned_at`, `cancelled_at`); `delivery_attempts` từ 0 đến 3; `carrier_code` ∈ `MOCK_STANDARD | MOCK_EXPRESS`.
  - `next_simulation_at` cho job giả lập hãng vận chuyển; `version` cho CAS/khóa lạc quan.
- **`order_status_history`** (V2) — nhật ký **chỉ thêm** cho mọi lần đổi trạng thái: `entity_type` ∈ `ORDER | SHIPMENT | PAYMENT | RETURN | REFUND`, `entity_id`, `from_status` (NULL ở dòng đầu), `to_status`, `actor_type` ∈ `CUSTOMER | ADMIN | SYSTEM | CARRIER_SIMULATOR`, `actor_id`, `reason`. Cột `seq` (tự tăng, duy nhất) sắp xếp dòng thời gian ổn định. Ghi trong cùng giao dịch với thay đổi.
- **`return_requests`** (V2, **khung**) — yêu cầu đổi trả cho cả đơn: `return_status` ∈ `REQUESTED | APPROVED | REJECTED | RECEIVED | REFUNDED | CANCELLED`, `resolution` ∈ `REFUND | EXCHANGE` (`EXCHANGE` để dành). Cột sinh `open_order_id` + UNIQUE ⇒ chỉ **một yêu cầu đang mở** cho mỗi đơn. Đổi trả theo dòng sẽ cần bảng `return_request_items` ở migration sau.
- **`refunds`** (V2) — hoàn tiền cho hủy đơn (đã triển khai) và đổi trả (khung): `reason` ∈ `ORDER_CANCELLED | DELIVERY_FAILED | RETURN`, `refund_status` ∈ `PENDING | SUCCEEDED | FAILED`, `payment_attempt_id` là attempt `SUCCEEDED` được hoàn. CHECK: `reason = 'RETURN' ⇔ return_request_id IS NOT NULL`, `amount > 0`, `PENDING ⇔ processed_at IS NULL`. Duy nhất `(order_id, idempotency_key)` và `refund_reference`. Thử lại refund `FAILED` giữ nguyên dòng, đặt lại `PENDING` và xóa `processed_at`.
- **`checkout_sagas`** — được tạo trong **cùng giao dịch với dòng order** (trạng thái `CREATING`), trước mọi lời gọi từ xa. Theo dõi `current_step`, `status`, `retry_count`, `next_retry_at`; job phục hồi quét `(status, next_retry_at)`.
- **`outbox_events`, `inbox_messages`** — outbox ghi trong cùng giao dịch với thay đổi nghiệp vụ; inbox `(consumer_name, message_id)` loại bỏ tin giao trùng.

### 3.5 `flashsale_db`

- **`flash_sale_campaigns`** — `name`, `code` duy nhất, `starts_at`, `ends_at` (`ends_at > starts_at`), trạng thái `DRAFT | SCHEDULED | ACTIVE | ENDED | CANCELLED`.
- **`flash_sale_items`** — một dòng cho mỗi biến thể trong chiến dịch; duy nhất `(campaign_id, variant_id)`; `sale_price ≥ 0`; `planned_qty > 0`; `1 ≤ max_qty_per_user ≤ planned_qty`.
  - `allocation_status` ∈ `PENDING | ALLOCATED | FAILED | CLOSED` theo dõi việc bắt tay với Inventory. Chiến dịch chỉ được `SCHEDULED` khi mọi item đều `ALLOCATED`.
  - Trong MVP, allocation bao trùm toàn bộ `planned_qty` tại vị trí online mặc định.

### 3.6 Quyền sở hữu dữ liệu Flash Sale và mức tách biệt

Flash Sale được tách ở mức **code/feature**: service riêng, package `flashsale/` ở Inventory và Order, công tắc `fashion.features.flash-sale.enabled`, profile Compose. **Chưa** tách hoàn toàn ở mức database: một số bảng mang tên Flash Sale nằm trong `inventory_db` và do **Inventory Service** sở hữu. Nguyên tắc **"không bảng nào có hai service cùng ghi"** được giữ nguyên.

| Dữ liệu | Database | Service ghi duy nhất | Service khác tác động qua | Ghi chú |
|---|---|---|---|---|
| `flash_sale_campaigns`, `flash_sale_items` (gồm `allocation_status`, `allocation_error`) | `flashsale_db` | Flash Sale | — | Luật chiến dịch; `allocation_status` chỉ phản ánh phản hồi của Inventory |
| `flash_sale_allocations` | `inventory_db` | Inventory | API nội bộ `flash-allocations` (Flash Sale gọi) | Phân bổ từ kho thường; khóa cùng giao dịch với stock |
| `flash_sale_user_limits` | `inventory_db` | Inventory | Giá trị `maxQtyPerUser` truyền trong yêu cầu giữ chỗ (bản sao từ item tại lúc tạo dòng) | Khóa cùng giao dịch với allocation và stock |
| `inventory_stock.flash_available_qty` | `inventory_db` | Inventory | — | Bucket tồn kho |
| `reservations` (`FLASH_SALE`, `allocation_id`) | `inventory_db` | Inventory | Order gọi `reservations/batch` | — |
| `orders.order_type = 'FLASH_SALE'`, `order_items.campaign_*` | `order_db` | Order | tham chiếu ngoài | Snapshot |

**Vì sao không chuyển allocation và user limit sang `flashsale_db`:** thứ tự khóa *allocation → user limit → stock* phải nằm trong **một** giao dịch MySQL để đảm bảo không bán vượt. Tách ra là biến đường nóng thành giao dịch phân tán (saga), tăng độ phức tạp và nguy cơ lệch số lượng.

**Quy tắc bổ sung:**

1. `planned_qty`, `max_qty_per_user`, `sale_price`, `variant_id` của item **bất biến** khi chiến dịch đã rời `DRAFT`; muốn đổi thì đóng/hủy và tạo chiến dịch mới. Nhờ đó bản sao `flash_sale_user_limits.max_qty_per_user` không bao giờ lệch với item.
2. Allocation ở trạng thái `ACTIVE` ngay khi publish (trước `starts_at`). Việc chặn mua trước giờ do `validate` của Flash Sale đảm nhiệm, và Order **bắt buộc** gọi `validate` trước mọi giữ chỗ `FLASH_SALE`.
3. Khi tắt Flash Sale, các bảng và cột trên vẫn tồn tại nhưng rỗng/0; phần lõi không phụ thuộc vào chúng.
4. Đặt tên package: bên Flash Sale là `allocationcoordinator` (điều phối: quyết định, gọi, lưu `allocation_status`, thử lại); bên Inventory là `flashsale/allocation` (thực thi trên tồn kho thật).

*Phương án đã cân nhắc:* (A) giữ như trên và ghi rõ mức tách biệt — **được chọn**; (B) đổi tên bảng sang tên trung tính (`stock_allocations`, …) bằng migration — chi phí cao, lợi ích thấp, để sau nếu cần; (C) chuyển sang `flashsale_db` — **loại**.

## 4. Chỉ mục và ràng buộc quan trọng

- **Duy nhất:** `products.slug`, `product_variants.sku`, `(product_id, color_name, size_label)`, `campaign.code`, `(campaign_id, variant_id)`, `orders (user_id, idempotency_key)`, `reservations (order_id, variant_id)`, `inventory_movements (reference_type, reference_id, movement_type)`, một allocation ACTIVE cho mỗi biến thể+vị trí, một giỏ ACTIVE cho mỗi người dùng, một vị trí online mặc định, một vận đơn cho mỗi đơn (`shipments.order_id`), một yêu cầu đổi trả đang mở cho mỗi đơn, `(order_id, idempotency_key)` của refund.
- **Duyệt sản phẩm:** `(status, category_id)`, `products.name`, `product_variants (product_id, status, sort_order)`, `collection_products (collection_id, sort_order)`.
- **Tồn kho:** PK `(variant_id, location_id)`; reservations `(status, expires_at)` cho worker hết hạn; allocation `(campaign_item_id, location_id)`.
- **Đơn hàng:** `(user_id, created_at)`, hàng đợi admin `(order_status, created_at)` và `(payment_status, created_at)`, phục hồi saga `(status, next_retry_at)`; vận đơn `(shipment_status, created_at)` và job giả lập `(shipment_status, next_simulation_at)`; hoàn tiền `(refund_status, created_at)`; lịch sử `(order_id, seq)`.
- **Outbox:** `(status, next_attempt_at, created_at)`.
- **Múi giờ:** chạy MySQL với `default-time-zone='+00:00'` và dùng `connectionTimeZone=UTC` trong JDBC; `CURRENT_TIMESTAMP` theo múi giờ của session.

## 5. Quy tắc giao dịch bắt buộc triển khai

### 5.1 Thứ tự khóa toàn cục (chống deadlock)

Mọi giao dịch của Inventory khóa theo thứ tự này, và chỉ khóa những gì cần:

1. `flash_sale_allocations` (theo `campaign_item_id, location_id`)
2. `flash_sale_user_limits` (theo `campaign_item_id, user_id`)
3. `inventory_stock` (theo `variant_id, location_id`)
4. thêm/cập nhật `reservations` và thêm `inventory_movements`

**Dòng `reservations` luôn được khóa sau cùng.** Với confirm/release/restock: đọc reservation không khóa để biết `allocation_id`, khóa theo thứ tự trên, rồi mới khóa dòng reservation và **kiểm tra lại** trạng thái.

Với đơn nhiều dòng, xử lý các dòng **theo thứ tự `variant_id` tăng dần** để hai đơn không bao giờ khóa cùng các dòng theo thứ tự ngược nhau. Thử lại giao dịch khi gặp lỗi MySQL 1213 (deadlock) hoặc 1205 (lock wait timeout), tối đa 3 lần.

### 5.2 Giữ chỗ thường (mỗi dòng; cả đơn trong một giao dịch)

1. Nếu đã có reservation cho `(order_id, variant_id)`, trả nó về (phát lại idempotent).
2. Khóa dòng stock `(variant_id, online_location_id)`.
3. Cập nhật có điều kiện: `UPDATE inventory_stock SET regular_available_qty = regular_available_qty - :q, reserved_qty = reserved_qty + :q WHERE ... AND regular_available_qty >= :q`; 0 dòng bị ảnh hưởng ⇒ hết hàng.
4. Thêm reservation `HELD` (`expires_at = now + TTL giữ chỗ`) và movement `RESERVE_NORMAL`.
5. Lời gọi giữ chỗ nhiều dòng là **tất cả hoặc không gì cả**: nếu một dòng lỗi, rollback toàn bộ giao dịch.

### 5.3 Giữ chỗ Flash Sale

1. Khóa dòng allocation; kiểm tra `status = 'ACTIVE'` và `available_qty >= :q`.
2. Tạo dòng user-limit nếu chưa có (`INSERT ... ON DUPLICATE KEY UPDATE` không làm gì), rồi khóa nó; kiểm tra `reserved_qty + purchased_qty + :q <= max_qty_per_user`.
3. Khóa dòng stock. Cập nhật allocation (`available -= q`, `reserved += q`), stock (`flash_available -= q`, `reserved += q`) và user limit (`reserved += q`) bằng mệnh đề `WHERE` có điều kiện.
4. Thêm reservation `HELD` (kèm `allocation_id`) và movement `RESERVE_FLASH`. Commit.

### 5.4 Confirm

Chỉ `HELD → CONFIRMED`. Nếu reservation đã `CONFIRMED`, trả về nguyên trạng. Nếu đã `EXPIRED` hoặc `RELEASED`, trả lỗi `RESERVATION_EXPIRED` và không áp dụng gì.

- Stock: `reserved -= q`, `on_hand -= q`.
- Chỉ với flash: allocation `reserved -= q`, `sold += q`; user limit `reserved -= q`, `purchased += q`.

**Xác nhận theo lô cho cả đơn** (`POST /internal/v1/orders/{orderId}/reservations/confirm`, Order Service dùng cho cả COD và thanh toán online): một giao dịch, các dòng theo `variant_id` tăng dần, thứ tự khóa như mục 5.1. Dòng đã `CONFIRMED` được bỏ qua (idempotent). Nếu **bất kỳ** dòng nào là `EXPIRED`/`RELEASED`/`RESTOCKED`, rollback toàn bộ và trả `RESERVATION_EXPIRED`; Order Service chuyển đơn sang `EXPIRED` và các dòng còn `HELD` được trả về kho qua `order.expired`. Nhờ vậy không có đơn nửa xác nhận, nửa hết hạn (worker hết hạn xử lý từng dòng trong giao dịch riêng nên trường hợp này có thể xảy ra).

### 5.5 Release / hết hạn

Chỉ `HELD → RELEASED | EXPIRED`; gọi lặp trả trạng thái cuối đã có. Stock: `reserved -= q`, sau đó hoàn vào đúng bucket:

| Reservation | Trạng thái allocation | Ảnh hưởng stock | Ảnh hưởng allocation |
|---|---|---|---|
| NORMAL | — | `regular_available += q` | — |
| FLASH_SALE | `ACTIVE` | `flash_available += q` | `reserved -= q`, `available += q` |
| FLASH_SALE | `CLOSED` | `regular_available += q` | `reserved -= q`, `released += q` |

Reservation đã `CONFIRMED` không đi qua mục này mà theo mục 5.7–5.8. Reservation flash cũng làm `user_limit.reserved -= q`. Dòng `CLOSED` rất quan trọng: một hold sống lâu hơn chiến dịch phải quay về kho **thường**, không bao giờ về bucket flash đã đóng.

### 5.6 Allocate / đóng item chiến dịch

- **Allocate** (idempotent theo `campaign_item_id` + vị trí): khóa stock; yêu cầu `regular_available_qty >= qty` và chưa có allocation ACTIVE cho cùng biến thể+vị trí; chuyển `qty` từ regular sang flash; thêm allocation và movement `ALLOCATE_FLASH`.
- **Close:** khóa allocation rồi stock; đặt `released += available`, `flash_available -= available`, `regular_available += available`, `available = 0`, `status = 'CLOSED'`, `closed_at = now`; thêm movement `CLOSE_CAMPAIGN`. Các reservation đang giữ **không** bị đụng tới; chúng được confirm hoặc release/hết hạn sau đó (mục 5.5).

### 5.7 Hủy đơn: giải phóng hay trả hàng về kho

Consumer của `order.cancelled`/`order.expired` và endpoint nội bộ `POST /internal/v1/orders/{orderId}/reservations/release` dùng **chung một quy tắc theo trạng thái reservation hiện tại** (xử lý các dòng theo `variant_id` tăng dần):

| Trạng thái reservation | Hành động |
|---|---|
| `HELD` | Giải phóng: `RELEASED` (hoặc `EXPIRED` khi do worker hết hạn), theo mục 5.5 |
| `CONFIRMED` | **Trả hàng về kho:** `RESTOCKED`, theo mục 5.8 |
| `RELEASED`, `EXPIRED`, `RESTOCKED` | Bỏ qua, trả trạng thái hiện tại (idempotent) |

Quy tắc này thay thế quy định cũ "hủy đơn đã xác nhận do admin nhập kho tay bằng `STOCK_ADJUSTMENT`". `STOCK_ADJUSTMENT` vẫn dành cho điều chỉnh kho thủ công thật sự (kiểm kê, hao hụt), không dùng cho luồng hủy đơn.

### 5.8 Trả hàng về kho (`CONFIRMED → RESTOCKED`)

1. Đọc reservation (không khóa) để biết `allocation_id`, `user_id`, `quantity`.
2. Khóa theo thứ tự chung: allocation và user limit (nếu là flash) → stock; sau đó khóa dòng reservation và **kiểm tra lại**: chỉ tiếp tục nếu vẫn `CONFIRMED`.
3. Stock: `on_hand += q`, `regular_available += q`.
4. Chỉ với flash: allocation `sold -= q`, `released += q` (hàng đã bán về kho **thường**, không quay lại bucket flash); user limit `purchased -= q` (hoàn hạn mức mua, xem `ORDER_LIFECYCLE.md` mục 15).
5. Reservation → `RESTOCKED`, đặt `restocked_at` và `release_reason`; thêm movement `RESTOCK` (`delta_on_hand = +q`, `delta_regular = +q`).

Các bất biến giữ nguyên: `on_hand = regular + flash + reserved`; `allocated = available + reserved + sold + released`; R1–R4 không đổi. Gọi lặp là vô hại: reservation đã `RESTOCKED` bị bỏ qua và `UNIQUE (reference_type, reference_id, movement_type)` chặn movement thứ hai. Đã chạy thử với 10 luồng song song cùng restock một đơn: chỉ một lần có hiệu lực.

### 5.9 Điều chỉnh kho thủ công (`STOCK_ADJUSTMENT`, V3)

Dùng cho kiểm kê, hao hụt, hàng lỗi — **không** dùng cho hủy đơn (mục 5.7). API: `POST /api/v1/admin/inventory/adjustments` với `{adjustmentId, variantId, locationId, delta, reason}`; `adjustmentId` do client sinh là khóa idempotency.

1. Khóa dòng stock (`SELECT ... FOR UPDATE`).
2. Nếu đã có movement `('ADJUSTMENT', adjustmentId, 'STOCK_ADJUSTMENT')` → trả kết quả cũ (gửi lại).
3. Cập nhật có điều kiện: `on_hand += delta`, `regular_available += delta` `WHERE regular_available_qty + delta >= 0`; 0 dòng ⇒ `409 INSUFFICIENT_REGULAR_STOCK`. Điều chỉnh **chỉ** đụng bucket thường; bucket flash do phân bổ quản lý, bucket giữ chỗ do reservation quản lý.
4. Thêm movement `STOCK_ADJUSTMENT` với `actor_type = 'ADMIN'`, `actor_id`, `note = reason`, số dư sau. Hai yêu cầu song song cùng `adjustmentId`: một bên bị khóa UNIQUE từ chối và được trả như gửi lại.

Đã chạy thử: 10 yêu cầu song song cùng mã chỉ áp dụng một lần; 8 yêu cầu `-1` song song trên 5 đơn vị cho đúng 5 lần áp dụng, 3 lần từ chối, kho không âm.

## 6. Truy vấn đối soát (chạy trong test và như job hằng đêm)

Cả bốn truy vấn phải trả về **0 dòng** khi dữ liệu khỏe mạnh:

```sql
-- R1: bucket flash bằng available_qty của allocation ACTIVE duy nhất
SELECT s.variant_id, s.location_id, s.flash_available_qty, COALESCE(a.available_qty,0) AS alloc_available
FROM inventory_stock s
LEFT JOIN flash_sale_allocations a
  ON a.variant_id = s.variant_id AND a.location_id = s.location_id AND a.status = 'ACTIVE'
WHERE s.flash_available_qty <> COALESCE(a.available_qty,0);

-- R2: stock.reserved_qty bằng tổng các reservation HELD
SELECT s.variant_id, s.location_id, s.reserved_qty, COALESCE(SUM(r.quantity),0) AS held_qty
FROM inventory_stock s
LEFT JOIN reservations r
  ON r.variant_id = s.variant_id AND r.location_id = s.location_id AND r.status = 'HELD'
GROUP BY s.variant_id, s.location_id, s.reserved_qty
HAVING s.reserved_qty <> COALESCE(SUM(r.quantity),0);

-- R3: allocation.reserved_qty bằng tổng các reservation HELD của nó
SELECT a.id, a.reserved_qty, COALESCE(SUM(r.quantity),0) AS held_qty
FROM flash_sale_allocations a
LEFT JOIN reservations r ON r.allocation_id = a.id AND r.status = 'HELD'
GROUP BY a.id, a.reserved_qty
HAVING a.reserved_qty <> COALESCE(SUM(r.quantity),0);

-- R4: user-limit reserved_qty bằng các reservation HELD của người dùng cho item đó
SELECT l.campaign_item_id, l.user_id, l.reserved_qty, COALESCE(SUM(r.quantity),0) AS held_qty
FROM flash_sale_user_limits l
LEFT JOIN flash_sale_allocations a ON a.campaign_item_id = l.campaign_item_id
LEFT JOIN reservations r ON r.allocation_id = a.id AND r.user_id = l.user_id AND r.status = 'HELD'
GROUP BY l.campaign_item_id, l.user_id, l.reserved_qty
HAVING l.reserved_qty <> COALESCE(SUM(r.quantity),0);
```

### Đối soát đơn hàng (Order DB)

Cùng nguyên tắc: **0 dòng** khi dữ liệu khỏe mạnh. Các tệp tương ứng nằm ở `tests/reconciliation/O1.sql … O5.sql` (chạy với `USE order_db;`). Chúng kiểm tra sự nhất quán **giữa** ba trạng thái; DB không cưỡng chế được vì liên quan nhiều bảng.

```sql
-- O1: every CONFIRMED order has a shipment that is still in progress
SELECT o.id AS order_id, o.order_status, s.shipment_status
FROM orders o
LEFT JOIN shipments s ON s.order_id = o.id
WHERE o.order_status = 'CONFIRMED'
  AND (s.id IS NULL OR s.shipment_status NOT IN
       ('PENDING','PACKING','PACKED','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERY_FAILED'));

-- O2: an order is COMPLETED if and only if its shipment is DELIVERED
SELECT o.id AS order_id, o.order_status, s.shipment_status
FROM orders o
LEFT JOIN shipments s ON s.order_id = o.id
WHERE (o.order_status = 'COMPLETED' AND (s.id IS NULL OR s.shipment_status <> 'DELIVERED'))
   OR (s.shipment_status = 'DELIVERED' AND o.order_status <> 'COMPLETED');

-- O3: orders that are not in fulfilment have no live shipment
--     (CANCELLED orders may only own a CANCELLED or RETURNED_TO_SENDER shipment)
SELECT o.id AS order_id, o.order_status, s.shipment_status
FROM orders o
JOIN shipments s ON s.order_id = o.id
WHERE o.order_status IN ('CREATING','PENDING_PAYMENT','EXPIRED','FAILED')
   OR (o.order_status = 'CANCELLED' AND s.shipment_status NOT IN ('CANCELLED','RETURNED_TO_SENDER'));

-- O4: payment_status agrees with the payment attempts
SELECT o.id AS order_id, o.payment_status, o.payment_method
FROM orders o
WHERE (o.payment_status = 'PAID' AND NOT EXISTS
          (SELECT 1 FROM payment_attempts a WHERE a.order_id = o.id AND a.status = 'SUCCEEDED'))
   OR (o.payment_status = 'AWAITING_COLLECTION' AND NOT EXISTS
          (SELECT 1 FROM payment_attempts a WHERE a.order_id = o.id AND a.method = 'COD' AND a.status = 'INITIATED'))
   OR (o.payment_status = 'AWAITING_PAYMENT' AND EXISTS
          (SELECT 1 FROM payment_attempts a WHERE a.order_id = o.id AND a.status = 'SUCCEEDED'))
   OR (o.payment_status = 'VOIDED' AND EXISTS
          (SELECT 1 FROM payment_attempts a WHERE a.order_id = o.id AND a.status IN ('INITIATED','SUCCEEDED')));

-- O5: refunds agree with payment_status and never exceed the amount paid
SELECT o.id AS order_id, o.payment_status
FROM orders o
WHERE (o.payment_status = 'REFUNDED' AND NOT EXISTS
          (SELECT 1 FROM refunds r WHERE r.order_id = o.id AND r.refund_status = 'SUCCEEDED'))
   OR (o.payment_status = 'REFUND_PENDING' AND NOT EXISTS
          (SELECT 1 FROM refunds r WHERE r.order_id = o.id AND r.refund_status IN ('PENDING','FAILED')))
   OR (o.payment_status NOT IN ('REFUNDED','REFUND_PENDING') AND EXISTS
          (SELECT 1 FROM refunds r WHERE r.order_id = o.id AND r.refund_status = 'SUCCEEDED'))
   OR EXISTS (SELECT 1
              FROM refunds r JOIN payment_attempts a ON a.id = r.payment_attempt_id
              WHERE r.order_id = o.id AND r.refund_status <> 'FAILED'
              GROUP BY r.payment_attempt_id, a.amount
              HAVING SUM(r.amount) > a.amount);
```

Kiểm tra chéo `order_db` ↔ `inventory_db` (đơn `CANCELLED`/`EXPIRED` không còn reservation `HELD`/`CONFIRMED`) không thể viết bằng một truy vấn vì hai database tách biệt; thực hiện bằng bài test T50 (harness lấy danh sách đơn từ Order rồi hỏi Inventory).

## 7. Quy tắc database không thể cưỡng chế (cài trong service)

| Quy tắc | Nơi thực hiện |
|---|---|
| `flash_sale_items.sale_price` thấp hơn giá hiện tại của biến thể; biến thể tồn tại và `ACTIVE` | Flash Sale Service (xác minh với Product Service) |
| `orders.subtotal = SUM(order_items.line_total)` | Order Service (assert trước khi commit) |
| Tổng allocation của một item chiến dịch ≤ `planned_qty` | Inventory Service (MVP: một allocation = toàn bộ `planned_qty`) |
| Dòng stock chỉ tồn tại cho biến thể có thật | Admin API của Inventory xác minh với Product Service |
| Giới hạn số lượng trong giỏ và số dòng tối đa | Order Service |
| Dòng Flash Sale: giá thực thu không cao hơn giá niêm yết hiện tại | Order Service (DB chỉ chặn `list_price < unit_price`) |
| Địa chỉ mới phải có tỉnh/thành và phường/xã | Order Service (validation API) |
| Điều chỉnh kho không làm âm kho thường; idempotent theo `adjustmentId` | Inventory Service (cập nhật có điều kiện + khóa UNIQUE) |
| Đồ thị chuyển trạng thái của `order_status`, `payment_status`, `shipment_status`, `return_status` (DB chỉ chặn giá trị sai và cặp order×payment sai, không chặn đi lùi hay nhảy cóc) | Order Service: enum + bảng chuyển + compare-and-set `UPDATE ... WHERE <trạng thái cũ>` |
| `order_status` và `payment_status` luôn đổi trong **cùng một** câu UPDATE | Order Service (một lần flush entity) |
| Cửa sổ hủy: chỉ khi shipment chưa vượt `PACKING` | Order Service (CAS trên `shipments` trong giao dịch hủy) |
| Tổng `refunds` chưa `FAILED` ≤ số tiền của attempt gốc | Order Service kiểm tra trước khi tạo; O5 giám sát |
| Mỗi đơn có shipment khi `CONFIRMED`, không có khi chưa vào xử lý | Order Service; O1–O3 giám sát |
| Lưu giữ dữ liệu: xóa outbox `PUBLISHED` và inbox cũ (ví dụ sau 7 ngày) | Job dọn dẹp định kỳ của từng service |

## 8. Những gì đã được kiểm chứng

`schema.sql` v2.1 đã được nạp vào MySQL 8.0 (32 bảng, 0 FK liên database, chạy lại được) và **36 kiểm thử hành vi đạt**, gồm: từ chối biến thể free-size trùng; từ chối ảnh gắn với biến thể của sản phẩm khác; từ chối giỏ `ACTIVE` thứ hai nhưng chấp nhận giỏ mới sau `CONVERTED`; từ chối vị trí online mặc định thứ hai; từ chối allocation `ACTIVE` thứ hai cho cùng biến thể+vị trí; từ chối allocation đóng còn available; từ chối allocation/vị trí flash không khớp; từ chối reservation `(order, variant)` trùng; từ chối delta movement không nhất quán; từ chối sai `grand_total` / `line_total`.

Bài smoke test đồng thời cho mục 5.3 với thứ tự khóa ở mục 5.1 (150 yêu cầu đồng thời, 60 người dùng, 20 suất, giới hạn 2 mỗi người) cho ra đúng 20 reservation, 130 `SOLD_OUT`, không âm kho, không deadlock, và cả bốn truy vấn đối soát trả 0 dòng. Một bucket bị cố ý làm sai đã bị R2 phát hiện. Hãy chạy lại các kiểm tra này trên đúng phiên bản MySQL và driver bạn dùng.

### Migration V3 (ngưỡng sắp hết, nhật ký kho có người thực hiện, giá niêm yết)

Cùng bộ `tests/db/test_order_lifecycle_db.py`, nay **131/131 đạt** (chạy V1 → V2 → V3): dòng đơn ghi trước V3 được gán `list_price = unit_price`; movement cũ không có tham chiếu được gán mã duy nhất; điều chỉnh cũ được đánh dấu `UNKNOWN_BEFORE_V3`; trạng thái công khai đúng quanh ngưỡng; từ chối ngưỡng âm, điều chỉnh do `SYSTEM`, điều chỉnh thiếu hoặc rỗng lý do, thiếu người thực hiện, thiếu tham chiếu, trùng mã điều chỉnh, dòng đơn thiếu `list_price` hoặc `list_price < unit_price`; giao dịch điều chỉnh đồng thời (mục 5.9); R1–R4 vẫn sạch.

### Migration V2 (đơn hàng, vận chuyển, hoàn tiền, restock)

Bộ `tests/db/test_order_lifecycle_db.py` chạy trên MySQL 8.0.46 (102 kiểm tra của phần V2), gồm:

- Nâng cấp V1 → V2 với 21 tổ hợp trạng thái cũ: ánh xạ đúng, `updated_at` được giữ, mọi CHECK mới thỏa.
- Từ chối các cặp `order_status × payment_status` sai, COD với `AWAITING_PAYMENT`, đơn hủy/hoàn tất thiếu mốc thời gian, giá trị trạng thái cũ (`PAID`, `UNPAID`); cập nhật từng cột riêng lẻ bị DB từ chối, cập nhật cả hai trong một câu được chấp nhận.
- `payment_attempts` nhận `COD`/`VOIDED`; `shipments` (mốc thời gian theo trạng thái, một vận đơn mỗi đơn, mã vận đơn duy nhất, tối đa 3 lượt giao); `order_status_history` (thứ tự `seq`); `return_requests` (một yêu cầu mở mỗi đơn); `refunds` (liên kết RETURN, số tiền, idempotency).
- Hủy đơn đua với đóng gói, **200 lần**: mỗi lần đúng một bên thắng (170 đóng gói thắng, 30 hủy thắng) và trạng thái cuối nhất quán.
- Giao dịch trả hàng về kho (thường và flash): kho trở về đúng, hàng flash về kho thường, hạn mức mua được hoàn, gọi lặp là vô hại, **10 sự kiện hủy trùng song song chỉ trả hàng một lần**, xác nhận đua với hủy luôn hội tụ; R1–R4 sạch sau tất cả.
- O1–O5 trả 0 dòng trên 8 đơn đủ các trạng thái vòng đời và bắt được từng loại dữ liệu sai (đơn thiếu vận đơn, vận đơn sai trạng thái, thanh toán không khớp attempt, hoàn tiền thiếu hoặc vượt số đã thu).

Mỗi migration cũng được chạy bằng đúng tài khoản của service (chế độ tài khoản `split`: tài khoản migration có DDL, tài khoản runtime chỉ có SELECT/INSERT/UPDATE/DELETE và vẫn dùng được `SELECT ... FOR UPDATE SKIP LOCKED`; tài khoản runtime bị từ chối ALTER/DROP/CREATE và truy cập database khác).

**Chưa kiểm chứng:** luồng qua API (chưa có mã service), hành vi RabbitMQ thực tế, MySQL phiên bản khác 8.0.x. Migration của MySQL không có giao dịch DDL: nếu một migration hỏng giữa chừng phải khôi phục từ bản sao lưu hoặc tạo lại database phát triển rồi chạy lại.

## 9. Ghi chú phạm vi

- VND là tiền tệ thanh toán duy nhất trong MVP. Nếu tái hiện bộ chọn tiền tệ, hãy ghi rõ chỉ để hiển thị.
- Trang chính sách/FAQ/blog tĩnh làm ở frontend; bản phát hành đầu không cần cơ sở dữ liệu CMS/blog.
- Đổi trả/hoàn tiền: trong MVP chỉ có **khung** (bảng `return_requests`, `refunds`, trạng thái, điểm mở rộng); hoàn tiền khi **hủy đơn** thì đã triển khai. Giao diện và xử lý chi tiết đổi trả để sau; trang chính sách tĩnh vẫn cần có.
- Đây là thiết kế khởi đầu. Hãy sinh Flyway migration riêng cho từng service; không dùng chung thư mục migration hay tài khoản DB giữa các service.

## 10. Sổ phiên bản lược đồ

| Service | Migration | Nội dung |
|---|---|---|
| auth, product, flash-sale | `V1` | Baseline = `schema.sql` v2.1 (không đổi) |
| inventory | `V1` | Baseline v2.1 |
| inventory | `V2__reservation_restock.sql` | Reservation `RESTOCKED` + `restocked_at`; movement `RESTOCK` |
| order | `V1` | Baseline v2.1 |
| inventory | `V3__low_stock_threshold_and_movement_actor.sql` | `low_stock_threshold`; `actor_type`, `actor_id`, `note` trong nhật ký kho; `reference_id` bắt buộc; CHECK điều chỉnh có admin và lý do |
| order | `V2__order_fulfillment_shipment_payment_returns.sql` | Tách `order_status`/`payment_status`, COD + `VOIDED` cho attempt, `shipments`, `order_status_history`, `return_requests`, `refunds` |
| order | `V3__order_item_list_price.sql` | `order_items.list_price` (≥ `unit_price`) |
| auth | `V2__seed_roles.sql` | Hai vai trò `ROLE_USER`, `ROLE_ADMIN` (id cố định). Tài khoản admin không nằm trong migration: auth-service tạo lúc khởi động từ `AUTH_ADMIN_EMAIL` / `AUTH_ADMIN_PASSWORD` |

`docs/database/schema-reference.sql` là bản chụp **V1 baseline đóng băng** để đối chiếu; không cập nhật khi có migration mới. Quy ước: không sửa migration đã chạy; thay đổi mới thêm `V4__…`.
