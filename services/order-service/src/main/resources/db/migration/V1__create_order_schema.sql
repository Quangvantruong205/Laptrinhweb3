-- Lấy nguyên từ schema.sql v2.1, bỏ CREATE DATABASE / USE: database và tài khoản do
-- infrastructure/mysql/init/01-create-databases.sh tạo. Không sửa migration đã chạy, hãy thêm file mới.

-- Cố định bảng mã kết nối để chuỗi trong CHECK luôn lưu dạng utf8mb4, dù chạy migration bằng client nào
SET NAMES utf8mb4;

-- Mỗi user chỉ một giỏ ACTIVE. Giỏ CONVERTED để active_user_id là NULL, nên user vẫn giữ lịch sử giỏ cũ
-- và tạo được giỏ mới.
CREATE TABLE IF NOT EXISTS carts (
    id CHAR(36) NOT NULL,
    user_id CHAR(36) NOT NULL COMMENT 'External Auth Service user ID',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    active_user_id CHAR(36) GENERATED ALWAYS AS (CASE WHEN status = 'ACTIVE' THEN user_id ELSE NULL END) VIRTUAL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_carts_active_user (active_user_id),
    KEY idx_carts_user (user_id),
    CONSTRAINT chk_carts_status CHECK (status IN ('ACTIVE', 'CONVERTED'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cart_items (
    id CHAR(36) NOT NULL,
    cart_id CHAR(36) NOT NULL,
    variant_id CHAR(36) NOT NULL COMMENT 'External Product Service variant ID',
    quantity INT NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_cart_variant (cart_id, variant_id),
    CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
    CONSTRAINT chk_cart_items_quantity CHECK (quantity > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS wishlists (
    id CHAR(36) NOT NULL,
    user_id CHAR(36) NOT NULL COMMENT 'External Auth Service user ID',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_wishlists_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS wishlist_items (
    id CHAR(36) NOT NULL,
    wishlist_id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL COMMENT 'External Product Service product ID',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_wishlist_product (wishlist_id, product_id),
    CONSTRAINT fk_wishlist_items_wishlist FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS customer_addresses (
    id CHAR(36) NOT NULL,
    user_id CHAR(36) NOT NULL COMMENT 'External Auth Service user ID',
    recipient_name VARCHAR(150) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    province VARCHAR(120) NOT NULL,
    district VARCHAR(120) NULL,
    ward VARCHAR(120) NULL,
    address_line VARCHAR(255) NOT NULL,
    delivery_note VARCHAR(500) NULL,
    is_default TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_customer_addresses_user (user_id, is_default)
) ENGINE=InnoDB;

-- id do ứng dụng sinh TRƯỚC khi gọi Inventory và chính là order_id của reservation. Tiền là VND nguyên.
-- Chống trùng: (user_id, idempotency_key) là unique và request_hash (SHA-256 của body) phải khớp khi gửi lại;
-- cùng key mà khác hash thì trả 422. payment_due_at chỉ để hiển thị; hạn giữ hàng chính thức nằm ở
-- inventory_db.reservations.expires_at.
CREATE TABLE IF NOT EXISTS orders (
    id CHAR(36) NOT NULL,
    order_number VARCHAR(40) NOT NULL,
    user_id CHAR(36) NOT NULL COMMENT 'External Auth Service user ID',
    order_type VARCHAR(20) NOT NULL DEFAULT 'STANDARD',
    status VARCHAR(30) NOT NULL DEFAULT 'CREATING',
    payment_status VARCHAR(20) NOT NULL DEFAULT 'UNPAID',
    payment_method VARCHAR(30) NOT NULL,
    shipping_method VARCHAR(30) NOT NULL DEFAULT 'STANDARD',
    currency CHAR(3) NOT NULL DEFAULT 'VND',
    subtotal DECIMAL(14,0) NOT NULL,
    discount_total DECIMAL(14,0) NOT NULL DEFAULT 0,
    shipping_fee DECIMAL(14,0) NOT NULL DEFAULT 0,
    grand_total DECIMAL(14,0) NOT NULL,
    recipient_name VARCHAR(150) NOT NULL,
    recipient_phone VARCHAR(30) NOT NULL,
    recipient_province VARCHAR(120) NOT NULL,
    recipient_district VARCHAR(120) NULL,
    recipient_ward VARCHAR(120) NULL,
    recipient_address_line VARCHAR(255) NOT NULL,
    delivery_note VARCHAR(500) NULL,
    idempotency_key VARCHAR(100) NOT NULL,
    request_hash CHAR(64) NOT NULL,
    payment_due_at DATETIME(6) NULL,
    confirmed_at DATETIME(6) NULL,
    cancel_reason VARCHAR(60) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_orders_number (order_number),
    UNIQUE KEY uk_orders_user_idempotency (user_id, idempotency_key),
    KEY idx_orders_user_created (user_id, created_at),
    KEY idx_orders_status_created (status, created_at),
    CONSTRAINT chk_orders_type CHECK (order_type IN ('STANDARD', 'FLASH_SALE')),
    CONSTRAINT chk_orders_status CHECK (status IN ('CREATING', 'PENDING_PAYMENT', 'PENDING_COD', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'FAILED')),
    CONSTRAINT chk_orders_payment_status CHECK (payment_status IN ('UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED')),
    CONSTRAINT chk_orders_payment_method CHECK (payment_method IN ('COD', 'BANK_TRANSFER', 'MOCK_ONLINE')),
    CONSTRAINT chk_orders_shipping_method CHECK (shipping_method IN ('STANDARD', 'EXPRESS')),
    CONSTRAINT chk_orders_currency CHECK (currency = 'VND'),
    CONSTRAINT chk_orders_amounts CHECK (subtotal >= 0 AND discount_total >= 0 AND shipping_fee >= 0 AND grand_total >= 0),
    CONSTRAINT chk_orders_grand_total CHECK (grand_total = subtotal - discount_total + shipping_fee)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
    id CHAR(36) NOT NULL,
    order_id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL COMMENT 'External Product Service ID',
    variant_id CHAR(36) NOT NULL COMMENT 'External Product Service variant ID',
    product_name_snapshot VARCHAR(220) NOT NULL,
    sku_snapshot VARCHAR(80) NOT NULL,
    color_snapshot VARCHAR(80) NULL,
    size_snapshot VARCHAR(30) NULL,
    image_url_snapshot VARCHAR(1000) NULL,
    unit_price DECIMAL(14,0) NOT NULL,
    quantity INT NOT NULL,
    discount_amount DECIMAL(14,0) NOT NULL DEFAULT 0,
    line_total DECIMAL(14,0) NOT NULL,
    campaign_id CHAR(36) NULL COMMENT 'External Flash Sale Service ID',
    campaign_item_id CHAR(36) NULL COMMENT 'External Flash Sale Service ID',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_order_items_order_variant (order_id, variant_id),
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT chk_order_items_values CHECK (unit_price >= 0 AND quantity > 0 AND discount_amount >= 0 AND line_total >= 0),
    CONSTRAINT chk_order_items_line_total CHECK (line_total = unit_price * quantity - discount_amount)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payment_attempts (
    id CHAR(36) NOT NULL,
    order_id CHAR(36) NOT NULL,
    method VARCHAR(30) NOT NULL,
    provider VARCHAR(30) NOT NULL DEFAULT 'MOCK',
    payment_reference VARCHAR(100) NOT NULL,
    amount DECIMAL(14,0) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'INITIATED',
    idempotency_key VARCHAR(100) NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_payment_reference (payment_reference),
    UNIQUE KEY uk_payment_order_idempotency (order_id, idempotency_key),
    KEY idx_payment_attempts_order (order_id),
    CONSTRAINT fk_payment_attempts_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT chk_payment_attempt_method CHECK (method IN ('BANK_TRANSFER', 'MOCK_ONLINE')),
    CONSTRAINT chk_payment_attempt_amount CHECK (amount >= 0),
    CONSTRAINT chk_payment_attempt_status CHECK (status IN ('INITIATED', 'SUCCEEDED', 'FAILED', 'REFUNDED'))
) ENGINE=InnoDB;

-- Dòng saga được thêm CÙNG transaction với đơn hàng (CREATING), trước khi gọi Product/Inventory.
-- Job khôi phục xử lý các saga RUNNING/COMPENSATING đã quá next_retry_at.
CREATE TABLE IF NOT EXISTS checkout_sagas (
    id CHAR(36) NOT NULL,
    order_id CHAR(36) NOT NULL,
    saga_type VARCHAR(30) NOT NULL,
    current_step VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'RUNNING',
    retry_count INT NOT NULL DEFAULT 0,
    next_retry_at DATETIME(6) NULL,
    last_error VARCHAR(1000) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_checkout_saga_order (order_id),
    KEY idx_checkout_saga_recovery (status, next_retry_at),
    CONSTRAINT fk_checkout_saga_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT chk_checkout_saga_status CHECK (status IN ('RUNNING', 'COMPLETED', 'COMPENSATING', 'FAILED'))
) ENGINE=InnoDB;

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
