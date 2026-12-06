# flash-sale-service — Chiến dịch giảm giá nhanh (có thể tách rời)

**Database:** `flashsale_db` — `flash_sale_campaigns`, `flash_sale_items`

**Sở hữu:** lịch và trạng thái chiến dịch (`DRAFT → SCHEDULED → ACTIVE → ENDED/CANCELLED`), danh sách biến thể tham gia, giá sale, số lượng dự kiến, giới hạn mua mỗi người, `allocation_status` (`PENDING/ALLOCATED/FAILED/CLOSED`).

**Không sở hữu:** tồn kho vật lý, reservation (thuộc Inventory).

**API công khai:** `GET /api/v1/flash-sales/active`, `GET /api/v1/flash-sales/{campaignId}`

**API admin:** `POST /api/v1/admin/flash-sales`, `POST .../{campaignId}/items`, `POST .../{campaignId}/publish`, `POST .../{campaignId}/close`

**API nội bộ:** `GET /internal/v1/flash-sales/items/{campaignItemId}/validate`

**Gọi service khác:** Inventory (`POST /internal/v1/flash-allocations`, `.../{campaignItemId}/close`). Package `allocationcoordinator` **điều phối** (quyết định, gọi, lưu `allocation_status`, thử lại) và **không** ghi tồn kho; việc thực thi nằm ở `inventory-service/flashsale/allocation`.

**Tác vụ nền:** scheduler `SCHEDULED → ACTIVE` lúc `starts_at`, `ACTIVE → ENDED` lúc `ends_at`; thử lại item `FAILED`.

**Tách rời:** xem `docs/flash-sale/README.md`. Chạy bằng profile Compose `flash-sale`.

**Tham chiếu:** báo cáo tuần 1 mục 3.5; `docs/business/ARCHITECTURE.md` mục 5.3, 5.5.

**Quyền sở hữu dữ liệu:** service này chỉ ghi `flashsale_db`. Allocation, giới hạn mua theo người dùng và bucket `flash_available_qty` thuộc Inventory (xem `docs/business/DATABASE_DESIGN.md` mục 3.6). Item của chiến dịch **bất biến** sau khi chiến dịch rời `DRAFT` (`planned_qty`, `max_qty_per_user`, `sale_price`); allocation `ACTIVE` ngay khi publish, nên Order phải gọi `validate` trước mọi giữ chỗ `FLASH_SALE`.
