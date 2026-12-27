// Exemple Node.js. Importer ce module n'ouvre aucune connexion.
import { request } from "node:https";
import { isIPv4 } from "node:net";

function adressePrivee(ip) {
  if (!isIPv4(ip)) return false;
  const [a, b] = ip.split(".").map(Number);
  return (
    ip === "127.0.0.1" ||
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

// SiAlors stocke les décimaux en millionièmes signés sur 64 bits.
// Un Number pourrait confondre deux relevés espacés d’un millionième.
function millioniemes(texte) {
  if (
    typeof texte !== "string" ||
    !/^(0|[1-9][0-9]{0,12})(\.[0-9]{1,6})?$/.test(texte)
  )
    return null;
  const [entier, fraction = ""] = texte.split(".");
  const valeur = BigInt(entier + fraction.padEnd(6, "0"));
  return valeur <= 9223372036854775807n ? valeur : null;
}

function lireReponse(cle, valeur, contexte) {
  if (cle !== "pluie") return valeur;
  // Le JSON transporte un nombre. Node.js 24 donne aussi son texte original.
  if (typeof valeur !== "number" || millioniemes(contexte?.source) === null)
    throw Error("Mesure illisible.");
  return contexte.source;
}

function appeler(cible, identite, chemin, corps, cle) {
  const { nom, ip, port = 9443, portLocal } = cible;
  const portValide = (p) => Number.isInteger(p) && p >= 1 && p <= 65535;
  if (
    typeof nom !== "string" ||
    !/^[a-z][a-z0-9_]{0,30}$/.test(nom) ||
    !adressePrivee(ip) ||
    !portValide(port) ||
    (portLocal !== undefined && !portValide(portLocal)) ||
    typeof identite.jeton !== "string" ||
    identite.jeton.length < 32 ||
    identite.jeton.length > 256 ||
    !identite.ca ||
    !identite.cert ||
    !identite.key
  )
    throw Error("Hôte privé et identité complète requis.");
  const headers = {
    Host: ip + ":" + port,
    Authorization: "Bearer " + identite.jeton,
  };
  if (corps) {
    headers["Idempotency-Key"] = cle;
    headers["Content-Type"] = "application/json";
    headers["Content-Length"] = Buffer.byteLength(corps);
  }
  return new Promise((resolve, reject) => {
    // Le banc utilise un port de transfert local. Vérifier toujours le nom
    // de l'hôte final dans son certificat, y compris pendant ce transfert.
    const req = request(
      {
        hostname: portLocal ? "127.0.0.1" : ip,
        port: portLocal || port,
        servername: nom,
        minVersion: "TLSv1.3",
        rejectUnauthorized: true,
        ca: identite.ca,
        cert: identite.cert,
        key: identite.key,
        method: corps ? "POST" : "GET",
        path: chemin,
        headers,
        agent: false,
        signal: AbortSignal.timeout(10000),
      },
      (res) => {
        res.on("error", reject);
        if (res.statusCode !== 200) {
          res.resume();
          reject(
            Object.assign(Error("Requête refusée · HTTP " + res.statusCode), {
              statut: res.statusCode,
            }),
          );
          return;
        }
        let taille = 0;
        const parties = [];
        res.on("data", (bloc) => {
          taille += bloc.length;
          if (taille > 1048576) res.destroy(Error("Réponse trop longue."));
          else parties.push(bloc);
        });
        res.on("end", () => {
          try {
            const valeur = JSON.parse(
              Buffer.concat(parties).toString("utf8"),
              lireReponse,
            );
            if (
              !res.complete ||
              res.headers["x-sialors-hote"] !== nom ||
              typeof valeur.suivi !== "string" ||
              !/^[a-zA-Z0-9_-]{24,96}$/.test(valeur.suivi) ||
              (corps && valeur.suivi !== res.headers["x-sialors-suivi"])
            )
              throw Error("Réponse incohérente.");
            resolve(valeur);
          } catch {
            reject(
              Error("Reçu illisible. Conserver la clé et vérifier le suivi."),
            );
          }
        });
      },
    );
    req.on("error", reject);
    req.end(corps);
  });
}

// La station garde le relevé et sa clé jusqu'à obtention du reçu.
// Le texte décimal évite tout passage involontaire par la notation 1e-6.
export async function deposer(hotes, identite, cle, { code, station, pluie }) {
  if (
    !Array.isArray(hotes) ||
    hotes.length !== 2 ||
    hotes[0].nom === hotes[1].nom ||
    typeof cle !== "string" ||
    !/^[A-Za-z0-9_-]{1,96}$/.test(cle) ||
    typeof code !== "string" ||
    !/^[A-Za-z0-9_-]{1,32}$/.test(code) ||
    typeof station !== "string" ||
    !station ||
    [...station].length > 32 ||
    millioniemes(pluie) === null
  )
    throw Error("Deux hôtes, clé stable, station et mesure décimale attendus.");
  const corps = `{"code":${JSON.stringify(code)},"station":${JSON.stringify(station)},"pluie":${pluie}}`;
  let recu;
  try {
    recu = await appeler(hotes[0], identite, "/releves", corps, cle);
  } catch (e) {
    if (
      e.statut !== 503 &&
      ![
        "ECONNRESET",
        "ECONNREFUSED",
        "EPIPE",
        "ETIMEDOUT",
        "ABORT_ERR",
      ].includes(e.code)
    )
      throw e;
    recu = await appeler(hotes[1], identite, "/releves", corps, cle);
  }
  if (
    recu.code !== code ||
    recu.station !== station ||
    millioniemes(recu.pluie) !== millioniemes(pluie)
  )
    throw Error("Autre relevé reçu. Conserver la clé et vérifier le suivi.");
  return recu;
}

export async function suivre(hote, identite, reference) {
  if (
    typeof reference !== "string" ||
    !/^[a-zA-Z0-9_-]{24,96}$/.test(reference)
  )
    throw Error("Référence attendue.");
  const etat = await appeler(hote, identite, "/_suivi/" + reference);
  if (etat.suivi !== reference || !Array.isArray(etat.messages))
    throw Error("Autre suivi reçu.");
  return etat;
}
