# infrastructure

| Thư mục | Nội dung |
|---|---|
| `docker/` | `docker-compose.yml` (MySQL 8.4, Redis 7.4, RabbitMQ 4.4, 8 service Spring và frontend; `flash-sale-service` chạy bằng profile `flash-sale`) · `docker-compose.dev.yml` (chỉ dev: mở cổng hạ tầng trên `127.0.0.1`) · `spring-service.Dockerfile` (image dùng chung cho mọi service Spring) · `frontend.Dockerfile` + `nginx.conf` (build React, Nginx phục vụ trang và chuyển `/api` sang gateway) |
| `mysql/init/` | Tạo 5 database và tài khoản riêng cho từng service (mỗi service chỉ truy cập database của mình); chế độ `DB_ACCOUNT_MODE=single` (dev) hoặc `split` (production-like) |
| `rabbitmq/` | `rabbitmq.conf` (mount thành `conf.d/20-fashion.conf`): ngưỡng bộ nhớ. INF-03 thêm `definitions.json` (exchange `commerce.events`, queue, DLQ) |
| `redis/` | `redis.conf`: `maxmemory 128mb`, `allkeys-lru`, không persistence; mật khẩu truyền bằng `--requirepass` |
| `monitoring/` | Prometheus/Grafana (tùy chọn) |
| `seed/` | Dữ liệu demo: SQL theo từng database. Sản phẩm có hai bản: tham chiếu theciu.vn (mặc định, chỉ dùng nội bộ) và bản công khai ảnh Unsplash. Cách nạp: `seed/README.md` |
| `keys/` | Cặp khóa RS256 cho môi trường dev — **không commit**; sinh bằng `scripts/gen-dev-keys.sh` |

## Chạy hạ tầng lõi (dev)

Chạy mọi lệnh ở **thư mục gốc repo** (trên Windows dùng Git Bash):

```bash
./scripts/init-dev-env.sh                # tạo .env (mật khẩu ngẫu nhiên) + cặp khóa JWT dev; .env đã có thì chỉ thêm biến mới
docker compose up -d mysql redis rabbitmq   # chỉ hạ tầng, để chạy service từ IDE; .env đặt COMPOSE_FILE nên không cần -f
docker compose ps                        # mysql, redis, rabbitmq phải "healthy"
./scripts/check-db-accounts.sh           # INF-02: mỗi tài khoản chỉ vào được database của mình
```

- `COMPOSE_FILE` trong `.env.example` gồm cả `docker-compose.dev.yml`: MySQL `3306`, Redis `6379`, RabbitMQ `5672` và trang quản trị `http://127.0.0.1:15672` chỉ mở trên `127.0.0.1` để chạy service từ IDE. Trùng cổng với MySQL cài sẵn trên máy thì đặt `MYSQL_PORT` (tương tự `REDIS_PORT`, `RABBITMQ_PORT`, `RABBITMQ_MANAGEMENT_PORT`) trong `.env`. Môi trường dùng chung/production bỏ file dev (`.env.prod.example`).
- Tài khoản admin dev: `AUTH_ADMIN_EMAIL` / `AUTH_ADMIN_PASSWORD` trong `.env`; auth-service tạo tài khoản lúc khởi động nếu email chưa đăng ký.
- Script init MySQL chỉ chạy khi volume còn trống. Đổi `DB_ACCOUNT_MODE` hoặc mật khẩu database thì phải xóa volume: `docker compose down -v` (mất dữ liệu).
- Redis không bật persistence: Redis chỉ giữ cache, bộ đếm rate limit và bộ lọc admission, đều dựng lại được từ MySQL; sau khi khởi động lại, khóa bị thiếu dễ phát hiện hơn bộ đếm cũ từ snapshot.
- RabbitMQ đặt `hostname: rabbitmq` cố định vì tên node (và dữ liệu trong volume) phụ thuộc hostname. RabbitMQ không đọc `mem_limit` của container nên `rabbitmq.conf` đặt ngưỡng bộ nhớ tuyệt đối 320 MiB.
- Đã kiểm tra (06/12/2026): 3 container `healthy`; MySQL `time_zone=+00:00`; `check-db-accounts.sh` đạt 30/30 ở `single` và 60/60 ở `split` (`_app` không có quyền DDL); script init chạy đúng cả khi bị *source* (tệp không có quyền thực thi) và dừng trước khi tạo gì nếu thiếu mật khẩu.

## Chạy cả hệ thống bằng Compose (INF-07)

