import os, sys
from dotenv import load_dotenv
load_dotenv('/app/backend/.env')
from pymongo import MongoClient
db = MongoClient(os.environ['MONGO_URL'])[os.environ['DB_NAME']]
for e in db.cash_ledger.find({"description": {"$regex": "^TEST_iter154"}}):
    print("ledger", e["_id"], e.get("user_id"), e.get("amount"), e.get("type"), e.get("description"), e.get("idempotency_key"))
for a in db.audit_log.find({"entity_type": "cash_booking"}).sort("changed_at", 1):
    print("audit", a["_id"], a["changed_at"], a.get("changed_by"), a["before"]["balance"], a["after"]["balance"], a["after"].get("description"), a["chain_hash"][:10], a["prev_hash"][:10])
