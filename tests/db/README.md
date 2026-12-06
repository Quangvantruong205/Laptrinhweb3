# tests/db — kiểm thử mức database

`test_order_lifecycle_db.py` kiểm tra migration V1 → V2 → V3 và các quy tắc vòng đời đơn hàng ngay trên MySQL 8 thật:

| Nhóm | Nội dung |
|---|---|
| A | Dữ liệu tạo bằng V1 đi qua V2 với đúng ánh xạ (21 tổ hợp trạng thái cũ), giữ nguyên `updated_at` |
| B | Ma trận `order_status × payment_status`, trường bắt buộc khi hủy/hoàn tất, `payment_attempts` (COD, VOIDED), `shipments`, `order_status_history`, `return_requests`, `refunds`, ràng buộc kho V2 |
| C | Hủy đơn đua với đóng gói (compare-and-set), 200 lần: đúng một bên thắng, trạng thái cuối nhất quán |
| D | Giao dịch trả hàng về kho (thường + flash), idempotency, 10 sự kiện hủy trùng song song, xác nhận đua với hủy |
| A2 | Dữ liệu ghi bằng V2 đi qua V3: `list_price` được gán, movement cũ có tham chiếu, điều chỉnh cũ đánh dấu `UNKNOWN_BEFORE_V3` |
| E | Truy vấn đối soát O1–O5 (0 dòng trên dữ liệu đúng, bắt được dữ liệu sai) |
| F | V3: trạng thái tồn kho theo ngưỡng, ràng buộc nhật ký kho, điều chỉnh kho idempotent và không âm kho khi chạy song song, `list_price` |

## Chạy

> **Cảnh báo:** script xóa và tạo lại 5 database dịch vụ. Chỉ chạy trên MySQL cục bộ dùng một lần.

```bash
pip install pymysql
export MYSQL_SOCKET=/var/run/mysqld/mysqld.sock   # mặc định; MySQL cần cho user root vào bằng socket
python3 tests/db/test_order_lifecycle_db.py       # in PASS/FAIL, thoát mã 1 nếu có ca lỗi
```

Kết quả lần chạy khi soạn tài liệu: **131/131 đạt** trên MySQL 8.0.46.
Đây là kiểm thử **tầng database**; các bài kiểm thử luồng qua API (T18–T60 trong `docs/business/ORDER_LIFECYCLE.md` và `ARCHITECTURE.md` §16.2) cần viết khi có mã service.
