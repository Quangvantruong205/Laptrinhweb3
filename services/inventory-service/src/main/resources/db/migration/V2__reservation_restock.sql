-- COD xác nhận giữ hàng ngay khi đặt, nên huỷ đơn trước khi đóng gói phải trả được hàng CONFIRMED về kho
-- (V1 chỉ cho HELD -> RELEASED/EXPIRED). Thêm trạng thái RESTOCKED: reservation CONFIRMED đã trả hàng về tồn kho
-- thường (huỷ trước khi đóng gói, giao thất bại hoàn về, sau này: trả hàng được duyệt), và loại thay đổi RESTOCK.

SET NAMES utf8mb4;

ALTER TABLE reservations DROP CHECK chk_reservation_status;

ALTER TABLE reservations
    ADD COLUMN restocked_at DATETIME(6) NULL AFTER released_at;

ALTER TABLE reservations
    ADD CONSTRAINT chk_reservation_status CHECK (status IN ('HELD', 'CONFIRMED', 'RELEASED', 'EXPIRED', 'RESTOCKED')),
    ADD CONSTRAINT chk_reservation_restocked CHECK ((status = 'RESTOCKED') = (restocked_at IS NOT NULL));

ALTER TABLE inventory_movements DROP CHECK chk_inventory_movement_type;

ALTER TABLE inventory_movements
    ADD CONSTRAINT chk_inventory_movement_type CHECK (movement_type IN (
        'INITIAL_STOCK', 'STOCK_ADJUSTMENT', 'ALLOCATE_FLASH', 'CLOSE_CAMPAIGN',
        'RESERVE_NORMAL', 'RESERVE_FLASH', 'CONFIRM', 'RELEASE', 'EXPIRE', 'RESTOCK'));
