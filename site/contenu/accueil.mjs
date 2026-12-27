import { grandS, e } from "./outils.mjs";
import { icone } from "./cadre.mjs";
import { familles, panorama } from "./panorama.mjs";

const couverture = `<section class="large couverture" aria-labelledby="promesse">
<div class="pitch"><p class="notation">Langage de programmation</p>
<h1 id="promesse">Programmez<br><em>en français</em><span>.</span></h1>
<p class="description">Pour découvrir <strong>SiAlors</strong>, choisissez un exemple qui vous intrigue. Modifiez une ligne, lancez le code et observez le résultat, sans rien installer.</p>
<div class="premiers-liens"><a class="bouton" href="#comprendre">Essayer le code ${icone("bas")}</a>
<a class="texte-action" href="/formation">Apprendre le langage ${icone("suivant")}</a></div></div>
<div class="monogram" aria-hidden="true">${grandS()}</div></section>`;

function essais() {
  const cas = panorama.slice(0, 5);
  const niveau = ["", "Découverte", "Pratique", "Avancé"];
  return `<section id="comprendre" class="large direct" aria-labelledby="direct-titre">
    <div class="direct-entete">
      <p class="notation">Le langage en action</p>
      <div role="group" aria-label="Programmes à essayer" class="direct-choix">${cas.map((c, i) => `<button type="button" data-essai="${c.nom}" aria-pressed="${i === 0}">${c.onglet}</button>`).join("")}</div>
      <button id="voir-galerie" aria-haspopup="dialog" aria-controls="galerie-sa">${icone("galerie", 19)}Les ${panorama.length} exemples</button>
    </div>
    <dialog id="galerie-sa" class="dialogue-direct" aria-labelledby="galerie-titre">
      <div class="galerie-entete"><h2 id="galerie-titre">Choisir un exemple</h2><button type="button" class="rond" aria-label="Fermer la galerie" data-clore>${icone("fermer")}</button></div>
      <div class="galerie-recherche"><label>${icone("chercher")}<input type="search" id="galerie-requete" placeholder="Arbre, météo, robot…" aria-label="Rechercher un exemple" autocomplete="off"></label>
      <label><select id="galerie-famille" aria-label="Domaine"><option value="">Tous les domaines</option>${familles.map((f, i) => `<option value="${i}">${f}</option>`).join("")}</select></label>
      <label><select id="galerie-niveau" aria-label="Niveau"><option value="">Tous les niveaux</option>${niveau
        .slice(1)
        .map((n, i) => `<option value="${i + 1}">${n}</option>`)
        .join("")}</select></label></div>
      <div class="galerie-compte"><p role="status" id="galerie-compte"></p><button id="galerie-reset">Tout afficher</button></div>
      <div class="galerie-liste">${panorama.map((c) => `<button type="button" data-programme="${c.nom}"><span class="galerie-apercu" aria-hidden="true"></span><span class="galerie-niveau">${niveau[c.niveau]}</span><strong>${e(c.titre)}</strong></button>`).join("")}</div>
    </dialog>
    <div class="direct-corps">
      <div class="direct-fiche">
      <div class="direct-defiler"><button type="button" id="direct-avant" aria-label="Exemple précédent">${icone("retour")}</button>
      <span id="direct-numero">01 / ${panorama.length}</span>
      <button type="button" id="direct-apres" aria-label="Exemple suivant">${icone("suivant")}</button>
      <span id="direct-niveau">Avancé · Conduite</span></div>
      <h2 id="direct-titre" tabindex="-1">${cas[0].titre}</h2>
      <p id="direct-detail">${cas[0].detail}</p>
      <div class="direct-source">
        <div class="direct-barre"><label for="direct-code">${cas[0].nom}.sialors</label><span id="direct-outils"></span></div>
        <div class="r2-ed"><div class="r2-lignes" aria-hidden="true"></div><div class="r2-miroir" aria-hidden="true"></div>
        <textarea id="direct-code" maxlength="32768" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" aria-describedby="direct-consigne" rows="7" wrap="off">${e(cas[0].source)}</textarea></div>
      </div>
      <div class="direct-actions"><button type="button" id="direct-executer">${icone("lecture", 17)}<span>Exécuter</span></button>
      <button type="button" id="direct-variante">${cas[0].essai}</button>
      <button type="button" id="direct-retablir" title="Rétablir le programme" aria-label="Rétablir le programme">${icone("reset", 19)}</button></div>
      <p id="direct-consigne">${cas[0].consigne}</p><div class="raccourcis-direct"><button type="button" id="direct-selection">Modifier la valeur</button><button type="button" id="direct-vers-dessin" class="petit-ecran">Voir le résultat ${icone("bas", 16)}</button></div></div>
      <div class="direct-reponse" tabindex="-1">
        <div id="direct-graphe" aria-hidden="true"></div>
        <div id="direct-animation" hidden>
          <button id="direct-lire" aria-label="Lire les étapes" type="button">${icone("lecture", 17)}</button>
          <input id="direct-etape" type="range" aria-label="Étape du dessin" min="1" max="160" value="160">
          <output for="direct-etape" aria-live="off" id="direct-rang"></output>
          <button id="direct-vitesse" type="button" hidden aria-label="Changer la vitesse de lecture">×2</button>
        </div>
        <div id="direct-reperes" role="group" aria-label="Moments du trajet" hidden>
          <button type="button" data-moment="0">Feu</button><button type="button" data-moment="1">Trafic</button><button type="button" data-moment="2">Déport</button><button type="button" data-moment="3">Travaux</button><button type="button" data-moment="4">Retour</button><button type="button" data-moment="5">Arrivée</button>
        </div>
        <div role="status" aria-live="polite" aria-atomic="true"><strong id="direct-bilan"></strong><p id="direct-etat"></p></div>
        <div id="direct-explication" hidden>
          <button type="button" id="direct-regle">Voir la ligne</button>
          <span id="direct-duree"></span>
        </div>
        <div id="direct-dessin" hidden><button type="button" aria-haspopup="dialog" id="direct-grand">${icone("agrandir", 17)}Agrandir</button><button type="button" id="direct-svg">${icone("bas", 17)}Image SVG</button></div>
        <details id="direct-mesures" hidden>
          <summary>Comprendre le trajet</summary>
          <div class="telemetrie">
            <p>Le curseur se déplace sur les deux courbes. Cliquez sur un point du trajet ou utilisez les flèches du curseur de temps.</p>
            <div>Vitesse <strong id="mesure-vitesse"></strong></div>
            <svg id="trace-vitesse" viewBox="0 0 360 60" aria-hidden="true"></svg>
            <div>Position sur la route <strong id="mesure-voie"></strong></div>
            <svg id="trace-voie" viewBox="0 0 360 60" aria-hidden="true"></svg>
            <div><span id="mesure-distance"></span><span id="mesure-instant"></span></div>
            <p>Chaque tour dure 0,2 seconde. La voiture bleue suit une trajectoire fixée à l’avance. La ligne verte indique le passage calculé pour la voiture blanche.</p>
          </div>
        </details>
        <details id="direct-sortie"><summary>Voir la sortie du moteur</summary><samp tabindex="0"></samp></details><button type="button" class="petit-ecran" id="direct-vers-code">Revenir au code ↑</button>
      </div>
    </div>
    <dialog id="agrandi-sa" class="dialogue-direct" aria-labelledby="agrandi-titre"><div class="galerie-entete"><h2 id="agrandi-titre">Dessin</h2><button type="button" class="rond" aria-label="Fermer le dessin" data-clore>${icone("fermer")}</button></div><div id="agrandi-image"></div><div id="grand-lecteur"></div><p id="agrandi-bilan"></p></dialog>
    <p hidden id="direct-limites">Simulation pédagogique. Les positions sont fictives. La ligne verte relie les positions calculées par le programme. Aucun véhicule réel n’est connecté.</p>
    <div class="direct-fin"><a href="/formation?projet=programmes#libre">Écrire librement ${icone("suivant", 17)}</a>
    <a id="direct-lien" target="_blank" rel="noopener" href="/?programme=conduite#comprendre">Lien de l’exemple ${icone("lien", 17)}</a>\n    <button type="button" id="direct-export">Télécharger le fichier ${icone("bas", 16)}</button></div>
  </section>`;
}

