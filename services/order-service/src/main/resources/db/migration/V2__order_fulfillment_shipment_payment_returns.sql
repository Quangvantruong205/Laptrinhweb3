-- Flyway migration V2 - Order Service (order_db)
-- Baseline: V1 = schema.sql v2.1. This migration implements the approved decisions:
--   1. COD is a payment method with its own payment_attempts row (awaiting collection -> collected).
--   2. order_status, payment_status and shipment_status are three separate state machines.
--   3. Fulfillment/shipment tracking with status history (admin actions + carrier simulator).
--   4. Cancellation window and refund handling.
--   5. Returns/refunds: data structures and states only (framework, not fully implemented in the MVP).
-- MySQL DDL is not transactional: if this script fails half-way, fix the cause, restore the
-- database from the pre-migration backup (or recreate the dev database) and run Flyway again.

SET NAMES utf8mb4;

-- ============================================================
-- 1. orders: order_status + payment_status become independent state machines
-- ============================================================
ALTER TABLE orders DROP CHECK chk_orders_status;
ALTER TABLE orders DROP CHECK chk_orders_payment_status;

-- status -> order_status (indexes follow the rename automatically)
ALTER TABLE orders RENAME COLUMN status TO order_status;

ALTER TABLE orders
    ADD COLUMN completed_at DATETIME(6) NULL AFTER confirmed_at,
    ADD COLUMN cancelled_at DATETIME(6) NULL AFTER cancel_reason,
    ADD COLUMN cancelled_by VARCHAR(20) NULL AFTER cancelled_at,
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0 AFTER cancelled_by;

ALTER TABLE orders ALTER COLUMN payment_status SET DEFAULT 'AWAITING_PAYMENT';

-- Data conversion for rows created under V1 (normally none: development data only).
-- "updated_at = updated_at" keeps the original timestamp (otherwise ON UPDATE would overwrite it).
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

-- MySQL evaluates the assignments of one UPDATE from left to right: payment_status below is
-- derived from the NEW order_status (assigned first) and the OLD payment_status (not yet changed).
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
--               CONFIRMED -> COMPLETED | CANCELLED   (the transition graph is enforced by the service, see ORDER_LIFECYCLE.md)
-- payment_status: AWAITING_PAYMENT | AWAITING_COLLECTION -> PAID | VOIDED ; PAID -> REFUND_PENDING -> REFUNDED
ALTER TABLE orders
    ADD CONSTRAINT chk_orders_order_status CHECK (order_status IN
        ('CREATING', 'PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'FAILED')),
    ADD CONSTRAINT chk_orders_payment_status CHECK (payment_status IN
        ('AWAITING_PAYMENT', 'AWAITING_COLLECTION', 'PAID', 'VOIDED', 'REFUND_PENDING', 'REFUNDED')),
    -- COD waits for collection; every other method waits for an online payment.
    ADD CONSTRAINT chk_orders_payment_method_state CHECK (
        (payment_status <> 'AWAITING_COLLECTION' OR payment_method = 'COD') AND
        (payment_status <> 'AWAITING_PAYMENT' OR payment_method <> 'COD')),
    -- Allowed (order_status, payment_status) pairs. Always update both columns in ONE statement.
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
-- 2. payment_attempts: COD + VOIDED, completion timestamp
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

-- Attempt lifecycle: INITIATED -> SUCCEEDED | FAILED | VOIDED ; SUCCEEDED -> REFUNDED
-- COD: one attempt (INITIATED) is created when the order is placed and becomes SUCCEEDED when the
-- carrier delivers and the cash is collected; VOIDED when the order is cancelled before that.
ALTER TABLE payment_attempts
    ADD CONSTRAINT chk_payment_attempt_method CHECK (method IN ('COD', 'BANK_TRANSFER', 'MOCK_ONLINE')),
    ADD CONSTRAINT chk_payment_attempt_status CHECK (status IN ('INITIATED', 'SUCCEEDED', 'FAILED', 'VOIDED', 'REFUNDED')),
    ADD CONSTRAINT chk_payment_attempt_completed CHECK ((status = 'INITIATED') = (completed_at IS NULL));

-- ============================================================
-- 3. shipments: shipment_status state machine (one shipment per order in the MVP)
-- ============================================================
-- Created in the same transaction in which the order becomes CONFIRMED.
-- PENDING -> PACKING -> PACKED -> SHIPPED -> IN_TRANSIT -> OUT_FOR_DELIVERY -> DELIVERED
--                                                           OUT_FOR_DELIVERY -> DELIVERY_FAILED -> OUT_FOR_DELIVERY | RETURNED_TO_SENDER
-- PENDING | PACKING -> CANCELLED. After PACKED the order can no longer be cancelled through the normal flow.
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
-- 4. order_status_history: append-only audit/timeline for all three state machines
-- ============================================================
-- Every status change (ORDER, SHIPMENT, PAYMENT; RETURN and REFUND are reserved for the returns
-- framework) inserts one row in the same transaction as the change. seq gives a stable order.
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
-- 5. return_requests (framework): states and structure only
-- ============================================================
-- REQUESTED -> APPROVED -> RECEIVED -> REFUNDED ; REQUESTED -> REJECTED ; REQUESTED | APPROVED -> CANCELLED
-- Whole-order returns in the MVP framework; line-level returns would add return_request_items in a later migration.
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
-- 6. refunds: used by cancellation (implemented) and by returns (framework)
-- ============================================================
-- PENDING -> SUCCEEDED | FAILED ; FAILED can be retried (a retry keeps the same row and idempotency_key).
-- The MVP refund provider is a mock that succeeds immediately; REFUND_PENDING exists for the
-- failure/retry path and for a future real gateway.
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