```bash
docker compose up -d --build --wait                  # hạ tầng, eureka, gateway, auth, product, inventory, order, notification, frontend
docker compose --profile flash-sale up -d --wait     # thêm flash-sale-service
docker compose up -d --scale inventory-service=2 --scale product-service=2   # chạy nhiều bản (T16)
docker compose logs -f product-service               # log JSON của mọi bản, service.node.name là id container
docker compose up -d --build product-service         # build lại sau khi sửa mã
docker compose down                                  # dừng và xoá container, giữ volume dữ liệu
```

- Cổng trên máy host, chỉ mở ở `127.0.0.1`: frontend `http://localhost:3000` (`FRONTEND_PORT`), gateway `http://localhost:8080` (`GATEWAY_PORT`), trang Eureka `http://localhost:8761` (`EUREKA_DASHBOARD_PORT`, đăng nhập bằng `EUREKA_USER`/`EUREKA_PASSWORD`). Service nghiệp vụ không publish cổng và không đặt `container_name` nên `--scale` được; gọi chúng qua gateway.
- Frontend trong container gọi `/api` cùng origin, Nginx chuyển sang `api-gateway:8080`: không cần CORS, không dùng `VITE_API_BASE_URL`.
- Mỗi service chỉ nhận đúng biến nó cần (khai báo trong `environment:`), không nạp cả `.env`. Trong mạng Docker, host và cổng cố định: `mysql:3306`, `redis`, `rabbitmq`, `eureka-server`.
- Khoá JWT mount từ `infrastructure/keys/` (đổi bằng `JWT_KEYS_DIR`) vào `/run/secrets`; khoá bí mật chỉ mount vào auth-service.
- `DB_ACCOUNT_MODE=split`: điền thêm `<SVC>_DB_USER=<svc>_app` và `<SVC>_DB_MIGRATION_USER=<svc>_migrate` (có sẵn trong `.env.prod.example`); Compose đưa tài khoản `_app` cho datasource, tài khoản `_migrate` cho Flyway (`SPRING_FLYWAY_USER`).
- Bộ nhớ: `mem_limit` 512m cho service Spring (eureka và notification-worker 384m), heap `-Xmx256m` lấy từ `JAVA_TOOL_OPTIONS` trong `.env`, luôn kèm `-XX:+ExitOnOutOfMemoryError` để Docker khởi động lại thay vì treo.
- `SPRING_PROFILES_ACTIVE=dev,demo`: rút ngắn lease Eureka để instance chết đột ngột rời registry sau khoảng 25 giây (dùng khi demo `--scale` và T14); dừng bình thường thì instance tự huỷ đăng ký ngay.
- Không bật profile `flash-sale` thì gateway trả `503 SERVICE_UNAVAILABLE` cho `/api/v1/flash-sales/**`, các route khác vẫn chạy; tắt hẳn bằng `FASHION_FEATURES_FLASH_SALE_ENABLED=false`.
- Đang chạy service bằng IDE cùng lúc thì đổi `GATEWAY_PORT`, `EUREKA_DASHBOARD_PORT` cho khỏi trùng cổng; hai bên dùng chung database và Redis.
- Đã kiểm tra (07/12/2026): build đủ 9 image; `docker compose --profile flash-sale up -d --scale inventory-service=2 --scale product-service=2 --wait` có 14 container `healthy` sau 34 giây; Eureka thấy 2 bản inventory-service và 2 bản product-service. **T16:** 40 request `GET /api/v1/products` qua gateway chia đúng 20/20 cho hai bản (đếm theo access log `com.fashionshop.platform.access` của từng container). Frontend trong container mở được link sâu, gọi `/api` cùng origin và đăng nhập được; `/internal/**` qua gateway bị chặn (403); dừng flash-sale-service thì gateway trả 503, route khác vẫn 200; tiến trình trong container thoát thì Docker tự khởi động lại; 2000 request với 64 luồng: product-service dùng tối đa 414 MiB/512 MiB, không bị OOM.

## Chạy service trên máy (IDE hoặc mvnw)

```bash
./mvnw install -DskipTests                            # lần đầu và mỗi khi libs/ thay đổi
./mvnw -pl services/eureka-server spring-boot:run     # http://localhost:8761
./mvnw -pl services/product-service spring-boot:run   # thêm -Dspring-boot.run.profiles=demo để thử lease ngắn
```

- Service chạy từ thư mục module tự đọc `.env` ở gốc repo (`spring.config.import`) và khóa công khai ở `infrastructure/keys/`; biến môi trường thật vẫn được ưu tiên. Trong IDE, để working directory là thư mục module (mặc định của IntelliJ).
- `spring-boot:run` cần cả dependency scope test, nên phải `install` các module trong `libs/` trước.
- Đã kiểm tra (06/12/2026): product-service chạy Flyway trên `product_db` và đăng ký Eureka qua basic auth; với profile `demo`, tắt đột ngột thì bị loại khỏi registry sau 23 giây.

