# Site, atelier et mise en ligne

Le site public se trouve sur [le Worker SiAlors](https://sialors.ayinamaerik.workers.dev). Le projet Cloudflare porte le nom `sialors` sur le sous-domaine existant `ayinamaerik.workers.dev`. Il ne comprend ni compte utilisateur, ni base de données, ni code serveur de traitement des dossiers.

La [dev.9](relecture-2.0-dev.9.md) permet de suivre un trajet simulé depuis la consigne jusqu’à la courbe de vitesse, de modifier les 25 programmes, puis de construire un premier calcul autonome. Le parcours et la référence distinguent les opérations du navigateur de celles du terminal.

La [dev.8](#reprise-dun-service-dans-la-dev8) permet de suivre une mesure de pluie après une coupure, d’exécuter trois règles et de vérifier un service dans le navigateur. Les essais avec deux hôtes et une base partagée se déroulent sur un réseau privé.

La [publication du parcours de relecture](publication-ia-boutique.md) ajoute trois situations à la comparaison des 78 messages de la boutique. Elle précise la ligne retenue pour chacun et conserve les résultats du moteur 2.0.0-dev.7.

## Démarrage local

Depuis la racine du dépôt, `make site` construit les deux lecteurs, le moteur WebAssembly et le site statique. Avec Go, Node.js et npm installés, exécuter ensuite les commandes suivantes.

```sh
cd site
npm start
```

Ouvrir [l’accueil local](http://127.0.0.1:4173/). Sur Mac, après construction, le fichier `site/Ouvrir SiAlors.command` ouvre aussi le navigateur. Le serveur écoute uniquement sur la boucle locale. Les fichiers du site complet nécessitent HTTP. Le moteur des exercices utilise WebAssembly et DecompressionStream. Il est chargé au premier essai ou à l’ouverture d’un atelier qui s’exécute automatiquement. Le serveur reprend les types de contenu, les en-têtes et les redirections de la construction.

Le [site public](https://sialors.ayinamaerik.workers.dev/) propose la version d’essai 2.0.0-dev.9. Le [journal des versions](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) s’ouvre sur la version en cours, y compris après la consultation d’un ancien numéro. Chaque édition reste accessible directement par son ancre. Les notes des éditions antérieures décrivent la version publiée à leur date. Voir [le contrôle du déploiement](publication-site-2.0-dev.8.md), [le périmètre et les essais de compréhension](refonte-site.md), [les conventions d’interface](../site/DESIGN.md) et [les versions du langage](editions.md).

## Trois pages et des activités

| Entrée | Usage | Fichiers à modifier dans `site/` |
| --- | --- | --- |
| `/` | Explorer les 25 programmes, choisir une valeur et observer son effet | `contenu/accueil.mjs`, `contenu/panorama.mjs`, `src/accueil.mjs`, `src/galerie.mjs`, `src/conduite.mjs`, `src/dessins.mjs`, `src/accueil.css` |
| `/formation` | Apprendre, reprendre un exercice et pratiquer sur un projet | `contenu/formation.mjs`, `src/cours.mjs`, `src/cours.css`, `src/premiers.mjs`, `src/formation.mjs` |
| `/comparer` | Lire deux programmes, changer la valeur et consulter les essais chronométrés | `contenu/comparer.mjs`, `src/langages.mjs`, `src/comparer.mjs`, `src/comparer.css` |

`contenu/cadre.mjs` fournit la barre de navigation, le pied et la recherche. La préférence de thème est mémorisée localement. `build.mjs` produit les trois documents, leur plan de site et un document d’erreur. `contenu/ressources.mjs` construit l’index, les redirections et les activités détaillées à partir des gabarits du projet. Le navigateur reçoit le détail demandé sous forme de JSON local. Il réutilise les contrôles de lecture, les sélecteurs et les éditeurs existants. Les documents de référence affichent un seul sujet à la fois. Le numéro d’édition apparaît dans le pied.

- Sur l’accueil, `/?programme=canopee#comprendre` ouvre directement l’arbre. Le nom du fichier, sans extension, désigne l’exemple. `exemples/panorama/` conserve les programmes. `verifier-panorama.mjs` fabrique les aperçus et compare les deux entrées avec les lecteurs natifs. `npm run test:panorama` les vérifie aussi avec le moteur WebAssembly et contrôle les dessins, le clavier et les téléchargements. Les fichiers ne sont pas copiés depuis un éditeur utilisateur.
- Les liens `/formation#etape-1` à `#etape-54` et `/formation#lecon-1` à `#lecon-24` ouvrent directement le bon exercice. `#depart` prépare les conditions, `#exemple-libre` prépare les tests, `#integration` produit un fichier de décisions, `#projets` regroupe les défis. Les solutions des bases sont dans `src/bases.mjs`. Les règles et explications sont dans `src/lecons.mjs` et `src/pedagogie.mjs`.
- Les indices déjà validés restent dans `sialors.bases.1` et `sialors.appris.04`. Conserver l’ordre existant ou migrer ces indices lors d’un changement de structure. La reprise du parcours et celle de chaque chapitre tiennent compte des exercices validés. Les brouillons du cours restent en mémoire dans le document actif. Le rechargement les efface. Les outils avancés conservent leurs progressions propres.
- Les exemples (`?exemple=liste` ou `?exemple=reservation`), le travail libre (`?projet=programmes`), les règles (`?projet=atelier&cas=reservation`) et l’aide (`?aide=guide#debut`) s’ouvrent dans Formation. Le paramètre `libre=1` de l’atelier de réservation compare le maintien d’une place libre avec la règle initiale sur les trois groupes de l’accueil.
- La sixième étape de `/formation?projet=types&etape=6` permet de modifier le module de tarif et le programme, puis d’enregistrer les deux sources et le résultat typé. Tout changement retire le résultat précédent. Les étapes 1 à 5 conservent leurs numéros.
- Le comparateur accepte par exemple `/comparer?langage=go&exemple=salle&choix=1`. `/comparer#mesures` ouvre les essais sur fichiers. Les campagnes détaillées restent accessibles dans `/comparer?mesures=performances#duel`. Le graphique reprend les 18 cas de `docs/mesures/flux-v2.json`, les quatre cas de `destinations-v2.json`, les quatre mesures de calcul et de rapport issues de `avis-v2.json`, les quatre scénarios de `vigilance-temps-v2.json`, les trois cas de `donnees-v2.json` et les trois cas de `decisions-relais-v2.json`. La comparaison des dev.7 et dev.8 sur les 18 fichiers historiques emploie séparément `latences-v2.json`. [Protocole du banc](../banc/README.md).
- Les anciennes adresses, y compris les formes en `.html`, rejoignent leur activité par redirection 302 ou par réécriture. Pour `/atelier`, `/programmes` et `/performances`, une réécriture interne 200 sert le bon document en conservant la requête. Avant d’ouvrir l’activité, `src/theme.js` rétablit l’adresse de l’activité en gardant les paramètres reconnus. `/#essai` rejoint l’exercice des six demandes.
- Pour ajouter une ressource, renseigner sa famille, son intitulé et ses termes de recherche puis tester l’arrivée depuis la loupe. Conserver les identifiants des sections publiées. `src/navigation.mjs` charge l’index à la demande. `src/recherche.mjs` compare les mots sur l’appareil.

Les exemples utilisent des données fictives. Les programmes, la recherche et les simulations restent dans le navigateur. Le travail de l’atelier est isolé dans un Worker. Les réponses périmées sont ignorées, la modification du programme ou du tableau retire la capacité simulée. Le code des cas se trouve dans `src/cas.mjs` et `contenu/projets.mjs`. Leurs situations en français sont dans `contenu/situations.mjs`. Après modification du langage, suivre le protocole des éditions pour synchroniser les exemples et leurs quatre témoins.

## Vérifications du site

Depuis `site/`, après `make site` à la racine, utiliser Chrome et les commandes suivantes. `make verifier` et `make verifier-v2` à la racine couvrent aussi les exercices et les programmes du projet.

```sh
npm test
CAPTURES=1 npm run test:rendus
npm run apercus
npm run test:langages
npm run test:llms
npm run archive
npm run test:archive
NAVIGATEUR=webkit npm run test:archive
NAVIGATEUR=firefox npm run test:archive
npm audit
```

`npm test` contrôle la documentation LLM, la recherche, la navigation, la progression, les simulations, les six programmes SiAlors du comparateur en WebAssembly, le téléchargement et les graphiques. Pour les deux autres moteurs de navigation, installer les navigateurs Playwright correspondants localement, puis utiliser `NAVIGATEUR=firefox node tests/site.mjs` et `NAVIGATEUR=webkit node tests/site.mjs`. Les contrôles de rendu couvrent les dimensions, le zoom et deux thèmes. Ils examinent aussi les liens entrants, les ancres de l’index et la correspondance entre la ligne exécutée et les situations des fiches. L’analyse axe-core et les planches de captures sont dans `site/test-results/`. Compléter ces mesures par une vérification visuelle, au clavier et au toucher.

La commande `test:langages` compile ou interprète les sources affichées. Elle demande les deux lecteurs de SiAlors, Python 3, Node.js avec prise en charge des annotations TypeScript, Go, un JDK, le SDK .NET, C11, C++17, Swift, Ruby, Lua, Dart, Perl et Bash. Pour un sous-ensemble, utiliser par exemple `npm run test:langages -- sialors python javascript go`. Ces tests vérifient les réponses des programmes, sans les chronométrer. Les contrôles de `test:archive` s’exécutent avec le moteur de navigation indiqué par `NAVIGATEUR`. Ils ouvrent les six ateliers et l’éditeur en mode hors ligne et échouent si une ressource distante est demandée.

## Relecture visuelle

La commande `npm run apercus` génère des captures de trente situations sur cinq écrans, en clair et en sombre. Elles montrent notamment le lot avec des villes vides, l’export du tarif, la correction dans le module, la perte de la réponse sur Atlas, la reprise sur Orion, la règle de réservation, la livraison incertaine et le journal des versions. Le fichier `bin/Apercu-SiAlors.html` réunit les 300 vues avec leurs polices et permet de récupérer un PNG sans connexion. Les vues individuelles se trouvent dans `bin/apercus/`. Avec `npm run apercus -- --versionner`, le nom du fichier et celui du dossier portent le numéro de l’édition pour conserver les vues précédentes. Pour reconstruire l’album à partir des captures existantes de cette version, ajouter `--assembler` après `--versionner`. Vérifier les images et téléchargements avec `node tests/apercus.mjs` hors connexion. Ce document de revue reste en dehors de la distribution publique. Pour refaire la carte de partage avec le logo, les polices et le S d’origine, exécuter `npm run partage` avant de reconstruire le site.

## Copie transportable du site

`npm run archive` reconstruit le site puis prépare `bin/SiAlors-site-<version>.zip` et `bin/SiAlors-<version>-Documentation-LLM.txt`. Le second fichier réunit le guide autonome, la référence et la grammaire. On peut le joindre à une conversation si le lecteur externe ne peut pas consulter le domaine. Décompresser l’ensemble dans un nouveau dossier. Avec Node.js, utiliser le lanceur Mac ou `node serveur.mjs` depuis ce dossier. L’éditeur `Editeur.html`, l’essai anonyme facultatif `Essai.html` et les six ateliers `Relais.html`, `Echeances.html`, `Vigilance.html`, `Avis.html`, `Colis.html` et `Remboursement.html` sont autonomes, y compris sans Node.js. Ils s’ouvrent directement depuis le disque. Aucune installation de modèle n’est requise.

Seuls les actifs recensés, les deux fichiers de configuration, le serveur local, le lanceur, la notice, l’éditeur, l’essai de priorité et les six ateliers autonomes entrent dans cette archive. `test:archive` compare les octets de chaque ressource extraite, les types HTTP et la politique de sécurité, puis rejoue les téléchargements et les exercices avec le réseau désactivé pour les huit fichiers HTML autonomes. Cette archive contient le site. Le paquet des compilateurs suit sa procédure d’édition séparée.

## Publication à la fin de chaque tâche

Le propriétaire a demandé la publication complète après chaque tâche, sauf consigne contraire. Avant le bilan, contrôler l’édition proposée dans le pied de page, la première fiche du journal, sa feuille de route, sa date et ses exemples, puis vérifier l’atelier, les mesures, les documents des assistants et la version qui reçoit le trafic. Conserver la version précédente pour permettre un retour. Le site statique reste indépendant de toute diffusion des paquets privés.

La première publication a utilisé le connecteur Cloudflare et l’API [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/direct-upload/). Le projet ne contient ni clé ni jeton. Seul le contenu de `site/dist/` est destiné au serveur.

1. Lancer `make verifier`, examiner la liste des fichiers, puis générer le manifeste depuis `site/` avec `node manifeste.mjs`. Ce script prépare un inventaire local et ne publie rien.
2. Créer une session de téléversement pour le Worker existant. Fournir uniquement les champs hash et size de chaque entrée du manifeste. Envoyer les fichiers demandés dans les groupes retournés avec leur type MIME. Les en-têtes de `_headers` et les règles de `_redirects` sont des paramètres de configuration séparés du manifeste. Voir la [documentation des redirections statiques](https://developers.cloudflare.com/workers/static-assets/redirects/).
3. Préparer une version statique sans module principal avec le jeton de fin de session. Relire le traitement HTML automatique, la page 404 dédiée et les règles `_headers` et `_redirects` de cette version. Confirmer que la version active n’a pas changé pendant la préparation, basculer le trafic puis relire le déploiement à 100 %. En cas de divergence, corriger le site et reprendre les contrôles. Aucun domaine supplémentaire, accès au dépôt ou secret n’est nécessaire.
4. Depuis `site/`, exécuter les contrôles publics après publication. Vérifier notamment les destinations de `/debuter`, `/cas/support`, `/atelier?cas=reservation` et `/performances#duel` avec les paramètres et ancres attendus. Comparer les réponses du domaine avec les octets du manifeste, les en-têtes, le plan du site et le numéro dans le pied.

```sh
export PUBLIC_URL=https://sialors.ayinamaerik.workers.dev
unset CAPTURES
npm run test:publication
npm run test:lecture
npm test
node tests/types.mjs
node tests/retours.mjs
for navigateur in firefox webkit; do
  for test in site favoris version types retours avis vigilance echeances relais completion panorama; do
    NAVIGATEUR="$navigateur" node "tests/$test.mjs"
  done
done
node tests/tactile.mjs
node tests/bases.mjs
node tests/programmes.mjs
node tests/atelier.mjs
node tests/parcours.mjs
node tests/animation.mjs
node tests/edition.mjs
node tests/natif.mjs
node tests/agents.mjs
node tests/edition10.mjs
node tests/services.mjs
node tests/defis.mjs
npm run test:rendus
npm run apercus -- --versionner
```

`test:publication` lit les fichiers HTTPS sans authentification et les compare à la construction locale. Il vérifie aussi les anciennes adresses, le document 404, les en-têtes, les versions et la machine WebAssembly décompressée. Les deux lecteurs natifs contrôlent les exemples du guide téléchargé après comparaison des fichiers. L’index de recherche téléchargé doit être identique au fichier testé. Le contrôle des projets rejoue les exemples, diagnostics et refus dans le moteur public. Le test des favoris rejoue ensuite la sélection et le calcul dans le navigateur. `npm run test:version`, inclus dans `npm test` et `npm run test:publication`, contrôle les quatre pieds de page, la sélection du journal, les liens historiques, la feuille de route et le passage au projet à deux fichiers. Avec WebKit, laisser `CAPTURES` désactivé pendant les contrôles de console. Playwright ajoute un élément de style temporaire à chaque capture sur ce moteur. Le navigateur le refuse en application de la politique du site. Conserver les contrôles d’erreur et la politique active. Les images de revue se prennent séparément. Pour les contrôles de rendu, `tests/reprise.mjs` simule les pannes uniquement sur la boucle locale. Les autres scripts de `test:rendus` et les captures suivent `PUBLIC_URL`. Retirer cette variable pour revenir au serveur local.

## Rendus

Les fichiers servis sont déjà fournis. Pour reproduire la scène sur Mac, utiliser Blender 5.3 et FFmpeg avec x264. Les calculs de rendu peuvent être longs. Les commandes suivantes se lancent depuis la racine du projet. Le paramètre GPU active le moteur Metal sur une machine compatible.

```sh
cd creation
mkdir -p rendus
GPU=1 ./rendre 880 5 2 0 120 ruban
./film
GPU=1 ./rendre 896 6 2 1 1 image
cp rendus/image.png ../site/public/ruban.png
for i in 5 6 7
do
  ./rendre 752 12 "$i" 0 1 "verre$i"
  cp "rendus/verre$i.png" ../site/public/
done
```

Le site utilise la version encodée, une affiche WebP et trois vues fixes. Les polices et leurs licences sont hébergées sur le même domaine. Le navigateur reprend le mouvement après retour à l’écran si le visiteur ne l’a pas interrompu.

## Notes d’édition antérieures à la refonte

Les indications d’interface et les chemins de ces essais sont historiques. Les activités correspondantes utilisent désormais les adresses des trois pages décrites plus haut.

### Essais de la 0.7

Le [parcours des agents](https://sialors.ayinamaerik.workers.dev/agents) charge le programme public de réclamation dans un Worker. Le même pilote Go simule les transitions dans un registre en mémoire avec une clé de session. La page IA compare deux règles du même moteur local. Les 78 messages fictifs, leurs étiquettes, les prédictions et les résultats à deux seuils sont disponibles sur la page. Le formulaire exécute chaque nouvelle saisie dans le navigateur.

Le test `node tests/agents.mjs` vérifie le parcours, la relecture, le refus, les modifications, les droits retirés, la reprise puis son doublon, les réglages de la boutique et les traces dans l’atelier. La formation conserve les positions précédemment stockées et ajoute quatre exercices, puis une mise en pratique de l’accord.

### Essais de la 0.6

La page IA charge une règle publique, écrit le message dans une cellule CSV échappée et utilise le moteur WebAssembly dans un Worker. Le texte saisi ne rejoint aucune API. Le score et la décision viennent de la trace et du bilan. Le tableau reprend les résultats de `scripts/evaluer_ia.py`. Le projet d’achats utilise `CompilerProjet` avec deux fichiers fournis en mémoire. Les huit attentes externes ne changent pas lorsqu’on modifie les exemples dans le programme. Les boutons d’export produisent des fichiers locaux.

Le serveur HTTP du produit, les identités, les secrets et les dépôts sont exclus de la publication. Les fichiers de démonstration ne contiennent que des données fictives. La nouvelle page de projet est accessible depuis la formation et la fiche des achats.

### 0.7.1 · essais à ressources égales et contrôle linguistique

`contenu/defis.mjs` prépare des agrégats issus de `docs/mesures`. Les 16 jeux du duel avaient initialement deux budgets CPU, deux programmes et deux statistiques. Avec la RC7, le parcours propose également deux processeurs logiques. Chaque chiffre est recalculé au build. La page IA charge seulement la règle publique de l’assistance après une interaction. Les saisies sont envoyées au Worker de la page. Les six langues se consultent sur des résultats enregistrés. Aucun modèle MASSIVE ni aucune phrase de ce corpus ne sont présents sur le site. `tests/defis.mjs` contrôle les tableaux, les boutons, les seuils, les requêtes, les erreurs de chargement et le rendu aux cinq largeurs.

### 0.8 · programmes autonomes

Le parcours `/programmes` est lié à la formation, à la page d’accueil et au guide. Les sept programmes viennent de `site/contenu/programmes.mjs` et des fichiers sous `projets/programmes`. Le Worker lance le même compilateur en WebAssembly. Les quatre exercices ont une seconde situation indépendante de la première réponse. Le navigateur conserve les numéros des exercices réussis, les modifications restent dans la page jusqu’à son rechargement. Seul un téléchargement demandé explicitement produit un fichier.

Lancer `node tests/programmes.mjs` dans le dossier du site. Cette commande teste les réponses, la sélection du nombre de lignes, une erreur, l’export et les exercices sur cinq largeurs. Pour conserver les images de contrôle, ajouter `CAPTURES=1` devant la commande. Le comparatif `/performances#mesures08` indique les résultats des quatre programmes et propose les données brutes.

### 0.9 · De la simulation au service local

La page `/services` exécute l’action du modèle `projets/services/boutique/principal.sialors` dans le moteur WebAssembly. Le navigateur simule la base, la concurrence et le reçu d’une demande répétée. Le parcours explique le rôle, l’échec de la transaction, la clé de demande et l’ordre des messages. Le thème et les numéros d’exercices réussis peuvent être mémorisés. La photo de la lampe a été générée pour cet atelier. Les cinq sources téléchargeables sont les fichiers SiAlors du projet.

Les mesures réseau de `/performances#reseau09` proviennent des deux séries du banc et des relevés de repos. Le site ne mesure pas les serveurs du visiteur. `node tests/services.mjs` vérifie cette page et l’atelier à cinq largeurs. Le test fonctionne aussi avec `PUBLIC_URL=https://sialors.ayinamaerik.workers.dev`. Le test `node tests/boutique.mjs` concerne uniquement l’application locale construite dans un répertoire temporaire. Il n’envoie rien au site. Le serveur de boutique et ses clés ne doivent jamais être copiés dans le répertoire public.

### 1.0 · Composants et parcours

Le guide explique les quatre parties de la ligne qui définit le stock. Le menu « Apprendre » possède un identifiant propre, distinct de la section d’exercices. Les 24 leçons de base sont complétées par quatre exercices de programmation, quatre exercices de service, quatre d’achat et quatre de compilation. La progression est locale au navigateur. Le guide, les fiches, le simulateur et les exercices ont des rôles distincts. Le premier expose le vocabulaire, les fiches montrent les conséquences, le simulateur permet d’agir et les corrections expliquent pourquoi une réponse convient.

Les exemples associent l’approche progressive des [premiers pas de MDN](https://developer.mozilla.org/fr/docs/Learn_web_development/Getting_started), la manipulation directe du [tour de Go](https://go.dev/tour/welcome/1) et la lecture d’exemples complets de [Rust by Example](https://doc.rust-lang.org/rust-by-example/). Le contenu, les illustrations et les exercices ont été réalisés pour SiAlors.

`src/lecture.mjs` produit des nœuds texte, sans injecter la source comme HTML. Les exemples gardent les espaces et les numéros dans des couches distinctes. L’éditeur de programmes et celui du compilateur appellent le formateur du moteur compilé en WebAssembly. `src/choix.mjs` adapte les listes avec prise en charge du clavier. `contenu/ateliers.mjs` compose les deux ateliers, le tableau des erreurs et les résultats du banc. Les chronométrages sont lus dans les relevés de la distribution.

La page `/decision` charge le programme public du magasin. Le navigateur appelle les fonctions de calcul sans monter de base et sans ouvrir le réseau du service. `/compilateur` utilise le compilateur SIA2 sous WebAssembly. Il inclut une prévision avec une journée exceptionnelle et un refus de lecture de fichier. Les vues `/ia#terrain` et `/performances#duel-interne` présentent les relevés publics agrégés et les différences entre compilation et exécution. Les tableaux réagissent à la sélection sans requête réseau supplémentaire.

Depuis le dossier site, `node tests/edition10.mjs` vérifie les deux ateliers et huit exercices. `CAPTURES=1 node tests/pages.mjs` vérifie les 52 pages, les identifiants, les ancres, les lignes retenues et les débordements. Les planches de contrôle restent dans `test-results`. Les navigateurs et les téléphones physiques des utilisateurs restent à valider.

### RC7 · Comparer le coût d’une modification et la régularité d’un service

Le temps affiché dans l’ouverture des performances vient de la médiane du support à quatre processeurs logiques dans `duel.json`. Le sélecteur et le tableau complet utilisent aussi `deux.json`. Les chiffres des éditions 0.9 et 1.0 restent dans le protocole historique. Pour les petites règles, ouvrir le détail du fichier signé afin de distinguer `courtes.json` et `editions.json`. Ces protocoles ont des sources identiques, avec des conditions d’édition différentes.

La page assemble les séries de `rafales.json` et `continu.json` pendant la construction. Les durées individuelles n’ont pas besoin d’être téléchargées pour afficher le graphique. Le premier jeu décrit six phases de charge et le second les quartiles de 24 P99. La variation du trafic est indépendante du nombre de processeurs. Les boutons sont utilisables par tabulation puis Entrée ou Espace. Les lecteurs d’écran disposent du nom de la phase, du nombre de clients et du résultat en texte.

Les deux exercices `equipes` et `report` du guide reprennent les fichiers effectivement comparés dans les quatre langages. Les vérifier aussi sur l’exécutable produit après reconstruction du compilateur, sans accorder d’accès au fichier de données puis en accordant seulement ce droit.

### RC8 · Du premier affichage au projet connecté

Le bouton principal mène à `/debuter`. Le cours `contenu/debuter.mjs` décrit 18 étapes. `src/bases.mjs` et `src/premiers.mjs` séparent l’interface des programmes d’essai. L’atelier `/programmes` ouvre un premier affichage et propose le mode libre. La page `/formation` conserve le parcours des décisions. Les identifiants des progrès déjà enregistrés restent stables. Les permissions réseau du projet météo ne sont pas accordées depuis le navigateur.

Après construction, `node tests/bases.mjs` contrôle les solutions, les variantes et les limites. Revoir l’en-tête et les exercices sur téléphone avec les deux thèmes et au clavier. Les exemples accessibles dans la référence doivent rester lisibles lorsqu’on ouvre un fichier texte directement. Le serveur local applique les déclarations de `public/_headers`. Vérifier séparément la réponse HTTP publique après envoi des [fichiers statiques Workers](https://developers.cloudflare.com/workers/static-assets/).

## Documentation directe des modèles de langage

Le [point d’entrée](https://sialors.ayinamaerik.workers.dev/llms.txt) distingue la version documentée du moteur exécuté dans les ateliers. Le [guide autonome](https://sialors.ayinamaerik.workers.dev/llms-full.txt) se lit sans HTML. Le [sommaire JSON](https://sialors.ayinamaerik.workers.dev/llms.json) fournit les lignes, les liens et les empreintes des exemples. Les copies publique et locale de la dev.8 présentent les mêmes vingt-trois exemples, les quatorze chapitres de la référence et les onze parties de la formation. Les lignes commencent à 1 dans le guide UTF-8. Pour retrouver un exemple, partir de `ligne` et lire jusqu’à la ligne de fermeture du bloc Markdown, exclue. Garder le saut de ligne final pour calculer SHA-256. Les URL `/llms/langage.txt` et `/llms/grammaire.txt` suivent la version du guide. `/langage.txt` et `/grammaire.txt` suivent le moteur des ateliers.

Le contenu de `site/contenu/guide-llm.md` est un gabarit. La commande `npm run guide` construit le site, produit `docs/guide-llm.md` avec les exemples résolus et actualise les textes GitHub à la racine et dans `docs/llms`. La commande `node guide-depot.mjs` vérifie le contenu du dépôt sans accès au réseau. `npm run test:lecture` contrôle dans Chrome, Firefox et WebKit douze textes sans JavaScript et les fichiers de l’index depuis une autre origine. La variable `PUBLIC_URL` permet de rejouer le contrôle sur le site publié. Une fois la branche `main` publiée, `npm run test:depot` dans `site/` vérifie toutes les destinations textuelles du dépôt en GET et HEAD, sans compte. Chaque texte doit correspondre à sa copie locale. `site/llms.mjs` résout les exemples directement depuis la référence et les projets et contrôle l’édition. `site/acces-llms.mjs` produit des parties de 12 Kio au plus, les réunit dans le [sommaire court](https://sialors.ayinamaerik.workers.dev/llms/chapitres.txt) et maintient les adresses historiques. Chaque fichier est servi avec son type et son encodage. Le plan du site et les liens de l’en-tête HTML annoncent les documents sans exécution de script. Depuis la racine de la distribution, `python3 -B scripts/verifier-llms.py` vérifie ces documents dans `site/dist` avec les deux lecteurs du paquet. Les services sont vérifiés sans démarrer d’écoute réseau.

### Lecture directe sur GitHub

Le [sommaire du dépôt](../llms.txt) pointe sur des textes publics. Le [guide](../llms-full.txt) reprend les mêmes exemples que le site, avec des liens bruts vers le dépôt. Le [sommaire JSON](../llms.json) associe les chemins du site aux fichiers du dépôt. Il distingue les documents dans `ressources` des solutions lisibles dans `parcours`. Chaque entrée a sa propre adresse, sa taille en octets et son empreinte SHA-256. Le sommaire ne contient pas sa propre empreinte. Les adresses qui désignent la même pièce partagent un fichier.

- Dans la dev.9, 205 adresses de documents, sommaire compris, et 49 parcours possèdent une voie de lecture directe. Pour l’accueil, la comparaison et la formation, les textes conduisent au guide de démarrage, au protocole ou à l’exemple exécutable correspondant. Les ateliers interactifs restent disponibles sur le site et dans l’archive.
- Les 40 [fiches](llms/cas) reprennent les explications du site. La lecture d’une fiche ne lance aucun programme. Les règles, les CSV et les contrats déjà présents dans le dépôt sont utilisés à leur emplacement d’origine. Le contrôle natif rejoue les 111 lignes expliquées et les 150 dossiers des lots avec les deux lecteurs.
- Les [quatorze chapitres](llms/chapitres.txt) redonnent [la référence complète](../langage.txt) sans séparateur ajouté. Les liens sont adaptés à GitHub. Le champ `ligne` pointe sur le titre dans la référence complète.
- Conserver le paramètre `?v=` et le numéro de l’édition dans les liens GitHub du README et des documents générés. Il permet de renouveler une réponse en cache chez un lecteur externe. La branche `main` reste évolutive. Pour retrouver une révision précise, utiliser son identifiant de commit. Le test public compare les 229 fichiers en GET et HEAD avec et sans le paramètre.
- Après une modification des textes, des exemples, des parcours ou du README, exécuter `npm run guide` depuis `site/`. Examiner les différences. Un fichier devenu inutile dans `docs/llms` est signalé pour vérification. Utiliser `node guide-depot.mjs` et `python3 -B ../scripts/verifier-llms.py` pour vérifier la copie sans réseau. Après envoi sur `main`, vérifier le contenu public avec `npm run test:depot`.

### Préparer une documentation pour une autre édition

Pour préparer uniquement la documentation d’un site plus ancien, prendre une extraction de confiance de l’édition en ligne, après avoir vérifié son inventaire. La destination doit être neuve.

```sh
node site/preparer-llms.mjs ../publication/SiAlors/site/dist ../copie-avec-guide
python3 -B scripts/verifier-llms.py ../copie-avec-guide ../reference-rc8/SiAlors
```

Pour tester les quatre exemples communs sur la RC8, indiquer en deuxième argument son dossier, qui contient les deux exécutables. L’opération reste locale. Comparer les inventaires avec la version publiée. Vérifier les textes, les exemples autorisés, leurs en-têtes, les anciennes adresses et le plan du site. Vérifier la version déployée avant de publier puis relire les octets publics, les types MIME, l’encodage et la politique de sécurité. Contrôler à nouveau les exemples sur les fichiers reçus. Comparer aussi l’accueil, la référence historique et la machine WebAssembly avec les fichiers de l’édition conservée.


Depuis `site`, `npm run test:llms` vérifie les liens, les requêtes GET et HEAD, l’encodage, la lecture interorigine sans identifiants, les empreintes et la reconstruction intégrale du texte. La variable `PUBLIC_URL` est réservée au contrôle du domaine publié depuis la construction correspondante. Les agents de lecture sont simulés par leurs en-têtes. L’accès d’un service externe dépend également de ses propres règles.

## Atelier de la dev.4

`/formation?projet=types&etape=6` ouvre le calcul et le module du tarif. Une erreur sélectionne le fichier, la ligne et le symbole. L’éditeur conserve séparément les deux sources pendant la visite. Une nouvelle saisie retire le précédent JSON. Le téléchargement ne modifie pas la précision des valeurs. Le navigateur ne peut ouvrir ni port ni base. Il ne lit aucune URI du disque. Les fichiers fournis qui ne sont pas importés restent sans effet.

`/comparer?mesure=colis-absentes#mesures` sélectionne le lot qui ne remplit que trois groupes. Les 18 séries historiques gardent leurs identifiants. Quatre mesures ont été ajoutées. L’interface adapte le nombre de lots et garde les résultats où un autre langage est plus rapide.

Après construction, `node tests/projets.mjs` vérifie les deux pilotes et WebAssembly. Tester `node tests/types.mjs` et `node tests/retours.mjs` avec les trois moteurs de navigateur, puis sur les fichiers autonomes. Les deux campagnes de mesures des éditeurs et des colis sont accessibles depuis [les résultats détaillés](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#mesures-v2). Les preuves du contrôle du moteur et des ateliers sont consignées dans le [compte rendu du déploiement](publication-site-2.0-dev.4.md).

## Atelier de la dev.5

L’adresse [projet avis](https://sialors.ayinamaerik.workers.dev/formation?projet=avis) ouvre les retours. Le paramètre `metier=support` ou `metier=achats` ouvre directement le second métier ou le contrôle d’une commande. L’ancre `#expliquer` rejoint un exercice chronométré facultatif depuis les résultats détaillés. Aucune réponse ni durée ne quitte le navigateur.

- `contenu/avis.mjs` relit les sources des exercices et les CSV contrôlés par le terminal. `src/avis.mjs` confie les trois opérations au moteur du site. La règle et les faits sont ceux de dossiers fictifs, conservés uniquement en mémoire.
- `tests/avis.mjs` confronte les rapports WebAssembly à ceux des deux lecteurs natifs, y compris les lignes inchangées. Les seize téléchargements par écran sont espacés d’au moins 175 ms, car Chrome peut interrompre les enregistrements au-delà de dix demandes par seconde sur le poste d’essai. Chaque fichier est vérifié. Le test change le motif, insère une ligne, ajoute un cas avant le dernier choix et propose un nouveau seuil dans l’éditeur. Il vérifie la correction après une erreur de syntaxe ou de schéma, simule une pièce manquante, vérifie le clavier et les téléchargements, contrôle le retour sur le reçu et coupe le réseau pour les fichiers autonomes. Il teste la reprise après une indisponibilité du moteur sur le serveur local.
- Les deux campagnes sont accessibles dans [Performances](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#avis-v2). Le comparateur garde les 22 identifiants existants et ajoute les durées de calcul et d’écriture du JSON sur les retours et le support.
- L’index de documentation indique les URL des quatre contrats OpenAPI. Ces exemples statiques ne donnent accès à aucune base. Une autre copie de la référence est disponible dans [les sources publiques](https://github.com/Leghis/SiAlors/blob/main/docs/langage.md). Le fichier joint `Documentation-LLM.txt` reste disponible en cas de filtrage du domaine par un client externe.

Depuis `site`, une fois le moteur et les paquets construits, exécuter les commandes suivantes.

```sh
node tests/avis.mjs
node hors-ligne.mjs ../bin/avis.html --avis
node tests/avis.mjs ../bin/avis.html
npm run archive
npm run test:archive
```

Pour Firefox et WebKit, utiliser `NAVIGATEUR=firefox` puis `NAVIGATEUR=webkit`. Le test d’archive vérifie également les ateliers des colis et du remboursement, et la concordance exacte des textes pour les assistants.

### Vérifier le retour depuis une ancienne version

Après publication, depuis `site`, indiquer à `ANCIEN_SITE` le répertoire `site/dist` extrait de la distribution précédente. La commande `PUBLIC_URL=https://sialors.ayinamaerik.workers.dev ANCIEN_SITE=/chemin/precedent/site/dist node tests/cache-version.mjs` contrôle les empreintes HTTP de chaque fichier modifié et des dix parcours avec paramètres. L’ancien identifiant doit obtenir le nouveau contenu intégral. Le nouvel identifiant doit obtenir une réponse 304 vide.

## Atelier de la dev.6

- [Prévoir les retours](https://sialors.ayinamaerik.workers.dev/formation?projet=vigilance) est un exercice avancé de la formation. Le paramètre `activite=reclamation` ouvre directement le second cas. Les quatre scénarios de planning conservent les 23 derniers relevés. La valeur du jour est modifiable. La courbe distingue mesure et hypothèse. Le texte et le JSON donnent les valeurs, la méthode et la ligne de la règle.
- Le registre en mémoire disparaît avec le Worker. L’atelier n’utilise ni modèle distant ni client de messagerie. Pour tester une expiration, le pilote de démonstration peut avancer de cinq minutes. La reprise vérifie le droit à nouveau. Le contre-exemple fictif C062 montre que deux avis peuvent tous les deux choisir une mauvaise destination. Le test inversé est une panne simulée, absente des mesures.
- Vérification locale depuis `site` avec `npm run test:vigilance`. Vérification autonome avec `node hors-ligne.mjs ../bin/vigilance.html --vigilance` puis `node tests/vigilance.mjs ../bin/vigilance.html`. Chaque passage teste 320, 390, 768, 1 024 et 1 440 pixels, les deux thèmes, le clavier et les mouvements réduits. Le test en ligne interrompt aussi le téléchargement du moteur avant de réessayer. Les contrôles tactiles changent l’orientation entre visa et expiration.
- Le [tableau des erreurs](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#vigilance) présente les alertes, les délais et les résultats sur les mêmes messages. Les 26 identifiants antérieurs du comparateur sont conservés. Les quatre nouveaux sont `ia-volume`, `ia-vigilance`, `ia-messages` et `ia-concordance`. [Preuve de publication](publication-site-2.0-dev.6.md).

## Données et édition dans la dev.7

- [Après la coupure](https://sialors.ayinamaerik.workers.dev/formation?projet=echeances) illustre deux arrêts possibles du service et le choix de l’opérateur. Le registre initial est une simulation. Le filtre sur cinq dossiers et le calendrier modifiable passent dans le moteur WebAssembly. Le fichier autonome correspondant est `Echeances.html`.
- Le [comparatif](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#donnees) distingue le calcul de trois nouvelles règles, les lectures SQL et les reprises. Vérifier la date et les montants aux limites. Le passage de la dev.6 à la dev.7 ne doit supprimer ni les anciens relevés ni les clés de progression des exercices.
- Les 12 zones de code du site partagent `src/suggestions.mjs` et `src/completion.mjs`. Le catalogue de `vocabulaire.mjs` est construit à partir du moteur et des modules standard. Les suggestions utilisent les déclarations précédentes et les fichiers visibles du projet. Le CSV et le texte des messages restent à l’écart. Les paramètres incomplets ne sont jamais exécutés par l’aide. La commande d’exécution reste Ctrl ou ⌘ + Entrée.
- Les suggestions apparaissent dès une lettre pertinente. La préférence Auto est locale. Pour terminer une instruction sans aide, fermer avec Échap. Ctrl + Espace ou Compléter demande une liste au curseur. Un bloc inséré peut être parcouru avec Tab et Maj + Tab. Une touche de composition ou un collage ne doit ni déclencher une insertion ni récrire le document. Lors des contrôles, vérifier l’annulation et le rétablissement sur WebKit.
- Dans `site`, lancer `npm run test:completion` et `npm run test:echeances` pour chaque moteur de navigateur. Le test de l’archive vérifie les cinq ateliers hors connexion, dont quatre avec éditeur, ainsi que `Editeur.html` sur un projet de deux fichiers. Les commandes `npm run test:rendus` et `node tests/regarder.mjs` incluent les nouvelles pages. Les vues sont relues à partir de 320 pixels et avec zoom du texte.
- Le sommaire direct du dépôt comprend 177 ressources texte et 45 parcours, dont 37 fiches de trois décisions. La référence se recompose à partir de 13 chapitres. `/formation.txt` donne accès aux 11 chapitres du cours. `/llms/panorama.txt` renvoie aux programmes de la galerie. Les URL de la branche publique portent la version afin de distinguer les réponses mises en cache. Le guide autonome contient 19 exemples. Ils sont extraits et vérifiés par les deux lecteurs.
- Pour les [en-têtes des fichiers statiques](https://developers.cloudflare.com/workers/static-assets/headers/), chaque extension du répertoire des exemples utilise une règle commune. `entetes.mjs` gère le joker du serveur local et du test de publication. L’origine de lecture est ouverte uniquement sur les ressources publiques prévues. Vérifier type, encodage UTF-8, absence de défi et corps des fichiers sur le domaine déployé puis sur les adresses de secours GitHub. [Preuve de publication](publication-site-2.0-dev.7.md).

## Reprise d’un service dans la dev.8

- L’éditeur de la station porte à 13 le nombre d’éditeurs avec suggestions en ligne. Les six ateliers autonomes restent séparés de l’éditeur de fichiers. Cinq ateliers permettent la saisie et la complétion du code.
- Le sommaire du dépôt recense 191 documents, index inclus, et 46 parcours. La référence compte 14 chapitres. Les 11 chapitres de formation et les 23 exemples du guide se lisent sans JavaScript. Le [client Node.js](../projets/services/relais/client.mjs) complète le cinquième contrat OpenAPI. Le traitement des quantités reste exact au millionième.
- [Exercice 43](https://sialors.ayinamaerik.workers.dev/formation#etape-43), puis 44 et 45. Chaque programme dispose d’une variante, d’une lecture ligne par ligne et d’une explication de la réponse. L’avancement garde sa clé locale. Le total inclut les 45 exercices et les 24 leçons.
- [Projet de station](https://sialors.ayinamaerik.workers.dev/formation?projet=relais). `contenu/relais.mjs` assemble le récit, les sources, le schéma et les temps des deux essais. `src/relais.mjs` suit les étapes, met à jour les quatre compteurs et ouvre la ligne de la règle. Le changement de fichier conserve le brouillon. Le bouton de téléchargement dans « Relire les étapes » donne un JSON limité au scénario fictif, aux lignes exécutées et aux compteurs. Le navigateur écarte les brouillons de cette exportation. La vérification du service dans le navigateur n’ouvre ni base ni port. Les données du relevé, le registre, les machines et le récepteur de ce dessin sont fictifs.
- [Comparaison des décisions](https://sialors.ayinamaerik.workers.dev/comparer?mesure=relais-transmission#mesures) et [observations sur le réseau](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#relais). Ne pas mélanger le débit des machines virtuelles et les temps en mémoire. Les essais de charge et les exercices utilisent des sources distinctes. Les données chiffrées restent en texte.
- Le [fichier du service](https://sialors.ayinamaerik.workers.dev/exemples/station-relais.sialors), les trois règles et leurs CSV, le [contrat](https://sialors.ayinamaerik.workers.dev/exemples/relais-openapi.json) et les séries de mesures sont publics. `llms/exemples/observatoire.sialors` désigne ce service. Le nom court `llms/exemples/relais.sialors` conserve son sens historique de workflow. `acces-llms.mjs` convertit les liens de la référence en adresses directes. Ne jamais substituer une page de navigation à un fichier texte.
- `npm run test:relais` exerce la reprise automatique, les deux décisions après vérification manuelle, les trois règles et le service. `node hors-ligne.mjs ../bin/relais.html --relais` puis `node tests/relais.mjs ../bin/relais.html` répètent l’exercice hors connexion. `npm run test:rendus` couvre aussi les zones de code, le cours et les tableaux. Les 36 situations du comparateur sont vérifiées en médiane et au P95.
- Après la publication, [vérifier le journal et les textes](publication-site-2.0-dev.8.md), y compris depuis un autre domaine et avec les ressources en cache de la dev.7. La distribution publique contient des fichiers statiques. Les deux machines, les certificats, le récepteur et PostgreSQL restent propres au banc de qualification.

## Applications et simulation dans la dev.9

- [Conduite](https://sialors.ayinamaerik.workers.dev/?programme=conduite#comprendre) est la première des 25 démonstrations. Le [programme](../exemples/panorama/conduite.sialors) calcule positions, signaux et choix. La scène et les instruments relisent sa sortie. Les 51 réglages sont rejoués dans `tests/conduite.mjs`. La [relecture](relecture-2.0-dev.9.md) consigne la question posée par chaque exemple et sa variante.
- [Étapes 46 à 54](https://sialors.ayinamaerik.workers.dev/formation#etape-46). Le lecteur apprend à simuler avant d’extraire le calcul. `tests/progression.mjs` parcourt les 17 chapitres, contrôle les rappels et les deux sources à exporter. Hors publication, il compare aussi le C du navigateur à la commande du poste. Un service, un droit ou un type non admissible conservent la voie SIA2.
- [Comparaison](https://sialors.ayinamaerik.workers.dev/comparer?mesure=distribution-piste#mesures). Les trois nouvelles règles disposent chacune de trois situations. Pour les commandes de construction et les mesures des deux cibles, consulter [le protocole](../banc/distribution/README.md).
- Le contrôle de publication vérifie les deux séries d’applications, les données de la simulation, les trois manifestes de paquets et les six essais. Les archives privées, le VSIX et le kit de participation restent hors du manifeste du Worker. Le site présente leurs limites et les résultats techniques.
- L’archive locale contient aussi `Essai.html`. Vérifier les deux ordres, le respect de la lecture seule, l’abandon, l’aide et la structure de l’export avec `node tests/essai.mjs ../bin/essai.html`. Les deux archives locales, celle du site et celle de développement, ont des inventaires distincts.
