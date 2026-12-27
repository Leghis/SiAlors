import { readFileSync } from "node:fs";
import { action, e } from "./outils.mjs";
import { ouverture, suite } from "./blocs.mjs";
import { version } from "./edition.mjs";
import { scene } from "./decouverte.mjs";
import { mesures, comparables } from "./mesures.mjs";
const lire = (f) =>
  readFileSync(new URL("../../" + f, import.meta.url), "utf8");
const bilan = JSON.parse(lire("docs/mesures/ia.json"));
const source = lire("exemples/tri/regle.sialors").split("\n\n")[0];
const exemples = [
  "Mon colis est en retard",
  "Où est mon colis ?",
  "Montant du paiement",
  "colis facture",
  "Ceci ne concerne ni le paiement ni la facture",
];
function tableau(titre, entete, lignes) {
  return `<table class="releve"><caption>${titre}</caption><thead><tr>${entete.map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${lignes.map((r) => `<tr>${r.map((x, i) => (i ? `<td data-label="${entete[i]}">${x}</td>` : `<th scope="row">${x}</th>`)).join("")}</tr>`).join("")}</tbody></table>`;
}
export const progression = `<section class="bande-texte" id="feuille"><p class="eyebrow">Feuille de route</p><h2>Où en est le langage ?</h2><p>La version d’essai ${version} propose une <a href="/technique#calcul-natif">compilation native de calculs</a>, une extension locale pour Visual Studio Code et des paquets privés de test pour Mac et Linux. Le <a href="/?programme=conduite#comprendre">circuit fictif</a> permet de comparer deux trajets. Les essais humains et la revue indépendante restent à faire.</p><p>Deux hôtes peuvent partager un service PostgreSQL en environnement privé. <a href="/relais">Retrouvez le bulletin d’une station météo</a> après une coupure. Le programme conserve un reçu local. La preuve d’une livraison dépend aussi du destinataire. Retrouvez également <a href="/echeances">l’atelier de migration</a>.</p><p>La 0.6 a complété les intégrations prévues en 0.5. La 0.7 ajoute les agents et les workflows. La 0.8 introduit les programmes autonomes et leur environnement de développement. La 0.9 relie un écran, une base et des traitements en arrière-plan. La 1.0 introduit les prévisions, les achats supervisés et un compilateur écrit dans le langage.</p>
${tableau(
  "Objectifs par version",
  ["Version", "Objectif", "État"],
  [
    ["0.1", "Moteur de décision, syntaxe, tests et simulations", "Disponible"],
    [
      "0.2",
      "Enrichissement du langage et optimisation des performances",
      "Disponible",
    ],
    ["0.3", "Fonctions, collections et modules", "Disponible"],
    ["0.4", "Permissions et architecture de sécurité", "Disponible"],
    ["0.5", "Automatisation, API et connecteurs", "Complété en 0.6"],
    ["0.6", "Intelligence artificielle native", "Classement local de textes"],
    ["0.7", "Agents IA et workflows", "Outils locaux et reprise"],
    ["0.8", "Langage généraliste et outils de développement", "Premiers programmes autonomes"],
    ["0.9", "Réseau, files, API, écrans et données", "Disponible en local · audit indépendant à venir"],
    ["1.0", "Intelligence locale et compilateur SIA2", "Version candidate · audit indépendant en attente"],
    ["2.0", "Projets, types, prévisions, supervision, migrations, services partagés et calcul natif", `Version d’essai ${version}`],
  ],
)}</section>`;
const plusCourt = (langue) =>
  comparables.filter((c) => c.medianes.SiAlors < c.medianes[langue]).length;
