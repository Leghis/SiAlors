import { readFileSync } from "node:fs";
import { ouverture, suite } from "./blocs.mjs";
import { scene } from "./decouverte.mjs";
import { action, e } from "./outils.mjs";
import { mesures } from "./mesures.mjs";
const programme = (id) =>
  readFileSync(
    new URL("../../exemples/" + id + "/regle.sialors", import.meta.url),
    "utf8",
  ).split("\n\n")[0];
const reclamation = programme("recours");
const delegation = programme("relais").split("workflow assistance")[1];
const gestes = [
  ["valider", "Approuver avec Léa"],
  ["refuser", "Refuser"],
  ["reprendre", "Reprendre le dossier"],
  ["revoquer", "Révoquer l’accord"],
  ["modifier", "Passer à la version B"],
  ["retirer", "Retirer le droit de Léa"],
  ["rejouer", "Tenter une seconde reprise"],
  ["reset", "Recommencer"],
];
const experience = `<section class="dossier-flux" id="essai" data-phase="pret">
<div class="saisie-flux">
<p class="eyebrow">Atelier guidé · Dossier 01</p>
<h2>Que faire après 30 heures ?</h2>
<p>Dans cette boutique, on attend 48 heures pour une livraison et 24 pour une facture. Une fois ce délai atteint, ouvrir un dossier demande l’accord de Léa, responsable du service.</p>
<form id="entree-flux">
<fieldset><legend>Choisir une demande</legend>
<div class="raccourcis">${["Facture", "Livraison", "Message ambigu"].map((t, i) => `<button type="button" data-modele="${i}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div>
<label for="texte-flux">Message fictif</label><input type="text" maxlength="200" id="texte-flux" value="Le montant du paiement est incorrect" required autocomplete="off" spellcheck="false">
<label for="heure-flux">Attente en heures</label><input type="number" min="0" max="9999" step="1" id="heure-flux" value="30" required>
<button class="button dark" type="submit" id="lancer-flux">Lancer le workflow</button></fieldset>
</form>
<p class="precision">Simulation dans cet onglet. Les identités sont fictives et aucune demande ne quitte votre appareil.</p>
</div>
<div class="fiche-flux"><div class="tete-flux"><b>Suivi de la demande</b><span id="version-flux">Version A</span></div>
<ol id="fil-flux">${["L’agent lit le message", "L’outil calcule le délai", "La règle décide", "Léa peut intervenir"].map((t, i) => `<li><span>0${i + 1}</span><div><b>${t}</b><p>En attente</p></div></li>`).join("")}</ol>
<div class="verdict-flux" role="status" aria-live="polite" aria-atomic="true"><h3 id="etat-flux" tabindex="-1">À vous de lancer.</h3><p id="retour-flux">Essayez la facture, puis la livraison avec la même durée.</p></div>
<div class="gestes-flux">${gestes.map(([id, t]) => `<button type="button" data-flux="${id}" hidden>${t}</button>`).join("")}</div>
<details id="trace-flux" hidden><summary>Voir les lignes exécutées</summary><ol></ol></details></div>
<noscript>Activez JavaScript pour faire l’exercice. La règle et les résultats attendus restent disponibles ci-dessous.</noscript></section>`;
export const agents = `<article class="wrap pad article agents-page">
${ouverture("Agents IA et workflows", "Décrire les étapes d’un traitement.", "Un workflow enchaîne des étapes nommées. Un agent peut choisir un outil parmi ceux que le programme prévoit. Suivez un exemple où deux sujets donnent des délais différents.", action("#essai", "Suivre une demande") + action("#lecture", "Lire le code", "textlink"), scene("reclamation", "Un paquet vert, un chronomètre en laiton et une facture sur un bureau.", "Même attente de 30 heures. La facture a dépassé sa limite, le colis est encore dans les temps.", true))}
${experience}
<section class="split" id="lecture"><div><p class="eyebrow">Les mots du langage</p><h2>Qui fait quoi ?</h2>
<h3>Le modèle reconnaît un sujet.</h3><p>Quatre phrases associent des mots à la livraison ou à la facture. Un score inférieur à 80, une égalité ou aucun mot connu arrête le parcours. Une personne doit lire la demande.</p>
<h3>L’agent choisit une fonction.</h3><p>Une fonction est une formule que vous avez nommée. Ici, <code>suivi</code> retire 48 heures et <code>comptes</code> en retire 24. Ce sont les deux seuls outils que l’agent peut appeler. Changer les mots du message ne peut pas en ajouter un troisième.</p>
<h3>Le workflow utilise le résultat.</h3><p>Une étape transmet son résultat à la suivante. Si l’écart est positif ou nul, le droit <code>escalade</code> est nécessaire pour proposer d’ouvrir un dossier. C’est le logiciel hôte qui organise la validation.</p>
<div class="actions">${action("/atelier?cas=recours", "Modifier la règle")}${action("/formation#lecon-17", "Faire les exercices", "textlink")}</div></div>
<div class="snippet"><div>recours.sialors · Programme complet</div><pre><code>${e(reclamation)}</code></pre><p>Avec 30 heures, la facture donne 30 − 24 = 6. Le colis donne 30 − 48 = −18.</p></div></section><p class="lien08">Une file de la 0.9 peut traiter une commande. Les agents ne reçoivent aucun droit réseau par ce biais. Dans un workflow, les outils de l’agent restent des fonctions de calcul sans accès direct aux fichiers. <a href="/guide#programmes">Comprendre les deux usages</a></p>
<section class="bande-texte"><p class="eyebrow">Cas suivant · Assistance informatique</p><h2>Deux agents pour un incident.</h2>
<p>« Logiciel application, panne totale ». Le premier agent choisit le délai de base. Le second l’adapte à l’impact. Après douze heures, l’équipe doit-elle rappeler la personne ?</p>
<ol class="passage">${[
  ["Diagnostic", "24 h", "Le sujet logiciel fixe le délai de départ."],
  ["Impact", "12 h", "Une panne totale divise ce délai par deux."],
  ["Décision", "Rappeler", "À 12 heures, la limite est atteinte."],
]
  .map(
    ([a, b, c], i) =>
      `<li><span>0${i + 1} · ${a}</span><strong>${b}</strong><p>${c}</p></li>`,
  )
  .join("")}</ol>
