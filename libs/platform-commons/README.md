# platform-commons

Thư viện **kỹ thuật dùng chung** để 7 service không phải viết lại cùng một đoạn mã hạ tầng.

| Package | Nội dung |
|---|---|
| `error` | Mã lỗi (`ErrorCode`), `ProblemDetail` RFC 7807, `GlobalExceptionHandler` |
| `logging` | `X-Correlation-Id`, MDC, cấu hình log JSON |
| `security` | Kiểm tra JWT (khóa công khai), tạo/kiểm tra service token cho `/internal/**` |
| `web` | Hỗ trợ `Idempotency-Key`, bộ lọc chung |
| `messaging` | Phong bì sự kiện, tiện ích outbox/inbox (không chứa luật nghiệp vụ) |

## Quy tắc bắt buộc

- **Không** đặt entity, DTO nghiệp vụ hay luật nghiệp vụ vào thư viện này.
- Mỗi service tự khai báo DTO cho Feign client của mình (phía gọi tự định nghĩa), hợp đồng API ghi ở `docs/api/`.
- Nếu một thay đổi trong thư viện buộc nhiều service phải sửa theo, hãy xem lại: đó là dấu hiệu đang chia sẻ nghiệp vụ.
