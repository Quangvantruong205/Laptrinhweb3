USE order_db;

-- O4: payment_status agrees with the payment attempts
SELECT o.id AS order_id, o.payment_status, o.payment_method
FROM orders o
WHERE (o.payment_status = 'PAID' AND NOT EXISTS
          (SELECT 1 FROM payment_attempts a WHERE a.order_id = o.id AND a.status = 'SUCCEEDED'))
   OR (o.payment_status = 'AWAITING_COLLECTION' AND NOT EXISTS
          (SELECT 1 FROM payment_attempts a WHERE a.order_id = o.id AND a.method = 'COD' AND a.status = 'INITIATED'))
   OR (o.payment_status = 'AWAITING_PAYMENT' AND EXISTS
          (SELECT 1 FROM payment_attempts a WHERE a.order_id = o.id AND a.status = 'SUCCEEDED'))
   OR (o.payment_status = 'VOIDED' AND EXISTS
          (SELECT 1 FROM payment_attempts a WHERE a.order_id = o.id AND a.status IN ('INITIATED','SUCCEEDED')));
