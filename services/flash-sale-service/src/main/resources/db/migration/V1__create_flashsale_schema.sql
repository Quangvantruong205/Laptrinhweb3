-- Flyway migration V1 - Flash Sale Service (flashsale_db)
-- Extracted unchanged from schema.sql v2.1 (CREATE DATABASE / USE removed: the database and
-- the service account are created by infrastructure/mysql/init/01-create-databases.sh).
-- Never edit a migration that has already run; add V2__*.sql instead.

-- Fixes the connection character set so string literals inside CHECK constraints are stored as utf8mb4
-- regardless of the client that runs the migration.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS flash_sale_campaigns (
    id CHAR(36) NOT NULL,
    name VARCHAR(180) NOT NULL,
    code VARCHAR(80) NOT NULL,
    description VARCHAR(1000) NULL,
    starts_at DATETIME(6) NOT NULL,
    ends_at DATETIME(6) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_flash_campaign_code (code),
    KEY idx_flash_campaign_status_time (status, starts_at, ends_at),
    CONSTRAINT chk_flash_campaign_time CHECK (ends_at > starts_at),
    CONSTRAINT chk_flash_campaign_status CHECK (status IN ('DRAFT', 'SCHEDULED', 'ACTIVE', 'ENDED', 'CANCELLED'))
) ENGINE=InnoDB;

-- allocation_status tracks the handshake with Inventory Service:
--   PENDING   -> publish requested, allocation not confirmed yet
--   ALLOCATED -> Inventory confirmed the allocation (idempotent by item id)
--   FAILED    -> allocation rejected (e.g. insufficient regular stock); see allocation_error
--   CLOSED    -> unreserved quantity returned to regular stock
-- A campaign may only become SCHEDULED when all its items are ALLOCATED.
CREATE TABLE IF NOT EXISTS flash_sale_items (
    id CHAR(36) NOT NULL,
    campaign_id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL COMMENT 'External Product Service product ID',
    variant_id CHAR(36) NOT NULL COMMENT 'External Product Service variant/SKU ID',
    sale_price DECIMAL(14,0) NOT NULL,
    planned_qty INT NOT NULL,
    max_qty_per_user INT NOT NULL DEFAULT 1,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    allocation_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    allocation_error VARCHAR(500) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_flash_campaign_variant (campaign_id, variant_id),
    KEY idx_flash_items_product (product_id),
    KEY idx_flash_items_allocation (allocation_status),
    CONSTRAINT fk_flash_items_campaign FOREIGN KEY (campaign_id) REFERENCES flash_sale_campaigns(id) ON DELETE CASCADE,
    CONSTRAINT chk_flash_item_values CHECK (sale_price >= 0 AND planned_qty > 0 AND max_qty_per_user > 0 AND max_qty_per_user <= planned_qty),
    CONSTRAINT chk_flash_item_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT chk_flash_item_alloc_status CHECK (allocation_status IN ('PENDING', 'ALLOCATED', 'FAILED', 'CLOSED'))
) ENGINE=InnoDB;
