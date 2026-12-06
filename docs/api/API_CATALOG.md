# Danh mục API

**Phiên bản:** 3.0 (05/12/2026) · **Nguồn chuẩn** cho danh sách endpoint. Chi tiết luồng đơn hàng, mã lỗi riêng và payload tóm tắt: `docs/business/ORDER_LIFECYCLE.md` §9. Sự kiện RabbitMQ: `docs/business/ARCHITECTURE.md` §7.

## 1. Quy ước chung

| Quy ước | Nội dung |
|---|---|
| Tiền tố | `/api/v1/**` — công khai qua Gateway · `/api/v1/admin/**` — chỉ `ROLE_ADMIN` · `/internal/v1/**` — giữa các service, **Gateway không định tuyến**, bắt buộc service token |
| Xác thực | `Authorization: Bearer <JWT>`; các API đọc danh mục, sản phẩm, tồn kho thô, Flash Sale đang chạy không cần đăng nhập |
| Idempotency | Header `Idempotency-Key` (UUID) bắt buộc với các thao tác tạo đơn, bắt đầu thanh toán, điều chỉnh kho; gửi lại cùng key và cùng nội dung trả kết quả cũ, khác nội dung → `422 IDEMPOTENCY_KEY_REUSED` |
| Lỗi | RFC 7807 `ProblemDetail`: `status`, `code`, `message`, `traceId`, `timestamp`, `errors[]` (lỗi theo trường); bảng mã lỗi ở `ARCHITECTURE.md` §8.2 |
| Tiền, thời gian | Tiền là số nguyên VND; thời gian ISO-8601 UTC |
| Phân trang | `page` (từ 0), `size` (tối đa 100); phản hồi `{items, page, size, totalElements}` ➕ |
| Rate limit | Mọi route qua Gateway; ngưỡng chặt hơn cho đăng nhập/đăng ký và `orders/flash-sale`; vượt ngưỡng → `429` kèm `Retry-After` |

**Trạng thái:** ✅ đã có trong thiết kế · ➕ bổ sung ở v3.0 · 🧱 khung (trả `501` trong MVP) · ⚡ thuộc Flash Sale (tắt được) · 🛠 chỉ môi trường dev/demo · ⏳ Phase 2

## 2. Auth Service

| Phương thức | Đường dẫn | Ai gọi | Mô tả | Trạng thái |
|---|---|---|---|---|
| POST | `/api/v1/auth/register` | Khách | Đăng ký bằng email và mật khẩu | ✅ |
| POST | `/api/v1/auth/login` | Khách | Đăng nhập, nhận access token (15 phút) và refresh token | ✅ |
| POST | `/api/v1/auth/refresh` | Khách | Xoay vòng refresh token; dùng lại token đã thu hồi → thu hồi cả họ token | ✅ |
| POST | `/api/v1/auth/logout` | USER | Thu hồi refresh token hiện tại | ✅ |
| GET | `/api/v1/users/me` | USER | Xem hồ sơ | ➕ |
| PUT | `/api/v1/users/me` | USER | Sửa họ tên, SĐT | ➕ |
| PUT | `/api/v1/users/me/password` | USER | Đổi mật khẩu (cần mật khẩu cũ); thu hồi mọi refresh token | ➕ |
| GET | `/api/v1/admin/users` | ADMIN | Danh sách người dùng, lọc theo trạng thái, email | ➕ |
| PATCH | `/api/v1/admin/users/{userId}/status` | ADMIN | `ACTIVE` / `LOCKED` / `DISABLED`; khóa thì thu hồi refresh token | ➕ |
| POST | `/api/v1/auth/verify-email`, `/api/v1/auth/password/forgot`, `/api/v1/auth/password/reset` | Khách | Xác minh email, quên mật khẩu | ⏳ |

## 3. Product Service

| Phương thức | Đường dẫn | Ai gọi | Mô tả | Trạng thái |
|---|---|---|---|---|
| GET | `/api/v1/categories` | Khách | Cây danh mục (cache Redis) | ✅ |
| GET | `/api/v1/collections/{slug}` | Khách | Sản phẩm của bộ sưu tập | ✅ |
| GET | `/api/v1/products?keyword=&categoryId=&color=&size=&minPrice=&maxPrice=&sort=&page=&size=` | Khách | Tìm kiếm không dấu, lọc, sắp xếp, phân trang | ✅ |
| GET | `/api/v1/products/{slug}` | Khách | Chi tiết: ảnh, thuộc tính, biến thể (cache Redis) | ✅ |
| GET | `/api/v1/products/{productId}/related` | Khách | Sản phẩm liên quan | ✅ (nên có) |
| POST | `/api/v1/admin/products` | ADMIN | Tạo sản phẩm (`DRAFT`) | ✅ |
| PUT | `/api/v1/admin/products/{productId}` | ADMIN | Sửa thông tin, đổi trạng thái vòng đời; xóa cache | ➕ |
| POST | `/api/v1/admin/products/{productId}/variants` | ADMIN | Thêm biến thể (màu, size, SKU, giá) | ✅ |
| PUT | `/api/v1/admin/variants/{variantId}` | ADMIN | Sửa giá, trạng thái biến thể | ✅ |
| POST | `/api/v1/admin/products/{productId}/images` | ADMIN | Thêm ảnh bằng URL (theo sản phẩm hoặc theo màu) | ➕ |
| DELETE | `/api/v1/admin/images/{imageId}` | ADMIN | Gỡ ảnh | ➕ |
| POST, PUT | `/api/v1/admin/categories`, `/api/v1/admin/categories/{categoryId}` | ADMIN | Quản lý danh mục (MVP có thể nạp bằng seed) | ➕ (nên có) |
| POST, PUT | `/api/v1/admin/collections`, `/api/v1/admin/collections/{collectionId}/products` | ADMIN | Quản lý bộ sưu tập | ➕ (nên có) |
| POST | `/internal/v1/variants/batch-get` | Order, Flash Sale | id → giá, SKU, màu, size, ảnh, trạng thái (snapshot) | ✅ |
| GET, POST | `/api/v1/products/{productId}/reviews` | Khách / USER | Đánh giá sản phẩm | ⏳ |

