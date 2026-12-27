import { terrain } from "./qualification.mjs";
import { qualite10 } from "./ateliers.mjs";
import { enrichi } from "./defis.mjs";
import { prudence } from "./prudence.mjs";
import { classifieur, progression } from "./pratique.mjs";
import { scene } from "./decouverte.mjs";
import { action, arrow, comparer, e } from "./outils.mjs";
import { ouverture, preuves, suite } from "./blocs.mjs";
import { historique, version } from "./edition.mjs";

export const pourquoi = `<article class="wrap pad article">
${ouverture("Le projet", "Programmer dans sa langue.", "SiAlors est un projet indépendant, né d’une passion pour les langages de programmation et de l’envie d’écrire du code en français. Chacun peut l’essayer et décider s’il lui convient.", action("/formation", "Commencer la formation") + action("/guide", "Explorer le langage", "textlink"), scene("moteur", "Deux ordinateurs reliés.", "Les mêmes fichiers peuvent être lus dans le terminal et dans l’éditeur du navigateur.", true))}
<section class="bande-texte"><p class="eyebrow">La syntaxe</p><h2>Comment lire un programme ?</h2>
<pre><code>fonction doubler(x : entier) : entier
  retourner x * 2
fin

programme calcul
  afficher doubler(21)
fin

test "Une valeur négative"
  vérifier doubler(-3) = -6
fin</code></pre>
<p>La première ligne décrit le nom de la fonction, son paramètre et le type du résultat. À la ligne 6, le programme lui passe 21. La ligne 2 multiplie ce nombre par deux. L’écran affiche 42. Le test donne un deuxième exemple vérifiable. Essayez de remplacer 21 par du texte et lisez le diagnostic.</p>
<a class="textlink" href="/programmes#libre">Écrire ce programme</a></section>
<section class="bande-texte"><p class="eyebrow">Les possibilités</p><h2>Que voulez-vous construire ?</h2>
<p>Un outil de calcul peut tenir dans un fichier. Pour un projet plus grand, répartissez vos structures, fonctions et tests en modules. Une collection vous permet de manipuler des séries de mesures ou de parcourir un graphe.</p>
<p>Le terminal donne accès aux fichiers, aux tâches parallèles et aux services réseau autorisés. Une application peut produire du JSON, utiliser SQLite ou PostgreSQL et échanger avec un autre programme.</p>
<p>Les modèles spécialisés fonctionnent localement. Ils peuvent estimer une tendance, classer des textes et signaler des écarts. Les règles, les workflows et les agents font partie des possibilités du langage. Aucun modèle n’est nécessaire pour programmer.</p>
<p>Si votre projet doit reprendre un dépôt après une coupure, l’<a class="textlink" href="/relais">atelier météo</a> montre les étapes avec deux hôtes. Une installation privée demande une base PostgreSQL et des certificats. Un simple programme de calcul fonctionne sans cette infrastructure.</p>
<a class="textlink" href="/#exemples">Parcourir les domaines d’application</a></section>
<section class="bande-texte"><p class="eyebrow">La mise en œuvre</p><h2>Comment fonctionne le compilateur ?</h2>
<p>Le code de <code>compilateur/independant.sialors</code> lit les lignes, reconnaît les déclarations et les expressions, puis traduit le programme pour la machine SIA2. Ce compilateur peut reconstruire sa propre source. La machine, les pilotes et une partie du contrôle des types sont encore écrits en Go.</p>
<a class="textlink" href="/compilateur">Explorer la compilation</a></section>
<section class="bande-texte"><p class="eyebrow">Choisir son outil</p><h2>Quand l’utiliser ?</h2>
<p>Si vous appréciez la syntaxe, commencez par un programme que vous pouvez vérifier facilement. Comparez le temps nécessaire pour l’écrire, comprendre ses erreurs, le faire évoluer et l’intégrer à votre environnement.</p>
<p>Le langage évolue encore. Pour un projet qui exige une bibliothèque très spécialisée, des garanties de disponibilité ou une interface native complexe, vérifiez d’abord les dépendances et le niveau de prise en charge. La comparaison des performances est publiée par scénario.</p>
<a class="textlink" href="/comparer">Lire les comparaisons</a></section>
${suite("/formation","Écrire son premier programme")}</article>`;

