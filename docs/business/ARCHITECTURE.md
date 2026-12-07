# Kiến trúc hệ thống — Website thời trang & Flash Sale

**Phiên bản:** 3.0 (cập nhật 05/12/2026)  
**Loại dự án:** Đồ án cuối môn *Chuyên đề Lập trình Web 2* · 2 thành viên · 12 tuần  
**Tham chiếu giao diện/luồng mua sắm:** https://theciu.vn/  
**Công nghệ:** Java 21, Spring Boot 3.x, Spring Cloud (Gateway, OpenFeign, LoadBalancer, Netflix Eureka), Spring Security (JWT), Spring Data JPA, Resilience4j, MySQL 8, Redis, RabbitMQ, React + Vite + TypeScript + Tailwind, Docker Compose

> Đây là dự án học thuật tự triển khai, lấy cảm hứng từ luồng mua sắm công khai của website tham chiếu. Không dùng lại mã nguồn, dữ liệu khách hàng, logo, ảnh sản phẩm hay nhận diện thương hiệu của họ nếu chưa được phép. Dùng ảnh/dữ liệu demo tự tạo và ghi rõ đây là bản mô phỏng phục vụ học tập.

> Tài liệu mô tả thiết kế **hiện hành**. Lịch sử thay đổi và lý do: `CHANGELOG.md`. Phạm vi chi tiết theo nghiệp vụ: `DANH_MUC_NGHIEP_VU.md`. Đối chiếu ERD tham khảo: `DOI_CHIEU_ERD.md`. Danh mục API: `docs/api/API_CATALOG.md`. Vòng đời đơn hàng: `ORDER_LIFECYCLE.md`.

## 1. Tầm nhìn và phạm vi

Xây dựng website thương mại điện tử thời trang nữ có biến thể sản phẩm (màu/size), hiển thị tồn kho theo cửa hàng, giỏ hàng/thanh toán, đơn hàng của khách và **Flash Sale** là phần trình diễn chính về hệ thống phân tán.

### 1.1 Chức năng tham chiếu cần tái hiện

- Trang chủ: Hàng mới, Bán chạy, Đang giảm giá, sản phẩm nổi bật.
- Danh mục và danh sách sản phẩm: Áo, Áo khoác, Bộ, Chân váy, Đầm, Phụ kiện, Quần…
- Chi tiết sản phẩm: thư viện ảnh, chọn màu, chọn size, hướng dẫn chọn size, thuộc tính chất liệu/form dáng, tình trạng còn hàng, yêu thích, thêm vào giỏ, mua ngay.
- Giỏ hàng và thanh toán: thông tin người nhận/địa chỉ, phương thức vận chuyển và thanh toán.
- Tài khoản khách hàng, lịch sử và chi tiết đơn hàng.
- Quản trị: sản phẩm, biến thể, tồn kho, chiến dịch, đơn hàng.
- Trang tĩnh: Giới thiệu, FAQ, chính sách vận chuyển/thanh toán/đổi trả, danh sách cửa hàng.

### 1.2 Flash Sale là chức năng bổ sung của nhóm

Website tham chiếu không được giả định là có Flash Sale. Chức năng này phải thể hiện được: chiến dịch theo thời gian, hạn mức theo SKU, giới hạn mua theo người dùng, giữ chỗ có hết hạn, idempotency và an toàn khi mua đồng thời.

### 1.3 Phạm vi cho 2 người / 12 tuần

**Bắt buộc (MVP)**
- Đăng ký/đăng nhập, JWT, phân quyền USER/ADMIN; xem/sửa hồ sơ, đổi mật khẩu; admin khóa/mở khóa tài khoản.
- Danh mục, sản phẩm, ảnh, thuộc tính, biến thể; mỗi biến thể có SKU và tồn kho riêng.
- Danh sách sản phẩm, tìm kiếm/lọc/sắp xếp cơ bản, chi tiết sản phẩm.
- Giỏ hàng, địa chỉ, thanh toán COD và chuyển khoản/thanh toán online giả lập (COD có payment attempt, chờ thu tiền rồi thu khi giao).
- Đóng gói, giao hàng và theo dõi đơn hàng bằng dữ liệu giả lập: admin cập nhật trạng thái trên trang quản trị **và** job giả lập hãng vận chuyển; có lịch sử thay đổi trạng thái và kiểm tra chuyển trạng thái hợp lệ.
- Hủy đơn khi chưa đóng gói xong, kèm trả hàng về kho và cập nhật thanh toán/hoàn tiền (giả lập).
- Lịch sử đơn hàng và quản trị đơn.
- Tồn kho: 1 kho online (giao dịch thật) và 2 cửa hàng demo (chỉ hiển thị); trạng thái công khai theo ngưỡng sắp hết; điều chỉnh kho thủ công có người thực hiện và lý do; nhật ký kho cho admin.
- Flash Sale: quản lý chiến dịch, giữ chỗ theo SKU.
- **Eureka Server + API Gateway, OpenFeign, RabbitMQ, Redis (cache + rate limit), Logging & Error Handling, Docker Compose.**
- Test đồng thời và báo cáo tải chứng minh không bán vượt tồn trong các kịch bản đã kiểm thử.

**Nên có (làm nếu kịp trong 12 tuần)**
- Yêu thích (wishlist), bảng tồn kho theo cửa hàng, bộ sưu tập trang chủ.
- Gợi ý sản phẩm liên quan (endpoint trong Product Service, không tách service riêng).
- Size guide và trang chính sách/blog tĩnh.
- Prometheus/Grafana; triển khai lên cloud.

**Phase 2 (sau khi MVP nghiệm thu)**
- Mã giảm giá (module `coupon` trong Order Service), đánh giá sản phẩm, lịch sử giá.
- Báo cáo thống kê (doanh thu, đơn theo trạng thái, sản phẩm bán chạy, hiệu quả Flash Sale).
- Xác minh email, quên mật khẩu, ảnh đại diện; giỏ khách vãng lai.
- Đổi trả đầy đủ (duyệt, nhận hàng, nhập kho, theo dòng, kênh hoàn tiền); điểm quét hành trình vận chuyển.
- Thông báo trong ứng dụng; nhật ký thao tác admin theo từng service.

**Không triển khai**
- Cổng thanh toán thật, tích hợp vận chuyển thật, tính phí ship theo hãng hoặc theo cân.
- POS/ERP kho, nhà cung cấp và đơn nhập, lô hàng và giá vốn FIFO, marketplace nhiều người bán, chương trình khách hàng thân thiết.
- Thương hiệu, sản phẩm thuộc nhiều danh mục, thuộc tính biến thể dạng EAV (đã chốt màu – size là cột).
- Quy đổi ngoại tệ thật (VND là tiền tệ giao dịch duy nhất; bộ chọn tiền tệ chỉ để hiển thị); thuế tách riêng (giá đã gồm VAT).
- Công cụ tìm kiếm/gợi ý nâng cao, chat, livestream, Kubernetes, đa vùng.
- Hủy đơn sau khi đã đóng gói theo luồng thường (đi qua luồng đổi trả/hoàn tiền).
- Database chung hoặc bảng audit tập trung cho mọi service (ERD tham khảo vẽ một database chung; dự án giữ database riêng theo service).

## 2. Nguyên tắc kiến trúc