## 4. Inventory Service

| Phương thức | Đường dẫn | Ai gọi | Idempotency | Mô tả | Trạng thái |
|---|---|---|---|---|---|
| GET | `/api/v1/inventory/availability?variantIds=` | Khách | — | Trạng thái thô theo vị trí: `IN_STOCK` / `LOW_STOCK` / `OUT_OF_STOCK` (không trả số lượng) | ✅ (ngưỡng ➕) |
| GET | `/api/v1/admin/inventory?variantId=&locationId=` | ADMIN | — | Số lượng chính xác 4 bucket | ✅ |
| PUT | `/api/v1/admin/inventory/stock` | ADMIN | `Idempotency-Key` | Nhập tồn ban đầu (`INITIAL_STOCK`) sau khi xác minh biến thể với Product | ✅ |
| PATCH | `/api/v1/admin/inventory/stock/{variantId}/{locationId}` | ADMIN | — | Đặt `lowStockThreshold` (null = mặc định) | ➕ |
| POST | `/api/v1/admin/inventory/adjustments` | ADMIN | `adjustmentId` trong body | Điều chỉnh kho: `{adjustmentId, variantId, locationId, delta, reason}`; lý do bắt buộc; không cho âm kho thường | ✅ (quy tắc ➕) |
| GET | `/api/v1/admin/inventory/low-stock?locationId=` | ADMIN | — | Danh sách sắp hết | ➕ |
| GET | `/api/v1/admin/inventory/movements?variantId=&from=&to=` | ADMIN | — | Nhật ký kho (người thực hiện, lý do, số dư sau) | ➕ |
| GET | `/api/v1/admin/inventory/locations` | ADMIN | — | Danh sách kho và cửa hàng | ➕ |
| POST | `/internal/v1/reservations/batch` | Order | `(orderId, variantId)` | Giữ chỗ cả đơn, tất cả hoặc không; `NORMAL` hoặc `FLASH_SALE` ⚡ | ✅ |
| POST | `/internal/v1/orders/{orderId}/reservations/confirm` | Order | theo trạng thái | Xác nhận cả đơn, tất cả hoặc không; một dòng đã hết hạn → `RESERVATION_EXPIRED`, không đổi gì | ➕ |
| POST | `/internal/v1/orders/{orderId}/reservations/release` | Order | theo trạng thái | Trả hàng về kho cả đơn: `HELD → RELEASED`, `CONFIRMED → RESTOCKED`, còn lại bỏ qua | ✅ |
| POST | `/internal/v1/reservations/{reservationId}/confirm`, `.../release` | Order (sửa lỗi) | theo trạng thái | Thao tác trên từng giữ chỗ | ✅ |
| POST | `/internal/v1/flash-allocations` | Flash Sale | `campaignItemId` | Phân bổ từ kho thường sang flash ⚡ | ✅ |
| POST | `/internal/v1/flash-allocations/{campaignItemId}/close` | Flash Sale | theo trạng thái | Đóng phân bổ, trả phần chưa giữ chỗ về kho thường ⚡ | ✅ |

## 5. Order Service

### 5.1 Khách hàng

