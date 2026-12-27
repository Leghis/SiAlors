import { readFileSync } from "node:fs";
import { ouverture, preuves, suite } from "./blocs.mjs";
import { action, e, arrow } from "./outils.mjs";
import { scene } from "./decouverte.mjs";
const mesure = (n) =>
  JSON.parse(
    readFileSync(new URL("../../docs/mesures/" + n + ".json", import.meta.url)),
  );
const nombre = (n, d = 0) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: d });
const cours = {
  decision: [
    [
      "Calculer le manque",
      "La semaine devrait demander 20 lampes. Il en reste 12. Sans réserve, combien en manque-t-il ?",
      ["8 lampes", "20 lampes"],
      0,
      "Soustrayez les 12 lampes déjà disponibles aux 20 prévues. Recommencez avec 20 en stock. Le dossier doit s’arrêter.",
    ],
    [
      "Protéger le délai",
      "Pin vend la lampe 170 € et livre en neuf jours. Chêne demande 200 € et livre en trois jours. Il reste une semaine.",
      ["Retenir Pin pour le prix", "Écarter Pin pour le délai"],
      1,
      "La date de livraison est obligatoire. On compare les coûts des offres qui arrivent à temps.",
    ],
    [
      "Distinguer prévoir et décider",
      "Avec 5 lampes de réserve, le montant atteint 2 600 €. Quel contrôle supplémentaire faut-il ?",
      ["Un deuxième accord", "Un deuxième calcul du prix suffit"],
      0,
      "À partir de 2 500 €, deux personnes distinctes examinent la proposition. Un calcul supplémentaire ne donne aucun droit.",
    ],
    [
      "Reprendre en sécurité",
      "Deux personnes ont donné leur accord. Le prix change puis revient à sa valeur initiale.",
      ["Réutiliser l’ancien accord", "Soumettre le nouveau dossier"],
      1,
      "La révision a changé. Le service relit les faits, contrôle l’identité et la version des droits avant d’accepter un engagement.",
    ],
  ],
  compilateur: [
    [
      "Lire une valeur",
      "Dans « soit stock = 12 », qu’est-ce que stock ?",
      ["Le nom donné au nombre 12", "Une instruction pour afficher 12"],
      0,
      "Le nom permet de réutiliser le nombre. La ligne suivante peut écrire afficher stock.",
    ],
    [
      "Comprendre le type",
      "Remplacez 12 par « douze » entre guillemets droits. Que se passe-t-il avec 20 − stock ?",
      ["Le résultat est toujours 8", "Le compilateur signale une erreur"],
      1,
      "Le texte et l’entier ont des types différents. Le compilateur empêche la soustraction avant le démarrage du programme.",
    ],
    [
      "Suivre les priorités",
      "Écrivez afficher (7 + 4) * 3. Quelle opération sera effectuée en premier ?",
      [
        "7 + 4, avant de multiplier par 3",
        "4 × 3, avant de rajouter 7",
      ],
      0,
      "Les parenthèses font passer 7 + 4 en premier. Les instructions indiquent une addition, puis une multiplication. Vous obtenez 33.",
    ],
    [
      "Vérifier un droit",
      "Le programme déclare une lecture de stock.csv. Est-ce suffisant pour consulter un fichier sur votre appareil ?",
      [
        "Oui, la déclaration donne accès au disque",
        "Non, il faut aussi l’autorisation de l’hôte",
      ],
      1,
      "Sur Mac, fournissez explicitement le fichier avec --lire. Le navigateur n’accorde aucune lecture depuis cet exercice.",
    ],
  ],
};
function exercices(id) {
  return `<section id="pratique" data-cours="${id}" class="apprendre09 quiz-sa"><p class="eyebrow">À vous de jouer · 4 exercices</p><h2>Vérifiez votre raisonnement.</h2><p role="status" data-total>0 / 4 exercices réussis</p>${cours[id].map(([titre, question, options, bonne, explication], i) => `<article data-question="${bonne}"><div><small>0${i + 1}</small><h3>${titre}</h3><p>${question}</p></div><div><div role="group" aria-label="${e(titre)}">${options.map((o) => `<button type="button" aria-pressed="false">${e(o)}</button>`).join("")}</div><p role="status"></p><p hidden>${explication}</p></div></article>`).join("")}</section>`;
}
function champ(nom, label, valeurs) {
  return `<label>${label}<select id="${nom}10">${valeurs.map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></label>`;
}
export const decision = `<article class="wrap pad article dossier10">
${ouverture(
  "Achat supervisé · Atelier 01",
  "Combien de lampes commander ?",
  "La boutique prépare sa semaine. SiAlors estime les ventes à partir des huit dernières semaines. Vous choisissez la réserve. Le programme élimine les offres trop tardives ou trop chères et indique qui doit donner son accord.",
  action("#calcul", "Faire le calcul") +
    action("#pratique", "Passer aux exercices", "textlink"),
  `<div class="bordereau10"><div>Réassort <span>Réf. A</span></div><p>Ventes prévues <b>20</b></p><p>Stock actuel <b>− 12</b></p><p>Réserve <b>+ 0</b></p><strong>8 <small>lampes à acheter</small></strong><a href="#calcul">Changer les quantités ${arrow("down")}</a></div>`,
)}
<section class="split" id="calcul"><div><p class="eyebrow">01 · Préparer une proposition</p><h2>Et si les ventes dépassent la prévision ?</h2><p>Gardez cinq lampes de côté, puis regardez le montant. Pour tester une rupture, portez le délai de Chêne à huit jours.</p>
<div class="champs10">
${champ("stock", "Lampes en stock", [
  [12, "12 lampes"],
  [20, "20 lampes"],
  [5, "5 lampes"],
  [0, "Aucune"],
])}
${champ("reserve", "Réserve souhaitée", [
  [0, "Aucune"],
  [5, "5 lampes"],
  [10, "10 lampes"],
])}
${champ("jours", "Livraison de Chêne", [
  [3, "3 jours"],
  [7, "7 jours"],
  [8, "8 jours"],
])}
</div></div><div class="resultat10" id="achat10" role="status"><p class="eyebrow">Proposition locale</p><h3 id="verdict10">Calcul en cours…</h3><ol><li id="besoin10"></li><li>Pin propose 170 € par lampe. Ses neuf jours dépassent la limite de sept jours.</li><li id="offre10"></li></ol><b id="prix10"></b></div></section>
<p class="note09">Le navigateur exécute les fonctions <code>ventes</code>, <code>acheter</code> et <code>comparer</code> du service fourni. Aucune commande n’est envoyée. Les prix sont enregistrés en centimes.</p>
<section class="split"><div><p class="eyebrow">02 · Lire le programme</p><h2>Pourquoi deux accords ?</h2><p>Un accord suffit sous 2 500 €. À partir de ce montant, le responsable et le contrôleur doivent tous deux confirmer. Si le stock suffit, si la prévision est trop incertaine ou si aucune offre ne convient, le dossier s’arrête.</p><p>Le service lie la règle d’approbation aux accords. Un nouveau seuil exige une nouvelle demande. <a href="/avis?metier=achats">Essayer un seuil de 3 000 €</a>.</p><div class="actions">${action("/exemples09/achats.sialors", "Lire le service", "textlink")}${action("/exemples09/approbation.sialors", "Lire la règle", "textlink")}</div></div>
<pre data-titre="approbation.sialors · Extrait"><code>règle approbation
  entrée montant : entier
  si montant &gt;= 250000 alors proposer "Deux accords"
  sinon proposer "Un accord"
fin</code></pre></section>
<section class="bande-texte"><p class="eyebrow">03 · Dans le service local</p><h2>Ce qui engage la boutique.</h2>
${preuves([
  [
    "Soumettre",
    "L’acheteur prépare une demande avec un identifiant. Le service lie le montant, l’offre, le stock et la réserve à ce dossier.",
  ],
  [
    "Approuver",
    "Chaque personne doit utiliser son propre compte. L’accord concerne une version précise des faits et des droits.",
  ],
  [
    "Engager",
    "Le service recalcule dans la transaction. Un nouvel accord est nécessaire si les faits changent. Il écrit un événement local unique.",
  ],
])}
<p>Dans le dossier téléchargé, lancez <strong>Essayer les achats.command</strong>. Utilisez uniquement les comptes de démonstration. Le fournisseur ne reçoit aucun paiement.</p></section>
${exercices("decision")}${suite("/compilateur", "Comprendre le compilateur")}</article>`;
export const compilateur = `<article class="wrap pad article dossier10">
${ouverture("Le compilateur · Atelier 02", "Que devient votre code ?", "Un compilateur lit vos mots et les traduit en instructions que la machine sait exécuter. Ici, cette traduction est elle-même écrite en SiAlors. Essayez le calcul des lampes, puis provoquez une erreur.", action("#compiler", "Compiler une ligne") + action("#pratique", "Quatre exercices", "textlink"), `<aside class="traduction10"><div><small>01 · Vous écrivez</small><code><span class="sa-mot">afficher</span> (<span class="sa-nombre">7</span> + <span class="sa-nombre">4</span>) * <span class="sa-nombre">3</span></code></div><div><small>02 · La machine additionne</small><code><span class="sa-nombre">11</span> × <span class="sa-nombre">3</span></code></div><div><small>03 · L’écran montre</small><output>33</output></div></aside>`)}
<section class="bande-texte" id="compiler"><p class="eyebrow">Exécution dans cet onglet</p><h2>Transformez une ligne.</h2><p>Remplacez 12 par 15 et prévoyez le résultat avant de compiler. Ensuite, lancez l’exemple de lecture. Le diagnostic vous montre la ligne à examiner.</p>
<div class="choix09" role="group" aria-label="Exemple à compiler"><button data-code10="0" aria-pressed="true">Stock</button><button data-code10="1" aria-pressed="false">Calcul constant</button><button data-code10="2" aria-pressed="false">Lecture refusée</button><button data-code10="3" aria-pressed="false">Prévision</button></div>
<div class="plan10"><div class="source08"><div class="fichier08"><label for="essai10">essai.sialors</label></div><textarea id="essai10" rows="7" maxlength="8192" spellcheck="false" autocapitalize="off">programme lampes
  soit stock = 12
  afficher 20 - stock
fin</textarea><div class="barre08"><button id="compiler10" type="button" class="button">Compiler et exécuter ${arrow()}</button></div></div>
<div class="resultat10" aria-live="polite"><p class="eyebrow">Sortie du programme</p><h3 id="sortie10">Prêt à compiler</h3><p id="diagnostic10">Lisez la troisième ligne. Que reste-t-il après avoir soustrait le stock ?</p><details id="instructions10" hidden><summary>Voir les instructions</summary><pre data-titre="Machine SiAlors"><code></code></pre><p>Les numéros de gauche renvoient aux lignes du programme. <code>K</code> introduit une valeur, <code>B+</code> additionne deux nombres et <code>A</code> affiche le résultat. Dans <code>2:K7</code>, le premier 2 indique la longueur en octets de <code>K7</code>.</p></details></div></div></section>
<section class="split"><div><p class="eyebrow">Reconstruire le compilateur</p><h2>Qui traduit la première version ?</h2><p>Le moteur 1.0.0 a traduit une première fois le compilateur SIA2. Ce point de départ suffit maintenant pour compiler à nouveau le même fichier. Sur le Mac de test, trois générations du compilateur donnent exactement les mêmes octets.</p><p>Le socle inclut une traduction native des instructions de la grammaire officielle. Modifiez un mot du langage et la machine choisira automatiquement la nouvelle grammaire interprétée. Les droits et les types sont vérifiés dans les deux cas. <a href="/performances#sources">Comparer les temps sur un fichier complet</a>.</p>${action("/compilateur.sialors", "Lire le code du compilateur", "textlink")}</div>
<div><pre><code>./bin/siac reconstruire compilateur/independant.sialors C1
./C1 reconstruire compilateur/independant.sialors C2
cmp C1 C2</code></pre><p>Depuis le dossier extrait sur Mac, <code>cmp</code> reste silencieux si les deux fichiers sont identiques. Utilisez des noms de sortie libres.</p></div></section>
<section class="bande-texte"><p class="eyebrow">Du programme à l’application</p><h2>Que contiendra le fichier livré ?</h2>
<p>Essayez le circuit de l’accueil. La première commande vérifie le programme puis le livre avec sa machine. La seconde traduit le calcul en C et lance le compilateur du poste. Le même trajet est calculé dans les deux cas. Le dessin reste dans le navigateur.</p>
<pre><code>./bin/siac compiler exemples/panorama/conduite.sialors trajet-sia2
./bin/siac natif exemples/panorama/conduite.sialors trajet
./trajet --json</code></pre>
<p>Dans un dossier neuf, choisissez des sorties libres. Sans compilateur C, la commande <code>emettre-c</code> permet déjà de relire la traduction. <a class="textlink" href="/formation#etape-54">Exporter un calcul qui a passé ses tests</a>.</p></section>
<section class="limits"><div><h3>Ce que vous pouvez livrer</h3><p>Sur les postes testés, <code>siac compiler projets/services/boutique boutique</code> produit une application avec les instructions du service. Les données et les autorisations restent à fournir séparément.</p></div><div><h3>Ce qui reste en Go</h3><p>La machine vérifie les types et les droits, relie les modules puis exécute les instructions. Elle est fournie avec les applications SIA2 et reste nécessaire aux services. Installer le kit Go n’est pas nécessaire pour reconstruire le compilateur ou lancer le programme.</p><a class="textlink" href="/performances#duel-interne">Voir les temps de compilation</a></div></section>
${exercices("compilateur")}${suite("/services", "Créer une application")}</article>`;
const premiers = mesure("phases").cas;
const i = mesure("intelligence"),
  endurance = mesure("endurance"),
  intentions = mesure("intentions-test");
