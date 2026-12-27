// Le même index peut servir un site publié plus ancien et le site du paquet.
import { tous } from "./contenu/bibliotheque.mjs";
import { panorama, familles } from "./contenu/panorama.mjs";
import { coursTexte } from "./cours-texte.mjs";
import { references, annoncer } from "./acces-llms.mjs";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { version } from "./contenu/edition.mjs";
import { base } from "./contenu/cadre.mjs";
const lire = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const sha = (s) => createHash("sha256").update(s).digest("hex");
const source = lire("docs/langage.md");
const titre = source.split("## Commencer")[0];
const blocsReference = [...source.matchAll(/^```sialors\n([\s\S]*?)\n```$/gm)].map(m => m[1]);
function programme(nom) {
  const blocs = blocsReference.filter(code => code.split("\n").includes("programme " + nom));
  if (blocs.length !== 1) throw Error("Exemple manquant ou ambigu dans la référence · " + nom);
  return blocs[0];
}
const exemples = {
  bonjour: programme("accueil"),
  calendrier: lire("projets/programmes/calendrier/principal.sialors"),
  echeancier: lire("projets/controles/echeancier.sialors"),
  periode: lire("projets/controles/periode.sialors"),
  rapprochement: lire("projets/controles/rapprochement.sialors"),
  observatoire: lire("projets/services/relais/principal.sialors"),
  depot: lire("projets/controles/depot.sialors"),
  reservation: lire("projets/controles/reservation.sialors"),
  transmission: lire("projets/controles/transmission.sialors"),
  garantie: lire("exemples/avis/regle.sialors"),
  inclusive: lire("exemples/avis/inclusive.sialors"),
  expedition: lire("projets/programmes/expedition/principal.sialors"),
  affranchissement: lire("projets/programmes/affranchissement/principal.sialors"),
  plafond: programme("plafond"),
  transmettre: programme("transmettre"),
  envois: lire("projets/services/envois/principal.sialors"),
  quais: lire("banc/v2/quais.sialors"),
  tri: lire("exemples/tri/regle.sialors"),
  relais: lire("projets/controles/relais.sialors"),
  retours: lire("projets/intelligence/retours/principal.sialors"),
  validation: lire("projets/intelligence/validation/principal.sialors"),
  suivi: lire("projets/intelligence/suivi/principal.sialors"),
  messagerie: lire("projets/services/messagerie/principal.sialors"),
};
const grammaire = lire("docs/grammaire-" + version + ".ebnf");
if (!titre.includes(" · " + version + " ·") || !grammaire.startsWith("(* SiAlors " + version + ".") ||
    programme("affranchissement") !== exemples.affranchissement.trim() ||
    !exemples.plafond.includes("T: ordonné"))
  throw Error("Référence ou exemples SiAlors désynchronisés");

