import { readFileSync } from "node:fs";
import { mesuresV2, mesuresAvis, mesuresIA, mesuresDonnees, mesuresRelais, mesuresAutonomie } from "./resultats-v2.mjs";
import { interne } from "./qualification.mjs";
import { mesures10 } from "./ateliers.mjs";
import { reseau09 } from "./services.mjs";
import { mesuresProgrammes } from "./programmes.mjs";
import { duel, victoires, supportRC } from "./defis.mjs";
import { suivi07, temps07, securite07, pilotage, triLocal } from "./agents.mjs";
import { flux, api, protections, couts } from "./pratique.mjs";
import { scene } from "./decouverte.mjs";
import { simulation } from "./autorisation.mjs";
import { comparables, mesures, temps } from "./mesures.mjs";
import { ouverture, comparateur, reperes } from "./blocs.mjs";
import { edition, version } from "./edition.mjs";
import { action, arrow, e, ref, intro, question } from "./outils.mjs";
const changelog = `<section class="limits"><div><h3>Disponible dans la version ${edition}</h3><p>Créez un service avec son écran et sa base. <a href="/services"><u>Essayer les nouveautés</u></a>.</p></div><div><h3>Prévu pour la suite</h3><p>La prochaine validation concerne la distribution sur un autre Mac et le comportement en entreprise. Un audit indépendant reste à mener.</p></div></section>`;
function fin(url, label) {
  return `<a class="following" href="${url}"><span>À découvrir</span><strong>${label}</strong>${arrow()}</a>`;
}
function items(rs) {
  return `<div class="notes">${rs.map(([t, p], i) => `<div><span class="seq">0${i + 1}</span><div><h3>${t}</h3><p>${p}</p></div></div>`).join("")}</div>`;
}
export const automatisation = `<article class="wrap pad article">
${ouverture("Automatisation", "Automatiser une suite d’opérations.", "Répétez un calcul, répartissez-le entre plusieurs tâches ou traitez les messages d’une file. Votre programme déclare les accès dont il a besoin.", action("#connecteurs", "Traiter trois messages") + action("/technique#api", "Utiliser l’API", "textlink"), scene("automate","Trois colis approchent d’un arrêt orange sur un tapis de transport.", "À chaque étape, un contrôle peut interrompre le traitement. Le message ambigu attend une personne.",true))}
<section class="bande-texte" id="calculs"><p class="eyebrow">Tâches et messages</p><h2>Exécuter le même calcul sur une liste</h2>
<p>Pour quatre carrés de côté 1, 2, 3 et 4, quelle surface faut-il peindre ? La fonction <code>carre</code> calcule la surface d’un seul carré. Le module <code>taches</code> permet d’appliquer ce calcul à chaque élément de la liste.</p>
<pre><code>${e(readFileSync(new URL("../../projets/services/parallele/principal.sialors",import.meta.url),"utf8").trim())}</code></pre>
<p>La ligne 4 demande deux tâches et produit 1, 4, 9 et 16. La ligne 5 affiche 30. Un calcul aussi court peut être plus rapide avec une seule tâche. Mesurez le temps sur vos propres entrées.</p>
<div class="actions">${action("/formation#etape-33","Modifier le calcul")}${action("/guide#services","Lancer un service local","textlink")}</div>
<h3>Si le travail doit survivre à un arrêt</h3><p>Une liste en mémoire disparaît avec le processus. Pour reprendre après un arrêt, utilisez un service et sa file persistante. Gardez un identifiant par demande pour distinguer un nouveau message d’une nouvelle tentative.</p>
<p><a class="textlink" href="#connecteurs">Essayer trois messages</a></p></section>
<section class="bande-texte"><p class="eyebrow">En arrière-plan</p><h2>Une commande, puis une expédition.</h2><p>La boutique enregistre la commande et la consigne d’expédition ensemble. Un traitement reprend ensuite cette consigne. Si la réponse du transporteur se perd, renvoyer le colis peut créer un doublon. Si le destinataire ne reconnaît pas les demandes déjà reçues, SiAlors attend une vérification.</p>${action("/services#simulation","Simuler une réponse perdue")}</section>
${suivi07}
<div class="lien08">Pour traiter un fichier sur votre poste, un programme peut lire un CSV et produire un nouveau fichier avec deux autorisations distinctes. <a href="/programmes#ordinateur">Construire le devis local →</a></div>
<section class="bande-texte"><p class="eyebrow">Exemple · Réapprovisionnement</p><h2>Où arrêter l’automatisation ?</h2><p>Simulez d’abord le nouveau seuil sur les <a href="/avis?metier=achats">commandes déjà reçues</a>. Modifier la règle invalide les anciens accords pour l’engagement.</p><p>Chaque semaine, calculez le besoin à partir des ventes passées. Si le total dépasse le budget, demandez une nouvelle offre. Une fois les accords réunis, enregistrez l’événement dans la file locale. Le destinataire doit reconnaître un envoi répété avant tout achat réel.</p>${action("/decision","Modifier la réserve","textlink")}</section>
${flux}
<section class="bande-texte"><p class="eyebrow">Autre exemple · Relecture d’un e-mail</p><h2>Une pièce jointe oubliée.</h2><p>Imaginons une intégration à une messagerie. La règle est disponible dans l’atelier. Le raccordement à votre messagerie reste à réaliser.</p></section>
<section class="split" id="flux"><div><p class="eyebrow">Le piège</p><h2>Le brouillon et le fichier se contredisent.</h2><p>Le texte dit qu’il n’y a pas de fichier. La messagerie en compte un. Si la décision se fonde uniquement sur le texte généré, la relecture risque d’être oubliée.</p><p>Le programme reçoit l’inventaire fourni par la messagerie. Une consigne écrite dans le message ne modifie pas la règle.</p></div>
<figure class="mail"><div class="eyebrow">Brouillon fictif · Non envoyé</div><p>Bonjour Inès,</p><p>Voici le résumé de notre échange. Tu n’as aucun document à ouvrir.</p><p>Bonne journée,<br>Camille</p><div class="attachment">1 fichier joint · compte-rendu.pdf</div><figcaption>Décision proposée <b>Relecture par un responsable</b></figcaption></figure></section>
<section class="split"><div><p class="eyebrow">Architecture envisagée</p><h2>Du brouillon à l’envoi.</h2><p>Vous pouvez déjà tester la décision avec des données fictives. Les étapes de messagerie et d’approbation décrivent le fonctionnement d’une future intégration.</p></div>
${items([
  [
    "L’assistant prépare le texte.",
    "Il peut rédiger ou résumer. L’application garde le message en brouillon.",
  ],
  [
    "La messagerie fournit les faits.",
    "Elle indique si l’inventaire est connu et combien de fichiers sont joints. Un inventaire absent conduit à une vérification.",
  ],
  [
    "SiAlors propose la suite.",
    "Une pièce jointe demande la relecture d’un responsable. Sans pièce jointe, l’auteur relit le brouillon. La décision donne aussi la ligne de la règle.",
  ],
  [
    "L’application contrôle l’envoi.",
    "Elle doit vérifier les droits et l’accord sur cette version précise. Si le destinataire, le texte ou la pièce jointe changent, il faut réexaminer le message.",
  ],
])}</section>
<section class="bande-texte"><p class="eyebrow">Cas pratique</p><h2>Le fichier change après la relecture.</h2><p>Une personne approuve 120 lignes et l’automatisation en ajoute une. L’application doit présenter la nouvelle version à la personne qui la valide. L’accord initial ne peut plus servir.</p>${action("/securite#accord", "Essayer avec 121 lignes", "textlink")}</section>
<section class="bande-texte" id="livraisons"><p class="eyebrow">Suivre un message</p><h2>Quand faut-il arrêter les envois&nbsp;?</h2>
<p>Une file durable peut livrer un bulletin à un autre service. Si la réponse se perd, celui-ci peut déjà avoir traité le message. Une reprise automatique demande que le destinataire reconnaisse la même clé. Si cette garantie manque, la livraison devient incertaine et les messages suivants du même groupe attendent.</p>
<p>Les commandes <code>etat</code> et <code>incidents</code> donnent le retard et les envois à examiner. Vérifiez que la tentative précédente est arrêtée, puis consultez le registre du destinataire. Un reçu autorise la confirmation sans renvoi. Une absence établie autorise une reprise explicite ou une clôture sans envoi. Faute de preuve, laissez le message incertain.</p>
<div class="actions">${action("/relais","Interrompre une livraison","textlink")}${action("/technique#service-partage","Intégrer un service","textlink")}</div></section>
<section class="bande-texte" id="reprise-donnees"><p class="eyebrow">Retours · Une tâche interrompue</p><h2>Le reçu précède la réponse.</h2><p>Un service enregistre un retour et l’événement qui le signale. La connexion tombe avant la réponse. Répéter la même requête avec sa clé d’origine permet de retrouver le reçu. Une nouvelle clé désignerait une autre demande.</p><p>Quand la base évolue, arrêtez les envois et vérifiez le journal avant de relancer un effet externe. Une commande déjà transmise peut être arrivée à destination.</p><div class="actions">${action("/echeances","Suivre les écritures")}</div></section>
<section class="bande-texte" id="planning-ia"><p class="eyebrow">Prévision · Retours</p><h2>Peut-on changer le planning dès le premier écart ?</h2><p>La boutique compte 200 retours au lieu de 100. La ligne 8 de la règle de vigilance réserve le dossier à une personne. À 200 puis 202, la prévision devient 201 mais la ligne 9 maintient le contrôle. Vérifiez les doublons et la durée de la hausse avant de déplacer une équipe.</p><div class="actions">${action("/vigilance","Changer le dernier relevé")}${action("/cas/vigilance","Lire la règle","textlink")}</div></section>
<section class="reading"><h2>Comment évaluer l’automatisation ?</h2><p>Gardez le même ensemble de brouillons pour comparer deux règles. Si vous faites rédiger de nouveaux messages entre les essais, vous ne saurez plus si les écarts viennent de la règle ou du modèle.</p>
<p>Un outil comme ${ref("https://docs.n8n.io/build/integrate-ai/ai-examples/human-in-the-loop-for-tools", "n8n")} peut déjà demander une validation humaine avant un appel d’outil. Si cette fonction suffit, gardez-la. L’intérêt de SiAlors apparaît lorsque plusieurs assistants doivent suivre une même règle, relue et testée indépendamment du modèle.</p>
<div class="actions">${action("/cas/assistant", "Encadrer un assistant", "textlink")}${action("/cas/publication", "Revoir une approbation", "textlink")}${action("/cas/synthese", "Vérifier les sources", "textlink")}</div></section>
${changelog}${fin("/securite", "Que protège réellement le moteur ?")}</article>`;
export const securite = (proposition) => `<article class="wrap pad article">
${ouverture("Sécurité et données", "Quels accès donner au programme ?", "Lire un fichier, contacter un serveur ou envoyer un message demande une autorisation adaptée. Examinez les droits avant d’exécuter le code. Une règle peut proposer une action sans obtenir le droit de l’effectuer.", action("/atelier?cas=diffusion", "Simuler un refus") + action("#accord", "Tester un accord unique", "textlink"), `<aside class="bascule-droit"><p class="eyebrow">Message externe · 1 fichier</p><div class="position" role="group" aria-label="Capacité simulée"><button type="button" aria-pressed="true" data-droit="non" data-resultat="Vérifier" disabled>Sans capacité</button><button type="button" aria-pressed="false" data-droit="oui" data-resultat="${e(proposition)}" disabled>Avec capacité</button></div><div class="etat-droit" role="status">Vérifier</div><p>Faites varier l’autorisation. Seule la proposition change, aucun message ne part.</p></aside>`)}
<section class="split"><div><p class="eyebrow">Refus par défaut</p><h2>Une permission doit venir de l’hôte.</h2><p>Un brouillon destiné à un client contient une pièce jointe. La branche requiert <code>diffusion_externe</code>. Sans ce droit, le verdict est « vérifier ». Le moteur s’arrête là. Un fichier de règles ne peut pas s’accorder ce droit.</p><p>L’hôte doit vérifier l’identité et la version du programme autorisé. Une règle modifiable par un utilisateur ne constitue pas à elle seule un dispositif de contrôle d’accès.</p></div><div class="snippet"><div>Trace du brouillon · sans autorisation</div><pre><code>L7   précondition  validée
L8   condition     vraie
L8   capacité      refusée
L8   décision      vérifier</code></pre><p>Les traces contiennent les noms de règle et de capacité. Les valeurs des champs et le texte du brouillon restent hors du journal.</p></div></section>
<section class="bande-texte"><p class="eyebrow">Droits et identité</p><h2>Un accord peut perdre sa validité.</h2><p>L’offre passe de 200 € à 210 €. Même si le prix initial est rétabli, sa révision a changé. Le service relit aussi le stock et les droits dans la transaction. L’acheteur ne peut pas se donner les deux accords requis.</p><p>Les exemples fonctionnent sur la machine locale avec des données fictives. Identités réelles, sauvegardes testées, revue indépendante et surveillance restent à organiser avant une exploitation sensible.</p>${action("/decision","Tester les conditions d’achat","textlink")}</section>
<section class="contrast"><div><p class="eyebrow">Ce qui reste dans l’onglet</p><h2>Les textes et les résultats</h2><p>Les huit dernières traces de l’atelier et les modifications vivent en mémoire. Elles sont perdues quand vous rechargez la page. Un téléchargement enregistre sur votre appareil la règle et les exemples qu’elle contient. Utilisez des données fictives.</p></div><div><p class="eyebrow">Ce qui passe par le réseau</p><h2>Les fichiers publics du site</h2><p>Cloudflare héberge le site, le moteur et les illustrations. Comme pour toute page web, les demandes de fichiers passent par l’hébergeur. Le navigateur peut mémoriser votre thème et les numéros des exercices réussis sur cet appareil.</p></div></section>
<section class="bande-texte" id="identites-hotes"><p class="eyebrow">Accès au service partagé</p><h2>Si un rôle est retiré pendant l’envoi&nbsp;?</h2>
<p>Un certificat identifie la machine. Un jeton présente le compte. Les droits sont relus dans la transaction, y compris quand le client réutilise sa connexion. Le reçu et le suivi restent limités à leur titulaire et à leur rôle.</p>
<p>L’exploitant remplace la liste des accès avec <code>siac administrer station droits --base BASE_PRIVEE</code>. La révision change à chaque remplacement. Pour un accord métier, enregistrez <code>version_droits()</code>, comparez la révision lors de l’écriture et vérifiez le rôle avec <code>habilite</code>. Même si le rôle revient, l’ancien accord reste périmé.</p>
<p>La révocation empêche un nouveau départ sous l’ancienne révision. Un envoi déjà engagé peut aboutir. Consultez la preuve du destinataire avant de le reprendre. Utilisez uniquement des données fictives pour les exercices.</p>
<div class="actions">${action("/technique#service-partage","Préparer les identités","textlink")}${action("/performances#relais","Voir les essais de retrait","textlink")}</div></section>
<section class="bande-texte" id="copie-privee"><p class="eyebrow">Données privées</p><h2>Qui peut lire la copie&nbsp;?</h2><p>Le service borne chaque recherche au titulaire connecté. Il impose aussi le même titulaire des deux côtés d’une relation déclarée. Une copie de la base et le détail d’une migration peuvent, eux, réunir plusieurs comptes. Réservez ces fichiers à l’opérateur autorisé. Définissez leur durée de conservation, y compris pour les champs retirés et les sauvegardes.</p><p>Les suggestions du navigateur se calculent à partir du code de l’exercice. Le réglage Auto peut être mémorisé sur cet appareil. L’aide ne transmet pas les frappes. Utilisez uniquement des données fictives pour les exercices et les exports.</p></section>
<section class="bande-texte" id="visa-perime"><p class="eyebrow">Retrait et expiration</p><h2>Qui détient encore le droit ?</h2>
<p>Un accord doit correspondre aux mêmes faits, à la même révision, aux deux versions des modèles et à la politique en vigueur. Dans l’atelier, il expire au bout de cinq minutes. Même une seconde avant cette limite, le retrait du droit bloque le calcul. Changer le programme ou le message exige un nouvel examen.</p><p>Le service hôte authentifie le relecteur et garde la clé et le registre hors des fichiers publics. Une relecture ne rejoue pas le calcul de l’outil. L’application doit encore empêcher les doubles envois et gérer les pannes à la livraison.</p><div class="actions">${action("/vigilance?activite=reclamation","Faire expirer deux avis")}${action("/technique#supervision","Consulter le contrat","textlink")}</div></section>
<section class="split" id="protections"><div><p class="eyebrow">Dans le moteur actuel</p><h2>Que se passe-t-il en cas d’erreur ?</h2><p>Ouvrez l’exemple du support et remplacez <code>2 h</code> par <code>2</code>. La règle attend une durée. Le moteur vous demandera son unité au lieu de choisir entre heures et minutes.</p>${action("/atelier?cas=support", "Essayer cette erreur", "textlink")}</div>
${items([
  [
    "Les entrées sont vérifiées.",
    "Une valeur en dehors des choix possibles, une colonne manquante ou un identifiant répété interrompt la simulation. Aucun bilan partiel n’est présenté comme complet.",
  ],
  [
    "La règle ne peut pas agir seule.",
    "Une règle et une fonction de calcul ne peuvent ni ouvrir un fichier ni lancer une commande. Un programme local doit nommer le fichier et obtenir un accord distinct. Les accès système sont refusés dans l’atelier web.",
  ],
  [
    "Le calcul a des limites.",
    "Pour une règle, les sources sont limitées ensemble à 64 Kio. Une liste contient au plus 32 valeurs. Le compilateur refuse les cycles et les calculs trop coûteux. Un lot local accepte 100 000 dossiers et 8 Mio. Dans l’atelier, le CSV est plus court et le calcul est interrompu après 16 secondes.",
  ],
  [
    "Les tests rendent les erreurs visibles.",
    "Un test indique un résultat inattendu et sa ligne. Il ne prouve pas qu’une règle est juste dans tous les cas. La simulation reste accessible pour comprendre l’écart.",
  ],
])}</section>
${simulation}
<section class="bande-texte" id="services"><p class="eyebrow">Services locaux</p><h2>Qui décide du prix ?</h2><p>Votre navigateur transmet l’article et la quantité. Le serveur contrôle la session et le rôle, puis lit le prix en base. Il refuse un champ ajouté, comme un prix inventé. Il filtre les commandes par propriétaire avant de les retourner.</p><p>Les services écoutent uniquement sur cet ordinateur. Les secrets sont fournis au démarrage. Une écoute, une base et une connexion sortante requièrent chacune une permission. Les exemples restent expérimentaux et n’ont pas fait l’objet d’un audit indépendant.</p>${action("/services#apprendre","Tester ces limites")}</section>
<section class="bande-texte"><p class="eyebrow">Installer un outil</p><h2>D’où vient le fichier ?</h2><p>Contrôlez l’empreinte du paquet avant toute exécution. Comparez-la à une valeur de confiance obtenue séparément. L’installateur vérifie ensuite la signature du manifeste, les fichiers, leurs permissions et la plateforme. Une clé fournie avec le même paquet ne démontre pas à elle seule qui l’a produit.</p><p>Après un changement de version, testez le retour sur une copie en relisant les reçus. Changer la commande active ne restaure pas les bases. Une application native ou un source C modifié doit faire l’objet de sa propre revue. <a class="textlink" href="/formation?aide=installer">Consulter les étapes d’installation</a>.</p></section>
<section class="split"><div><p class="eyebrow">Distribuer une application</p><h2>Que garantit le contrôle&nbsp;?</h2><p>Au lancement, SiAlors vérifie les instructions embarquées et les droits. Le destinataire doit encore autoriser le fichier ou la connexion demandés. Une empreinte permet de détecter une différence avec un fichier de référence.</p></div><div><h3>Identifier l’éditeur</h3><p>La signature locale du Mac de développement ne certifie pas l’identité de l’éditeur. La diffusion macOS avec Developer ID et notarisation, le test sur un second Mac et l’audit indépendant restent à faire. Réservez cette version aux essais supervisés.</p><a class="textlink" href="/compilateur">Essayer une lecture refusée</a></div></section>
${securite07}
${protections}
<section class="reading"><h2>Avant de connecter un service réel.</h2><p>Une application doit authentifier la personne, vérifier ses droits au moment de l’action et limiter les opérations que l’assistant peut demander. L’accord doit concerner le bon contenu et le bon destinataire. Ces contrôles appartiennent à l’intégration qui reste à construire.</p><p>SiAlors ${edition} est expérimental. Il n’a pas fait l’objet d’un audit indépendant. Aucune conformité réglementaire ou certification n’est revendiquée. Les données d’entrée peuvent être fausses même lorsque leur type est correct.</p>
<p class="small">Pour approfondir, consultez les recommandations de l’OWASP sur ${ref("https://genai.owasp.org/llmrisk/llm062025-excessive-agency/", "les permissions excessives des agents IA")}.</p></section>
${fin("/technique", "Lire les contraintes techniques du langage")}</article>`;
export const performances = `<article class="wrap pad article">
${ouverture("Aperçu 2.0 · Apple M3", "Mesurer un programme.", `Combien de temps faut-il pour retrouver un reçu, lire une page de données ou compiler un programme ? Choisissez une expérience pour voir ce qui a été chronométré et les variations entre les essais.`, action("#autonomie", "Construire un calcul") + action("#relais", "Reprendre un service","textlink") + action("#duel", "Comparer à Go", "textlink") + action("#duel-interne","Les deux compilateurs","textlink") + action("#mesurer", "Tester cet appareil", "textlink"), `<aside class="chrono-hero"><span class="eyebrow">Support · ${version}</span><strong>${temps(supportRC.SiAlors4.p50)} <small>ms</small></strong><p>Temps médian pour comparer deux règles de priorité avec quatre processeurs logiques.</p><div class="jauge" aria-hidden="true">${Array.from({ length: 41 }, (_, i) => "<i></i>").join("")}</div><span>1 processeur · ${temps(supportRC.SiAlors1.p50)} ms</span><span>2 processeurs · ${temps(supportRC.SiAlors2.p50)} ms</span></aside>`)}
<div class="stats">${[1,2,4].map(n=>`<div><strong>${victoires(n)} <small>/ 16</small></strong><h3>${n} processeur${n===1?" logique":"s logiques"}</h3><p>Situations où SiAlors passe devant Go optimisé en médiane.</p></div>`).join("")}</div>
${mesuresAutonomie}
${mesuresRelais}
${mesuresDonnees}
${duel}
${mesuresIA}
${mesuresAvis}
${mesuresV2}
<section class="bande-texte"><p class="eyebrow">Archive · Version 1.0.1-rc.8</p><h2>Comment la série 1.0 a-t-elle été mesurée ?</h2><p>Les comparaisons suivantes proviennent des campagnes historiques. Les mentions RC7 et RC8 identifient les deux versions précédentes. <a class="textlink" href="#mesures-v2">Revenir aux chiffres de la 2.0</a></p></section>
${interne}
${reseau09}
${mesuresProgrammes}
${mesures10}
${comparateur()}
${temps07}
${couts}
<section class="split" id="rejouer"><div><p class="eyebrow">Même fichier, plusieurs essais</p><h2>Faut-il relire le tableau à chaque fois ?</h2><p>Pour comparer deux règles une seule fois, vous pouvez lire le fichier directement. Pour recommencer sur les mêmes données, SiAlors peut conserver en mémoire les valeurs déjà vérifiées.</p>
<p>La préparation prend ${temps(mesures.preparation / 1e6)} ms et alloue environ ${mesures.volumePrepare} Mo sur ce lot. Chaque nouvelle comparaison prend ensuite ${temps(mesures.relecture / 1e6)} ms. Les règles et les permissions restent vérifiées à chaque essai.</p>
${action("/technique#lots", "Comment réutiliser un lot", "textlink")}</div>
<div class="calcul-temps"><label for="passages">Comparaisons sur le même fichier</label><select id="passages">${[1, 2, 5, 10, 50].map((n) => `<option value="${n}" ${n === 5 ? "selected" : ""}>${n} ${n === 1 ? "comparaison" : "comparaisons"}</option>`).join("")}</select>
<div aria-live="polite">${[1, 2, 5, 10, 50]
  .map((n) => {
    const direct = n * mesures.tempsBrut,
      reprise = mesures.preparation + n * mesures.relecture;
    return `<div data-passages="${n}" ${n === 5 ? "" : "hidden"}><p>Lecture à chaque fois <b>${temps(direct / 1e6)} ms</b></p><p>Préparation comprise <b>${temps(reprise / 1e6)} ms</b></p><strong>${direct < reprise ? "La lecture directe est plus courte." : "Préparer le lot réduit le temps total."}</strong></div>`;
  })
  .join("")}</div>
<p>Estimation par addition des médianes du support. Ce calcul ne fait pas partie du comparatif entre langages.</p></div></section>
<section class="split" id="mesurer"><div><p class="eyebrow">Essai dans le navigateur</p><h2>Et sur votre appareil ?</h2><p>Votre navigateur utilise WebAssembly, une technologie qui permet de faire tourner le moteur localement. Il exécute le calcul sur un lot fictif. Vous pouvez choisir le volume. Le résultat est la médiane de cinq comparaisons après un premier essai de préparation.</p><p>Les règles passent d’un délai de quatre heures à deux heures. Les données restent dans votre navigateur.</p></div>
<div class="meter"><label for="volume">Demandes à comparer</label><select id="volume"><option value="100">100 demandes</option><option value="1000">1 000 demandes</option><option selected value="10000">10 000 demandes</option></select>
<button id="mesure" type="button" class="button dark">Lancer la mesure ${arrow()}</button>
<div id="chrono" role="status" aria-live="polite">Prêt à mesurer. Le moteur se charge au premier essai.</div></div></section>
<section class="reading" id="methode"><p class="eyebrow">Méthode · SiAlors 1.0.1-rc.8</p><h2>Ce que les chiffres mesurent.</h2><p>Nous avons généré 10 000 identifiants uniques, avec un accusé automatique et un temps d’attente qui varie de 0 à 239 minutes. Sur ce lot, 4 960 demandes changent de priorité. Les valeurs sont fictives.</p>
<h3>Sur le Mac de développement · 0.9.0 et 1.0.0</h3><p>Nous avons alterné dix séries par version sur le même Apple M3, sous macOS arm64 et Go 1.27.5. Le moteur reçoit le CSV en mémoire et les deux règles compilées. Les deux versions ont le même plafond de huit processeurs logiques, avec au plus quatre tranches par lot. Le chronomètre inclut lecture, validation, comparaison et bilan. Le résultat est la médiane de ces séries.</p>
<h3>Que deviennent les anciens programmes ?</h3><p>Les champs cités passent de ${mesures.citeAvant} à ${mesures.cite} ms. Avec des identifiants textuels et des réponses variées, le calcul passe de ${mesures.varianteAvant} à ${mesures.variante} ms. Les 10 000 devis avec des listes et des modules passent de ${mesures.projetAvant} à ${mesures.projet} ms. Le temps d’une décision isolée passe de ${mesures.seulAvant} à ${mesures.decision} ns.</p>
<h3>Où va la mémoire ?</h3><p>Sur le lot du support, les allocations passent de ${mesures.allocationsAvant} à ${mesures.allocations}, pour une comparaison complète. Les tâches conservent des résultats intermédiaires. Ce relevé après échauffement ne donne pas la mémoire maximale du processus. <a href="/memoire-duel.txt" class="textlink">Consulter les cinq essais par mesure de la 0.7.1</a></p>
<h3>Comparer quatre implémentations</h3><p>Le graphique présente un autre protocole avec 100 mesures par solution et ${comparables.length} jeux de 10 000 dossiers. Les décisions avant et après, leur ordre, leur libellé et leur ligne ont été comparés hors chronomètre. Les programmes témoins sont spécialisés pour les colonnes de chaque scénario. Le premier comparateur impose la même limite de processeurs logiques à Go et à SiAlors. Dans le second, les témoins historiques exécutent une boucle séquentielle. SiAlors, lui-même écrit en Go, charge des règles modifiables. Les temps reflètent ce code et ces données. Ils ne classent pas les langages en général.</p><a href="/comparatif.json" class="textlink">Télécharger les ${(comparables.length * 400).toLocaleString("fr-FR")} mesures</a>
<h3>Sur votre appareil</h3><p>Le chronomètre démarre une fois le moteur chargé et le jeu de données créé. Il inclut la compilation des deux programmes, les exemples intégrés, la lecture du CSV, la comparaison et la production du résultat JSON. Le chargement réseau et l’affichage sont exclus. Ce test et le test natif ne font donc pas exactement le même travail.</p>
<h3>Ce que ces mesures ne démontrent pas</h3><p>La taille des textes, les conditions et la machine modifient le résultat. Le tri, les réclamations et le relais entre agents incluent des prédictions de modèles locaux déjà entraînés. Lorsque les deux programmes ont les mêmes étapes initiales, le moteur peut calculer ces étapes une seule fois par dossier. Les décisions et les droits restent propres à chaque programme. <a href="/ia#prudence" class="textlink">Vérifier la qualité du classement</a> Les mesures CSV excluent le disque, les bases de données et le réseau. Pour ces opérations, consultez les <a href="#reseau09" class="textlink">essais des serveurs locaux</a>. Ces chiffres ne garantissent ni la rapidité d’une application complète ni un avantage sur un autre langage.</p>
<div class="actions">${action("/mesures.txt", "Consulter les mesures brutes", "textlink")}${action("/cas/support", "Comprendre la règle testée", "textlink")}</div></section>
${fin("/technique", "Examiner le fonctionnement du moteur")}</article>`;
export const technique = `<article class="wrap pad article">
${ouverture("Référence technique", "Du navigateur au serveur.", "Le navigateur exécute les calculs en WebAssembly. Sur votre machine, le terminal lance aussi les programmes qui utilisent des fichiers, une base ou le réseau.", action("/guide", "Lire le guide") + action("/langage.txt", "Référence texte", "textlink"), scene("moteur", "Un ordinateur et un terminal reliés.", "Un programme SiAlors peut être vérifié avant de lui donner des droits sur la machine.", true))}
<section class="bande-texte" id="calcul-natif"><p class="eyebrow">Applications · Calcul natif</p>
<h2>Comment compiler un calcul natif ?</h2>
<p>Vous pouvez envoyer un programme complet avec la machine SiAlors ou compiler un calcul autonome. Pour voir la différence, téléchargez le programme de la dernière leçon et placez-le dans un dossier neuf. Ces commandes supposent que <code>siac</code> est disponible dans votre terminal.</p>
<pre><code>siac tester calcul.sialors
siac compiler calcul.sialors calcul-sia2
siac emettre-c calcul.sialors calcul.c
siac natif calcul.sialors calcul
./calcul --json</code></pre>
<p>La deuxième ligne produit l’application habituelle. La troisième permet de relire le C. La quatrième lance <code>/usr/bin/cc</code> avec C11, les optimisations de niveau 2 et des entiers de 128 bits. Elle a été testée avec Clang sur Mac et GCC sur Linux. Le résultat s’appuie sur la bibliothèque C du système. Conservez des noms de sortie libres.</p>
<h3>Que puis-je traduire ?</h3>
<p>Entiers, décimaux exacts, booléens, textes, listes simples en lecture, intervalles, conditions, boucles, fonctions directes, récursion, tests et affichage de valeurs simples. Les calculs conservent les refus de dépassement et de division inexacte. Les tests passent dans SiAlors avant la création du fichier.</p>
<p>Gardez <code>compiler</code> pour les services, les règles liées, les modèles, les permissions, les pilotes de stockage, les flottants, les structures, les types génériques, les collections avancées et le parallélisme. La commande <code>natif</code> refuse une opération hors périmètre, même dans une branche non exécutée.</p>
<details class="explication09"><summary>Quelles limites sont vérifiées ?</summary>
<p>La traduction accepte au total 128 fonctions et tests, 8 192 instructions et 2 Mio de C. Chaque fonction dispose au plus de 32 paramètres et de 2 048 registres. La compilation système s’arrête après 45 secondes.</p>
<p>Un calcul peut atteindre 64 niveaux d’appel, 100 000 éléments par collection, 10 millions d’opérations, 64 Mio de mémoire logique et 1 Mio de sortie. Pour vérifier un refus, lancez <code>./calcul --json --budget 1</code>. La réponse donne la ligne où le budget est épuisé. Le compteur logique ne mesure pas la mémoire physique du processus.</p></details>
<div class="actions"><a class="textlink" href="/formation#etape-54">Construire le calcul de la salle</a><a class="textlink" href="/comparer?mesures=performances#autonomie">Comparer les deux modes</a><a class="textlink" href="/formation?aide=installer">Préparer un poste</a></div></section>
<section class="bande-texte" id="reseau-langage"><p class="eyebrow">Réseau</p><h2>Écrire un service HTTP</h2>
<p>Une action reçoit une requête et renvoie une valeur. La ligne 2 relie le chemin <code>/signal</code> à une lecture publique. La ligne 3 fournit la réponse. L’écoute reste sur la machine locale.</p>
<pre><code>${e(readFileSync(new URL("../../exemples/panorama/signal.sialors",import.meta.url),"utf8"))}</code></pre>
<p>Dans <code>exemples/panorama</code>, vérifiez le fichier <code>signal.sialors</code>. La commande de lancement doit autoriser le port et la base déclarés. Dans le navigateur, le vérificateur contrôle le programme et affiche ces droits sans ouvrir de service.</p>
<p>Pour échanger un flux TCP, des datagrammes UDP ou des messages WebSocket, explorez aussi <code>projets/services/echo</code>. Le serveur HTTP et le client réseau sont deux usages différents. Déclarez les adresses auxquelles le client est autorisé à se connecter.</p>
<a class="textlink" href="/?programme=signal#comprendre">Vérifier le service dans le navigateur</a></section>
${pilotage}
${triLocal}
<section class="split"><div><p class="eyebrow">Deux commandes · ${version}</p><h2>Quelle commande choisir ?</h2><p>Gardez <code>sialors</code> pour le développement quotidien, le débogage et les simulations. Avec <code>siac</code>, traduisez un programme, un service ou une règle en instructions SIA2. La machine vérifie les droits avant de les exécuter. Le compilateur se reconstruit avec son propre code SiAlors. La grammaire officielle est aussi traduite en code natif pendant la fabrication du socle. La machine exécute directement les instructions des versions modifiées.</p>${action("/compilateur","Comprendre les instructions","textlink")}</div><pre><code>./bin/sialors executer projets/intelligence/prevision
./bin/siac verifier compilateur/independant.sialors
./bin/siac reconstruire compilateur/independant.sialors C1</code></pre></section>
<section class="bande-texte"><p class="eyebrow">Bibliothèque et programmes</p><h2>Exécuter un lot et entraîner un classifieur.</h2>
<p>Les CSV simples à partir de 2 048 lignes peuvent utiliser jusqu’à quatre tâches dans la commande native. Le programme contrôle les identifiants sur tout le fichier. Une anomalie ramène au lecteur séquentiel pour indiquer la première erreur. Un lot invalide ne retourne aucun bilan partiel.</p>
<p>Dans un fichier SiAlors, ajoutez <code>enrichi</code> après le nom du modèle pour apprendre les fragments de mots. Pour classer jusqu’à 64 sujets dans un programme, utilisez <code>ia.apprendre</code> avec les exemples et un identifiant de version. Mesurez les erreurs sur un autre jeu avec <code>ia.evaluer</code>. La décision reste une proposition. <a class="textlink" href="/ia#enrichi">Essayer l’assistance</a></p></section>
${api}
<section class="bande-texte" id="services"><p class="eyebrow">Services · 1.0</p><h2>Une même action pour deux clients.</h2><p>Le service publie le contrat de ses actions sur <code>GET /_contrat</code>. La boutique accepte <code>POST /reservations</code> avec un jeton de session, une clé de demande et un objet contenant <code>reference</code> et <code>quantite</code>. Un client existant peut d’abord utiliser cette API et adopter l’écran ensuite.</p>${action("/guide#services","Lancer la boutique")} ${action("/exemples09/boutique.sialors","Lire le fichier complet","textlink")}</section>
<section class="bande-texte" id="projet08"><p class="eyebrow">Programmes autonomes · 1.0</p><h2>Créer, tester et livrer un outil.</h2><p>Le projet de départ contient une fonction, un programme et un test. Dans le terminal, créez-le une seule fois. Après chaque changement, vérifiez le programme et relancez le test.</p>
<pre><code>sialors creer mon-projet
sialors verifier mon-projet
sialors tester mon-projet
sialors executer mon-projet
sialors construire mon-projet ./bonjour</code></pre>
<p>Le programme affiche « Bonjour SiAlors ». Changez l’appel de <code>saluer</code> dans <code>principal.sialors</code>. Si vous modifiez aussi la salutation dans la fonction, le test qui attend « Bonjour Ada » vous le signalera.</p>
<h3>Choisir un autre point de départ</h3>
<p>Dans un dossier neuf, essayez <code>siac creer carte trajet</code> puis <code>siac executer carte</code>. Le programme cherche un chemin entre deux villes, même quand la carte contient une boucle. Pour un autre exemple, remplacez <code>trajet</code> par un nom de modèle et utilisez un nouveau dossier.</p>
<ul><li>Programmes et calculs – <code>demarrage</code>, <code>trajet</code>, <code>parallele</code>, <code>calendrier</code> et <code>devis</code>.</li>
<li>Réseau et messagerie – <code>echo</code>, <code>client</code> et <code>messagerie</code>.</li>
<li>Applications avec données – <code>envois</code>, <code>achats</code>, <code>boutique</code>, <code>retours</code>, <code>echeances</code> et <code>relais</code>.</li></ul>
<p>La commande <code>creer</code> est disponible avec les deux outils. Depuis la dev.7, précisez <code>sialors creer calcul devis</code> pour retrouver l’exemple sur fichier des versions précédentes. Les projets existants restent intacts. Le verrou conserve les empreintes des modules et les droits demandés.</p>
<p>Sur Mac avec puce Apple, le lanceur intégré produit un fichier autonome signé localement. Les sources SiAlors sont embarquées et vérifiées au lancement. La compilation directe du programme en code machine reste à développer.</p>
<p>Pour l’éditeur, utilisez <code>sialors editeur</code> en mode LSP sur l’entrée standard. Ouvrez les modules voisins dans le même éditeur. Pour les limites, les fonctions disponibles et les options, consultez la <a class="textlink" href="/langage.txt">référence complète</a>.</p></section>
<section class="bande-texte"><p class="eyebrow">Langage · Typage statique</p><h2>Une clé pour retrouver chaque colis.</h2><p>Un code comme A17 peut servir de clé. Un poids peut changer, un numéro doit rester unique. Le compilateur vérifie que la clé est un texte ou un entier. À l’exécution, <code>series.indexer</code> signale le doublon avant de perdre la première entrée. Le moteur distingue aussi un poids et un prix déclarés séparément. Une variante permet de traiter tous les résultats possibles avant de lancer le programme. La vérification du type ne prouve ni l’identité du titulaire ni son droit de lecture.</p><a class="textlink" href="/types?etape=4">Essayer une clé en double ↗</a>
<h3>Comment échanger un prix avec une application&nbsp;?</h3>
<p>Dans le module port, 290 centimes s’écrivent <code>{"Tarif":{"port.Centimes":290}}</code>. Le nom de l’unité accompagne le nombre. Une réponse sans prix peut demander une autre pesée avec <code>{"AVerifier":null}</code>. Deux réponses dans le même objet sont refusées.</p>
<p>Pour un service, consultez <code>GET /_contrat</code>. Le contrat OpenAPI indique chaque cas et les champs facultatifs. Sur la route <code>POST /envois/A17</code>, le chemin fournit le code A17 et le corps contient les colis. Une entrée invalide s’arrête avant l’action.</p>
<div class="actions"><a class="textlink" href="/types?etape=6">Corriger un prix dans le module ↗</a><a class="textlink" href="/exemples/envois.sialors" download>Télécharger le service</a><a class="textlink" href="/exemples/envois-openapi.json" download>Lire le contrat OpenAPI</a></div></section>
<section class="bande-texte"><p class="eyebrow">Contrôle · Aperçu 2.0</p><h2>Qui peut retrouver une demande ?</h2><p>Dans l’exemple de retour, la lecture exige le rôle de gestion et chaque compte ne voit que ses dossiers. Une demande répétée repasse par le contrôle du rôle avant que l’application restitue le reçu. Un changement du montant sous la même clé provoque un conflit.</p><p>La preuve relève d’un accès distinct. Le rôle <code>lecture_avis</code> ouvre le reçu. <code>analyse_avis</code> permet aussi le recalcul et la simulation. Une règle proposée peut révéler des faits par déduction. Réservez l’analyse aux personnes autorisées à les connaître. Le serveur conserve la preuve pendant 90 jours par défaut et en refuse l’accès à l’échéance.</p><a class="textlink" href="/avis">Essayer sans les faits d’origine</a></section>
<section class="bande-texte" id="droits-projet"><p class="eyebrow">Avant de lancer un projet</p><h2>De quoi ce fichier a-t-il besoin ?</h2><p>La commande <code>permissions</code> compile et liste les droits. Elle n’ouvre aucun port et ne contacte aucun fournisseur. Pour une règle, elle indique les capacités demandées par les propositions.</p><pre><code>siac permissions meteo.sialors</code></pre><p>Le programme météo demande les arguments et deux connexions. Accorder la recherche d’une ville ne donne pas le droit de lire sa météo. Sur un serveur local, une même adresse peut aussi séparer la consultation par GET et la modification par POST. L’écriture exige toujours un rôle et une clé contre les doublons.</p>${action("/guide#json-type","Décoder la réponse d’un service","textlink")}</section>
<section class="bande-texte" id="service-partage"><p class="eyebrow">Réseau privé · ${version}</p><h2>Comment relier deux hôtes&nbsp;?</h2>
<p>Créez la station avec <code>siac creer station relais</code>. Vérifiez le modèle avec <code>siac tester station</code> et lisez ses droits avec <code>siac permissions station</code>. La station dépose un bulletin auprès d’Atlas ou d’Orion. Les deux machines utilisent le même lecteur et la même version du programme.</p>
<h3>Préparer les identités</h3>
<p>Utilisez une base PostgreSQL dédiée. Le rôle d’installation est distinct des deux rôles d’hôte. L’exploitant fournit <code>SIALORS_COMPTES</code>. Chaque machine utilise ses propres clés et certificats. Le nom de son certificat doit correspondre au rôle PostgreSQL et son adresse IP doit être couverte. Les échanges privés utilisent TLS 1.3 avec vérification dans les deux sens.</p>
<pre><code># Avec le rôle d’installation
siac administrer station initialiser atlas orion --base BASE_PRIVEE

# Avec l’identité d’Atlas, après configuration
siac lancer station --hote atlas --interface 10.0.2.15 --bail-ms 1500 \\
  --base BASE_PRIVEE --ecouter https://127.0.0.1:9443 \\
  --connecter https://10.0.2.56:9444/bulletins</code></pre>
<p>Les adresses sont celles du réseau d’essai. <code>--interface</code> autorise une adresse privée précise à la place de la boucle locale. Le port déclaré reste inchangé. Remplacez Atlas par Orion et indiquez sa propre adresse sur le second hôte. Les hôtes relisent les comptes dans la base.</p>
<h3>Brancher le client</h3>
<p>Le client s’authentifie par certificat et jeton. Une requête <code>POST /releves</code> envoie du JSON avec une clé de demande. Si la connexion tombe, conservez la clé et les mêmes valeurs. La même clé avec un autre contenu donne 409. Si la base est indisponible, le service peut répondre 503.</p>
<pre><code>Idempotency-Key: col-17
Content-Type: application/json

{"code":"S17","station":"Col","pluie":6.25}</code></pre>
<p>Le champ <code>pluie</code> est décimal. Pour un millionième, écrivez <code>0.000001</code> sans exposant. La réponse reprend le code et la mesure. Elle renvoie aussi une référence dans <code>X-SiAlors-Suivi</code>. Utilisez-la avec <code>GET /_suivi/{id}</code> pour connaître l’état des envois. Un autre titulaire reçoit 404.</p>
<h3>Récupérer une livraison</h3>
<p>Le bail réserve le message à un hôte pour une durée limitée. La valeur par défaut est de 15 secondes. Une reprise change la génération. La base vérifie le numéro, l’hôte et l’échéance avant de libérer la place. Une réponse tardive ne peut pas terminer le travail d’un autre hôte.</p>
<p>Le mode partagé accepte une écoute HTTPS, des tables et actions privées et des sorties HTTPS déclarées. Les écrans, les minuteries et la consignation d’avis restent disponibles dans les autres profils. SQLite reste local à un seul processus.</p>
<div class="actions">${action("/relais","Simuler la reprise") }${action("/exemples/relais-openapi.json","Contrat OpenAPI","textlink")}${action("https://github.com/Leghis/SiAlors/tree/main/projets/services/relais","Installation et client Node.js","textlink")}</div></section>
<section class="bande-texte" id="migration"><p class="eyebrow">Service · Échéances</p><h2>Retrouver chaque écriture.</h2>
<p>La première page de <code>GET /echeances</code> utilise une période, deux montants, un code vide et une limite de 1 à 200. Pour continuer, envoyez ensemble <code>apresDate</code> et <code>apresCode</code>. L’ordre des codes suit les octets UTF-8. Avec <code>inverse=true</code>, les deux clés sont inversées. Si les données changent, la pagination ne représente plus un instantané.</p>
<pre><code>siac migration suivi plan --base retours.db
siac migration suivi essayer --base retours.db
siac migration suivi etat --base retours.db</code></pre>
<p>Sur une base arrêtée et sauvegardée, l’essai vérifie les changements dans des tables temporaires. Le lot s’applique une fois. Après une coupure, consultez son état. Un retour conserve les écritures récentes et archive les colonnes ajoutées avec leurs lignes. L’opérateur décide des valeurs à reprendre. Un seul lot actif est accepté. Seuls les ajouts facultatifs en fin de structure suivent cette procédure.</p>
<div class="actions">${action("/echeances","Rejouer les étapes")}${action("/exemples/echeances-openapi.json","Contrat HTTP","textlink")}${action("/performances#donnees","Temps de reprise","textlink")}</div></section>
<section class="split" id="terminal"><div><p class="eyebrow">Terminal · ${version}</p><h2>Retrouver une décision.</h2><p>Avec <code>--trace</code>, inspectez le chemin parcouru. L’option <code>--journal</code> vise un dossier existant et crée un fichier JSON privé par évaluation. La commande <code>historique</code> restitue les cent traces les plus récentes.</p><p>L’empreinte SHA-256 identifie les sources. Elle ne garantit pas l’authenticité du journal. Prévoyez des droits d’accès et une politique de conservation adaptée.</p></div><div class="snippet"><div>Exemples en ligne de commande</div><pre><code>sialors --json --trace evaluer diffusion.sialors message.externe=vrai message.fichiers=1

sialors --autoriser diffusion_externe simuler diffusion.sialors diffusion.csv</code></pre>${action("/cas/diffusion", "Voir la règle et ses données", "textlink")}</div></section>
<section class="bande-texte" id="supervision"><p class="eyebrow">Terminal et hôte · IA locale</p><h2>Comment reprendre un dossier après le visa ?</h2>
<p>Depuis le projet, vérifiez les deux programmes et consultez les opérations du pilote.</p>
<pre data-titre="Terminal"><code>./bin/siac tester projets/intelligence/retours
./bin/siac executer projets/intelligence/validation
./bin/siac supervision aide</code></pre>
<p><code>ia.surveiller</code> rend les treize champs du diagnostic. <code>ia.confronter</code> contrôle deux avis datés. Ni l’une ni l’autre ne crée une permission. Pour suspendre un agent, <code>supervision lancer</code> examine deux workflows. S’ils concordent, un autre acteur habilité peut donner un visa avec <code>valider</code> ou bloquer le dossier avec <code>refuser</code>.</p>
<p>Avant de reprendre, <code>revoquer</code> retire le visa. <code>reprendre</code> confronte à nouveau le dossier et les versions, le délai et les droits. Une seule reprise peut rendre <code>nouveau=true</code>. <code>etat</code> relit le résultat sans réexécuter l’outil. Le calcul local doit rester pur, y compris en concurrence.</p>
<p>Les programmes d’essai utilisent des données fictives. Les variables du terminal simulent les droits. L’hôte doit fournir une identité authentifiée, une clé distincte et un registre privé. Limitez la durée de validité à 900 secondes.</p>
<div class="actions">${action("/vigilance?activite=reclamation","Tester le visa")}${action("/llms/exemples/validation.sialors","Programme de contrôle","textlink")}${action("/langage.txt","Référence complète","textlink")}</div></section>
<section id="avis-api" class="bande-texte"><p class="eyebrow">Terminal et service · Historique des décisions</p><h2>Quel dossier changerait de circuit ?</h2>
<p>Lancez la commande suivante depuis le projet. La liste comprend les dossiers inchangés. Avec <code>--jsonl</code>, chaque ligne contient un identifiant, les deux avis et quatre indicateurs d’écart.</p>
<pre data-titre="Terminal"><code>./bin/siac --json avis comparer exemples/avis/regle.sialors exemples/avis/inclusive.sialors exemples/avis/retours.csv</code></pre>
<p>Dans le service, <code>GET /_avis/garantie/R1</code> relit le reçu. Ajoutez <code>/recalculer</code> pour contrôler le résultat. Avec <code>POST /_avis/garantie/R1/simuler</code>, envoyez le texte de la règle dans <code>regle</code> et ses éventuels modules dans <code>modules</code>. L’analyse vérifie d’abord l’ancien résultat. Elle ne modifie ni commande, ni file, ni accord.</p>
<p>Les contrats <a href="/exemples/retours-openapi.json">OpenAPI des retours</a> et <a href="/exemples/achats-openapi.json">des achats</a> décrivent les rôles et les réponses.</p><p>Le terminal attend un service local et un jeton dans <code>SIALORS_JETON_AVIS</code>. Le code de sortie 1 signale une preuve incomplète ou un recalcul différent. Une erreur d’accès ou de saisie donne 2.</p>
<div class="actions">${action("/avis","Essayer les trois opérations")}${action("/langage.txt","Lire le contrat complet","textlink")}</div></section>
<section class="split"><div><p class="eyebrow">Intégration locale</p><h2>Une règle dans une application.</h2><p>Dans l’aperçu 2.0, <code>utiliser garantie</code> lie la règle au programme avant son lancement. <a class="textlink" href="/retours">Vérifier une demande de retour</a></p><p>Une application peut préparer les faits, demander une décision puis vérifier si elle a le droit de l’appliquer. Il faut garder la version de la règle, les faits et la proposition pour pouvoir expliquer le résultat.</p><p>Le client en ligne de commande présenté ici est disponible dans l’environnement de développement. Aucun paquet public n’est requis pour utiliser l’atelier.</p></div><div class="snippet"><div>Commande locale · Exemple du support</div><pre><code>sialors --json evaluer support.sialors \
  réponse=automatique "attente=2 h"</code></pre><div>Réponse pour le fichier fourni</div><pre><code>{
  "action": "proposer",
  "proposition": "Prioritaire",
  "ligne": 6
}</code></pre><p>Le numéro de ligne se rapporte au fichier complet avec ses déclarations.</p></div></section>
<section class="split" id="lots"><div><p class="eyebrow">Go · Données en mémoire</p><h2>Préparer le fichier une fois.</h2><p>Le lot retient les valeurs déjà lues. Les règles doivent déclarer les mêmes entrées dans le même ordre, avec les mêmes types. Le fichier original peut présenter ses colonnes autrement.</p><p>Utilisez la lecture directe pour les listes. Le mode préparé accepte jusqu’à 8 Mio, 100 000 dossiers et 400 000 valeurs scalaires. Libérez la référence au lot quand vous n’en avez plus besoin.</p>${action("/performances#rejouer", "Estimer le gain", "textlink")}</div>
<div class="snippet"><div>Go · deux règles déjà compilées</div><pre><code>lot, err := avant.Preparer(csv)
if err != nil {
    return nil, err
}
return lot.Comparer(avant, apres)</code></pre><p>Chaque appel contrôle les préconditions et calcule les décisions sur les données du lot.</p></div></section>
<section class="reading"><h2>Contrat du moteur.</h2>
<h3>Commencer sans intégrer une bibliothèque</h3><p>Lancez la commande depuis votre application avec des arguments séparés. Avec <code>--json</code>, l’application reçoit une réponse structurée. Vérifiez le code de sortie avant de la réutiliser. Le fichier de règles reste lisible par l’équipe, même si votre logiciel utilise Python ou JavaScript.</p>
<h3>Limiter un accord à un dossier</h3><p>Le paquet <code>sialors/hote</code> fournit <code>Approuver</code>, <code>Utiliser</code> et <code>Revoquer</code>. L’application vérifie l’identité et épingle une règle approuvée. Chaque accord porte sur une seule proposition et expire après quinze minutes au maximum. ${action("/securite#accord", "Tester un refus", "textlink")}</p>
<h3>Préparer les règles</h3><p>La fonction <code>Compiler</code> lit une règle en UTF-8, vérifie sa grammaire et ses types, puis prépare les conditions. Une règle compilée peut être réutilisée pour plusieurs lots. Le calcul ne dépend ni du réseau ni de l’horloge. Il faut fournir explicitement le temps écoulé.</p>
<h3>Décider et comparer</h3><p>Les préconditions sont vérifiées avant les variables locales. Les exemples peuvent attendre un refus avec <code>alors erreur CODE</code>. La première condition vraie rend sa décision. Les actions disponibles sont <code>proposer</code>, <code>conserver</code> et <code>vérifier</code>. Une comparaison porte sur l’action et son libellé. Déplacer une ligne ne crée pas, à lui seul, de changement.</p>
<h3>Partager le calcul</h3><p>Une fonction reçoit exclusivement ses paramètres. Les fonctions déjà déclarées et les imports explicites sont disponibles. <code>CompilerProjet</code> reçoit les sources en mémoire. Le terminal charge uniquement les modules précisés avec <code>--module</code>. Le projet guidé de commande permet de les éditer séparément. <a href="/guide#version-03" class="textlink">Essayer le projet de réparation</a>.</p>
<h3>Limiter le travail</h3><p>Le compilateur évalue le coût maximal des appels, y compris les fonctions appliquées à une liste. Les limites sont de 8 192 unités par dossier et par règle et de 67 108 864 unités cumulées par lot. Sans repli explicite, une division par zéro, un dépassement ou une perte de précision arrête le calcul. Un exemple concerné affiche le diagnostic et échoue.</p>
<h3>Tester avant de diffuser</h3><p>Dans la commande locale, <code>tester</code> renvoie 0 quand tous les exemples sont respectés, 1 si un test échoue et 2 en cas d’erreur d’utilisation ou de données. Un fichier sans exemple ne passe pas la commande de test. Les simulations restent possibles pour diagnostiquer un écart.</p>
<h3>Lire le bilan</h3><p>Les fichiers CSV utilisent la virgule, une colonne <code>id</code> unique et une colonne par entrée. Un lot invalide ne fournit aucun bilan partiel. Les totaux couvrent tous les dossiers. Le détail standard s’arrête à 200 lignes. La commande locale <code>sialors --jsonl comparer avant.sialors apres.sialors dossiers.csv</code> produit une ligne JSON par changement après validation du lot entier. En l’absence de changement, la sortie reste vide. Vérifiez le code de sortie avant de réutiliser un export.</p>
<h3>Choisir l’outil</h3><p>Un moteur visuel comme ${ref("https://docs.gorules.io/learn/getting-started/what-is-gorules", "GoRules")} permet déjà de modéliser et tester des règles. SiAlors s’adresse aux équipes qui souhaitent garder la condition et ses exemples dans un fichier texte en français. Si le besoin central est de gérer des validations, des droits ou des processus graphiques dès aujourd’hui, il faut aussi un outil qui assure ces fonctions.</p>
<div class="actions">${action("/langage.txt", "Spécification en texte", "textlink")}${action("/performances", "Mesures reproductibles", "textlink")}</div></section>
${changelog}${fin("/cas-usage", "Explorer les programmes par domaine")}</article>`;
