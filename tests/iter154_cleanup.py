import os
from datetime import datetime, timezone
from dotenv import load_dotenv
load_dotenv('/app/backend/.env')
from pymongo import MongoClient
from bson import ObjectId
db = MongoClient(os.environ['MONGO_URL'])[os.environ['DB_NAME']]
TESTER = "6adf710ec883ed7588dd7e36"
DRY = os.environ.get("DRY", "1") == "1"
led = list(db.cash_ledger.find({"description": {"$regex": "^TEST_iter154"}, "$or": [{"user_id": ObjectId(TESTER)}, {"user_id": TESTER}]}))
print("ledger:", [(str(e["_id"]), e["description"], str(e["amount"])) for e in led])
ids = [str(e["_id"]) for e in led]
aud = list(db.audit_log.find({"entity_type": "cash_booking", "after.ledger_event_id": {"$in": ids}}))
aud_all = list(db.audit_log.find({"entity_type": "cash_booking"}))
print("audit mine:", [str(a["_id"]) for a in aud], "audit total:", len(aud_all))
docs = list(db.storage_files.find({"scope": "customer_document", "subject_id": TESTER, "title": {"$regex": "^TEST_iter154"}}))
print("docs:", [(d["_id"], d["title"], d["is_deleted"], d["storage_path"]) for d in docs])
since = datetime(2026, 11, 30, 11, 0, tzinfo=timezone.utc)
for coll in ["notifications", "customer_notifications", "user_notifications", "email_outbox", "mail_log"]:
    if coll in db.list_collection_names():
        n = list(db[coll].find({"created_at": {"$gte": since}, "$or": [{"user_id": ObjectId(TESTER)}, {"user_id": TESTER}, {"to": "tester@mester.de"}]}))
        print(coll, len(n), [ (str(x["_id"]), str(x.get("title") or x.get("subject"))[:60]) for x in n][:10])
if not DRY:
    r1 = db.cash_ledger.delete_many({"_id": {"$in": [e["_id"] for e in led]}})
    r2 = db.audit_log.delete_many({"_id": {"$in": [a["_id"] for a in aud]}})
    r3 = db.storage_files.delete_many({"_id": {"$in": [d["_id"] for d in docs]}})
    print("deleted ledger", r1.deleted_count, "audit", r2.deleted_count, "docs", r3.deleted_count)
