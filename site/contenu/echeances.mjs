import { readFileSync } from "node:fs";
import { e } from "./outils.mjs";

const fichier = (nom) =>
  readFileSync(new URL("../../projets/" + nom, import.meta.url), "utf8");
const calendrier = fichier("programmes/calendrier/principal.sialors");
const periode =
  fichier("controles/periode.sialors").split("\n\nexemple ")[0].trimEnd() +
  "\n";
const lignes = fichier("controles/periode.csv")
  .trim()
  .split("\n")
  .slice(1)
  .map((x) => x.split(","));
const selection = `utiliser temps
utiliser periode
utiliser json

structure Faits
  champ memeCompte : booléen
  champ echeance : date
  champ montant : décimal
fin

programme selection
${lignes.map(([, identique, jour, montant]) => `  afficher json.encoder(periode.decider(Faits(${identique}, valeur(temps.lireDate("${jour}")), ${montant.includes(".") ? montant : montant + ".00"})))`).join("\n")}
fin
`;
const garantie = fichier("services/echeances/garantie.sialors").split(
  "\n\nexemple ",
)[0];
const panier = [
  ["R12", "C12", "120.00", 12],
  ["R6", "C6", "100.00", 30],
  ["R5", "C5", "100.01", 30],
  ["R4", "C4", "120.00", 31],
];
const decision = `utiliser garantie
utiliser json

structure Faits
  champ montant : décimal
  champ jours : entier
fin

programme boutique
${panier.map(([, , montant, jours]) => `  afficher json.encoder(garantie.decider(Faits(${montant}, ${jours})))`).join("\n")}
fin
`;
export const sourcesEcheances = {
  calendrier,
  periode,
  selection,
  lignes,
  garantie,
  panier,
  decision,
};
const retour = fichier("services/echeances/principal.sialors");
const avant = fichier("services/echeances/avant/principal.sialors");
const extension = retour.slice(
  retour.indexOf("  champ echeance"),
  retour.indexOf("\nfin", retour.indexOf("  champ echeance")),
);
if (
  avant.includes("champ echeance") ||
  extension.split("\n").length !== 3 ||
  lignes.length !== 5
)
  throw Error("Vérifier le plan illustré");
