import net from "node:net";
import { DatabaseSync } from "node:sqlite";
import { isUtf8 } from "node:buffer";
import { timingSafeEqual } from "node:crypto";
const durable = process.argv[3] === "file",
  jeton = Buffer.from(process.env.SIALORS_CLE_RESEAU);
let insert;
if (durable) {
  const db = new DatabaseSync("essai.db");
  db.exec(
    "PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;CREATE TABLE messages(cle TEXT PRIMARY KEY,corps TEXT NOT NULL)",
  );
  insert = db.prepare("INSERT INTO messages VALUES(?,?)");
}
net
  .createServer((c) => {
    c.setNoDelay(true);
    c.setTimeout(5000, () => c.destroy());
    c.on("error", () => c.destroy());
    let data = Buffer.alloc(0);
    c.on("data", (bloc) => {
      data = data.length ? Buffer.concat([data, bloc]) : bloc;
      while (data.length >= 4) {
        const n = data.readUInt32BE();
        if (n > 65536) return c.destroy();
        if (data.length < n + 4) return;
        const frame = data.subarray(4, n + 4);
        data = data.subarray(n + 4);
        if (!isUtf8(frame)) return c.destroy();
        let rep;
        if (durable) {
          const [s, id, corps] = frame.toString().split("\t");
          if (
            !id ||
            Buffer.byteLength(s) !== jeton.length ||
            !timingSafeEqual(Buffer.from(s), jeton)
          )
            return c.destroy();
          insert.run(id, corps);
          rep = "OK " + id;
        } else rep = "Reçu : " + frame.toString();
        const buf = Buffer.allocUnsafe(4 + Buffer.byteLength(rep));
        buf.writeUInt32BE(buf.length - 4);
        buf.write(rep, 4);
        c.write(buf);
      }
    });
  })
  .listen(Number(process.argv[2]), "127.0.0.1", () => console.log("prêt"));
