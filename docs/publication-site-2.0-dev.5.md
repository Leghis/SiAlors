# Publication de SiAlors 2.0.0-dev.5

Le 26 décembre 2026 à 07 h 25 UTC, la version 40 du Worker statique `sialors` a reçu 100 % du trafic sur le [site public](https://sialors.ayinamaerik.workers.dev/). Les quatre pieds de page ouvrent la fiche « Expliquer un changement de règle » dans le [journal des versions](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog). La [dev.4](publication-site-2.0-dev.4.md) correspond au déploiement 39.

## Du reçu au dossier qui change de circuit

Dans l’[atelier des reçus](https://sialors.ayinamaerik.workers.dev/formation?projet=avis), le retour de 100 € à J30 suit la revue simplifiée de la ligne 6. Quand la règle inclut le seuil, la ligne 5 l’enverrait en vérification. Le reçu, la règle d’origine et les faits restent intacts. Avec un seuil de 101 €, les dossiers R2 et R5 changent de circuit. Le tableau distingue les changements d’action, de motif, de branche et de ligne. Le rapport JSON conserve aussi les dossiers inchangés.

- Le [support](https://sialors.ayinamaerik.workers.dev/formation?projet=avis&metier=support) utilise six tickets, dont deux deviendraient prioritaires. Les [achats](https://sialors.ayinamaerik.workers.dev/formation?projet=avis&metier=achats) montrent le cas d’une commande de 2 600 € avec deux accords distincts.
- Le [comparateur](https://sialors.ayinamaerik.workers.dev/comparer?mesure=avis-retours-calcul#mesures) passe de 22 à 26 situations chronométrées. Les [mesures des avis](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#avis-v2) distinguent le calcul de l’écriture du JSON. Les [fichiers et le stockage](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#mesures-v2) conservent les deux campagnes séparées, y compris les ralentissements.
- Les trois ateliers autonomes contiennent le moteur WebAssembly. L’atelier du site n’ouvre aucune base de service. Les comptes d’application, les jetons, les journaux, les bases et les binaires Mac restent en dehors des ressources publiées.

## Intégrité de la publication

Les 335 ressources de la construction représentent 22 592 641 octets avant compression HTTP. Par rapport à la dev.4, 56 ressources ont changé et 16 ont été ajoutées. Le manifeste, les 91 règles d’en-têtes et les 119 règles d’adresse proviennent de la même construction. Les fichiers qui définissent ces règles ne sont pas téléchargeables.

| Vérification | Résultat |
| --- | --- |
| Site servi | 335 fichiers reçus en HTTPS identiques aux fichiers locaux. Types, en-têtes et machine décompressée vérifiés. Les adresses inconnues et les deux fichiers de configuration reçoivent la page 404. |
| Cache | 63 anciennes empreintes écartées, dont sept URL avec paramètres. La première demande reçoit le contenu actuel en HTTP 200. Avec l’empreinte actuelle, 63 réponses HTTP 304. |
| Journal | Retour depuis une fiche plus ancienne, rechargement de son ancre et ouverture depuis l’accueil, Formation, Comparer et la page 404. Deux thèmes à 320 et 1 440 px dans Chrome, Firefox et WebKit. |
| Essai avec une ancienne version | Dans une copie isolée, la remise en place de l’ancien numéro de pied de page puis du fichier de journal de la dev.4 a fait échouer séparément les deux contrôles attendus. Le manifeste a été vérifié après restauration. |
| Parcours | 61 parcours dans six configurations, soit 366 passages. Les 238 destinations indexées sont ouvertes à 320, 768 et 1 440 px. Les 23 recherches guidées retrouvent leur destination. |
| Rendu et accès | 1 210 vérifications de largeur et de zoom, clavier et mouvement réduit. Aucune violation signalée par axe-core sur 84 vues. Ce contrôle automatique ne constitue pas une certification. |
| Tactile | Six profils émulés, avec passage du portrait au paysage, modification du seuil et conservation de la saisie. |
| WebAssembly | Les deux lecteurs natifs et le navigateur contrôlent 21 projets, 10 sorties, 9 diagnostics et 7 vérifications d’isolement. |
| Exports | Dans les trois navigateurs, l’atelier des avis vérifie six variantes, quinze dossiers et seize téléchargements par écran. Les comparaisons sont rejouées après extraction et sans connexion. |

Pendant la qualification, deux séries de seize clics en moins de 600 ms ont donné dix fichiers dans Chrome. Le lien était déclenché à chaque clic. Avec des intervalles de 170 et 180 ms, les seize fichiers ont été reçus. Le test attend désormais au moins 175 ms entre deux téléchargements terminés et contrôle chaque fichier. Les commandes du site n’ont pas été ralenties.

## Accès des assistants

La [référence complète](https://sialors.ayinamaerik.workers.dev/langage.txt), le [guide autonome](https://sialors.ayinamaerik.workers.dev/llms-full.txt), les [chapitres](https://sialors.ayinamaerik.workers.dev/llms/chapitres.txt), la [grammaire](https://sialors.ayinamaerik.workers.dev/grammaire.txt), l’[index texte](https://sialors.ayinamaerik.workers.dev/llms.txt) et le [sommaire JSON](https://sialors.ayinamaerik.workers.dev/llms.json) sont accessibles sans compte. Les adresses des exemples et des contrats OpenAPI sont dans le sommaire.

- Le contrôle HTTP vérifie 115 documents en GET et HEAD, 38 pages ou parcours et 11 anciens liens. Les 11 chapitres rassemblés reproduisent exactement la référence du guide. Les deux lecteurs ont vérifié les 13 exemples autonomes.
- Chaque navigateur a ouvert 5 textes sans JavaScript et a lu 47 ressources depuis une autre origine, sans identifiants. Les contenus UTF-8 et les accents correspondent aux fichiers de la construction.
- Les 84 lectures avec en-têtes de robots simulés contrôlent la réponse HTTP à ces requêtes. Un service externe peut filtrer l’adresse ou restreindre son propre accès au réseau. Le [sommaire du dépôt](../llms.txt), le [guide du dépôt](guide-llm.md) et la [référence brute](https://raw.githubusercontent.com/Leghis/SiAlors/main/docs/langage.md) offrent une seconde voie de lecture. La copie locale `SiAlors-2.0.0-dev.5-Documentation-LLM.txt` réunit les trois textes principaux.
- Un lecteur web externe a refusé l’adresse du site tout en ouvrant les textes de GitHub. Pour cet usage, le [sommaire brut](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.txt) conduit directement au [guide](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms-full.txt), à la [référence](https://raw.githubusercontent.com/Leghis/SiAlors/main/langage.txt), aux [chapitres](llms/chapitres.txt) et aux [32 situations](llms/cas). Les [correspondances](../llms.json) couvrent les 115 ressources documentaires et les 38 parcours. Les deux lecteurs natifs retrouvent les 96 lignes expliquées et les mêmes résultats sur les 117 dossiers des fichiers CSV.

## Empreintes SHA-256

| Ressource | Empreinte |
| --- | --- |
| `formation.html` | `04540e856519131c4ecf23b9344c1e0695ea4d3399b4db76c345c9ffefba9c29` |
| `ressources/aide-changelog.json` | `7a34c1c7516a204d16d6acb89daae4b38130b1353057c4e27399d1c01f950c32` |
| `ressources/projet-avis.json` | `7fbe42e14cd4d9d72c5bdc2ccaa006cdaf4a639d5692ec141d07920aa9f64aec` |
| `moteur/langage.bin` | `18d25ee2a174a313dc7527e2488ea8f99c3c2be8f4d4c66adb5586282836e352` |
| `langage.txt` | `1ddda35c244d22012e2914876f07ff7c584cd8aec5ddb4642701db359bf365e9` |
| `llms-full.txt` | `67710275ccb7356048d649539a3d8c7265e9a528bc9fab5d6d6d860927886731` |
| `llms.json` | `a36492d7f18227f8bf5f896a55be4e8c043e280c6ebe842241811cee08819cab` |
| Machine décompressée | `328d138290f06cd8b06d53075b238f66f2d5b59d65e10ea4a5bd47ddd26d9648` |

Les autres empreintes figurent dans l’[inventaire](mesures/distribution-v2.json). Pour reproduire les contrôles, suivre le [protocole du site](site.md#publication-à-la-fin-de-chaque-tâche). Après une publication sur la branche `main`, `npm run test:depot` dans `site/` vérifie le sommaire du dépôt et tous les fichiers associés en GET et HEAD sans compte. Consulter également le [bilan de la dev.5](bilan-2.0-dev.5.md) et le [protocole des mesures](../banc/README.md).