1. Chỉ 5 service nghiệp vụ; không tách service cho từng tính năng nhỏ.
2. Mỗi service sở hữu database riêng. Môi trường học tập có thể chạy 5 database trên một MySQL server.
3. Không có khóa ngoại liên service, không dùng chung repository, không đọc trực tiếp database của service khác.
4. Product Service sở hữu danh tính sản phẩm/biến thể; Inventory Service sở hữu tồn kho; Flash Sale Service sở hữu luật chiến dịch; Order Service sở hữu giỏ hàng và đơn hàng.
5. Mỗi dòng đơn hàng lưu **snapshot bất biến** của sản phẩm/biến thể/giá.
6. Giao dịch MySQL và câu lệnh cập nhật có điều kiện là ranh giới cuối cùng bảo đảm đúng tồn kho. Redis không bao giờ là sổ cái tồn kho.
7. RabbitMQ giao tin **at-least-once**, nên mọi consumer phải idempotent.
8. Ghi liên service phải idempotent: reservation theo `(orderId, variantId)`, đơn hàng theo `(userId, Idempotency-Key)` kèm hash nội dung.
9. API nội bộ không bao giờ công khai (mục 9).
10. Ưu tiên luồng rõ ràng, kiểm thử được hơn hạ tầng phức tạp sớm. Khi chậm tiến độ, cắt phạm vi theo mục 15.3 — **không** cắt các thành phần lõi của thiết kế và **không** nới lỏng bất biến tồn kho.

## 3. Bối cảnh hệ thống và sơ đồ container

```mermaid
flowchart TB
    C[Khách hàng và Admin - Trình duyệt] --> FE[React + Vite + Tailwind]
    FE --> GW[API Gateway - Spring Cloud Gateway]

    subgraph SV[Các service nghiệp vụ - mỗi service chạy 1 đến n instance]
        AUTH[Auth Service]
        PROD[Product Service]
        ORD[Order Service]
        FS[Flash Sale Service]
        INV[Inventory Service]
    end

    EU[Eureka Server]
    SV -. đăng ký và gửi heartbeat .-> EU
    GW -. lấy danh sách instance .-> EU

    GW --> AUTH
    GW --> PROD
    GW --> ORD
    GW --> FS
    GW -->|chỉ API tồn kho công khai| INV

    ORD -->|Feign + service token| PROD
    ORD -->|Feign + service token| INV
    ORD -->|Feign + service token| FS
    FS -->|Feign + service token| INV

    AUTH --> ADB[(auth_db)]
    PROD --> PDB[(product_db)]
    ORD --> ODB[(order_db)]
    FS --> FDB[(flashsale_db)]
    INV --> IDB[(inventory_db)]

    GW <--> R[(Redis)]
    PROD <--> R
    FS <--> R
    ORD --> MQ[(RabbitMQ)]
    INV --> MQ
    MQ --> INV
    MQ --> ORD
    MQ --> W[Notification worker]
```

### Hạ tầng

| Thành phần | Trách nhiệm | Ràng buộc |
|---|---|---|
| **Eureka Server** | Đăng ký và tra cứu service; cho phép chạy nhiều instance | Mọi service đăng ký bằng tên (`inventory-service`…); Gateway và Feign gọi theo tên. Bảng điều khiển Eureka bảo vệ bằng basic auth, chỉ mở cho demo. |
| **API Gateway** | Điểm vào công khai, định tuyến `lb://<tên-service>`, CORS, kiểm tra JWT, **rate limiting**, gắn `X-Correlation-Id` | Chỉ định tuyến `/api/**`, **không** định tuyến `/internal/**`. |
| Cân bằng tải | Chia tải giữa các instance | Spring Cloud LoadBalancer (round-robin) ở Gateway và Feign. |
| MySQL 8 | Trạng thái nghiệp vụ bền vững | 5 database; chỉ có FK cục bộ; `default-time-zone='+00:00'`. |
| **Redis (NoSQL)** | Cache sản phẩm/chiến dịch, bộ đếm rate limit, bộ lọc admission Flash Sale (tùy chọn) | Có TTL và cơ chế xóa cache rõ ràng; không phải sổ cái tồn kho (mục 10). |
| RabbitMQ | Sự kiện miền và consumer bất đồng bộ | Exchange/queue bền vững, publisher confirm, retry có backoff, DLQ, ack thủ công. |
| Docker Compose | Môi trường tích hợp/demo | Một lệnh khởi động cả hệ thống; healthcheck; có thể `--scale` service. |

### Ghi chú về công nghệ đã chốt

- **API Gateway:** Spring Cloud Gateway; **cân bằng tải phía client:** Spring Cloud LoadBalancer (Eureka chỉ lo đăng ký/tra cứu, không tự cân bằng tải).
- **Xác thực:** JWT stateless, không dùng session phía server.
- **Redis:** dùng Lettuce (mặc định của Spring Data Redis); có thể đổi client bằng cấu hình nếu cần.
- **Message broker:** RabbitMQ (đề cho phép Kafka hoặc RabbitMQ).

## 4. Ranh giới service nghiệp vụ

| Service | Database | Trách nhiệm chính | Không sở hữu |
|---|---|---|---|
| Auth Service | `auth_db` | Người dùng, mật khẩu băm, vai trò, xoay vòng refresh token | Hồ sơ, đơn hàng |
| Product Service | `product_db` | Danh mục, sản phẩm, biến thể/SKU, ảnh, thuộc tính, bộ sưu tập | Tồn kho, giữ chỗ |
| Inventory Service | `inventory_db` | Kho/cửa hàng, tồn kho theo biến thể, allocation Flash Sale, reservation (giữ, xác nhận, giải phóng, **trả hàng về kho**), lịch sử biến động, worker hết hạn | Mô tả/giá sản phẩm, lịch chiến dịch |
| Order Service | `order_db` | Giỏ hàng, wishlist, địa chỉ, checkout, đơn hàng (`order_status`), thanh toán (`payment_status`, COD, hoàn tiền), đóng gói, vận chuyển giả lập (`shipment_status`), hủy đơn, khung đổi trả, lịch sử trạng thái, saga, outbox/inbox | Cập nhật tồn kho, luật chiến dịch |
| Flash Sale Service | `flashsale_db` | Lịch và trạng thái chiến dịch, SKU trong chiến dịch, giá sale, chính sách theo người dùng, bắt tay allocation | Tồn kho vật lý, reservation |

Notification là worker/module nghe RabbitMQ, không phải service nghiệp vụ thứ sáu.

### Quy tắc ranh giới

- **Sản phẩm** là mẫu hiển thị trên trang; **biến thể** là SKU bán được (màu + size). Giỏ hàng và đơn hàng tham chiếu `variantId`.
- Tồn kho tính theo `(variantId, locationId)`. Checkout online giữ chỗ tại kho có cờ `is_online_default`.
- Flash Sale theo SKU; giao diện gom theo sản phẩm cha.
- Order Service lưu snapshot tên, SKU, màu/size, ảnh và giá. Tồn kho cửa hàng trên trang sản phẩm chỉ để tham khảo.
- **Ba trạng thái tách biệt:** `order_status` (module `order`), `payment_status` (module `payment`), `shipment_status` (module `fulfillment` + `shipment`). Mỗi trạng thái chỉ do module sở hữu thay đổi; module khác yêu cầu qua interface tầng `application`.
- **Dữ liệu Flash Sale:** Flash Sale tách ở mức **code/feature**, chưa tách hoàn toàn ở mức database. `flash_sale_allocations`, `flash_sale_user_limits`, `flash_available_qty` thuộc **Inventory** (chỉ Inventory ghi); `flash_sale_campaigns/items` thuộc Flash Sale. Bảng quyền ghi và lý do: `DATABASE_DESIGN.md` mục 3.6. Package `allocationcoordinator` (Flash Sale) **điều phối**, `flashsale/allocation` (Inventory) **thực thi**.

## 5. Luồng nghiệp vụ chính

### 5.1 Xem sản phẩm và chọn biến thể

