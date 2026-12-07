-- Theo các quyết định đã duyệt:
-- 1. COD là một phương thức thanh toán, có dòng payment_attempts riêng (chờ thu tiền -> đã thu).
-- 2. order_status, payment_status và shipment_status là ba trạng thái độc lập.
-- 3. Theo dõi đóng gói, vận chuyển kèm lịch sử trạng thái (admin thao tác + giả lập hãng vận chuyển).
-- 4. Thời hạn huỷ đơn và hoàn tiền.
-- 5. Trả hàng, hoàn tiền: chỉ có cấu trúc dữ liệu và trạng thái (MVP chưa làm đầy đủ).
-- DDL của MySQL không chạy trong transaction: script lỗi giữa chừng thì sửa nguyên nhân, khôi phục database từ
-- bản sao lưu trước migration (hoặc tạo lại database dev) rồi chạy lại Flyway.

SET NAMES utf8mb4;

-- ============================================================
-- 1. orders: order_status và payment_status thành hai trạng thái độc lập
-- ============================================================
ALTER TABLE orders DROP CHECK chk_orders_status;
ALTER TABLE orders DROP CHECK chk_orders_payment_status;

-- status -> order_status (index tự đổi theo)
ALTER TABLE orders RENAME COLUMN status TO order_status;

ALTER TABLE orders
    ADD COLUMN completed_at DATETIME(6) NULL AFTER confirmed_at,
    ADD COLUMN cancelled_at DATETIME(6) NULL AFTER cancel_reason,
    ADD COLUMN cancelled_by VARCHAR(20) NULL AFTER cancelled_at,
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0 AFTER cancelled_by;

ALTER TABLE orders ALTER COLUMN payment_status SET DEFAULT 'AWAITING_PAYMENT';

-- Chuyển dữ liệu của các dòng tạo từ V1 (thường không có, chỉ có dữ liệu dev).
-- "updated_at = updated_at" để giữ nguyên thời gian cũ (nếu không ON UPDATE sẽ ghi đè).
UPDATE orders
SET cancelled_at  = COALESCE(cancelled_at, updated_at),
    cancel_reason = COALESCE(cancel_reason, 'LEGACY_UNKNOWN'),
    cancelled_by  = COALESCE(cancelled_by, 'SYSTEM'),
    updated_at    = updated_at
WHERE order_status = 'CANCELLED';

UPDATE orders
SET completed_at = COALESCE(completed_at, updated_at),
    updated_at   = updated_at
WHERE order_status = 'COMPLETED';

-- MySQL gán các cột của một UPDATE từ trái sang phải: payment_status bên dưới tính từ order_status MỚI
-- (gán trước) và payment_status CŨ (chưa đổi).
UPDATE orders
SET order_status = CASE
        WHEN order_status IN ('PENDING_COD', 'PAID', 'PROCESSING', 'SHIPPED', 'PENDING_PAYMENT')
             AND payment_method = 'COD' THEN 'CONFIRMED'
        WHEN order_status IN ('PENDING_COD', 'PAID', 'PROCESSING', 'SHIPPED')
             AND payment_status = 'PAID' THEN 'CONFIRMED'
        WHEN order_status IN ('PENDING_COD', 'PAID', 'PROCESSING', 'SHIPPED') THEN 'PENDING_PAYMENT'
        ELSE order_status END,
    payment_status = CASE
        WHEN order_status IN ('CANCELLED', 'EXPIRED', 'FAILED') THEN
            CASE payment_status WHEN 'PAID' THEN 'REFUND_PENDING' WHEN 'REFUNDED' THEN 'REFUNDED' ELSE 'VOIDED' END
        WHEN order_status = 'COMPLETED' THEN
            CASE payment_status WHEN 'REFUNDED' THEN 'REFUNDED' ELSE 'PAID' END
        WHEN order_status = 'CONFIRMED' THEN
            CASE WHEN payment_status = 'PAID' THEN 'PAID' ELSE 'AWAITING_COLLECTION' END
        WHEN order_status = 'CREATING' THEN
            CASE WHEN payment_method = 'COD' THEN 'AWAITING_COLLECTION' ELSE 'AWAITING_PAYMENT' END
        ELSE 'AWAITING_PAYMENT' END,
    updated_at = updated_at;

UPDATE orders
SET confirmed_at = COALESCE(confirmed_at, updated_at),
    updated_at   = updated_at
WHERE order_status IN ('CONFIRMED', 'COMPLETED') AND confirmed_at IS NULL;