const parcours = [
  [
    "Programmes et algorithmes",
    "Définissez des fonctions et des structures, parcourez des listes et des graphes. Utilisez des types génériques et vérifiez vos résultats avec des tests.",
    "Programmer",
    "/formation?projet=programmes",
  ],
  [
    "Fichiers et données",
    "Lisez un CSV, regroupez des mesures, convertissez du JSON et manipulez des dates, des durées et des montants décimaux.",
    "Manipuler des données",
    "/formation?projet=types",
  ],
  [
    "Réseau et services",
    "Déclarez une API HTTP, échangez en TCP, UDP ou WebSocket. Avec deux serveurs et PostgreSQL, retrouvez le même relevé météo après une coupure.",
    "Simuler la coupure",
    "/formation?projet=relais",
  ],
  [
    "Bases de données",
    "Décrivez des tables, reliez leurs lignes, filtrez une période et faites évoluer un schéma sur SQLite ou PostgreSQL.",
    "Interroger une base",
    "/formation?projet=echeances#selection",
  ],
  [
    "Automatisation et tâches",
    "Répartissez des calculs, traitez une file de messages ou reprenez un processus interrompu. Indiquez les fichiers et les opérations autorisés.",
    "Automatiser un traitement",
    "/formation?aide=automatisation",
  ],
  [
    "Intelligence artificielle",
    "Entraînez un petit classifieur, estimez une tendance ou détectez une anomalie. Les modèles intégrés sont spécialisés. Un agent peut enchaîner des outils autorisés.",
    "Essayer les modèles",
    "/formation?aide=ia",
  ],
  [
    "Règles et simulations",
    "Écrivez des conditions avec leurs exemples. Comparez deux versions sur les mêmes entrées et retrouvez la ligne qui a déterminé chaque résultat.",
    "Écrire une règle",
    "/formation#lecon-1",
  ],
  [
    "Compilation et outils",
    "Vérifiez un projet et lancez ses tests. Créez une application avec la machine SiAlors ou traduisez un calcul en C. Les éditeurs proposent des noms et des signatures.",
    "Explorer le compilateur",
    "/formation?projet=compilateur",
  ],
  [
    "Géométrie et dessin",
    "Calculez des coordonnées, explorez une fractale ou construisez une grille de pixels. La galerie traduit les nombres du programme en images que vous pouvez télécharger.",
    "Faire pousser un arbre",
    "/?programme=canopee#comprendre",
  ],
  [
    "Sciences et simulations",
    "Modélisez une trajectoire, faites évoluer une population de cellules ou explorez un relief à partir de calculs sur une grille.",
    "Changer la gravité",
    "/?programme=trajectoire#comprendre",
  ],
  [
    "Textes et compression",
    "Découpez des phrases, comptez les mots et manipulez les octets d’un texte UTF-8. Vérifiez qu’une décompression redonne bien le texte d’origine.",
    "Compresser une phrase",
    "/?programme=archive#comprendre",
  ],
  [
    "Dates et calendriers",
    "Trouvez le jour de la semaine, comptez les jours entre deux dates et distinguez une date civile d’une durée en secondes.",
    "Construire un calendrier",
    "/?programme=fevrier#comprendre",
  ],
];
const domaines = `<section class="large domaines-sa" id="exemples" aria-labelledby="domaines-titre">
  <div><p class="notation">Possibilités</p><h2 id="domaines-titre">Que peut-on<br><em>programmer ?</em></h2></div>
  <p class="description-domaines">Voici quelques pistes pour vos propres projets. Vous pouvez combiner les éléments du langage, par exemple lire des mesures, les analyser et publier le résultat dans une API.</p>
  <div class="champs-sa">${parcours.map(([titre, description, lien, url], i) => `<article><span class="numero-sa" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><div><h3>${titre}</h3><p>${description}</p><a class="texte-action" href="${url}">${lien} ${icone("suivant", 17)}</a></div></article>`).join("")}</div>
  <div class="direct-liens"><a class="bouton" href="/formation#projets">Tous les projets ${icone("liste", 18)}</a><a class="texte-action" href="/formation?exemple=liste">Les exemples commentés ${icone("suivant", 17)}</a></div>
</section>`;