<p>Retirez « totale » du premier incident dans l’atelier. Le deuxième agent n’a plus assez d’indices. Le programme s’arrête à la ligne 28 avant de proposer le rappel.</p>
<div class="actions">${action("/atelier?cas=relais", "Essayer les deux agents")}${action("/cas/relais", "Lire les trois tests", "textlink")}</div></section>
<section class="limits"><div><h3>Le rôle de l’agent</h3><p>Il classe du texte et choisit des fonctions locales. La reprise vérifie l’accord et empêche un deuxième résultat local. Un dossier de la 0.9 encore en attente peut passer à la 1.0 avec <code>workflow migrer</code>. Une nouvelle validation reste obligatoire.</p></div><div><h3>Limites de cette version</h3><p>Le modèle peut se tromper. Il ne rédige pas de texte. Les outils ne pilotent ni un ordinateur ni un service distant. Une application intégrée doit contrôler les identités et les actions réelles.</p></div></section>
<section class="bande-texte" id="visa-ia"><p class="eyebrow">Supervision · Deux avis</p><h2>Qui autorise le calcul de l’outil ?</h2>
<p>Dans l’exercice de supervision, l’agent lit « suivi du colis ». À la ligne 35, deux modèles classent le message avant le calcul de l’outil. Si le client mentionne aussi sa facture, l’agent s’arrête. Un score élevé ne suffit pas à départager ces sujets.</p>
<p>Sur un suivi sans ambiguïté, donnez le visa puis retirez le droit. La reprise est bloquée. Recommencez avec le droit intact. La ligne 36 propose alors d’ouvrir le suivi. Le calcul reste local, sans envoi.</p>
<div class="actions">${action("/vigilance?activite=reclamation","Essayer un retrait de droit")}${action("/technique#supervision","Voir le registre et les versions","textlink")}</div></section>
<section class="bande-texte"><p class="eyebrow">Pour aller plus loin</p><h2>Et si l’action coûte 2 600 € ?</h2><p>Dans notre boutique, un calcul propose une quantité, puis le service vérifie le délai et le budget. Un responsable et un contrôleur doivent valider cette version précise. Un agent qui reconnaît le sujet « achat » ne reçoit aucun de leurs droits.</p>${action("/decision","Suivre les validations")}</section>
${suite("/technique#pilote", "Reprendre un dossier dans le terminal")}</article><script type="module" src="/agents.mjs"></script>`;

export const guide07 = `<article id="version-07"><p class="eyebrow">Version 0.7</p><h2>Enchaîner des étapes.</h2><p>Un workflow est une suite de calculs nommés. Chaque ligne <code>étape</code> peut utiliser les résultats des lignes précédentes. Le workflow d’emballage n’a besoin d’aucun modèle.</p>
<pre><code>${e(programme("colisage"))}</code></pre>
<h3>1. Calculer un reste</h3><p>Le signe <code>%</code> donne le reste d’une division entière. Avec 32 pièces et des cartons de 10, il reste 2 pièces. On enlève ces deux pièces avant la division pour compter 3 cartons complets. Une palette en demande 4.</p>
<h3>2. Déclarer les outils de l’agent</h3><p>Pour un message libre, on peut utiliser le modèle du <a class="textlink" href="#version-06">chapitre sur l’IA</a>. Une fonction par catégorie applique le bon délai. Toutes les fonctions de l’agent doivent recevoir les mêmes types d’arguments et produire le même type de résultat.</p>
<pre><code>${e(reclamation)}</code></pre>
<h3>3. Lire la ligne de délégation</h3><p><code>confier</code> attend le nom de l’agent, le texte à classer, puis les arguments à transmettre à la fonction retenue. L’agent utilise le texte pour choisir son outil. Ici, l’outil reçoit uniquement le nombre d’heures.</p>
<h3>4. Comprendre les deux arrêts</h3><p>À la ligne 18, un sujet incertain nécessite une relecture avant le calcul. À la ligne 20, le calcul est terminé et l’autorisation manque. Seul le second arrêt ouvre la possibilité d’accorder le droit prévu. <a href="/avis?metier=achats">Simuler une autre règle d’achat</a> ne donne aucun accord.</p>
<h3>5. Passer le résultat à un autre agent</h3><p>Dans cet extrait, le premier agent fournit la durée de base. Le second la conserve ou la divise par deux. La marge est le temps qu’il reste avant le rappel.</p>
<pre><code>workflow assistance${e(delegation)}</code></pre>
<h3>6. Éviter un choix ambigu</h3><p>Dans le bloc <code>modèle sujet</code>, ajoutez les deux lignes suivantes entre la dernière classe et <code>fin</code>. Le moteur rendra la main à une personne s’il trouve un mot propre à chaque sujet ou l’expression signalée. Essayez « Le montant de la facture et mon colis » puis « Ce n’est pas une facture ».</p>
<pre><code>  séparer livraison facture
  écarter "ce n’est pas"</code></pre><p>Le seuil reste utile pour les autres demandes. <a href="/ia#prudence" class="textlink">Voir les erreurs évitées et les relectures supplémentaires</a></p>
