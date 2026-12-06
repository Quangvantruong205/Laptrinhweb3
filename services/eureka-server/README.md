# eureka-server

Máy chủ đăng ký/tra cứu service (Netflix Eureka). Mọi service và Gateway đăng ký bằng tên (`inventory-service`, `order-service`…).

- **Vai trò:** đăng ký và tra cứu instance; không tự cân bằng tải (việc đó do Spring Cloud LoadBalancer ở Gateway và Feign).
- **Bảo mật:** trang điều khiển bảo vệ bằng basic auth, chỉ mở cổng cho demo.
- **Demo:** chạy ≥ 2 instance của Product/Inventory để cho thấy cân bằng tải; có thể rút ngắn heartbeat/lease ở môi trường demo.
- **Tham chiếu:** `docs/business/ARCHITECTURE.md` mục 3 và 14.