const filtres = [
  ["debut", "Du", "date", "2028-02-29"],
  ["fin", "Au", "date", "2028-03-31"],
  ["minimum", "Montant minimal", "text", "10,00"],
  ["maximum", "Montant maximal", "text", "100,000001"],
];
export const pageEcheances = `<article class="r2 wrap ech">
<div class="r2-intro"><div><p class="r2-sur">Atelier 2.0 &nbsp; / &nbsp; Données et migrations</p>
<h1>Après la<br>coupure<span>.</span></h1></div>
<p>Une boutique ajoute une date limite à ses retours. La mise à jour s’interrompt. <strong>Comment savoir ce qui a été enregistré&nbsp;?</strong></p></div>
<section aria-label="Simulation de migration" class="ech-simu" data-phase="0">
 <ol class="ech-frise" aria-label="Progression">${["Préparer", "Interrompre", "Reprendre", "Rapprocher"].map((x, i) => `<li${i === 0 ? ' aria-current="step"' : ""}><b>0${i + 1}</b>${x}</li>`).join("")}</ol>
 <div class="ech-action">
 <div class="ech-guide">
 <div role="status" aria-atomic="true"><p class="r2-sur" id="ech-indice">Simulation locale</p><h2 id="ech-titre">Lire le plan</h2>
 <p id="ech-explication">Les retours gardent leur code, leur montant et leur décision. Trois champs facultatifs vont être ajoutés. Vérifiez la copie avant toute écriture.</p></div>
 <fieldset id="ech-moment" hidden><legend>Quand couper&nbsp;?</legend><label><input type="radio" name="coupure" value="avant" checked> Avant la validation</label><label><input type="radio" name="coupure" value="apres"> Juste après</label></fieldset>
 <div class="ech-commandes"><button type="button" id="ech-suite">Essayer sur une copie</button><button type="button" id="ech-repartir" hidden>Recommencer</button></div>
 </div>
 <div class="ech-livre">
 <p class="r2-sur"><span>Registre des retours</span><span id="ech-compte">2 dossiers</span></p>
 <table><thead><tr><th scope="col">Code</th><th scope="col">Montant</th><th scope="col" id="ech-colonne">Décision</th></tr></thead><tbody id="ech-registre"></tbody></table>
 <div id="ech-info"><p>Ajouts prévus</p><code>${e(extension)}</code></div>
 </div>
 </div>
 <div class="ech-terminal"><span>Commande locale</span><code id="ech-commande">siac migration suivi plan --base retours.db</code></div>
</section>
<p class="r2-note">Cette simulation explique la transaction sur des données fictives. Le navigateur n’ouvre aucune base. Les essais sur SQLite et PostgreSQL se rejouent avec <code>scripts/echeances.py</code>.</p>
<details class="r2-preuve ech-procedure"><summary>Reproduire la migration sur une vraie copie</summary>
 <p>Dans un dossier privé, arrêtez le service. Gardez une sauvegarde séparée et la version du projet qui l’a produite. Placez une copie de la base de l’ancien projet dans le dossier <code>suivi</code>, avec les deux fichiers de la nouvelle version du service. Vérifiez le projet avant de commencer.</p>
 <pre><code>siac verifier suivi
siac migration suivi plan --base retours.db
siac migration suivi essayer --base retours.db</code></pre>
 <p>Remplacez <code>LOT</code> par l’identifiant de l’essai réussi. Si une ligne ou une preuve a changé, examinez le nouveau plan. Après une coupure, <code>etat</code> indique si le lot est appliqué. La répétition du même lot ne double pas les ajouts.</p>
 <pre><code>siac migration suivi appliquer LOT --base retours.db
siac migration suivi etat --base retours.db
siac migration suivi rapprocher LOT --base retours.db
siac migration suivi relire LOT --base retours.db</code></pre>
 <p>Le détail de <code>relire</code> est privé. Pour continuer, placez le numéro <code>suite</code> après <code>LOT</code>. Si vous décidez de revenir, arrêtez le service et utilisez le projet récent pour exécuter <code>siac migration suivi retour LOT --base retours.db</code>. Contrôlez les reçus puis redémarrez l’ancienne version sur cette base. Un responsable décide du sort des champs conservés à part.</p>
</details>
<section id="selection" class="ech-etude">
<p class="r2-sur">Exercice 01 &nbsp; / &nbsp; Le filtre</p>
<h2>Quels retours garder<span>&nbsp;?</span></h2>
<p>Le dernier jour et le montant maximal sont inclus. Faites varier le plafond d’un millionième et observez P2. Le dossier P3 appartient à un autre compte.</p>
<form id="ech-criteres" novalidate>
 ${filtres.map(([nom, label, type, val]) => `<label>${label}<input id="ech-${nom}" type="${type}" value="${val}" ${type === "text" ? 'inputmode="decimal" maxlength="20"' : 'min="0001-01-01" max="9999-12-31"'} required></label>`).join("")}
 <button>Filtrer</button>
</form>
<div class="ech-variantes"><button type="button" id="ech-seuil">Essayer 100,000002</button><button type="button" id="ech-zero">Rétablir le filtre</button></div>
<p class="ech-total" id="ech-total" role="status">Lecture de cinq dossiers par le moteur…</p>
<div class="ech-lecture">
 <div id="ech-choix"></div>
 <div class="ech-regle"><p class="r2-sur">periode.sialors</p><code id="ech-texte"></code><p id="ech-motif" role="status">Choisissez un dossier pour retrouver la ligne exécutée.</p></div>
</div>
<p class="r2-note">Le moteur SiAlors exécute cette règle en WebAssembly. Le jeu de cinq cas permet d’expliquer les exclusions. Dans le service, la base limite la lecture au titulaire connecté. Le tri par échéance puis par code départage les égalités.</p>
</section>
<section id="calendrier" class="ech-etude">
<p class="r2-sur">Exercice 02 &nbsp; / &nbsp; L’éditeur</p>
<h2>Trente jours plus tard<span>.</span></h2>
<p>Un achat du 30 janvier 2028 peut être retourné jusqu’au 29 février. Remplacez <code>30</code> par <code>31</code> dans la fonction <code>echeance</code> et exécutez le programme.</p>
<div class="r2-plan">
 <section class="r2-code" aria-label="Éditeur de calendrier">
  <div class="r2-tabs"><span>calendrier.sialors</span></div>
  <div class="r2-ed"><div class="r2-lignes" aria-hidden="true"></div><div class="r2-miroir" aria-hidden="true"></div><textarea id="code-r2" aria-label="Contenu de calendrier.sialors" wrap="off" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" maxlength="32768">${e(calendrier)}</textarea></div>
  <div class="r2-actions"><button id="run-r2" type="button">Exécuter</button><button id="export-r2" type="button">Télécharger</button><button id="reset-r2" type="button">Rétablir</button></div>
 </section>
 <section class="r2-recu" aria-label="Résultat du calendrier" aria-live="polite">
 <p class="r2-sur" id="ech-statut">Calcul local</p><h2 id="ech-jour">Lecture…</h2>
 <p id="ech-detail">Le programme et ses tests restent dans votre navigateur.</p>
 <samp id="ech-sortie"></samp>
 </section>
</div>
<p class="r2-note">Tapez <code>temps.</code> pour voir les fonctions disponibles, puis <code>r.</code> dans la fonction pour retrouver les champs du retour. <kbd>Ctrl</kbd> + <kbd>Espace</kbd> ouvre la liste. Validez avec Entrée et parcourez les valeurs à remplacer avec Tab. Échap ferme la liste.</p>
</section>
<section id="retour-boutique" class="ech-etude">
<p class="r2-sur">Exercice 03 &nbsp; / &nbsp; Intégration</p>
<h2>Et dans ma boutique<span>&nbsp;?</span></h2>
<p>Un client demande à retourner son sac. Votre application vérifie la commande et calcule le prix payé et les jours écoulés depuis la livraison. SiAlors propose la suite. Le support et le paiement restent dans votre application.</p>
<div class="ech-lecture ech-panier">
  <div>
    <p class="r2-sur">1 &nbsp; / &nbsp; Choisissez un retour</p>
    <div id="ech-achats">${panier.map(([code, , montant, jours], i) => `<button type="button" aria-pressed="${i === 0}"><b>${code}</b><span>${montant.replace(".", ",")} €</span><span>${jours} jours</span></button>`).join("")}</div>
    <fieldset><legend>Plafond de la revue simplifiée</legend>
    <label><input type="radio" name="plafond" value="100" checked> 100 €</label>
    <label><input type="radio" name="plafond" value="150"> 150 €</label></fieldset>
    <p id="ech-difference" class="r2-note" role="status">Calcul des deux politiques…</p>
  </div>
  <div class="ech-regle">
    <p class="r2-sur">2 &nbsp; / &nbsp; garantie.sialors</p>
    <code id="ech-politique"></code>
    <p id="ech-suite-achat" role="status" aria-atomic="true">Lecture de la règle…</p>
  </div>
</div>
<div class="ech-echange">
  <div><p class="r2-sur">3 &nbsp; / &nbsp; Le serveur envoie</p><p>POST /retours</p><samp id="ech-envoi"></samp></div>
  <div><p class="r2-sur">4 &nbsp; / &nbsp; Le service répond</p><p>Reçu de la boutique</p><samp id="ech-reception"></samp></div>
</div>
<p class="r2-note">Les deux versions de la règle s’exécutent sur votre appareil. Les échanges HTTP sont illustrés à partir de ces décisions. Aucune commande n’est envoyée, aucun remboursement n’est effectué.</p>
<details class="r2-preuve ech-procedure" id="ech-node"><summary>Brancher le service sur un serveur Node.js</summary>
<p>À la livraison, le serveur enregistre la référence et un libellé par <code>POST /commandes</code>. À la demande de retour, il relit la commande du client connecté. Il réserve un identifiant unique pour cette demande et le réutilise si la réponse est perdue.</p>
<pre><code>import { serviceRetours } from "./boutique.mjs"

const magasin = serviceRetours({
  jeton: process.env.SIALORS_JETON
})
await magasin.inscrireCommande(commande)
const avis = await magasin.demanderRetour(
  client, commande, demande
)</code></pre>
<p>Conservez le secret et la vérification des droits sur le serveur. Le client ne choisit ni le prix ni la date. Avec le même identifiant et les mêmes données, deux clics obtiennent le même reçu. Un contenu différent demande un examen. Si le service est indisponible, gardez la demande en attente.</p>
<p>Les trois conditions de cet exemple peuvent tenir dans le code d’une boutique. Isoler la règle devient utile quand plusieurs équipes l’appliquent, la changent souvent ou doivent expliquer une ancienne décision.</p>
<p>Dans le dépôt, le client est dans <code>exemples/retours-web/boutique.mjs</code>. Depuis la racine, après <code>make executable</code>, lancez <code>python3 -B scripts/boutique_retours.py</code> pour tester les appels sur une base jetable.</p>
</details>
</section>
</article>`;