export const couts = `<section class="bande-texte" id="lecture-comparatif"><p class="eyebrow">Lecture des temps</p><h2>Comment situer SiAlors ?</h2><p>SiAlors termine devant les témoins séquentiels dans ${plusCourt("Python")} cas sur ${comparables.length} pour Python, ${plusCourt("JavaScript")} pour JavaScript et ${plusCourt("Go")} pour Go. La répartition des lignes entre les processeurs contribue à cet écart. <a href="#duel" class="textlink">Voir le comparatif à ressources égales</a></p></section>
<section class="bande-texte" id="evolution"><p class="eyebrow">Évolution du moteur</p><h2>Où gagne-t-on du temps ?</h2><p>Le moteur peut partager le travail sur les grands lots. Il vérifie les identifiants entre les tranches et garde les résultats dans l’ordre du fichier. Les chiffres négatifs signalent une baisse du temps ou de la mémoire allouée. Les chiffres positifs signalent un coût supplémentaire.</p>
${tableau("Médianes de dix mesures par version · Apple M3", ["Opération", "0.9.0", "1.0.0", "Écart"], mesures.points)}
<p>Les deux dernières lignes comptent les octets alloués pour préparer un lot. Elles ne mesurent pas toute la mémoire du logiciel. Un Mo vaut un million d’octets.</p></section>`;
export const classifieur = `<section class="bande-texte"><p class="eyebrow">Essai guidé · Classement</p><h2>Qui doit lire ce message ?</h2><p>Un client écrit « Mon colis est en retard ». SiAlors reconnaît une livraison. Ajoutez « et la facture est incorrecte ». Avec deux sujets, la boutique demande une relecture.</p><div class="actions">${action("#enrichi","Tester une faute de frappe","textlink")}${action("#intentions","Comparer les six langues","textlink")}</div></section>
<section class="paillasse" id="essai-ia">
<div><p class="eyebrow">01 · Le message</p><h2>Faites varier les mots.</h2>
<p>Choisissez « Deux sujets », puis « Négation ». Changez de règle pour voir comment les précautions de la boutique modifient le résultat.</p>
<div class="raccourcis profils-tri" role="group" aria-label="Choisir la règle"><button type="button" data-profil="boutique" aria-pressed="true">Boutique · 0.7</button><button type="button" data-profil="initial" aria-pressed="false">Exercice de départ</button></div>
<p id="profil-tri" class="precision">24 phrases d’apprentissage et deux précautions.</p>
<label for="phrase">Votre message fictif</label>
<input id="phrase" autocomplete="off" maxlength="220" value="${exemples[0]}" spellcheck="false">
<div class="raccourcis" role="group" aria-label="Essayer un message">${exemples.map((x, i) => `<button type="button" data-phrase="${x}">${["Livraison", "Un seul indice", "Facture", "Deux sujets", "Négation"][i]}</button>`).join("")}</div>
<label for="seuil-ia">Seuil à atteindre <output for="seuil-ia" id="note-seuil">60 / 100</output></label>
<input id="seuil-ia" type="range" min="0" max="100" value="60">
<p class="precision">Le calcul reste dans cet onglet. Aucun message n’est envoyé.</p></div>
<div class="lecture-ia" role="status" aria-live="polite" aria-atomic="true">
<p class="eyebrow">02 · Le modèle</p><div class="note-modele"><span id="score">…</span><small>/ 100</small></div>
<div class="reglette" aria-hidden="true"><div></div><i></i></div>
<p id="motif-ia">Chargement du moteur local…</p>
<hr><p class="eyebrow">03 · La règle</p><strong id="service">Calcul en cours</strong>
<p id="cause"></p></div>
</section>
<noscript>Activez JavaScript pour essayer les phrases. La règle et les mesures figurent ci-dessous.</noscript>
<section class="split" id="apprentissage"><div><p class="eyebrow">Exercice de départ · 4 phrases</p><h2>Comment fait-il son choix ?</h2>
<p>Chaque ligne <code>classe</code> associe des mots à un sujet connu. Le moteur apprend à la lecture du programme. Il donne plus de poids à « colis » pour la livraison, à « paiement » pour la facture.</p>
<p>Le mot <code>classer</code> demande une catégorie. <code>score_ia(accueil, message)</code> donne la force de la préférence. Un score de 86 ne veut pas dire que 86 % des réponses sont justes.</p>
<p>En cas d’égalité ou sans mot reconnu, le score vaut zéro et la catégorie reste <code>inconnu</code>, même au seuil zéro. Dans cette règle, l’urgence ne peut jamais contourner ce contrôle.</p>
<div class="actions">${action("/atelier?cas=tri", "Modifier les exemples")}${action("/formation#lecon-15", "Apprendre pas à pas", "textlink")}</div></div>
<div class="snippet"><div>tri.sialors · Seuil initial de 80</div><pre><code>${e(source)}</code></pre><p>Les quatre phrases sont dans le programme. Les messages reçus ne changent jamais le modèle.</p></div></section>
<section class="bande-texte" id="qualite"><p class="eyebrow">Exercice de départ · 24 autres messages</p><h2>Combien de dossiers faut-il relire ?</h2><p>Nous avons écrit et étiqueté 24 phrases fictives, différentes des quatre phrases d’apprentissage. Pour chacune, nous attendons la logistique, la facturation ou une relecture. Les trois colonnes de résultats se partagent les 24 demandes.</p>
${tableau(
  "Deux seuils pour le même modèle",
  ["Seuil", "Bien orientés", "Mal orientés", "À relire"],
  bilan.map((b) => [b.seuil + " / 100", b.correct, b.erreur, b.relecture]),
)}
<p>À 80, une erreur subsiste. « Ceci ne concerne ni le paiement ni la facture » est dirigé vers la facturation. Le modèle reconnaît les mots et ignore la négation. C’est la raison pour laquelle la <a class="textlink" href="#prudence">règle de la boutique</a> peut écarter des expressions choisies à l’avance.</p>
<details class="details-ia"><summary>Examiner les 24 résultats</summary>
${tableau(
  "inconnu signifie que la règle demande une relecture",
  ["Message", "Attendu", "Seuil 60", "Seuil 80"],
  bilan[0].details.map((d, i) => [
    e(d.message),
    d.attendu,
    d.motif,
    bilan[1].details[i].motif,
  ]),
)}</details>
<div class="actions">${action("/evaluation-ia.json", "Résultats et scores en JSON", "textlink")}${action("/performances?cas=tri#comparatif", "Chronométrer le tri", "textlink")}</div></section>
<section class="bande-texte"><h2>Et pour un assistant qui rédige ?</h2><p>Le classifieur de SiAlors choisit parmi les sujets appris. La génération de texte demande un autre outil. Si un assistant rédige un brouillon, une règle peut organiser sa relecture à partir de faits fournis par la messagerie.</p></section>
<script type="module" src="/pratique.mjs"></script>`;