const principe = `<section id="principe" class="large principe-sa"><div class="illustration-sa"><img src="/moteur-560.webp" srcset="/moteur-560.webp 560w, /moteur-1140.webp 1140w" sizes="(max-width: 760px) 90vw, 43vw" alt="" width="560" height="448" loading="lazy"></div>
<div><p class="notation">Le projet</p><h2>Un langage écrit<br><em>par passion.</em></h2>
<p>Nous avons créé SiAlors par passion pour les langages de programmation et par envie d’écrire nos propres projets en français. Le plaisir, c’est aussi de voir ce que chacun imagine avec les mêmes mots.</p>
<p>Le compilateur SIA2 est lui-même écrit en SiAlors. Il peut recompiler sa propre source. La machine qui exécute les programmes, une partie des vérifications et les pilotes système sont écrits en Go.</p>
<div class="direct-liens"><a class="texte-action" href="/formation?aide=pourquoi">Découvrir le langage ${icone("suivant", 17)}</a><a class="texte-action" href="https://github.com/Leghis/SiAlors/blob/main/compilateur/independant.sialors">Lire le compilateur ${icone("code", 17)}</a></div></div></section>`;

const questions = [
  [
    "Par où commencer ?",
    `Si vous débutez, <a href="/formation">la formation</a> vous guide depuis le premier affichage. Si vous programmez déjà, essayez les <a href="/formation?projet=programmes#libre">éditeurs</a>, le <a href="/formation?aide=guide">guide de syntaxe</a> ou la <a href="/langage.txt">référence complète</a>.`,
  ],
  [
    "Que peut-on exécuter dans le navigateur ?",
    `Les programmes de calcul, de texte et d’IA locale fonctionnent dans WebAssembly. Le navigateur peut vérifier un service, mais il ne lui donne ni port réseau ni base de données. Les neuf dernières étapes de programmation permettent aussi <a href="/formation#etape-46">d’exporter un calcul en C</a>. Utilisez <a href="/formation?aide=installer">le terminal</a> pour ouvrir un fichier, lancer un service ou compiler une application.`,
  ],
  [
    "Comment l’utiliser dans un projet existant ?",
    `Vous pouvez échanger des fichiers CSV ou JSON, appeler le programme dans un script ou connecter un service HTTP à votre serveur. <a href="/formation?aide=technique">Voir les commandes et les interfaces</a>.`,
  ],
  [
    "Faut-il utiliser l’intelligence artificielle ?",
    `Elle est facultative. Vous pouvez écrire des outils et des services avec les fonctions ordinaires. Les <a href="/formation?aide=ia">modèles locaux</a> ciblent des tâches précises et peuvent se tromper. Ils ne fournissent pas un assistant conversationnel généraliste.`,
  ],
  [
    "Est-ce adapté à mon application ?",
    `SiAlors est en développement. Essayez votre cas, vérifiez les bibliothèques nécessaires et <a href="/comparer">comparez les performances</a>. Pour une interface graphique complexe ou un environnement dépendant de nombreuses bibliothèques externes, gardez les outils déjà adaptés à votre projet. <a href="/formation?aide=securite">Examiner les permissions et les limites</a>.`,
  ],
];

const suite = `<section class="large questions-courtes" id="questions"><h2>Questions fréquentes</h2>
<div>${questions.map(([t, p]) => `<details><summary>${t}</summary><p>${p}</p></details>`).join("")}</div></section>
<section id="projet" class="large invitation"><p class="notation">Formation interactive</p><h2>Votre premier<br><em>programme.</em></h2><p>Trois lignes, directement dans votre navigateur.<br>Vous n’avez rien à installer.</p><a href="/formation" class="bouton">Commencer la formation ${icone("suivant")}</a>
<div class="sculpture"><video aria-hidden="true" muted playsinline loop preload="none" data-poster="/ruban.webp" width="800" height="800" data-src="/ruban.mp4"></video>
<button class="motion rond" type="button" aria-label="Lire l’animation"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="play" d="M7 4v16l13-8z"/><path class="pause" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg></button></div></section>`;
export const accueil = () =>
  couverture + essais() + domaines + principe + suite;
