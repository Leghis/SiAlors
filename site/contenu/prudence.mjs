import { readFileSync } from "node:fs";
import { mesures } from "./mesures.mjs";
import { action, e } from "./outils.mjs";
const mesuresIA = JSON.parse(
  readFileSync(
    new URL("../../docs/mesures/boutique.json", import.meta.url),
    "utf8",
  ),
);
const etiquettes = {
  inconnu: "À relire",
  livraison: "Livraison",
  facture: "Facturation",
};
const series = [
  ["brut", 60],
  ["", 60],
  ["", 80],
].map(([prefixe, seuil]) => {
  const details = ["evaluation", "contraste", "variantes"].flatMap(
    (jeu) => mesuresIA[prefixe + jeu + seuil].details,
  );
  const relecture = details.filter((d) => d.categorie === "inconnu").length;
  const correct = details.filter(
    (d) => d.categorie !== "inconnu" && d.categorie === d.attendu,
  ).length;
  return {
    correct,
    relecture,
    erreur: details.length - relecture - correct,
    details,
  };
});
const dossiers = series[0].details;
if (
  series.some(
    (s) =>
      s.details.length !== 78 ||
      s.details.some(
        (d, i) =>
          d.attendu !== dossiers[i].attendu ||
          d.message !== dossiers[i].message ||
          !etiquettes[d.categorie],
      ),
  )
)
  throw Error("Contrôles de classement incohérents");
const initial = Math.max(
  0,
  dossiers.findIndex(
    (d, i) =>
      d.categorie !== "inconnu" &&
      d.categorie !== d.attendu &&
      series[1].details[i].categorie === "inconnu",
  ),
);
const lignes = ["Sans précautions · 60", "Boutique · 60", "Boutique · 80"].map(
  (titre, i) => [titre, series[i]],
);
function chiffres(d) {
  const part = (k) => (100 * k) / 78;
  return `<div class="partage78" aria-hidden="true"><svg width="100%" height="10" viewBox="0 0 100 10" preserveAspectRatio="none"><rect width="${part(d.correct)}" height="10" fill="currentColor"/><rect x="${part(d.correct)}" width="${part(d.erreur)}" height="10" fill="#ff693b"/></svg></div>`;
}
export const prudence = `<section class="bande-texte" id="prudence"><p class="eyebrow">La boutique · 78 messages fictifs</p>
<h2>Quand vaut-il mieux demander de l’aide ?</h2>
<p>Une cliente écrit « Je conteste le paiement et la livraison du colis ». La logistique pourrait répondre à une partie de sa question. Le service client doit traiter les deux sujets ensemble. Deux lignes dans le bloc <code>modèle</code> suffisent à préciser les situations à relire.</p>
<div class="snippet"><div>Extrait de boutique.sialors</div><pre><code>séparer livraison facture
écarter "ne concerne pas"</code></pre></div>
<p><code>séparer</code> vérifie si le message contient un mot propre à chaque sujet. <code>écarter</code> repère une suite de mots, même si la ponctuation ou les majuscules changent. Les deux instructions renvoient « inconnu » avant le choix de l’équipe. Elles ne comprennent pas toutes les façons de dire non.</p>
<div class="legende78"><span>Bien orientés</span><span>Mal orientés</span><span>À relire</span></div>
<table class="releve"><caption>Mêmes 24 phrases d’apprentissage et mêmes messages, trois réglages du moteur intégré.</caption>
<thead><tr><th scope="col">Règle et seuil</th><th scope="col">Justes</th><th scope="col">Erreurs</th><th scope="col">À relire</th></tr></thead>
<tbody>${lignes.map(([nom, d]) => `<tr><th scope="row">${nom}${chiffres(d)}</th><td data-label="Justes">${d.correct}</td><td data-label="Erreurs">${d.erreur}</td><td data-label="À relire">${d.relecture}</td></tr>`).join("")}</tbody></table>
<p>Au seuil de 60, la boutique évite les quatre erreurs de ce test. Elle demande cinq relectures de plus, dont une pour un message qui était bien orienté. La règle a été ajustée à partir de familles de demandes connues. Ces 78 phrases servent au développement. Il faudra mesurer les résultats sur de nouveaux dossiers avant d’automatiser le tri.</p>
<section id="demandes78" class="revue78"><div><p class="eyebrow">Résultats enregistrés</p>
<h3>Comparez une phrase.</h3><label for="exemple78">Demande à examiner</label>
<select id="exemple78">${dossiers.map((d, i) => `<option value="${i}" ${i === initial ? "selected" : ""}>${String(i + 1).padStart(2, "0")} · ${e(d.message)}</option>`).join("")}</select>
<blockquote id="question78">${e(dossiers[initial].message)}</blockquote><p id="attendu78">Réponse attendue · ${etiquettes[dossiers[initial].attendu]}</p>
<div class="raccourcis"><button type="button" id="avant78">Précédente</button><button type="button" id="apres78">Suivante</button></div></div>
<div id="comparaison78" aria-live="polite" aria-atomic="true">${dossiers
  .map((c, i) => {
    const propositions = series.map((r) => r.details[i].categorie);
    return `<div data-phrase78="${i}" data-texte="${e(c.message)}" data-attendu="${etiquettes[c.attendu]}" ${i === initial ? "" : "hidden"}>${propositions.map((v, j) => `<p><span>${lignes[j][0]}</span><strong class="${v === "inconnu" ? "attente78" : c.attendu === v ? "juste78" : "erreur78"}">${etiquettes[v]}${v === "inconnu" ? "" : c.attendu === v ? " · juste" : " · erreur"}</strong></p>`).join("")}</div>`;
  })
  .join("")}</div></section>
<h3>Du texte à la décision, en mémoire.</h3>
<p>Sur un Mac Apple M3, la règle de la boutique au seuil de 60 a mis <strong>${mesures.triMetier} µs pour le lot des 54 premiers messages</strong>. Cette médiane sur dix séries mesure le calcul après compilation, hors lecture des fichiers et lancement du programme. Les 24 variantes suivantes servent à contrôler la qualité.</p>
<div class="actions">${action("/boutique-modele.sialors", "Lire la règle", "textlink")}${action("/boutique.json", "Les 78 messages", "textlink")}${action("/mesures-metier.txt", "Mesures de temps", "textlink")}</div>
</section><script type="module" src="/prudence.mjs"></script>`;
