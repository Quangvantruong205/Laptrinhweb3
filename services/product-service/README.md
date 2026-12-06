# product-service — Quản lý sản phẩm

**Database:** `product_db` — `categories`, `products`, `product_variants`, `product_images`, `product_attributes`, `collections`, `collection_products`

**Sở hữu:** danh mục, mẫu sản phẩm, biến thể/SKU (màu + size, giá niêm yết), ảnh, thuộc tính, bộ sưu tập.

**Không sở hữu:** tồn kho, giữ chỗ, lịch Flash Sale.

**API công khai:** `GET /api/v1/categories`, `GET /api/v1/collections/{slug}`, `GET /api/v1/products?...`, `GET /api/v1/products/{slug}`, `GET /api/v1/products/{id}/related` (nên có)

**API admin:** `POST /api/v1/admin/products`, `POST /api/v1/admin/products/{productId}/variants`, `PUT /api/v1/admin/variants/{variantId}`

**API nội bộ:** `POST /internal/v1/variants/batch-get` (id → giá, SKU, màu, size, ảnh, trạng thái)

**Redis cache:** `product:detail:{slug}` (10 phút), `category:tree` (1 giờ); xóa cache khi admin sửa.

**Sự kiện:** không. **Gọi service khác:** không (được Order và Flash Sale gọi).

**Lưu ý:** MVP tìm kiếm bằng `LIKE` trên tên (FULLTEXT bỏ qua từ ngắn như "áo").

**Tham chiếu:** báo cáo tuần 1 mục 3.2; `docs/business/DATABASE_DESIGN.md` mục 3.2.
