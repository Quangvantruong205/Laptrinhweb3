USE inventory_db;

-- R3: allocation.reserved_qty bằng tổng các reservation HELD của nó
SELECT a.id, a.reserved_qty, COALESCE(SUM(r.quantity),0) AS held_qty
FROM flash_sale_allocations a
LEFT JOIN reservations r ON r.allocation_id = a.id AND r.status = 'HELD'
GROUP BY a.id, a.reserved_qty
HAVING a.reserved_qty <> COALESCE(SUM(r.quantity),0);
