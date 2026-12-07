-- Lấy từ đối chiếu ERD (docs/business/DOI_CHIEU_ERD.md), order_items.list_price:
-- list_price = giá niêm yết của biến thể lúc đặt hàng, lưu cạnh unit_price = giá thực trả (giá flash sale hoặc giá
-- thường). Nhờ đó trang đơn hàng hiện được giá gốc và báo cáo tính được tiền giảm: (list_price - unit_price) * quantity.
-- discount_amount để dành cho giảm giá khác (mã giảm giá ở giai đoạn 2).
-- Không lấy: unit_cost_at_sale (không tính giá vốn FIFO), tax_amount (giá bán lẻ đã gồm VAT),
-- coupon_id và recipient_email (giai đoạn 2).

SET NAMES utf8mb4;

ALTER TABLE order_items ADD COLUMN list_price DECIMAL(14,0) NULL AFTER image_url_snapshot;

-- Dòng tạo trước V3: dùng giá đã trả làm giá trị gần đúng nhất (dòng flash sale cũ không biết giá niêm yết thật).
UPDATE order_items SET list_price = unit_price WHERE list_price IS NULL;

ALTER TABLE order_items
    MODIFY COLUMN list_price DECIMAL(14,0) NOT NULL,
    ADD CONSTRAINT chk_order_items_list_price CHECK (list_price >= unit_price);
