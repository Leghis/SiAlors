import { panorama } from "./panorama.mjs";
import { noms } from "../src/langages.mjs";
// Les trois documents du site partagent cet index. Les ateliers chargent
// uniquement le contenu demandé. Aucun texte de l’URL ne devient du HTML.
import { parseFragment, serialize, serializeOuter } from "parse5";
import { e } from "./outils.mjs";
import { bases } from "../src/bases.mjs";
import { lecons } from "../src/lecons.mjs";
import { descriptions } from "./projets.mjs";
import { tous } from "./bibliotheque.mjs";

const projets = {
  programmes: "Écrire un programme libre",
  atelier: "Modifier une règle et ses données",
  priorite: "Trier les demandes du service client",
  types: "Vérifier les types et calculer le tarif d’un colis",
  retours: "Relier une règle à un programme",
  relais: "Retrouver un relevé sur deux hôtes",
  echeances: "Ajouter une échéance et reprendre une migration",
  vigilance: "Comparer des prévisions et deux classements",
  avis: "Relire un reçu de décision et simuler une règle",
  "projet-achats": "Relier deux fichiers et tester une commande",
  services: "Simuler deux réservations concurrentes",
  decision: "Relier une prévision à un budget",
  agents: "Faire relire une réponse avant l’envoi",
  compilateur: "Comprendre une erreur de compilation",
};
const aide = {
  guide: "Lire la syntaxe",
  technique: "Commandes, API et intégration",
  installer: "Installer SiAlors",
  securite: "Permissions et données",
  automatisation: "Automatiser des traitements",
  ia: "Comprendre l’IA locale",
  pourquoi: "Pourquoi programmer en SiAlors",
  changelog: "Journal des versions",
};
const mesures = { performances: "Relevés détaillés" };
const rubriques = { projet: projets, aide, mesures };
const accueilCours = "/formation";
const anciens = new Map([
  ["debuter", accueilCours],
  ["cas-usage", "/formation?exemple=liste"],
]);
for (const [categorie, items] of Object.entries(rubriques)) {
  for (const id of Object.keys(items))
    anciens.set(
      id,
      (categorie === "mesures" ? "/comparer" : accueilCours) +
        "?" +
        categorie +
        "=" +
        id,
    );
}
for (const id of Object.keys(descriptions))
  anciens.set("cas/" + id, "/formation?exemple=" + id);
