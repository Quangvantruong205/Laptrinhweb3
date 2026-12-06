-- Flyway migration V1 - Inventory Service (inventory_db)
-- Extracted unchanged from schema.sql v2.1 (CREATE DATABASE / USE removed: the database and
-- the service account are created by infrastructure/mysql/init/01-create-databases.sh).
-- Never edit a migration that has already run; add V2__*.sql instead.

-- Fixes the connection character set so string literals inside CHECK constraints are stored as utf8mb4
-- regardless of the client that runs the migration.
SET NAMES utf8mb4;

-- Exactly one location may be flagged is_online_default (the online fulfilment location
-- used by checkout). online_default_key is NULL for all other rows, so the UNIQUE key
-- allows many NULLs but only a single 1.
CREATE TABLE IF NOT EXISTS inventory_locations (
    id CHAR(36) NOT NULL,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(150) NOT NULL,
    location_type VARCHAR(30) NOT NULL,
    is_online_default TINYINT(1) NOT NULL DEFAULT 0,
    online_default_key TINYINT GENERATED ALWAYS AS (CASE WHEN is_online_default = 1 THEN 1 ELSE NULL END) VIRTUAL,
    address_line VARCHAR(255) NULL,
    ward VARCHAR(100) NULL,
    district VARCHAR(100) NULL,
    province VARCHAR(100) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_inventory_locations_code (code),
    UNIQUE KEY uk_inventory_locations_online_default (online_default_key),
    CONSTRAINT chk_inventory_location_type CHECK (location_type IN ('ONLINE_WAREHOUSE', 'STORE')),
    CONSTRAINT chk_inventory_location_default CHECK (is_online_default = 0 OR location_type = 'ONLINE_WAREHOUSE')
) ENGINE=InnoDB;

-- Stock rows are created by the Inventory admin API after validating the variant with
-- Product Service. version is for diagnostics/optimistic admin edits; correctness on the
-- hot path comes from row locks / conditional updates, not from version.
CREATE TABLE IF NOT EXISTS inventory_stock (
    variant_id CHAR(36) NOT NULL COMMENT 'External Product Service variant ID',
    location_id CHAR(36) NOT NULL,
    on_hand_qty INT NOT NULL DEFAULT 0,
    regular_available_qty INT NOT NULL DEFAULT 0,
    flash_available_qty INT NOT NULL DEFAULT 0,
    reserved_qty INT NOT NULL DEFAULT 0,
    version BIGINT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (variant_id, location_id),
    KEY idx_inventory_stock_location (location_id),
    CONSTRAINT fk_inventory_stock_location FOREIGN KEY (location_id) REFERENCES inventory_locations(id),
    CONSTRAINT chk_inventory_stock_nonnegative CHECK (
        on_hand_qty >= 0 AND regular_available_qty >= 0 AND
        flash_available_qty >= 0 AND reserved_qty >= 0
    ),
    CONSTRAINT chk_inventory_stock_bucket_equation CHECK (
        on_hand_qty = regular_available_qty + flash_available_qty + reserved_qty
    )
) ENGINE=InnoDB;

