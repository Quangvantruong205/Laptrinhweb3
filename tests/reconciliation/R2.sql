USE inventory_db;

-- R2: stock.reserved_qty bằng tổng các reservation HELD
SELECT s.variant_id, s.location_id, s.reserved_qty, COALESCE(SUM(r.quantity),0) AS held_qty
FROM inventory_stock s
LEFT JOIN reservations r
  ON r.variant_id = s.variant_id AND r.location_id = s.location_id AND r.status = 'HELD'
GROUP BY s.variant_id, s.location_id, s.reserved_qty
HAVING s.reserved_qty <> COALESCE(SUM(r.quantity),0);
