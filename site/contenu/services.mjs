import { readFileSync } from "node:fs";
import { action, e } from "./outils.mjs";
const lire = (s) =>
  readFileSync(new URL("../../" + s, import.meta.url), "utf8");
export const sources09 = Object.fromEntries(
  ["achats","boutique", "messagerie", "client", "echo", "parallele"].map((n) => [
    n,
    lire("projets/services/" + n + "/principal.sialors"),
  ]),
);
const mesures = JSON.parse(lire("docs/mesures/services.json"));
const avant = JSON.parse(lire("docs/mesures/services-avant.json"));
const repos = JSON.parse(lire("docs/mesures/repos.json"));
const neuf = (n, d = 0) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: d });
function mediane(records, nom) {
  const t = records.map((v) => v[nom]).sort((a, b) => a - b);
  if (
    t.length !== 4 ||
    t.some((v) => !Number.isFinite(v) || v <= 0) ||
    records.some((r) => r.verifies !== 10000)
  )
    throw Error("Relevé réseau incomplet");
  return (t[1] + t[2]) / 2;
}
const debit = (m) => mediane(m.cas.file.SiAlors, "debit");
const labels = {
  SiAlors: "SiAlors",
  Go: "Go",
  GoLots: "Go par lots",
  Python: "Python",
  JavaScript: "JavaScript",
};
function tableau(mode) {
  const donnees = mesures.cas[mode];
  const maximum = Math.max(
    ...Object.values(donnees).map((t) => mediane(t, "debit")),
  );
  return `<div class="mesures09" data-reseau-panel="${mode}" ${mode === "file" ? "hidden" : ""}>
 <div class="entete09" aria-hidden="true"><span>Serveur</span><span>Réponses / s</span><span>Délai P95</span><span>Mémoire</span></div>
 ${Object.entries(donnees)
   .map(
     ([
       n,
       t,
     ]) => `<div class="score09" data-langage="${n}"><strong>${labels[n]}</strong>
 <span><meter min="0" max="${maximum}" value="${mediane(t, "debit")}" aria-label="Réponses par seconde"></meter><b>${neuf(mediane(t, "debit"))}</b></span>
 <span><small>P95</small>${neuf(mediane(t, "p95Ns") / 1000000, 3)} ms</span><span><small>Mémoire</small>${neuf(mediane(t, "rssObserveKio") / 1024, 1)} Mio</span></div>`,
   )
   .join("")}
 <p>${mode === "echo" ? "Le serveur lit 64 octets et répond immédiatement. Comparez les réponses par seconde et le délai des requêtes les plus lentes." : "Chaque réponse attend l’écriture durable dans SQLite. Go par lots regroupe plusieurs écritures, comme SiAlors. Les autres témoins valident une ligne à la fois. Pour ce texte simple, SiAlors écrit le résultat dans la même transaction."}</p></div>`;
}
export const reseau09 = `<section class="bande-texte" id="reseau09">
<p class="eyebrow">Réseau local</p><h2>100 clients en même temps.</h2>
<p>Les clients envoient 10 000 messages au total. Combien de réponses le serveur renvoie-t-il en une seconde ? Comparez les deux situations.</p>
<div class="choix09" role="group" aria-label="Protocole de mesure"><button data-reseau="echo" aria-pressed="true">Réponse directe</button><button data-reseau="file" aria-pressed="false">Dépôt sur disque</button></div>
${tableau("echo")}${tableau("file")}
<details class="explication09"><summary>Comment lire ces chiffres ?</summary>
<p>Un débit élevé est favorable. Le délai P95 indique le temps que 95 % des échanges ne dépassent pas. La mémoire est le maximum observé par échantillonnage sur le serveur. Ce n’est pas une limite garantie.</p>
<p>Chaque valeur est la médiane de quatre passages sur le Mac M3, dans un ordre alterné. Même client, connexions locales déjà ouvertes, trames de 64 octets, délai de cinq secondes et 100 réponses vérifiées par connexion. Go et SiAlors disposent d’un processeur logique. JavaScript et Python traitent les requêtes sur une boucle d’événements. Les clients et les écritures disque mobilisent aussi le système.</p>
<p>Les dépôts utilisent le journal WAL de SQLite avec synchronisation complète. On mesure le reçu du dépôt. Les transformations courtes de texte, sans effet externe ni ordre imposé, peuvent finir dès le dépôt. Les autres traitements continuent en arrière-plan. Chaque contenu enregistré a été relu. Le témoin historique SiAlors 0.9 avant regroupement atteignait ${neuf(debit(avant))} réponses par seconde. La version 1.0 atteint ${neuf(debit(mesures))} avec regroupement. Le témoin Go par lots atteint ${neuf(mediane(mesures.cas.file.GoLots,"debit"))}. Le résultat varie selon le matériel et la charge. Pour mieux observer ces variations, consultez <a href="#confirmer">les douze passages sur disque</a>.</p>
<p>Après dix vagues de 10 000 échanges sur chaque serveur SiAlors, aucun client ne restait connecté. Quatre secondes après le dernier essai, le serveur de réponse directe occupait ${neuf(repos.echo.apres4sKio/1024,1)} Mio et celui des dépôts, ${neuf(repos.file.apres4sKio/1024,1)} Mio. Les dix lots de dépôts réutilisent les mêmes identifiants.</p>
<a class="textlink" href="/repos.json">Mémoire au repos</a> · <a class="textlink" href="/services.json">Voir les relevés</a> · <a class="textlink" href="/services-avant.json">Témoin 0.9 avant optimisation</a></details>
${action("/services", "Simuler un incident", "textlink")}</section><script type="module" src="/services.mjs"></script>`;
const achat = sources09.boutique.match(/action reserver[\s\S]*?\nfin/)[0];
const cours = [
  [
    "Le rôle du serveur",
    "Un client propose lui-même un prix de 1 €. Où faut-il lire le prix ?",
    "Dans le navigateur",
    "Dans le catalogue du serveur",
    1,
    "Le client choisit la quantité. Le serveur lit le prix de référence. Le champ prix_centimes envoyé par un client est refusé.",
    "soit article = stock.lire(achat.reference)",
  ],
  [
    "Une transaction",
    "La file est pleine au moment d’annoncer l’expédition. Que faire du stock ?",
    "Garder l’article disponible",
    "Retirer l’article quand même",
    0,
    "La transaction lie la commande, le stock et le message. Une erreur annule les trois écritures.",
    'route POST "/reservations" en transaction',
  ],
  [
    "Une réponse perdue",
    "La commande est enregistrée, mais la connexion se coupe. Comment réessayer ?",
    "Inventer une nouvelle clé",
    "Réutiliser la même clé",
    1,
    "Le serveur reconnaît le compte, la route et la clé. Si le contenu est identique, il rend le reçu existant. Avec un contenu différent, il signale le conflit.",
    "soit demande = Reservation(identifiant(), achat.reference, achat.quantite, total)",
  ],
  [
    "L’ordre de traitement",
    "Avec quatre traitements simultanés, comment conserver l’ordre pour un même article ?",
    "Regrouper par référence",
    "Trier par prix",
    0,
    "Pour chaque référence, seul le premier message disponible peut être pris. Les autres références restent indépendantes.",
    "traiter 4 en parallèle\nordre par reference",
  ],
];
export const services09 = `<article class="wrap ateliers09">
<section class="depart09"><div><p class="eyebrow">SiAlors 2.0 · Services et applications</p>
<h1>Une lampe.<br>Deux acheteurs<span>.</span></h1><p>Léa et Noé veulent le dernier article. Le bouton, la vérification du stock et la commande sont écrits dans un même fichier SiAlors.</p>
<div class="actions">${action("#simulation", "Essayer la réservation")}${action("#apprendre", "Apprendre en 4 étapes", "textlink")}</div></div>
<figure class="produit09"><img width="1140" height="760" src="/lampe-1140.webp" alt="Une lampe en chêne à abat-jour vert et son colis."><figcaption><span>Article A · Lampe en chêne</span><b>45,00 €</b></figcaption></figure></section>
<section id="simulation" class="atelier09"><div><p class="eyebrow">01 · Simulation en mémoire</p>
<h2>Que reste-t-il en stock ?</h2><p>Choisissez un incident, puis lancez les deux demandes. Chaque essai repart d’une lampe disponible.</p>
<fieldset id="cas09"><legend>Situation</legend>
<label><input type="radio" name="mode09" value="course" checked><span><b>Deux achats simultanés</b>Le serveur doit départager deux demandes.</span></label>
<label><input type="radio" name="mode09" value="rejeu"><span><b>Une réponse perdue</b>Le même client réclame son reçu.</span></label>
<label><input type="radio" name="mode09" value="pleine"><span><b>Une file pleine</b>Aucune expédition ne peut être ajoutée.</span></label>
</fieldset>
<div class="ordre09"><label for="ordre09">Première demande</label><select id="ordre09"><option value="lea">Léa</option><option value="noe">Noé</option></select></div>
<button id="simuler09" class="button dark" type="button">Lancer les demandes</button></div>
<div class="recu09" id="recu09" aria-live="polite"><p class="eyebrow">Registre de la boutique</p><div class="ligne09"><small>01</small><strong id="a09">En attente</strong></div><div class="ligne09"><small>02</small><strong id="b09">En attente</strong></div>
<div class="compteurs09"><div><b id="stock09">1</b>En stock</div><div><b id="cmd09">0</b>Commandes</div><div><b id="msg09">0</b>Expéditions</div></div>
<p id="bilan09">La première demande vérifie le stock avant de le modifier. La seconde voit le résultat de cette vérification.</p></div>
</section>
<p class="note09">Le navigateur exécute la fonction de réservation du projet avec WebAssembly. La base, l’ordre des demandes et la reprise sont simulés. Aucune commande réelle n’est passée.</p>
<section class="lecture09"><div><p class="eyebrow">02 · Sous le bouton</p><h2>Une action, trois écritures.</h2><p>La boutique modifie le stock, ajoute une commande et prépare l’expédition. Le mot <code>transaction</code> les rend solidaires. Si une étape échoue, la base annule l’ensemble.</p>
<p>Une API permet à un autre logiciel de demander la même réservation. Il appelle la route <code>/reservations</code> et doit disposer du droit <code>vente</code>.</p>
<a download="boutique.sialors" href="/exemples09/boutique.sialors" class="textlink">Télécharger la boutique complète ↓</a></div>
<pre><code>${e(achat)}</code></pre></section>
<section class="bande-texte"><p class="eyebrow">Projet 2.0 · Retours en boutique</p><h2>Pourquoi conserver le motif avec le dossier ?</h2><p>Un centime peut changer le niveau de revue. Le service relie chaque dossier à une règle. Il conserve son montant exact, le motif, la ligne choisie et l’empreinte des instructions. Une demande répétée avec la même clé et le même contenu retrouve son reçu.</p><p>Sur votre ordinateur, le projet <code>projets/services/retours</code> utilise une base locale privée par titulaire. La route <code>GET /retours/{code}</code> affiche un dossier. <code>PATCH</code> permet de l’annoter avec le rôle requis.</p><p>Un compte autorisé peut relire le reçu. Un second rôle permet de vérifier le calcul d’origine et de simuler une autre règle sans réécrire le dossier.</p><div class="actions">${action("/avis","Comparer les reçus")}${action("/retours","Essayer les deux fichiers","textlink")}${action("/exemples/retours.sialors","Lire le service","textlink")}</div></section>
<section id="apprendre" class="apprendre09"><p class="eyebrow">03 · Exercices guidés</p><h2>Du clic à la livraison.</h2><p>Choisissez une réponse par situation. Lisez la ligne qui explique le résultat et réessayez si nécessaire.</p>
<p id="progres09">0 / 4 exercices réussis</p>
${cours
  .map(
    (
      [titre, q, a, b, ok, exp, ex],
      i,
    ) => `<article data-bonne="${ok}"><div><small>0${i + 1}</small><h3>${titre}</h3><p>${q}</p></div><div class="reponse09"><div role="group" aria-label="${e(titre)}"><button type="button" aria-pressed="false">${a}</button><button type="button" aria-pressed="false">${b}</button></div>