```mermaid
sequenceDiagram
    actor KH as Khách hàng
    participant FE as React
    participant GW as Gateway
    participant P as Product Service
    participant I as Inventory Service
    KH->>FE: Mở trang chi tiết sản phẩm
    FE->>GW: GET /api/v1/products/{slug}
    GW->>P: Chuyển tiếp - có cache Redis
    P-->>FE: Sản phẩm, ảnh, thuộc tính, biến thể
    FE->>GW: GET /api/v1/inventory/availability
    GW->>I: Đọc tồn kho theo vị trí
    I-->>FE: Trạng thái thô theo vị trí - IN_STOCK, LOW_STOCK, OUT_OF_STOCK
    KH->>FE: Chọn màu và size
    FE->>FE: Xác định variantId và SKU
```

API tồn kho công khai chỉ trả **trạng thái thô**, không trả số lượng chính xác để tránh bị cào dữ liệu: `OUT_OF_STOCK` khi tồn kho thường bằng 0, `LOW_STOCK` khi không vượt ngưỡng sắp hết (`low_stock_threshold` của dòng tồn kho, hoặc mặc định `fashion.inventory.low-stock-default`), còn lại `IN_STOCK`. Suất Flash Sale hiển thị riêng trên trang chiến dịch. Số lượng chính xác chỉ dành cho admin. Nếu Inventory không phản hồi, trang sản phẩm vẫn hiển thị và ẩn phần tồn kho (fallback của circuit breaker).

### 5.2 Checkout thường

Quy tắc: **dòng order và dòng saga phải tồn tại trước mọi lời gọi từ xa**, và `orderId` do Order Service tự sinh để làm khóa reservation.

```mermaid
sequenceDiagram
    actor KH as Khách hàng
    participant O as Order Service
    participant DB as order_db
    participant P as Product Service
    participant I as Inventory Service
    KH->>O: POST /api/v1/orders kèm Idempotency-Key
    O->>DB: Tra cứu user và key - cùng hash thì trả kết quả cũ, khác hash thì 422
    O->>DB: TX1 - tạo order CREATING và saga STARTED
    O->>P: POST /internal/v1/variants/batch-get cho tất cả dòng
    P-->>O: Snapshot biến thể, giá, ảnh hoặc INVALID_VARIANT
    O->>I: POST /internal/v1/reservations/batch gồm orderId và các dòng
    I-->>O: Giữ chỗ tất cả dòng - nguyên tử - hoặc 409 kèm biến thể lỗi
    alt Giữ chỗ thành công
        O->>DB: TX2 - tạo items, tổng tiền, trạng thái, outbox, saga COMPLETED
        O-->>KH: 201 PENDING_PAYMENT hoặc CONFIRMED
    else Bị từ chối
        O->>DB: order FAILED kèm lý do, saga FAILED
        O-->>KH: 409 hoặc 422
    end
```

- Giữ chỗ theo lô là **tất cả hoặc không gì cả** trong một giao dịch Inventory, nên đơn nhiều dòng lỗi một phần không cần bù trừ.
- Nếu TX2 lỗi sau khi giữ chỗ thành công, saga chuyển `COMPENSATING`; job phục hồi (quét `(status, next_retry_at)`) gọi **trả hàng về kho** theo lô (idempotent; `HELD → RELEASED`, `CONFIRMED → RESTOCKED`) đến khi thành công rồi đặt order `FAILED`.
- Chỉ retry lời gọi idempotent (tất cả đều idempotent nhờ `(orderId, variantId)`). Đặt timeout Feign rõ ràng và circuit breaker Resilience4j.

### 5.3 Checkout Flash Sale

```mermaid
sequenceDiagram
    actor KH as Khách hàng
    participant GW as Gateway
    participant O as Order Service
    participant F as Flash Sale Service
    participant I as Inventory Service
    KH->>GW: POST /api/v1/orders/flash-sale
    GW->>GW: Kiểm tra JWT và rate limit - tùy chọn admission Redis
    GW->>O: Chuyển tiếp
    O->>O: TX1 order CREATING và saga
    O->>F: GET /internal/v1/flash-sales/items/{itemId}/validate
    F-->>O: Snapshot giá, khung giờ, giới hạn hoặc CAMPAIGN_NOT_ACTIVE
    O->>I: POST /internal/v1/reservations/batch loại FLASH_SALE
    I->>I: TX - khóa allocation, user limit, stock rồi cập nhật có điều kiện
    I-->>O: Đã giữ chỗ, SOLD_OUT hoặc PURCHASE_LIMIT_REACHED
    alt Đã giữ chỗ
        O->>O: TX2 items, tổng tiền, outbox, trạng thái
        O-->>KH: 201
    else Bị từ chối
        O-->>KH: 409 SOLD_OUT hoặc PURCHASE_LIMIT_REACHED
    end
```

### 5.4 Thanh toán, xác nhận, COD và hết hạn

Chi tiết trạng thái, bảng chuyển và luồng: **`ORDER_LIFECYCLE.md`**. Tóm tắt:

Xác nhận là lời gọi **đồng bộ, idempotent** từ Order sang Inventory để Order luôn biết kết quả. Sự kiện `order.confirmed` được phát thêm như lưới an toàn. Không gọi từ xa khi đang giữ khóa dòng; dùng cập nhật có điều kiện (compare-and-set) rồi bù trừ nếu thua.

1. **Thanh toán online/chuyển khoản (giả lập):** khách gọi `POST /orders/{id}/payments` để tạo attempt và nhận đường dẫn **cổng thanh toán giả lập**; tại đó khách chọn thành công hoặc thất bại, cổng giả lập ký HMAC và gửi callback (lối tắt `mock-payment` **chỉ bật ở dev**). Khi callback thành công, Payment gọi Inventory **xác nhận theo lô cho cả đơn** (`/internal/v1/orders/{orderId}/reservations/confirm`, tất cả hoặc không), rồi cập nhật có điều kiện đơn `PENDING_PAYMENT → CONFIRMED` và `AWAITING_PAYMENT → PAID` trong **một** câu UPDATE; tạo shipment `PENDING`; outbox `order.paid` + `order.confirmed`.
   - `RESERVATION_EXPIRED` → attempt `FAILED`, đơn `EXPIRED` + `VOIDED`; tuyệt đối không đặt `PAID`.
2. **COD:** reservation được xác nhận **ngay khi đặt hàng** (cùng API xác nhận theo lô). Trong TX2 đơn thành `CONFIRMED` với `payment_status = AWAITING_COLLECTION`, tạo attempt COD `INITIATED` (chờ thu tiền), tạo shipment `PENDING`. Nhờ vậy đơn COD không bao giờ bị worker hết hạn lấy lại hàng. Khi giao thành công (`DELIVERED`) thì attempt `SUCCEEDED`, `payment_status → PAID`, đơn `COMPLETED` trong cùng một giao dịch.
3. **Hết hạn:** worker của Inventory release các reservation `HELD` đã quá `expires_at` (khoảng 30 giây/lần; `SELECT ... FOR UPDATE SKIP LOCKED`, mỗi reservation một giao dịch) và phát `inventory.reservation-expired`. Order nghe sự kiện và chuyển đơn `PENDING_PAYMENT` sang `EXPIRED` (`payment_status → VOIDED`).
4. **Một nguồn sự thật cho hết hạn:** `reservations.expires_at` bên Inventory. `orders.payment_due_at` chỉ là gợi ý cho giao diện.

TTL gợi ý (cấu hình được): 15 phút cho giữ chỗ Flash Sale, 30 phút cho giữ chỗ thanh toán online thường.

### 5.5 Vòng đời chiến dịch Flash Sale

