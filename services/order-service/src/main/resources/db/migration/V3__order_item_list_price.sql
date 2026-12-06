-- Flyway migration V3 - Order Service (order_db)
-- Baseline: V1 = schema.sql v2.1, V2 = order/payment/shipment state machines, refunds, returns framework.
-- Source: comparison with the reference ERD (docs/business/DOI_CHIEU_ERD.md), ERD order_items.list_price.
-- Adopted into the MVP:
--   order_items.list_price = the variant's regular (list) price at checkout, snapshotted next to
--   unit_price = the price actually charged (flash sale price, or the regular price).
--   It lets the order page show the original price and lets reports compute the promotional discount:
--   (list_price - unit_price) * quantity. discount_amount stays reserved for other discounts (Phase 2 coupons).
-- Not adopted: unit_cost_at_sale (FIFO costing is out of scope), tax_amount (retail prices include VAT),
--   coupon_id and recipient_email (Phase 2, together with coupons and notifications).

SET NAMES utf8mb4;

ALTER TABLE order_items ADD COLUMN list_price DECIMAL(14,0) NULL AFTER image_url_snapshot;

-- Rows created before V3: the best available value is the price that was charged
-- (for an old flash sale line the real list price is unknown).
UPDATE order_items SET list_price = unit_price WHERE list_price IS NULL;

ALTER TABLE order_items
    MODIFY COLUMN list_price DECIMAL(14,0) NOT NULL,
    ADD CONSTRAINT chk_order_items_list_price CHECK (list_price >= unit_price);
