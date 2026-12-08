# Danh mục API

**Phiên bản:** 3.0 (05/12/2026) · **Nguồn chuẩn** cho danh sách endpoint. Chi tiết luồng đơn hàng, mã lỗi riêng và payload tóm tắt: `docs/business/ORDER_LIFECYCLE.md` §9. Sự kiện RabbitMQ: `docs/business/ARCHITECTURE.md` §7.

## 1. Quy ước chung

| Quy ước | Nội dung |
|---|---|
| Tiền tố | `/api/v1/**` — công khai qua Gateway · `/api/v1/admin/**` — chỉ `ROLE_ADMIN` · `/internal/v1/**` — giữa các service, **Gateway không định tuyến**, bắt buộc service token |
| Xác thực | `Authorization: Bearer <JWT>`; các API đọc danh mục, sản phẩm, tồn kho thô, Flash Sale đang chạy không cần đăng nhập |
| Access token | JWT RS256 do Auth cấp: `iss` = `auth-service`, `sub` = UUID người dùng, `roles` = mảng vai trò không có tiền tố `ROLE_` (ví dụ `["USER"]`), `exp` bắt buộc; Gateway và từng service kiểm tra bằng khóa công khai, cho lệch giờ 60 giây |
| Service token | Lời gọi `/internal/v1/**` gửi `Authorization: Bearer <JWT HS256>` ký bằng secret của service gọi: `iss` = tên service gọi, `aud` = tên service đích, `exp` ≤ `iat` + 5 phút, `uid` (tùy chọn) = người dùng đang được phục vụ; service đích chỉ nhận service gọi có trong danh sách tin cậy, sai hoặc thiếu → `401 UNAUTHENTICATED` |
| Correlation | Header `X-Correlation-Id` (8–64 ký tự `A-Z a-z 0-9 . _ -`); thiếu hoặc sai định dạng thì tạo mới; luôn có trong phản hồi và được chuyển tiếp qua Feign, RabbitMQ |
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

Payload:

- `register` `{email, password, fullName, phone?}` → `201`; `login` `{email, password}` và `refresh` `{refreshToken}` → `200`. Cả ba trả `{accessToken, tokenType: "Bearer", expiresIn, refreshToken, refreshExpiresIn, user}` (thời hạn tính bằng giây). Đăng ký xong là đã đăng nhập.
- `user`, cũng là phản hồi của `/users/me` và API admin: `{id, email, fullName, phone, status, roles, createdAt}`; `roles` không có tiền tố `ROLE_`.
- Mật khẩu 8–72 byte UTF-8 (giới hạn của BCrypt). Email lưu chữ thường. SĐT tùy chọn: 10 số, bắt đầu bằng `0`; chuỗi rỗng là xóa.
- `logout` `{refreshToken}` → `204`: kết thúc phiên (họ token) của refresh token đó; thiết bị khác vẫn đăng nhập.
- `PUT /users/me/password` `{currentPassword, newPassword}` → `200` kèm cặp token mới cho thiết bị đang dùng; mọi refresh token cũ bị thu hồi.
- `GET /admin/users?status=&email=&page=&size=`: `email` khớp một phần, tài khoản mới nhất trước. `PATCH /admin/users/{userId}/status` `{status}` → `user`.
- Refresh token sống 7 ngày, mỗi lần refresh trả token mới. Frontend gửi refresh lần lượt: hai request song song cùng một token bị coi là dùng lại và mất cả phiên.

## 3. Product Service

