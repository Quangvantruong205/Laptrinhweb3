USE order_db;

-- O2: an order is COMPLETED if and only if its shipment is DELIVERED
SELECT o.id AS order_id, o.order_status, s.shipment_status
FROM orders o
LEFT JOIN shipments s ON s.order_id = o.id
WHERE (o.order_status = 'COMPLETED' AND (s.id IS NULL OR s.shipment_status <> 'DELIVERED'))
   OR (s.shipment_status = 'DELIVERED' AND o.order_status <> 'COMPLETED');