```mermaid
sequenceDiagram
    actor AD as Admin
    participant F as Flash Sale Service
    participant I as Inventory Service
    AD->>F: Tạo chiến dịch DRAFT và các item
    AD->>F: POST /admin/flash-sales/{id}/publish
    loop Mỗi item
        F->>I: POST /internal/v1/flash-allocations gồm itemId, variantId, qty
        I->>I: TX khóa stock, chuyển từ regular sang flash, tạo allocation
        I-->>F: ALLOCATED hoặc INSUFFICIENT_STOCK hoặc ALLOCATION_SLOT_TAKEN
    end
    F->>F: Tất cả item ALLOCATED nên chiến dịch SCHEDULED
    Note over F: Scheduler - SCHEDULED sang ACTIVE lúc starts_at, sang ENDED lúc ends_at
    F->>I: POST /internal/v1/flash-allocations/{itemId}/close khi kết thúc hoặc hủy
    I->>I: TX số flash chưa giữ chỗ trả về kho thường
```

- Allocation idempotent theo `campaignItemId`. Item lỗi đặt `allocation_status = FAILED` kèm lý do; thử lại thủ công hoặc bằng scheduler.
- Một biến thể tại một kho chỉ có **một** allocation `ACTIVE`; chiến dịch chồng lấn trên cùng SKU sẽ publish lỗi `ALLOCATION_SLOT_TAKEN`.
- `planned_qty`, `max_qty_per_user`, `sale_price` của item **bất biến** sau khi chiến dịch rời `DRAFT` (muốn đổi thì đóng và tạo mới), để bản sao hạn mức ở Inventory không lệch. Order **bắt buộc** gọi `validate` trước mọi giữ chỗ `FLASH_SALE` vì allocation `ACTIVE` ngay khi publish, trước `starts_at`.
- Khi đóng chỉ trả phần chưa giữ chỗ. Các hold còn lại vẫn hợp lệ đến khi confirm/hết hạn; nếu release sau khi đóng thì quay về kho **thường**.

### 5.6 Đóng gói, giao hàng và theo dõi

Chi tiết: `ORDER_LIFECYCLE.md` mục 4.3 và 6.3. Vận đơn (`shipments`) được tạo cùng giao dịch khi đơn thành `CONFIRMED` và đi theo `PENDING → PACKING → PACKED → SHIPPED → IN_TRANSIT → OUT_FOR_DELIVERY → DELIVERED` (nhánh `DELIVERY_FAILED` tối đa 3 lượt rồi `RETURNED_TO_SENDER`; nhánh `CANCELLED` chỉ khi đơn bị hủy trước `PACKED`).

- **Admin** chuyển trạng thái bằng `POST /api/v1/admin/shipments/{id}/transitions` kèm `expectedStatus`. **Job giả lập hãng vận chuyển** (`fashion.shipment.simulator.enabled`) đẩy các bước sau `SHIPPED` bằng **cùng** điểm kiểm tra, với `actor = CARRIER_SIMULATOR`.
- Mọi chuyển đi qua bảng chuyển hợp lệ + `UPDATE ... WHERE <trạng thái cũ>`; sai bảng → `409 INVALID_STATE_TRANSITION`, thua đua → `409 STATE_CONFLICT`. Mỗi lần đổi ghi **một** dòng `order_status_history` trong cùng giao dịch; khách xem dòng thời gian tại `GET /orders/{id}/tracking`.
- `DELIVERED` kích hoạt, trong cùng giao dịch, thu COD (`payment_status → PAID`) và hoàn tất đơn (`COMPLETED`).

### 5.7 Hủy đơn

Chi tiết: `ORDER_LIFECYCLE.md` mục 6.4–6.5.

- **Cửa sổ hủy:** đơn `PENDING_PAYMENT`/`CONFIRMED` **và** shipment chưa vượt `PACKING`. Từ `PACKED` trở đi: `409 ORDER_NOT_CANCELLABLE` (cả khách và admin); xử lý sau đó đi qua luồng đổi trả/hoàn tiền.
- Giao dịch hủy nằm trọn trong Order DB: khóa dòng đơn, CAS shipment sang `CANCELLED`, cập nhật đơn và `payment_status` trong một câu UPDATE (`VOIDED` nếu chưa thu tiền; `REFUND_PENDING` rồi `REFUNDED` nếu đã thu), attempt `VOIDED`/`REFUNDED`, history, outbox `order.cancelled`.
- Inventory nhận `order.cancelled` và **giải phóng** (`HELD → RELEASED`) hoặc **trả hàng về kho** (`CONFIRMED → RESTOCKED`) theo trạng thái reservation; idempotent. Đơn và thanh toán đổi nguyên tử, kho nhất quán sau vài giây (eventual consistency có chủ đích).
- Hàng bị trả về người gửi (`RETURNED_TO_SENDER`) tự động hủy đơn (`cancelled_by = SYSTEM`, `DELIVERY_FAILED`) theo cùng đường này.

### 5.8 Đổi trả và hoàn tiền (khung, chưa triển khai đầy đủ)

Chi tiết: `ORDER_LIFECYCLE.md` mục 6.6. Đã thiết kế trước trạng thái `return_status`, bảng `return_requests` và `refunds` (hoàn tiền khi hủy đơn **đã dùng**), điểm mở rộng `ReturnPolicy`/`RefundProcessor`, sự kiện dành sẵn `return.received`. API đổi trả trả `501 FEATURE_NOT_AVAILABLE` khi `fashion.returns.enabled=false` (mặc định). Không đầu tư giao diện hay xử lý chi tiết trong MVP.

## 6. Mô hình tồn kho và giữ chỗ

Với mỗi `(variantId, locationId)`:

`on_hand_qty = regular_available_qty + flash_available_qty + reserved_qty`

Với mỗi allocation Flash Sale:

`allocated_qty = available_qty + reserved_qty + sold_qty + released_qty`

Do quy tắc một allocation ACTIVE, `flash_available_qty` luôn bằng `available_qty` của allocation đang ACTIVE (hoặc 0).

| Chuyển trạng thái | Ảnh hưởng stock | Ảnh hưởng allocation |
|---|---|---|
| Allocate | regular −q, flash +q | tạo mới (`available = q`) |
| Giữ chỗ thường | regular −q, reserved +q | — |
| Giữ chỗ flash | flash −q, reserved +q | available −q, reserved +q |
| Confirm | reserved −q, on_hand −q | reserved −q, sold +q (flash) |
| Release/hết hạn (thường) | reserved −q, regular +q | — |
| Release/hết hạn (flash, ACTIVE) | reserved −q, flash +q | reserved −q, available +q |
| Release/hết hạn (flash, CLOSED) | reserved −q, regular +q | reserved −q, released +q |
| Close | flash −a, regular +a | available → 0, released +a, status CLOSED |
| **Restock** (đơn hủy/hàng quay về, reservation `CONFIRMED → RESTOCKED`) | on_hand +q, regular +q | flash: sold −q, released +q (hàng về kho **thường**) |

(`a` là số lượng available chưa giữ chỗ tại thời điểm đóng.)

**Thứ tự khóa:** mọi giao dịch khóa theo thứ tự *allocation → user limit → stock*, dòng reservation khóa **sau cùng** (đọc không khóa trước để biết allocation); yêu cầu nhiều dòng xử lý theo thứ tự `variantId` tăng dần. Retry tối đa 3 lần khi gặp deadlock (1213) hoặc lock wait timeout (1205). Dùng cập nhật có điều kiện (`... WHERE available >= :q`), 0 dòng bị ảnh hưởng nghĩa là hết hàng.

**Đối soát:** chạy 4 truy vấn trong `DATABASE_DESIGN.md` mục 6 sau mỗi bài test đồng thời và hằng đêm; kết quả phải rỗng.

