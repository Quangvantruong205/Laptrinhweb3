# Phân tích nghiệp vụ chuyên sâu (từng nghiệp vụ một)

Bản đồ phạm vi của cả 18 nghiệp vụ: `docs/business/DANH_MUC_NGHIEP_VU.md`. Mỗi thư mục là một nghiệp vụ, lưu kết quả phân tích theo khung 20 mục (Business Overview → Edge Cases). Làm tuần tự, mỗi lần một nghiệp vụ.

| Thư mục | Nghiệp vụ | Service chính |
|---|---|---|
| `01-tai-khoan-khach-hang` | Tài khoản và khách hàng | Auth (+ Order: địa chỉ, wishlist) |
| `02-danh-muc-san-pham` | Danh mục và sản phẩm | Product |
| `03-bien-the-mau-size-sku` | Biến thể, màu, size, SKU | Product |
| `04-tim-kiem-loc` | Tìm kiếm và lọc | Product |
| `05-gia-ban-khuyen-mai` | Giá bán và khuyến mãi | Product, Flash Sale |
| `06-gio-hang` | Giỏ hàng | Order |
| `07-checkout-dat-hang` | Checkout và đặt hàng | Order (+ Product, Inventory) |
| `08-thanh-toan` | Thanh toán | Order |
| `09-quan-ly-ton-kho` | Quản lý tồn kho | Inventory |
| `10-flash-sale` | Flash Sale | Flash Sale, Inventory, Order |
| `11-dong-goi-giao-hang` | Đóng gói và giao hàng | Order (giả lập) |
| `12-theo-doi-hanh-trinh-don` | Theo dõi hành trình đơn | Order |
| `13-huy-don` | Hủy đơn | Order, Inventory |
| `14-doi-tra-hoan-tien` | Đổi trả và hoàn tiền | Order (khung MVP, đầy đủ ở Phase 2) |
| `15-quan-tri-he-thong` | Quản trị hệ thống | Tất cả (API admin) |
| `16-thong-bao` | Thông báo | Notification worker |
| `17-thong-ke-bao-cao` | Thống kê và báo cáo | Order, Inventory (Phase 2) |
| `18-danh-gia-san-pham` | Đánh giá sản phẩm (từ ERD tham khảo) | Product (Phase 2) |
