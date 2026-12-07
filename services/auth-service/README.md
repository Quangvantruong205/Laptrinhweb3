# auth-service — Quản lý tài khoản và xác thực

Cổng mặc định `8081`. **Database:** `auth_db` (`users`, `roles`, `user_roles`, `refresh_tokens`); Flyway V1 (lược đồ), V2 (hai vai trò).

**Sở hữu:** tài khoản, mật khẩu đã băm, vai trò (`ROLE_USER`, `ROLE_ADMIN`), refresh token. **Không sở hữu:** địa chỉ, giỏ hàng, đơn hàng (Order Service). **Gọi service khác:** không. **Sự kiện:** không có trong MVP.

## API

Hợp đồng và payload: `docs/api/API_CATALOG.md` §2. Mã lỗi: `docs/business/ARCHITECTURE.md` §8.2.

| Endpoint | Hành vi |
|---|---|
| `POST /api/v1/auth/register` | `201`, đăng nhập luôn (trả cặp token như login) |
| `POST /api/v1/auth/login` | Sai email hay sai mật khẩu đều `401 INVALID_CREDENTIALS`, cùng lượng việc BCrypt; tài khoản không `ACTIVE` → `403` (chỉ báo khi mật khẩu đúng) |
| `POST /api/v1/auth/refresh` | Xoay vòng; token đã xoay vòng bị gửi lại → thu hồi cả họ, `401 INVALID_REFRESH_TOKEN` |
| `POST /api/v1/auth/logout` | Cần access token; thu hồi họ token của refresh token gửi lên nếu thuộc người gọi; luôn `204` |
| `GET/PUT /api/v1/users/me` | Hồ sơ: họ tên, SĐT |
| `PUT /api/v1/users/me/password` | Thu hồi mọi refresh token, cấp cặp mới cho thiết bị đang dùng |
| `GET /api/v1/admin/users` | Lọc `status`, `email` (khớp một phần), phân trang, mới nhất trước |
| `PATCH /api/v1/admin/users/{userId}/status` | `LOCKED`/`DISABLED` thu hồi mọi refresh token; access token đã cấp còn hiệu lực tối đa 15 phút |

## Token và mật khẩu

- **Access token:** JWT RS256, claim `iss`, `sub`, `roles`, `iat`, `exp` (15 phút, `JWT_ACCESS_TTL_MINUTES`). Khóa riêng: `AUTH_JWT_PRIVATE_KEY_PATH` (mặc định `../../infrastructure/keys/jwt-private.pem`). Service không khởi động nếu khóa riêng không cùng cặp với khóa công khai mà Gateway và các service dùng.
- **Refresh token:** 32 byte ngẫu nhiên (base64url), chỉ lưu SHA-256; 7 ngày (`JWT_REFRESH_TTL_DAYS`). Mỗi lần đăng nhập mở một họ (`family_id`). Khi refresh, bản ghi bị khóa (`SELECT … FOR UPDATE`) nên hai request cùng một token không thể cùng thành công.
- **Mật khẩu:** BCrypt, 8–72 byte UTF-8; dài hơn bị từ chối thay vì cắt bớt.

## Tài khoản admin

Không seed bằng migration. Lúc khởi động, nếu `AUTH_ADMIN_EMAIL` và `AUTH_ADMIN_PASSWORD` có giá trị và email chưa đăng ký, service tạo tài khoản có `ROLE_USER` + `ROLE_ADMIN`. Email đã tồn tại thì giữ nguyên, không tự cấp quyền admin. `scripts/init-dev-env.sh` sinh mật khẩu ngẫu nhiên vào `.env`.

## Package

`token/` (đăng ký, đăng nhập, phát hành JWT, xoay vòng refresh), `user/` (hồ sơ, admin, tạo tài khoản admin), `role/`, `security/` (BCrypt, khóa ký JWT), `config/`, `common/` (mã lỗi). Mỗi package chia `api/`, `application/`, `domain/`, `infrastructure/`.

## Chạy và kiểm thử

- `./mvnw -pl services/auth-service spring-boot:run` sau `docker compose up -d` và `./scripts/init-dev-env.sh`.
- `./mvnw -pl services/auth-service verify`: 32 test, MySQL bằng Testcontainers: luồng token, T58 (đổi mật khẩu), T59 (khóa tài khoản), refresh đồng thời, token hết hạn (`MutableClock`), lọc và phân trang admin.
- Đã kiểm tra (07/12/2026) qua Gateway: đăng ký → hồ sơ → refresh và gửi lại token cũ → logout → admin khóa/mở khóa → CORS preflight; database chỉ chứa hash BCrypt và SHA-256.

## Ngoài phạm vi MVP

Xác minh email, quên mật khẩu, khóa tạm khi sai mật khẩu nhiều lần (Q8: chỉ rate limit ở Gateway), dọn refresh token đã hết hạn (bảng tăng dần; thêm job xóa định kỳ khi cần).
