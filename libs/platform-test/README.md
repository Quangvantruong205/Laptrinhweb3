# platform-test

Hạ tầng dùng chung cho test của các service. Thêm với `<scope>test</scope>` (đã có ở 6 service dùng `platform-commons`). Cần Docker đang chạy.

| Lớp | Dùng để |
|---|---|
| `MySqlContainerConfiguration`, `RedisContainerConfiguration`, `RabbitMqContainerConfiguration` | `@Import` vào `@SpringBootTest`: chạy container cùng phiên bản với Compose, Spring Boot tự nối (`@ServiceConnection`), Flyway chạy migration khi khởi động |
| `TestJwts` | Access token đúng định dạng Auth: `user(id)`, `admin(id)`, `token(id, ttl, roles...)` (TTL âm để thử token hết hạn) |
| `TestSecurity` | `serviceToken(caller, audience)` cho `/internal/**`; `passedSecurity()` kiểm tra request đi qua được lớp bảo mật |

Tự áp dụng cho mọi test có thư viện này:

- `fashion.security.jwt.public-key-location` trỏ tới bản PEM tạm của khóa trong `TestJwts` (CI không có cặp khóa), nên service và Gateway kiểm tra token của test bằng chính decoder thật.
- `fashion.auth.jwt.private-key-location` trỏ tới khóa riêng cùng cặp (`TestJwts.privateKeyLocation()`), nên token auth-service ký trong test được mọi decoder chấp nhận.
- `eureka.client.enabled=false`, để instance của test không đăng ký vào Eureka đang chạy trên máy dev.

Ví dụ: `services/*/src/test/java/**/*ApplicationTest.java`. Context giống nhau được Spring dùng lại giữa các lớp test, nên container chỉ khởi động một lần cho mỗi module.
