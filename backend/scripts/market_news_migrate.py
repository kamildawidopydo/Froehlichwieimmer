import asyncio, sys, time
sys.path.insert(0,'/app/backend')
from dotenv import load_dotenv; load_dotenv('/app/backend/.env')
from routes import market_news as m
async def main():
    async for d in m._col.find({"source":{"$in":m.ACTIVE_SOURCES}}):
        f=m._FEED_BY_SOURCE[d["source"]]; text=f'{d["title"]} {d.get("summary","")}'
        bad = any(x in text.lower() for x in m.EXCLUDE) or (f.get("strict") and not any(p.search(text) for pats in m._CAT_PATTERNS.values() for p in pats)) or (f.get("german_only") and "/en/" in d["url"])
        await m._col.update_one({"_id":d["_id"]},{"$set":{"category":m._feed_category(f,text,d["title"]),"hidden":bool(bad) or bool(d.get("hidden_manual")),"lang":f.get("lang","de")}})
    print(await m.refresh_market_news(), flush=True)
    t=time.time(); await m._warm_articles(); print("warm s", round(time.time()-t), flush=True)
    q={"source":{"$in":m.ACTIVE_SOURCES},"hidden":{"$ne":True},"duplicate_of":{"$exists":False}}
    for c in ["boerse","wirtschaft","unternehmen","zinsen","immobilien","rohstoffe"]:
        print(c, await m._col.count_documents({**q,"category":c}), flush=True)
    print("en", await m._col.count_documents({**q,"lang":"en"}), "translated", await m._col.count_documents({**q,"title_de":{"$exists":True}}), flush=True)
asyncio.run(main())
