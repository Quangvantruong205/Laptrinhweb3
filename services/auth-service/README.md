# auth-service — Quản lý tài khoản và xác thực

**Database:** `auth_db` — `users`, `roles`, `user_roles`, `refresh_tokens`

**Sở hữu:** tài khoản, mật khẩu đã băm (BCrypt/Argon2), vai trò (`ROLE_USER`, `ROLE_ADMIN`), refresh token (chỉ lưu hash, xoay vòng theo `family_id`, phát hiện dùng lại token đã thu hồi).

**Không sở hữu:** địa chỉ giao hàng, giỏ hàng, đơn hàng (thuộc Order Service).

**API công khai:** `POST /api/v1/auth/{register|login|refresh|logout}`; hồ sơ: `GET/PUT /api/v1/users/me`, `PUT /api/v1/users/me/password` (thu hồi mọi refresh token)

**API admin:** `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/{userId}/status` (`ACTIVE`/`LOCKED`/`DISABLED`; khóa thì thu hồi refresh token)

**Sự kiện:** không có trong MVP. Phase 2: xác minh email, quên mật khẩu, ảnh đại diện (cần thông báo email). Phạm vi: `docs/business/DANH_MUC_NGHIEP_VU.md` §3.1.

**Gọi service khác:** không.

**Package:** `user/`, `role/`, `token/` (phát hành JWT RS256, xoay vòng refresh), `security/`, `config/`.

**Tham chiếu:** báo cáo tuần 1 mục 3.1; `docs/business/DATABASE_DESIGN.md` mục 3.1.
