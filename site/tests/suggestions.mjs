import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { vocabulaire as catalogue } from "../vocabulaire.mjs";
import { proposerCode } from "../src/suggestions.mjs";
const lire = (p) =>
  readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const port = lire("projets/programmes/offres/port.sialors");
let essais = 0;
function tester(s, options = {}) {
  const pos = s.indexOf("|"),
    source = s.replace("|", "");
  const r = proposerCode({
    source,
    catalogue,
    position: pos < 0 ? source.length : pos,
    ...options,
  });
  essais++;
  for (const o of r.liste) {
    assert.ok(o.texte && o.nom && !o.texte.includes("«"));
    for (const [a, b] of o.reperes)
      assert.ok(a >= 0 && a < b && b <= o.texte.length);
  }
  return r;
}
const noms = (s, o) => tester(s, o).liste.map((x) => x.nom);
function premier(s, nom, o) {
  const r = tester(s, o);
  assert.equal(r.liste[0]?.nom, nom, s);
  return r.liste[0];
}
premier("p", "programme");
premier("pro", "programme");
premier("programme accueil\n  a", "afficher");
premier("règle trajet\n  é", "entrée");
premier(
  "utiliser temps\nprogramme station\n  soit jour = 4\n  afficher temps.ajouterJours(dateDepart, j",
  "jour",
);
premier("programme station\n  soit latitude = 2\n  afficher l", "latitude");
assert.ok(!noms("programme station\n  afficher 1").length);
assert.ok(!noms('programme station\n  afficher "p').length);
assert.ok(noms("p").every((n) => n.startsWith("p")));
premier("REG", "règle");
premier("règle delai\n  entr", "entrée");
premier("règle delai\n  entre\u0301", "entrée");
premier("structure Colis\n  ch", "champ");
premier("structure Colis\n  champ delai : duree", "durée");
premier("structure Colis\n  champ prix : dec", "décimal");
premier("utiliser te", "temps");
premier("utiliser temps\nprogramme x\n  afficher temps.liredu", "lireDuree");
assert.equal(
  premier(
    "utiliser temps\nprogramme x\n  afficher temps.lireD|ate(valeur)",
    "lireDate",
  ).texte,
  "lireDate",
);
premier("utiliser json\nprogramme x\n  afficher json.encodert", "encoderType");
premier(
  "utiliser ia\nprogramme x\n  soit d = ia.surveiller(x,2)\n  afficher d.me",
  "mediane",
);
premier("utiliser series\nprogramme x\n  afficher series.app", "appliquer");
assert.ok(!noms("programme x\n  afficher temps.", { manuel: true }).length);
assert.ok(!noms("programme x\n  afficher inconnu.").length);
const p = "programme x\n  soit livraison = 25\n";
premier(p + "  afficher liv", "livraison");
assert.ok(noms(p + "  afficher li").includes("livraison"));
assert.ok(!noms(p + "fin\nprogramme y\n  afficher li").includes("livraison"));
assert.ok(
  !noms(
    p + "  si vrai alors\n    soit cache = 50\n  sinon\n    afficher ca",
  ).includes("cache"),
);
premier(
  "fonction saisir(montant : décimal, rapide : booléen) : décimal\n  retourner mon",
  "montant",
);
premier("règle achat\n  entrée prix : décimal\n  si pr", "prix");
const structure =
  "structure Envoi\n  champ adresse : texte\n  champ quantite : entier\nfin\nprogramme colis\n";
