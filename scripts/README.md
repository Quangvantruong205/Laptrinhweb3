# scripts

Script hỗ trợ phát triển và demo (ví dụ: khởi động/dừng hệ thống, reset dữ liệu, chạy đối soát, kịch bản demo).
Kịch bản demo nằm ở `docs/business/YEU_CAU_VA_DAP_UNG.md` mục 5; ghi các lệnh demo vào một script ở thư mục này để tập trước ngày bảo vệ.

Chạy từ thư mục gốc repo; trên Windows dùng Git Bash.

| Script | Mục đích |
|---|---|
| `init-dev-env.sh` | Tạo `.env` từ `.env.example`, thay mỗi `CHANGE_ME` bằng giá trị ngẫu nhiên, rồi gọi `gen-dev-keys.sh`. Không ghi đè `.env` đang có |
| `gen-dev-keys.sh` | Sinh cặp khóa RS256 dev vào `infrastructure/keys/` (INF-05); `--force` để sinh lại |
| `check-db-accounts.sh` | Kiểm tra INF-02 từ một container trong mạng Compose: mỗi tài khoản chỉ vào được database của mình, `_app` (chế độ `split`) không có quyền DDL |
| `erd_compare.py` | So ERD tham khảo (`docs/diagrams/reference/`) với lược đồ đang nạp trong MySQL cục bộ; kết quả và quyết định ở `docs/business/DOI_CHIEU_ERD.md` |
