import { readFileSync } from "node:fs";
const source = (nom) =>
  readFileSync(
    new URL("../../exemples/support/" + nom + ".sialors", import.meta.url),
    "utf8",
  ).split("\n\n")[0];
export const supportEssai = { avant: source("avant"), apres: source("apres") };
export const pageEssai = `<article class="wrap r2 kit">
<div class="r2-intro">
<div><p class="r2-sur">Atelier personnel · sans connexion</p><h1>Qui passe en premier<span> ?</span></h1></div>
<p>Dans la file d’assistance d’un club d’astronomie, certains messages attendent trop longtemps. Essayez deux façons de réorganiser cette file fictive.</p>
</div>
<div id="k-accueil">
<div class="kit-choix">
<section>
<p class="r2-sur">01 · En solo</p>
<h2>Modifier le seuil</h2>
<p>Deux manches, dix minutes par outil. Le minuteur ne commence qu’à votre signal. Vous pouvez arrêter après chaque essai, demander un indice ou passer la main.</p>
<label for="k-ordre">Par quoi commencer ?</label>
<select id="k-ordre"><option value="sialors">SiAlors, puis la feuille de calcul</option><option value="tableur">La feuille de calcul, puis SiAlors</option></select>
<button id="k-ouvrir">Préparer la première manche</button>
</section>
<section>
<p class="r2-sur">02 · En équipe</p>
<h2>Relire les changements</h2>
<p>Réunissez les personnes qui connaissent la file. Comparez les décisions avant et après la modification, classez les écarts et décidez si un nouvel essai est nécessaire.</p>
<p>Les deux règles sont en lecture seule. Aucune action sur une file réelle.</p>
<button id="k-pilote">Ouvrir la revue</button>
</section>
</div>
<p>Les résultats restent en mémoire dans cet onglet. L’export volontaire contient l’ordre, les durées, les essais, les erreurs, les aides, les abandons et vos choix. Il ne contient ni nom, ni texte saisi, ni horodatage. Fermer ou actualiser efface l’essai en cours.</p>
</div>
<section id="k-session" hidden>
<p class="r2-sur" id="k-rang"></p>
<h2 id="k-titre" tabindex="-1"></h2>
<p id="k-info"></p>
<button id="k-debut">Commencer</button>
<div id="k-exercice" hidden>
<div class="kit-tete"><p>Faites passer un message en priorité <strong>dès deux heures d’attente</strong>, au lieu de quatre. Une réponse automatique laisse le message en attente. Après une réponse humaine, conservez sa place. Une réponse inconnue reste à vérifier.</p>
<output id="k-duree" aria-label="Temps écoulé" aria-live="off"></output></div>
<div id="k-programme">
<label for="code-r2">Règle à modifier</label>
<div class="r2-code"><div class="r2-ed"><div class="r2-lignes" aria-hidden="true"></div><div class="r2-miroir" aria-hidden="true"></div><textarea id="code-r2" aria-describedby="k-etat" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" maxlength="4096"></textarea></div></div>
</div>
<div id="k-feuille" hidden>
<p>Cette feuille simplifiée recalcule toutes les lignes à partir d’une cellule commune. Le contrôle des réponses est déjà en place.</p>
<label for="k-seuil">Cellule B1 · Seuil en heures</label>
<input id="k-seuil" type="text" inputmode="decimal" autocomplete="off" maxlength="12" value="4">
<p class="kit-formule">Pour un message en attente, la formule compare les minutes de la colonne C à B1 × 60 avec le signe ≥.</p>
</div>
<label class="kit-assiste"><input id="k-assiste" type="checkbox"> J’ai reçu une aide extérieure pendant cette manche</label>
<div class="kit-actions"><button id="k-valider">Vérifier mon essai</button><button id="k-aide">Afficher un indice</button><button id="k-passer">Abandonner cette manche</button></div>
<p id="k-indice" hidden></p>
</div>
<div id="k-revue" hidden><details><summary>Lire les deux règles</summary><div class="kit-choix"><pre id="k-avant"></pre><pre id="k-apres"></pre></div></details></div>
<p role="status" id="k-etat"></p>
<div id="k-resultats"></div>
<div id="k-decision" hidden>
<label for="k-avis">Après cette revue, que choisissez-vous ?</label>
<select id="k-avis"><option value="">Choisir</option><option value="poursuivre">Poursuivre en lecture seule</option><option value="revoir">Revoir une règle ou une donnée</option><option value="arreter">Arrêter l’essai</option></select>
<button id="k-fin">Terminer la revue</button>
</div>
<button id="k-suite" hidden>Préparer la seconde manche</button>
</section>
<section id="k-resume" hidden>
<h2 tabindex="-1">Votre relevé</h2>
<div id="k-bilan"></div>
<div id="k-question"><label for="k-reessayer">Aimeriez-vous refaire un exercice en SiAlors ?</label>
<select id="k-reessayer"><option value="sans-avis">Sans avis</option><option value="oui">Oui</option><option value="non">Non</option></select></div>
<p>Votre relevé reste ici. Vous pouvez le télécharger ou l’effacer.</p>
<button id="k-export">Télécharger le relevé anonyme</button>
</section>
<button id="k-effacer" hidden>Effacer et revenir au début</button>
</article>`;