assert.deepEqual(
  noms(
    structure + '  soit destinataire = Envoi("A",3)\n  afficher destinataire.',
  ),
  ["adresse", "quantite"],
);
assert.equal(
  premier(structure + "  soit colis = Envoi(quantite: 2, ad", "adresse").texte,
  "adresse: ",
);
assert.ok(
  !noms(structure + "  soit colis = Envoi(quantite: 2, qu").includes(
    "quantite",
  ),
);
premier(
  "structure Boite[T]\n  champ valeur : T\nfin\nfonction lire(x : Boite(entier)) : entier\n  retourner x.va",
  "valeur",
);
const ext = { autres: [port] };
const q = "utiliser port\nprogramme x\n  afficher port.";
premier(q + "cal", "calculer", ext);
assert.ok(noms(q, ext).includes("Grammes"));
assert.ok(
  !noms(q, {
    autres: [port.replace("fonction calculer", "privé fonction calculer")],
  }).includes("calculer"),
);
assert.ok(!noms(q, { autres: ["module autre\nfin"] }).includes("calculer"));
const cache = {};
assert.ok(noms(q, { cache, ...ext }).includes("calculer"));
assert.ok(!noms(q, { cache, autres: [] }).length);
premier("utiliser garantie\nprogramme x\n  afficher garantie.de", "decider", {
  autres: [lire("projets/services/retours/garantie.sialors")],
});
const demande = lire("projets/services/echeances/principal.sialors").split(
  "  retourner dossiers.filtrer",
)[0];
assert.ok(noms(demande + "  retourner dossiers.").includes("filtrer"));
assert.ok(noms(demande + "  retourner dossiers.").includes("joindre"));
assert.ok(!noms(demande + "  retourner dossiers.").includes("modifier"));
assert.ok(
  !noms('règle retour\n  si vrai alors proposer "entrée', { manuel: true })
    .length,
);
for (const s of [
  "# programme pr",
  'afficher "voici un \\" mot : li',
  "  // aff",
  "afficher 32",
  "x".repeat(67000),
]) {
  assert.equal(noms(s, { manuel: true }).length, 0, s.slice(0, 120));
}
const test = tester("programme x\n  afficher 🥝 liv|raison");
assert.equal(test.fin - test.debut, 9);
const suggestion = premier("programme x\n  pour", "pour chaque");
assert.ok(suggestion.texte.endsWith("\n  fin"));
assert.equal(suggestion.texte.slice(...suggestion.reperes[0]), "element");
assert.ok(
  !premier("entree", "entrée", { regle: true, court: true }).texte.includes(
    "\n",
  ),
);
for (const x of [
  "programme",
  "calendrier",
  "service",
  "prévision",
  "parallèle",
  "règle",
  "fonction",
  "structure",
  "test",
  "module",
  "variante",
]) {
  const r = premier(x, x, { manuel: true });
  assert.ok(r.texte.length > r.nom.length);
}
assert.equal(
  premier("servi", "service").texte,
  lire("exemples/panorama/signal.sialors").trimEnd(),
);
assert.equal(
  premier("paral", "parallèle").texte,
  lire("projets/services/parallele/principal.sialors").trimEnd(),
);
premier("previs", "prévision");
const sur =
  'utiliser temps\nprogramme essai\n  soit debut = valeur(temps.lireDate("2028-02-29"))\n  soit finPeriode = valeur(temps.lireDate("2028-04-02"))\n  soit jours = 9\n  afficher temps.';
const aide = tester(sur + "ajouterJours(debut, ");
assert.ok(aide.seulementSignature && aide.liste.length === 0);
assert.ok(
  aide.indication.includes("2 sur 2") && aide.indication.includes("entier"),
);
assert.equal(tester(sur + "joursEntre(").argument, 1);
assert.equal(
  tester(sur + 'joursEntre(valeur(temps.lireDate("2028-02-29")), ').argument,
  2,
);
assert.equal(
  premier(sur + "ajouterJours(debut, ", "jours", { manuel: true }).genre,
  "soit",
);
assert.equal(
  premier(sur + "joursE", "joursEntre").texte,
  "joursEntre(debut, finPeriode)",
);
assert.ok(
  tester("programme x\n  afficher temps.", { manuel: true }).raison.includes(
    "utiliser temps",
  ),
);
assert.equal(
  tester("programme x\n  afficher temps.ajouterJours(").seulementSignature,
  undefined,
);
assert.ok(
  !noms(
    "programme x\n  soit prive = 5\n" +
      "\n".repeat(1500) +
      "fin\nprogramme y\n  afficher pri",
  ).length,
);
const projetRegle = {
  autres: [lire("projets/services/echeances/garantie.sialors")],
};
premier(
  "utiliser garantie\nprogramme x\n  afficher garantie.decider(Faits(1.00, 1)).pro",
  "proposition",
  projetRegle,
);
assert.ok(
  noms(
    "utiliser garantie\nprogramme x\n  afficher garantie.decider(x).",
    projetRegle,
  ).includes("empreinte"),
);
assert.ok(
  noms(demande + "  retourner dossiers.lire(x.code).").includes("echeance"),
);
assert.equal(
  premier(demande + "  retourner dossiers.fil|rer(test)", "filtrer").texte,
  "filtrer",
);
assert.equal(tester('programme x\n  afficher "une virgule, "').liste.length, 0);
assert.ok(tester(sur + 'lireDate("').liste.length === 0);