export const achats = `<article class="wrap pad article tp-achats">
${ouverture("Projet guidé · Deux fichiers", "Une commande à contrôler.", "Dès 2 500 €, l’atelier demande une revue. Votre mission consiste à calculer le bon total puis à réserver la proposition de revue aux personnes autorisées.", action("#travail", "Ouvrir les fichiers") + action("/cas/achats", "Comprendre le cas", "textlink"), `<figure class="bon"><figcaption>Bon de commande <b>№ 005</b></figcaption><div>Lot d’équipement<br><strong>5 × 500 €</strong></div><p>Total <b>2 500 €</b></p><small>Seuil atteint · Permission à vérifier</small></figure>`)}
<section class="paillasse" id="travail"><div>
<p class="eyebrow">01 · Les consignes</p><h2>Deux erreurs à trouver.</h2>
<p><b>1. Calculer le prix.</b> Dans <code>tarif.sialors</code>, la fonction doit multiplier la quantité par le prix unitaire. Elle additionne les deux par erreur.</p>
<p><b>2. Inclure la limite.</b> Dans <code>commande.sialors</code>, une commande de 2 500 € doit aussi déclencher le contrôle. Sans la permission <code>engagement</code>, le résultat attendu est « vérifier ».</p>
<p><b>3. Vérifier les refus.</b> Une quantité ou un prix inférieur ou égal à zéro doit produire l’erreur MONTANT. Comparez les décisions avec et sans autorisation.</p>
<details class="details-ia"><summary>Un indice pour chaque fichier</summary><p>Le signe * sert à multiplier. Le signe &gt;= signifie « supérieur ou égal à ». Une permission s’écrit après la proposition.</p></details>
<p class="precision">Pour aller plus loin, repartez de deux pages blanches. La règle commence par <code>utiliser tarif</code>. Vos modifications restent dans l’onglet.</p></div>
<div class="dossier"><p class="eyebrow">02 · Votre programme</p>
<div class="fichiers" role="group" aria-label="Fichier à modifier"><button aria-pressed="true" data-fichier="tarif">tarif.sialors</button><button aria-pressed="false" data-fichier="commande">commande.sialors</button></div>
<label class="sr-only" id="nom-source" for="source-projet">tarif.sialors</label>
<textarea id="source-projet" rows="13" spellcheck="false" maxlength="32000" autocapitalize="off" autocomplete="off" disabled></textarea>
<div class="actions"><button class="button dark" id="tester-projet" disabled>Vérifier les deux fichiers</button><button class="textlink" id="solution-projet">Voir le corrigé</button></div>
<details id="corrige-projet" class="details-ia" hidden><summary>Une solution possible</summary>${["tarif", "commande"].map((n) => `<h3>${n}.sialors</h3><pre>${e(lire("projets/achats/" + n + ".sialors"))}</pre>`).join("")}</details>
<div class="raccourcis"><button id="blanc">Pages blanches</button><button id="retablir-projet">Revenir au départ</button><button data-export="tarif">Exporter le tarif</button><button data-export="commande">Exporter la commande</button></div></div></section>
<section class="bande-texte" id="resultat-projet" tabindex="-1"><p class="eyebrow">03 · Les résultats</p><h2 id="retour-projet" role="status">Huit contrôles indépendants.</h2><p id="consigne-projet">Lancez la vérification. Le moteur compile les deux fichiers ensemble et teste aussi les exemples inclus dans votre règle.</p><ol id="controles"></ol></section>
${suite("/securite#accord", "Tester un changement après validation")}</article><script type="module" src="/pratique.mjs"></script>`;
export const flux = `<section class="split" id="connecteurs"><div><p class="eyebrow">Un exemple complet · Support client</p><h2>Trois messages, trois décisions.</h2><p>Une boutique reçoit une question de livraison, une question de facture et un message ambigu. Donnez le fichier à SiAlors. La commande <code>automatiser</code> classe les trois demandes et dépose une réponse par identifiant dans un dossier privé.</p><p>JSON Lines est un fichier texte avec une demande par ligne. Vous pouvez aussi utiliser un tableau CSV. La commande refuse les identifiants déjà utilisés.</p><div class="actions">${action("/messages.jsonl", "Lire les trois messages", "textlink")}${action("/ia#essai-ia", "Changer le texte", "textlink")}</div></div>
<div class="snippet"><div>Depuis le dossier SiAlors · Terminal</div><pre><code>mkdir -m 700 decisions
./bin/sialors automatiser \\
  exemples/tri/regle.sialors \\
  projets/controles/messages.jsonl \\
  decisions</code></pre><p>Résultats attendus</p><pre><code>demande-01   Logistique
demande-02   Facturation
demande-03   vérifier</code></pre><p>Les fichiers JSON contiennent une décision. La commande n’envoie aucun courriel.</p></div></section>
<section class="bande-texte"><h2>Et si le destinataire ne répond pas ?</h2><p>Pour recevoir les demandes une à une, lancez le service local. Un événement accepté est enregistré avant toute transmission. Un relais facultatif, appelé webhook, permet ensuite de communiquer la décision à une adresse choisie au démarrage.</p>
<p>Si le destinataire échoue, le service répond 202. Reprenez le même dépôt avec <code>./bin/sialors livrer decisions demande-01</code> après avoir configuré la destination. Le destinataire doit reconnaître la clé du message et éviter de faire deux fois la même action.</p>
<div class="actions">${action("/technique#api", "Démarrer le service local")}${action("/securite#passerelle", "Vérifier les protections", "textlink")}</div></section>`;
export const api = `<section id="api" class="split"><div><p class="eyebrow">API locale · Version 1</p><h2>Poser une question à la règle.</h2><p>Une API permet à votre logiciel de demander une réponse au moteur. Le service utilise une règle fixée au démarrage. Il écoute uniquement sur votre ordinateur et exige un jeton secret, même pour consulter son état.</p>
<p>Depuis le dossier du projet, lancez ces commandes ensemble dans un terminal. Le serveur tourne en arrière-plan. Le dernier appel renvoie « Logistique » et les étapes du calcul. Terminez avec <code>kill "$pid"</code> puis <code>unset SIALORS_JETON</code>.</p>
<p>Le site ne lance aucun serveur chez vous. Pour un premier essai, utilisez la <a href="/ia#essai-ia" class="textlink">démonstration locale du navigateur</a>.</p></div>
<div class="snippet"><div>Terminal · macOS ou Linux avec Python 3</div><pre><code>export SIALORS_JETON="$(python3 -c 'import secrets; print(secrets.token_urlsafe(40))')"
dossier="$(mktemp -d)"
./bin/sialors servir exemples/tri/regle.sialors 8787 "$dossier" &amp;
pid=$!
url=http://127.0.0.1:8787/v1

printf 'Authorization: Bearer %s\\n' "$SIALORS_JETON" | \\
  curl --noproxy '*' --retry 4 --retry-connrefused -fsS -H @- \\
  -H "Content-Type: application/json" \\
  -d '{"message":"colis en retard","urgent":"faux"}' \\
  "$url/expliquer"</code></pre></div></section>
<section class="bande-texte"><h2>Les cinq opérations.</h2>
${tableau(
  "Authorization · Bearer suivi du jeton sur chaque requête",
  ["Méthode et chemin", "Données", "Résultat"],
  [
    ["GET /v1/etat", "Aucune", "Règle et version"],
    ["POST /v1/decider", "Objet JSON", "Décision seule"],
    ["POST /v1/expliquer", "Objet JSON", "Décision et trace"],
    ["POST /v1/simuler", "Tableau text/csv", "Bilan du lot"],
    ["POST /v1/evenements", "Objet JSON avec id", "Dépôt et relais éventuel"],
  ],
)}
<p>Envoyez les champs d’entrée sous forme de chaînes de caractères, avec <code>Content-Type: application/json</code>. Les champs inattendus et les clés répétées sont refusés. Le service accepte huit traitements simultanés, 64 Kio par objet et 8 Mio par tableau CSV. Aucune permission métier n’est accordée par HTTP.</p>
<p>Le dépôt renvoie 201 après enregistrement, 202 si le relais est à reprendre, 409 pour un identifiant déjà traité. Les requêtes sans jeton valide reçoivent 401. Les refus de la règle renvoient 422. Le code 429 indique que le service est occupé.</p>
<p>Dans les sources, lancez <code>python3 projets/api/client.py</code> ou <code>node projets/api/client.mjs</code> avant d’arrêter le serveur. Ces deux exemples interrogent la même règle et affichent une décision sans l’enregistrer.</p><p>La variable <code>SIALORS_WEBHOOK</code> fixe la destination HTTPS. Réservez un second secret au destinataire avec <code>SIALORS_WEBHOOK_JETON</code>. Les redirections sont bloquées. Seules les adresses locales de test acceptent HTTP. Le destinataire doit dédupliquer la clé <code>Idempotency-Key</code>.</p>${action("/automatisation#connecteurs", "Traiter les fichiers en local", "textlink")}</section>`;
export const protections = `<section class="bande-texte" id="passerelle"><p class="eyebrow">Contrôles de la 0.6</p><h2>Deux personnes pour une commande.</h2><p>Une personne prépare la demande. Deux autres personnes habilitées la valident séparément dans l’application Go. Si le dossier change ou que l’un des deux droits est retiré, la proposition reste bloquée. Un même accord ne peut servir qu’une fois.</p><p>L’application reste responsable des identités. Le module <code>hote</code> fournit le contrôle en mémoire. Le service de règles de la 0.6 n’authentifie aucune personne et n’accorde aucune permission métier. Le jeton permet de poser une question à une règle précise.</p>
<h3>Que reçoit le connecteur ?</h3><p>Le relais transmet la décision et ses références. Le texte brut du message reste en dehors du dépôt. Choisissez des identifiants opaques et des libellés sans données privées. Protégez le dossier et le jeton, puis fixez un délai de suppression. Les fichiers locaux restent modifiables par leur propriétaire.</p>
<div class="actions">${action("/projet-achats", "Vérifier une commande")}${action("/technique#api", "Lire le contrat HTTP", "textlink")}</div></section>`;
export const chapitre = `<article id="version-06"><p class="eyebrow">Version 0.6</p><h2>Donner un sujet à un message.</h2>
<p>Une boutique trie les questions de livraison et de facture. Écrivez des phrases exemples après <code>classe</code>. Juste après ce mot vient le sujet. Les guillemets contiennent les mots à apprendre.</p>
<pre><code>${e(source)}</code></pre>
<h3>1. Le moteur apprend</h3><p>Le bloc <code>modèle</code> donne un nom au classifieur. Quand le programme est lu, le moteur compte les mots de chaque catégorie. Aucune clé d’API n’est requise.</p>
<h3>2. La règle fixe la limite</h3><p>La fonction <code>classer</code> reçoit le nom du modèle, le message et un seuil. Avec « colis », le score vaut 75. Le seuil vaut 80. Le modèle rend donc <code>inconnu</code> et le programme demande une relecture. Remplacez 80 par 60 pour observer l’autre décision.</p>
<h3>3. Comprendre une erreur</h3><p>Le score mesure une préférence. Il peut être élevé même si le modèle ignore une négation. Le calcul <code>soit note = score_ia(accueil, message)</code> donne ce nombre dans une variable. Essayez aussi une égalité et un message sans mot connu.</p>
<div class="actions">${action("/ia#essai-ia", "Changer le seuil")}${action("/atelier?cas=tri", "Exécuter les tests", "textlink")}</div>
<h3>4. Compter les jours du calendrier</h3><p>La fonction <code>jours_entre</code> soustrait le départ du retour. À dates égales, elle donne zéro. Si les dates sont inversées, elle donne un entier négatif. Ajoutez une précondition pour exclure ce cas.</p>
<pre><code>soit duree = jours_entre(depart, retour)
soit limite = ajouter_jours(depart, 5)</code></pre>
<p><code>ajouter_jours</code> renvoie une date. Cinq jours après le 27 février 2028, nous sommes le 3 mars, car février compte 29 jours cette année-là.</p>
<div class="actions">${action("/formation#lecon-13", "Essayer les dates", "textlink")}${action("/projet-achats", "Écrire un module", "textlink")}${action("/technique#api", "Utiliser l’API locale", "textlink")}</div></article>`;
