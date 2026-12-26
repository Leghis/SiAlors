# SiAlors 2.0.0-dev.3 en ligne

> Historique de la refonte et du correctif de lecture. Le [déploiement de la dev.4](publication-site-2.0-dev.4.md) a pris la suite.

Le 26 décembre 2026, le propriétaire a demandé de publier la refonte présentée en local et de l’ouvrir aux retours des utilisateurs. [Accueil](https://sialors.ayinamaerik.workers.dev/), [Formation](https://sialors.ayinamaerik.workers.dev/formation) et [Comparer](https://sialors.ayinamaerik.workers.dev/comparer) restent les trois entrées du site.

Le site et son moteur WebAssembly utilisent la version d’essai 2.0.0-dev.3. Le code du moteur provient du repère `v2.0.0-dev.3` au commit `006773c` de la branche `developpement/2.0`. Cette publication du site ne change ni la qualification du langage, ni les paquets natifs de la RC8, ni les campagnes de mesures. Les relevés historiques gardent leur version d’origine.

## Déploiement

Le Worker statique existant conserve son nom, son domaine et sa date de compatibilité. Seuls les 280 fichiers publics de `site/dist` sont servis. Les en-têtes et les règles d’acheminement sont transmis à part. Les notes de visite, le dépôt, les captures de contrôle, les exécutables natifs, les journaux et l’archive locale sont exclus du site.

| Version Cloudflare | État observé le 26 décembre, en UTC |
| --- | --- |
| 33 | Site précédent et ateliers 1.0.1-rc.8. Point de retour avant la refonte. |
| 34 | Refonte en ligne à 02 h 07. Certains anciens favoris perdaient le choix du cas. |
| 35 | Correction en ligne à 02 h 12. Version active sur 100 % du trafic lors de la vérification. |

Une redirection vers une adresse contenant déjà une requête remplaçait les paramètres des anciens favoris. Désormais, 100 anciennes adresses redirigent en HTTP 302 et six conservent l’adresse le temps de restituer le bon document en HTTP 200. Ces dernières couvrent les programmes, l’atelier et les performances, avec et sans extension. Le navigateur reprend les paramètres utiles avant d’initialiser l’activité. Le serveur local reproduit ce comportement.

## Refaire la démonstration

1. Depuis [la salle](https://sialors.ayinamaerik.workers.dev/#comprendre), passer de douze à treize invités. La ligne 5 propose de chercher une autre salle. L’ancien [favori avec une place de marge](https://sialors.ayinamaerik.workers.dev/atelier?cas=reservation&libre=1) montre que seul le groupe G12 change de réponse.
2. Ouvrir [la formation](https://sialors.ayinamaerik.workers.dev/formation) et exécuter le premier exemple. Modifier le message pour afficher « Bonjour Léa ». Le résultat et la progression restent consultables après rotation de l’écran.
3. Dans [l’atelier Colis](https://sialors.ayinamaerik.workers.dev/formation?projet=types), choisir la cinquième étape « Un tarif », puis « Essayer une erreur ». Le moteur refuse des centimes à la place de grammes. Remettre `Grammes` à la place de `Centimes` dans l’appel de la fonction et relancer. 400 g donnent 290 centimes. La suppression de la branche de vérification de la pesée produit aussi un diagnostic.
4. Dans [Comparer](https://sialors.ayinamaerik.workers.dev/comparer?langage=python&exemple=salle&choix=1), lire la même règle en SiAlors et en Python. Les temps présentés plus bas proviennent de programmes distincts exécutés sur fichiers.

## Vérifications terminées

| Contrôle | Résultat |
| --- | --- |
| Contenu réellement servi | 280 réponses identiques aux fichiers contrôlés, après traitement des adresses canoniques. Types MIME et en-têtes de sécurité conformes. Les 106 routes historiques et la réponse 404 ont été contrôlées. |
| Fidélité au moteur | Nouvelle compilation WebAssembly depuis les sources, identique à la copie locale et au fichier public décompressé. Les outils natifs `sialors` et `siac` ont contrôlé les neuf exemples du guide récupéré après vérification des octets. |
| Parcours principaux | Chrome, Firefox et WebKit à 320, 390, 768, 1 024 et 1 440 px. Exécution, correction, progression, recherche, navigation, export, comparaison et graphiques. |
| Ateliers de la 2.0 | Colis et Remboursement dans les trois navigateurs, cinq configurations chacun. Contrôles des sorties, des refus, des tests en échec, de la reprise et de la correspondance des exports avec les lecteurs natifs. |
| Toucher et changement d’orientation | Six profils émulés en portrait et paysage avec Playwright. iPhone SE, iPhone 15, iPad Mini, iPad Pro 11, Galaxy S24 et Pixel 9. Le brouillon, le choix et la progression ont été conservés. |
| Rendu et navigation | 715 contrôles de dimensions et de grossissement de texte, de 320 à 2 560 px et jusqu’à 200 %. 60 parcours à trois largeurs dans les deux thèmes. 234 destinations de recherche ouvertes à chacune des trois largeurs. |
| Accessibilité | Aucune violation détectée par axe-core sur 44 vues. Contrôle au clavier, réduction des mouvements, pause et reprise de l’animation. Les coupures de réseau et les réponses retardées ont été simulées localement. |
| Comparateur | 90 réponses vérifiées localement à partir des programmes affichés, en SiAlors et dans 14 autres langages. Les six programmes SiAlors du comparatif ont aussi été exécutés par le moteur du site public. |
| Copie hors ligne | Archive extraite et vérifiée séparément. 282 fichiers de construction, deux ateliers autonomes rejoués sans réseau. Les 60 vues de la galerie proviennent du site public et restent consultables hors ligne. |

Ces vérifications portent sur des navigateurs automatisés et des formats d’écran émulés. Elles ne constituent ni un essai sur des appareils physiques ni une évaluation de la compréhension par des utilisateurs. La [trame de première visite](refonte-site.md) complète les contrôles. La fiche PDF locale et son QR code mènent à l’accueil public. Aucun formulaire de collecte ni service de suivi n’a été ajouté au site.

## Empreintes SHA-256

| Fichier | Octets | Empreinte |
| --- | ---: | --- |
| [Moteur public compressé](https://sialors.ayinamaerik.workers.dev/moteur/langage.bin) | 2 420 343 | `80d01f8b27956be8d3c92be5c2dbaa201d87ffe850a5e57ae2ed8c3098c61761` |
| WebAssembly décompressé | 8 912 444 | `a3f39a494d10c06a1622d278dab5895953ffadad08b0aac03c68ac2b8d01947e` |

Pour reproduire les contrôles, suivre la [procédure du site](site.md#publication-à-la-fin-de-chaque-tâche). La commande `npm run test:publication` exige une adresse HTTPS explicite. Elle procède en lecture seule et compare les octets avant de faire analyser les exemples téléchargés par les outils natifs.

## Accès des modèles de langage · Correctif du 26 décembre

Le propriétaire a signalé qu’un assistant ne pouvait pas lire `/langage.txt`. Avant la correction, une requête directe obtenait le texte avec le code 200. Les 11 liens relatifs vers les exemples du dépôt et deux notes se terminaient en erreur 404. Le plan ne citait que les trois entrées HTML. L’accès en lecture depuis une autre origine n’était pas déclaré sur les documents.

La version 36, déposée pour contrôle, n’a reçu aucun trafic. Les en-têtes et les redirections manquaient dans les paramètres retournés. La version 37 a rétabli ces règles et ajouté les documents à 03 h 57 UTC. Un contrôle dans un navigateur anglophone sans JavaScript a révélé que certains fichiers texte courts étaient lus en Windows-1252. La version 38, active à 100 % à 04 h 00 UTC, corrige les en-têtes UTF-8. Le moteur reste **2.0.0-dev.3**. La dev.4 reste une édition d’essai privée.

| Point d’entrée public | Usage |
| --- | --- |
| [Référence complète](https://sialors.ayinamaerik.workers.dev/langage.txt) | Texte UTF-8 du moteur des ateliers, 95 102 octets |
| [Sommaire par chapitres](https://sialors.ayinamaerik.workers.dev/llms/chapitres.txt) | Dix parties de 12 Kio au plus, lisibles séparément |
| [Index](https://sialors.ayinamaerik.workers.dev/llms.txt) et [guide complet](https://sialors.ayinamaerik.workers.dev/llms-full.txt) | Versions, exemples fictifs et programmes accessibles individuellement |
| [Sommaire JSON](https://sialors.ayinamaerik.workers.dev/llms.json) | Liens, lignes, octets et empreintes de contrôle |
| [Référence du guide](https://sialors.ayinamaerik.workers.dev/llms/langage.txt) et [grammaire](https://sialors.ayinamaerik.workers.dev/llms/grammaire.txt) | Version du guide. La [grammaire des ateliers](https://sialors.ayinamaerik.workers.dev/grammaire.txt) suit la version du site. |

Les liens figurent dans le code HTML initial et les documents dans le [plan du site](https://sialors.ayinamaerik.workers.dev/sitemap.xml). Les requêtes publiques simples ne demandent ni JavaScript ni authentification. La lecture interorigine des fichiers documentaires et des exemples ne transmet aucun identifiant. La concaténation des parties restitue la référence du guide à l’octet près. Les anciens chemins rejoignent les exemples fictifs autorisés ou deux synthèses publiques. Les dossiers internes restent hors du manifeste.

- Sur le domaine public, les 309 fichiers correspondent à la construction vérifiée. Contrôle des 117 routes, de la page absente et des huit favoris. La machine WebAssembly décompressée et les mesures de la refonte sont inchangées.
- Le contrôle des lecteurs couvre 103 documents obtenus par GET et HEAD, 37 pages et parcours, les 11 anciens chemins ainsi que 56 lectures avec sept noms de clients simulés. Les neuf exemples du guide reçu sont vérifiés par les deux lecteurs natifs de la dev.3.
- Les en-têtes simulés ne reproduisent ni les adresses réseau ni les politiques de chaque fournisseur. Un lecteur web externe a continué de refuser le domaine, y compris l’accueil. Les essais démontrent la disponibilité HTTP observée. Ils ne garantissent pas l’indexation ou l’accès depuis chaque assistant.
- L’empreinte SHA-256 de `/langage.txt` est `95a7d4dbfeaed3792cf0de1c69485ce4c9cd2a01e1c780ec5fea49bcead9c92e`. Les fichiers du site sont conservés dans l’archive distincte `SiAlors-site-2.0.0-dev.3-LLM.zip`. Le guide, la référence et la grammaire publics sont aussi réunis dans `SiAlors-2.0.0-dev.3-Documentation-LLM.txt` pour un assistant qui accepte les pièces jointes.

Pour reproduire ces contrôles, utiliser les fichiers de l’édition publique avec ses exécutables et le script de [lecture directe](../site/tests/llms.mjs). Comparer les empreintes avant de tester les exemples. Les règles d’en-têtes et de redirection doivent apparaître intégralement dans la configuration de la version préparée. La publication des fichiers statiques emploie les champs `assets.config._headers` et `assets.config._redirects`.