const sonde =
  'utiliser json\nstructure Mesure\n  champ jour : texte\n  champ degres : entier\nfin\nprogramme station\n  soit bulletin = "aucun"\n';
assert.equal(
  premier(sonde + "  soit lu = json.de", "decoder").texte,
  'decoder(bulletin, "Mesure")',
);
assert.deepEqual(
  noms(
    sonde +
      '  soit lu = json.decoder(bulletin, "Mesure")\n  afficher valeur(lu).',
  ),
  ["degres", "jour"],
);
assert.ok(
  !noms(
    sonde +
      '  soit lu = json.decoder(bulletin, "Inconnu")\n  afficher valeur(lu).',
  ).length,
);
const calcul =
  "utiliser taches\nfonction double(n : entier) : entier = n * 2\nprogramme grille\n  soit mesures = [2, 3, 4]\n";
assert.equal(
  premier(calcul + "  afficher taches.a", "appliquer").texte,
  "appliquer(mesures, double, 2)",
);
assert.equal(premier(calcul + "  afficher s", "somme").texte, "somme(mesures)");
assert.match(premier(calcul + "  p", "pour chaque").texte, /dans mesures\n/);
premier("utiliser r", "réseau");
premier("utiliser tac", "taches");
const tcp = "tcp://127.0.0.1:9081";
const canal = (adresse) =>
  'utiliser réseau\nprogramme onde\n  requiert connexion "' +
  adresse +
  '"\n  soit signal = "bonjour"\n  afficher réseau.';
assert.ok(!noms(canal("http://127.0.0.1:9080/nom/{valeur}")).length);
assert.ok(!noms(canal("http://127.0.0.1:9080/?q={valeur}&q=b")).length);
assert.match(
  premier(
    canal("https://exemple.org/?x={valeur}&y={valeur}") + "i",
    "interroger",
  ).texte,
  /valeur1.+valeur2/,
);
assert.deepEqual(noms(canal("dns://exemple.org")), ["resoudre"]);
assert.deepEqual(noms(canal("http://127.0.0.1:9080/etat")), [
  "obtenir",
  "poster",
]);
assert.deepEqual(noms(canal("https://exemple.org/?nom={valeur}")), [
  "interroger",
]);
assert.deepEqual(noms(canal("udp://127.0.0.1:1000")), [
  "envoyer",
  "octets",
  "publier",
]);
assert.ok(noms(canal(tcp)).includes("lot"));
assert.equal(
  premier(canal(tcp) + "e", "envoyer").texte,
  'envoyer("' + tcp + '", signal)',
);
assert.equal(
  premier(canal(tcp) + "l", "lot").texte,
  'lot("' + tcp + '", signal, ["Bonjour"], 2)',
);
for (const debut of [
  "",
  "  # requiert connexion ",
  "  afficher ",
  "  soit x = ",
]) {
  const s =
    "utiliser réseau\nprogramme essai\n" +
    debut +
    '"' +
    tcp +
    '"\n  afficher réseau.';
  assert.ok(!noms(s).length && !JSON.stringify(tester(s)).includes(tcp));
}
assert.ok(
  !noms(canal(tcp) + "envoyer()\nfin\nprogramme autre\n  afficher réseau.")
    .length,
);
assert.ok(
  !noms(
    "utiliser réseau\nfonction texte(n : entier) : texte\n  retourner réseau.",
  ).length,
);
const fichier =
  'utiliser fichiers\nprogramme grille\n  requiert lecture "notes.txt"\n';