<p role="status"></p><div hidden><code>${e(ex)}</code><p>${exp}</p></div></div></article>`,
  )
  .join("")}
</section>
<p class="lien08">La boutique a vendu sa dernière lampe. <a href="/decision">Préparer le réassort et vérifier les accords →</a></p><section class="lecture09" id="reseau"><div><p class="eyebrow">04 · Exercice réseau</p><h2>La connexion se coupe.</h2>
<p>Une file d’attente garde les messages jusqu’à leur traitement. Après une panne, les clients renvoient leurs messages avec les mêmes identifiants. Le serveur reconnaît ceux qu’il a déjà enregistrés.</p>
<p>Sur le Mac de test, nous avons arrêté le processus pendant un envoi. Après reprise, les 10 000 contenus correspondaient au journal. Renvoyez la même clé avec le même contenu pour obtenir un reçu sans nouvel enregistrement. Modifiez le contenu en gardant cette clé et vous recevrez <code>CONFLIT</code>. Pour une livraison externe, le reçu confirme le dépôt local. Le destinataire peut encore être indisponible.</p>
<div class="actions">${action("/performances#reseau09", "Comparer les serveurs")}</div></div>
<div class="texte09"><h3>À faire sur votre ordinateur</h3><p>Créez le serveur et le client avec les modèles du terminal. Envoyez d’abord du texte, puis essayez les octets avec le modèle d’écho. Suivez le guide pour accorder les droits.</p>
<a href="/exemples09/messagerie.sialors" download>Le serveur TCP ↓</a>
<a href="/exemples09/client.sialors" download>Le client de 10 000 messages ↓</a>
<a href="/exemples09/echo.sialors" download>Le service d’écho ↓</a><a href="/exemples09/parallele.sialors" download>Les tâches parallèles ↓</a>
<a href="/guide#services">Guide d’installation et d’essai →</a></div></section></article>
<script type="module" src="/services.mjs"></script>`;
