USE order_db;

-- O1: every CONFIRMED order has a shipment that is still in progress
SELECT o.id AS order_id, o.order_status, s.shipment_status
FROM orders o
LEFT JOIN shipments s ON s.order_id = o.id
WHERE o.order_status = 'CONFIRMED'
  AND (s.id IS NULL OR s.shipment_status NOT IN
       ('PENDING','PACKING','PACKED','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERY_FAILED'));
