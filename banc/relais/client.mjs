// Les trois ports et les certificats temporaires sont fournis par observatoire.py.
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import { once } from "node:events";
import { deposer, suivre } from "../../projets/services/relais/client.mjs";
import assert from "node:assert/strict";
const [dir, ferme, orion, atlas] = process.argv.slice(2);
const identite = {
  jeton: process.env.JETON_ESSAI,
  ca: readFileSync(dir + "/serveurs.crt"),
  cert: readFileSync(dir + "/lecteur.crt"),
  key: readFileSync(dir + "/lecteur.key"),
};
const a = { nom: "atlas", ip: "10.0.2.15", portLocal: Number(atlas) };
const b = { nom: "orion", ip: "10.0.2.16", portLocal: Number(orion) };
const x = { code: "S4", station: "Col", pluie: "0.000001" };
const r = await deposer(
  [{ ...a, portLocal: Number(ferme) }, b],
  identite,
  "S4",
  x,
);
assert.equal(r.pluie, "0.000001");
assert.equal((await suivre(a, identite, r.suivi)).messages[0].etat, "livré");
await assert.rejects(deposer([b, a], identite, "S4", { ...x, pluie: "0.2" }), {
  statut: 409,
});
for (const invalide of [
  { pluie: "1e-6" },
  { pluie: "-1.00" },
  { pluie: "9223372036854.775808" },
  { pluie: "1.1234567" },
  { pluie: 0.5 },
  { code: undefined },
  { station: "" },
])
  await assert.rejects(
    deposer([b, a], identite, "S4", { ...x, ...invalide }),
    /Deux hôtes/,
  );
await assert.rejects(deposer([b, b], identite, "S4", x), /Deux hôtes/);
await assert.rejects(deposer([b, a], identite, undefined, x), /Deux hôtes/);
await assert.rejects(
  suivre({ ...a, ip: "192.0.2.1" }, identite, r.suivi),
  /Hôte privé/,
);
await assert.rejects(suivre({ ...a, nom: "orion" }, identite, r.suivi), {
  code: "ERR_TLS_CERT_ALTNAME_INVALID",
});

// Serveur local isolé. Les cas de précision et les faux reçus ne contribuent
// ni aux cinq mesures de l'observatoire ni aux chronométrages des hôtes.
const suivi = "r".repeat(26);
let reponse = "9223372036854.775807";
const faux = createServer(
  {
    key: readFileSync(dir + "/atlas.key"),
    cert: readFileSync(dir + "/atlas.crt"),
    ca: readFileSync(dir + "/clients.crt"),
    requestCert: true,
    rejectUnauthorized: true,
    minVersion: "TLSv1.3",
  },
  (req, res) => {
    req.resume();
    res.writeHead(200, {
      "X-SiAlors-Hote": "atlas",
      "X-SiAlors-Suivi": suivi,
      "Content-Type": "application/json",
    });
    res.end(
      `{"code":"S4","station":"Col","suivi":"${suivi}","pluie":${reponse}}`,
    );
  },
);
faux.listen(0, "127.0.0.1");
await once(faux, "listening");
try {
  const cibles = [{ ...a, portLocal: faux.address().port }, b];
  const lire = (pluie) => deposer(cibles, identite, "S4", { ...x, pluie });
  const maximum = reponse;
  assert.equal((await lire(maximum)).pluie, maximum);
  reponse = "9223372036854.775806";
  assert.equal(Number(reponse), Number(maximum));
  await assert.rejects(lire(maximum), /Autre relevé reçu/);
  reponse = "1.250000";
  assert.equal((await lire("1.25")).pluie, reponse);
  for (reponse of [
    '"1.25"',
    "null",
    "1.25e0",
    "1.2500000",
    "9223372036854.775808",
  ]) {
    await assert.rejects(lire("1.25"), /Reçu illisible/);
  }
} finally {
  await new Promise((resolve) => faux.close(resolve));
}
