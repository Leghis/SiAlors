import { action } from "./outils.mjs";
export const simulation = `<section id="accord" class="approbation">
<div><p class="eyebrow">Expérience · Accord à usage unique</p><h2>L’accord vaut-il encore après une modification ?</h2>
<p>Vous avez relu un fichier de 120 lignes. Un collègue en ajoute une. Accepteriez-vous que votre accord s’applique aussi à cette ligne que vous n’avez pas vue ?</p>
<p><strong>Essayez deux chemins.</strong> Approuvez le fichier puis utilisez l’accord une première fois. Recommencez et ajoutez une ligne avant de l’utiliser.</p>
<p>Cette simulation utilise SiAlors dans votre navigateur. Aucun document n’est transféré. L’identité est fictive et l’accord expire après deux minutes.</p>
${action("/cas/export", "Voir la règle de l’export", "textlink")}</div>
<div class="bordereau"><div class="bord-titre"><span>Extrait fictif</span><span>Version <b id="revision">A</b></span></div>
<div class="fait-export"><strong><span id="lignes">120</span> lignes</strong><span>Données masquées</span></div>
<div class="trace-export" aria-hidden="true"><i></i><i></i><i></i></div>
<div class="etat-export" aria-live="polite" aria-atomic="true"><h3 id="titre-accord" tabindex="-1">À approuver</h3><p id="avis-accord">Simulation disponible avec JavaScript et WebAssembly.</p></div>
<div class="gestes">${[
  ["approuver", "Simuler l’accord"],
  ["modifier", "Ajouter une ligne"],
  ["utiliser", "Utiliser l’accord"],
  ["revoquer", "Révoquer"],
  ["reset", "Recommencer"],
]
  .map(
    ([id, lib]) =>
      `<button type="button" data-geste="${id}" disabled ${id === "approuver" ? "" : "hidden"}>${lib}</button>`,
  )
  .join("")}</div>
</div></section>
<section class="bande-texte"><h2>Que vérifie l’application ?</h2><p>L’accord est lié à la personne, à la version du fichier, aux données de la règle, au droit précis et à l’empreinte du programme. L’empreinte sert à reconnaître un changement dans les sources. Une seule tentative est permise. Si le dossier a changé, il faut le relire puis l’approuver à nouveau.</p><p>Ce mécanisme est disponible en mémoire dans le module Go <code>hote</code>. L’application doit encore vérifier l’identité, approuver la règle et contrôler les droits au moment d’agir. Le bouton de cette démonstration ne donne aucun accès réel.</p></section><script type="module" src="/accord.mjs"></script>`;
