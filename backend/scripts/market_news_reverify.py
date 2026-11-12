import asyncio, sys, time
sys.path.insert(0, '/app/backend')
from dotenv import load_dotenv; load_dotenv('/app/backend/.env')
from routes import market_news as m


async def main():
    pass
    t = time.time()
    await m._warm_articles(limit=200)
    print("warm s", round(time.time() - t), flush=True)
    q = {"lang": "en", "hidden": {"$ne": True}, "duplicate_of": {"$exists": False}}
    for st in ["verified", "rejected"]:
        print(st, await m._col.count_documents({**q, "translation_status": st}), flush=True)
    print("pending", await m._col.count_documents({**q, "translation_status": {"$exists": False}}), flush=True)
    print("usage", await m._meta.find_one({"_id": "llm_usage"}), flush=True)
    async for d in m._col.find({**q, "translation_status": "rejected"}).limit(5):
        print(" REJ", d["title"][:60], d.get("translation_issues"), flush=True)

asyncio.run(main())