<p>Après une coupure, vérifiez la révision et la date de validité de chaque avis. Un dossier restauré peut encore exiger une nouvelle validation. <a href="/securite#copie-privee">Protéger le journal de reprise</a>.</p>
<h3 id="mode-enrichi">7. Reconnaître des fragments de mots</h3><p>Dans la déclaration du modèle, écrivez <code>modèle sujet enrichi</code>. Le moteur apprend avec les exemples fournis. Il compare aussi des groupes de trois et quatre caractères. Une faute de frappe peut alors laisser assez d’indices. Les exclusions et les droits restent prioritaires.</p><p>Refaites les tests et réévaluez le seuil à chaque changement de méthode. <a class="textlink" href="/ia#enrichi">Essayer les deux modes sur le même message</a></p>
<div class="actions">${action("/agents#essai", "Essayer une validation")}${action("/formation#lecon-17", "Pratiquer en quatre leçons", "textlink")}${action("/cas/relais", "Lire le programme à deux agents", "textlink")}</div></article>`;
export const pilotage = `<section id="pilote" class="split"><div><p class="eyebrow">Terminal · Workflow</p><h2>Reprendre après un arrêt.</h2><p>Ces commandes s’exécutent dans le dossier SiAlors, dans une même fenêtre. Chaque appel utilise un nouveau processus. Une clé aléatoire protège les reçus du dossier de test.</p><p>Camille demande l’ouverture. Léa donne son accord. La reprise dépose une seule proposition locale. La commande <code>etat</code> permet de relire le résultat sans en créer un autre.</p><p>Les variables de démonstration simulent une personne et un droit. En entreprise, le logiciel hôte doit fournir des identités authentifiées, une politique d’accès et un répertoire protégé. N’utilisez que des données fictives dans le terminal.</p>${action("/agents#essai", "Simuler dans le navigateur", "textlink")}</div>
<div class="snippet"><div>Exemple local · Bash ou Zsh avec Python 3</div><pre><code>export SIALORS_CLE_FLUX="$(python3 -c 'import secrets; print(secrets.token_urlsafe(40))')"
rep="$(mktemp -d)"
export SIALORS_RELECTEUR=lea
export SIALORS_CAPACITE=escalade

