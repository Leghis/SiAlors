# Publication de SiAlors 2.0.0-dev.6

Le 26 décembre 2026 à 15 h 20 UTC, la version 41 du Worker statique `sialors` a reçu 100 % du trafic sur [le site SiAlors](https://sialors.ayinamaerik.workers.dev/). Le site, le journal, les lecteurs, WebAssembly et la documentation des assistants annoncent la dev.6. L’[inventaire vérifiable](mesures/distribution-v2.json) conserve les empreintes et les résultats.

## Du pied de page à la décision

- Le pied de page de l’accueil, de la formation, de la comparaison et de la page 404 ouvre le [journal à jour](https://sialors.ayinamaerik.workers.dev/formation?aide=changelog). La fiche courante est « Repérer une rupture et contrôler deux avis ». Le retour au journal depuis une ancienne édition rétablit la dev.6. Les liens vers les exercices des dev.5 et dev.4 fonctionnent encore.
- Dans l’[atelier de prévision](https://sialors.ayinamaerik.workers.dev/formation?projet=vigilance), le dernier point atteint 200, la médiane et la prévision restent à 100. Une seconde journée porte la prévision provisoire à 201. Aux lignes 8 et 9, l’équipe vérifie encore les volumes. La ligne 11 conserve l’estimation du quatrième jour.
- Dans la [réclamation](https://sialors.ayinamaerik.workers.dev/formation?projet=vigilance&activite=reclamation), les classements précèdent l’outil. Une contradiction et une exclusion arrêtent la demande. Avec le visa, le retrait du droit, la révocation ou l’expiration bloquent encore la reprise. Le message C062 montre une erreur commune de la variante élargie. Les fonctions de l’exercice ne réalisent aucun envoi.
- Le [comparateur](https://sialors.ayinamaerik.workers.dev/comparer?mesure=ia-volume#mesures) reprend les 26 identifiants précédents et ajoute quatre scénarios. Les [mesures détaillées](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#vigilance) distinguent les erreurs, les relectures et les délais de calcul. Les deux campagnes sont téléchargeables.

## Fichiers servis et cache

Seuls les 353 fichiers du manifeste de `site/dist` et les deux jeux de règles ont été envoyés. Le contenu représente 24 433 925 octets avant compression HTTP. Par rapport à la dev.5, 71 fichiers ont changé et 18 ont été ajoutés. Aucun fichier n’a été retiré. Les journaux, les registres, les bases, les clés, les exécutables natifs et les distributions privées restent hors du site.

| Vérification | Résultat |
| --- | --- |
| Construction | Les quatre exécutables et le manifeste sont identiques après reconstruction depuis la révision `512f317`. |
| Domaine public | Les 353 fichiers téléchargés correspondent octet pour octet aux fichiers contrôlés. Types MIME et en-têtes vérifiés. |
| Règles du Worker | Les 98 règles d’en-têtes et 125 redirections sont identiques aux fichiers locaux. Page 404 dédiée, chemins HTML automatiques et aucun service connecté. |
| Ancienne visite | Avec l’empreinte de la dev.5, les 71 fichiers modifiés et dix adresses avec paramètres rendent le contenu actuel en HTTP 200. Avec la nouvelle empreinte, les 81 réponses sont vides en HTTP 304. |
| Moteur | Les octets WebAssembly décompressés sont identiques à la compilation contrôlée. Les deux terminaux et le Worker local ont vérifié 23 projets, 12 sorties, 9 diagnostics et 7 cas d’isolement. |
| Lecture et navigation | 64 parcours sur six profils, 247 destinations indexées sur trois écrans, 1 375 configurations de dimensions, 128 vues sans violation détectée par axe-core. Cette couverture automatisée ne constitue pas un audit d’accessibilité. |
| Interaction | Chrome, Firefox et WebKit. Clavier, réduction du mouvement, six profils tactiles émulés avec rotation, saisie invalide, chargement interrompu, nouvelle tentative et export. |
| Hors ligne | Archive extraite dans un répertoire neuf. 355 fichiers dont les règles. Les quatre ateliers avec moteur embarqué fonctionnent dans les trois navigateurs. Galerie locale de 170 captures vérifiée séparément. |
| Langages | Les 90 réponses pédagogiques dans 15 langages sont conformes. Les quatre nouveaux calculs comparent 22 200 sorties sur les mêmes entrées à chaque passage. |

## Accès direct des assistants

La [référence](https://sialors.ayinamaerik.workers.dev/langage.txt), la [grammaire](https://sialors.ayinamaerik.workers.dev/grammaire.txt), l’[index texte](https://sialors.ayinamaerik.workers.dev/llms.txt), le [sommaire JSON](https://sialors.ayinamaerik.workers.dev/llms.json), le [guide autonome](https://sialors.ayinamaerik.workers.dev/llms-full.txt) et les [douze chapitres de la référence](https://sialors.ayinamaerik.workers.dev/llms/chapitres.txt) restent accessibles sans compte et sans exécution du site. La référence est envoyée en `text/plain` UTF-8. Le serveur autorise la lecture depuis une autre origine.

- Le contrôle HTTP a vérifié 125 documents en GET et HEAD, 41 pages ou parcours et onze anciens liens. Les 119 lectures avec en-têtes simulés testent la réponse du serveur. Elles ne prouvent pas l’accès de tous les services tiers.
- Chaque navigateur a relu cinq textes sans JavaScript et 53 fichiers depuis une autre origine. La demande directe de `/langage.txt` a rendu un statut 200 et le contenu exact attendu. Le lecteur web externe de cette session a encore refusé le domaine `workers.dev`.
- La [copie lisible sur GitHub](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.txt?v=2.0.0-dev.6) évite cette dépendance au domaine. Ses [fichiers directs](llms/) incluent 34 fiches, 102 décisions expliquées et 135 dossiers de simulation. Les quinze programmes du guide sont contrôlés par les deux lecteurs. Les quatre exemples communs restent vérifiés avec la RC8.
- Sur six adresses GitHub ouvertes sans paramètre dans ce lecteur externe, cinq renvoyaient la dev.5 en cache, dont la référence. Le téléchargement direct donnait bien la dev.6. Les liens bruts du [sommaire](https://raw.githubusercontent.com/Leghis/SiAlors/main/llms.txt?v=2.0.0-dev.6) et de la [référence](https://raw.githubusercontent.com/Leghis/SiAlors/main/langage.txt?v=2.0.0-dev.6) précisent désormais l’édition. Le contrôle HTTP compare les 162 fichiers du dépôt avec et sans ce paramètre.
- Si aucun des deux domaines n’est accepté par le lecteur, joindre le fichier local `SiAlors-2.0.0-dev.6-Documentation-LLM.txt`. Il regroupe le guide, la référence et la grammaire.

## Empreintes SHA-256

| Ressource | Empreinte |
| --- | --- |
| `index.html` | `485ce1e2bae5a4af5ce7ba81cd6be760636c02b2cc593bca23530b4ed921560e` |
| `formation.html` | `a30a410274187e885067465e3d7656d950c06ab0f3d272fbc84c4ee1c452e915` |
| `comparer.html` | `986a77b5757e91aa3f1dd67a1985309334a20c546070d0d330ecaf13d4207e17` |
| `ressources/aide-changelog.json` | `8d6c4482611f0a2613b802ec0f3abf4229974a4ed65c5bbac4194e07a097bf1f` |
| `ressources/projet-vigilance.json` | `4f39dbdd678edd975b92882db9fe0a90f9949162cb061f69cd12a168bb9a07b1` |
| `moteur/langage.bin` | `1af30eab6225a3c9f783359183e7c399685f6f7a1dfcfd45742a67a647f35b84` |
| `langage.txt` | `ee4553f08b95a2e5088da18b6da7608c92c386d18264148b46d2e90e18bf765e` |
| `llms.txt` | `15adc90835e7cdaa83b2eaf766839fb6571460876fa323e4dccf73ba9766e37e` |
| `llms-full.txt` | `212eff0983506bf31caeb92d62bbe241a34ef8a136e7f9a141d1c5cbd1346970` |
| `llms.json` | `13416bbbfd6f8c558798560b570c6e15c369e6da094af790ad4b219cd4fd9cd6` |
| `vigilance-v2.json` | `81e71a7bddd28e7157d5fc2dbf7236165298470165559e33153d72757e5d8c06` |
| `classement-v2.json` | `7d3dde116724c05610be9391826ea1cb6dc82943f20e311e6f20eec05a502bfb` |
| `vigilance-temps-v2.json` | `727adf4ff0d02f88751a60f8d7132609b9216969ee518f42661db4d48829e29c` |
| `_headers` | `d39a9cc5b02a6520b2bea02f03426a2cc375d60d4b9bab2ee3f7f255d3367893` |
| `_redirects` | `5a348c0ce817cd8a1579d88657e712c16c3c29f5561e648fe1937845b00783bb` |

## Déploiement et reprise

La version active est `b244ffe6-0a05-4d37-873a-bafa4ef018ec`. Déploiement `6d8b6981-b468-41a9-8d23-29641d34382c`. La version précédente `d8711ae6-98b1-4d4d-8b5d-60e12994488d` est conservée pour le retour arrière. Les identifiants de publication ne donnent aucun accès.

Pour reproduire les contrôles, suivre le [protocole du site](site.md) et celui du [banc](../banc/README.md). Après construction, depuis le répertoire `site`, utiliser `PUBLIC_URL=https://sialors.ayinamaerik.workers.dev npm run test:publication`. Le [bilan](bilan-2.0-dev.6.md) précise les limites du modèle et de la distribution.