-- One allocation = quantity of one variant at one location earmarked for one campaign item.
-- Quantity semantics:
--   available_qty  can still be reserved
--   reserved_qty   held by HELD reservations
--   sold_qty       confirmed sales
--   released_qty   returned to regular stock when the campaign/allocation was CLOSED
-- A reservation release moves reserved_qty back to available_qty (NOT to released_qty).
-- Invariant (reconciliation job): stock.flash_available_qty = available_qty of the single
-- ACTIVE allocation for that (variant, location), or 0 when none is ACTIVE.
CREATE TABLE IF NOT EXISTS flash_sale_allocations (
    id CHAR(36) NOT NULL,
    campaign_item_id CHAR(36) NOT NULL COMMENT 'External Flash Sale Service item ID',
    campaign_id CHAR(36) NOT NULL COMMENT 'External Flash Sale Service campaign ID',
    variant_id CHAR(36) NOT NULL COMMENT 'External Product Service variant ID',
    location_id CHAR(36) NOT NULL,
    allocated_qty INT NOT NULL,
    available_qty INT NOT NULL,
    reserved_qty INT NOT NULL DEFAULT 0,
    sold_qty INT NOT NULL DEFAULT 0,
    released_qty INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    active_slot VARCHAR(73) GENERATED ALWAYS AS (
        CASE WHEN status = 'ACTIVE' THEN CONCAT(variant_id, ':', location_id) ELSE NULL END
    ) VIRTUAL,
    closed_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_flash_allocation_item_location (campaign_item_id, location_id),
    UNIQUE KEY uk_flash_allocation_id_variant_location (id, variant_id, location_id),
    UNIQUE KEY uk_flash_allocation_active_slot (active_slot),
    KEY idx_flash_allocation_campaign (campaign_id),
    KEY idx_flash_allocation_variant_location (variant_id, location_id),
    CONSTRAINT fk_flash_allocation_location FOREIGN KEY (location_id) REFERENCES inventory_locations(id),
    CONSTRAINT fk_flash_allocation_stock FOREIGN KEY (variant_id, location_id)
        REFERENCES inventory_stock(variant_id, location_id),
    CONSTRAINT chk_flash_allocation_quantities CHECK (
        allocated_qty > 0 AND available_qty >= 0 AND reserved_qty >= 0 AND
        sold_qty >= 0 AND released_qty >= 0 AND
        allocated_qty = available_qty + reserved_qty + sold_qty + released_qty
    ),
    CONSTRAINT chk_flash_allocation_status CHECK (status IN ('ACTIVE', 'CLOSED')),
    CONSTRAINT chk_flash_allocation_closed_empty CHECK (status = 'ACTIVE' OR available_qty = 0)
) ENGINE=InnoDB;

-- Rows are created lazily: INSERT ... ON DUPLICATE KEY UPDATE (no-op) then SELECT ... FOR UPDATE.
CREATE TABLE IF NOT EXISTS flash_sale_user_limits (
    campaign_item_id CHAR(36) NOT NULL COMMENT 'External Flash Sale Service item ID',
    user_id CHAR(36) NOT NULL COMMENT 'External Auth Service user ID',
    max_qty_per_user INT NOT NULL,
    reserved_qty INT NOT NULL DEFAULT 0,
    purchased_qty INT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (campaign_item_id, user_id),
    CONSTRAINT chk_flash_user_limit_qty CHECK (
        max_qty_per_user > 0 AND reserved_qty >= 0 AND purchased_qty >= 0 AND
        reserved_qty + purchased_qty <= max_qty_per_user
    )
) ENGINE=InnoDB;

-- One reservation per (order, variant). order_id is generated by Order Service before the
-- order row is inserted (status CREATING), so (order_id, variant_id) is the natural
-- idempotency key: repeating the request returns the existing reservation.
-- expires_at here is the AUTHORITATIVE hold expiry; Order Service learns about it through
-- the inventory.reservation-expired event.
CREATE TABLE IF NOT EXISTS reservations (
    id CHAR(36) NOT NULL,
    order_id CHAR(36) NOT NULL COMMENT 'External Order Service ID (pre-generated)',
    user_id CHAR(36) NOT NULL COMMENT 'External Auth Service ID',
    variant_id CHAR(36) NOT NULL COMMENT 'External Product Service variant ID',
    location_id CHAR(36) NOT NULL,
    allocation_id CHAR(36) NULL,
    reservation_type VARCHAR(20) NOT NULL,
    quantity INT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'HELD',
    expires_at DATETIME(6) NOT NULL,
    confirmed_at DATETIME(6) NULL,
    released_at DATETIME(6) NULL,
    release_reason VARCHAR(40) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_reservation_order_variant (order_id, variant_id),
    KEY idx_reservations_expiry (status, expires_at),
    KEY idx_reservations_allocation (allocation_id),
    KEY idx_reservations_user (user_id, created_at),
    CONSTRAINT fk_reservation_stock FOREIGN KEY (variant_id, location_id)
        REFERENCES inventory_stock(variant_id, location_id),
    CONSTRAINT fk_reservation_location FOREIGN KEY (location_id) REFERENCES inventory_locations(id),
    CONSTRAINT fk_reservation_allocation_variant_location FOREIGN KEY (allocation_id, variant_id, location_id)
        REFERENCES flash_sale_allocations(id, variant_id, location_id),
    CONSTRAINT chk_reservation_quantity CHECK (quantity > 0),
    CONSTRAINT chk_reservation_type CHECK (reservation_type IN ('NORMAL', 'FLASH_SALE')),
    CONSTRAINT chk_reservation_status CHECK (status IN ('HELD', 'CONFIRMED', 'RELEASED', 'EXPIRED')),
    CONSTRAINT chk_reservation_allocation_type CHECK (
        (reservation_type = 'NORMAL' AND allocation_id IS NULL) OR
        (reservation_type = 'FLASH_SALE' AND allocation_id IS NOT NULL)
    )
) ENGINE=InnoDB;

