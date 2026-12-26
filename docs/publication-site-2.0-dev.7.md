# Publication de SiAlors 2.0.0-dev.7

Le 26 décembre 2026 à 21 h 18 UTC, le [site de SiAlors](https://sialors.ayinamaerik.workers.dev/) a reçu la version 45 du Worker statique `sialors` sur 100 % du trafic. La relecture de la configuration confirme le service direct des fichiers, les règles et l’absence de liaison à une base ou à un autre service. Les numéros d’édition concernent le langage. Les numéros du Worker concernent le déploiement.

## Ce que peut essayer un visiteur

1. Sur l’[accueil](https://sialors.ayinamaerik.workers.dev/#comprendre), ouvrir « Les 24 exemples ». Filtrer par domaine et niveau. Dans [l’île](https://sialors.ayinamaerik.workers.dev/?programme=relief#comprendre), remplacer 5 par 10 à la ligne 2. La surface émergée passe de 251 à 99 parcelles. Afficher le résultat du moteur pour lire les 361 valeurs, ou enregistrer le dessin en SVG. Le [métro](https://sialors.ayinamaerik.workers.dev/?programme=metro#comprendre) et [les huit reines](https://sialors.ayinamaerik.workers.dev/?programme=reines#comprendre) permettent d’observer d’autres algorithmes. La [déclaration HTTP](https://sialors.ayinamaerik.workers.dev/?programme=signal#comprendre) montre les permissions sans ouvrir de port.
2. Dans l’[éditeur libre](https://sialors.ayinamaerik.workers.dev/formation?projet=programmes#libre), sur une page vide, taper `p` et accepter `programme`. Tab avance dans le bloc. Ctrl + Espace fait réapparaître la liste. L’option Auto n’enregistre pas le code. Le catalogue et l’analyse sont locaux. Le moteur reste nécessaire pour vérifier le fichier.
3. La [formation](https://sialors.ayinamaerik.workers.dev/formation) réunit 42 étapes de programmation et 24 leçons sur les règles. Le [projet des échéances](https://sialors.ayinamaerik.workers.dev/formation?projet=echeances) distingue les deux moments d’une coupure simulée. Le filtre et les programmes modifiables s’exécutent dans WebAssembly. Pour les essais sur une base réelle avec données fictives, consulter la [procédure sur copie](../projets/services/echeances/README.md).
4. Le [comparateur](https://sialors.ayinamaerik.workers.dev/comparer) contient 33 scénarios chronométrés. La [page des données](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#donnees) sépare le temps de calcul d’une règle, la requête, l’arrêt et la restauration.
5. Depuis l’accueil, la formation, le comparateur et la page 404, le pied de page affiche `Version d’essai 2.0.0-dev.7`. Le lien ouvre le [journal sur cette édition](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog). Le moteur, le paquet npm, l’historique, la documentation et l’archive ont le même numéro.

## Vérifications du domaine et de la distribution

| Contrôle | Résultat observé |
| --- | --- |
| Périmètre | 428 fichiers du manifeste, 27 733 961 octets avant transport. Les 26 groupes d’en-têtes et les 133 règles de redirection ou de réécriture sont transmis à part. Les 428 réponses sont identiques aux fichiers attendus. |
| Anciennes adresses | Les 133 adresses et la page d’erreur sont vérifiées. Les liens vers les activités conservent la sélection. |
| Cache depuis la dev.6 | 94 ressources modifiées, 75 ajoutées, aucune retirée. Avec dix adresses à paramètres, les 104 anciens identifiants de cache rendent la nouvelle ressource. Les 104 nouvelles empreintes permettent une réponse 304 sans corps. |
| Navigation | 68 parcours sur six profils. 304 destinations de recherche sur trois formats. 30 recherches guidées. Six profils tactiles émulés, avec rotation et reprise. |
| Présentation | 1 760 configurations de largeur et de zoom, dont 320 px et le texte agrandi à 200 %. 188 vues sans violation détectée par axe-core. Thèmes clair et sombre, clavier et réduction du mouvement. 58 captures complémentaires sur cinq tailles. Ces essais ne constituent pas un audit humain d’accessibilité. |
| Exemples | 24 programmes avec deux entrées chacun. Les deux lecteurs natifs et WebAssembly concordent. Les valeurs, les représentations, les erreurs, les brouillons, les champs modifiables et les exports sont contrôlés dans Chrome, WebKit et Firefox. |
| Saisie | 12 éditeurs en ligne et 15 parcours par navigateur. 119 cas d’analyse contextuelle. Premier caractère, import, champs et paramètres, propositions sur demande, navigation, annulation et rétablissement. |
| Projets et comparaison | 27 projets, cinq services, neuf programmes à permissions, 23 sorties et neuf diagnostics identiques. Sept contrôles d’isolement. Les exemples affichés en quinze langages ont produit les 90 réponses attendues. |
| Mode local | Archive extraite avec les 428 ressources et les deux fichiers de règles. Cinq ateliers autonomes et `Editeur.html` essayés hors connexion dans les trois navigateurs. L’album de revue contient 26 vues sur cinq formats et deux thèmes, soit 260 PNG et leurs liens de téléchargement. |

WebKit a signalé une injection de style lors d’une capture automatique de l’atelier à deux fichiers. Le message a été reproduit au moment de la capture, y compris avec le curseur conservé. Le parcours a ensuite réussi sans capture. La politique du site garde `style-src 'self'`. La nouvelle relecture des captures attend aussi le décodage des images visibles après un saut à une section.

## Lecture sans interface

Les requêtes GET et HEAD ont contrôlé 177 documents, dont [la référence](https://sialors.ayinamaerik.workers.dev/langage.txt), [la grammaire](https://sialors.ayinamaerik.workers.dev/grammaire.txt), [le sommaire](https://sialors.ayinamaerik.workers.dev/llms.txt), [le cours](https://sialors.ayinamaerik.workers.dev/formation.txt), [le catalogue des programmes](https://sialors.ayinamaerik.workers.dev/llms/panorama.txt) et [l’index JSON](https://sialors.ayinamaerik.workers.dev/llms.json). La référence est aussi disponible en treize chapitres, le cours en onze. Le guide fournit 19 programmes complets. Les contrôles couvrent 45 parcours, onze anciens liens et 189 lectures avec des en-têtes simulés. Chrome, WebKit et Firefox ont chacun lu dix textes sans JavaScript et 99 fichiers depuis une autre origine.

Le lecteur web externe employé pour une contre-vérification a refusé les cinq adresses testées sous `workers.dev`. Cela ne permet pas d’en déduire le comportement d’un autre assistant. La [copie du sommaire sur GitHub](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.txt?v=2.0.0-dev.7) propose la [référence](https://raw.githubusercontent.com/Leghis/SiAlors/main/langage.txt?v=2.0.0-dev.7), le [cours](https://raw.githubusercontent.com/Leghis/SiAlors/main/docs/llms/formation.txt?v=2.0.0-dev.7) et [la galerie](https://raw.githubusercontent.com/Leghis/SiAlors/main/docs/llms/panorama.txt?v=2.0.0-dev.7). Pour figer une édition, remplacer `main` par l’identifiant de sa révision. Si les deux domaines sont filtrés, la pièce jointe privée `Documentation-LLM.txt` contient le guide, la référence et la grammaire.

## Vérifier ou retrouver la version

Après `make site`, lancer les commandes suivantes depuis `site`. Pour le test du cache, `ANCIEN_SITE` doit désigner le dossier `site/dist` de la dev.6. Le contrôle du dépôt nécessite que la branche ait été publiée.

```sh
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

| Étape | Traces de diffusion |
| --- | --- |
| Version active | `b8b49a1d-4987-46a9-875d-15868412b6b5` |
| Déploiement | `ebbed863-ee81-493a-8856-a3e5561b937c` |
| Version précédente du Worker | 44, `7537b2e4-8d62-46be-b435-73215aa44b33` |
| Dernière version de la dev.6 | 41, `b244ffe6-0a05-4d37-873a-bafa4ef018ec` |
| Moteur WebAssembly décompressé | `c6bf9bb22a82e83b126b07e434301e966a1f307686f4618acfbe3c61c5c32edd` |

Les versions intermédiaires 42, 43 et 44 ont diffusé successivement la nouvelle présentation, la formation et la galerie. La 45 complète l’aide à la saisie, les sélecteurs et les explications. Un retour du Worker ne touche pas aux bases d’une application. Après toute bascule, relancer les mêmes contrôles avec les fichiers de la version retenue. Les exécutables, les archives, l’album, les relevés d’exploitation, les jetons et les données privées sont exclus du Worker.

[Inventaire et empreintes](mesures/distribution-v2.json) · [Bilan de la tâche 4](bilan-2.0-dev.7.md) · [Protocole du site](site.md).
