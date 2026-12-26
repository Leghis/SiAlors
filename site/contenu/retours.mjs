import { readFileSync } from "node:fs";
import { e } from "./outils.mjs";
const lire = (fichier) =>
  readFileSync(
    new URL(
      "../../projets/services/retours/" + fichier + ".sialors",
      import.meta.url,
    ),
    "utf8",
  );
export const essai = lire("essai"),
  garantie = lire("garantie"),
  serviceRetours = lire("principal");
export const retour = `<article class="r2 wrap">
  <div class="r2-intro"><div><p class="r2-sur">Atelier 2.0 &nbsp; / &nbsp; Les règles dans un programme</p>
  <h1>Un centime<br>de plus<span>.</span></h1></div>
  <p>Une boutique reçoit une demande de retour. À 100 €, la revue est simple. À 100,01 €, elle demande un contrôle. <strong>Quelle ligne change la décision&nbsp;?</strong></p></div>
  <div class="r2-choix" role="group" aria-label="Choisir une demande fictive">
   <button type="button" data-essai="0" aria-pressed="true"><span>01</span> 100 € <small>30 jours</small></button>
   <button type="button" data-essai="1" aria-pressed="false"><span>02</span> 100,01 € <small>30 jours</small></button>
   <button type="button" data-essai="2" aria-pressed="false"><span>03</span> 100 € <small>31 jours</small></button>
  </div>
  <div class="r2-plan">
    <section class="r2-code" aria-label="Éditeur de projet">
      <div class="r2-tabs" role="group" aria-label="Fichier à modifier">
        <button type="button" data-fichier="1" aria-pressed="true">garantie.sialors</button>
        <button type="button" data-fichier="0" aria-pressed="false">essai.sialors</button>
      </div>
      <div class="r2-ed"><div class="r2-lignes" aria-hidden="true"></div><div class="r2-miroir" aria-hidden="true"></div><textarea id="code-r2" aria-label="Contenu de garantie.sialors" wrap="off" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" maxlength="32768">${e(garantie)}</textarea></div>
      <div class="r2-actions"><button id="run-r2" type="button">Exécuter</button><button id="export-r2" type="button">Télécharger ce fichier</button><button id="reset-r2" type="button">Rétablir</button></div>
    </section>
    <section class="r2-recu" aria-label="Décision de la règle" aria-live="polite">
      <p class="r2-sur" id="nature-r2">Simulation locale</p>
      <h2 id="titre-r2">Lecture du dossier…</h2>
      <p id="etat-r2">Les fichiers restent dans votre navigateur.</p>
      <button type="button" id="origine-r2" hidden>Voir la ligne</button>
      <div class="r2-pied"><div id="version-r2"></div><strong id="tests-r2">Aucun paiement</strong></div>
    </section>
  </div>
  <details class="r2-preuve"><summary>Voir la sortie du programme</summary><samp id="brut-r2"></samp></details>
  <section class="r2-etapes">
    <h2>À vous de jouer<span>.</span></h2>
    <div><h3>01 &nbsp; Lire la règle</h3><p>Choisissez les trois demandes. La première condition vraie termine la décision. À 31 jours, le délai est déjà dépassé, même pour un petit montant.</p></div>
    <div><h3>02 &nbsp; Lire le programme</h3><p>Ouvrez <code>essai.sialors</code>. <code>utiliser garantie</code> relie les fichiers. <code>Faits</code> regroupe les valeurs et <code>decider</code> confie leur examen à la règle.</p></div>
    <div><h3>03 &nbsp; Faire échouer un test</h3><p>Remplacez <code>&gt; 100.00</code> par <code>&gt;= 100.00</code> dans la règle et exécutez. L’exemple à 100 € détecte le changement. Rétablissez ensuite le fichier.</p></div>
  </section>
  <p class="r2-note">La simulation ne déplace aucun argent. Pour continuer sur votre ordinateur, téléchargez les deux fichiers dans le même dossier et lancez <code>siac executer essai.sialors</code>. Le service complet est dans <code>projets/services/retours</code>.</p>
</article>`;
