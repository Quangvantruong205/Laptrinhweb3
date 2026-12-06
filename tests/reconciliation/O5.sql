USE order_db;

-- O5: refunds agree with payment_status and never exceed the amount paid
SELECT o.id AS order_id, o.payment_status
FROM orders o
WHERE (o.payment_status = 'REFUNDED' AND NOT EXISTS
          (SELECT 1 FROM refunds r WHERE r.order_id = o.id AND r.refund_status = 'SUCCEEDED'))
   OR (o.payment_status = 'REFUND_PENDING' AND NOT EXISTS
          (SELECT 1 FROM refunds r WHERE r.order_id = o.id AND r.refund_status IN ('PENDING','FAILED')))
   OR (o.payment_status NOT IN ('REFUNDED','REFUND_PENDING') AND EXISTS
          (SELECT 1 FROM refunds r WHERE r.order_id = o.id AND r.refund_status = 'SUCCEEDED'))
   OR EXISTS (SELECT 1
              FROM refunds r JOIN payment_attempts a ON a.id = r.payment_attempt_id
              WHERE r.order_id = o.id AND r.refund_status <> 'FAILED'
              GROUP BY r.payment_attempt_id, a.amount
              HAVING SUM(r.amount) > a.amount);
