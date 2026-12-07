-- Hai quyền của MVP, id cố định để mọi môi trường giống nhau. Tài khoản admin không seed ở đây:
-- auth-service tạo lúc khởi động từ AUTH_ADMIN_EMAIL / AUTH_ADMIN_PASSWORD để không lưu mật khẩu trong Git.

SET NAMES utf8mb4;

INSERT INTO roles (id, role_code, description) VALUES
    ('00000000-0000-0000-0000-000000000001', 'ROLE_USER', 'Khách hàng'),
    ('00000000-0000-0000-0000-000000000002', 'ROLE_ADMIN', 'Quản trị viên');