assert.equal(
  premier(fichier + "  soit texte = fichiers.lir", "lire").texte,
  'lire("notes.txt")',
);
assert.ok(!noms(fichier + "  afficher fichiers.").includes("creer"));
assert.ok(
  !noms("utiliser fichiers\nprogramme grille\n  afficher fichiers.").length,
);
assert.ok(!noms("programme grille\n  afficher hor").includes("horloge"));
premier("programme grille\n  requiert horloge\n  afficher hor", "horloge");
premier("programme grille\n  requiert c", "connexion");
assert.equal(
  premier("service station\n  é", "écouter http").texte,
  'écouter http "127.0.0.1:9080"',
);
assert.ok(!noms("service station\n  é").includes("écouter tcp"));
assert.equal(
  premier("programme x\n  pour ch", "pour chaque").texte.split("\n")[0],
  "pour chaque element dans [1, 2, 3]",
);
assert.equal(
  premier("service meteo\n  base s", "base sqlite").texte,
  'base sqlite "service.db"',
);
const eco = "fonction renvoi(m : texte) : texte = m\nservice onde\n  écouter t";
assert.equal(
  premier(eco, "écouter tcp").texte,
  'écouter tcp "127.0.0.1:9082" appeler renvoi',
);
const serviceRelais = lire("projets/services/relais/principal.sialors");
const avantFile = serviceRelais.split("file bulletins")[0];
const optionsFile = serviceRelais.split("  limite ")[0];
const actionPrivee = serviceRelais.split("  vérifier bulletins.envoyer")[0];
assert.equal(premier("service station\n  base p", "base postgres").texte, 'base postgres "BASE_PRIVEE"');
assert.equal(premier("service station\n  écouter https", "écouter https").texte, 'écouter https "127.0.0.1:9443"');
assert.ok(premier(avantFile+"fil", "file").texte.includes("file messages de Recu"));
premier(avantFile+"file bulletins de Recu\n  c","conserver sur disque");
premier(optionsFile+"  o", "ordre par");
premier(optionsFile+"  ordre par s", "station");
assert.ok(!noms(optionsFile+"  ordre par p").includes("pluie"));
assert.equal(premier(optionsFile+"  à","à chaque preparer").texte,"à chaque avis appeler preparer(avis)");
assert.equal(premier(optionsFile+"  r","réessayer").texte,"réessayer 3 fois");
premier(optionsFile+'  livrer "https://10.0.2.56:9444/bulletins" d',"dédupliquer");
assert.ok(!noms(optionsFile+'  livrer "https://10.0.2.56:9444/bulletins').length);
assert.ok(!noms(optionsFile+"  o").includes("livrer"));
assert.equal(premier(actionPrivee+"  vérifier b","bulletins").texte,"bulletins.");
assert.equal(premier(actionPrivee+"  vérifier bulletins.","envoyer").texte,"envoyer(recu)");
assert.equal(premier(actionPrivee+"  vérifier bulletins.en|(", "envoyer").texte,"envoyer");
premier(actionPrivee+"  soit code = id","identifiant");
premier(actionPrivee+"  soit v = ve","version_droits");
premier(actionPrivee+"  vérifier ha","habilite");
const lectureSeule=serviceRelais.split("  retourner releves.lire")[0];
assert.ok(!noms(lectureSeule+"  retourner bulletins.").includes("envoyer"));
assert.ok(!noms(lectureSeule+"  retourner id").includes("identifiant"));
assert.ok(!noms(lectureSeule+"  retourner ve").includes("version_droits"));
premier('action saisir() : texte requiert gestion\n  route p',"route POST");
console.log(
  essais +
    " contextes d’édition vérifiés, dont les portées, les accents, les colonnes, les signatures, les refus et les modules ouverts.",
);
