USE order_db;

-- O3: orders that are not in fulfilment have no live shipment
--     (CANCELLED orders may only own a CANCELLED or RETURNED_TO_SENDER shipment)
SELECT o.id AS order_id, o.order_status, s.shipment_status
FROM orders o
JOIN shipments s ON s.order_id = o.id
WHERE o.order_status IN ('CREATING','PENDING_PAYMENT','EXPIRED','FAILED')
   OR (o.order_status = 'CANCELLED' AND s.shipment_status NOT IN ('CANCELLED','RETURNED_TO_SENDER'));
