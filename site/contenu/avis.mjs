import { readFileSync } from "node:fs";
import { e } from "./outils.mjs";

const contenu = (f) =>
  readFileSync(new URL("../../" + f, import.meta.url), "utf8");
const lignes = (f) => {
  const [csv, ...dossiers] = contenu(f).trimEnd().split("\n");
  // Ces deux petits jeux fictifs sont aussi contrôlés par le lecteur CSV natif.
  if (dossiers.some((v) => v.includes('"')))
    throw Error("Utiliser des faits simples pour l’atelier");
  const [col, ...noms] = csv.split(",");
  if (col !== "id") throw Error("Identifiant manquant");
  return dossiers.map((ligne) => {
    const [id, ...v] = ligne.split(",");
    if (v.length !== noms.length) throw Error("Faits incomplets");
    return { id, faits: Object.fromEntries(noms.map((n, i) => [n, v[i]])) };
  });
};
const origine = contenu("projets/services/retours/garantie.sialors");
if (origine !== contenu("exemples/avis/regle.sialors"))
  throw Error("La règle des retours a divergé");
export const situationsAvis = {
  retours: {
    titre: "Retours",
    repere: "R1",
    contexte:
      "La boutique contrôle les retours de plus de 100 €. Elle envisage de vérifier aussi ceux de 100 € exactement. Le délai reste de 30 jours.",
    source: origine,
    candidate: contenu("exemples/avis/inclusive.sialors"),
    changement: "Dès 100 € au lieu de plus de 100 €",
    branche: "si montant = 0.00 alors vérifier",
    libelles: ["Revue simplifiée", "Examen en boutique"],
    exemple:
      "À J30, le signe égal inclut les 100 € dans le contrôle. À J31, la règle s’arrête déjà à la ligne 4.",
    limite: "La boutique n’a effectué aucun remboursement.",
    dossiers: lignes("exemples/avis/retours.csv"),
  },
  support: {
    titre: "Support",
    repere: "43",
    contexte:
      "Le service client envisage de traiter les messages en attente dès deux heures, au lieu de quatre. Une réponse automatique ne met pas fin à l’attente.",
    source: contenu("exemples/support/avant.sialors"),
    candidate: contenu("exemples/support/apres.sialors"),
    changement: "Passer de quatre à deux heures",
    branche: "si attente = 0 min alors vérifier",
    libelles: ["Prioritaire", "File rapide"],
    exemple:
      "Le ticket 43 attend depuis deux heures. Une personne n’a pas encore répondu. Le ticket 46 a déjà reçu une réponse humaine.",
    limite: "Aucun ticket n’a changé de file.",
    dossiers: lignes("exemples/support/tickets.csv"),
  },
  achats: {
    titre: "Achats",
    repere: "A1",
    contexte:
      "Une commande de 2 600 € demande deux accords distincts. Le magasin envisage de réserver le second contrôle aux commandes de 3 000 € et plus.",
    source: contenu("projets/services/achats/approbation.sialors"),
    candidate: contenu("exemples/avis/controle.sialors"),
    changement: "Porter le seuil de 2 500 € à 3 000 €",
    branche: "si montant = 0 alors vérifier",
    libelles: ["Deux accords", "Double contrôle"],
    exemple:
      "Le dossier A1 changerait de circuit. Le responsable et le contrôleur restent deux personnes différentes. Une règle modifiée exige de nouveaux accords.",
    limite:
      "Aucun accord n’a été donné ni réutilisé. Aucune commande n’a été envoyée.",
    dossiers: [260000, 160000, 300000, 250000].map((n, i) => ({
      id: "A" + (i + 1),
      faits: { montant: String(n) },
    })),
  },
};
export const pageAvis = `<article class="av wrap" id="atelier-avis">
<div class="av-intro"><div><p class="av-surtitre">Atelier · Historique des décisions</p>
<h1>Qui change<br>de circuit<span> ?</span></h1></div>
<div><p id="av-contexte">${e(situationsAvis.retours.contexte)}</p>
<div class="av-metiers" role="group" aria-label="Choisir une situation">
${Object.entries(situationsAvis)
  .map(
    ([id, s]) =>
      `<button type="button" data-metier-avis="${id}" aria-pressed="${id === "retours"}">${e(s.titre)}</button>`,
  )
  .join("")}
</div></div></div>
<div class="av-plan">
<section class="av-recu" aria-labelledby="av-recu-titre">
 <div class="av-entete"><h2 class="av-surtitre" id="av-recu-titre">Reçu d’origine</h2><span id="av-reference"></span></div>
 <label class="av-choix" for="av-dossier">Dossier fictif</label>
 <select id="av-dossier"><option>Chargement…</option></select>
 <div class="av-decision"><p id="av-avant">Lecture en cours…</p><span id="av-position"></span></div>
 <code class="av-ligne" id="av-instruction"></code>
 <div class="av-actions"><button type="button" class="av-lien" id="av-relire">Relire le reçu</button>
 <button type="button" id="av-recalculer">Recalculer</button></div>
 <details class="av-preuve"><summary>Voir la preuve</summary>
 <dl id="av-identite"></dl>
 <p>Ce reçu fictif est conservé en mémoire pendant l’exercice. Dans le service, il faut un droit de lecture et un accès au titulaire.</p></details>
</section>
<section class="av-candidate" aria-labelledby="av-candidate-titre">
 <div class="av-entete"><h2 class="av-surtitre" id="av-candidate-titre">Règle proposée</h2><span>Sans action</span></div>
 <label class="av-choix" for="av-variante">Modification à essayer</label>
 <select id="av-variante"><option>Chargement…</option></select>
 <ol aria-label="Code de la règle proposée" id="av-source"></ol>
 <div id="av-edition" hidden>
 <label for="code-r2">Votre règle SiAlors</label>
 <p id="av-consigne">Gardez les mêmes entrées. Testez des valeurs fictives, par exemple un autre seuil. Le texte reste sur cet appareil.</p>
 <div class="r2-code"><div class="r2-ed"><div class="r2-lignes" aria-hidden="true"></div><div class="r2-miroir" aria-hidden="true"></div><textarea id="code-r2" aria-describedby="av-consigne av-sortie" wrap="off" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" maxlength="8192"></textarea></div></div>
 <button type="button" id="av-reprendre">Rétablir le seuil proposé</button>
 </div>
 <button type="button" id="av-simuler">Simuler la règle <span aria-hidden="true">↗</span></button>
 <div class="av-sortie" id="av-sortie" role="status" aria-atomic="true">
 <strong id="av-titre">Ouverture des reçus…</strong><p id="av-consequence"></p></div>
</section></div>
<div class="av-option"><label><input type="checkbox" id="av-masquer"> Essayer sans les faits d’origine</label>
<p id="av-limite">Données fictives, calcul sur cet appareil.</p></div>
<section id="av-rapport" aria-labelledby="av-bilan">
 <div class="av-rapport-tete"><div><p class="av-surtitre">Revue du lot</p><h2 id="av-bilan">Tous les dossiers</h2></div>
 <button type="button" id="av-export" disabled>Télécharger le rapport JSON</button></div>
 <p id="av-lecture"></p>
 <table><caption>Décisions et lignes par dossier</caption><thead><tr><th scope="col">Dossier</th><th scope="col">Faits</th><th scope="col">Décision d’origine</th><th scope="col">Après simulation</th><th scope="col">Écart principal</th></tr></thead><tbody id="av-lignes"></tbody></table>
 <details><summary>Comment expliquer la différence ?</summary>
 <p>Chaque avis associe une action, un éventuel motif, une branche et un numéro de ligne. Deux règles peuvent rendre le même avis sur des lignes différentes. Le rapport conserve les quatre indicateurs. Le tableau affiche le premier écart dans cet ordre. Ajoutez un cas avant le dernier choix pour voir la branche et la ligne changer ensemble, puis essayez votre règle.</p>
 <p id="av-exemple"></p><p>La relecture affiche le reçu. Le recalcul utilise les faits et la règle enregistrés. La simulation réutilise ces mêmes faits avec la règle proposée. Si une pièce manque, la comparaison s’arrête.</p></details>
</section>
<section class="av-defi" id="expliquer" aria-labelledby="av-defi-titre">
 <p class="av-surtitre">Exercice chronométré · Facultatif</p>
 <h2 id="av-defi-titre">Expliquez le retour à 100 €.</h2>
 <p>Retrouvez le parcours du dossier R1 à J30 et expliquez à un collègue ce qui changerait. Le temps va du départ à la première explication correcte. Il reste dans cette page.</p>
 <button type="button" id="av-depart">Commencer l’exercice</button>
 <div id="av-questions" hidden>
 <p>Relisez le dossier R1 et simulez la règle qui inclut les 100 €. Puis terminez les trois phrases.</p>
 <label for="av-reponse1">1. À l’origine, la boutique…</label>
 <select id="av-reponse1"><option value="">Choisir une réponse</option><option value="a">refuse le dossier à la ligne 4.</option><option value="b">propose une revue simplifiée à la ligne 6.</option><option value="c">demande un contrôle à la ligne 5.</option></select>
 <label for="av-reponse2">2. La règle proposée…</label>
 <select id="av-reponse2"><option value="">Choisir une réponse</option><option value="a">vérifie dès 100 € à la ligne 5.</option><option value="b">raccourcit le délai de retour.</option><option value="c">déplace seulement le texte.</option></select>
 <label for="av-reponse3">3. Après la simulation…</label>
 <select id="av-reponse3"><option value="">Choisir une réponse</option><option value="a">la boutique paie 100 €.</option><option value="b">le reçu est réécrit.</option><option value="c">le reçu et les accords restent intacts.</option></select>
 <div class="av-actions"><button type="button" id="av-verifier">Vérifier mon explication</button><button class="av-lien" type="button" id="av-annuler">Arrêter</button></div>
 </div>
 <p id="av-duree" role="status"></p>
</section>
</article>`;
