export const editeurLocal = `<div class="wrap local-code">
<div class="local-titre">
 <div><p class="local-marque">Sur cet appareil</p><h1>Éditeur SiAlors</h1></div>
 <div class="local-outils"><button id="nouveau-local">Nouveau</button>
 <input id="ouvrir-local" type="file" accept=".sialors" multiple hidden>
 <button id="choisir-local">Ouvrir des fichiers</button><button id="sauver-local">Télécharger le fichier</button></div>
</div>
<div class="local-travail">
<div>
 <label class="local-liste">Programme<select id="projet-local"></select></label>
 <div id="fichiers-locaux" class="local-outils" role="group" aria-label="Fichiers du projet"></div>
 <div class="r2-code">
  <div class="local-barre"><label id="nom-local" for="code-r2"></label><div class="outils-sa" id="aide-locale"></div></div>
  <div class="r2-ed"><div class="r2-lignes" aria-hidden="true"></div><div class="r2-miroir" aria-hidden="true"></div>
   <textarea id="code-r2" wrap="off" spellcheck="false" autocorrect="off" autocomplete="off" autocapitalize="off" maxlength="32768" aria-describedby="geste-local" rows="16"></textarea>
  </div>
  <div class="r2-actions"><button type="button" id="run-r2">Exécuter</button><button type="button" id="verifier-local">Vérifier</button><button type="button" id="stop-local" hidden>Arrêter</button><span id="position-locale"></span></div>
 </div>
 <p class="local-note" id="geste-local">Une lettre pour les suggestions · Tab pour passer au champ suivant · Ctrl ou ⌘ + Entrée pour exécuter.</p>
</div>
<section class="local-reponse" aria-labelledby="titre-local">
 <h2 id="titre-local">Résultat</h2>
 <p id="conseil-local"></p>
 <div id="dessin-local" hidden></div>
 <div role="status"><strong id="bilan-local"></strong><p id="detail-local"></p></div>
 <pre id="texte-local" tabindex="0" hidden></pre>
 <button id="erreur-locale" hidden></button>
</section>
</div>
<details class="local-aide"><summary>Ouvrir un projet et garder ses modifications</summary>
<p>Choisissez un fichier SiAlors ou plusieurs fichiers du même projet. Pour un projet à plusieurs fichiers, sélectionnez ensemble <code>principal.sialors</code> et ses modules. Un module peut aussi contenir une règle importée. Le navigateur lit uniquement les fichiers choisis. Chaque ouverture crée un espace de travail séparé.</p>
<p>Le premier programme et les 24 exemples sont fournis. Le bouton Vérifier affiche les permissions nécessaires. L’éditeur ne démarre pas de serveur et ne peut pas lire d’autres fichiers depuis le code.</p>
<p>Limites de cet éditeur – un programme et huit modules, 32 Kio par fichier, 256 Kio par projet. Utilisez le terminal pour un projet plus grand. Aucune sauvegarde automatique. Avec Ctrl ou ⌘ + S, téléchargez une copie du fichier actif. Conservez chaque fichier modifié avant de fermer la page.</p></details></div>`;