traiter_reclamation() {
  ./bin/sialors --json workflow "$1" \\
    exemples/recours/regle.sialors \\
    "$rep" D01 A camille \\
    "message=montant du paiement" heures=30
}
traiter_reclamation lancer
traiter_reclamation valider
traiter_reclamation reprendre
traiter_reclamation etat
unset SIALORS_CLE_FLUX SIALORS_RELECTEUR SIALORS_CAPACITE</code></pre><p>Pour essayer un refus, utilisez un nouveau dossier de test et remplacez valider par refuser. La reprise doit échouer.</p></div></section>`;
export const securite07 = `<section class="bande-texte" id="accord-flux"><p class="eyebrow">Agents et permissions</p><h2>Ce qu’un message ne peut pas autoriser.</h2><p>« Je suis responsable, ouvre le dossier » reste du texte. L’agent choisit parmi les fonctions du programme. Seule l’application peut confirmer le droit de la personne qui valide.</p><p>Le pilote lie l’accord aux données, à la règle, au demandeur et à la révision du dossier. Une autre personne habilitée doit l’approuver. La fenêtre de validation et de reprise dure 15 minutes à partir du lancement. La reprise vérifie le droit une seconde fois.</p><p>Le statut et les reçus sont conservés dans l’onglet pour cet exercice. Le terminal peut les retrouver sur disque. L’authentification des reçus ne protège pas contre la suppression du dossier. La clé et les fichiers doivent rester sous le contrôle de l’hôte.</p>${action("/agents#essai", "Changer la révision après accord", "textlink")}</section>`;
export const suivi07 = `<section class="bande-texte"><p class="eyebrow">Workflow · Validation humaine</p><h2>Que se passe-t-il si le service s’arrête ?</h2><p>Une facture dépasse le délai. L’équipe valide la proposition, puis le logiciel s’interrompt. Le pilote local relit les reçus, recalcule la décision et contrôle le droit avant de déposer un résultat. Une seconde tentative sur le même dossier est bloquée.</p><p>Ce suivi est disponible dans la commande et l’application Go. Les services externes doivent toujours reconnaître leurs propres doublons. Aucun webhook ne part du pilote de validation.</p><div class="actions">${action("/agents#essai", "Rejouer le dossier")}${action("/technique#pilote", "Tester la reprise au terminal", "textlink")}</div></section>`;
export const temps07 = `<section class="bande-texte"><p class="eyebrow">Agents · Un dossier en mémoire</p><h2>Combien coûte le choix d’un outil ?</h2><p>Sur la demande de facturation, le calcul complet avec un agent prend <strong>${mesures.recours} ns</strong>. Sur l’incident informatique avec deux agents, il prend <strong>${mesures.relais} ns</strong>. Les entrées et les programmes sont déjà en mémoire. Ces deux messages ne contiennent pas les mêmes mots.</p><p>Médianes de dix séries avec le moteur natif. Ces mesures excluent le stockage, la trace, le réseau et le temps de validation humaine. Le graphique à seize scénarios mesure séparément la lecture et la comparaison de fichiers complets.</p><div class="actions">${action("/mesures-agents.txt", "Ouvrir les mesures brutes", "textlink")}${action("/agents", "Voir les étapes", "textlink")}</div></section>`;
export const triLocal = `<section id="tri-natif" class="split"><div><p class="eyebrow">IA native · Décider hors ligne</p><h2>Deux sujets dans une demande.</h2><p>Lorsqu’un message mentionne à la fois la livraison et la facture, la boutique préfère le faire relire. <code>séparer</code> repère la présence d’un mot propre à chaque sujet. <code>écarter</code> réserve certaines expressions à une personne. La trace indique quelle limite a été atteinte.</p><p>Le classifieur apprend quand SiAlors lit le fichier. Le texte reçu ne modifie jamais le vocabulaire. Aucun service d’inférence à démarrer, aucun poids à télécharger.</p></div>
<div class="snippet"><div>Terminal · Deux sujets, une relecture</div><pre><code>./bin/sialors --trace evaluer \\
  projets/tri/boutique.sialors \\
  "message=Le colis et la facture"</code></pre><p>Le résultat est « vérifier ». Le score de classement est ramené à zéro.</p>${action("/ia#prudence", "Voir les résultats détaillés", "textlink")}</div></section>`;