| Phương thức | Đường dẫn | Ai gọi | Mô tả | Trạng thái |
|---|---|---|---|---|
| GET | `/api/v1/categories` | Khách | Cây danh mục đang hiển thị (2 cấp, theo `sortOrder`); cache Redis 1 giờ, xoá khi admin sửa danh mục | ✅ |
| GET | `/api/v1/collections?type=` | Khách | Bộ sưu tập đang hiển thị, lọc theo loại | ➕ |
| GET | `/api/v1/collections/{slug}?page=&size=` | Khách | Thông tin bộ sưu tập và sản phẩm theo thứ tự admin xếp | ✅ |
| GET | `/api/v1/products?keyword=&category=&colors=&sizes=&minPrice=&maxPrice=&onSale=&sort=&page=&size=` | Khách | Tìm kiếm không dấu, lọc, sắp xếp, phân trang | ✅ |
| GET | `/api/v1/products/{slug}` | Khách | Chi tiết: đường dẫn danh mục, ảnh, màu, size, biến thể, thuộc tính; cache Redis 10 phút (không tìm thấy: 60 giây), xoá khi admin sửa | ✅ |
| GET | `/api/v1/products/{productId}/related` | Khách | Sản phẩm liên quan (PRD-08); trong lúc chờ, frontend lấy sản phẩm cùng danh mục con rồi danh mục gốc qua `GET /products` | ⏳ |
| GET | `/api/v1/admin/products?keyword=&status=&categoryId=&page=&size=` | ADMIN | Danh sách quản trị, mọi trạng thái | ➕ |
| GET | `/api/v1/admin/products/{productId}` | ADMIN | Chi tiết quản trị, gồm cả biến thể ngừng bán | ➕ |
| POST | `/api/v1/admin/products` | ADMIN | Tạo sản phẩm (`DRAFT`) | ✅ |
| PUT | `/api/v1/admin/products/{productId}` | ADMIN | Sửa thông tin, đổi trạng thái vòng đời | ➕ |
| POST | `/api/v1/admin/products/{productId}/variants` | ADMIN | Thêm biến thể (màu, size, SKU, giá) | ✅ |
| PUT | `/api/v1/admin/variants/{variantId}` | ADMIN | Sửa giá, mã màu, thứ tự, trạng thái biến thể | ✅ |
| POST | `/api/v1/admin/products/{productId}/images` | ADMIN | Thêm ảnh bằng URL (theo sản phẩm hoặc theo màu) | ➕ |
| DELETE | `/api/v1/admin/images/{imageId}` | ADMIN | Gỡ ảnh → `204` | ➕ |
| GET, POST, PUT | `/api/v1/admin/categories`, `/api/v1/admin/categories/{categoryId}` | ADMIN | Cây đầy đủ (cả danh mục ẩn), tạo, sửa | ➕ |
| GET, POST, PUT | `/api/v1/admin/collections`, `/api/v1/admin/collections/{collectionId}` | ADMIN | Danh sách, chi tiết (kèm `productIds`), tạo, sửa | ➕ |
| PUT | `/api/v1/admin/collections/{collectionId}/products` | ADMIN | Thay toàn bộ danh sách sản phẩm, giữ thứ tự gửi lên | ➕ |
| POST | `/internal/v1/variants/batch-get` | Order, Inventory, Flash Sale | id → snapshot giá, SKU, màu, size, ảnh, trạng thái | ✅ |
| GET, POST | `/api/v1/products/{productId}/reviews` | Khách / USER | Đánh giá sản phẩm | ⏳ |

Payload và quy tắc (đã có test tích hợp, `services/product-service`):

- **Tìm kiếm** `GET /products`: chỉ trả sản phẩm `ACTIVE` còn biến thể `ACTIVE` và thuộc danh mục đang hiển thị.
  - `category` là slug; danh mục gốc gồm cả danh mục con; slug không tồn tại → trang rỗng.
  - `keyword` (≤ 100 ký tự) khớp tên, không phân biệt dấu, hoa thường hay thứ tự từ; mọi từ đều phải có. `%`, `_` được hiểu là ký tự thường.
  - `colors`, `sizes` nhận nhiều giá trị (lặp tham số hoặc ngăn bằng dấu phẩy, tối đa 20). Màu, size và khoảng giá phải cùng thuộc **một** biến thể đang bán.
  - `onSale=true`: có biến thể `compareAtPrice > price`.
  - `sort` = `newest` (mặc định) · `price-asc` · `price-desc` · `best-seller` (thứ tự trong bộ sưu tập `BEST_SELLER`, phần còn lại mới nhất trước).
  - `minPrice > maxPrice` → `400 VALIDATION_FAILED` (trường `minPrice`); `sort`, `onSale` sai kiểu → `400 BAD_REQUEST`.
- **Thẻ sản phẩm** (phần tử của danh sách và bộ sưu tập): `{id, slug, name, minPrice, maxPrice, compareAtPrice, thumbnailUrl, colors[{name, hex, imageUrl}], newArrival, bestSeller}`.
  - `compareAtPrice` chỉ có khi đang giảm giá: giá gốc của biến thể rẻ nhất.
  - `newArrival`: tạo trong 30 ngày (`fashion.product.new-arrival-period`). `bestSeller`: nằm trong bộ sưu tập `BEST_SELLER` đang hiển thị.
- **Chi tiết** `GET /products/{slug}`: các trường của thẻ, không có `thumbnailUrl`, thêm:
  - `description`, `categoryPath[{id, slug, name}]` (gốc → lá), `attributes[{name, value}]`.
  - `images[{id, url, altText, color}]`: chỉ ảnh chung và ảnh của màu đang bán.
  - `sizes`: thứ tự XS → XXL, size số, FREE, ONE_SIZE.
  - `variants[{id, sku, color, colorHex, size, price, compareAtPrice}]`: theo màu rồi theo size; `compareAtPrice` chỉ có khi lớn hơn `price`.
  - Sản phẩm `DRAFT`, `INACTIVE`, `ARCHIVED` hoặc hết biến thể bán → `404 NOT_FOUND`.
  - Biến thể không chia màu hoặc size mang `color = "DEFAULT"`, `size = "ONE_SIZE"`; giao diện ẩn ô chọn tương ứng.
