-- Lấy từ đối chiếu ERD (docs/business/DOI_CHIEU_ERD.md):
-- 1. inventory_stock.low_stock_threshold: ngưỡng sắp hết hàng; NULL thì dùng fashion.inventory.low-stock-default.
-- 2. inventory_movements.actor_type / actor_id / note: ai thay đổi và vì sao; điều chỉnh tay phải có admin và lý do.
-- 3. inventory_movements.reference_id thành NOT NULL để mọi thay đổi đều chống trùng qua UNIQUE (reference_type,
--    reference_id, movement_type); điều chỉnh tay dùng id do client sinh (reference_type = 'ADJUSTMENT').
-- Không lấy: inventory_batches, unit_cost, batch_id (không tính giá vốn FIFO).

SET NAMES utf8mb4;

ALTER TABLE inventory_stock
    ADD COLUMN low_stock_threshold INT NULL AFTER reserved_qty,
    ADD CONSTRAINT chk_inventory_stock_low_threshold CHECK (low_stock_threshold IS NULL OR low_stock_threshold >= 0);

-- Thay đổi ghi trước V3 có thể chưa có reference, gán cho mỗi dòng một giá trị riêng.
UPDATE inventory_movements SET reference_id = UUID() WHERE reference_id IS NULL;

ALTER TABLE inventory_movements
    MODIFY COLUMN reference_id CHAR(36) NOT NULL,
    ADD COLUMN actor_type VARCHAR(20) NOT NULL DEFAULT 'SYSTEM' AFTER after_reserved,
    ADD COLUMN actor_id VARCHAR(64) NULL COMMENT 'Admin user id, or the service/worker name for SYSTEM' AFTER actor_type,
    ADD COLUMN note VARCHAR(500) NULL COMMENT 'Reason; mandatory for STOCK_ADJUSTMENT' AFTER actor_id;

-- Điều chỉnh ghi trước V3 chưa có người làm và lý do: đánh dấu là không rõ thay vì bịa ra, để thêm được CHECK
-- bên dưới và nhật ký vẫn trung thực.
UPDATE inventory_movements
SET actor_type = 'ADMIN',
    actor_id   = 'UNKNOWN_BEFORE_V3',
    note       = 'Recorded before V3: actor and reason unknown'
WHERE movement_type = 'STOCK_ADJUSTMENT';

ALTER TABLE inventory_movements
    ADD CONSTRAINT chk_inventory_movement_actor CHECK (actor_type IN ('SYSTEM', 'ADMIN')),
    ADD CONSTRAINT chk_inventory_movement_adjustment CHECK (
        movement_type <> 'STOCK_ADJUSTMENT' OR
        (actor_type = 'ADMIN' AND actor_id IS NOT NULL AND note IS NOT NULL AND CHAR_LENGTH(TRIM(note)) > 0));
