# product-service — Quản lý sản phẩm

**Database:** `product_db` — `categories`, `products`, `product_variants`, `product_images`, `product_attributes`, `collections`, `collection_products` (Flyway V1–V2)

**Sở hữu:** danh mục, mẫu sản phẩm, biến thể/SKU (màu + size, giá niêm yết), ảnh, thuộc tính, bộ sưu tập.

**Không sở hữu:** tồn kho, giữ chỗ, lịch Flash Sale.

## API

Chi tiết tham số và payload: `docs/api/API_CATALOG.md` §3.

| Nhóm | Endpoint |
|---|---|
| Công khai | `GET /api/v1/categories` (cây danh mục) · `GET /api/v1/collections?type=` · `GET /api/v1/collections/{slug}?page=&size=` · `GET /api/v1/products` · `GET /api/v1/products/{slug}` |
| Admin (`ROLE_ADMIN`) | `GET/POST /api/v1/admin/products`, `GET/PUT /api/v1/admin/products/{id}`, `POST /api/v1/admin/products/{id}/variants`, `POST /api/v1/admin/products/{id}/images`, `PUT /api/v1/admin/variants/{id}`, `DELETE /api/v1/admin/images/{id}`, `GET/POST /api/v1/admin/categories`, `PUT /api/v1/admin/categories/{id}`, `GET/POST /api/v1/admin/collections`, `GET/PUT /api/v1/admin/collections/{id}`, `PUT /api/v1/admin/collections/{id}/products` |
| Nội bộ (service token của order, flash-sale, inventory) | `POST /internal/v1/variants/batch-get` (id → giá, SKU, màu, size, ảnh, trạng thái) |

`GET /api/v1/products` nhận `keyword`, `category` (slug, gồm cả danh mục con), `colors`, `sizes` (nhiều giá trị), `minPrice`, `maxPrice`, `onSale`, `sort` (`newest` | `price-asc` | `price-desc` | `best-seller`), `page`, `size` (≤ 100). Chỉ trả sản phẩm `ACTIVE` có ít nhất một biến thể đang bán.

## Quy tắc

- Tìm kiếm bằng `LIKE` trên tên, mỗi từ một điều kiện; collation `utf8mb4_0900_ai_ci` nên không phân biệt dấu và hoa thường ("ao thun" tìm được "Áo thun"). Không dùng FULLTEXT vì parser InnoDB bỏ từ ngắn như "áo".
- Nhãn "New": tạo trong `fashion.product.new-arrival-period` (mặc định 30 ngày). "Bán chạy" và `sort=best-seller` theo thứ tự trong bộ sưu tập `BEST_SELLER` đang bật (admin chọn tay, Q9).
- Trạng thái sản phẩm: `DRAFT` → `ACTIVE` | `ARCHIVED`; `ACTIVE` ⇄ `INACTIVE`; `ACTIVE` | `INACTIVE` → `ARCHIVED`. Biến thể không xoá (order và inventory giữ tham chiếu), chỉ chuyển `INACTIVE` hoặc `OUT_OF_CATALOG`.
- Ảnh gắn biến thể là ảnh của màu đó; ảnh đại diện là ảnh đầu tiên không gắn biến thể.

## Cache Redis (PRD-07)

| Dữ liệu | Khoá | TTL |
|---|---|---|
| Chi tiết sản phẩm | `product:detail:{slug}` | 10 phút, cộng ngẫu nhiên 0–10% |
| Cây danh mục của shop (chỉ danh mục đang hiện) | `category:tree` | 1 giờ, cộng ngẫu nhiên 0–10% |
| Slug không có hoặc chưa mở bán | `product:detail:{slug}` (giá trị rỗng) | 60 giây |

- Xoá cache **sau khi transaction commit**: sửa sản phẩm (xoá cả slug cũ và slug mới), biến thể, ảnh hoặc trạng thái → xoá chi tiết sản phẩm đó; thêm danh mục → xoá cây; sửa danh mục → xoá cây và toàn bộ chi tiết (chi tiết chứa đường dẫn danh mục); đổi bộ sưu tập `BEST_SELLER` → xoá toàn bộ chi tiết (cờ "bán chạy"). Xoá toàn bộ dùng `SCAN`, không dùng `KEYS`.
- Redis lỗi hoặc chậm quá 500 ms: ghi log rồi đọc DB, khách không nhận lỗi; health của service không tính Redis.
- Không dùng `@Cacheable(sync = true)`: Spring Data Redis tính TTL trước khi nạp giá trị nên không đặt được TTL 60 giây cho kết quả "không tìm thấy".
- Sửa DB trực tiếp (nạp lại seed, SQL tay) thì cache cũ còn tới hết TTL. Xoá ngay:

  ```bash
  docker compose exec redis sh -c "redis-cli --scan --pattern 'product:detail:*' | xargs -r redis-cli del; redis-cli del category:tree"
  ```

## Chưa làm

- `GET /api/v1/products/{id}/related`: PRD-08 (nên có). Frontend tạm lấy sản phẩm cùng danh mục qua `GET /products`.

## Chạy và test

```bash
./mvnw -pl services/product-service -am verify   # unit + integration (Testcontainers MySQL, Redis)
```

Dữ liệu demo: `infrastructure/seed/README.md` (bản tham chiếu theciu.vn để đối chiếu nội bộ, bản ảnh Unsplash để công khai).

**Sự kiện:** không. **Gọi service khác:** không (được Order, Inventory và Flash Sale gọi).

**Tham chiếu:** báo cáo tuần 1 mục 3.2; `docs/business/DATABASE_DESIGN.md` mục 3.2.
