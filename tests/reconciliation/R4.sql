USE inventory_db;

-- R4: user-limit reserved_qty bằng các reservation HELD của người dùng cho item đó
SELECT l.campaign_item_id, l.user_id, l.reserved_qty, COALESCE(SUM(r.quantity),0) AS held_qty
FROM flash_sale_user_limits l
LEFT JOIN flash_sale_allocations a ON a.campaign_item_id = l.campaign_item_id
LEFT JOIN reservations r ON r.allocation_id = a.id AND r.user_id = l.user_id AND r.status = 'HELD'
GROUP BY l.campaign_item_id, l.user_id, l.reserved_qty
HAVING l.reserved_qty <> COALESCE(SUM(r.quantity),0);