- **Bộ sưu tập**: `GET /collections` → `[{id, slug, name, description, type, coverImageUrl, createdAt}]` theo `sortOrder`, với `type` ∈ `MANUAL` (lookbook), `NEW_ARRIVALS`, `BEST_SELLER`, `FEATURED`. `GET /collections/{slug}` → các trường đó và `products` (trang thẻ sản phẩm, mặc định `size=20`), bỏ qua sản phẩm không bán được. Bộ sưu tập ẩn → `404`. Trang chủ dựng từ bộ sưu tập `FEATURED` (16 sản phẩm đầu), `BEST_SELLER`, `NEW_ARRIVALS` đang bật, theo thứ tự admin xếp.
- **Admin sản phẩm**:
  - `POST`, `PUT /admin/products` nhận `{categoryId, name, slug?, description?, attributes?[{name, value}], status?}`. Thiếu `slug` thì sinh từ tên (bỏ dấu, trùng thì thêm `-2`, `-3`); slug gửi lên bị trùng → `409 SLUG_ALREADY_EXISTS`.
  - Khi sửa, `attributes` null là giữ nguyên, gửi mảng là thay toàn bộ. Khóa thuộc tính dạng `^[a-z][a-z0-9_]*$`; frontend có nhãn cho `material`, `fit`, `composition`, `design_detail`, `origin`, `care`.
  - Vòng đời: `DRAFT → ACTIVE | ARCHIVED`, `ACTIVE ⇄ INACTIVE`, `ACTIVE | INACTIVE → ARCHIVED`. Chuyển sai → `409 INVALID_STATE_TRANSITION`; lên `ACTIVE` khi chưa có biến thể bán → `409 NO_ACTIVE_VARIANT`; sửa sản phẩm, biến thể, ảnh của sản phẩm `ARCHIVED` → `409 PRODUCT_ARCHIVED`.
  - `GET /admin/products` tìm theo SKU hoặc tên không dấu; mỗi dòng `{id, categoryId, slug, name, status, variantCount, activeVariantCount, minPrice, thumbnailUrl, updatedAt}`.
- **Biến thể**: `POST .../variants` `{sku, color?, colorHex?, size?, price, compareAtPrice?, sortOrder?}`.
  - SKU, size được viết hoa. Màu trùng tên không phân biệt hoa thường thì dùng lại tên và mã màu đã có. Thiếu màu, size → `DEFAULT`, `ONE_SIZE`.
  - SKU trùng (kể cả ở sản phẩm khác) → `409 SKU_ALREADY_EXISTS`; trùng cặp màu + size → `409 VARIANT_ALREADY_EXISTS`; `compareAtPrice` phải ≥ `price`.
  - `PUT /admin/variants/{id}` `{price, compareAtPrice?, colorHex?, sortOrder?, status}`: SKU, màu, size không đổi được vì kho và đơn hàng tham chiếu. `status` ∈ `ACTIVE`, `INACTIVE`, `OUT_OF_CATALOG` (ngừng hẳn); tắt biến thể bán cuối cùng thì sản phẩm biến mất khỏi trang khách.
- **Ảnh**: `POST .../images` `{url, altText?, color?, sortOrder?}`. URL phải là `http(s)://`; `color` phải là màu của một biến thể, không có thì là ảnh chung; thiếu `sortOrder` thì xếp cuối.
- **Danh mục, bộ sưu tập (admin)**: tối đa 2 cấp, cha phải là danh mục gốc (lỗi ở trường `parentId`). `PUT` danh mục bắt buộc `status`, giữ slug khi không gửi. `PUT /admin/collections/{id}` là **thay toàn bộ**: thiếu `type` thành `MANUAL`, thiếu `active` thành `true`. `PUT .../products` `{productIds}` (≤ 200, không trùng, phải tồn tại).
- **Batch-get nội bộ**: `{variantIds}` (1–100) → `{items}` theo thứ tự gửi, bỏ id trùng. Mỗi phần tử gồm `{variantId, productId, productSlug, productName, sku, color, colorHex, size, price, compareAtPrice, imageUrl, variantStatus, productStatus, purchasable}`; `imageUrl` là ảnh của màu, không có thì ảnh đại diện. Id không tồn tại → `422 INVALID_VARIANT`, danh sách id lỗi ở thuộc tính `variantIds`.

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
