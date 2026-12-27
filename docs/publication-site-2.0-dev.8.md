# Publication de SiAlors 2.0.0-dev.8

Le [site de SiAlors](https://sialors.ayinamaerik.workers.dev/) sert la version 47 du Worker statique `sialors` depuis le 27 décembre 2026 à 00 h 21 min 52 s UTC. Elle a reçu 100 % du trafic. Le [journal](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) porte la date locale de l’édition, le 26 décembre. L’accueil, la formation, la comparaison et la page d’erreur affichent `Version d’essai 2.0.0-dev.8`. Le lien du pied de page ouvre « Retrouver un reçu sur un autre hôte ».

## Refaire le parcours

1. [Retrouver le reçu](https://sialors.ayinamaerik.workers.dev/formation?projet=relais). Déposer les 6,25 mm de la station du Col sur Atlas. Faire tomber la connexion. Interroger Orion. Le reçu R17 réapparaît avec un seul dépôt. Laisser la réservation expirer, puis observer les deux tentatives et la seule livraison confirmée.
2. Rouvrir la ligne de la réponse tardive. La règle de réservation écarte le résultat d’Atlas. Modifier la génération et exécuter à nouveau. La ligne suivie, la réponse et le nombre de tests réussis aident à expliquer le changement.
3. Recommencer en choisissant « Non » pour la reconnaissance des doublons. Le service s’arrête sur « Livraison incertaine ». Vérifier le registre distant avant d’employer « Reçu retrouvé » ou « Absence confirmée ». Sous « Relire les étapes », télécharger le suivi JSON. Il contient le scénario fictif et ses lignes de référence. Le code saisi reste dans le navigateur.
4. [Exercices 43 à 45](https://sialors.ayinamaerik.workers.dev/formation#etape-43). Explorer la clé du dépôt, la fin d’une réservation et la cible autorisée. Le parcours rassemble désormais 45 programmes et 24 leçons sur les règles. La saisie propose des complétions dès la première lettre.
5. [Intégration à une application](../projets/services/relais/README.md). Télécharger le [service](https://sialors.ayinamaerik.workers.dev/exemples/station-relais.sialors), le [client Node.js](https://sialors.ayinamaerik.workers.dev/exemples/station-client.txt) et le [contrat OpenAPI](https://sialors.ayinamaerik.workers.dev/exemples/relais-openapi.json). La vérification dans le navigateur n’ouvre aucune connexion aux hôtes. Les mesures de panne proviennent du [banc privé](../banc/relais/README.md).

## Résultats vérifiés

| Contrôle | Observation |
| --- | --- |
| Manifeste | 455 fichiers publics pour 27 996 698 octets avant transport. Leurs contenus, types et en-têtes concordent avec la construction locale. Les 27 groupes d’en-têtes et les 136 règles de redirection ou de réécriture sont transmis à part. |
| Passage depuis la version 46 | 97 fichiers modifiés, 27 ajoutés et aucun retiré. Avec 13 adresses paramétrées, 110 anciennes empreintes ont reçu le contenu actualisé en HTTP 200, puis 110 empreintes à jour une réponse 304 sans corps. |
| Anciennes adresses | 136 trajets vérifiés. Les chemins inexistants, `/_headers` et `/_redirects` renvoient la page 404 prévue. |
| Moteur | Les octets du moteur téléchargé et décompressé concordent avec WebAssembly local. Les 28 projets du terminal sont reconnus, dont cinq services accessibles à la vérification dans l’éditeur de projets. Neuf programmes présentent des permissions. |
| Atelier | Sur Chrome, Firefox et WebKit, les deux issues d’un rapprochement, les trois règles, le service, le clavier, les erreurs et les téléchargements sont vérifiés. Les 28 décisions du navigateur concordent avec les deux lecteurs. |
| Calcul et réseau | 36 scénarios dans le comparateur. Les cinq tableaux de la [section réseau](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#relais) et leurs dix fichiers à télécharger distinguent les deux campagnes de décisions des huit séries de charge et de reprise. |
| Navigation | 2 035 vues de mise en page sans alerte. Sur 208 vues, axe-core n’a détecté aucune violation. 69 parcours sur six profils, 313 destinations de recherche sur trois formats et six profils tactiles émulés. Les tests incluent le mouvement réduit. |
| Saisie | 141 contextes, 13 éditeurs en ligne et 16 parcours. Clavier ou toucher, insertion, annulation et rétablissement. Hors ligne, cinq ateliers éditables et l’éditeur autonome acceptent les suggestions. |
| Distribution privée | 457 fichiers du site avec ses règles, l’éditeur et les six ateliers relus depuis le ZIP sur les trois navigateurs. 68 captures complémentaires et un album de 300 vues sur cinq formats, du téléphone de 320 px au bureau de 1 920 px. |

Lors d’une capture pleine page de l’éditeur autonome, Chrome a brièvement réduit la hauteur visible à un pixel. Le curseur est sorti de l’écran et les suggestions se sont fermées avant la validation. Le test photographie désormais la fenêtre visible pendant la saisie. Il contrôle la sélection de `doubler`, le focus et la validation par Entrée. Les douze essais à 320 et 1 360 px, avec et sans capture dans les trois navigateurs, ont réussi avec le même fichier autonome. Un contrôle supplémentaire a validé 36 complétions par Entrée ou Tab pendant des changements de largeur de fenêtre.

L’épreuve réseau utilise deux machines virtuelles Linux sur un seul Mac et une base PostgreSQL commune. La disponibilité d’un service en exploitation et la reconnaissance d’une clé par un tiers restent à établir pour chaque installation. Les comparaisons donnent les P99 défavorables et les répétitions dans le [bilan](bilan-2.0-dev.8.md). Les essais automatiques ne mesurent pas le temps d’apprentissage d’une personne.

## Accès direct pour les assistants

Les requêtes GET et HEAD ont réussi pour 191 documents. Le contrôle couvre aussi 46 pages ou parcours, 12 anciennes adresses et 14 chapitres. Les 252 requêtes avec en-têtes de lecteurs simulent leurs noms. Chrome, Firefox et WebKit ont chacun relu 12 textes sans JavaScript et 113 fichiers depuis une autre origine. Les contenus et les accents concordent.

Un lecteur web externe a refusé les cinq URL testées sous `workers.dev` malgré les lectures HTTP réussies. Le fichier [robots.txt](https://sialors.ayinamaerik.workers.dev/robots.txt) autorise la consultation. Le résultat ne permet pas d’identifier la règle d’accès du lecteur ni de garantir l’indexation par un tiers.

| Usage | Site | Dépôt |
| --- | --- | --- |
| Sommaire | [llms.txt](https://sialors.ayinamaerik.workers.dev/llms.txt) | [Copie texte](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.txt?v=2.0.0-dev.8) |
| Référence | [langage.txt](https://sialors.ayinamaerik.workers.dev/langage.txt) | [Copie texte](https://raw.githubusercontent.com/Leghis/SiAlors/main/langage.txt?v=2.0.0-dev.8) |
| Formation | [Onze chapitres](https://sialors.ayinamaerik.workers.dev/formation.txt) | [Copie texte](https://raw.githubusercontent.com/Leghis/SiAlors/main/docs/llms/formation.txt?v=2.0.0-dev.8) |
| Index | [llms.json](https://sialors.ayinamaerik.workers.dev/llms.json) | [Copie JSON](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.json?v=2.0.0-dev.8) |

Pour lire les textes sans accès au domaine, `npm run archive` depuis `site` produit aussi la pièce jointe `SiAlors-2.0.0-dev.8-Documentation-LLM.txt`. Les distributions locales, clés, certificats privés, bases et journaux du banc restent hors du Worker et du dépôt.

## Preuve de diffusion

| Élément | Valeur |
| --- | --- |
| Version 47 | `baa6d9a0-327e-46b6-a091-7ca2117a23d1` |
| Déploiement | `30159572-7dbc-4cab-ade4-004e49a391a4` |
| Version 46 précédente | `8ac0e476-548c-46bc-abe0-7b72717c43a7` |
| Déploiement précédent | `1a31399f-a915-493b-bf44-49e9d2cfb39e` |
| SHA-256 du moteur compressé | `8a30112949c7a63844976b395ffe6a67f266cd8b71a742000450072c4b190745` |
| SHA-256 du moteur WebAssembly | `28224c5418b4931770e5ad6c121941ac92bfb2b1e381636b355d201c18ad86c2` |

Depuis la racine des sources publiées, exécuter `make site`. Pour le contrôle du cache, régler `ANCIEN_SITE` sur une copie du dossier `site/dist` de la version 46. Les contrôles du domaine comparent l’édition installée à celle actuellement servie.

```sh
cd site
PUBLIC_URL=https://sialors.ayinamaerik.workers.dev npm run test:publication
export PUBLIC_URL=https://sialors.ayinamaerik.workers.dev
npm run test:lecture
node tests/cache-version.mjs
npm run test:rendus
node tests/tactile.mjs
node tests/regarder.mjs
npm run apercus -- --versionner
node tests/apercus.mjs
npm run test:depot
```

[Empreintes de la distribution](mesures/distribution-v2.json) · [Choix de conception](architecture-2.0-dev.8.md) · [Procédure détaillée](site.md).
