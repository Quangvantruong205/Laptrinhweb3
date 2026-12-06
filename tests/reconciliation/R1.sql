USE inventory_db;

-- R1: bucket flash bằng available_qty của allocation ACTIVE duy nhất
SELECT s.variant_id, s.location_id, s.flash_available_qty, COALESCE(a.available_qty,0) AS alloc_available
FROM inventory_stock s
LEFT JOIN flash_sale_allocations a
  ON a.variant_id = s.variant_id AND a.location_id = s.location_id AND a.status = 'ACTIVE'
WHERE s.flash_available_qty <> COALESCE(a.available_qty,0);
