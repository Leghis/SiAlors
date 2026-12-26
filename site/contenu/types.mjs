import { readFileSync } from "node:fs";
import { e } from "./outils.mjs";

const expedition = readFileSync(
  new URL(
    "../../projets/programmes/expedition/principal.sialors",
    import.meta.url,
  ),
  "utf8",
);
export const coursTypes = [
  {
    nom: "Une masse",
    fichier: "balance",
    titre: "Peser le premier colis",
    entree: "entier",
    sortie: "entier",
    resume:
      "Un entier est un nombre sans virgule. La balance indique 400 grammes. Ajoutez les 50 grammes du carton.",
    source: `programme balance
  soit poids : entier = 400
  soit carton : entier = 50
  afficher poids + carton
fin`,
    attendu: "450",
    indice: "La somme donne la masse à expédier, en grammes.",
    correct: "poids : entier = 400",
    erreur: 'poids : entier = "400"',
    aide: "Les guillemets transforment le nombre en texte. Retirez les deux guillemets autour de 400, puis exécutez le programme.",
  },
  {
    nom: "Étiquette",
    fichier: "etiquette",
    titre: "Associer un code à un contenu",
    entree: "texte, entier",
    sortie: "Etiquette",
    resume:
      "A et B désignent deux types à préciser. Le code est un texte et le contenu un entier. Les noms des champs permettent de les écrire dans l’ordre que vous préférez.",
    source: `structure Etiquette[A, B]
  champ code : A
  champ contenu : B
fin

programme etiquette
  soit e : Etiquette(texte, entier) = Etiquette(contenu: 450, code: "A17")
  afficher e.code
  afficher e.contenu
fin`,
    attendu: "A17\n450",
    indice:
      "Le programme lit les champs code puis contenu, même si le contenu a été fourni en premier.",
    correct: "Etiquette(texte, entier)",
    erreur: "Etiquette(entier, texte)",
    aide: "A décrit le code et B le contenu. Dans le type annoncé, écrivez texte avant entier.",
  },
  {
    nom: "Une liste",
    fichier: "numeros",
    titre: "Extraire les numéros",
    entree: "liste(Colis)",
    sortie: "liste(texte)",
    resume:
      "Une liste rassemble des valeurs du même type. La fonction numero lit un colis et rend son code. series.appliquer répète cette opération dans l’ordre de la liste.",
    source: `utiliser series
structure Colis
  champ code : texte
  champ poids : entier
fin
fonction numero(c : Colis) : texte = c.code
programme numeros
  soit colis = [Colis("A17", 400), Colis("B08", 250)]
  soit codes : liste(texte) = series.appliquer(colis, numero)
  afficher codes[0]
  afficher codes[1]
fin`,
    attendu: "A17\nB08",
    indice:
      "Chaque colis devient un texte. Les positions 0 et 1 correspondent au premier et au deuxième colis.",
    correct: "codes : liste(texte)",
    erreur: "codes : liste(entier)",
    aide: "La fonction numero renvoie un texte. Remplacez liste(entier) par liste(texte) sur la ligne des codes.",
  },
  {
    nom: "Un envoi",
    fichier: "expedition",
    titre: "Préparer les envois par ville",
    entree: "3 colis",
    sortie: "2 villes",
    resume:
      "Une clé identifie une entrée dans un dictionnaire. Utilisez les numéros pour retrouver un colis et les villes pour regrouper les envois. Combien pèsent les deux colis pour Lyon ?",
    source: expedition,
    attendu: "A17 pour Lyon\nC12\n1000",
    indice:
      "Le programme retrouve A17, lit le troisième numéro et additionne 400 g et 600 g pour Lyon. Le colis de Tours reste à part.",
    correct: 'Colis("C12", "Lyon", 600)',
    erreur: 'Colis("A17", "Lyon", 600)',
    aide: "Deux colis ont le numéro A17. series.indexer refuse d’en écraser un. Rendez au troisième colis son numéro C12. Deux colis peuvent en revanche avoir la même ville.",
  },
  {
    nom: "Un tarif",
    fichier: "affranchissement",
    titre: "Facturer un poids sans confondre les unités",
    entree: "4 pesées",
    sortie: "3 réponses possibles",
    resume:
      "400 g coûtent 290 centimes. Ces deux nombres sont entiers. Grammes et Centimes indiquent ce que chacun mesure. La fonction offrir peut donner un tarif, refuser un colis trop lourd ou demander une nouvelle pesée.",
    source: readFileSync(
      new URL(
        "../../projets/programmes/affranchissement/principal.sialors",
        import.meta.url,
      ),
      "utf8",
    ),
    attendu: "290 centimes\n490 centimes\nPlus de 2 kg\nPesée à vérifier",
    indice:
      "Les deux premières pesées donnent un tarif. 2 100 g dépassent la limite. Pour 0 g, la dernière branche demande une vérification. Retirez ce cas et son retour pour voir le compilateur signaler l’oubli.",
    correct: "offrir(Grammes(grammes))",
    erreur: "offrir(Centimes(grammes))",
    aide: "La fonction offrir attend un poids. Remplacez Centimes par Grammes dans la boucle. Le tarif en centimes n’existe qu’après la pesée.",
  },
  {
    nom: "Le JSON",
    fichier: "principal",
    titre: "Transmettre un tarif",
    entree: "400 g et 0 g",
    sortie: "2 réponses",
    resume:
      "Le guichet reçoit deux colis. Le fichier port.sialors calcule le tarif de chacun. Le programme principal écrit les deux réponses dans un texte JSON, puis le relit en vérifiant les unités.",
    source: readFileSync(
      new URL(
        "../../projets/programmes/offres/principal.sialors",
        import.meta.url,
      ),
      "utf8",
    ),
    module: readFileSync(
      new URL("../../projets/programmes/offres/port.sialors", import.meta.url),
      "utf8",
    ),
    attendu: '[{"Tarif":{"port.Centimes":290}},{"AVerifier":null}]',
    indice:
      "Le premier colis coûte 290 centimes. Pour le second, AVerifier demande une nouvelle pesée. Remplacez 400 par 600 dans principal.sialors et exécutez à nouveau. Seul le premier prix change.",
    correct: "Tarif(Centimes(290))",
    erreur: "Tarif(Grammes(290))",
    aide: "Dans port.sialors, Tarif attend un prix. Remplacez Grammes par Centimes autour de 290, puis exécutez les deux fichiers ensemble.",
  },
];
for (const etape of coursTypes) {
  if ((etape.module ?? etape.source).split(etape.correct).length !== 2)
    throw Error("Exercice ambigu " + etape.nom);
}
export const atelierTypes = `<article class="wrap r2 typ">
 <div class="r2-intro"><div><p class="r2-sur">Apprendre · Les types en ${coursTypes.length} étapes</p>
 <h1>Du colis<br>au tarif<span>.</span></h1></div>
 <p>Un numéro de suivi et une masse peuvent tous les deux contenir des chiffres. <strong>Comment éviter de les additionner par erreur&nbsp;?</strong> Indiquez leur type et laissez SiAlors vérifier.</p></div>
 <div class="typ-etapes" role="group" aria-label="Choisir une étape">${coursTypes.map((c, j) => `<button type="button" data-type-step="${j}" aria-pressed="${j === 0}"><span>0${j + 1}</span> ${e(c.nom)}</button>`).join("")}</div>
 <section class="typ-objectif"><h2 id="objectif-types"></h2><p id="resume-types"></p></section>
 <div class="r2-plan"><section class="r2-code" aria-label="Modifier le programme">
 <div class="r2-tabs"><span id="fichier-types"></span>
 <div class="typ-fichiers" role="group" aria-label="Fichier à modifier" hidden>
 <button type="button" data-code-types="0" aria-pressed="true">principal.sialors</button>
 <button type="button" data-code-types="1" aria-pressed="false">port.sialors</button>
 </div><button id="provoquer" type="button">Essayer une erreur</button></div>
 <div class="r2-ed"><div class="r2-lignes" aria-hidden="true"></div><div class="r2-miroir" aria-hidden="true"></div><textarea id="code-r2" aria-label="Code SiAlors" wrap="off" spellcheck="false" autocapitalize="off" autocorrect="off" maxlength="32768">${e(coursTypes[0].source)}</textarea></div>
 <div class="r2-actions"><button id="run-r2" type="button">Exécuter</button><button id="export-r2" type="button">Télécharger le code</button><button type="button" id="reset-r2">Rétablir</button></div>
 </section>
 <section class="typ-colis" aria-label="Lecture du résultat">
 <div class="typ-repere"><span id="entree-types"></span><span aria-hidden="true">→</span><span id="sortie-types"></span></div>
 <div class="typ-bilan" aria-live="polite" aria-atomic="true">
 <p class="r2-sur" id="etat-types"></p><samp id="affichage-types"></samp><p id="explication-types"></p>
 </div>
 <button type="button" id="export-json" hidden>Télécharger le JSON</button>
 <button type="button" id="ligne-types" hidden>Voir la ligne</button>
 <div class="typ-fin"><span id="progres-types"></span><button type="button" id="suite-types">Étape suivante ↗</button></div>
 </section></div>
 <div class="typ-guide"><h2>À vous de jouer<span>.</span></h2>
 <p>Choisissez <strong>Essayer une erreur</strong> pour modifier l’exemple. Lisez le diagnostic, corrigez la ligne puis cliquez sur <strong>Exécuter</strong>. Les modifications restent dans cet onglet jusqu’à sa fermeture ou son rechargement. Rétablir remet l’exemple d’origine.</p>
 <p>Le calcul reste dans le navigateur. <span id="guide-module" hidden>À la dernière étape, téléchargez les deux fichiers dans le même dossier en sélectionnant chaque onglet.</span> Lancez le code téléchargé avec <code id="commande-types"></code> dans le dossier de téléchargement, si <code>siac</code> est disponible dans le terminal.</p></div>
</article>`;