| Phương thức | Đường dẫn | Idempotency | Mô tả | Trạng thái |
|---|---|---|---|---|
| GET, POST | `/api/v1/cart/items` | — | Xem giỏ, thêm dòng theo biến thể | ✅ |
| PATCH, DELETE | `/api/v1/cart/items/{cartItemId}` | — | Đổi số lượng, xóa dòng | ✅ |
| GET, POST | `/api/v1/addresses` | — | Sổ địa chỉ | ✅ |
| PUT, DELETE | `/api/v1/addresses/{addressId}` | — | Sửa, xóa, đặt mặc định | ✅ |
| GET, POST | `/api/v1/wishlist/items` | — | Yêu thích | ✅ (nên có) |
| DELETE | `/api/v1/wishlist/items/{productId}` | — | Bỏ yêu thích | ➕ (nên có) |
| POST | `/api/v1/orders` | `Idempotency-Key` + `request_hash` | Đặt hàng từ giỏ (COD hoặc online) | ✅ |
| POST | `/api/v1/orders/flash-sale` | `Idempotency-Key` | Đặt hàng Flash Sale ⚡ | ✅ |
| GET | `/api/v1/orders`, `/api/v1/orders/{orderId}` | — | Lịch sử đơn; chi tiết kèm `orderStatus`, `paymentStatus`, vận đơn, `displayStatus`, `allowedActions` | ✅ |
| GET | `/api/v1/orders/{orderId}/tracking` | — | Dòng thời gian trạng thái | ✅ |
| POST | `/api/v1/orders/{orderId}/cancel` | theo trạng thái | Hủy trong cửa sổ hủy; ngoài cửa sổ → `409 ORDER_NOT_CANCELLABLE` | ✅ |
| POST | `/api/v1/orders/{orderId}/payments` | `Idempotency-Key` | Bắt đầu thanh toán online/chuyển khoản: tạo attempt `INITIATED`, trả `paymentReference` và đường dẫn cổng giả lập | ➕ |
| GET | `/api/v1/mock-gateway/{paymentReference}` | — | Trang cổng thanh toán giả lập (số tiền, mã đơn) 🛠 | ➕ |
| POST | `/api/v1/mock-gateway/{paymentReference}/approve`, `.../decline` | theo `paymentReference` | Khách chọn kết quả; cổng giả lập ký HMAC và gửi callback 🛠 | ➕ |
| POST | `/api/v1/payments/mock-callback` | theo `paymentReference` | Callback giả lập, header `X-Signature`; sai chữ ký → `401 INVALID_SIGNATURE` | ✅ |
| POST | `/api/v1/orders/{orderId}/mock-payment` | — | Lối tắt thanh toán cho dev; tắt ngoài dev → `404` 🛠 | ✅ |
| POST | `/api/v1/orders/{orderId}/return-requests` | — | Yêu cầu đổi trả | 🧱 |

### 5.2 Quản trị

| Phương thức | Đường dẫn | Mô tả | Trạng thái |
|---|---|---|---|
| GET | `/api/v1/admin/orders?orderStatus=&paymentStatus=&shipmentStatus=&from=&to=&keyword=` | Hàng đợi xử lý đơn | ✅ |
| GET | `/api/v1/admin/orders/{orderId}`, `.../history` | Chi tiết, lịch sử thay đổi | ✅ |
| POST | `/api/v1/admin/shipments/{shipmentId}/transitions` | `{toStatus, expectedStatus, note}`; sai bảng chuyển → `409 INVALID_STATE_TRANSITION`, lệch trạng thái → `409 STATE_CONFLICT` | ✅ |
| POST | `/api/v1/admin/orders/{orderId}/cancel` | Hủy trong cùng cửa sổ như khách | ✅ |
| POST | `/api/v1/admin/refunds/{refundId}/retry` | Thử lại hoàn tiền thất bại | ✅ |
| GET, POST | `/api/v1/admin/return-requests/**` | Xử lý đổi trả | 🧱 |
| GET | `/api/v1/admin/reports/revenue`, `.../orders-by-status`, `.../top-products` | Báo cáo | ⏳ |
| POST, GET | `/api/v1/admin/coupons/**`, `POST /api/v1/cart/coupon` | Mã giảm giá | ⏳ |

## 6. Flash Sale Service ⚡

| Phương thức | Đường dẫn | Ai gọi | Mô tả | Trạng thái |
|---|---|---|---|---|
| GET | `/api/v1/flash-sales/active` | Khách | Chiến dịch đang chạy (cache 5–10 giây) | ✅ |
| GET | `/api/v1/flash-sales/{campaignId}` | Khách | Chi tiết chiến dịch, item | ✅ |
| GET | `/api/v1/admin/flash-sales` | ADMIN | Danh sách chiến dịch | ➕ |
| POST | `/api/v1/admin/flash-sales` | ADMIN | Tạo chiến dịch `DRAFT` | ✅ |
| POST | `/api/v1/admin/flash-sales/{campaignId}/items` | ADMIN | Thêm item (chỉ khi `DRAFT`) | ✅ |
| POST | `/api/v1/admin/flash-sales/{campaignId}/publish` | ADMIN | Phân bổ qua Inventory; đủ → `SCHEDULED` | ✅ |
| POST | `/api/v1/admin/flash-sales/{campaignId}/close` | ADMIN | Kết thúc hoặc hủy; đóng phân bổ | ✅ |
| GET | `/internal/v1/flash-sales/items/{campaignItemId}/validate` | Order | Snapshot giá sale, khung giờ, giới hạn mỗi người; ngoài giờ → `CAMPAIGN_NOT_ACTIVE` | ✅ |

## 7. Không có API

- **eureka-server:** trang điều khiển (basic auth) để demo.
- **api-gateway:** chỉ định tuyến, kiểm tra JWT, rate limit, gắn `X-Correlation-Id`.
- **notification-worker:** chỉ nghe RabbitMQ.
