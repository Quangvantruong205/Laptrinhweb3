# api-gateway

Điểm vào công khai duy nhất của hệ thống (Spring Cloud Gateway).

- **Trách nhiệm:** định tuyến `lb://<tên-service>`, CORS, kiểm tra JWT, **rate limiting** (RedisRateLimiter, token bucket), gắn `X-Correlation-Id`, xóa các header nội bộ trước khi chuyển tiếp.
- **Chỉ định tuyến `/api/**`. Không bao giờ định tuyến `/internal/**`.**
- **Package:** `filter/` (correlation id, JWT), `ratelimit/` (KeyResolver theo user/IP), `route/` (khai báo route), `error/`, `security/`.
- **Flash Sale (có thể tách):** route `/api/v1/flash-sales/**`, `/api/v1/orders/flash-sale` và ngưỡng rate limit riêng đặt trong `route/FlashSaleRoutes` với `@ConditionalOnProperty("fashion.features.flash-sale.enabled")`.
- **Tham chiếu:** `docs/business/ARCHITECTURE.md` mục 9 và 10.2.
