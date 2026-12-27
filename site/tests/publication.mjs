import { correspondanceEntete } from "../entetes.mjs";
// Contrôle en lecture seule du déploiement. Aucune clé ni aucun cookie.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { historique, version } from "../contenu/edition.mjs";

assert.ok(
  process.env.PUBLIC_URL,
  "Indiquer PUBLIC_URL, la racine HTTPS publiée",
);
const adresse = new URL(process.env.PUBLIC_URL);
assert.equal(adresse.protocol, "https:");
assert.equal(adresse.href, adresse.origin + "/");
const { manifest, redirects, headers } = JSON.parse(
  execFileSync(process.execPath, ["manifeste.mjs"]),
);
const dossier = mkdtempSync(join(tmpdir(), "si-site-public-"));
const lire = (path) => readFileSync("dist" + path);
const sha = (data) => createHash("sha256").update(data).digest("hex");
const directives = [];
let cible;
for (const ligne of headers.split("\n")) {
  if (ligne.startsWith("/")) cible = ligne.trim();
  else if (ligne.trim()) {
    const i = ligne.indexOf(":");
    directives.push([
      cible,
      ligne.slice(0, i).trim(),
      ligne.slice(i + 1).trim(),
    ]);
  }
}
function verifierEntetes(r, chemin) {
  for (const [route, nom, attendu] of directives)
    if (correspondanceEntete(route, chemin))
      assert.equal(r.headers.get(nom), attendu, chemin + " · " + nom);
}
async function recevoir(path) {
  const url = new URL(path, adresse);
  assert.equal(url.origin, adresse.origin);
  return fetch(url, { redirect: "manual", signal: AbortSignal.timeout(25000) });
}
async function enParallele(items, action) {
  const file = items.values();
  const erreurs = [];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (const item of file) {
        try {
          await action(item);
        } catch (e) {
          erreurs.push(item + " · " + e.message.slice(0, 210));
        }
      }
    }),
  );
  if (erreurs.length)
    throw Error(erreurs.length + " écart(s)\n" + erreurs.join("\n"));
}
try {
  await enParallele(Object.keys(manifest), async (chemin) => {
    const meta = manifest[chemin];
    let r = await recevoir(chemin);
    if (chemin.endsWith(".html") && [301, 302, 307, 308].includes(r.status)) {
      const canonique = chemin.replace(/(index)?\.html$/, "");
      assert.equal(r.headers.get("location"), canonique, chemin);
      await r.body?.cancel();
      r = await recevoir(canonique);
    }
    assert.equal(r.status, 200, chemin);
    const contenu = Buffer.from(await r.arrayBuffer());
    assert.equal(contenu.length, meta.size, chemin);
    assert.ok(
      contenu.equals(lire(chemin)),
      "Contenu différent de la construction contrôlée",
    );
    assert.equal(
      r.headers.get("content-type")?.split(";")[0],
      meta.mime.split(";")[0],
      chemin,
    );
    verifierEntetes(r, chemin);
    const f = join(dossier, chemin);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, contenu);
  });
  console.log(
    Object.keys(manifest).length,
    "fichiers publics identiques, types et en-têtes vérifiés",
  );
  const regles = redirects.trim().split("\n");
  await enParallele(regles, async (ligne) => {
    const [route, dest, statut] = ligne.split(" ");
    const r = await recevoir(route);
    assert.equal(r.status, Number(statut), route);
    if (r.status === 200) {
      verifierEntetes(r, route);
      assert.ok(
        Buffer.from(await r.arrayBuffer()).equals(lire(dest + ".html")),
        route,
      );
    } else {
      assert.equal(r.headers.get("location"), dest, route);
      await r.body?.cancel();
    }
  });
  for (const path of ["/page-absente-sialors", "/_headers", "/_redirects"]) {
    const r = await recevoir(path);
    assert.equal(r.status, 404, path);
    assert.ok(
      Buffer.from(await r.arrayBuffer()).equals(lire("/404.html")),
      path,
    );
    verifierEntetes(r, path);
  }
  console.log(regles.length, "anciennes adresses et page d'erreur vérifiées");
  const lirePublic = (chemin) => readFileSync(join(dossier, chemin));
  const index = JSON.parse(lirePublic("llms.json"));
  assert.equal(index.version, version);
  assert.equal(index.moteurAteliers, version);
  assert.equal(JSON.parse(readFileSync("package.json")).version, version);
  for (const doc of ["index", "formation", "comparer", "404"])
    assert.ok(
      lirePublic(doc + ".html").includes(
        `<a href="/formation?aide=changelog">Version d’essai ${version}</a>`,
      ),
      "Version du pied de page de " + doc,
    );
  for (const nom of ["envois","retours","achats","echeances","relais"]) {
    const contrat=JSON.parse(lirePublic("exemples/"+nom+"-openapi.json"));
    assert.equal(contrat.info.version,version);
    if(nom==="relais") {
      assert.deepEqual(contrat.paths["/_suivi/{id}"].get.security,[{certificat:[],jeton:[]}]);
      for (const mode of ["fixe", "alternance"]) {
        const r=JSON.parse(lirePublic("relais-siac-"+mode+"-v2.json"));
        assert.equal(r.version,"SiAlors "+version+" · SIA2");
        assert.equal(r.charge.changementsHote, mode==="fixe" ? 0 : 9990);
        assert.equal(r.controles.recusIdentiques,10000);
        assert.equal(r.profil.moteurLinux,JSON.parse(lirePublic("relais-confirmation-v2.json")).profil.moteurLinux);
      }
      for (const nom of ["relais", "relais-fixe"]) for(const suffixe of ["", "-confirmation", "-controle"]){
        const r=JSON.parse(lirePublic(nom+suffixe+"-v2.json"));
        assert.equal(r.version,"SiAlors "+version+(suffixe==="-confirmation"?" · SIA2":""));
        assert.equal(r.profil.liaisonsCourtes,suffixe==="-controle");
        assert.equal(r.charge.clientFixe,nom==="relais-fixe");
        assert.equal(r.charge.changementsHote,r.charge.clientFixe ? 0 : 9990);
        assert.equal(r.horsSerie.droits.clesConcurrentes,2);
        assert.equal(r.horsSerie.droits.executionsNouvelAccord,1);
        assert.equal(r.controles.recusIdentiques,10000);
        assert.equal(r.controles.effetsDistants,10000);
        assert.ok(r.horsSerie.droits.accordPerimeRefuse);
      }
    } else if(nom!=="envois")assert.equal(contrat.paths["/_avis/{regle}/{reference}/simuler"].post["x-lecture-seule"],true);
  }
  // Relier la démonstration, les relevés des postes et le code réellement servi.
  const mesure = (nom) => JSON.parse(lirePublic(nom + "-v2.json"));
  const piste = mesure("conduite"), controlesCalcul = mesure("calculs");
  assert.equal(piste.version, version);
  assert.equal(piste.source,sha(lirePublic("llms/panorama/conduite.sialors")));
  assert.equal(piste.scenarios.length,51);
  assert.equal(piste.scenarios.reduce((n, s) => n + s.tours, 0),6999);
  assert.equal(piste.scenarios[46].tours,170);
  assert.equal(piste.scenarios[0].tours,117);
  assert.equal(controlesCalcul.programmes,46);
  assert.equal(controlesCalcul.comparaisons,226);
  const paquets = mesure("paquets"), postes = mesure("postes");
  for (const d of [paquets,postes]) assert.equal(d.version,version);
  for (const plateforme of ["darwin-arm64","linux-amd64","linux-arm64"]) {
    const p = paquets.postes[plateforme];
    const essais = postes.postes[plateforme];
    assert.equal(essais.length,2);
    assert.equal(p.pieces["conduite.sialors"],piste.source);
    assert.ok(!manifest["/"+p.fichier]);
    assert.ok(essais.every(x=> x.plateforme === plateforme && x.archive===p.archive &&
      x.amorce===p.pieces["bin/siac"] && x.recuRestaure && x.tests===5 && x.droits===2));
    assert.equal(essais[0].calcul,essais[1].calcul);
    if (plateforme.startsWith("linux-")) assert.equal(essais[0].comparaisons,controlesCalcul.comparaisons);
  }
  for (const suffixe of ["","-confirmation"]) {
    const a=mesure("applications"+suffixe),d=mesure("decisions-distribution"+suffixe);
    assert.equal(a.version,version);
    assert.equal(d.version,version);
    assert.equal(a.cas.conduite.natif.executable,postes.postes["darwin-arm64"][0].calcul);
    for (const nom of ["piste","cible","restaurer"]) {
      assert.equal(d.cas[nom].dossiers,10000);
      assert.deepEqual(Object.keys(d.cas[nom].stats).sort(),["Go","JavaScript","Python","SiAlors"]);
    }
  }
  console.log("Le trajet, les deux cibles, leurs trois règles et les six parcours de poste concordent.");
  for(const nom of ["avis","avis-confirmation"]){
    const releve=JSON.parse(lirePublic(nom+"-v2.json"));
    assert.equal(releve.moteur,version);
    assert.equal(releve.cas.length,6);
  }
  for (const [nom, tours] of [["continu", 24], ["rafales", 12]]) {
    const serie = JSON.parse(lirePublic(nom + "-controle-v2.json"));
    assert.equal(serie.version, "SiAlors " + version);
    for (const pilote of ["Dev8", "Dev9", "GoMultiple"]) {
      assert.equal(serie.cas[pilote].length, tours);
      assert.ok(serie.cas[pilote].every(x => x.verifies === 10000 && x.conflits === 0));
    }
  }
  const controles = JSON.parse(lirePublic("reprises-controle-v2.json"));
  assert.deepEqual(Object.keys(controles).sort(), ["A", "B"]);
  for (const serie of Object.values(controles)) {
    assert.equal(serie.restauration.length, 4);
    assert.ok(serie.restauration.every(c => c.version === version && c.ecritures === 56 && c.lignes.sa_requetes === 60 && c.restaurationNS > 0));
    assert.equal(serie["reprise-linux"].length, 2);
    assert.ok(serie["reprise-linux"].every(c => c.ecritures === 56 && c.dossiers === 28 && c.recus === 60 && c.restaurationNS > 0));
  }
  const suivi=JSON.parse(lirePublic("vigilance-v2.json"));
  assert.equal(suivi.version,version);
  assert.equal(suivi.controle.global.tous.n,6000);
  for(const suffixe of ["","-confirmation"]){
    const q=JSON.parse(lirePublic("requetes"+suffixe+"-v2.json"))
    assert.equal(q.lignes,48000)
    for(const x of Object.values(q.pilotes))assert.equal(x.mesures["profonde-avec"].empreinte,x.mesures["decalage-sans"].empreinte)
    const restaurations=JSON.parse(lirePublic("restauration"+suffixe+"-v2.json"))
    assert.equal(restaurations.length,4)
    assert.ok(restaurations.every(v=>v.version===version&&v.ecritures===56&&v.lignes.sa_requetes===60))
    const linux=JSON.parse(lirePublic("reprise-linux"+suffixe+"-v2.json"))
    assert.deepEqual(linux.map(v=>v.architecture),["arm64","amd64"])
    const donnees=JSON.parse(lirePublic("donnees"+suffixe+"-v2.json"))
    assert.equal(donnees.version,version)
    assert.equal(Object.values(donnees.cas).reduce((s,v)=>s+v.dossiers,0),30000)
    const c=JSON.parse(lirePublic("classement"+suffixe+"-v2.json"));
    const t=JSON.parse(lirePublic("vigilance-temps"+suffixe+"-v2.json"));
    assert.equal(c.version,version);
    assert.equal(t.version,version);
    assert.equal(c.confirmation.second.comptes.tous.supervision.graves,0);
    assert.equal(c.confirmation.equilibre.comptes.tous.supervision.graves,3);
    assert.equal(Object.values(t.cas).reduce((n,x)=>n+x.dossiers,0),22200);
  }
  console.log("Prévisions et deux campagnes de supervision à jour");
  const journal = JSON.parse(lirePublic("ressources/aide-changelog.json"));
  assert.equal(historique[0].id, version);
  assert.equal(journal.html.match(/data-edition="([^"]+)"/)?.[1], version);
  assert.equal(journal.html.match(/<option value="([^"]+)"/)?.[1], version);
  console.log("Quatre pieds de page et première édition du journal conformes");
  const binaire = lirePublic("moteur/langage.bin"),
    wasm = gunzipSync(binaire);
  assert.ok(wasm.equals(readFileSync("compilation/sialors.wasm")));
  console.log(
    "SiAlors",
    version,
    "· moteur compressé",
    sha(binaire),
    "· WebAssembly",
    sha(wasm),
  );
  // Seules les copies déjà reconnues identiques sont soumises aux outils locaux.
  execFileSync("python3", ["-B", "../scripts/verifier-llms.py", dossier], {
    stdio: "inherit",
  });
} finally {
  rmSync(dossier, { recursive: true, force: true });
}
