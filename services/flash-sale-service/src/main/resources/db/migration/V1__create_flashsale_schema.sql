-- Lấy nguyên từ schema.sql v2.1, bỏ CREATE DATABASE / USE: database và tài khoản do
-- infrastructure/mysql/init/01-create-databases.sh tạo. Không sửa migration đã chạy, hãy thêm file mới.

-- Cố định bảng mã kết nối để chuỗi trong CHECK luôn lưu dạng utf8mb4, dù chạy migration bằng client nào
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

-- allocation_status theo dõi việc giữ hàng với Inventory Service:
--   PENDING   -> đã yêu cầu publish, chưa được xác nhận giữ hàng
--   ALLOCATED -> Inventory đã xác nhận giữ hàng (gửi lại cùng item id không giữ thêm)
--   FAILED    -> bị từ chối (ví dụ tồn kho thường không đủ), xem allocation_error
--   CLOSED    -> phần chưa bán đã trả về tồn kho thường
-- Chiến dịch chỉ chuyển sang SCHEDULED khi mọi item đều ALLOCATED.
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
