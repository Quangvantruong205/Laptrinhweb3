# api-gateway

Điểm vào công khai duy nhất của hệ thống (Spring Cloud Gateway, WebFlux).

- **Route** (`route/`): `CoreRoutes` định tuyến `lb://<tên-service>` theo `docs/api/API_CATALOG.md`. `FlashSaleRoutes` chứa mọi route Flash Sale (`/api/v1/flash-sales/**`, `/api/v1/admin/flash-sales/**`, `/api/v1/orders/flash-sale`) và chỉ bật khi `FASHION_FEATURES_FLASH_SALE_ENABLED=true`; tắt thì các đường dẫn này trả 404, lõi vẫn chạy. **Không bao giờ định tuyến `/internal/**`** (bị chặn ở lớp bảo mật: 401/403).
- **Timeout:** kết nối 2 giây, phản hồi 10 giây (quá thì `504`). GET không kết nối được một instance thì thử lại một lần trên instance khác.
- **JWT** (`security/`): cùng quy tắc với service: khóa công khai RS256, `/api/v1/admin/**` cần `ROLE_ADMIN`, còn lại cần đăng nhập trừ `fashion.security.public-paths`. Danh sách này là hợp các `public-paths` của service: thêm đường dẫn công khai ở service thì thêm cả ở đây.
- **Header người dùng** (`filter/UserHeadersFilter`): xóa `X-User-Id`, `X-User-Roles` do client gửi rồi gắn lại từ JWT đã kiểm tra. Service chỉ dùng để ghi log, phân quyền vẫn bằng JWT.
- **Correlation** (`filter/CorrelationWebFilter`): nhận hoặc tạo `X-Correlation-Id`, chuyển xuống service, trả lại client; ghi access log mỗi request. Service cũng trả `X-Correlation-Id` và `Vary`, nên route gộp các header này lại để client chỉ thấy mỗi giá trị một lần.
- **Lỗi** (`error/`): lỗi do Gateway tạo ra có cùng dạng ProblemDetail với service: `401`/`403`, `404 NOT_FOUND` (không có route), `503 SERVICE_UNAVAILABLE` (không có instance hoặc instance từ chối kết nối), `504 GATEWAY_TIMEOUT`. Lỗi từ service được chuyển nguyên vẹn.
- **CORS:** cho `/api/**` từ các origin trong `FASHION_CORS_ALLOWED_ORIGINS` (mặc định `http://localhost:5173`).
- **Rate limiting** (`ratelimit/`, GW-04): RedisRateLimiter theo user/IP. Redis không tính vào health của Gateway vì rate limit fail-open.
- **Tham chiếu:** `docs/business/ARCHITECTURE.md` mục 9 và 10.2.