## Image cho service Spring

Một Dockerfile multi-stage dùng chung, build từ **thư mục gốc repo**:

```bash
docker build -f infrastructure/docker/spring-service.Dockerfile \
  --build-arg SERVICE=product-service --build-arg PORT=8082 -t fashion-shop-product-service .
```

- `SERVICE` là tên thư mục trong `services/`, `PORT` là cổng của service. Stage build chạy `./mvnw -pl services/<SERVICE> -am package` (bỏ test) với cache Maven của BuildKit; stage chạy dùng JRE 21 Alpine, user thường (UID 1000), dependency và mã nằm ở các layer riêng.
- Mặc định trong image: `-Xmx256m`, `TZ=UTC`, log JSON dạng ECS (`service.name`, `service.node.name` là id container, `traceId`), healthcheck gọi `/actuator/health`. Ghi đè bằng biến môi trường, ví dụ `JAVA_TOOL_OPTIONS`; `LOGGING_STRUCTURED_FORMAT_CONSOLE=` (rỗng) cho log dạng chữ.
- `.dockerignore` chỉ đưa `mvnw`, `.mvn/`, `pom.xml`, `libs/`, `services/` vào build context nên `.env` và khóa không thể lọt vào image. Trong container không có `.env` để import: mọi cấu hình đi qua biến môi trường.
- Compose đặt sẵn biến kết nối cho container (mục trên). Khoá riêng mount vào auth-service phải đọc được với UID 1000. Cổng 8080 của máy đã bị chiếm (Apache, XAMPP...) thì đổi `GATEWAY_PORT`.
- Đã kiểm tra (06/12/2026): `docker build --check` không cảnh báo; chạy đúng lệnh Maven, tách layer rồi chạy `JarLauncher` với biến môi trường của image cho eureka-server, product-service và api-gateway: product-service đăng ký Eureka, request qua Gateway tới product-service giữ `traceId` trong log JSON. Build đầy đủ cả 9 image qua Compose: 07/12/2026.

## Quy tắc triển khai (từ ARCHITECTURE mục 14.1)

- Một Dockerfile multi-stage dùng chung, mỗi service một image; cấu hình qua biến môi trường lấy từ `.env`.
- Mỗi service có `healthcheck`; `depends_on` dùng `condition: service_healthy`; `restart: unless-stopped`.
- Để chạy `--scale inventory-service=2`: **không** đặt `container_name`, **không** publish cổng host cho service nghiệp vụ (chỉ Gateway, frontend, Eureka dashboard).
- Giới hạn bộ nhớ JVM (ví dụ `-Xmx256m`) và `mem_limit`.

## Cấu hình và bí mật

- **Hai mẫu cấu hình:** `.env.example` (development) và `.env.prod.example` (production-like, không có giá trị mặc định dùng được). Sao chép thành `.env` rồi điền; **không commit** `.env`. `.gitignore` chặn `.env.*` (trừ hai mẫu), `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks` và mọi tệp trong `keys/`.
- **Phân biệt môi trường:** `SPRING_PROFILES_ACTIVE=dev|prod`; mỗi service có `application.yml` chung và `application-dev.yml` / `application-prod.yml`. Production tắt `fashion.payment.mock-endpoint.enabled` và job giả lập hãng vận chuyển (chỉ bật khi demo).
- **Tài khoản database:**
  - `single` (dev): mỗi service một tài khoản `<svc>_svc` đủ quyền trên database của mình.
  - `split` (production-like): `<svc>_migrate` (DDL, chỉ Flyway dùng lúc khởi động) và `<svc>_app` (chỉ SELECT/INSERT/UPDATE/DELETE, service chạy dùng; vẫn dùng được `SELECT ... FOR UPDATE SKIP LOCKED`). Đặt `DB_ACCOUNT_HOST` thành dải mạng container thay vì `%`. Cấu hình Spring: `spring.datasource.*` dùng tài khoản `_app`, `spring.flyway.user/password` dùng tài khoản `_migrate`.
  - Script từ chối mật khẩu rỗng hoặc có dấu `'`/`\`.
- **JWT:** khóa riêng chỉ mount vào `auth-service`; các service khác chỉ nhận khóa công khai. Trên máy chủ mount khóa dưới dạng secret chỉ đọc, không nhúng vào image.
- **Quét bí mật:** nên bật `gitleaks` (CI hoặc pre-commit) để chặn commit nhầm.