**Lưu ý hot-row:** mọi người mua cùng một SKU flash đều xếp hàng trên hai dòng (allocation và stock). Với đồ án là chấp nhận được; hãy đo thông lượng và báo cáo trung thực, đừng tuyên bố mở rộng ngang tuyến tính.

## 7. Giao tiếp bất đồng bộ và độ tin cậy

Topic exchange: `commerce.events`.

| Routing key | Phát bởi | Nhận bởi | Hành động |
|---|---|---|---|
| `order.created` | Order | Notification | Gửi thông báo xác nhận |
| `order.confirmed` | Order | Inventory, Notification | Lưới an toàn: confirm nếu reservation còn `HELD` (bỏ qua nếu đã xử lý) |
| `order.paid` | Order | Notification | Biên nhận (cũng phát khi COD thu tiền) |
| `order.cancelled` | Order | Inventory, Notification | Inventory: `HELD → RELEASED`, `CONFIRMED → RESTOCKED`, còn lại bỏ qua |
| `order.expired` | Order | Inventory | Release (bỏ qua nếu đã xử lý) |
| `order.completed` | Order | Notification | **Mới** |
| `shipment.status-changed` | Order | Notification | **Mới** — mỗi lần đổi `shipment_status` |
| `refund.succeeded` | Order | Notification | **Mới** |
| `inventory.reservation-expired` | Inventory | Order | Đơn `PENDING_PAYMENT → EXPIRED` |
| `return.received` | — | — | **Dành sẵn** cho khung đổi trả, chưa dùng |

- **Transactional outbox** ở **cả** `order_db` và `inventory_db`: ghi thay đổi nghiệp vụ và dòng outbox trong cùng một giao dịch; publisher thử lại đến khi broker xác nhận. Nhiều publisher chạy song song thì nhận dòng bằng `SELECT ... FOR UPDATE SKIP LOCKED`.
- **Inbox** ở cả hai database: chèn `(consumer_name, message_id)` trong cùng giao dịch với tác động; trùng khóa nghĩa là đã xử lý, ack và bỏ qua.
- Retry có backoff, sau đó vào dead-letter queue; cảnh báo (log + metric) khi DLQ > 0.
- Dọn dòng outbox `PUBLISHED` và inbox cũ sau khoảng 7 ngày.

## 8. Idempotency, xử lý lỗi và mã lỗi

### 8.1 Idempotency

- `POST /orders*` bắt buộc header `Idempotency-Key`. Order lưu `(user_id, key)` và `request_hash` SHA-256 của body chuẩn hóa. Cùng key + cùng hash → trả kết quả đã lưu. Cùng key + khác hash → `422 IDEMPOTENCY_KEY_REUSED`.
- Reservation idempotent theo `(orderId, variantId)`; confirm/release theo id và trạng thái hiện tại. Gọi lại một thao tác đã ở trạng thái cuối trả trạng thái đó mà không đổi tồn kho.

### 8.2 Xử lý lỗi thống nhất (Error Handling)

- Mỗi service có `@RestControllerAdvice` trả lỗi theo **RFC 7807 `ProblemDetail`** với các trường `status`, `code` (mã máy đọc được), `message`, `traceId`, `timestamp`; lỗi kiểm tra dữ liệu có thêm danh sách `errors[]` theo trường.
- Không bao giờ trả stack trace hay thông điệp nội bộ ra ngoài; lỗi không lường trước trả `500 INTERNAL_ERROR` kèm `traceId` để tra log.
- Feign `ErrorDecoder` ánh xạ lỗi service khác về ngoại lệ miền (ví dụ `SOLD_OUT`), để Order trả lại đúng mã cho client.
- Mã kỹ thuật dùng chung nằm ở `CommonErrorCode` (`libs/platform-commons`); mã nghiệp vụ do service sở hữu khai báo trong enum riêng của mình (implement `ErrorCode`).

| HTTP | Mã lỗi | Ý nghĩa |
|---|---|---|
| 409 | `OUT_OF_STOCK` | Tồn kho thường không đủ |
| 409 | `INSUFFICIENT_REGULAR_STOCK` | Điều chỉnh kho làm âm tồn kho thường |
| 409 | `SOLD_OUT` | Hết suất allocation Flash Sale |
| 409 | `PURCHASE_LIMIT_REACHED` | Vượt giới hạn mua theo người dùng |
| 409 | `RESERVATION_EXPIRED` | Xác nhận sau khi hết hạn giữ chỗ |
| 409 | `CAMPAIGN_NOT_ACTIVE` | Ngoài khung giờ hoặc trạng thái chiến dịch |
| 409 | `ALLOCATION_SLOT_TAKEN` | Chiến dịch khác đang giữ allocation của biến thể |
| 422 | `INVALID_VARIANT` | Biến thể không tồn tại/không hoạt động |
| 422 | `IDEMPOTENCY_KEY_REUSED` | Cùng key nhưng khác nội dung |
| 401/403 | `UNAUTHENTICATED` / `FORBIDDEN` | Chưa đăng nhập / không đủ quyền |
| 409 | `EMAIL_ALREADY_EXISTS` | Email đã được đăng ký (không phân biệt hoa thường) |
| 401 | `INVALID_CREDENTIALS` | Sai email hoặc mật khẩu (một thông báo chung cho cả hai) |
| 403 | `ACCOUNT_LOCKED` / `ACCOUNT_DISABLED` | Mật khẩu đúng nhưng tài khoản bị khóa / ngừng hoạt động |
| 401 | `INVALID_REFRESH_TOKEN` | Refresh token không tồn tại, hết hạn, đã thu hồi hoặc bị dùng lại |
| 400 | `CURRENT_PASSWORD_INCORRECT` | Đổi mật khẩu nhưng mật khẩu hiện tại sai |
| 409 | `CANNOT_CHANGE_OWN_STATUS` | Admin đổi trạng thái tài khoản của chính mình |
| 409 | `ORDER_NOT_CANCELLABLE` | Ngoài cửa sổ hủy hoặc đơn đã ở trạng thái cuối |
| 409 | `INVALID_STATE_TRANSITION` | Chuyển trạng thái không có trong bảng chuyển |
| 409 | `STATE_CONFLICT` | `expectedStatus` không khớp hoặc thua đua compare-and-set |
| 409 | `PAYMENT_NOT_ALLOWED` | Đơn không ở trạng thái nhận thanh toán |
| 401 | `INVALID_SIGNATURE` | Callback thanh toán giả lập sai chữ ký |
| 501 | `FEATURE_NOT_AVAILABLE` | Tính năng đổi trả chưa mở (khung MVP) |
| 429 | `RATE_LIMITED` | Vượt giới hạn tại Gateway |
| 400 | `VALIDATION_FAILED` / `BAD_REQUEST` | Dữ liệu sai theo trường (kèm `errors[]`) / yêu cầu sai định dạng, thiếu tham số |
| 404 / 405 | `NOT_FOUND` / `METHOD_NOT_ALLOWED` | Không có tài nguyên / sai phương thức HTTP |
| 406 / 415 | `NOT_ACCEPTABLE` / `UNSUPPORTED_MEDIA_TYPE` | Không có định dạng phản hồi phù hợp / sai `Content-Type` |
| 503 / 504 | `SERVICE_UNAVAILABLE` / `GATEWAY_TIMEOUT` | Service đích không chạy / phản hồi quá chậm |
| 500 | `INTERNAL_ERROR` | Lỗi hệ thống, kèm `traceId` |

## 9. Bảo mật (JWT) và quy tắc API

