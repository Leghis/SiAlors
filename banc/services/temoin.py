import asyncio
import hmac
import os
import sqlite3
import sys

durable = sys.argv[2] == "file"
cle = os.environ["SIALORS_CLE_RESEAU"]
if durable:
    db = sqlite3.connect("essai.db", isolation_level=None)
    db.executescript("PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;CREATE TABLE messages(cle TEXT PRIMARY KEY,corps TEXT NOT NULL)")


async def client(reader, writer):
    try:
        while True:
            async with asyncio.timeout(5):
                n = int.from_bytes(await reader.readexactly(4), "big")
                if n>65536:
                    return
                msg = (await reader.readexactly(n)).decode()
                if durable:
                    jeton, ident, corps = msg.split("\t",2)
                    if not hmac.compare_digest(jeton,cle):
                        return
                    db.execute("INSERT INTO messages VALUES(?,?)", (ident,corps))
                    rep = "OK "+ident
                else:
                    rep = "Reçu : "+msg
                b=rep.encode()
                writer.write(len(b).to_bytes(4,"big")+b)
                await writer.drain()
    except (TimeoutError, asyncio.IncompleteReadError):
        pass
    finally:
        writer.close()


async def lancer():
    serveur = await asyncio.start_server(client,"127.0.0.1",int(sys.argv[1]))
    print("prêt",flush=True)
    async with serveur:
        await serveur.serve_forever()


asyncio.run(lancer())
