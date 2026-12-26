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
${ouverture("Pourquoi SiAlors", "Une règle que toute l’équipe peut relire.", "L’équipe dit « à partir de deux heures ». Le logiciel applique « plus de deux heures ». Au seuil exact, une seule demande suffit pour montrer la différence.", action("/priorite", "Faire varier le seuil") + action("/atelier?cas=support", "Tester en code", "textlink"), scene("choix","Une bille orange arrive à une bifurcation entre deux voies.", "Deux heures pile. Avec ≥ la demande passe en priorité. Avec > elle reste dans la file normale.",true))}
<section class="split"><div><p class="eyebrow">Un test partagé</p><h2>Écrivez la réponse attendue.</h2><p>Le responsable et la développeuse peuvent lire le même exemple. Si quelqu’un remplace le signe ≥ par &gt;, le test au seuil exact échoue. La comparaison montre ensuite les tickets qui changeraient de file.</p></div>
<div class="snippet"><div>La demande de Lina</div><pre><code>si attente &gt;= 2 h alors proposer "Prioritaire"

exemple "Deux heures pile"
  avec réponse = automatique, attente = 2 h
  alors proposer "Prioritaire"
fin</code></pre><p>Le client attend toujours une réponse humaine. <a href="/avis?metier=support">Comparer les six tickets</a>.</p></div></section>

<section class="split"><div><p class="eyebrow">Données incohérentes</p><h2>Le refus aussi peut être testé.</h2><p>Sur 200 pièces contrôlées, 201 sont déclarées défectueuses. La règle doit signaler une saisie impossible. Le test vérifie le code exact pour éviter de confondre ce refus avec un calcul qui échoue.</p>${action("/cas/qualite", "Vérifier le comptage", "textlink")}</div><div class="snippet"><div>Exemple de refus attendu</div><pre><code>exemple "Comptage impossible"
  avec controlees = 200, defauts = 201
  alors erreur COMPTAGE
fin</code></pre><p>Le test réussit quand la précondition COMPTAGE arrête le calcul.</p></div></section>
<section class="bande-texte"><p class="eyebrow">Un seul fichier à maintenir</p><h2>Le bouton et l’API partagent la même règle.</h2><p>Quand deux canaux vendent la même lampe, il faut vérifier le stock au même endroit. Une action SiAlors rassemble le contrôle et les écritures. Un autre logiciel peut l’appeler même si vous gardez votre interface actuelle. Pour un site entièrement sur mesure, les composants de cette édition restent limités.</p>${action("/services","Suivre une réservation")}</section>
<section class="bande-texte"><p class="eyebrow">Écrire un outil autonome</p><h2>Pourquoi séparer prix et quantités ?</h2><p>La même fonction calcule le panier dans deux projets. Un nouveau tarif se teste une fois et chaque projet choisit sa mise à jour. Le programme annonce le fichier qu’il lira.</p>${action("/programmes","Modifier les quantités")}</section>
<section class="bande-texte"><p class="eyebrow">Une règle, plusieurs outils</p><h2>Et quand une IA hésite ?</h2><p>La même phrase peut arriver par un tableau ou par une API. Avec « colis », le modèle donne 75 sur 100. Fixez le seuil à 80 pour demander une relecture dans les deux outils. Pour changer ce choix, modifiez la règle et rejouez vos exemples. Sur une réclamation sensible, deux modèles peuvent aussi se tromper ensemble. <a href="/vigilance?activite=reclamation">Comparez leurs avis avant de donner un visa</a>.</p>${action("/ia#essai-ia", "Tester cette limite", "textlink")}</section>
<section class="bande-texte"><p class="eyebrow">Choisir son outil</p><h2>Quand la règle mérite son propre fichier.</h2>${comparer}</section>
${preuves([
  [
    "Relire",
    "Les champs et leurs types indiquent quelles informations sont nécessaires.",
  ],
  [
    "Comparer",
    "Deux versions s’appliquent aux mêmes faits. Le bilan distingue les changements des décisions stables.",
  ],
  [
    "Expliquer",
    "La trace montre les conditions parcourues, le droit vérifié et la décision retenue.",
  ],
])}
<section class="bande-texte"><p class="eyebrow">Quand choisir un workflow ?</p><h2>Quand l’ordre des calculs compte.</h2><p>Un entrepôt veut charger une palette dès quatre cartons complets. Commencez par calculer les pièces restantes. Vous pouvez ensuite compter les cartons pleins, puis vérifier la limite. L’équipe peut lire et tester chaque étape, sans modèle d’IA.</p>${action("/cas/colisage", "Suivre les 32 pièces", "textlink")}</section>
${suite("/formation", "Écrire sa première règle")}</article>`;

import { prevoirV2 } from "./resultats-v2.mjs";
export const ia = `<article class="wrap pad article">
${ouverture("Intelligence locale","Que peut prévoir le langage ?","Une boutique veut savoir combien de lampes commander. Un service client doit orienter un message. Dans les deux cas, le modèle utilise des exemples passés. Vous fixez ce qu’il peut proposer et quand il doit demander de l’aide.",action("/decision","Prévoir un achat")+action("#essai-ia","Classer un texte","textlink"),scene("prevoir","Six barres vertes suivies d’une barre orange translucide.","Le vert représente les ventes observées. En orange, une estimation à vérifier la semaine suivante.",true))}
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
<section class="bande-texte"><h2>Trois cas à essayer.</h2><div class="actions">${action("/cas/assistant", "Actions d’un assistant", "textlink")}${action("/cas/synthese", "Sources d’une synthèse", "textlink")}${action("/cas/diffusion", "Capacité absente", "textlink")}</div></section>
${suite("/automatisation", "De la proposition à l’action")}</article>`;
export const versions = `<article class="large historique-site"><div class="outils-sujet"><h1>Journal des versions</h1>
<label for="edition">Version<select id="edition">${historique.map((h) => `<option value="${h.id}">${h.id} · ${e(h.titre)}</option>`).join("")}</select></label></div>
${historique.map((h,i) => `<article class="relecture-version" data-edition="${h.id}" id="v${h.id.replaceAll(".", "-")}" ${i?"hidden":""}><p class="notation">v${h.id} ${h.id === version ? "· Version d’essai" : ""}${h.date ? " · " + e(h.date) : ""}</p><h2>${e(h.titre)}</h2>${h.details.map(([titre, texte]) => `<p><strong>${e(titre)}</strong> ${e(texte)}</p>`).join("")}${action(h.url, h.action, "textlink")}</article>`).join("")}
<details class="aide-longue"><summary>Feuille de route</summary>${progression}</details></article>`;