- Auth Service cấp **access token JWT ngắn hạn** (ví dụ 15 phút) ký RS256, và refresh token xoay vòng (chỉ lưu hash; dùng lại refresh token đã thu hồi thì thu hồi cả họ token).
- JWT `sub` là UUID người dùng, kèm vai trò và thời hạn. Gateway kiểm tra JWT trên route cần bảo vệ; mỗi service cũng cấu hình là **Resource Server** để kiểm tra lại bằng khóa công khai (phòng thủ nhiều lớp). Endpoint admin yêu cầu `ROLE_ADMIN`.
- **Route nội bộ** (`/internal/**`) không được Gateway định tuyến, chỉ truy cập được trong mạng Docker. Lời gọi giữa service còn mang **service token** ngắn hạn (JWT theo từng service, `aud` là service đích, tối đa 5 phút) do một filter kiểm tra. Id người dùng đi kèm là claim/trường do service gọi gán, không lấy từ header của client.
- Không tin `X-User-Id` do client gửi; Gateway xóa các header nội bộ trước khi chuyển tiếp.
- Băm mật khẩu bằng BCrypt/Argon2; không log mật khẩu, token hay bí mật thanh toán.
- Timeout Feign rõ ràng; chỉ retry lời gọi idempotent; circuit breaker Resilience4j.
- Không mở cổng của service, MySQL, Redis, RabbitMQ ra máy host (chỉ Gateway, frontend và trang Eureka cho demo). Actuator chỉ mở `health` và `info` công khai nội bộ.

## 10. Redis: cache, rate limiting và admission

### 10.1 Caching (cache-aside)

| Dữ liệu | Khóa | TTL gợi ý | Xóa cache khi |
|---|---|---|---|
| Chi tiết sản phẩm | `product:detail:{slug}` | 10 phút | Admin sửa sản phẩm/biến thể/giá |
| Cây danh mục | `category:tree` | 1 giờ | Admin sửa danh mục |
| Chiến dịch đang chạy | `flash:active` | 5–10 giây | Publish/đóng/hủy chiến dịch |
| Trạng thái tồn kho thô | `availability:{variantId}` | 5–10 giây | Hết hạn tự nhiên |

- Dùng `@Cacheable`/`@CacheEvict` của Spring Cache với Redis. Cộng thêm độ lệch ngẫu nhiên (jitter) vào TTL để tránh hết hạn đồng loạt; cache kết quả "không tìm thấy" khoảng 60 giây để tránh truy vấn lặp vào DB.
- **Không cache số lượng tồn kho chính xác** và không cache bất cứ thứ gì quyết định việc cho mua hay không.
- Redis lỗi → bỏ qua cache và đọc DB (suy giảm chức năng, không làm sập).

### 10.2 Rate Limiting (tại Gateway)

- Dùng filter `RequestRateLimiter` của Spring Cloud Gateway với `RedisRateLimiter` (token bucket: `replenishRate`, `burstCapacity`).
- `KeyResolver`: theo `userId` lấy từ JWT đã kiểm tra, nếu chưa đăng nhập thì theo IP (cẩn thận với `X-Forwarded-For` khi đứng sau proxy).
- Ngưỡng gợi ý (cấu hình được): API chung ~20 request/giây/người dùng; đăng nhập/đăng ký chặt hơn (chống dò mật khẩu); `POST /orders/flash-sale` chặt hơn nữa.
- Vượt ngưỡng trả `429 RATE_LIMITED` kèm header `Retry-After`. Redis lỗi thì giới hạn **fail-open** cho route thường (DB vẫn bảo vệ tồn kho).

### 10.3 Bộ lọc admission Flash Sale (tùy chọn)

Bộ đếm theo item được trừ trước khi gọi Inventory để giảm tải. Đây chỉ là bộ lọc sơ bộ:

- Nếu DB từ chối, hoặc reservation bị release/hết hạn, phải **cộng lại** bộ đếm (bù trừ).
- Khi khởi động hoặc mất cache, dựng lại bộ đếm từ `allocation.available_qty`.
- Giá trị Redis sai không bao giờ được gây bán vượt (cập nhật có điều kiện trong DB vẫn quyết định) và tự hồi phục nhờ đối soát.

## 11. Khả dụng và phục hồi (Availability & Recovery)

| Tình huống | Cơ chế | Kết quả mong đợi |
|---|---|---|
| Một instance service chết | Eureka loại instance sau khi mất heartbeat; LoadBalancer chuyển sang instance còn lại; Gateway retry **chỉ** với GET | Người dùng ít bị ảnh hưởng; chạy ≥ 2 instance cho Product và Inventory khi demo |
| Service phụ thuộc chậm/lỗi | Timeout Feign + Circuit Breaker + Bulkhead + fallback | Không treo dây chuyền; ví dụ ẩn tồn kho khi Inventory lỗi |
| Order chết giữa lúc giữ chỗ và TX2 | Saga + job phục hồi release theo lô | Không còn reservation mồ côi |
| Mất broker RabbitMQ | Outbox giữ sự kiện, publisher retry | Không mất sự kiện; xử lý bù khi broker trở lại |
| Tin nhắn giao trùng | Inbox | Tác động chỉ xảy ra một lần |
| Consumer lỗi liên tục | Retry backoff rồi DLQ | Không chặn hàng đợi; có cảnh báo |
| Container tự thoát | `restart: unless-stopped`, healthcheck, `depends_on: condition: service_healthy` | Tự khởi động lại, đúng thứ tự |
| Redis chết | Bỏ qua cache; rate limit fail-open | Hệ thống chậm hơn nhưng đúng |
| Mất dữ liệu khi restart | Volume cho MySQL/RabbitMQ; Redis không bật persistence vì chỉ giữ dữ liệu dựng lại được từ MySQL | Dữ liệu nghiệp vụ bền vững |

Mỗi service bật Actuator (`/actuator/health` gồm liveness/readiness) để Docker và Eureka biết trạng thái. Kịch bản demo phục hồi nằm ở `YEU_CAU_VA_DAP_UNG.md`.

## 12. Logging, quan sát và gỡ lỗi

- **Log JSON** (ví dụ `logstash-logback-encoder`) với các trường: `timestamp`, `level`, `service`, `instance`, `traceId`, `userId` (đã băm hoặc rút gọn), `orderId` khi có, `message`.
- **Correlation ID:** Gateway tạo `X-Correlation-Id` nếu chưa có; mọi service đưa vào MDC, Feign interceptor chuyển tiếp, và đính vào header tin nhắn RabbitMQ. Nhờ vậy lần theo một đơn hàng qua nhiều service chỉ bằng một `traceId`.
- Mức log: `INFO` cho sự kiện nghiệp vụ (tạo order, giữ chỗ, confirm, hết hạn), `WARN` cho từ chối nghiệp vụ và retry, `ERROR` cho lỗi hệ thống. Không log PII đầy đủ (số điện thoại, địa chỉ) hay token.
- Metric tối thiểu qua Micrometer: số reservation theo kết quả, độ trễ checkout, độ sâu DLQ, số request bị 429, cache hit/miss. Prometheus/Grafana là phần nên có.
- Xem log tập trung bằng `docker compose logs` (lọc theo `traceId`); ELK/Loki là tùy chọn.

## 13. Bề mặt API

Danh sách đầy đủ, quyền, idempotency và trạng thái từng endpoint: **`docs/api/API_CATALOG.md`** (nguồn chuẩn). Tóm tắt:

| Tiền tố | Ai gọi | Quy tắc |
|---|---|---|
| `/api/v1/**` | Khách, frontend | Qua Gateway; JWT cho thao tác của người dùng; đọc danh mục, sản phẩm, tồn kho thô, Flash Sale đang chạy không cần đăng nhập |
| `/api/v1/admin/**` | Admin | `ROLE_ADMIN` |
| `/internal/v1/**` | Service khác | Gateway **không** định tuyến; bắt buộc service token |