const banc = endurance.classement,
  cycles = mesure("cycles");
export const mesures10 = `<section class="bande-texte" id="local10"><p class="eyebrow">Six calculs · 10 000 décisions chacun</p><h2>Du signal inhabituel à la commande.</h2><p>Le premier lot peut payer le coût de préparation. Les lots suivants réutilisent les calculs qui dépendent uniquement de catégories connues. Après échauffement, SiAlors termine devant le témoin Go dans ${i.cas.filter(c => c.stats.SiAlors.p50 < c.stats.Go.p50).length} cas sur six.</p>
<div class="mesure08" tabindex="0" role="region" aria-label="Temps en millisecondes"><table><thead><tr><th>Tâche</th><th>SiAlors<br>1er lot</th><th>SiAlors<br>suivants</th><th>Go</th><th>JavaScript</th><th>Python</th></tr></thead><tbody>${i.cas.map((c, j) => `<tr><th scope="row">${({anomalies:"Repérer les écarts",offres:"Comparer les offres",stable:"Prévoir des ventes irrégulières",rythme:"Détecter un écart cyclique",seuils:"Consommation par profil",derive:"Consommation en hausse"})[c.id]}</th><td>${nombre(premiers.find(p=>p.Nom===c.id).Mesures.SIA2Premier.P50 / 1e6,3)} ms</td>${["SiAlors", "Go", "JavaScript", "Python"].map((n) => `<td>${nombre(c.stats[n].p50 / 1e6, 3)} ms</td>`).join("")}</tr>`).join("")}</tbody></table></div>
<p>La première colonne mesure 40 premières exécutions sur le Mac M3, compilation exclue. Les autres donnent la médiane de 100 passages après échauffement. Les quatre implémentations utilisent les mêmes entrées et chaque réponse est vérifiée hors chronomètre. Pour les profils, 53 niveaux et 31 écarts suffisent à décrire toutes les possibilités. Quand la référence augmente à chaque ligne, le moteur peut conserver les écarts et ajuster le niveau. Le cas cyclique bénéficie du même principe. La machine refait le calcul complet quand elle ne peut pas vérifier cette relation.</p>
<div class="actions">${action("/decision", "Choisir une offre", "textlink")}${action("/intelligence.json", "Examiner les mesures", "textlink")}</div></section>`;
const noms = {
  "fr-FR": "Français",
  "en-US": "Anglais",
  "es-ES": "Espagnol",
  "sw-KE": "Swahili",
  "ar-SA": "Arabe",
  "hi-IN": "Hindi",
};
const grilles = Object.fromEntries(
  Object.entries(intentions.langues).map(([nom, l]) => [
    nom,
    Object.fromEntries(
      ["apprendre", "renforcer"].map((m) => [
        m,
        Object.fromEntries(
          [0, 40, 60, 80].map((s) => {
            const { justes, erreurs, relectures } = l.modes[m][s];
            return [s, [justes, erreurs, relectures]];
          }),
        ),
      ]),
    ),
  ]),
);
const regimes = {
  alternance: "Alternance",
  rupture: "Rupture",
  stable: "Ventes stables",
  tendance: "Tendance",
};
export const qualite10 = `<section class="bande-texte" id="qualite10"><p class="eyebrow">01 · Prévoir une quantité</p><h2>Des ventes passées à la semaine suivante.</h2><p>Pour juger une prévision, on cache la semaine à venir. Le moteur compare plusieurs méthodes sur le passé. On révèle ensuite les ventes et on compte de combien d’unités il s’est trompé. La référence consiste à répéter le total de la semaine précédente.</p>
<div class="mesure08" tabindex="0" role="region" aria-label="Écarts en unités"><table><thead><tr><th>Historique simulé</th><th>Écart moyen SiAlors</th><th>Répéter la semaine</th><th>Alertes justifiées détectées</th></tr></thead><tbody>${Object.entries(
  endurance.series,
)
  .map(
    ([k, s]) =>
      `<tr><th scope="row">${regimes[k]}</th><td>${nombre(s.Erreur / s.Semaines, 2)}</td><td>${nombre(s.Reference / s.Semaines, 2)}</td><td>${nombre(s.Alertes)} / ${nombre(s.Ruptures)}</td></tr>`,
  )
  .join("")}</tbody></table></div>
<p>15 000 semaines fictives par ligne. L’écart est une moyenne de distances absolues. Sur une série alternée, on peut très bien estimer le total de la semaine tout en manquant un incident. Le détecteur d’anomalies a ses propres critères.</p><h3>Quand une semaine sur deux est différente</h3><p>Pour des ventes qui suivent un cycle connu de 14 jours, <code>ia.rythme</code> compare le lundi aux lundis de même phase. On a refait l’essai sur ${nombre(cycles.Semaines)} autres semaines simulées. À données identiques, le contrôle simple détecte ${cycles.DetectesSansCycle} incidents sur ${nombre(cycles.Incidents)}. Le contrôle cyclique en retrouve ${nombre(cycles.Detectes)}, avec ${cycles.Fausses} fausses alertes contre ${cycles.FaussesSansCycle}. Vérifiez le rythme sur vos données avant de le choisir.</p><div class="actions">${action("/endurance.json", "Erreurs de prévision", "textlink")}${action("/cycles.json", "Contrôle cyclique", "textlink")}</div></section>
<section class="bande-texte" id="intentions"><p class="eyebrow">02 · Classer un texte</p><h2>Quand faut-il passer la main ?</h2><p>Le modèle apprend avec 11 514 exemples par langue. Pour chacune des 2 974 nouvelles demandes, il choisit parmi 60 sujets. Un score inférieur au seuil déclenche une relecture. Ce score sert à trier les propositions, il ne représente pas une probabilité. Comparez un apprentissage simple à trois entraînements combinés.</p>
<div class="reglages10" data-grilles="${e(JSON.stringify(grilles))}">${champ(
  "mode",
  "Modèle local",
  [
    ["apprendre", "Apprentissage simple"],
    ["renforcer", "Trois entraînements combinés"],
  ],
)}${champ("seuil", "Seuil de relecture", [
  [60, "60 sur 100"],
  [0, "0 sur 100"],
  [40, "40 sur 100"],
  [80, "80 sur 100"],
])}</div>
<p role="status" id="resume10"></p>
<div class="mesure08" tabindex="0" role="region" aria-label="Résultats de classement"><table><thead><tr><th>Langue</th><th>Correctes</th><th>Erreurs</th><th>À relire</th></tr></thead><tbody>${Object.entries(
  intentions.langues,
)
  .map(([k, l]) => {
    const x = l.modes.apprendre[60];
    return `<tr data-langue10="${k}"><th scope="row">${noms[k]}</th><td>${nombre(x.justes)}</td><td>${nombre(x.erreurs)}</td><td>${nombre(x.relectures)}</td></tr>`;
  })
  .join("")}</tbody></table></div>
<p>Dans un essai d’endurance séparé, un cœur du Mac M3 a classé un million de messages en ${nombre(banc.tempsNs / 1e9, 2)} s en répétant les 2 974 demandes françaises. Le chiffre mesure la vitesse à chaud. La table mesure la qualité sur le jeu de test du corpus public <a class="textlink" href="https://huggingface.co/datasets/AmazonScience/massive">MASSIVE</a>.</p>
<div class="actions">${action("/intentions-test.json", "Résultats par sujet et par seuil", "textlink")}${action("#essai-ia", "Classer son premier message", "textlink")}</div></section>`;