export function documenter(dist, moteur, catalogue) {
  if (!catalogue.startsWith("# SiAlors " + moteur + "\n") ||
      !catalogue.includes("## Exemples exécutables\n") ||
      !readFileSync(join(dist, "langage.txt"), "utf8").slice(0,180).includes(" · " + moteur + " ·"))
    throw Error("Mauvaise cible pour la documentation SiAlors");
  const annexes = {};
  const ecrire = (url, contenu) => {
    writeFileSync(join(dist, url), contenu);
    annexes[url] = { url: base + url, octets: Buffer.byteLength(contenu), sha256: sha(contenu) };
  };
  mkdirSync(join(dist, "llms"), { recursive: true });
  const sections = [];
  const guide = (lire("site/contenu/guide-llm.md").trimEnd() + "\n")
    .replaceAll("{{version}}", version)
    .replaceAll("{{moteur}}", moteur)
    .replace(/\{\{exemple:(\w+)\}\}/g, (_, id) => {
      if (!exemples[id]) throw Error(id);
      return "```sialors\n" + exemples[id].trim() + "\n```";
    });
  if (guide.includes("{{")) throw Error("Contenu machine incomplet");
  for (const m of guide.matchAll(/^## (.+)$/gm)) {
    sections.push({ titre: m[1], ligne: guide.slice(0, m.index).split("\n").length });
  }
  const blocs = [...guide.matchAll(/^```sialors\n([\s\S]*?)\n```$/gm)];
  if (blocs.length !== Object.keys(exemples).length) throw Error("Exemples incomplets");
  const index = blocs.map((m) => {
    const nom = Object.keys(exemples).find((n) => exemples[n].trim() === m[1]);
    if (!nom) throw Error("Contenu inconnu");
    return { fichier: nom + ".sialors", ligne: guide.slice(0, m.index).split("\n").length + 1,
      sha256: sha(m[1] + "\n"), communRC8: ["bonjour", "tri", "relais", "messagerie"].includes(nom) };
  });
  // Le CSV accompagne les deux règles du guide même si le moteur des
  // ateliers de la copie de destination est plus ancien.
  ecrire("/exemples/retours.csv", lire("exemples/avis/retours.csv"));
  if (moteur === version) {
    // Le sommaire JSON couvre aussi toutes les fiches liées par le Markdown.
    // La liste vient du catalogue public, sans parcours récursif du dépôt.
    for (const fichier of [
      ...tous.flatMap(({id})=>["exemples/"+id+".sialors","exemples/"+id+".csv"]),
      "exemples/support-avant.sialors","exemples/meteo.sialors",
      "exemples09/messagerie.sialors","boutique-modele.sialors",
      "exemples/reclamation-local.sialors","exemples/reclamation-second.sialors","exemples/reclamation-equilibre.sialors",
      "exemples/controle.sialors","exemples09/approbation.sialors",
      "exemples/echeances-avant.sialors","exemples/echeances.sialors","exemples/garantie.sialors","exemples/echeances-openapi.json",
      "exemples/station-relais.sialors","exemples/station-client.txt","exemples/relais-openapi.json",
      ...["depot","reservation","transmission"].flatMap(n=>["sialors","csv"].map(ext=>"exemples/relais-"+n+"."+ext)),
      "exemples/retours-openapi.json","exemples/achats-openapi.json","exemples/envois-openapi.json"]){
      ecrire("/"+fichier,readFileSync(join(dist,fichier),"utf8"));
    }
  }
  ecrire("/llms-full.txt", guide);
  ecrire("/llms/grammaire.txt", grammaire);
  mkdirSync(join(dist, "llms/panorama"),{recursive:true});
  const galerie = panorama.map(c=>{
    const route="/llms/panorama/"+c.nom+".sialors";
    ecrire(route,c.source+"\n");
    return {titre:c.titre,domaine:familles[c.groupe],nom:c.nom,commande:c.verifier?"verifier":"executer",url:base+route};
  });
  const lireGalerie = [
    "# SiAlors "+version+" · Programmer par l’exemple", "",
    "Les images de la galerie représentent les données calculées par les programmes. Le module de dessin du site les présente. Le terminal affiche les valeurs du calcul. Les fichiers sont indépendants. Les deux services demandent des permissions. Utiliser la commande verifier pour lire leurs déclarations sans ouvrir de port.","",
    ...familles.flatMap((famille,i)=>["## "+famille,"",...galerie.flatMap((g,k)=>g.domaine===famille?
       ["- ["+g.titre+"]("+g.url+") · siac "+g.commande+" "+g.nom+".sialors","  "+panorama[k].detail+" "+panorama[k].consigne]:[]),""]),
  ].join("\n");
  ecrire("/llms/panorama.txt",lireGalerie);
  const formation = coursTexte({dist, base, version, ecrire});
  const chapitres = references({dist,base,source,lire,ecrire,moteur,version});
  for (const [i, entree] of index.entries()) {
    const chemin = "/llms/exemples/" + entree.fichier;
    ecrire(chemin, blocs[i][1] + "\n");
    entree.url = base + chemin;
  }
  ecrire("/llms.txt", `# SiAlors ${version} · Documentation pour les modèles de langage

> Langage en français pour les programmes, les règles métier, les services et l’IA locale. Documentation de développement ${version}. Moteur des ateliers de cette distribution ou de ce site · ${moteur}. Commencer par vérifier la version réellement installée avec « siac version » ou « sialors --version ».

## Accès direct sans HTML
- [Produire une application native · commandes, dépendances et limites](${base}/llms/calcul-natif.txt)
- [Galerie de 25 programmes indépendants en français](${base}/llms/panorama.txt)
- [Formation en 17 chapitres · 54 programmes et 24 règles avec leurs tests](${base}/formation.txt)
- [Référence par chapitres de 12 Kio au plus](${base}/llms/chapitres.txt)
- [Guide autonome, commandes, limites et ${index.length} sources complètes](${base}/llms-full.txt)
- [Sommaire JSON, versions, lignes et empreintes SHA-256](${base}/llms.json)
- [Grammaire des premiers programmes · ${version}](${base}/llms/grammaire.txt)
- [Référence détaillée · ${version}](${base}/llms/langage.txt)
- [Référence du moteur des ateliers · ${moteur}](${base}/langage.txt)
- [Grammaire du moteur des ateliers · ${moteur}](${base}/grammaire.txt)

## Exemples du guide à lire séparément
${index.map((entree) => `- [${entree.fichier}](${entree.url})`).join("\n")}

## Compatibilité
- RC8 et développement · programmes de base, règles, agents, workflows et files locales.
- 2.0 dev.1 · champs nommés et intégration d’une règle dans une application.
- 2.0 dev.2 · plusieurs paramètres de type, index, groupes, réductions et transformations.
- 2.0 dev.3 · unités nominales, variantes avec cas vérifiés, contraintes nombre et ordonné.
- 2.0 dev.4 · projets avec modules, fonctions génériques en argument, JSON typé et contrats de service imbriqués.
- 2.0 dev.5 · conserver un reçu, vérifier le calcul et comparer deux règles avec la commande avis.
- 2.0 dev.6 · prévoir une rupture avec ia.surveiller, confronter deux avis datés et suspendre un agent avant son outil.
- 2.0 dev.7 · traiter les jours civils et les secondes, filtrer par date et montant, essayer une migration et rapprocher les écritures.
- 2.0 dev.8 · partager un service PostgreSQL en réseau privé, retrouver un reçu et suivre une livraison incertaine.
- 2.0 dev.9 · construire certains calculs sans machine Go avec natif, produire le source avec emettre-c et garder compiler pour SIA2. [Programme de la simulation de conduite](${base}/llms/panorama/conduite.sialors).
- Dans un doute sur la cible, utiliser le socle commun. Une demande de permission ne vaut jamais un accord. Ne pas copier de jetons ou de données privées dans le code.

## Comparer deux règles sur les mêmes faits
- [Dossiers de retours en CSV](${base}/exemples/retours.csv)
- [Règle de support à quatre heures](${base}/exemples/support-avant.sialors)
- [Règle de support à deux heures](${base}/exemples/support.sialors)
- [Tickets de support en CSV](${base}/exemples/support.csv)
${moteur===version?`- [Contrôle des achats](${base}/exemples09/approbation.sialors)
- [Seuil proposé pour les achats](${base}/exemples/controle.sialors)
- [Contrat OpenAPI des retours et des reçus](${base}/exemples/retours-openapi.json)
- [Contrat OpenAPI des achats et des accords](${base}/exemples/achats-openapi.json)
- [Contrat OpenAPI des envois](${base}/exemples/envois-openapi.json)
- [Prévision et contrôle du visa](${base}/formation?projet=vigilance)
- [Premier avis enrichi](${base}/exemples/reclamation-local.sialors)
- [Second avis prudent](${base}/exemples/reclamation-second.sialors)
- [Variante élargie avec des erreurs connues](${base}/exemples/reclamation-equilibre.sialors)
- [Atelier interactif](${base}/formation?projet=avis)`:"- La version des ateliers de cette copie précède la commande avis. Utiliser les exemples du guide dans la version indiquée en tête."}

${moteur===version?`## Données et migrations
- [Service initial à enregistrer comme principal.sialors](${base}/exemples/echeances-avant.sialors)
- [Service cible à enregistrer comme principal.sialors](${base}/exemples/echeances.sialors)
- [Règle commune à placer dans les deux dossiers](${base}/exemples/garantie.sialors)
- [Contrat OpenAPI des échéances](${base}/exemples/echeances-openapi.json)
- [Atelier de reprise](${base}/formation?projet=echeances)

## Services sur deux hôtes
- [Station météo à enregistrer comme principal.sialors](${base}/exemples/station-relais.sialors)
- [Contrat du service privé et du suivi](${base}/exemples/relais-openapi.json)
- [Atelier des deux hôtes](${base}/formation?projet=relais)
- [Décider d’un dépôt](${base}/exemples/relais-depot.sialors) · [Données](${base}/exemples/relais-depot.csv)
- [Contrôler un bail](${base}/exemples/relais-reservation.sialors) · [Données](${base}/exemples/relais-reservation.csv)
- [Décider d’une livraison](${base}/exemples/relais-transmission.sialors) · [Données](${base}/exemples/relais-transmission.csv)
`:""}
## Cas pratiques du site · ${moteur}
${catalogue.split("## Exemples exécutables\n").at(-1).trim()}
`);
  ecrire("/llms.json", JSON.stringify({
    schema: 1, langage: "SiAlors", version, moteurAteliers: moteur, statut: "développement",
    encodage: "UTF-8", premiereLigne: 1, guide: "/llms-full.txt",
    sections, chapitres, formation, galerie, exemples: index, ressources: { ...annexes },
  }, null, 2) + "\n");
  annoncer(dist, base, annexes);
}