Các nhóm API theo service: Auth (đăng ký, đăng nhập, hồ sơ, đổi mật khẩu, quản lý người dùng) · Product (danh mục, sản phẩm, biến thể, ảnh, bộ sưu tập, `variants/batch-get`) · Inventory (tồn kho thô, quản trị kho, điều chỉnh, sắp hết, nhật ký, giữ chỗ/xác nhận/trả hàng theo lô, phân bổ Flash Sale) · Order (giỏ, địa chỉ, yêu thích, đặt hàng, thanh toán và cổng giả lập, theo dõi, hủy, quản trị đơn và vận đơn, hoàn tiền, khung đổi trả) · Flash Sale (chiến dịch, item, publish/close, `validate`).

## 14. Triển khai Docker (và Cloud)

### 14.1 Docker Compose

Các container:
- `frontend`, `api-gateway`, **`eureka-server`**
- `auth-service`, `product-service`, `inventory-service`, `order-service`, `flash-sale-service`
- `mysql`, `redis`, `rabbitmq`
- Tùy chọn: `notification-worker`, `prometheus`, `grafana`

Quy tắc triển khai:
- Mỗi service có image build từ một Dockerfile **multi-stage** dùng chung (`infrastructure/docker/spring-service.Dockerfile`: build bằng Maven, chạy bằng JRE nhỏ); cấu hình qua biến môi trường/`.env`, không nhúng bí mật vào image.
- Mỗi service có `healthcheck`; dùng `depends_on` với `condition: service_healthy`; đặt `restart: unless-stopped`.
- **Để `docker compose up --scale inventory-service=2` chạy được:** không đặt `container_name` và không publish cổng host cho service nghiệp vụ (chỉ Gateway, frontend và Eureka dashboard publish cổng).
- Giới hạn bộ nhớ JVM (ví dụ `-Xmx256m`) và `mem_limit` cho từng container để chạy được cả hệ thống trên laptop.
- Volume riêng cho MySQL, Redis (nếu bật persistence) và RabbitMQ; mạng Docker riêng cho hệ thống.
- Khi demo có thể giảm thời gian loại instance của Eureka (heartbeat/lease ngắn hơn, tắt self-preservation ở môi trường demo) để thấy instance bị loại nhanh.

### 14.2 Cloud & Compute (tùy chọn)

Đủ điều kiện "Cloud" bằng một máy ảo (EC2/Azure VM/GCE): cài Docker, chạy `docker compose up -d`, đặt reverse proxy HTTPS (Caddy hoặc Nginx) phía trước, firewall chỉ mở 80/443 (và SSH hạn chế). Có thể thay MySQL bằng dịch vụ database managed nếu có ngân sách.

### 14.3 Cấu trúc repository

Cấu trúc đầy đủ và quy ước nằm ở `docs/PROJECT_STRUCTURE.md`; phần Flash Sale có thể tách rời nằm ở `docs/flash-sale/README.md`. Tóm tắt:

```text
fashion-ecommerce-flash-sale/
├── docs/            README.md · business/ · api/ · database/ · requirements/ · reports/ · analysis/ · flash-sale/ · diagrams/
├── libs/            platform-commons/ (chỉ mã kỹ thuật dùng chung) · platform-test/ (hạ tầng cho test)
├── services/        eureka-server · api-gateway · auth-service · product-service ·
│                    inventory-service · order-service · flash-sale-service · notification-worker (tùy chọn)
├── frontend/        React + Vite + TypeScript + Tailwind
├── infrastructure/  docker/ · mysql/init/ · rabbitmq/ · redis/ · monitoring/ · seed/ · keys/
├── tests/           concurrency/ · load/ · e2e/ · resilience/ · reconciliation/
└── scripts/
```

Mỗi service có `src/main/resources/db/migration/` (Flyway); `V1` là bản chụp `schema.sql` v2.1.

## 15. Kế hoạch triển khai, rủi ro và cắt phạm vi

### 15.1 Kế hoạch 12 tuần (2 thành viên)

| Tuần | Mục tiêu | Kiểm tra hoàn thành |
|---|---|---|
| 1 | Repo, Compose (MySQL, Redis, RabbitMQ), **Eureka Server, Gateway**, Flyway từng service, Auth, `platform-commons` | Đăng ký/đăng nhập JWT qua Gateway; service hiện trong Eureka |
| 2–3 | Product Service + giao diện danh mục (biến thể, ảnh, thuộc tính) | Duyệt và chọn màu/size |
| 4 | **Inventory lõi:** giữ chỗ, confirm, release, **restock**, worker hết hạn + **test đồng thời** | T3, T38, T42 đạt; R1–R4 sạch |
| 5–6 | Giỏ hàng, địa chỉ, checkout thường, **COD, Payment, hủy đơn** (V1+V2 của `order_db` chạy liền ngay từ đầu), outbox/inbox, logging/error handling chuẩn | T3–T8, T23, T27–T28, T31–T35 |
| 7 | **Đóng gói, giao hàng, theo dõi, admin đơn, job giả lập hãng vận chuyển**, lịch sử trạng thái | T18–T26, T36–T37, T43–T46, T49–T51 |
| 7 (cuối) | **Cổng quyết định Flash Sale** (`docs/flash-sale/README.md`) | Lõi đạt T3–T8, T18–T35, T49 |
| 8–9 | Flash Sale Service, allocation, checkout flash, frontend flash | T1–T2, T11–T13, T39 đạt |
| 10 | Rate limiting, cache, Resilience4j, RabbitMQ retry/DLQ, chạy 2 instance, monitoring, wishlist/cửa hàng (nếu kịp) | T14–T17, T40–T41 |
| 11 | Test tải + báo cáo (k6/JMeter); hoàn thiện báo cáo | Báo cáo có số liệu thô và kết quả đối soát |
| 12 | Đệm, đóng băng mã, tập demo và phản biện | Đóng băng mã ngay đầu tuần |

Thứ tự trên theo ưu tiên của nhóm: lõi mua hàng (Auth, Product, Inventory, Order) → đặt hàng/COD/giữ hàng/hủy → đóng gói/giao hàng/theo dõi giả lập → Flash Sale → cuối cùng monitoring, test tải, resilience và tối ưu hiệu năng. Migration `V2` của `order_db` mô tả đủ ba trạng thái và vận đơn, nên chạy cùng `V1` ngay khi dựng database mới; không đợi tuần 7.

Các bổ sung v3.0 nằm trong các tuần sẵn có: hồ sơ, đổi mật khẩu, khóa tài khoản ở tuần 1–3 (Auth); ngưỡng sắp hết, điều chỉnh kho, nhật ký kho ở tuần 4 (Inventory, migration `V3`); cổng thanh toán giả lập, xác nhận theo lô, giá niêm yết trên dòng đơn ở tuần 5–6 (Order, migration `V3`). **Phase 2** chỉ bắt đầu khi MVP đã đạt nghiệm thu; thứ tự gợi ý: báo cáo thống kê → mã giảm giá → email thông báo → đánh giá sản phẩm → đổi trả đầy đủ.

Viết **test đồng thời của Inventory trước** giao diện xung quanh; đó là bằng chứng cho luận điểm chính của đồ án. Báo cáo nên viết song song từ tuần 8, không dồn đến cuối.

**Gợi ý phân công:** thành viên A — Gateway, Eureka, Auth, Product, frontend; thành viên B — Inventory, Order, Flash Sale, RabbitMQ. Cả hai cùng làm test, tài liệu và demo; đổi vai khi review chéo mã của nhau.

### 15.2 Rủi ro