-- Append-only audit log. Every movement records the signed delta and the resulting balance
-- of all four buckets, so any stock row can be rebuilt/verified from the log.
-- reference_id = reservation id for reservation movements, allocation id for allocate/close.
-- UNIQUE (reference_type, reference_id, movement_type) makes each movement idempotent.
CREATE TABLE IF NOT EXISTS inventory_movements (
    id CHAR(36) NOT NULL,
    variant_id CHAR(36) NOT NULL,
    location_id CHAR(36) NOT NULL,
    reference_type VARCHAR(40) NOT NULL,
    reference_id CHAR(36) NULL,
    movement_type VARCHAR(40) NOT NULL,
    quantity INT NOT NULL,
    delta_on_hand INT NOT NULL,
    delta_regular INT NOT NULL,
    delta_flash INT NOT NULL,
    delta_reserved INT NOT NULL,
    after_on_hand INT NOT NULL,
    after_regular INT NOT NULL,
    after_flash INT NOT NULL,
    after_reserved INT NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_inventory_movement_ref (reference_type, reference_id, movement_type),
    KEY idx_inventory_movements_variant_date (variant_id, location_id, created_at),
    CONSTRAINT fk_inventory_movement_stock FOREIGN KEY (variant_id, location_id)
        REFERENCES inventory_stock(variant_id, location_id),
    CONSTRAINT chk_inventory_movement_type CHECK (movement_type IN (
        'INITIAL_STOCK', 'STOCK_ADJUSTMENT', 'ALLOCATE_FLASH', 'CLOSE_CAMPAIGN',
        'RESERVE_NORMAL', 'RESERVE_FLASH', 'CONFIRM', 'RELEASE', 'EXPIRE')),
    CONSTRAINT chk_inventory_movement_delta CHECK (
        delta_on_hand = delta_regular + delta_flash + delta_reserved),
    CONSTRAINT chk_inventory_movement_after CHECK (
        after_on_hand = after_regular + after_flash + after_reserved AND
        after_on_hand >= 0 AND after_regular >= 0 AND after_flash >= 0 AND after_reserved >= 0)
) ENGINE=InnoDB;

-- Inventory publishes inventory.reservation-expired (outbox) and consumes order.confirmed,
-- order.cancelled, order.expired (inbox). Outbox publishers with several instances must
-- claim rows with SELECT ... FOR UPDATE SKIP LOCKED.
CREATE TABLE IF NOT EXISTS outbox_events (
    id CHAR(36) NOT NULL,
    aggregate_type VARCHAR(80) NOT NULL,
    aggregate_id CHAR(36) NOT NULL,
    event_type VARCHAR(120) NOT NULL,
    event_version INT NOT NULL DEFAULT 1,
    routing_key VARCHAR(150) NOT NULL,
    correlation_id VARCHAR(64) NULL,
    payload JSON NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    attempts INT NOT NULL DEFAULT 0,
    next_attempt_at DATETIME(6) NULL,
    published_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_outbox_pending (status, next_attempt_at, created_at),
    CONSTRAINT chk_outbox_status CHECK (status IN ('PENDING', 'PUBLISHED', 'FAILED'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inbox_messages (
    consumer_name VARCHAR(100) NOT NULL,
    message_id CHAR(36) NOT NULL,
    processed_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (consumer_name, message_id),
    KEY idx_inbox_processed (processed_at)
) ENGINE=InnoDB;