export function adresse(href) {
  if (!href.startsWith("/")) return href;
  const [_, chemin, params, ancre] = href.match(
    /^\/([^?#]*)(?:\?([^#]*))?(#.*)?$/,
  );
  const arrivee = anciens.get(chemin);
  if (!arrivee) return href;
  return (
    arrivee +
    (params ? (arrivee.includes("?") ? "&" : "?") + params : "") +
    (ancre || "")
  );
}

const attr = (noeud, nom) => noeud?.attrs?.find((a) => a.name === nom)?.value;
const enfants = (n) => n?.childNodes?.filter((x) => x.tagName) || [];
const classe = (n, nom) => attr(n, "class")?.split(" ").includes(nom);
function* parcourir(n) {
  for (const t of enfants(n)) {
    yield t;
    yield* parcourir(t);
  }
}
const texte = (n) => n.value ?? n.childNodes.map(texte).join("");
const titre = (n) =>
  [...parcourir(n)].find((el) => el.tagName === "h2") ??
  [...parcourir(n)].find((el) => el.tagName === "h3");
const retirer = (n) =>
  n.parentNode.childNodes.splice(n.parentNode.childNodes.indexOf(n), 1);
// Les titres sans identifiant explicite gardent leur adresse quand une autre
// section est intercalée. Pour renommer un titre, reporter son ancien id.
const identifiant = (label) =>
  "sujet-" +
  label
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Relier les questions d’un débutant aux mots du langage sans les imposer
// dans le titre de chaque exercice.
const vocabulaire = {
  "etape-1":
    "apprendre débuter débutant démarrer commencer programmation coder formation cours exercice premier programme afficher écrire bonjour",
  "etape-2": "calcul robot distance pas longueur multiplier multiplication nombre",
  "etape-3": "variable affectation valeur",
  "etape-4": "si alors sinon condition comparaison > < >= <=",
  "etape-7": "boucle répéter pour chaque parcourir liste",
  "etape-8": "boucle tant que arrêter",
  "etape-11": "fonction paramètres renvoyer",
  "etape-15": "météo température rechercher dictionnaire option clé",
  "etape-17": "recevoir réponse application json decoder api température",
  "etape-18": "pixels grille taille image",
  "etape-21": "indexer liste dictionnaire retrouver",
  "etape-23": "compression compresser message texte",
  "etape-24": "type unité entier",
  "etape-25": "valeur absente option facultative",
  "etape-30": "génériques fonctions paramètre de type",
  "etape-32": "géométrie coordonnées cercle",
  "etape-33": "parallèle parallélisme calcul tâches répartir",
  "etape-34": "vélo prévision série ia locale prévoir demain",
  "etape-35": "détecter anomalie rupture relevés mesure capteur",
  "etape-36": "classifier classifieur entraîner texte message ia locale",
  "etape-38": "fichier permission lecture",
  "etape-39": "réseau réseautique connexion client TCP",
  "etape-40": "réseau datagramme UDP socket",
  "etape-41": "réseau programmer serveur API http route GET",
  "etape-42": "base de données table privée sql",
  "etape-43": "réseau clé dépôt reçu conflit idempotence",
  "etape-44": "fin réservation bail expiration heure génération",
  "etape-45": "file déclaration livraison bulletin HTTPS dédupliquer",
  "etape-46": "apprendre conduite vitesse durée convertir centimètres pas simulation trajet",
  "etape-47": "apprendre manœuvre changer voie véhicule travaux",
  "etape-48": "limite passage seuil voie libre distance",
  "etape-49": "écart latéral trajectoire changement voie",
  "etape-50": "arrêt attendre rouge durée feu",
  "etape-51": "séparer données calcul accès fichier entrant",
  "etape-52": "précision décimal six places sans arrondi",
  "etape-53": "limite budget opérations dépassement",
  "etape-54": "fabriquer application exécutable compiler tester distribuer projet final",
  "calcul-natif": "compiler compilation application autonome code source exécutable c11 c émettre emettre-c natif siac sans go gcc clang",
  autonomie: "temps taille exécutable compilation coût lancement performances démarrage natif",
  conduite: "simulation simulateur voiture véhicule autonome automatique route circulation conduite trafic freinage feu déport chantier travaux",
  "lecon-1": "condition règle si alors sinon",
  programmes: "essayer éditeur code écrire libre exécuter saisie autocomplétion compléter suggestions clavier tab espace ctrl",
  relais: "station météo services réseau HTTPS relais deux hôtes idempotence clé reçu file distribuée panne reprise PostgreSQL déduplication doublons bail incident livraison incertaine droits certificat TLS mTLS",
  echeances: "boutique intégrer un retour dans mon application Node.js JavaScript serveur HTTP double clic simulation SQL schéma migration sauvegarde SQLite PostgreSQL retour arrière base dossier journal reçu coupure échéance calendrier date durée option null frais décimal millionième filtrer période après index pagination titulaire",
  vigilance: "atelier vigilance rupture retours planning médiane alerte surveiller ia prévision prévisions classer classement contrôle agent visa désaccord confronter expiration droits",
  avis: "reçu preuve relire recalculer simulation simuler historique comparer comparaison décision changement seuil écart 100 euros retour support achats accords",
  installer: "installation téléchargement mac windows linux paquet VS Code Visual Studio Code vscode VSIX extension installateur revenir version précédente retour empreinte signature",
  ia: "intelligence artificielle ia classer message classifieur",
  agents: "agent intelligence artificielle ia workflow accord",
  automatisation: "workflow automatisation connecteur tâches calcul parallèle file messages",
  securite: "sécurité accès droits données personnelles",
  changelog: "version nouveauté mise à jour journal",
  technique: "documentation référence api locale intégrer logiciel WebSocket réseau tcp udp serveurs",
  performances: "temps vitesse rapidité performances chronomètre comparatif",
};

export function ressources(enregistrer) {
  const index = [];
  const ajouter = (groupe, nom, url, mots = "") =>
    index.push({ groupe, nom, url, mots });
  for (const [liste, prefixe] of [
    [bases, "etape"],
    [lecons, "lecon"],
  ])
    liste.forEach((l, i) =>
      ajouter(
        "cours",
        l.titre,
        "/formation#" + prefixe + "-" + (i + 1),
        [
          prefixe === "etape" ? l.notion : l.objectif,
          vocabulaire[prefixe + "-" + (i + 1)],
        ].join(" "),
      ),
    );
  ajouter(
    "cours",
    "Une question avant d’écrire du code",
    "/formation#depart",
    "train trajet condition",
  );
  ajouter(
    "cours",
    "Tous les projets",
    "/formation#projets",
    "exercices avancés",
  );
  ajouter(
    "langages",
    "Comparer les langages",
    "/comparer",
    "comparaison comparatif différences performance choisir chronométrage vitesse Python Go",
  );
  ajouter(
    "mesures",
    "Temps de traitement de 10 000 valeurs",
    "/comparer#mesures",
    "performance benchmark vitesse test rapide Go Python JavaScript",
  );
  ajouter(
    "exemples",
    "Comprendre « si », « alors » et « sinon »",
    "/formation#etape-4",
    "fonctionne langage exemple salle invités 12 places >",
  );
  ajouter(
    "aide",
    "Écrire du code sur la page d’accueil",
    "/#comprendre",
    "éditeur rosace géométrie énergie données prévision vélos service HTTP",
  );
  ajouter(
    "aide",
    "Pourquoi choisir SiAlors ?",
    "/#principe",
    "utilité sert passion français langage programmation projet indépendant",
  );
  ajouter(
    "aide",
    "À qui s’adresse SiAlors ?",
    "/#questions",
    "limites logiciel entreprise débutant aide",
  );
  for (const f of panorama) ajouter("exemples",f.titre,"/?programme="+f.nom+"#comprendre",["galerie",f.nom,f.onglet,vocabulaire[f.nom]].join(" "));
  for (const [id, nom] of Object.entries(noms))
    if (id !== "sialors")
      ajouter(
        "langages",
        "Comparer avec " + nom,
        "/comparer?langage=" + id,
        id + " programmation",
      );
  ajouter(
    "exemples",
    "Trouver un exemple par secteur",
    "/formation?exemple=liste",
    "catalogue métier",
  );
  ajouter(
    "cours",
    "Écrire son propre test",
    "/formation#exemple-libre",
    "trajet",
  );
  ajouter(
    "cours",
    "Renvoyer une décision à une application",
    "/formation#integration",
    "CSV JSON réservation",
  );
  for (const [categorie, items] of Object.entries(rubriques))
    for (const [id, nom] of Object.entries(items))
      ajouter(categorie, nom, anciens.get(id), [id, vocabulaire[id]].join(" "));
  for (const [id, [secteur, nom, description]] of Object.entries(descriptions))
    ajouter(
      "exemples",
      nom,
      anciens.get("cas/" + id),
      [
        "exemple",
        id,
        tous.find((c) => c.id === id)?.nom,
        secteur,
        description,
      ].join(" "),
    );
  function terminer() {
    enregistrer("recherche.json", JSON.stringify(index));
    enregistrer(
      "_redirects",
      Array.from(anciens, ([route, dest]) => {
        // Une redirection dont la cible a sa propre requête écraserait le
        // choix du visiteur. Pour ces favoris, conserver l'adresse jusqu'à
        // sa normalisation par theme.js, avant le chargement des modules.
        const action = ["atelier", "programmes", "performances"].includes(route)
          ? dest.split("?")[0] + " 200"
          : dest + " 302";
        return `/${route} ${action}\n/${route}.html ${action}`;
      }).join("\n") + "\n",
    );
  }
  function preparer(id, corps, titrePage) {
    const racine = parseFragment(corps);
    const modules = new Set();
    // La liste est créée à partir des seuls composants livrés par le site.
    for (const n of [...parcourir(racine)]) {
      if (n.tagName === "script") {
        const src = attr(n, "src");
        if (!/^\/[a-z0-9-]+\.mjs$/.test(src))
          throw Error("Module inconnu " + src);
        modules.add(src);
        retirer(n);
      }
      if (n.tagName === "a") {
        const a = n.attrs.find((a) => a.name === "href");
        if (a) a.value = adresse(a.value);
        if (classe(n, "following")) retirer(n);
      }
    }
    const lire = Object.hasOwn(aide, id) || Object.hasOwn(mesures, id);
    const liste = id === "cas-usage";
    const groupe = lire
      ? id === "performances"
        ? "mesures"
        : "aide"
      : liste
        ? "exemple"
        : "projet";
    const cle = liste ? "liste" : id;
    const nom = rubriques[groupe]?.[id] || titrePage.split(" · ")[0];
    let html = serialize(racine);
    if (lire && id !== "installer" && id !== "changelog") {
      // Un seul article à la fois, même quand une nouvelle édition ajoute
      // plusieurs relevés. Les ancres pointent encore vers le bon passage.
      const conteneur = enfants(racine)[0];
      const guide = id === "guide";
      const parent = guide
        ? enfants(conteneur).find((n) => classe(n, "guidebody"))
        : conteneur;
      const parties = [];
      for (const node of enfants(parent)) {
        if (
          ["nav", "noscript"].includes(node.tagName) ||
          classe(node, "ouverture") ||
          classe(node, "stats")
        )
          continue;
        const t = titre(node);
        if (!t && parties.length) {
          parties.at(-1).html += serializeOuter(node);
          continue;
        }
        const label = t
          ? texte(t).trim().replace(/\s+/g, " ").replace(/\.$/, "")
          : "Présentation";
        const existante = attr(node, "id") || attr(t, "id");
        const ancre = existante || identifiant(label);
        if (parties.some((p) => p.ancre === ancre))
          throw Error("Sujet en double " + id + "#" + ancre);
        parties.push({ label, ancre, existante, html: serializeOuter(node) });
        ajouter(
          groupe,
          label,
          anciens.get(id) + "#" + ancre,
          [nom, ancre, vocabulaire[ancre]].join(" "),
        );
      }
      // Les manipulations de l’ancienne introduction rejoignent leur sujet.
      const couverture = enfants(conteneur).find((n) => classe(n, "ouverture"));
      if (id === "securite")
        parties[0].html =
          serializeOuter(enfants(couverture)[1]) + parties[0].html;
      if (id === "performances") {
        const resume = enfants(conteneur).find((n) => classe(n, "stats"));
        const duel = parties.find((p) => p.ancre === "duel");
        if (!duel) throw Error("La comparaison sur les seize situations est introuvable");
        duel.html +=
          '<details class="aide-longue"><summary>Résultats pour les 16 situations</summary>' +
          serializeOuter(enfants(couverture)[1]) +
          serializeOuter(resume) +
          "</details>";
      }
      if (!parties.length) throw Error("Contenu manquant " + id);
      html = `<article class="large lecture-sujet"><div class="outils-sujet"><h1>${e(nom)}</h1>
      <label>Choisir un sujet<select id="sujet-actif">${parties.map((p) => `<option value="${e(p.ancre)}">${e(p.label)}</option>`).join("")}</select></label></div>
      <div class="${guide ? "guidebody " : ""}corps-sujet">${parties.map(({ ancre, existante, html }, i) => `<div data-sujet="${e(ancre)}" ${!existante ? `id="${ancre}"` : ""} ${i ? "hidden" : ""}>${html}</div>`).join("")}</div>
      <div class="fin-sujet"><a href="#haut">Retour en haut ↑</a><button class="bouton" data-index="${groupe}">${groupe === "aide" ? "Autres sujets" : "Autres relevés"}</button></div></article>`;
    }
    enregistrer(
      "ressources/" + groupe + "-" + cle + ".json",
      JSON.stringify({ nom, html, modules: [...modules] }),
    );
  }
  return { preparer, terminer };
}
