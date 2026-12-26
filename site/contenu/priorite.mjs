import { action } from "./outils.mjs";
const faits = [
  ["42", "1 h 10", "Aucune", "Standard", "Standard"],
  ["43", "2 h 00", "Automatique", "Standard", "Prioritaire"],
  ["44", "3 h 10", "Aucune", "Standard", "Prioritaire"],
  ["45", "4 h 30", "Aucune", "Prioritaire", "Prioritaire"],
  ["46", "5 h 00", "Humaine", "Standard", "Standard"],
  ["47", "5 h 40", "Inconnue", "À vérifier", "À vérifier"],
];
const essai = `<section id="essai" class="band focuscase"><div class="wrap">
<p class="eyebrow">Étape 2 · Choisir un nouveau seuil</p>
<h2>Comparez les six demandes.</h2>
<p class="lead">Vous dirigez le service client. Aujourd’hui, une demande devient prioritaire dès quatre heures sans réponse humaine. Votre équipe propose de réduire ce délai. Combien de demandes supplémentaires devra-t-elle traiter en priorité&#8239;?</p>
<div class="casebox">
<div class="measure"><h3>Essayez un autre délai</h3><div class="switcher" role="group" aria-label="Nouveau délai">${[1, 2, 3, 4].map((h) => `<button type="button" disabled data-delay="${h}" aria-pressed="${h === 2}">${h} h</button>`).join("")}</div>
<div class="count" aria-live="polite" aria-atomic="true"><div><b id="nombre">2</b><span> sur 6</span></div><p id="verdict">Deux demandes changent de file. Trois deviennent prioritaires au total, contre une auparavant.</p></div>
</div>
<div><table class="tickets"><caption class="sr-only">Six demandes fictives comparées à la règle initiale de quatre heures</caption><thead><tr><th>Demande</th><th>Attente</th><th>Réponse</th><th>Avant · 4 h</th><th id="prochain">Avec 2 h</th></tr></thead><tbody>
${faits.map(([id, t, r, a, b]) => `<tr class="${a !== b ? "change" : ""}"><th scope="row">#${id}</th><td>${t}</td><td>${r}</td><td>${a}</td><td>${a !== b ? "↑ " : ""}${b}</td></tr>`).join("")}</tbody></table>
<p class="detail" id="lecture">La demande <b>#43</b> attend depuis deux heures pile. Le robot a répondu, mais la personne attend toujours un conseiller. La demande <b>#47</b> reste à vérifier, car on ignore qui a répondu.</p>
</div></div>
<div class="detail-priorite"><div><label for="dossier-etudie">Comprendre une demande</label><select id="dossier-etudie">${faits.map(([id, t]) => `<option value="${id}" ${id === "43" ? "selected" : ""}>Nº ${id} · ${t}</option>`).join("")}</select><p id="diagnostic" aria-live="polite"></p></div><div class="snippet"><div>Règle avec le délai choisi</div><pre><code id="regle-priorite"></code></pre></div></div>
<div class="decisionlink"><p><strong>Ce que vous venez de tester</strong> · Seul le délai a changé. SiAlors compare les deux règles sur les six mêmes demandes fictives. Vous pouvez maintenant vérifier si votre équipe a la capacité de les traiter.</p>${action("/atelier?cas=support&seuil=2", "Retrouver ce calcul dans l’atelier", "textlink transfert")}</div>
</div></section>`;
const preuve = `<section class="wrap band" id="pourquoi"><p class="eyebrow">Étape 3 · Tester la limite</p><h2>Une règle que toute l’équipe peut relire.</h2>
<div class="story"><div><p>Un responsable dit « dès deux heures ». Un développeur comprend « plus de deux heures ». Pour la personne qui attend depuis deux heures pile, cette nuance change tout.</p>
<p>Avec SiAlors, le responsable peut inscrire ce cas dans la règle elle-même. À chaque exécution, un test vérifie que la demande est toujours prioritaire à l’heure prévue.</p>${action("/guide", "Comprendre la syntaxe", "textlink")}</div>
<div class="snippet"><div>Extrait de priorité.sialors</div><pre><code><b>si</b> attente <mark>&gt;=</mark> 2 h <b>alors</b> proposer <i>"Prioritaire"</i>

<b>exemple</b> <i>"Deux heures pile"</i>
  <b>avec</b> réponse = automatique, attente = 2 h
  <b>alors</b> proposer <i>"Prioritaire"</i>
<b>fin</b></code></pre><p><strong>&gt;=</strong> signifie « supérieur ou égal ». À deux heures pile, la condition est vraie.</p></div></div>
<div class="actions">${action("/pourquoi", "Quand changer d’outil ?", "textlink")}${action("/formation", "Commencer la formation", "textlink")}</div>
</section>`;

export const priorite = `<article><div class="wrap entree-priorite"><a class="textlink" href="/cas/support">← Retour au cas du support</a><p class="eyebrow">Exercice guidé · Service client</p><h1>Qui passe en priorité ?</h1>
<p class="description">Lina attend une réponse. Un robot lui a envoyé un accusé de réception, mais personne n’a traité sa demande. Comment vérifier qu’elle passera en priorité au bon moment ?</p>
<section class="split"><div><p class="eyebrow">Étape 1 · Traduire le besoin</p><h2>Deux informations suffisent.</h2><p>On renseigne qui a répondu et depuis combien de temps le client attend. Une <strong>entrée</strong> est une information donnée au programme. La règle lit les conditions de haut en bas et s’arrête à la première qui est vraie.</p>${action("#essai", "Changer le délai")}</div><ol class="lecture-ordre"><li><b>Si la réponse est inconnue</b><p>Un conseiller doit vérifier le dossier avant de le classer.</p></li><li><b>Si un humain a répondu</b><p>La demande garde sa place, même après quatre heures.</p></li><li><b>Sinon, comparez l’attente au délai.</b><p>Une réponse automatique ne suffit pas. Dès que le délai est atteint, la règle propose de traiter la demande en priorité.</p></li></ol></section></div>${essai}${preuve}</article>`;
