-- Flyway migration V2 - Inventory Service (inventory_db)
-- Baseline: V1 = schema.sql v2.1.
-- Why: COD orders confirm their reservation at placement, so cancelling an order before it is
-- packed must be able to return CONFIRMED stock to the shelf. V1 only allowed HELD -> RELEASED/EXPIRED.
-- New reservation status RESTOCKED = a CONFIRMED reservation whose goods went back to regular stock
-- (cancel before packing, delivery returned to sender, later: approved return).
-- New movement type RESTOCK records that change. Stock rows, allocations and user limits need no schema change.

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
