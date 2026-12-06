# Flash Sale — phạm vi, điểm chạm và phương án tách rời

Thầy gợi ý: nếu Flash Sale quá lớn có thể tách ra. Tài liệu này giúp tách **mà không làm vỡ phần lõi** và không đổi các quyết định thiết kế đã chốt.

## 1. Vì sao Flash Sale là phần lớn

Flash Sale đụng tới 4 nơi, không chỉ một service: `flash-sale-service` (lịch, giá, giới hạn), Inventory (allocation, giới hạn mua, giữ chỗ loại `FLASH_SALE`, khóa 3 tầng), Order (endpoint `orders/flash-sale`), Gateway (route + rate limit riêng), cộng frontend và các test T1, T2, T11, T13 cùng test tải.

## 2. Bản đồ điểm chạm

| Nơi | Thành phần thuộc Flash Sale | Cách cô lập |
|---|---|---|
| `services/flash-sale-service` | Toàn bộ service, DB `flashsale_db`; package `allocationcoordinator` (điều phối, không ghi tồn kho) | Service riêng, profile Compose `flash-sale` |
| `services/inventory-service` | package `flashsale/allocation`, `flashsale/userlimit`; nhánh `FLASH_SALE` trong `reservation/`; API `flash-allocations` | `@ConditionalOnProperty("fashion.features.flash-sale.enabled")`; giữ chỗ dùng interface `ReservationStrategy` (Normal / FlashSale) |
| `services/order-service` | `checkout/flashsale/`, `client/FlashSaleClient`, `POST /api/v1/orders/flash-sale` | Cùng công tắc; lõi checkout không phụ thuộc package này |
| `services/api-gateway` | `route/FlashSaleRoutes`, ngưỡng rate limit flash-sale | Cùng công tắc |
| `frontend` | `features/flash-sale`, `features/admin/flash-sale` | Cờ `VITE_FEATURE_FLASH_SALE` |
| `tests` | `concurrency/flash-sale`, `load/k6/flash-sale` | Thư mục riêng |
| **Database (điểm ràng buộc)** | `inventory_db.flash_sale_allocations`, `flash_sale_user_limits`, cột `inventory_stock.flash_available_qty`, FK từ `reservations` | **Giữ nguyên trong migration lõi V1** (rỗng/0 khi tắt) để không phải đổi lược đồ đã kiểm chứng |

## 3. Ba mức tách (chọn theo thời gian còn lại)

| Mức | Nội dung | Khi nào dùng |
|---|---|---|
| **A. Làm sau (khuyến nghị)** | Cùng repository, làm ở tuần 8–9 sau khi lõi chạy (kể cả đóng gói/giao hàng); tắt bằng công tắc nếu chưa kịp | Mặc định |
| **B. Tách repository/đề tài riêng** | Chuyển `flash-sale-service`, các package `flashsale/`, test và tài liệu sang repo riêng; lõi vẫn chạy nhờ công tắc `false` | Thầy yêu cầu tách hẳn |
| **C. Chỉ giữ thiết kế** | Không cài đặt; giữ tài liệu (đã có sơ đồ, luồng, giao dịch, test) như phần mở rộng | Lõi chậm tiến độ |

## 4. Hợp đồng tách rời (chỉ 3 điểm giao tiếp)

1. Flash Sale → Inventory: `POST /internal/v1/flash-allocations`, `POST /internal/v1/flash-allocations/{campaignItemId}/close`
2. Order → Flash Sale: `GET /internal/v1/flash-sales/items/{campaignItemId}/validate`
3. Order → Inventory: `POST /internal/v1/reservations/batch` với `reservationType = FLASH_SALE`

Không có sự kiện RabbitMQ riêng cho Flash Sale. Nếu giữ nguyên 3 hợp đồng này, hai bên có thể phát triển độc lập.

## 5. Cổng quyết định

**Cuối tuần 7** (sau phần đóng gói/giao hàng): nếu phần lõi (checkout thường, COD, hủy đơn, đóng gói/giao hàng, worker hết hạn, outbox/inbox) đã đạt test **T3–T8, T18–T35 và T49**, tiếp tục mức A. Nếu chưa, chuyển sang mức B hoặc C và dùng tuần 8–9 để hoàn thiện lõi, báo cáo và test tải của lõi.

## 6. Phần lõi vẫn phải chạy khi tắt Flash Sale

Duyệt sản phẩm, giỏ hàng, checkout thường, COD, thanh toán giả lập, hết hạn giữ chỗ, đóng gói – giao hàng – theo dõi, hủy đơn (kể cả trả hàng về kho), admin sản phẩm/tồn kho/đơn hàng, rate limit, cache, Eureka + Gateway, RabbitMQ outbox/inbox — tức là mọi yêu cầu đề bài ngoài chủ đề Flash Sale.

## 7. Quyền sở hữu dữ liệu và trách nhiệm

Flash Sale tách ở mức **code/feature**, **chưa** tách hoàn toàn ở mức database. Không bảng nào có hai service cùng ghi:

| Thành phần | Chủ sở hữu | Vai trò của Flash Sale |
|---|---|---|
| `flash_sale_campaigns`, `flash_sale_items` (`allocation_status`) | Flash Sale | Chủ sở hữu |
| `flash_sale_allocations`, `flash_sale_user_limits`, `inventory_stock.flash_available_qty`, reservation `FLASH_SALE` | **Inventory** | Chỉ yêu cầu qua API nội bộ |

- `allocationcoordinator` (Flash Sale) **điều phối**: quyết định cấp bao nhiêu cho item nào, gọi Inventory, lưu `allocation_status`, thử lại. `flashsale/allocation` (Inventory) **thực thi** trên tồn kho thật.
- Item của chiến dịch **bất biến** khi đã rời `DRAFT` (`planned_qty`, `max_qty_per_user`, `sale_price`).
- Hủy đơn Flash Sale đã xác nhận: hàng về kho **thường**, allocation `sold → released`, hạn mức mua được hoàn (`ORDER_LIFECYCLE.md` mục 6.4.1).
- Lý do không chuyển allocation/user limit sang `flashsale_db` và các phương án đã cân nhắc: `docs/business/DATABASE_DESIGN.md` mục 3.6.
