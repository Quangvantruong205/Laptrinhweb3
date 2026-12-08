#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kiểm thử ở mức database cho migration V1 -> V2 -> V3 và các quy tắc vòng đời đơn hàng.
Chỉ chạy trên MySQL 8 ở máy local, loại dùng xong bỏ (script xoá và tạo lại năm database của các service!).
Xem tests/db/README.md."""
import pymysql, subprocess, threading, uuid, sys, os, glob, datetime
from collections import Counter

from pathlib import Path
ROOT = os.environ.get("PROJECT_ROOT", str(Path(__file__).resolve().parents[2]))
SOCK = os.environ.get("MYSQL_SOCKET", "/var/run/mysqld/mysqld.sock")
results = []


def conn(db=None, autocommit=True):
    return pymysql.connect(unix_socket=SOCK, user="root", database=db, autocommit=autocommit)


def sh(cmd):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, executable="/bin/bash")
    return r.returncode, (r.stdout + r.stderr).strip()


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS  " if cond else "FAIL  ") + name + (f"   [{detail}]" if detail and not cond else ""))


def run(db, sql, args=None):
    c = conn(db); cur = c.cursor(); cur.execute(sql, args); rows = cur.fetchall(); c.close(); return rows


def ok(name, db, sql, args=None):
    try:
        run(db, sql, args); check(name, True)
    except pymysql.err.MySQLError as e:
        check(name, False, f"{e.args[0]} {e.args[1][:100]}")


def err(name, db, sql, args=None, code=3819):
    try:
        run(db, sql, args); check(name + " (must be rejected)", False, "was accepted")
    except pymysql.err.MySQLError as e:
        check(name, e.args[0] == code, f"wrong error {e.args[0]}: {e.args[1][:100]}")


def uid(): return str(uuid.uuid4())


def insert(db, table, **cols):
    keys = ",".join(cols); ph = ",".join(["%s"] * len(cols))
    run(db, f"INSERT INTO {table}({keys}) VALUES({ph})", list(cols.values()))


def order_cols(status, pay, method, **kw):
    oid = uid()
    c = dict(id=oid, order_number="N" + oid[:10], user_id="u1", payment_method=method, order_status=status,
             payment_status=pay, subtotal=100000, grand_total=100000, recipient_name="A", recipient_phone="1",
             recipient_province="HCM", recipient_address_line="x", idempotency_key=oid, request_hash="a" * 64)
    c.update(kw); return c


def new_order(status, pay, method, **kw):
    c = order_cols(status, pay, method, **kw); insert("order_db", "orders", **c); return c["id"]


# ============================================================ chuẩn bị
print("== setup: init script + V1 for all services")
sh("for d in auth_db product_db inventory_db order_db flashsale_db; do mysql -uroot -e \"drop database if exists $d\"; done")
rc, out = sh("MYSQL_ROOT_PASSWORD= AUTH_DB_PASSWORD=a PRODUCT_DB_PASSWORD=p INVENTORY_DB_PASSWORD=i ORDER_DB_PASSWORD=o FLASHSALE_DB_PASSWORD=f bash %s/infrastructure/mysql/init/01-create-databases.sh" % ROOT)
check("init script creates databases", rc == 0, out)
MIG = {"auth-service": "auth_db", "product-service": "product_db", "inventory-service": "inventory_db",
       "order-service": "order_db", "flash-sale-service": "flashsale_db"}
for svc, db in MIG.items():
    f = glob.glob(f"{ROOT}/services/{svc}/src/main/resources/db/migration/V1__*.sql")[0]
    rc, out = sh(f"mysql -uroot -D {db} < {f}")
    check(f"V1 {db}", rc == 0, out)

# ============================================================ A. dữ liệu cũ qua V2
print("\n== A. rows created under V1 survive V2 with the intended mapping")
LEGACY = [  # nhãn, trạng thái cũ, thanh toán cũ, phương thức, order_status mong đợi, payment_status mong đợi
    ("L01", "CREATING", "UNPAID", "COD", "CREATING", "AWAITING_COLLECTION"),
    ("L02", "CREATING", "UNPAID", "MOCK_ONLINE", "CREATING", "AWAITING_PAYMENT"),
    ("L03", "PENDING_PAYMENT", "UNPAID", "MOCK_ONLINE", "PENDING_PAYMENT", "AWAITING_PAYMENT"),
    ("L04", "PENDING_PAYMENT", "PENDING", "BANK_TRANSFER", "PENDING_PAYMENT", "AWAITING_PAYMENT"),
    ("L05", "PENDING_PAYMENT", "UNPAID", "COD", "CONFIRMED", "AWAITING_COLLECTION"),
    ("L06", "PENDING_COD", "UNPAID", "COD", "CONFIRMED", "AWAITING_COLLECTION"),
    ("L07", "PAID", "PAID", "MOCK_ONLINE", "CONFIRMED", "PAID"),
    ("L08", "PROCESSING", "PAID", "BANK_TRANSFER", "CONFIRMED", "PAID"),
    ("L09", "PROCESSING", "UNPAID", "COD", "CONFIRMED", "AWAITING_COLLECTION"),
    ("L10", "SHIPPED", "PAID", "MOCK_ONLINE", "CONFIRMED", "PAID"),
    ("L11", "SHIPPED", "UNPAID", "COD", "CONFIRMED", "AWAITING_COLLECTION"),
    ("L12", "SHIPPED", "UNPAID", "MOCK_ONLINE", "PENDING_PAYMENT", "AWAITING_PAYMENT"),
    ("L13", "COMPLETED", "PAID", "MOCK_ONLINE", "COMPLETED", "PAID"),
    ("L14", "COMPLETED", "UNPAID", "COD", "COMPLETED", "PAID"),
    ("L15", "COMPLETED", "REFUNDED", "MOCK_ONLINE", "COMPLETED", "REFUNDED"),
    ("L16", "CANCELLED", "UNPAID", "COD", "CANCELLED", "VOIDED"),
    ("L17", "CANCELLED", "PAID", "MOCK_ONLINE", "CANCELLED", "REFUND_PENDING"),
    ("L18", "CANCELLED", "REFUNDED", "MOCK_ONLINE", "CANCELLED", "REFUNDED"),
    ("L19", "CANCELLED", "FAILED", "MOCK_ONLINE", "CANCELLED", "VOIDED"),
    ("L20", "EXPIRED", "UNPAID", "MOCK_ONLINE", "EXPIRED", "VOIDED"),
    ("L21", "FAILED", "UNPAID", "COD", "FAILED", "VOIDED"),
]
OLD_TS = "2026-01-02 03:04:05.000000"
ids = {}
for tag, st, pay, method, *_ in LEGACY:
    oid = uid(); ids[tag] = oid
    run("order_db", """INSERT INTO orders(id,order_number,user_id,payment_method,status,payment_status,subtotal,grand_total,
        recipient_name,recipient_phone,recipient_province,recipient_address_line,idempotency_key,request_hash,created_at,updated_at)
        VALUES(%s,%s,'u1',%s,%s,%s,100000,100000,'A','1','HCM','x',%s,%s,%s,%s)""",
        (oid, tag, method, st, pay, oid, "a" * 64, OLD_TS, OLD_TS))
legacy_attempts = {"L07": "SUCCEEDED", "L03": "INITIATED", "L19": "FAILED", "L18": "REFUNDED"}
for tag, st in legacy_attempts.items():
    run("order_db", """INSERT INTO payment_attempts(id,order_id,method,payment_reference,amount,status,idempotency_key,created_at,updated_at)
        VALUES(%s,%s,'MOCK_ONLINE',%s,100000,%s,%s,%s,%s)""", (uid(), ids[tag], "REF-" + tag, st, "k-" + tag, OLD_TS, OLD_TS))
# Giữ chỗ kiểu cũ của inventory (cấu trúc V1)
run("inventory_db", "INSERT INTO inventory_locations(id,code,name,location_type,is_online_default) VALUES('LOC1','ONLINE','Online','ONLINE_WAREHOUSE',1)")
run("inventory_db", "INSERT INTO inventory_stock(variant_id,location_id,on_hand_qty,regular_available_qty) VALUES('V1','LOC1',10,10)")
run("inventory_db", "INSERT INTO reservations(id,order_id,user_id,variant_id,location_id,reservation_type,quantity,status,expires_at,confirmed_at) VALUES('R-OLD','o-old','u1','V1','LOC1','NORMAL',1,'CONFIRMED',NOW(6),NOW(6))")

V2_ORDER = glob.glob(f"{ROOT}/services/order-service/src/main/resources/db/migration/V2__*.sql")[0]
V2_INV = glob.glob(f"{ROOT}/services/inventory-service/src/main/resources/db/migration/V2__*.sql")[0]
rc, out = sh(f"mysql -uroot -D order_db < {V2_ORDER}"); check("order_db V2 applies on top of V1 data", rc == 0, out)
rc, out = sh(f"mysql -uroot -D inventory_db < {V2_INV}"); check("inventory_db V2 applies on top of V1 data", rc == 0, out)

bad = []
for tag, st, pay, method, eo, ep in LEGACY:
    r = run("order_db", "SELECT order_status,payment_status,updated_at,completed_at,cancelled_at,cancelled_by,cancel_reason,confirmed_at FROM orders WHERE id=%s", (ids[tag],))[0]
    if (r[0], r[1]) != (eo, ep): bad.append((tag, (r[0], r[1]), (eo, ep)))
    if r[2] != datetime.datetime(2026, 1, 2, 3, 4, 5): bad.append((tag, "updated_at changed", str(r[2])))
    if eo == "COMPLETED" and r[3] is None: bad.append((tag, "completed_at missing"))
    if eo == "CANCELLED" and (r[4] is None or r[5] is None or r[6] is None): bad.append((tag, "cancel fields missing"))
    if eo in ("CONFIRMED", "COMPLETED") and r[7] is None: bad.append((tag, "confirmed_at missing"))
check("all 21 legacy order/payment combinations map to a valid new pair, timestamps preserved", not bad, str(bad[:3]))
rows = run("order_db", "SELECT status, completed_at IS NULL FROM payment_attempts ORDER BY status")
check("legacy payment_attempts: completed_at set for finished attempts only",
      all((s == "INITIATED") == bool(n) for s, n in rows), str(rows))
check("legacy reservation untouched by inventory V2", run("inventory_db", "SELECT status FROM reservations WHERE id='R-OLD'")[0][0] == "CONFIRMED")
check("index follows column rename", run("order_db", "SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema='order_db' AND table_name='orders' AND index_name='idx_orders_status_created' AND column_name='order_status'")[0][0] == 1)

# ------------------------------------------------------------ A2. V2 -> V3 với dữ liệu ghi trước V3
print("\n== A2. rows written under V2 survive V3 (list_price backfill, movement reference and actor backfill)")
run("order_db", """INSERT INTO order_items(id,order_id,product_id,variant_id,product_name_snapshot,sku_snapshot,unit_price,quantity,discount_amount,line_total)
    VALUES('OI-OLD',%s,'p1','v1','Tank','SKU1',90000,2,0,180000)""", (ids["L07"],))
for mid, mtype in [("M-OLD1", "STOCK_ADJUSTMENT"), ("M-OLD2", "INITIAL_STOCK")]:
    run("inventory_db", """INSERT INTO inventory_movements(id,variant_id,location_id,reference_type,reference_id,movement_type,quantity,
        delta_on_hand,delta_regular,delta_flash,delta_reserved,after_on_hand,after_regular,after_flash,after_reserved)
        VALUES(%s,'V1','LOC1','MANUAL',NULL,%s,1,1,1,0,0,11,11,0,0)""", (mid, mtype))
V3_ORDER = glob.glob(f"{ROOT}/services/order-service/src/main/resources/db/migration/V3__*.sql")[0]
V3_INV = glob.glob(f"{ROOT}/services/inventory-service/src/main/resources/db/migration/V3__*.sql")[0]
rc, out = sh(f"mysql -uroot -D order_db < {V3_ORDER}"); check("order_db V3 applies on top of V2 data", rc == 0, out)
rc, out = sh(f"mysql -uroot -D inventory_db < {V3_INV}"); check("inventory_db V3 applies on top of V2 data (incl. an old adjustment without actor)", rc == 0, out)
r = run("order_db", "SELECT list_price, unit_price FROM order_items WHERE id='OI-OLD'")[0]
check("pre-V3 order item: list_price backfilled with unit_price", r[0] == r[1] == 90000, str(r))
mrows = run("inventory_db", "SELECT id, reference_id, actor_type, actor_id, note FROM inventory_movements WHERE id IN ('M-OLD1','M-OLD2') ORDER BY id")
check("pre-V3 movements get a unique non-null reference", len(mrows) == 2 and all(m[1] for m in mrows) and mrows[0][1] != mrows[1][1], str(mrows))
check("pre-V3 STOCK_ADJUSTMENT is marked with an explicit unknown admin and reason",
      mrows[0][2] == "ADMIN" and mrows[0][3] == "UNKNOWN_BEFORE_V3" and bool(mrows[0][4]), str(mrows[0]))
check("pre-V3 non-adjustment movement keeps actor SYSTEM", mrows[1][2] == "SYSTEM" and mrows[1][3] is None, str(mrows[1]))

# ============================================================ B. ràng buộc
print("\n== B. order_status x payment_status matrix and field rules")
now = "2026-12-01 10:00:00.000000"
oid_cod = new_order("CONFIRMED", "AWAITING_COLLECTION", "COD", confirmed_at=now)
check("COD order CONFIRMED + AWAITING_COLLECTION accepted", True)
oid_on = new_order("PENDING_PAYMENT", "AWAITING_PAYMENT", "MOCK_ONLINE")
check("online order PENDING_PAYMENT + AWAITING_PAYMENT accepted", True)
for name, st, pay, method, kw in [
    ("CONFIRMED + AWAITING_PAYMENT is rejected", "CONFIRMED", "AWAITING_PAYMENT", "MOCK_ONLINE", dict(confirmed_at=now)),
    ("COD + AWAITING_PAYMENT rejected", "PENDING_PAYMENT", "AWAITING_PAYMENT", "COD", {}),
    ("online method + AWAITING_COLLECTION rejected", "CONFIRMED", "AWAITING_COLLECTION", "MOCK_ONLINE", dict(confirmed_at=now)),
    ("PENDING_PAYMENT + PAID rejected", "PENDING_PAYMENT", "PAID", "MOCK_ONLINE", {}),
    ("CANCELLED + AWAITING_COLLECTION rejected", "CANCELLED", "AWAITING_COLLECTION", "COD", dict(cancelled_at=now, cancelled_by="CUSTOMER", cancel_reason="CUSTOMER_REQUEST")),
    ("FAILED + PAID rejected", "FAILED", "PAID", "MOCK_ONLINE", {}),
    ("CREATING + PAID rejected", "CREATING", "PAID", "MOCK_ONLINE", {}),
    ("old status value PAID rejected", "PAID", "PAID", "MOCK_ONLINE", {}),
    ("old payment value UNPAID rejected", "CREATING", "UNPAID", "MOCK_ONLINE", {}),
    ("CANCELLED without cancelled_at/by/reason rejected", "CANCELLED", "VOIDED", "COD", {}),
    ("COMPLETED without completed_at rejected", "COMPLETED", "PAID", "MOCK_ONLINE", dict(confirmed_at=now)),
    ("completed_at on a non-COMPLETED order rejected", "CONFIRMED", "PAID", "MOCK_ONLINE", dict(confirmed_at=now, completed_at=now)),
    ("CONFIRMED without confirmed_at rejected", "CONFIRMED", "PAID", "MOCK_ONLINE", {}),
    ("invalid cancelled_by rejected", "CANCELLED", "VOIDED", "COD", dict(cancelled_at=now, cancelled_by="ROBOT", cancel_reason="X")),
]:
    err(name, "order_db", "INSERT INTO orders(" + ",".join(order_cols(st, pay, method, **kw)) + ") VALUES(" + ",".join(["%s"] * len(order_cols(st, pay, method, **kw))) + ")",
        list(order_cols(st, pay, method, **kw).values()))
new_order("CANCELLED", "VOIDED", "COD", cancelled_at=now, cancelled_by="CUSTOMER", cancel_reason="CUSTOMER_REQUEST", confirmed_at=now)
new_order("CANCELLED", "REFUND_PENDING", "MOCK_ONLINE", cancelled_at=now, cancelled_by="ADMIN", cancel_reason="ADMIN_REQUEST", confirmed_at=now)
new_order("COMPLETED", "REFUNDED", "MOCK_ONLINE", completed_at=now, confirmed_at=now)
check("valid CANCELLED/VOIDED, CANCELLED/REFUND_PENDING, COMPLETED/REFUNDED accepted", True)
err("changing order_status alone (leaving payment AWAITING_COLLECTION) is rejected", "order_db",
    "UPDATE orders SET order_status='CANCELLED', cancelled_at=NOW(6), cancelled_by='CUSTOMER', cancel_reason='CUSTOMER_REQUEST' WHERE id=%s", (oid_cod,))
ok("changing both columns in one UPDATE is accepted", "order_db",
   "UPDATE orders SET order_status='CANCELLED', payment_status='VOIDED', cancelled_at=NOW(6), cancelled_by='CUSTOMER', cancel_reason='CUSTOMER_REQUEST', version=version+1 WHERE id=%s", (oid_cod,))

print("\n== payment_attempts: COD and VOIDED")
oid2 = new_order("CONFIRMED", "AWAITING_COLLECTION", "COD", confirmed_at=now)
pa = lambda **k: dict(id=uid(), order_id=oid2, method="COD", payment_reference="R" + uid()[:12], amount=100000, status="INITIATED", idempotency_key=uid(), **k)
ok("COD attempt INITIATED accepted", "order_db", "INSERT INTO payment_attempts(id,order_id,method,payment_reference,amount,status,idempotency_key) VALUES(%s,%s,%s,%s,%s,%s,%s)", list(pa().values()))
for name, st, comp in [("INITIATED with completed_at rejected", "INITIATED", now), ("SUCCEEDED without completed_at rejected", "SUCCEEDED", None), ("unknown attempt status rejected", "PENDING", None)]:
    c = pa(); c["status"] = st
    err(name, "order_db", "INSERT INTO payment_attempts(id,order_id,method,payment_reference,amount,status,idempotency_key,completed_at) VALUES(%s,%s,%s,%s,%s,%s,%s,%s)", list(c.values()) + [comp])
c = pa(); c["status"] = "VOIDED"
ok("VOIDED attempt with completed_at accepted", "order_db", "INSERT INTO payment_attempts(id,order_id,method,payment_reference,amount,status,idempotency_key,completed_at) VALUES(%s,%s,%s,%s,%s,%s,%s,%s)", list(c.values()) + [now])
c = pa(); c["method"] = "CARD"
err("unknown payment method rejected", "order_db", "INSERT INTO payment_attempts(id,order_id,method,payment_reference,amount,status,idempotency_key) VALUES(%s,%s,%s,%s,%s,%s,%s)", list(c.values()))

print("\n== shipments")
def shp(order, **kw):
    c = dict(id=uid(), order_id=order); c.update(kw); return c
def ins_shp(c): return ("INSERT INTO shipments(" + ",".join(c) + ") VALUES(" + ",".join(["%s"] * len(c)) + ")", list(c.values()))
o_s = new_order("CONFIRMED", "AWAITING_COLLECTION", "COD", confirmed_at=now)
q, a = ins_shp(shp(o_s)); ok("shipment PENDING accepted", "order_db", q, a)
q, a = ins_shp(shp(o_s)); err("second shipment for the same order rejected", "order_db", q, a, 1062)
def fresh(): return new_order("CONFIRMED", "AWAITING_COLLECTION", "COD", confirmed_at=now)
for name, kw, code in [
    ("PACKED without packed_at rejected", dict(shipment_status="PACKED"), 3819),
    ("SHIPPED without tracking number rejected", dict(shipment_status="SHIPPED", packed_at=now, shipped_at=now, carrier_code="MOCK_STANDARD"), 3819),
    ("DELIVERED without delivered_at rejected", dict(shipment_status="DELIVERED", packed_at=now, shipped_at=now, carrier_code="MOCK_STANDARD", tracking_number="T" + uid()[:8]), 3819),
    ("delivered_at on a non-DELIVERED shipment rejected", dict(shipment_status="PENDING", delivered_at=now), 3819),
    ("CANCELLED without cancelled_at rejected", dict(shipment_status="CANCELLED"), 3819),
    ("delivery_attempts above 3 rejected", dict(delivery_attempts=4), 3819),
    ("unknown carrier rejected", dict(carrier_code="DHL"), 3819),
    ("unknown shipment status rejected", dict(shipment_status="DISPATCHED"), 3819),
]:
    q, a = ins_shp(shp(fresh(), **kw)); err(name, "order_db", q, a, code)
q, a = ins_shp(shp(fresh(), shipment_status="DELIVERED", packed_at=now, shipped_at=now, delivered_at=now, carrier_code="MOCK_STANDARD", tracking_number="TDONE1")); ok("complete DELIVERED shipment accepted", "order_db", q, a)
q, a = ins_shp(shp(fresh(), shipment_status="SHIPPED", packed_at=now, shipped_at=now, carrier_code="MOCK_EXPRESS", tracking_number="TDONE1")); err("duplicate tracking number rejected", "order_db", q, a, 1062)

print("\n== order_status_history")
def hist(**kw):
    c = dict(id=uid(), order_id=o_s, entity_type="SHIPMENT", entity_id=uid(), from_status="PENDING", to_status="PACKING", actor_type="ADMIN"); c.update(kw)
    return ("INSERT INTO order_status_history(" + ",".join(c) + ") VALUES(" + ",".join(["%s"] * len(c)) + ")", list(c.values()))
q, a = hist(); ok("history row accepted", "order_db", q, a)
q, a = hist(from_status=None, to_status="PENDING", entity_type="ORDER"); ok("first history row (from_status NULL) accepted", "order_db", q, a)
for name, kw in [("unknown entity type rejected", dict(entity_type="CART")), ("from_status equal to to_status rejected", dict(from_status="PACKING", to_status="PACKING")), ("unknown actor rejected", dict(actor_type="ROBOT"))]:
    q, a = hist(**kw); err(name, "order_db", q, a)
seqs = [r[0] for r in run("order_db", "SELECT seq FROM order_status_history WHERE order_id=%s ORDER BY seq", (o_s,))]
check("history seq strictly increases", seqs == sorted(set(seqs)) and len(seqs) == 2, str(seqs))

print("\n== return_requests (framework) and refunds")
o_r = new_order("COMPLETED", "PAID", "MOCK_ONLINE", completed_at=now, confirmed_at=now)
att = uid(); insert("order_db", "payment_attempts", id=att, order_id=o_r, method="MOCK_ONLINE", payment_reference="RP" + uid()[:10], amount=100000, status="SUCCEEDED", idempotency_key=uid(), completed_at=now)
rr1 = uid()
ok("return request REQUESTED accepted", "order_db", "INSERT INTO return_requests(id,order_id,user_id,reason_code) VALUES(%s,%s,'u1','DAMAGED')", (rr1, o_r))
err("second OPEN return request for the order rejected", "order_db", "INSERT INTO return_requests(id,order_id,user_id,reason_code) VALUES(%s,%s,'u1','DAMAGED')", (uid(), o_r), 1062)
ok("REQUESTED -> REJECTED (decided_at set)", "order_db", "UPDATE return_requests SET return_status='REJECTED', decided_at=NOW(6), decided_by='admin1' WHERE id=%s", (rr1,))
rr2 = uid()
ok("a new return request is allowed once the previous one is closed", "order_db", "INSERT INTO return_requests(id,order_id,user_id,reason_code) VALUES(%s,%s,'u1','WRONG_SIZE')", (rr2, o_r))
err("APPROVED without decided_at rejected", "order_db", "UPDATE return_requests SET return_status='APPROVED' WHERE id=%s", (rr2,))
ok("APPROVED with decided_at accepted", "order_db", "UPDATE return_requests SET return_status='APPROVED', decided_at=NOW(6) WHERE id=%s", (rr2,))
err("RECEIVED without received_at rejected", "order_db", "UPDATE return_requests SET return_status='RECEIVED' WHERE id=%s", (rr2,))
ok("RECEIVED with received_at accepted", "order_db", "UPDATE return_requests SET return_status='RECEIVED', received_at=NOW(6) WHERE id=%s", (rr2,))
RF = lambda **k: dict(dict(id=uid(), order_id=o_r, payment_attempt_id=att, reason="ORDER_CANCELLED", amount=100000, refund_reference="RF" + uid()[:12], idempotency_key=uid()), **k)
def ins_rf(c): return ("INSERT INTO refunds(" + ",".join(c) + ") VALUES(" + ",".join(["%s"] * len(c)) + ")", list(c.values()))
q, a = ins_rf(RF()); ok("refund PENDING accepted", "order_db", q, a)
for name, kw in [("reason RETURN without return_request_id rejected", dict(reason="RETURN")),
                 ("return_request_id on a non-RETURN refund rejected", dict(return_request_id=rr2)),
                 ("amount 0 rejected", dict(amount=0)),
                 ("PENDING refund with processed_at rejected", dict(processed_at=now)),
                 ("SUCCEEDED refund without processed_at rejected", dict(refund_status="SUCCEEDED")),
                 ("unknown refund reason rejected", dict(reason="BECAUSE"))]:
    q, a = ins_rf(RF(**kw)); err(name, "order_db", q, a)
q, a = ins_rf(RF(reason="RETURN", return_request_id=rr2, refund_status="SUCCEEDED", processed_at=now)); ok("RETURN refund linked to a return request accepted", "order_db", q, a)
k = uid(); q, a = ins_rf(RF(idempotency_key=k)); run("order_db", q, a)
q, a = ins_rf(RF(idempotency_key=k)); err("duplicate refund idempotency key per order rejected", "order_db", q, a, 1062)

print("\n== inventory V2 constraints")
def res(**kw):
    c = dict(id=uid(), order_id=uid(), user_id="u1", variant_id="V1", location_id="LOC1", reservation_type="NORMAL", quantity=1, status="CONFIRMED", expires_at=now, confirmed_at=now); c.update(kw); return c
def ins_res(c): return ("INSERT INTO reservations(" + ",".join(c) + ") VALUES(" + ",".join(["%s"] * len(c)) + ")", list(c.values()))
q, a = ins_res(res(status="RESTOCKED", restocked_at=now)); ok("RESTOCKED reservation with restocked_at accepted", "inventory_db", q, a)
q, a = ins_res(res(status="RESTOCKED")); err("RESTOCKED without restocked_at rejected", "inventory_db", q, a)
q, a = ins_res(res(restocked_at=now)); err("restocked_at on a non-RESTOCKED reservation rejected", "inventory_db", q, a)
q, a = ins_res(res(status="CANCELLED")); err("unknown reservation status rejected", "inventory_db", q, a)

# ============================================================ C. huỷ và đóng gói tranh nhau
print("\n== C. cancel vs pack race (compare-and-set), 200 trials")
N = 200
trials = []
for i in range(N):
    o = new_order("CONFIRMED", "AWAITING_COLLECTION", "COD", confirmed_at=now)
    s = uid(); insert("order_db", "shipments", id=s, order_id=o, shipment_status="PACKING")
    pid = uid(); insert("order_db", "payment_attempts", id=pid, order_id=o, method="COD", payment_reference="RC" + uid()[:12], amount=100000, status="INITIATED", idempotency_key=uid())
    trials.append((o, s, pid))
outcomes = Counter(); errors = []
def do_trial(o, s, pid):
    bar = threading.Barrier(2); res = {}
    def pack():
        try:
            c = conn("order_db", False); cur = c.cursor(); bar.wait()
            cur.execute("UPDATE shipments SET shipment_status='PACKED', packed_at=NOW(6), version=version+1 WHERE id=%s AND shipment_status='PACKING'", (s,))
            res["pack"] = cur.rowcount; c.commit(); c.close()
        except Exception as e: res["pack_err"] = repr(e)
    def cancel():
        try:
            c = conn("order_db", False); cur = c.cursor(); bar.wait()
            cur.execute("SELECT id FROM orders WHERE id=%s FOR UPDATE", (o,))
            cur.execute("UPDATE shipments SET shipment_status='CANCELLED', cancelled_at=NOW(6), version=version+1 WHERE id=%s AND shipment_status IN ('PENDING','PACKING')", (s,))
            if cur.rowcount == 1:
                cur.execute("UPDATE orders SET order_status='CANCELLED', payment_status='VOIDED', cancelled_at=NOW(6), cancelled_by='CUSTOMER', cancel_reason='CUSTOMER_REQUEST', version=version+1 WHERE id=%s AND order_status='CONFIRMED'", (o,))
                cur.execute("UPDATE payment_attempts SET status='VOIDED', completed_at=NOW(6) WHERE id=%s AND status='INITIATED'", (pid,))
                c.commit(); res["cancel"] = 1
            else:
                c.rollback(); res["cancel"] = 0
            c.close()
        except Exception as e: res["cancel_err"] = repr(e)
    t1, t2 = threading.Thread(target=pack), threading.Thread(target=cancel)
    t1.start(); t2.start(); t1.join(); t2.join()
    return res
for o, s, pid in trials:
    r = do_trial(o, s, pid)
    if "pack_err" in r or "cancel_err" in r: errors.append(r)
    outcomes[("pack" if r.get("pack") == 1 else "") + ("cancel" if r.get("cancel") == 1 else "")] += 1
check("exactly one of pack/cancel wins in every trial", set(outcomes) <= {"pack", "cancel"} and sum(outcomes.values()) == N and not errors, f"{dict(outcomes)} errors={errors[:2]}")
print("      outcomes:", dict(outcomes))
ids_in = ",".join(f"'{o}'" for o, _, _ in trials)
incons = run("order_db", f"""SELECT COUNT(*) FROM orders o JOIN shipments s ON s.order_id=o.id WHERE o.id IN ({ids_in})
   AND NOT ((s.shipment_status='CANCELLED' AND o.order_status='CANCELLED' AND o.payment_status='VOIDED') OR (s.shipment_status='PACKED' AND o.order_status='CONFIRMED' AND o.payment_status='AWAITING_COLLECTION'))""")[0][0]
check("final states are consistent (cancelled+voided, or packed+confirmed)", incons == 0, str(incons))

# ============================================================ D. transaction hoàn kho
print("\n== D. restock transaction (normal + flash) keeps every inventory invariant")
for t in ["inventory_movements", "reservations", "flash_sale_user_limits", "flash_sale_allocations", "inventory_stock"]:
    run("inventory_db", f"DELETE FROM {t}")
run("inventory_db", "INSERT INTO inventory_stock(variant_id,location_id,on_hand_qty,regular_available_qty,flash_available_qty) VALUES('V','LOC1',100,80,20)")
run("inventory_db", "INSERT INTO flash_sale_allocations(id,campaign_item_id,campaign_id,variant_id,location_id,allocated_qty,available_qty) VALUES('A','item','camp','V','LOC1',20,20)")

def stock(cur): cur.execute("SELECT on_hand_qty,regular_available_qty,flash_available_qty,reserved_qty FROM inventory_stock WHERE variant_id='V' AND location_id='LOC1'"); return cur.fetchone()
def movement(cur, rid, mtype, qty, d_on, d_reg, d_fl, d_res):
    s = stock(cur)
    cur.execute("""INSERT INTO inventory_movements(id,variant_id,location_id,reference_type,reference_id,movement_type,quantity,delta_on_hand,delta_regular,delta_flash,delta_reserved,after_on_hand,after_regular,after_flash,after_reserved)
        VALUES(%s,'V','LOC1','RESERVATION',%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""", (uid(), rid, mtype, qty, d_on, d_reg, d_fl, d_res, *s))

def reserve(order, user, qty, flash=False):
    c = conn("inventory_db", False); cur = c.cursor()
    rid = uid()
    if flash:
        cur.execute("SELECT id FROM flash_sale_allocations WHERE campaign_item_id='item' AND location_id='LOC1' FOR UPDATE")
        cur.execute("INSERT INTO flash_sale_user_limits(campaign_item_id,user_id,max_qty_per_user) VALUES('item',%s,2) ON DUPLICATE KEY UPDATE user_id=user_id", (user,))
        cur.execute("SELECT 1 FROM flash_sale_user_limits WHERE campaign_item_id='item' AND user_id=%s FOR UPDATE", (user,))
        cur.execute("UPDATE flash_sale_allocations SET available_qty=available_qty-%s, reserved_qty=reserved_qty+%s WHERE id='A' AND available_qty>=%s", (qty, qty, qty))
        cur.execute("UPDATE flash_sale_user_limits SET reserved_qty=reserved_qty+%s WHERE campaign_item_id='item' AND user_id=%s", (qty, user))
        cur.execute("UPDATE inventory_stock SET flash_available_qty=flash_available_qty-%s, reserved_qty=reserved_qty+%s WHERE variant_id='V' AND location_id='LOC1' AND flash_available_qty>=%s", (qty, qty, qty))
        cur.execute("INSERT INTO reservations(id,order_id,user_id,variant_id,location_id,allocation_id,reservation_type,quantity,expires_at) VALUES(%s,%s,%s,'V','LOC1','A','FLASH_SALE',%s,NOW(6)+INTERVAL 15 MINUTE)", (rid, order, user, qty))
        movement(cur, rid, "RESERVE_FLASH", qty, 0, 0, -qty, qty)
    else:
        cur.execute("UPDATE inventory_stock SET regular_available_qty=regular_available_qty-%s, reserved_qty=reserved_qty+%s WHERE variant_id='V' AND location_id='LOC1' AND regular_available_qty>=%s", (qty, qty, qty))
        cur.execute("INSERT INTO reservations(id,order_id,user_id,variant_id,location_id,reservation_type,quantity,expires_at) VALUES(%s,%s,%s,'V','LOC1','NORMAL',%s,NOW(6)+INTERVAL 30 MINUTE)", (rid, order, user, qty))
        movement(cur, rid, "RESERVE_NORMAL", qty, 0, -qty, 0, qty)
    c.commit(); c.close(); return rid

def lock_in_order(cur, alloc, user):
    """Thứ tự khoá chung: allocation -> giới hạn mỗi user -> tồn kho (sau cùng là dòng giữ chỗ)"""
    if alloc:
        cur.execute("SELECT id FROM flash_sale_allocations WHERE id=%s FOR UPDATE", (alloc,))
        cur.execute("SELECT 1 FROM flash_sale_user_limits WHERE campaign_item_id='item' AND user_id=%s FOR UPDATE", (user,))
    cur.execute("SELECT 1 FROM inventory_stock WHERE variant_id='V' AND location_id='LOC1' FOR UPDATE")

def confirm(order):
    c = conn("inventory_db", False); cur = c.cursor()
    cur.execute("SELECT id,allocation_id,user_id,quantity FROM reservations WHERE order_id=%s AND variant_id='V'", (order,)); rid, alloc, user, q = cur.fetchone()
    lock_in_order(cur, alloc, user)
    cur.execute("SELECT status FROM reservations WHERE id=%s FOR UPDATE", (rid,))
    if cur.fetchone()[0] != "HELD": c.rollback(); c.close(); return "noop"
    if alloc:
        cur.execute("UPDATE flash_sale_allocations SET reserved_qty=reserved_qty-%s, sold_qty=sold_qty+%s WHERE id=%s", (q, q, alloc))
        cur.execute("UPDATE flash_sale_user_limits SET reserved_qty=reserved_qty-%s, purchased_qty=purchased_qty+%s WHERE campaign_item_id='item' AND user_id=%s", (q, q, user))
    cur.execute("UPDATE inventory_stock SET reserved_qty=reserved_qty-%s, on_hand_qty=on_hand_qty-%s WHERE variant_id='V' AND location_id='LOC1'", (q, q))
    cur.execute("UPDATE reservations SET status='CONFIRMED', confirmed_at=NOW(6) WHERE id=%s", (rid,))
    movement(cur, rid, "CONFIRM", q, -q, 0, 0, -q)
    c.commit(); c.close(); return "confirmed"

def restock_or_release(order):
    """Consumer của order.cancelled: HELD -> RELEASED, CONFIRMED -> RESTOCKED, trạng thái khác thì bỏ qua"""
    c = conn("inventory_db", False); cur = c.cursor()
    cur.execute("SELECT id,allocation_id,user_id,quantity FROM reservations WHERE order_id=%s AND variant_id='V'", (order,)); row = cur.fetchone()
    if not row: c.rollback(); c.close(); return "no-reservation"
    rid, alloc, user, q = row
    lock_in_order(cur, alloc, user)
    cur.execute("SELECT status FROM reservations WHERE id=%s FOR UPDATE", (rid,)); st = cur.fetchone()[0]
    if st == "HELD":
        if alloc:   # trong test này allocation đang ACTIVE
            cur.execute("UPDATE flash_sale_allocations SET reserved_qty=reserved_qty-%s, available_qty=available_qty+%s WHERE id=%s", (q, q, alloc))
            cur.execute("UPDATE flash_sale_user_limits SET reserved_qty=reserved_qty-%s WHERE campaign_item_id='item' AND user_id=%s", (q, user))
            cur.execute("UPDATE inventory_stock SET reserved_qty=reserved_qty-%s, flash_available_qty=flash_available_qty+%s WHERE variant_id='V' AND location_id='LOC1'", (q, q))
            d = (0, 0, q, -q)
        else:
            cur.execute("UPDATE inventory_stock SET reserved_qty=reserved_qty-%s, regular_available_qty=regular_available_qty+%s WHERE variant_id='V' AND location_id='LOC1'", (q, q))
            d = (0, q, 0, -q)
        cur.execute("UPDATE reservations SET status='RELEASED', released_at=NOW(6), release_reason='ORDER_CANCELLED' WHERE id=%s", (rid,))
        movement(cur, rid, "RELEASE", q, *d); res_ = "released"
    elif st == "CONFIRMED":
        if alloc:   # hàng đã bán trả về kho REGULAR, không bao giờ về phần flash sale
            cur.execute("UPDATE flash_sale_allocations SET sold_qty=sold_qty-%s, released_qty=released_qty+%s WHERE id=%s", (q, q, alloc))
            cur.execute("UPDATE flash_sale_user_limits SET purchased_qty=purchased_qty-%s WHERE campaign_item_id='item' AND user_id=%s", (q, user))
        cur.execute("UPDATE inventory_stock SET on_hand_qty=on_hand_qty+%s, regular_available_qty=regular_available_qty+%s WHERE variant_id='V' AND location_id='LOC1'", (q, q))
        cur.execute("UPDATE reservations SET status='RESTOCKED', restocked_at=NOW(6), release_reason='ORDER_CANCELLED' WHERE id=%s", (rid,))
        movement(cur, rid, "RESTOCK", q, q, q, 0, 0); res_ = "restocked"
    else:
        c.rollback(); c.close(); return "noop:" + st
    c.commit(); c.close(); return res_

def recon():
    n = 0
    for f in ["R1", "R2", "R3", "R4"]:
        rc, out = sh(f"mysql -uroot -N < {ROOT}/tests/reconciliation/{f}.sql")
        n += len([l for l in out.split("\n") if l.strip()])
    return n

cn = conn("inventory_db"); cu = cn.cursor()
base = stock(cu)
reserve("n1", "u1", 2); check("normal reserve then HELD cancel -> released (regular restored)", restock_or_release("n1") == "released" and stock(cu) == base)
reserve("n2", "u1", 2); confirm("n2"); st = stock(cu)
check("normal CONFIRMED reservation: stock decreased by confirm", st == (98, 78, 20, 0), str(st))
check("normal CONFIRMED -> RESTOCKED returns goods to regular stock", restock_or_release("n2") == "restocked" and stock(cu) == base, str(stock(cu)))
check("restock is idempotent (second call is a no-op)", restock_or_release("n2").startswith("noop") and stock(cu) == base)
reserve("f1", "u9", 1, flash=True); confirm("f1")
check("flash CONFIRMED reservation: allocation sold=1, user purchased=1", cu.execute("SELECT sold_qty FROM flash_sale_allocations WHERE id='A'") and cu.fetchone()[0] == 1 and cu.execute("SELECT purchased_qty FROM flash_sale_user_limits WHERE user_id='u9'") and cu.fetchone()[0] == 1)
check("flash CONFIRMED -> RESTOCKED", restock_or_release("f1") == "restocked")
cu.execute("SELECT allocated_qty,available_qty,reserved_qty,sold_qty,released_qty FROM flash_sale_allocations WHERE id='A'"); al = cu.fetchone()
check("flash restock goes to REGULAR stock (flash bucket unchanged), allocation sold -> released", stock(cu) == (100, 81, 19, 0) and al == (20, 19, 0, 0, 1), f"{stock(cu)} {al}")
cu.execute("SELECT purchased_qty,reserved_qty FROM flash_sale_user_limits WHERE user_id='u9'")
check("purchase limit restored after cancellation", cu.fetchone() == (0, 0))
check("R1-R4 reconciliation returns 0 rows after restocks", recon() == 0)

# Nhiều sự kiện huỷ trùng nhau cùng lúc cho một đơn đã xác nhận
reserve("n3", "u2", 3); confirm("n3"); before = stock(cu)
outs = []
def cancel_evt(): outs.append(restock_or_release("n3"))
ts = [threading.Thread(target=cancel_evt) for _ in range(10)]; [t.start() for t in ts]; [t.join() for t in ts]
cu.execute("SELECT COUNT(*) FROM inventory_movements WHERE movement_type='RESTOCK' AND reference_id=(SELECT id FROM reservations WHERE order_id='n3')")
check("10 concurrent duplicate order.cancelled events restock exactly once", Counter(o.split(':')[0] for o in outs)["restocked"] == 1 and cu.fetchone()[0] == 1 and stock(cu) == (before[0] + 3, before[1] + 3, before[2], 0), f"{Counter(outs)} {stock(cu)} {before}")
check("R1-R4 still clean after concurrent duplicates", recon() == 0)
# Huỷ và xác nhận tranh nhau trên cùng một giữ chỗ HELD: bên nào thắng thì các bất biến vẫn đúng
bad = 0
for i in range(30):
    o = f"race{i}"; reserve(o, f"ur{i}", 1)
    r = []
    ta = threading.Thread(target=lambda: r.append(confirm(o))); tb = threading.Thread(target=lambda: r.append(restock_or_release(o)))
    ta.start(); tb.start(); ta.join(); tb.join()
    restock_or_release(o)   # consumer nhận lại sự kiện: kiểu gì cũng về cùng một trạng thái cuối
    cu.execute("SELECT status FROM reservations WHERE order_id=%s", (o,)); s_ = cu.fetchone()[0]
    if s_ not in ("RELEASED", "RESTOCKED"): bad += 1
check("confirm racing with cancel converges to RELEASED or RESTOCKED (30 trials)", bad == 0 and recon() == 0, f"bad={bad}")
cu.execute("SELECT on_hand_qty=regular_available_qty+flash_available_qty+reserved_qty FROM inventory_stock"); check("stock equation holds", cu.fetchone()[0] == 1)

# ============================================================ E. đối soát O1-O5
print("\n== E. order-domain reconciliation queries O1-O5")
def orows(f): rc, out = sh(f"mysql -uroot -N < {ROOT}/tests/reconciliation/{f}.sql"); return len([l for l in out.split("\n") if l.strip()]), out
run("order_db", "DELETE FROM order_status_history"); 
for t in ["refunds", "return_requests", "shipments", "payment_attempts", "orders"]:
    run("order_db", f"DELETE FROM {t}")
def mk_ship(o, status, **kw):
    c = dict(id=uid(), order_id=o, shipment_status=status); c.update(kw); insert("order_db", "shipments", **c)
def mk_att(o, method, status, **kw):
    a = uid(); c = dict(id=a, order_id=o, method=method, payment_reference="P" + uid()[:12], amount=100000, status=status, idempotency_key=uid())
    if status != "INITIATED": c["completed_at"] = now
    c.update(kw); insert("order_db", "payment_attempts", **c); return a
ship_fields = dict(packed_at=now, shipped_at=now, carrier_code="MOCK_STANDARD")
oa = new_order("CONFIRMED", "AWAITING_COLLECTION", "COD", confirmed_at=now); mk_ship(oa, "PACKING"); mk_att(oa, "COD", "INITIATED")
ob = new_order("CONFIRMED", "PAID", "MOCK_ONLINE", confirmed_at=now); mk_ship(ob, "IN_TRANSIT", tracking_number="TB1", **ship_fields); mk_att(ob, "MOCK_ONLINE", "SUCCEEDED")
oc = new_order("COMPLETED", "PAID", "COD", confirmed_at=now, completed_at=now); mk_ship(oc, "DELIVERED", tracking_number="TC1", delivered_at=now, **ship_fields); mk_att(oc, "COD", "SUCCEEDED")
od = new_order("CANCELLED", "VOIDED", "COD", confirmed_at=now, cancelled_at=now, cancelled_by="CUSTOMER", cancel_reason="CUSTOMER_REQUEST"); mk_ship(od, "CANCELLED", cancelled_at=now); mk_att(od, "COD", "VOIDED")
oe = new_order("CANCELLED", "REFUNDED", "MOCK_ONLINE", confirmed_at=now, cancelled_at=now, cancelled_by="CUSTOMER", cancel_reason="CUSTOMER_REQUEST"); mk_ship(oe, "CANCELLED", cancelled_at=now)
ae = mk_att(oe, "MOCK_ONLINE", "REFUNDED"); insert("order_db", "refunds", id=uid(), order_id=oe, payment_attempt_id=ae, reason="ORDER_CANCELLED", amount=100000, refund_status="SUCCEEDED", refund_reference="RFE1", idempotency_key="k1", processed_at=now)
of = new_order("PENDING_PAYMENT", "AWAITING_PAYMENT", "MOCK_ONLINE")
og = new_order("CANCELLED", "VOIDED", "COD", confirmed_at=now, cancelled_at=now, cancelled_by="SYSTEM", cancel_reason="DELIVERY_FAILED"); mk_ship(og, "RETURNED_TO_SENDER", tracking_number="TG1", returned_at=now, delivery_attempts=3, **ship_fields); mk_att(og, "COD", "VOIDED")
oh = new_order("COMPLETED", "REFUND_PENDING", "MOCK_ONLINE", confirmed_at=now, completed_at=now); mk_ship(oh, "DELIVERED", tracking_number="TH1", delivered_at=now, **ship_fields); ah = mk_att(oh, "MOCK_ONLINE", "SUCCEEDED")
rq = uid(); insert("order_db", "return_requests", id=rq, order_id=oh, user_id="u1", reason_code="DAMAGED", return_status="RECEIVED", decided_at=now, received_at=now)
insert("order_db", "refunds", id=uid(), order_id=oh, payment_attempt_id=ah, return_request_id=rq, reason="RETURN", amount=100000, refund_status="PENDING", refund_reference="RFH1", idempotency_key="k2")
for f in ["O1", "O2", "O3", "O4", "O5"]:
    n, out = orows(f); check(f"{f} returns 0 rows on consistent data (8 orders across all lifecycle states)", n == 0, out)
# Đối chứng: cố tình tạo dữ liệu sai để chắc mỗi truy vấn bắt được
n1 = new_order("CONFIRMED", "AWAITING_COLLECTION", "COD", confirmed_at=now); mk_att(n1, "COD", "INITIATED")                         # không có shipment
check("O1 detects a CONFIRMED order without shipment", orows("O1")[0] == 1)
n2 = new_order("COMPLETED", "PAID", "COD", confirmed_at=now, completed_at=now); mk_ship(n2, "PACKED", packed_at=now); mk_att(n2, "COD", "SUCCEEDED")
check("O2 detects COMPLETED order whose shipment is not DELIVERED", orows("O2")[0] == 1)
n3 = new_order("PENDING_PAYMENT", "AWAITING_PAYMENT", "MOCK_ONLINE"); mk_ship(n3, "PENDING")
check("O3 detects a live shipment on an order that is not in fulfilment", orows("O3")[0] == 1)
n4 = new_order("CONFIRMED", "PAID", "MOCK_ONLINE", confirmed_at=now); mk_ship(n4, "PENDING")
check("O4 detects PAID order without a SUCCEEDED attempt", orows("O4")[0] == 1)
n5 = new_order("CANCELLED", "REFUNDED", "MOCK_ONLINE", confirmed_at=now, cancelled_at=now, cancelled_by="ADMIN", cancel_reason="ADMIN_REQUEST"); mk_ship(n5, "CANCELLED", cancelled_at=now); mk_att(n5, "MOCK_ONLINE", "REFUNDED")
check("O5 detects REFUNDED order without a successful refund", orows("O5")[0] == 1)
a_over = mk_att(oc, "COD", "REFUNDED", idempotency_key=uid())
run("order_db", "UPDATE payment_attempts SET status='SUCCEEDED' WHERE id=%s", (a_over,))
insert("order_db", "refunds", id=uid(), order_id=oc, payment_attempt_id=a_over, reason="ORDER_CANCELLED", amount=150000, refund_status="PENDING", refund_reference="RFOVER", idempotency_key="k3")
check("O5 detects refund larger than the amount paid", orows("O5")[0] >= 2)

# ============================================================ F. V3 (phần lấy từ ERD)
print("\n== F. V3: low-stock threshold, movement actor and reason, adjustment idempotency, order item list price")
LOW_DEFAULT = 5
for vid, reg, thr in [("S0", 0, None), ("S3", 3, None), ("S5", 5, None), ("S10", 10, None), ("S3T2", 3, 2)]:
    insert("inventory_db", "inventory_stock", variant_id=vid, location_id="LOC1", on_hand_qty=reg, regular_available_qty=reg, low_stock_threshold=thr)
STATUS_SQL = """SELECT variant_id,
       CASE WHEN regular_available_qty = 0 THEN 'OUT_OF_STOCK'
            WHEN regular_available_qty <= COALESCE(low_stock_threshold, %s) THEN 'LOW_STOCK'
            ELSE 'IN_STOCK' END
FROM inventory_stock WHERE location_id = 'LOC1' AND variant_id IN ('S0','S3','S5','S10','S3T2')"""
st = dict(run("inventory_db", STATUS_SQL, (LOW_DEFAULT,)))
check("public status: 0 -> OUT, 3 and 5 -> LOW (default 5), 10 -> IN, 3 with own threshold 2 -> IN",
      st == {"S0": "OUT_OF_STOCK", "S3": "LOW_STOCK", "S5": "LOW_STOCK", "S10": "IN_STOCK", "S3T2": "IN_STOCK"}, str(st))
err("negative low_stock_threshold rejected", "inventory_db", "UPDATE inventory_stock SET low_stock_threshold=-1 WHERE variant_id='S10'")

def mv(**kw):
    c = dict(id=uid(), variant_id="S10", location_id="LOC1", reference_type="ADJUSTMENT", reference_id=uid(), movement_type="STOCK_ADJUSTMENT",
             quantity=2, delta_on_hand=2, delta_regular=2, delta_flash=0, delta_reserved=0, after_on_hand=12, after_regular=12, after_flash=0, after_reserved=0)
    c.update(kw)
    return ("INSERT INTO inventory_movements(" + ",".join(c) + ") VALUES(" + ",".join(["%s"] * len(c)) + ")", list(c.values()))
q, a = mv(); err("STOCK_ADJUSTMENT recorded as SYSTEM is rejected", "inventory_db", q, a)
q, a = mv(actor_type="ADMIN", actor_id="admin-1"); err("STOCK_ADJUSTMENT without a reason is rejected", "inventory_db", q, a)
q, a = mv(actor_type="ADMIN", actor_id="admin-1", note="   "); err("STOCK_ADJUSTMENT with a blank reason is rejected", "inventory_db", q, a)
q, a = mv(actor_type="ADMIN", note="Kiểm kê"); err("STOCK_ADJUSTMENT without actor_id is rejected", "inventory_db", q, a)
q, a = mv(actor_type="CUSTOMER", actor_id="u1", note="x"); err("unknown actor_type is rejected", "inventory_db", q, a)
q, a = mv(reference_id=None, actor_type="ADMIN", actor_id="admin-1", note="Kiểm kê"); err("movement without reference_id is rejected", "inventory_db", q, a, 1048)
fixed_ref = uid()
q, a = mv(reference_id=fixed_ref, actor_type="ADMIN", actor_id="admin-1", note="Kiểm kê cuối tháng"); ok("STOCK_ADJUSTMENT by an admin with a reason is accepted", "inventory_db", q, a)
q, a = mv(reference_id=fixed_ref, actor_type="ADMIN", actor_id="admin-1", note="Kiểm kê cuối tháng"); err("same adjustment id recorded twice is rejected (idempotent)", "inventory_db", q, a, 1062)
q, a = mv(reference_type="RESERVATION", movement_type="RESERVE_NORMAL", quantity=1, delta_on_hand=0, delta_regular=-1, delta_reserved=1,
          after_on_hand=10, after_regular=9, after_reserved=1)
ok("RESERVE_NORMAL without actor fields is accepted", "inventory_db", q, a)
check("... and defaults to actor SYSTEM", run("inventory_db", "SELECT actor_type FROM inventory_movements WHERE id=%s", (a[0],))[0][0] == "SYSTEM")

def adjust(variant, delta, adj_id, admin="admin-1", note="Kiểm kê"):
    """Transaction theo DATABASE_DESIGN 5.9: khoá dòng tồn kho, kiểm tra request lặp lại, cập nhật có điều kiện, ghi movement."""
    c = conn("inventory_db", False); cur = c.cursor()
    try:
        cur.execute("SELECT 1 FROM inventory_stock WHERE variant_id=%s AND location_id='LOC1' FOR UPDATE", (variant,))
        cur.execute("SELECT 1 FROM inventory_movements WHERE reference_type='ADJUSTMENT' AND reference_id=%s AND movement_type='STOCK_ADJUSTMENT'", (adj_id,))
        if cur.fetchone(): c.rollback(); return "replay"
        cur.execute("""UPDATE inventory_stock SET on_hand_qty=on_hand_qty+%s, regular_available_qty=regular_available_qty+%s, version=version+1
                       WHERE variant_id=%s AND location_id='LOC1' AND regular_available_qty+%s >= 0""", (delta, delta, variant, delta))
        if cur.rowcount != 1: c.rollback(); return "INSUFFICIENT_REGULAR_STOCK"
        cur.execute("SELECT on_hand_qty,regular_available_qty,flash_available_qty,reserved_qty FROM inventory_stock WHERE variant_id=%s AND location_id='LOC1'", (variant,))
        s_ = cur.fetchone()
        cur.execute("""INSERT INTO inventory_movements(id,variant_id,location_id,reference_type,reference_id,movement_type,quantity,
                       delta_on_hand,delta_regular,delta_flash,delta_reserved,after_on_hand,after_regular,after_flash,after_reserved,actor_type,actor_id,note)
                       VALUES(%s,%s,'LOC1','ADJUSTMENT',%s,'STOCK_ADJUSTMENT',%s,%s,%s,0,0,%s,%s,%s,%s,'ADMIN',%s,%s)""",
                    (uid(), variant, adj_id, abs(delta), delta, delta, *s_, admin, note))
        c.commit(); return "applied"
    except pymysql.err.IntegrityError as e:
        c.rollback(); return "replay" if e.args[0] == 1062 else f"ERR{e.args[0]}"
    finally:
        c.close()

def stock_of(v): return run("inventory_db", "SELECT on_hand_qty, regular_available_qty FROM inventory_stock WHERE variant_id=%s AND location_id='LOC1'", (v,))[0]
check("adjustment -3 on 10 is applied", adjust("S10", -3, uid()) == "applied" and stock_of("S10") == (7, 7), str(stock_of("S10")))
check("adjustment that would make regular stock negative is refused", adjust("S10", -50, uid()) == "INSUFFICIENT_REGULAR_STOCK" and stock_of("S10") == (7, 7))
same = uid(); outs = []
ts = [threading.Thread(target=lambda: outs.append(adjust("S10", 4, same))) for _ in range(10)]; [t.start() for t in ts]; [t.join() for t in ts]
check("10 concurrent requests with the same adjustment id apply exactly once", Counter(outs)["applied"] == 1 and stock_of("S10") == (11, 11), f"{Counter(outs)} {stock_of('S10')}")
outs = []
ts = [threading.Thread(target=lambda: outs.append(adjust("S5", -1, uid()))) for _ in range(8)]; [t.start() for t in ts]; [t.join() for t in ts]
check("8 concurrent -1 adjustments on 5 units: 5 applied, 3 refused, stock never negative",
      Counter(outs)["applied"] == 5 and Counter(outs)["INSUFFICIENT_REGULAR_STOCK"] == 3 and stock_of("S5") == (0, 0), f"{Counter(outs)} {stock_of('S5')}")
check("stock equation still holds on every row", run("inventory_db", "SELECT COUNT(*) FROM inventory_stock WHERE on_hand_qty <> regular_available_qty+flash_available_qty+reserved_qty")[0][0] == 0)
check("R1-R4 reconciliation still returns 0 rows", recon() == 0)

o_lp = new_order("CONFIRMED", "PAID", "MOCK_ONLINE", confirmed_at=now)
IT = "INSERT INTO order_items(id,order_id,product_id,variant_id,product_name_snapshot,sku_snapshot,unit_price,quantity,discount_amount,line_total{}) VALUES(%s,%s,'p1',%s,'Tank','SKU',%s,%s,0,%s{})"
err("order item without list_price is rejected", "order_db", IT.format("", ""), (uid(), o_lp, "v-a", 100000, 1, 100000), 1364)
err("list_price below unit_price is rejected", "order_db", IT.format(",list_price", ",%s"), (uid(), o_lp, "v-b", 100000, 1, 100000, 90000))
ok("regular line: list_price = unit_price accepted", "order_db", IT.format(",list_price", ",%s"), (uid(), o_lp, "v-c", 100000, 2, 200000, 100000))
ok("flash sale line: list_price above unit_price accepted", "order_db", IT.format(",list_price", ",%s"), (uid(), o_lp, "v-d", 79000, 2, 158000, 129000))
promo = run("order_db", "SELECT SUM((list_price - unit_price) * quantity) FROM order_items WHERE order_id=%s", (o_lp,))[0][0]
check("promotional discount is derivable from the snapshot: (129000-79000)*2 = 100000", promo == 100000, str(promo))

# ============================================================ tổng kết
print("\n== summary")
passed = sum(1 for _, c in results if c); failed = [n for n, c in results if not c]
print(f"{passed}/{len(results)} checks passed")
if failed:
    print("FAILED:"); [print("  -", n) for n in failed]
    sys.exit(1)
