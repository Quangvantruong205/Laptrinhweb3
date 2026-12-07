# platform-commons

Thư viện **kỹ thuật dùng chung** để 7 service không phải viết lại cùng một đoạn mã hạ tầng. Thêm dependency là đủ: mỗi phần tự bật khi service có thư viện tương ứng (Web MVC, `oauth2-resource-server`, OpenFeign, AMQP).

| Package | Nội dung |
|---|---|
| `error` | `ErrorCode`, `CommonErrorCode`, `ApiException`, `ProblemDetail` RFC 7807, `GlobalExceptionHandler` (COM-01) |
| `logging` | `X-Correlation-Id` → MDC `traceId`, access log, chuyển tiếp qua Feign và header RabbitMQ (COM-02) |
| `security` | Resource server JWT RS256, `CurrentUser` (COM-03); service token cho `/internal/**` (COM-04) |
| `web` | `PageResponse` (COM-09); `Idempotency-Key` (COM-08) |
| `messaging` | Phong bì sự kiện, tiện ích outbox/inbox (COM-06, COM-07; không chứa luật nghiệp vụ) |
| `autoconfigure` | Tự cấu hình và giá trị mặc định chung |

## Mặc định chung

Service ghi đè được trong `application.yml`:

- Actuator chỉ mở `health`, `info`; Jackson dùng UTC; trang mặc định 20 phần tử, tối đa 100.
- Bean `Clock` UTC: dùng `Instant.now(clock)` thay cho `Instant.now()` để test điều khiển được thời gian.
- Địa chỉ Eureka lấy từ `EUREKA_HOST`, `EUREKA_PORT`, `EUREKA_USER`, `EUREKA_PASSWORD`.
- Khóa công khai JWT lấy từ `JWT_PUBLIC_KEY_PATH`, mặc định `../../infrastructure/keys/jwt-public.pem` (tính từ thư mục module, nơi IDE và `./mvnw spring-boot:run` chạy service). Khóa riêng (`AUTH_JWT_PRIVATE_KEY_PATH`, mặc định `jwt-private.pem` cùng thư mục) chỉ auth-service đọc; mặc định đặt ở đây để test thay cả cặp khóa một chỗ.

## Mã lỗi

- Lỗi nghiệp vụ: service khai báo enum riêng implement `ErrorCode` (mã, HTTP status, thông điệp mặc định tiếng Việt), rồi `throw new ApiException(InventoryErrorCode.OUT_OF_STOCK).with("variantId", variantId)`. Giá trị thêm bằng `with()` xuất hiện trong ProblemDetail.
- Mã kỹ thuật dùng chung nằm ở `CommonErrorCode`; bảng mã ở `docs/business/ARCHITECTURE.md` §8.2.
- `@RestControllerAdvice` riêng của service phải có `@Order(0)` để chạy trước handler chung.

## Bảo mật

```yaml
fashion:
  security:
    public-paths:                     # không cần token: "METHOD /pattern" hoặc "/pattern" cho mọi method
      - GET /api/v1/products/**
    service-token:
      secret: ${SERVICE_TOKEN_SECRET_ORDER:}   # ký token khi service này gọi /internal/** của service khác
      trusted-callers:                         # service nào được gọi /internal/** của service này
        order-service: ${SERVICE_TOKEN_SECRET_ORDER:}
```

- `/api/v1/admin/**` cần `ROLE_ADMIN`, đường dẫn khác cần access token hợp lệ (trừ `public-paths` và actuator `health`, `info`).
- `/internal/**` chỉ nhận service token của service có trong `trusted-callers`; secret trống nghĩa là không tin service đó. Viết `trusted-callers` bằng khóa YAML: biến môi trường làm mất dấu `-` trong tên service.
- Người dùng hiện tại: tham số `CurrentUser user` trong controller, hoặc `CurrentUser.require()`. `CurrentUser.currentUserId()` còn trả về `uid` mà service gọi gửi kèm trong lời gọi nội bộ.
- Feign client gọi đường dẫn `/internal/...` tự gắn service token: `aud` là tên Feign client, nên đặt tên client bằng `spring.application.name` của service đích.
- Thay hẳn một chain bằng cách khai báo bean cùng tên: `apiSecurityFilterChain` hoặc `internalSecurityFilterChain`.

## Lưu ý

- Interceptor Feign đọc MDC và SecurityContext của luồng đang gọi. Nếu Resilience4j chạy Feign trên thread pool, đặt `spring.cloud.circuitbreaker.resilience4j.disable-thread-pool=true` hoặc tự chuyển context, nếu không service token mất `uid` và log mất `traceId`.
- Outbox (COM-06): lưu `traceId` vào dòng outbox và đặt lại header `X-Correlation-Id` khi publish; header đã có không bị ghi đè.
- Test của service dùng `libs/platform-test` (Testcontainers, token cho test).

## Quy tắc bắt buộc

- **Không** đặt entity, DTO nghiệp vụ hay luật nghiệp vụ vào thư viện này.
- Mỗi service tự khai báo DTO cho Feign client của mình (phía gọi tự định nghĩa), hợp đồng API ghi ở `docs/api/`.
- Nếu một thay đổi trong thư viện buộc nhiều service phải sửa theo, hãy xem lại: đó là dấu hiệu đang chia sẻ nghiệp vụ.