-- order_status: CREATING -> PENDING_PAYMENT | CONFIRMED | FAILED ; PENDING_PAYMENT -> CONFIRMED | CANCELLED | EXPIRED ;
--   CONFIRMED -> COMPLETED | CANCELLED (service kiểm tra việc chuyển trạng thái, xem ORDER_LIFECYCLE.md)
-- payment_status: AWAITING_PAYMENT | AWAITING_COLLECTION -> PAID | VOIDED ; PAID -> REFUND_PENDING -> REFUNDED
ALTER TABLE orders
    ADD CONSTRAINT chk_orders_order_status CHECK (order_status IN
        ('CREATING', 'PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'FAILED')),
    ADD CONSTRAINT chk_orders_payment_status CHECK (payment_status IN
        ('AWAITING_PAYMENT', 'AWAITING_COLLECTION', 'PAID', 'VOIDED', 'REFUND_PENDING', 'REFUNDED')),
    -- COD chờ thu tiền; các phương thức khác chờ thanh toán online.
    ADD CONSTRAINT chk_orders_payment_method_state CHECK (
        (payment_status <> 'AWAITING_COLLECTION' OR payment_method = 'COD') AND
        (payment_status <> 'AWAITING_PAYMENT' OR payment_method <> 'COD')),
    -- Các cặp (order_status, payment_status) hợp lệ. Luôn cập nhật cả hai cột trong MỘT câu lệnh.
    ADD CONSTRAINT chk_orders_status_matrix CHECK (
        (order_status = 'CREATING'        AND payment_status IN ('AWAITING_PAYMENT', 'AWAITING_COLLECTION')) OR
        (order_status = 'PENDING_PAYMENT' AND payment_status = 'AWAITING_PAYMENT') OR
        (order_status = 'CONFIRMED'       AND payment_status IN ('AWAITING_COLLECTION', 'PAID')) OR
        (order_status = 'COMPLETED'       AND payment_status IN ('PAID', 'REFUND_PENDING', 'REFUNDED')) OR
        (order_status = 'CANCELLED'       AND payment_status IN ('VOIDED', 'REFUND_PENDING', 'REFUNDED')) OR
        (order_status = 'EXPIRED'         AND payment_status IN ('VOIDED', 'REFUND_PENDING', 'REFUNDED')) OR
        (order_status = 'FAILED'          AND payment_status = 'VOIDED')),
    ADD CONSTRAINT chk_orders_cancelled_by CHECK (cancelled_by IS NULL OR cancelled_by IN ('CUSTOMER', 'ADMIN', 'SYSTEM')),
    ADD CONSTRAINT chk_orders_cancel_fields CHECK (
        order_status <> 'CANCELLED' OR
        (cancelled_at IS NOT NULL AND cancel_reason IS NOT NULL AND cancelled_by IS NOT NULL)),
    ADD CONSTRAINT chk_orders_completed_at CHECK ((order_status = 'COMPLETED') = (completed_at IS NOT NULL)),
    ADD CONSTRAINT chk_orders_confirmed_at CHECK (order_status NOT IN ('CONFIRMED', 'COMPLETED') OR confirmed_at IS NOT NULL);

CREATE INDEX idx_orders_payment_status_created ON orders (payment_status, created_at);

-- ============================================================
-- 2. payment_attempts: thêm COD, VOIDED và thời điểm hoàn tất
-- ============================================================
ALTER TABLE payment_attempts DROP CHECK chk_payment_attempt_method;
ALTER TABLE payment_attempts DROP CHECK chk_payment_attempt_status;

ALTER TABLE payment_attempts
    ADD COLUMN completed_at DATETIME(6) NULL AFTER status,
    ADD COLUMN failure_reason VARCHAR(255) NULL AFTER completed_at,
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0 AFTER failure_reason;

UPDATE payment_attempts
SET completed_at = COALESCE(completed_at, updated_at),
    updated_at   = updated_at
WHERE status <> 'INITIATED';

-- Vòng đời: INITIATED -> SUCCEEDED | FAILED | VOIDED ; SUCCEEDED -> REFUNDED
-- COD: tạo một attempt (INITIATED) khi đặt hàng, thành SUCCEEDED khi giao hàng và thu tiền xong;
-- VOIDED nếu đơn bị huỷ trước đó.
ALTER TABLE payment_attempts
    ADD CONSTRAINT chk_payment_attempt_method CHECK (method IN ('COD', 'BANK_TRANSFER', 'MOCK_ONLINE')),
    ADD CONSTRAINT chk_payment_attempt_status CHECK (status IN ('INITIATED', 'SUCCEEDED', 'FAILED', 'VOIDED', 'REFUNDED')),
    ADD CONSTRAINT chk_payment_attempt_completed CHECK ((status = 'INITIATED') = (completed_at IS NULL));

-- ============================================================
-- 3. shipments: trạng thái vận chuyển (MVP mỗi đơn một shipment)
-- ============================================================
-- Tạo cùng transaction lúc đơn chuyển sang CONFIRMED.
-- PENDING -> PACKING -> PACKED -> SHIPPED -> IN_TRANSIT -> OUT_FOR_DELIVERY -> DELIVERED
-- OUT_FOR_DELIVERY -> DELIVERY_FAILED -> OUT_FOR_DELIVERY | RETURNED_TO_SENDER
-- PENDING | PACKING -> CANCELLED. Sau PACKED không huỷ đơn theo luồng thường được nữa.
CREATE TABLE IF NOT EXISTS shipments (
    id CHAR(36) NOT NULL,
    order_id CHAR(36) NOT NULL,
    shipment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    carrier_code VARCHAR(30) NULL,
    tracking_number VARCHAR(60) NULL,
    delivery_attempts INT NOT NULL DEFAULT 0,
    packed_at DATETIME(6) NULL,
    shipped_at DATETIME(6) NULL,
    delivered_at DATETIME(6) NULL,
    returned_at DATETIME(6) NULL,
    cancelled_at DATETIME(6) NULL,
    next_simulation_at DATETIME(6) NULL COMMENT 'When the carrier simulator should advance this shipment next',
    version BIGINT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_shipments_order (order_id),
    UNIQUE KEY uk_shipments_tracking (tracking_number),
    KEY idx_shipments_status_created (shipment_status, created_at),
    KEY idx_shipments_simulation (shipment_status, next_simulation_at),
    CONSTRAINT fk_shipments_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT chk_shipments_status CHECK (shipment_status IN
        ('PENDING', 'PACKING', 'PACKED', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY',
         'DELIVERED', 'DELIVERY_FAILED', 'RETURNED_TO_SENDER', 'CANCELLED')),
    CONSTRAINT chk_shipments_carrier CHECK (carrier_code IS NULL OR carrier_code IN ('MOCK_STANDARD', 'MOCK_EXPRESS')),
    CONSTRAINT chk_shipments_attempts CHECK (delivery_attempts BETWEEN 0 AND 3),
    CONSTRAINT chk_shipments_packed_at CHECK (
        shipment_status NOT IN ('PACKED', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELIVERY_FAILED', 'RETURNED_TO_SENDER')
        OR packed_at IS NOT NULL),
    CONSTRAINT chk_shipments_shipped CHECK (
        shipment_status NOT IN ('SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELIVERY_FAILED', 'RETURNED_TO_SENDER')
        OR (shipped_at IS NOT NULL AND tracking_number IS NOT NULL AND carrier_code IS NOT NULL)),
    CONSTRAINT chk_shipments_delivered_at CHECK ((shipment_status = 'DELIVERED') = (delivered_at IS NOT NULL)),
    CONSTRAINT chk_shipments_returned_at CHECK ((shipment_status = 'RETURNED_TO_SENDER') = (returned_at IS NOT NULL)),
    CONSTRAINT chk_shipments_cancelled_at CHECK ((shipment_status = 'CANCELLED') = (cancelled_at IS NOT NULL))
) ENGINE=InnoDB;

-- ============================================================
-- 4. order_status_history: lịch sử chỉ thêm, không sửa, cho cả ba trạng thái
-- ============================================================
-- Mỗi lần đổi trạng thái (ORDER, SHIPMENT, PAYMENT; RETURN và REFUND để dành cho trả hàng) thêm một dòng
-- trong cùng transaction. seq giữ thứ tự ổn định.
CREATE TABLE IF NOT EXISTS order_status_history (
    id CHAR(36) NOT NULL,
    seq BIGINT NOT NULL AUTO_INCREMENT,
    order_id CHAR(36) NOT NULL,
    entity_type VARCHAR(20) NOT NULL,
    entity_id CHAR(36) NOT NULL COMMENT 'order id, shipment id, payment attempt id, return request id or refund id',
    from_status VARCHAR(30) NULL,
    to_status VARCHAR(30) NOT NULL,
    actor_type VARCHAR(20) NOT NULL,
    actor_id VARCHAR(64) NULL,
    reason VARCHAR(255) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_order_status_history_seq (seq),
    KEY idx_order_status_history_order (order_id, seq),
    KEY idx_order_status_history_entity (entity_type, entity_id, seq),
    CONSTRAINT fk_order_status_history_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT chk_order_status_history_entity CHECK (entity_type IN ('ORDER', 'SHIPMENT', 'PAYMENT', 'RETURN', 'REFUND')),
    CONSTRAINT chk_order_status_history_actor CHECK (actor_type IN ('CUSTOMER', 'ADMIN', 'SYSTEM', 'CARRIER_SIMULATOR')),
    CONSTRAINT chk_order_status_history_change CHECK (from_status IS NULL OR from_status <> to_status)
) ENGINE=InnoDB;

-- ============================================================
-- 5. return_requests (khung): chỉ có trạng thái và cấu trúc
-- ============================================================
-- REQUESTED -> APPROVED -> RECEIVED -> REFUNDED ; REQUESTED -> REJECTED ; REQUESTED | APPROVED -> CANCELLED
-- MVP trả cả đơn; trả từng dòng thì thêm bảng return_request_items ở migration sau.
CREATE TABLE IF NOT EXISTS return_requests (
    id CHAR(36) NOT NULL,
    order_id CHAR(36) NOT NULL,
    user_id CHAR(36) NOT NULL COMMENT 'External Auth Service user ID',
    return_status VARCHAR(20) NOT NULL DEFAULT 'REQUESTED',
    resolution VARCHAR(20) NOT NULL DEFAULT 'REFUND' COMMENT 'EXCHANGE is reserved for a later phase',
    reason_code VARCHAR(40) NOT NULL,
    reason_note VARCHAR(500) NULL,
    requested_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    decided_at DATETIME(6) NULL,
    decided_by VARCHAR(64) NULL,
    decision_note VARCHAR(500) NULL,
    received_at DATETIME(6) NULL,
    open_order_id CHAR(36) GENERATED ALWAYS AS (
        CASE WHEN return_status IN ('REQUESTED', 'APPROVED', 'RECEIVED') THEN order_id ELSE NULL END
    ) VIRTUAL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_return_requests_open_order (open_order_id),
    KEY idx_return_requests_order (order_id),
    KEY idx_return_requests_status (return_status, requested_at),
    CONSTRAINT fk_return_requests_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT chk_return_requests_status CHECK (return_status IN
        ('REQUESTED', 'APPROVED', 'REJECTED', 'RECEIVED', 'REFUNDED', 'CANCELLED')),
    CONSTRAINT chk_return_requests_resolution CHECK (resolution IN ('REFUND', 'EXCHANGE')),
    CONSTRAINT chk_return_requests_decided CHECK (
        return_status NOT IN ('APPROVED', 'REJECTED', 'RECEIVED', 'REFUNDED') OR decided_at IS NOT NULL),
    CONSTRAINT chk_return_requests_received CHECK (
        return_status NOT IN ('RECEIVED', 'REFUNDED') OR received_at IS NOT NULL)
) ENGINE=InnoDB;

-- ============================================================
-- 6. refunds: dùng khi huỷ đơn (đã làm) và khi trả hàng (khung)
-- ============================================================
-- PENDING -> SUCCEEDED | FAILED ; FAILED thử lại được (giữ dòng và idempotency_key cũ).
-- MVP hoàn tiền giả lập, thành công ngay; REFUND_PENDING để cho trường hợp lỗi, thử lại và cổng thật sau này.
CREATE TABLE IF NOT EXISTS refunds (
    id CHAR(36) NOT NULL,
    order_id CHAR(36) NOT NULL,
    payment_attempt_id CHAR(36) NOT NULL COMMENT 'The SUCCEEDED attempt that is being refunded',
    return_request_id CHAR(36) NULL,
    reason VARCHAR(30) NOT NULL,
    amount DECIMAL(14,0) NOT NULL,
    refund_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    provider VARCHAR(30) NOT NULL DEFAULT 'MOCK',
    refund_reference VARCHAR(100) NOT NULL,
    idempotency_key VARCHAR(100) NOT NULL,
    failure_reason VARCHAR(255) NULL,
    processed_at DATETIME(6) NULL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_refunds_reference (refund_reference),
    UNIQUE KEY uk_refunds_order_idempotency (order_id, idempotency_key),
    KEY idx_refunds_attempt (payment_attempt_id),
    KEY idx_refunds_status_created (refund_status, created_at),
    CONSTRAINT fk_refunds_order FOREIGN KEY (order_id) REFERENCES orders(id),
    CONSTRAINT fk_refunds_attempt FOREIGN KEY (payment_attempt_id) REFERENCES payment_attempts(id),
    CONSTRAINT fk_refunds_return FOREIGN KEY (return_request_id) REFERENCES return_requests(id),
    CONSTRAINT chk_refunds_amount CHECK (amount > 0),
    CONSTRAINT chk_refunds_reason CHECK (reason IN ('ORDER_CANCELLED', 'DELIVERY_FAILED', 'RETURN')),
    CONSTRAINT chk_refunds_status CHECK (refund_status IN ('PENDING', 'SUCCEEDED', 'FAILED')),
    CONSTRAINT chk_refunds_return_link CHECK ((reason = 'RETURN') = (return_request_id IS NOT NULL)),
    CONSTRAINT chk_refunds_processed CHECK ((refund_status = 'PENDING') = (processed_at IS NULL))
) ENGINE=InnoDB;
