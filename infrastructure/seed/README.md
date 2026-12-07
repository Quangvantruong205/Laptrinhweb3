# Dữ liệu demo

| File | Database | Nội dung |
|---|---|---|
| `sql/product_db.sql` | product_db | **Mặc định.** Catalogue tham chiếu theo theciu.vn: 8 danh mục gốc và danh mục con (khớp menu frontend), 151 sản phẩm, 737 biến thể, 1185 ảnh, thuộc tính, 10 lookbook, bộ sưu tập "Bán chạy" (BEST_SELLER), "Nổi bật" (FEATURED), "Hàng mới về" (NEW_ARRIVALS) |
| `sql/product_db.demo.sql` | product_db | Bản công khai: cùng danh mục, 32 sản phẩm (31 đang bán, 1 nháp), 202 biến thể, ảnh Unsplash, 6 lookbook, "Bán chạy" và "Nổi bật" |

Tồn kho, tài khoản và đơn mẫu (phần B của INF-08) thêm file `sql/<database>.sql` cùng cách làm.

## Nạp

Bảng do Flyway tạo, nên chạy product-service một lần trước. Sau đó, từ thư mục gốc repo:

```bash
docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot product_db' < infrastructure/seed/sql/product_db.sql
```

- Chạy lại bao nhiêu lần cũng được, và đổi qua lại giữa hai file được: mỗi file xoá các dòng có id thuộc dải seed (bên dưới) rồi chèn lại với id cố định; danh mục được upsert. Dữ liệu admin tạo thêm (id ngẫu nhiên) không bị đụng tới. Đổi file seed thì nạp lại seed tồn kho vì số biến thể khác nhau.
- `created_at` tính lùi từ lúc nạp: bản tham chiếu giữ nhãn "New" đúng các sản phẩm theciu gắn "New" (trong 30 ngày sau khi nạp), các sản phẩm còn lại theo thứ tự "mới nhất" của theciu; bản công khai lùi 0 đến 58 ngày.
- Trang chủ lấy sản phẩm theo bộ sưu tập: FEATURED (8 sản phẩm đầu trang, rồi hai mục "Sản phẩm nổi bật"), BEST_SELLER, NEW_ARRIVALS; admin đổi sản phẩm hoặc thứ tự trong các bộ sưu tập này là đổi trang chủ.

## Quy ước id

Seed của service khác tham chiếu biến thể theo id cố định:

| Bảng | id |
|---|---|
| categories | `10000000-0000-4000-8000-000000000RCC` (R: số danh mục gốc, CC: số danh mục con, 00 là chính danh mục gốc) |
| products | `20000000-0000-4000-8000-000000000PPP` |
| product_variants | `30000000-0000-4000-8000-PPPPCCCCSSSS` (sản phẩm, màu, size, đếm từ 1) |
| product_images | `40000000-0000-4000-8000-0000000PPPII` |
| collections | `50000000-0000-4000-8000-0000000000NN` |
| product_attributes | `60000000-0000-4000-8000-0000000PPPAA` |

SKU có dạng `FS<PPP>-<MÀU>-<SIZE>`, ví dụ `FS001-TRANG-S`, `FS023-DEN-ONESIZE`; sản phẩm không chia màu bỏ phần màu: `FS112-S`.

Khi các database chung một MySQL (môi trường dev), seed tồn kho có thể đọc thẳng biến thể:

```sql
SELECT id, sku FROM product_db.product_variants WHERE id LIKE '30000000-%' AND status = 'ACTIVE';
```

## Ảnh

- `product_db.sql` dùng tên, ảnh sản phẩm và ảnh bìa lookbook của theciu.vn (ảnh lấy thẳng từ máy chủ của theciu), tên màu dịch sang tiếng Việt cho khớp bộ lọc. **Chỉ dùng nội bộ để đối chiếu giao diện**, giống `IMAGE_SOURCE = 'reference'` ở frontend.
- Trước khi demo công khai hoặc triển khai: nạp `product_db.demo.sql` (ảnh Unsplash, giấy phép cho dùng miễn phí) và đặt `IMAGE_SOURCE = 'demo'` trong `frontend/src/shared/config/site.ts`.
- `images/` để dành cho ảnh nhóm tự chụp hoặc tự tạo nếu thay sau này.
