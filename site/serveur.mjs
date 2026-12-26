import { correspondanceEntete } from "./entetes.mjs";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("dist/", import.meta.url));
const mime = {
  ".jsonl": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".bin": "application/octet-stream",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".mjs": "text/javascript",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".html": "text/html; charset=utf-8",
  ".sialors": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
};
export async function local(port = 4173) {
  const headers = [];
  const anciens = new Map(
    (await readFile(root + "_redirects", "utf8"))
      .trim()
      .split("\n")
      .map((l) => {
        const [route, dest, code] = l.split(" ");
        return [route, { dest, code }];
      }),
  );
  let cible;
  for (const ligne of (await readFile(root + "_headers", "utf8")).split(
    /\r?\n/,
  )) {
    if (!ligne.trim()) continue;
    if (ligne.startsWith("/")) {
      cible = ligne.trim();
      continue;
    }
    const i = ligne.indexOf(":");
    if (!cible || i < 1) throw Error("En-tête statique invalide");
    headers.push([cible, ligne.slice(0, i).trim(), ligne.slice(i + 1).trim()]);
  }
  const server = createServer(async (req, res) => {
    try {
      const requete = new URL(req.url, "http://127.0.0.1");
      let path = requete.pathname;
      for (const [route, k, v] of headers)
        if (correspondanceEntete(route, path)) res.setHeader(k, v);
      if (!/^\/[a-zA-Z0-9_./-]*$/.test(path) || path.includes(".."))
        throw Error();
      if (anciens.has(path)) {
        const { dest, code } = anciens.get(path);
        const arrivee = new URL(dest, "http://127.0.0.1");
        if (code === "200") path = arrivee.pathname;
        else {
          // Comme en production, la requête de destination est prioritaire.
          res.writeHead(Number(code), {
            location: arrivee.pathname + (arrivee.search || requete.search),
          });
          return res.end();
        }
      }
      let f = join(
        root,
        path === "/" ? "index.html" : path + (extname(path) ? "" : ".html"),
      );
      if (!(await stat(f)).isFile()) throw Error();
      if (!res.hasHeader("Content-Type"))
        res.setHeader("Content-Type", mime[extname(f)] || "text/plain");
      res.end(await readFile(f));
    } catch {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end(await readFile(root + "404.html"));
    }
  });
  await new Promise((ok, echec) => {
    server.once("error", echec);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", echec);
      ok();
    });
  });
  return server;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ouvrir = process.argv.includes("--ouvrir");
  let serveur;
  try {
    serveur = await local();
  } catch (e) {
    if (!ouvrir || e.code !== "EADDRINUSE") throw e;
    serveur = await local(0);
  }
  const url = "http://127.0.0.1:" + serveur.address().port;
  console.log(url);
  if (ouvrir && process.platform === "darwin") {
    console.log(
      "Laissez cette fenêtre ouverte. Pour arrêter le site, appuyez sur Ctrl + C.",
    );
    execFile("/usr/bin/open", [url], (err) => {
      if (err) console.log("Ouvrez ce lien dans votre navigateur", url);
    });
  }
}
