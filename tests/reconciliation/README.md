# Đối soát tồn kho (R1–R4)

Chạy sau **mọi** bài test đồng thời và hằng đêm. Cả bốn truy vấn phải trả về **0 dòng**.

```bash
for f in R1 R2 R3 R4; do echo "== $f"; mysql -u root -p < $f.sql; done
```

| Tệp | Kiểm tra |
|---|---|
| `R1.sql` | `stock.flash_available_qty` = `available_qty` của allocation ACTIVE duy nhất |
| `R2.sql` | `stock.reserved_qty` = tổng reservation `HELD` |
| `R3.sql` | `allocation.reserved_qty` = tổng reservation `HELD` của allocation đó |
| `R4.sql` | `user_limit.reserved_qty` = reservation `HELD` của người dùng cho item đó |