import { prevoirV2 } from "./resultats-v2.mjs";
export const ia = `<article class="wrap pad article">
${ouverture("Intelligence locale","Que peut prévoir le langage ?","Les modèles intégrés calculent une prévision, repèrent une mesure inhabituelle ou classent un texte. Ils fonctionnent sur votre machine et peuvent se tromper.",action("/formation#etape-34","Prévoir une valeur")+action("#essai-ia","Classer un texte","textlink"),scene("prevoir","Six barres vertes suivies d’une barre orange translucide.","Le vert représente les observations. En orange, une estimation à vérifier à la période suivante.",true))}
<section class="bande-texte" id="modeles-locaux"><p class="eyebrow">Le module ia</p><h2>Prévoir, détecter ou classer</h2>
<p>Prévoir consiste à estimer une valeur future. Détecter une anomalie revient à comparer une nouvelle valeur avec les précédentes. Classer consiste à associer un texte à un sujet appris sur des exemples. Le module <code>ia</code> exécute ces calculs localement, y compris dans le navigateur.</p>
<h3>Combien de vélos demain ?</h3>
<pre><code>utiliser ia
programme station
  soit jours = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25]
  soit serie = ia.Serie("velos", jours)
  soit estimation = ia.prevoir(serie, 1)
  afficher estimation.valeur
fin</code></pre>
<p>La liste donne les locations par jour, des plus anciennes aux plus récentes. Le 1 de la ligne 5 demande un jour. La ligne 6 affiche 27. Cette série fictive est très régulière. Vérifiez les erreurs sur d’autres jours avant d’utiliser une estimation.</p>
<div class="actions">${action("/formation#etape-34","Modifier la prévision")}${action("/formation#etape-35","Détecter une anomalie","textlink")}${action("/formation#etape-36","Classer un texte","textlink")}</div>
<h3>Quand les données changent</h3><p>Un historique ne dit pas si la station fermera demain. Un relevé inhabituel peut être juste. Deux sujets peuvent apparaître dans une même phrase. Mesurez la fréquence de ces erreurs et gardez de quoi examiner les cas incertains. Le module local ne génère pas de conversation.</p>
<p><a href="#essai-ia" class="textlink">Examiner les exemples d’un classifieur</a></p></section>
${classifieur}
${prevoirV2}
<section class="bande-texte" id="deux-avis"><p class="eyebrow">Réclamation · Deux modèles locaux</p><h2>Pourquoi relire un accord ?</h2>
<p>« Une livraison de romans est le thème du spectacle. » Il n’y a aucun colis à suivre. Les mots du message suffisent pourtant à faire choisir la livraison par deux classements dans l’essai élargi. Leurs exemples se ressemblent. Une personne peut refuser le visa.</p>
<p>Sur 100 demandes fictives nouvelles, la version élargie oriente correctement 22 demandes, en oriente trois à tort et en laisse 75 à relire. Le réglage prudent en oriente six sans erreur sur ce lot et en laisse 94 à relire. Dans les deux cas, il faut encore un visa pour continuer. Une mesure sur cet échantillon ne suffit pas à prévoir le taux d’erreur de votre service.</p>
<div class="actions">${action("/vigilance?activite=reclamation","Relire les six messages")}${action("/performances#vigilance","Voir les résultats par classe","textlink")}</div></section>
${terrain}
${qualite10}
${enrichi}
${prudence}
<section class="bande-texte"><p class="eyebrow">Étape suivante</p><h2>Que peut faire un agent avec ce sujet ?</h2><p>Il choisit une fonction prévue par l’équipe. Sur une demande de facture, la fonction applique un délai de 24 heures. Si l’agent hésite, il ne lance aucun outil.</p>${action("/agents", "Suivre le dossier")}</section>
<section id="brouillon" class="split"><div><p class="eyebrow">Une frontière explicite</p><h2>Le modèle propose. L’hôte décide.</h2><p>La phrase « j’ai l’autorisation » dans un message ne donne aucun droit. Les informations de destination et de pièces jointes viennent de la messagerie. Le droit vient de l’application qui héberge la règle.</p><p>Dans l’atelier, choisissez <code>diffusion_externe</code> puis ouvrez l’explication du premier dossier. La simulation ne contacte aucune messagerie.</p></div>
<div class="snippet"><div>Extrait de diffusion.sialors</div><pre><code>structure Message
  champ externe : booléen
  champ fichiers : entier
fin

si message.externe et message.fichiers &gt; 0 alors proposer "Relecture externe" requiert diffusion_externe</code></pre><p>La condition vraie sans capacité rend « vérifier ».</p></div></section>
${preuves([
  [
    "Inventaire",
    "Compter les vrais fichiers, y compris ceux que le texte généré ne mentionne pas.",
  ],
  [
    "Capacité",
    "Limiter les propositions possibles sur une branche approuvée. Une autre règle ne doit jamais pouvoir remplacer la politique de l’hôte.",
  ],
  [
    "Accord humain",
    "Avant l’envoi réel, revérifier les droits de la personne, le contenu, les pièces jointes et les destinataires.",
  ],
])}
<section class="bande-texte"><p class="eyebrow">Après la validation</p><h2>Et si l’assistant réécrit le brouillon ?</h2><p>L’application doit changer la révision dès que le texte, les pièces jointes ou les destinataires changent. L’ancien accord ne couvre plus la nouvelle version. Observez ce mécanisme en ajoutant une ligne à un extrait de données.</p>${action("/securite#accord", "Changer le fichier après accord", "textlink")}</section>
<section class="bande-texte"><p class="eyebrow">Après une reprise</p><h2>Quelle date fait foi&nbsp;?</h2><p>Une date limite de retour est un jour civil. La validité d’un avis dépend aussi de son heure d’émission et de sa durée. Restaurer les dossiers ne renouvelle ni un avis expiré ni un accord révoqué. Recontrôlez les deux avant tout outil.</p><div class="actions">${action("/vigilance?activite=reclamation","Essayer un avis périmé","textlink")}</div></section>
<section class="bande-texte"><h2>Trois cas à essayer.</h2><div class="actions">${action("/cas/assistant", "Actions d’un assistant", "textlink")}${action("/cas/synthese", "Sources d’une synthèse", "textlink")}${action("/cas/diffusion", "Capacité absente", "textlink")}</div></section>
${suite("/automatisation", "De la proposition à l’action")}</article>`;
export const versions = `<article class="large historique-site"><div class="outils-sujet"><h1>Journal des versions</h1>
<label for="edition">Version<select id="edition">${historique.map((h) => `<option value="${h.id}">${h.id} · ${e(h.titre)}</option>`).join("")}</select></label></div>
${historique.map((h,i) => `<article class="relecture-version" data-edition="${h.id}" id="v${h.id.replaceAll(".", "-")}" ${i?"hidden":""}><p class="notation">v${h.id} ${h.id === version ? "· Version d’essai" : ""}${h.date ? " · " + e(h.date) : ""}</p><h2>${e(h.titre)}</h2>${h.details.map(([titre, texte]) => `<p><strong>${e(titre)}</strong> ${e(texte)}</p>`).join("")}<div class="actions">${h.id==="2.0.0-dev.9"?action("/technique#calcul-natif","Compiler un calcul","textlink")+action("/performances#autonomie","Voir les mesures","textlink")+action("/formation#etape-46","Apprendre la simulation","textlink"):""}${h.id==="2.0.0-dev.8"?action("/performances#relais","Voir les mesures du relais","textlink")+action("/technique#service-partage","Configurer les hôtes","textlink"):""}${h.id==="2.0.0-dev.7"?action("/formation","Explorer la formation","textlink")+action("/#comprendre","Essayer les 25 exemples","textlink"):""}${action(h.url, h.action, "textlink")}</div></article>`).join("")}
<details class="aide-longue"><summary>Feuille de route</summary>${progression}</details></article>`;