| Rủi ro | Giảm thiểu |
|---|---|
| Lỗi saga phân tán ngốn tiến độ | Giữ chỗ theo lô nguyên tử; saga ít bước và có job phục hồi |
| Deadlock khi tải cao | Thứ tự khóa toàn cục, sắp xếp dòng, retry có giới hạn, test nhiều user |
| Redis và DB lệch nhau | DB là nguồn quyết định; bù trừ khi từ chối/release; đối soát |
| Quá nhiều thành phần cho 2 người | Làm xong lõi bắt buộc trước; cắt theo mục 15.3 |
| Máy yếu không chạy nổi cả hệ thống | Giới hạn heap JVM, chỉ chạy 2 instance cho service cần demo, tắt monitoring |
| Giới hạn thông lượng hot-row | Báo cáo số liệu đo thật, không tuyên bố mở rộng tuyến tính |

### 15.3 Thứ tự cắt phạm vi khi chậm tiến độ

Cắt từ trên xuống: (1) triển khai cloud, (2) Prometheus/Grafana, (3) gợi ý sản phẩm liên quan, (4) bộ sưu tập trang chủ, (5) bảng tồn kho theo cửa hàng, (6) wishlist, (7) admission Redis cho Flash Sale.

**Giữ nguyên (lõi của thiết kế):** kiến trúc Microservices, Eureka + Gateway, JWT, OpenFeign, RabbitMQ, Redis (cache + rate limit), Logging & Error Handling, Docker và các bất biến tồn kho. Nếu vẫn thiếu thời gian, hạ bớt số chức năng khách hàng (ví dụ bỏ ảnh riêng theo màu) thay vì bỏ các thành phần lõi.

## 16. Tiêu chí nghiệm thu và kế hoạch test

### 16.1 Tiêu chí nghiệm thu

- Khách duyệt sản phẩm, chọn màu/size và thêm đúng biến thể vào giỏ.
- Các biến thể khác nhau có SKU và tồn kho khác nhau; trang chi tiết hiển thị trạng thái còn hàng thô theo vị trí demo.
- Đơn thường giữ chỗ đúng biến thể tại kho online, theo kiểu tất cả hoặc không.
- Chiến dịch Flash Sale nhắm được một hay nhiều biến thể và thực thi giới hạn mua theo người dùng.
- Đơn COD giữ được hàng (reservation xác nhận ngay khi đặt).
- Request checkout trùng và tin nhắn RabbitMQ trùng không nhân đôi tác động nghiệp vụ.
- Admin quản lý được sản phẩm, biến thể, tồn kho, chiến dịch và đơn hàng.
- Đơn hàng có ba trạng thái tách biệt (`order_status`, `payment_status`, `shipment_status`); mọi chuyển trạng thái đều được kiểm tra hợp lệ và ghi lịch sử.
- COD: thanh toán ở trạng thái chờ thu tiền khi đặt, chuyển `PAID` khi giao thành công.
- Admin cập nhật được trạng thái đóng gói/giao hàng; job giả lập hãng vận chuyển tự đẩy trạng thái cho demo.
- Khách hủy được đơn chưa đóng gói xong (hàng về kho, thanh toán được cập nhật/hoàn tiền giả lập); từ `PACKED` trở đi bị từ chối `ORDER_NOT_CANCELLABLE`.
- Chạy nhiều instance, rate limiting trả 429, cache hoạt động và hệ thống phục hồi sau khi tắt một service.
- `docker compose up` khởi động toàn bộ hệ thống demo.

### 16.2 Bộ test tự động bắt buộc

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| T1 | 150 yêu cầu flash đồng thời, 20 suất, 60 user, giới hạn 2 | Đúng 20 giữ chỗ, còn lại `SOLD_OUT`, không âm kho, đối soát sạch |
| T2 | Một user bắn nhiều yêu cầu song song | Không vượt `max_qty_per_user` |
| T3 | Checkout thường, nhiều user, ít hàng | `regular_available_qty` không âm |
| T4 | Gửi lại cùng `Idempotency-Key` và cùng body | Một đơn, cùng phản hồi |
| T5 | Cùng key nhưng khác body | `422 IDEMPOTENCY_KEY_REUSED` |
| T6 | Đơn nhiều dòng, một dòng hết hàng | Không dòng nào còn reservation |
| T7 | Tắt Order Service giữa lúc giữ chỗ và TX2 | Job phục hồi trả hàng về kho (release hoặc restock) |
| T8 | Giao `order.cancelled`/`order.expired` hai lần | Tồn kho chỉ đổi một lần |
| T9 | Đơn COD quá TTL giữ chỗ | Reservation vẫn `CONFIRMED`, kho không bị hoàn lại |
| T10 | Thanh toán sau khi hết hạn | `RESERVATION_EXPIRED`; order `EXPIRED` + `payment_status VOIDED`, không bao giờ `PAID` |
| T11 | Release hold flash sau khi chiến dịch đóng | Số lượng quay về kho **thường** |
| T12 | Hai instance Inventory cùng chạy worker hết hạn | Mỗi reservation hết hạn đúng một lần |
| T13 | Hai chiến dịch chồng lấn trên một biến thể | Lần publish thứ hai lỗi `ALLOCATION_SLOT_TAKEN` |
| T14 | Vượt ngưỡng rate limit | `429 RATE_LIMITED` kèm `Retry-After` |
| T15 | Đọc sản phẩm hai lần, sửa giá, đọc lại | Lần 2 hit cache; sau khi sửa cache bị xóa và trả giá mới |
| T16 | Chạy 2 instance Inventory/Product | Yêu cầu chia đều giữa hai instance (thấy trong log/Eureka) |
| T17 | Tắt 1 instance khi đang có tải | Không có lỗi kéo dài; instance quay lại tự gia nhập |
| | *Bổ sung v3.0* | |
| T53 | Xác nhận theo lô khi một dòng của đơn đã hết hạn | Không dòng nào `CONFIRMED`; đơn `EXPIRED`, các dòng còn `HELD` được trả về kho |
| T54 | Điều chỉnh kho thiếu lý do, hoặc làm âm kho thường | `400`/`422`; DB cũng từ chối điều chỉnh thiếu admin hoặc lý do |
| T55 | Gửi lại cùng `adjustmentId` (kể cả song song) | Điều chỉnh áp dụng đúng một lần |
| T56 | Trạng thái tồn kho công khai quanh ngưỡng (0, ≤ ngưỡng, > ngưỡng, ngưỡng riêng) | `OUT_OF_STOCK` / `LOW_STOCK` / `IN_STOCK` đúng |
| T57 | Đơn Flash Sale và đơn thường | `list_price` lưu đúng; `list_price ≥ unit_price`; phần giảm tính được |
| T58 | Đổi mật khẩu | Refresh token cũ bị thu hồi; đăng nhập bằng mật khẩu cũ thất bại |
| T59 | Admin khóa tài khoản | Đăng nhập và refresh bị từ chối; access token hết hiệu lực trong tối đa 15 phút |
| T60 | Cổng thanh toán giả lập: thành công, thất bại, gửi lại callback | Thành công → `CONFIRMED` + `PAID`; thất bại → attempt `FAILED`, đơn vẫn `PENDING_PAYMENT`; callback lặp xử lý một lần |

**Vòng đời đơn hàng (T18–T52):** 35 kịch bản về ba trạng thái, COD, thanh toán, hủy đơn và kho, giả lập hãng vận chuyển, khung đổi trả và đối soát được liệt kê ở `ORDER_LIFECYCLE.md` mục 14; một phần đã được kiểm chứng ở tầng database (`tests/db`, 131/131 đạt, gồm cả các ràng buộc của T54–T57), phần còn lại cần viết khi có mã service.

Một bản smoke của T1 với đúng thứ tự khóa đã được chạy trên MySQL 8 khi soạn tài liệu (20 giữ chỗ, 130 hết hàng, đối soát sạch). Bộ test đầy đủ phải được tự động hóa trên các service thật.
