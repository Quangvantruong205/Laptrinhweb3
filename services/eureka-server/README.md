# eureka-server

Máy chủ đăng ký/tra cứu service (Netflix Eureka). Mọi service và Gateway đăng ký bằng tên (`inventory-service`, `order-service`…).

- **Vai trò:** đăng ký và tra cứu instance; không tự cân bằng tải (việc đó do Spring Cloud LoadBalancer ở Gateway và Feign).
- **Bảo mật:** dashboard và REST `/eureka/**` cần basic auth (`EUREKA_USER`, `EUREKA_PASSWORD`; thiếu mật khẩu thì server không khởi động). Service gửi kèm thông tin này trong URL do `platform-commons` dựng từ `EUREKA_*`, nên mật khẩu chỉ dùng ký tự an toàn trong URL. `/eureka/**` không đòi CSRF token; `/actuator/health`, `/actuator/info` mở cho healthcheck.
- **Profile `demo`** (bật cho cả server và service, ví dụ `SPRING_PROFILES_ACTIVE=demo`): server tắt self-preservation, quét 5 giây; service gia hạn mỗi 5 giây, lease 10 giây, lấy registry và làm mới cache LoadBalancer mỗi 5 giây. Instance bị tắt đột ngột biến mất khỏi registry sau khoảng 25 giây (đo ngày 06/12/2026: 23 giây); mặc định là vài phút.
- **Demo:** chạy ≥ 2 instance của Product/Inventory để cho thấy cân bằng tải.
- **Chạy riêng (dev):** `./mvnw -pl services/eureka-server spring-boot:run` rồi mở http://localhost:8761.
- **Tham chiếu:** `docs/business/ARCHITECTURE.md` mục 3 và 14.
