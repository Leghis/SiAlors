// Génère le manifeste local destiné à l’API Workers Static Assets.
import { readdirSync, readFileSync } from "node:fs";
import { extname } from "node:path";
import { createHash } from "node:crypto";
const mime = {
  ".jsonl": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".bin": "application/octet-stream",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".sialors": "text/plain; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".wasm": "application/wasm",
};
const manifest = {};
for (const entry of readdirSync("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile() || ["_headers", "_redirects"].includes(entry.name))
    continue;
  const path = entry.parentPath + "/" + entry.name,
    ext = extname(path);
  if (!mime[ext])
    throw Error("Type non autorisé pour la publication : " + path);
  const buf = readFileSync(path),
    hash = createHash("sha256")
      .update(buf)
      .update(ext)
      .digest("hex")
      .slice(0, 32);
  manifest[path.slice(4)] = { hash, size: buf.length, mime: mime[ext] };
}
console.log(
  JSON.stringify({
    manifest,
    redirects: readFileSync("dist/_redirects", "utf8"),
    headers: readFileSync("dist/_headers", "utf8"),
  }),
);
