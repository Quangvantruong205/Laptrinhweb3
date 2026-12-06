#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Compare the reference ERD (SVG) with the schema currently loaded in a LOCAL MySQL.

The ERD is reference material only (one shared database). The project keeps one database per service,
so this script maps ERD tables to service tables and reports, per mapped table, the ERD columns that have
no equivalent. Load all Flyway migrations (V1..Vn) of the five services before running it.

Usage:  python3 scripts/erd_compare.py [path/to/erd.svg]
Result: docs/business/DOI_CHIEU_ERD.md explains every finding and the decision taken.
"""
import re, subprocess, sys, xml.etree.ElementTree as ET
from pathlib import Path

SVG = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parents[1] / "docs/diagrams/reference/ecommerce_database_erd.svg")
DBS = ("auth_db", "product_db", "inventory_db", "order_db", "flashsale_db")

# ERD table -> project table (owner database in the comment)
MAP = {"users": "users", "roles": "roles", "user_roles": "user_roles",                       # auth_db
       "addresses": "customer_addresses", "carts": "carts", "cart_items": "cart_items",      # order_db
       "wishlists": "wishlists", "wishlist_items": "wishlist_items", "orders": "orders",
       "order_items": "order_items", "order_status_history": "order_status_history",
       "payments": "payment_attempts", "shipments": "shipments", "returns": "return_requests", "refunds": "refunds",
       "categories": "categories", "products": "products", "product_images": "product_images",  # product_db
       "product_variants": "product_variants",
       "inventories": "inventory_stock", "inventory_transactions": "inventory_movements"}       # inventory_db
# ERD column -> project column, where the meaning is the same but the name differs
SYN = {"orders": {"order_code": "order_number", "total_amount": "grand_total", "discount_amount": "discount_total",
                  "shipping_address": "recipient_address_line", "note": "delivery_note", "status": "order_status"},
       "order_items": {"product_name": "product_name_snapshot", "sku": "sku_snapshot", "variant_name": "size_snapshot",
                       "unit_sale_price": "unit_price"},
       "payments": {"payment_method": "method", "transaction_id": "payment_reference", "paid_at": "completed_at"},
       "shipments": {"carrier": "carrier_code", "status": "shipment_status"},
       "inventories": {"stock_on_hand": "on_hand_qty", "reserved_quantity": "reserved_qty"},
       "inventory_transactions": {"transaction_type": "movement_type", "created_by": "actor_id"},
       "order_status_history": {"old_status": "from_status", "new_status": "to_status", "changed_by": "actor_id", "note": "reason"},
       "returns": {"reason": "reason_code", "approved_at": "decided_at", "status": "return_status"},
       "refunds": {"payment_id": "payment_attempt_id", "transaction_id": "refund_reference", "refunded_at": "processed_at",
                   "return_id": "return_request_id", "status": "refund_status", "method": "provider"},
       "roles": {"code": "role_code"}}


def erd_tables(path):
    root = ET.fromstring(Path(path).read_text(encoding="utf-8"))
    texts = [(int(float(e.attrib["x"])), (e.text or "").strip()) for e in root.iter()
             if e.tag.split("}")[-1] == "text" and (e.text or "").strip() and "y" in e.attrib and float(e.attrib["y"]) > 150]
    tables, cur = {}, None
    for x, t in texts:
        if ": " in t and cur and x == cur[0]:
            tables[cur[1]].append(re.sub(r"^(PK FK|PK|FK)\s+", "", t).split(":")[0].strip())
        elif re.fullmatch(r"[a-z_]+", t):
            cur = (x, t); tables[t] = []
    return {k: v for k, v in tables.items() if v}


def project_columns():
    sql = ("SELECT table_name, column_name FROM information_schema.columns WHERE table_schema IN (%s)"
           % ",".join(f"'{d}'" for d in DBS))
    out = subprocess.run(["mysql", "-uroot", "-N", "-B", "-e", sql], capture_output=True, text=True, check=True).stdout
    cols = {}
    for line in out.strip().split("\n"):
        if line:
            t, c = line.split("\t"); cols.setdefault(t, set()).add(c)
    return cols


def main():
    erd = erd_tables(SVG); ours = project_columns()
    print(f"ERD: {len(erd)} tables, {sum(map(len, erd.values()))} columns; mapped: {len(MAP)}; unmapped: {len(erd) - len(MAP)}")
    print("\nERD tables with no project table:")
    for t in erd:
        if t not in MAP: print(f"  - {t} ({len(erd[t])} columns)")
    print("\nERD columns with no equivalent (after synonyms):")
    for t, m in MAP.items():
        miss = [c for c in erd.get(t, []) if SYN.get(t, {}).get(c, c) not in ours.get(m, set())]
        print(f"  {t:24s} -> {m:22s} {miss if miss else '-'}")


if __name__ == "__main__":
    main()
