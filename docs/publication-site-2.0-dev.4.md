# Publication de SiAlors 2.0.0-dev.4

Le 26 décembre 2026 à 04 h 42 UTC, la version 39 du Worker statique `sialors` a reçu 100 % du trafic. Le [domaine existant](https://sialors.ayinamaerik.workers.dev/) sert la version d’essai **2.0.0-dev.4**. Le [journal](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog) s’ouvre sur « Un projet dans tous les outils ». La [version précédente](publication-site-2.0-dev.3.md) correspond au déploiement 38. La qualification de référence des distributions natives demeure celle de la [RC8](qualification.md).

## Origine de l’écart

Le correctif des liens et de l’encodage des documents des assistants avait été publié sur une copie de la refonte dev.3. La dev.4 complète restait dans le dossier de travail. Le HTML et le fichier de contenu du journal affichaient donc la bonne version de cette ancienne copie. Il fallait mettre en ligne la construction complète, y compris sa machine WebAssembly.

La feuille de route du journal s’arrêtait également à la série 1.0. Elle inclut désormais la 2.0 et son numéro d’essai. Une ancienne ancre conserve sa notice. Le lien du pied de page sans ancre rétablit la première édition, même dans le document déjà chargé. La date de la dev.4 et le bouton du [tarif à deux fichiers](https://sialors.ayinamaerik.workers.dev/formation?projet=types&etape=6) font partie de la fiche. Les références aux mesures de la dev.3 et de la RC8 restent datées.

## Contenu livré

- Les 319 ressources du manifeste représentent 17 933 771 octets avant compression HTTP. 51 fichiers existants ont changé et 10 ont été ajoutés. Les 84 règles d’en-têtes et 117 règles d’adresse sont conservées. Les deux fichiers qui les définissent ne sont pas téléchargeables.
- Le [comparateur](https://sialors.ayinamaerik.workers.dev/comparer?mesure=colis-absentes#mesures) conserve les 18 jeux de données et en ajoute quatre. Les [résultats détaillés](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#mesures-v2) donnent les deux séries sur les colis et les éditeurs, y compris les mesures défavorables. La seconde série est contrôlée sur les mêmes entrées et sorties.
- Le [sommaire des assistants](https://sialors.ayinamaerik.workers.dev/llms.txt), le [guide autonome](https://sialors.ayinamaerik.workers.dev/llms-full.txt), les onze exemples, [la référence](https://sialors.ayinamaerik.workers.dev/langage.txt), ses [onze chapitres](https://sialors.ayinamaerik.workers.dev/llms/chapitres.txt), la [grammaire](https://sialors.ayinamaerik.workers.dev/grammaire.txt) et le [sommaire JSON](https://sialors.ayinamaerik.workers.dev/llms.json) correspondent à la dev.4.
- Seuls les fichiers publics de la construction et les règles du site ont été transférés. Les exécutables natifs, la distribution privée, les journaux et les dossiers de travail restent locaux. Le domaine, la configuration d’exécution et l’entraînement expérimental sont inchangés.

## Contrôles sur le domaine

| Contrôle | Résultat observé |
| --- | --- |
| Comparaison HTTPS | 319 fichiers identiques aux octets locaux, types et en-têtes contrôlés. 117 anciennes adresses vérifiées, erreur 404 servie sans divulguer la configuration. |
| Cache | Sur les 51 ressources modifiées et 4 chemins avec paramètres dont le lien signalé, l’ancienne empreinte a provoqué une réponse 200 avec le nouveau contenu. La nouvelle a donné 304 dans les 55 cas. |
| Numéro et navigation | Chrome, Firefox et WebKit. Quatre pieds de page, entrée au clavier, sélection de la dev.3, rechargement de l’ancre, retour vers la dev.4, feuille de route, exécution du tarif JSON, sélection des villes absentes et ancienne adresse `/changelog`. Deux thèmes, 320 et 1 440 px. |
| Contre-épreuve | Dans une copie isolée, la remise en place de l’ancien HTML puis de l’ancien fichier du journal a fait échouer chaque contrôle attendu. Après restauration de la dev.4, les deux contrôles ont réussi. |
| Rendus | 60 parcours en clair et en sombre à 320, 768 et 1 440 px, soit 360 passages. Les 990 vérifications de largeur et de zoom incluent le journal ouvert et le comparatif. Axe a contrôlé 68 vues sans signalement. Cela ne constitue pas une certification d’accessibilité. |
| Interactions | Navigation au clavier, recherche, progression, erreurs de saisie et téléchargements. Six profils tactiles émulés. Les deux ateliers ont été rejoués sous Chrome, Firefox et WebKit. La galerie privée comprend 100 images examinables sans connexion. |
| Machine et exemples | Après décompression du fichier téléchargé, le WebAssembly est identique à celui compilé dans une copie isolée du projet. La reconstruction dans cette copie a reproduit les 319 ressources et les deux fichiers de configuration. Les deux lecteurs natifs ont contrôlé les exemples reçus. |
| Lecture directe | 106 documents en GET et HEAD, 37 pages ou parcours, 11 anciennes adresses, 11 chapitres et 56 lectures avec en-têtes simulés. Les trois navigateurs ont relu quatre textes sans JavaScript et 14 fichiers depuis une autre origine sans identifiants. |
| Archive hors connexion | Les 319 ressources, les règles d’en-têtes et d’adresse et les deux ateliers de l’archive extraite ont été contrôlés séparément. |

Lors du contrôle WebKit, Playwright ajoutait une feuille de style vide à chaque capture. WebKit refusait ce style en ligne. L’ouverture seule n’a produit aucune violation. La vérification de la console et les captures sont effectuées séparément, sans modifier les règles du site.

Un outil de consultation externe a refusé l’accès au domaine, y compris au journal. Les noms de robots simulés ne reproduisent pas l’infrastructure de chaque fournisseur. Pour un outil qui accepte les pièces jointes, `npm run archive` produit également `SiAlors-2.0.0-dev.4-Documentation-LLM.txt`. Ce fichier associe les mêmes textes que le guide, la référence et la grammaire servis en ligne.

## Reproduire le contrôle

Depuis le dossier `site`, avec les outils de l’édition et sa construction vérifiée, suivre le [protocole complet](site.md#publication-à-la-fin-de-chaque-tâche). Les contrôles de publication sont en lecture seule.

```sh
export PUBLIC_URL=https://sialors.ayinamaerik.workers.dev
npm run test:publication
NAVIGATEUR=firefox npm run test:version
NAVIGATEUR=webkit npm run test:version
unset PUBLIC_URL
npm run test:archive
```

| Fichier | SHA-256 |
| --- | --- |
| `formation.html` | `9007b23576335cf13e1d63f21262aad37ff9945aa60d4e545127bf735a01615d` |
| `ressources/aide-changelog.json` | `5219cf9305c2798eb3a868ad32d408810406a436d53530dd2293c5f0896bc4c8` |
| `moteur/langage.bin` | `990588edb07e89ae8e330789786e695c7d54d5abf92cd61e5a49b35839cc3186` |
| Machine décompressée | `020b6d1cf6179ee53d95c7914ef43bafc1895a133a36c61f279a97d23a56df96` |
| `langage.txt` | `d718867d29a000181a5e0268f5485184f69c4568e78b690735bb49bd2a1c785b` |

Les autres empreintes sont dans l’[inventaire de distribution](mesures/distribution-v2.json). En cas de retour à la version précédente, revalider le manifeste de l’édition rétablie et documenter l’écart avant le bilan.
