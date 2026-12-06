-- Flyway migration V3 - Inventory Service (inventory_db)
-- Baseline: V1 = schema.sql v2.1, V2 = reservation restock.
-- Source: comparison with the reference ERD (docs/business/DOI_CHIEU_ERD.md). Adopted into the MVP:
--   1. inventory_stock.low_stock_threshold (ERD: inventories.low_stock_threshold)
--      Defines the public LOW_STOCK status and the admin low-stock list. NULL = use the configured
--      default fashion.inventory.low-stock-default.
--   2. inventory_movements.actor_type / actor_id / note (ERD: inventory_transactions.created_by / note)
--      Who made a movement and why. A manual STOCK_ADJUSTMENT must name an admin and a reason.
--   3. inventory_movements.reference_id becomes NOT NULL so that every movement is idempotent through
--      UNIQUE (reference_type, reference_id, movement_type). Manual adjustments use the client-generated
--      adjustment id (reference_type = 'ADJUSTMENT').
-- Not adopted from the ERD: inventory_batches, unit_cost, batch_id (FIFO costing is out of scope).

SET NAMES utf8mb4;

ALTER TABLE inventory_stock
    ADD COLUMN low_stock_threshold INT NULL AFTER reserved_qty,
    ADD CONSTRAINT chk_inventory_stock_low_threshold CHECK (low_stock_threshold IS NULL OR low_stock_threshold >= 0);

-- Movements written before V3 may have no reference; give each a unique synthetic one.
UPDATE inventory_movements SET reference_id = UUID() WHERE reference_id IS NULL;

ALTER TABLE inventory_movements
    MODIFY COLUMN reference_id CHAR(36) NOT NULL,
    ADD COLUMN actor_type VARCHAR(20) NOT NULL DEFAULT 'SYSTEM' AFTER after_reserved,
    ADD COLUMN actor_id VARCHAR(64) NULL COMMENT 'Admin user id, or the service/worker name for SYSTEM' AFTER actor_type,
    ADD COLUMN note VARCHAR(500) NULL COMMENT 'Reason; mandatory for STOCK_ADJUSTMENT' AFTER actor_id;

-- Adjustments recorded before V3 have no actor or reason. Mark them explicitly as unknown instead of
-- inventing one, so the new CHECK below can be added and the audit trail stays honest.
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
