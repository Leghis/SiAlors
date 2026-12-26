import { e } from "./outils.mjs";
import { icone } from "./cadre.mjs";
import { situations } from "./situations.mjs";
import { descriptions, supplement } from "./projets.mjs";
import { cas, source } from "../src/cas.mjs";
export const tous = [...cas, ...supplement];
const secteurs = [...new Set(tous.map((c) => descriptions[c.id][0]))];
export const fiches = tous.map((c) => {
  const programme = source(c)
    .split(/\n\nexemple /)[0]
    .trim();
  const lignes = programme.split("\n");
  const premiere =
    c.premiereBranche ??
    lignes.findIndex((l) => /^(règle|workflow) /.test(l)) + 2 + c.schema.length;
  if (situations[c.id].length !== c.donnees.length) throw Error(c.id);
  const options = c.resultats.map(([decision, raison, branche], i) => {
    const n = premiere + branche,
      extrait = lignes[n - 1]?.trim();
    if (!extrait) throw Error("Ligne manquante " + c.id);
    return {
      decision,
      raison,
      extrait,
      n,
      phrase: situations[c.id][i],
      faits: c.donnees[i],
      choix: c.choix[i],
    };
  });
  return {
    id: c.id,
    description: descriptions[c.id],
    mesure: !!c.edition,
    programme,
    options,
  };
});
const selecteur = `<label>Exemple<select id="fiche-active">${tous.map((c) => `<option value="${c.id}">${e(c.nom)}</option>`).join("")}</select></label>`;
const liste = `<section class="large classeur" id="choisir">
 <p class="notation">Exemples</p><h1>Quelle règle essayer ?</h1>
 <div class="recherche-cas"><label>Rechercher<input type="search" id="recherche" autocomplete="off" placeholder="Un métier, une action…"></label>
 <label>Secteur<select id="famille"><option value="">Tous les secteurs</option>${secteurs.map((t) => `<option>${e(t)}</option>`).join("")}</select></label>
 <button class="discret" id="effacer">Réinitialiser</button></div>
 <div class="plage-cas"><p id="total" role="status"></p>
 <div class="changer-cas" role="group" aria-label="Parcourir les exemples" hidden>
 <button class="rond" id="cas-avant" type="button" aria-label="Exemples précédents" title="Exemples précédents">${icone("retour")}</button>
 <button class="rond" id="cas-apres" type="button" aria-label="Exemples suivants" title="Exemples suivants">${icone("suivant")}</button>
 </div></div>
 <div class="directory">${fiches.map(({ id, description: [g, t, p] }) => `<a data-group="${e(g)}" href="/formation?exemple=${id}"><strong>${e(t)}</strong><span>${e(g)}</span><span hidden>${e(p)}</span>${icone("suivant")}</a>`).join("")}</div>
 <p id="vide" hidden>Aucun exemple ne correspond. Essayez « stock » ou choisissez un autre secteur.</p>
</section>`;
export const catalogue = `${liste}
<section class="large etude" hidden>
 <div class="entete-etude"><a href="/formation?exemple=liste" class="texte-action">${icone("liste")} Tous les exemples</a>${selecteur}</div>
 <div class="cas-actif" id="situation"><div class="explication-cas">
  <p class="notation" id="domaine-cas"></p><h1 id="titre-cas"></h1><p id="recit-cas"></p>
  <div class="choix-cas" role="group" aria-label="Choisir une situation">${[0, 1, 2].map((i) => `<button class="discret" data-choice="${i}"></button>`).join("")}</div>
 </div>
 <div class="preuve-cas" aria-live="polite" aria-atomic="true">
 <div data-etape="1">
 <div><small>Situation</small><p id="faits-cas"></p><code id="variables-cas"></code></div>
 <div><small id="numero-cas"></small><code id="extrait-cas"></code></div>
 <div><small>Décision</small><strong id="decision-cas"></strong><p id="raison-cas"></p></div>
 </div></div></div>
 <div class="actions-cas"><a class="bouton" id="modifier-cas">Modifier dans l’atelier ${icone("suivant")}</a><a class="texte-action" href="/formation?projet=priorite" id="suivre-cas">Comparer six demandes ${icone("suivant")}</a>
 <a class="texte-action" id="mesure-cas">Voir les mesures ${icone("suivant")}</a></div>
 <details class="aide-longue" id="lecture"><summary>Lire la règle complète</summary><pre><code id="source-cas"></code></pre>
 <div class="actions-cas"><a class="texte-action" download id="regle-cas">Télécharger la règle ${icone("bas")}</a><a class="texte-action" download id="csv-cas">Télécharger le tableau CSV ${icone("bas")}</a></div></details>
 <details class="aide-longue"><summary>Pourquoi cette règle ?</summary><div id="contexte-etude"></div>
 <figure class="pieces-cas" hidden><img loading="lazy" src="/controle-560.webp" width="560" height="448" alt="Une roue défectueuse est repérée en orange sur quinze roues."><figcaption>Une pièce défectueuse sur quinze dépasse le seuil de 2 %. La règle propose une inspection.</figcaption></figure></details>
</section><script type="module" src="/exemples.mjs"></script>`;
