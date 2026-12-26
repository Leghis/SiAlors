# SiAlors 2.0.0-dev.4 · Bilan de la tâche 1 du 26 décembre 2026

## Un même projet, du code au tarif.

Dans les deux éditeurs, modifier le type d’un module signale désormais les appels à corriger. Une fois le projet valide, le prix garde son unité jusque dans la réponse JSON.

- **21 / 21** projets reconnus dans chaque éditeur et vérifiés sur le web
- **2,3 M** de colis contrôlés par voie de la dev.4 sur les quatre nouveaux cas
- **0** reçu enregistré pour les entrées invalides du test d’envoi

### Ce que change cette édition

Les 19 projets historiques passent dans les deux ordres d’ouverture. La dev.3 en acceptait 17 dans siac. Deux nouveaux projets, Offres et Envois, relient les fonctions génériques, les unités, les variantes et le contrat HTTP.

Sur les trois tris par clé texte, la médiane baisse de 42,7 à 52,0 % face au parcours général. Go spécialisé reste plus rapide sur les quatre nouveaux cas. Les délais de diagnostic et les régressions sont détaillés ci-après.

Le site, les ateliers et le guide des assistants utilisent la version 2.0.0-dev.4. Le paquet Mac reste privé. Cette édition ne modifie pas l’expérience d’entraînement menée séparément. La tâche 2 attend un nouveau feu vert.

## Une erreur visible au bon endroit.

Le serveur de langage associe les textes ouverts dans le même dossier. Fermer un module le rend immédiatement indisponible, même s’il existe encore sur le disque.

### Le même essai dans sialors et siac

| Projet | Modification volontaire | Emplacement indiqué |
|---|---|---|
| Devis | Le tarif attend une liste de textes. | principal.sialors, ligne 6, colonne 30. Vérifier les lignes du devis. |
| Retours | Le nombre de jours devient décimal. | principal.sialors, ligne 46, colonne 21. Le champ jours reste entier. |
| Offres | Le prix de 290 devient un poids. | port.sialors, ligne 14, colonne 23. Centimes est attendu. |

Deux fichiers ouverts utilisent le module modifié. Après correction, leurs diagnostics disparaissent. Si on ferme l’un des fichiers et qu’on réintroduit la faute, seul le fichier encore ouvert la signale.

### La correction à vérifier

```sialors
retourner Tarif(Centimes(290))
```

La commande de vérification au format JSON renvoie le fichier, la ligne et la colonne de la faute. L’éditeur indique le symbole. Le terminal et le navigateur comptent les caractères à partir de 1. Le protocole LSP compte à partir de 0, en unités UTF-16.

La synchronisation accepte 64 documents ouverts. Un module seul est vérifié avec le programme qui l’importe. En cas de répétition d’un nom sur une ligne, la colonne peut viser la première occurrence plausible. La navigation et le formatage restent propres à sialors.

Preuves · scripts/parite_editeurs.py et site/tests/projets.mjs

## Garder le sens d’un nombre.

Un colis de 400 g coûte 290 centimes. Une masse de 0 g demande une nouvelle pesée. L’atelier des colis permet de corriger le code et de récupérer les deux résultats sans quitter le navigateur.

### Une fonction générique dans une série

```sialors
fonction copier[A](x : A) : A = x

soit tarifs = series.appliquer(colis, port.calculer)
soit copie = series.appliquer(tarifs, copier)
```

Le premier appel produit une liste de port.Offre. Ce type suffit à déterminer l’entrée et la sortie de copier pour le second appel. Une autre utilisation de copier peut choisir un autre type.

Une lettre restée libre, une contrainte non démontrée, deux signatures incompatibles ou une équation de type circulaire arrêtent la compilation. La profondeur et l’effort de résolution sont bornés.

### Le document obtenu après relecture

```json
[{"Tarif":{"port.Centimes":290}},{"AVerifier":null}]
```

Chaque variante ne porte qu’une branche. Chaque unité explicite porte son nom qualifié. L’atelier retire le téléchargement du résultat dès qu’on modifie le programme ou son module.

Pour exiger cette distinction, utiliser json.encoderType et json.decoderType. Les clients historiques qui échangent une unité sous la clé valeur gardent ce format. Il ne permet pas de prouver que le nombre vient d’un prix.

Sources · projets/programmes/offres et docs/mesures/offres.json

## Refuser avant toute écriture.

Le service Envois calcule une simulation pour un groupe de colis. Le code A17 vient de la route POST /envois/A17. Le corps peut préciser une note pour chaque colis et un plafond pour l’ensemble.

### Une demande de 500 g

```json
{"colis":[{"masse":{"Grammes":400}},
          {"masse":{"Grammes":100},"note":null}]}
```

### La réponse reçue

```json
{"code":"A17","masse":{"Grammes":500},
 "offre":{"Tarif":{"Centimes":290}}}
```

| Situation | HTTP | Effet observé |
|---|---|---|
| Identité absente | 403 | Accès refusé. |
| Onze corps invalides | 400 | Aucun reçu en base. |
| Cinq demandes valides | 200 | Cinq réponses et cinq reçus. |
| Les cinq reprises | 200 | Réponses identiques, aucun reçu en plus. |
| Même clé, autre demande | 409 | Conflit, état conservé. |

Ces contrôles passent sur sialors, siac et un exécutable sans les sources. Le contrat OpenAPI 3.1 est identique. Un validateur indépendant vérifie cinq couples demande et réponse ainsi que quatorze contre-exemples.

Le schéma décrit les structures, les choix exclusifs et les limites numériques. Le lecteur contrôle aussi les clés répétées et la notation des nombres, qui peuvent disparaître après conversion en objets. Aucun transport réel n’est commandé.

Preuves · scripts/envois.py, scripts/valider-openapi.py et docs/mesures/envois-openapi.json

## Du premier signal à la correction.

Une petite règle contient un nom de variable inconnu. Le premier délai s’arrête à la réception du diagnostic. Le second part du texte corrigé et se termine quand la liste des erreurs est vide.

### Premier diagnostic en microsecondes

| Règle et éditeur | P50 dev.3 | P50 dev.4 | Écart | P95 dev.3 | P95 dev.4 |
|---|---|---|---|---|---|
| Tri · siac | 477,9 | 353,4 | -26,1 % | 6 296,8 | 8 587,3 |
| Tri · sialors | 339,4 | 450,4 | +32,7 % | 5 187,6 | 4 839,2 |
| Relais · siac | 351,9 | 316,2 | -10,1 % | 2 337,3 | 1 255,5 |
| Relais · sialors | 254,6 | 353,1 | +38,7 % | 2 347,7 | 2 289,6 |
| Colisage · siac | 189,8 | 225,4 | +18,7 % | 579,3 | 2 042,5 |
| Colisage · sialors | 194,5 | 196,5 | +1,0 % | 1 005,2 | 1 041,0 |

### Après correction en microsecondes

| Règle et éditeur | P50 dev.3 | P50 dev.4 | Écart | P95 dev.3 | P95 dev.4 |
|---|---|---|---|---|---|
| Tri · siac | 231,2 | 186,0 | -19,5 % | 1 721,0 | 1 051,5 |
| Tri · sialors | 165,6 | 131,3 | -20,7 % | 2 540,4 | 1 950,2 |
| Relais · siac | 143,9 | 110,2 | -23,4 % | 896,5 | 390,9 |
| Relais · sialors | 154,7 | 106,6 | -31,1 % | 923,7 | 562,1 |
| Colisage · siac | 96,6 | 105,7 | +9,4 % | 971,7 | 876,5 |
| Colisage · sialors | 118,4 | 121,3 | +2,5 % | 698,2 | 682,5 |

Le premier diagnostic prend plus de temps dans 4 cas sur six. La correction est plus rapide dans 4 cas. Les deux éditeurs indiquent maintenant le mot erroné. Cette campagne ne permet pas d’isoler le coût de la seule localisation.

P50 désigne la médiane. Le P95 est la durée sous laquelle se terminent au moins 95 % des essais. Les 480 sessions sont réparties en 40 essais par règle, version et éditeur après initialisation. Ces durées ne comprennent ni le démarrage du processus ni le dessin de l’interface.

## Quand cinq destinations restent vides.

Le programme lit les clés texte, refuse les doublons, regroupe les colis et conserve leur ordre. Même sans colis, chacune des huit destinations doit apparaître avec son nombre et son poids total.

### Médiane par lot de 10 000 colis en millisecondes

| Profil | Dev.3 | Dev.4 | Générale | Go | Python | JS |
|---|---|---|---|---|---|---|
| Répartition égale | 14,64 | 8,94 | 15,61 | 2,64 | 7,59 | 7,29 |
| Cinq groupes vides | 15,68 | 8,30 | 15,46 | 2,63 | 7,04 | 7,86 |
| Pointe sur Lyon | 15,81 | 7,51 | 15,63 | 3,65 | 7,43 | 7,51 |
| Tarifs JSON | — | 26,54 | 49,64 | 13,60 | 26,92 | 9,34 |

La voie générale exécute le même programme SiAlors sans le chemin optimisé. La dernière ligne mesure une autre opération, le calcul, l’encodage, la relecture et la réécriture des offres. La dev.3 ne propose pas ce format.

### Sorties vérifiées après le chronométrage

| Tri | Conserver | Vérifier | Total | P95 dev.4 |
|---|---|---|---|---|
| Répartition égale | 437 510 | 162 490 | 600 000 | 16,57 ms |
| Cinq groupes vides | 333 430 | 266 570 | 600 000 | 15,70 ms |
| Pointe sur Lyon | 500 020 | 99 980 | 600 000 | 11,79 ms |

Chaque tri porte sur 60 lots et les tarifs sur 50. La comparaison porte sur chaque ligne, y compris les colis conservés, et les 500 000 offres. Les cas du lot vide et du doublon final sont vérifiés séparément. Les quatre témoins Go restent plus rapides sur ces entrées.

## Les gains se répètent-ils ?

Un deuxième passage reprend les quatre profils, les 230 lots et les 480 sessions d’édition. Les empreintes des données, des résultats et des requêtes sont identiques. Les durées, elles, varient.

### Nouvelles médianes par lot en millisecondes

| Profil | Dev.4 | Générale | Écart | Go | Python | JS |
|---|---|---|---|---|---|---|
| Répartition égale | 6,76 | 12,52 | -46,0 % | 2,71 | 6,33 | 5,56 |
| Cinq groupes vides | 7,12 | 12,97 | -45,1 % | 2,51 | 6,11 | 6,02 |
| Pointe sur Lyon | 6,07 | 11,56 | -47,6 % | 2,31 | 5,47 | 5,50 |
| Tarifs JSON | 18,75 | 29,94 | -37,4 % | 8,98 | 15,63 | 6,20 |

Sur les trois tris, le gain face au parcours général est compris entre 45,1 et 47,6 % lors de cette répétition. Go reste plus rapide dans les quatre profils. Les chiffres des deux campagnes sont conservés séparément.

### Édition, nouvelles médianes en microsecondes

| Règle et éditeur | Erreur dev.3 | Erreur dev.4 | Corrigé dev.3 | Corrigé dev.4 |
|---|---|---|---|---|
| Tri · siac | 112,3 | 122,5 | 39,4 | 39,3 |
| Tri · sialors | 113,9 | 124,8 | 51,0 | 49,0 |
| Relais · siac | 138,9 | 134,1 | 61,9 | 47,3 |
| Relais · sialors | 145,9 | 157,7 | 70,5 | 60,2 |
| Colisage · siac | 93,7 | 110,1 | 44,3 | 46,1 |
| Colisage · sialors | 96,4 | 101,3 | 47,2 | 55,0 |

La dev.4 affiche le diagnostic plus vite dans 1 cas sur six et efface l’erreur plus vite dans 4 cas sur six. Les premiers diagnostics ralentissent donc le plus souvent, même lorsque la correction est plus rapide.

Une machine unique et deux passages ne suffisent pas à établir une durée garantie. Sources · docs/mesures/dev.4-confirmation et banc/destinations/confirmer.py.

## Comparer deux campagnes.

Chaque campagne regroupe quatre séries de 40 lectures par version et par chemin. Dans cette épreuve, Go désigne le lecteur de SiAlors écrit en Go. Le programme à compiler reste le même.

### Compilation complète, médianes en microsecondes

| Source | Dev.3 A | Dev.4 A | Go A | Dev.3 B | Dev.4 B | Go B |
|---|---|---|---|---|---|---|
| Colisage | 17,27 | 18,08 | 18,23 | 24,29 | 37,23 | 34,52 |
| Tri | 15,75 | 18,85 | 19,02 | 28,48 | 25,60 | 27,65 |
| Relais | 23,42 | 23,35 | 21,88 | 41,98 | 32,62 | 31,92 |
| Remises | 27,31 | 19,50 | 20,10 | 22,58 | 39,69 | 40,56 |
| Anomalies | 26,85 | 22,62 | 25,50 | 26,06 | 37,04 | 39,96 |
| Stable | 28,73 | 24,69 | 27,81 | 34,40 | 33,77 | 33,77 |
| Boutique | 70,85 | 95,12 | 104,85 | 82,17 | 119,92 | 130,54 |
| Achats | 246,00 | 238,77 | 283,88 | 283,83 | 341,58 | 395,31 |
| Compilateur | 872,33 | 938,27 | 1 935,69 | 1 129,69 | 1 154,06 | 2 535,94 |

La dev.4 devance le lecteur Go sur 8 sources puis 7 sur neuf. Les écarts sont calculés avant arrondi. Les rangs proches peuvent varier.

### Allocations par compilation de petite règle

| Règle | Octets dev.3 | Octets dev.4 | Alloc. dev.3 | Alloc. dev.4 |
|---|---|---|---|---|
| Tri | 6 252 | 5 228 | 45 | 24 |
| Relais | 10 328 | 8 984 | 77 | 59 |
| Colisage | 4 480 | 4 480 | 33 | 31 |

Les compteurs de mémoire sont mesurés séparément, sur un processeur logique. Chaque valeur est la médiane de six séries de 2 000 compilations. Les octets alloués pendant le calcul diffèrent de la mémoire maximale du processus.

## Regarder aussi les délais élevés.

Pour chaque ligne, les deux versions et Go optimisé traitent 1 200 fichiers de 10 000 enregistrements. Les temps sont exprimés en microsecondes par fichier. Un écart positif indique un ralentissement de la médiane.

| Fichier | P50 dev.3 | P50 dev.4 | Écart | P50 Go | P99 dev.3 | P99 dev.4 |
|---|---|---|---|---|---|---|
| capteurs | 129,2 | 131,5 | +1,7 % | 271,0 | 928,6 | 862,6 |
| commandes | 268,6 | 274,1 | +2,1 % | 501,0 | 1 531,3 | 2 074,1 |
| froid | 82,9 | 82,5 | -0,4 % | 212,1 | 231,5 | 181,8 |
| expeditions | 254,6 | 257,1 | +0,9 % | 402,7 | 563,1 | 705,8 |
| retards | 120,0 | 119,4 | -0,5 % | 246,2 | 283,7 | 292,2 |
| energie | 277,5 | 277,1 | -0,1 % | 411,5 | 758,3 | 853,7 |
| attente | 95,6 | 95,4 | -0,2 % | 230,7 | 377,5 | 304,2 |
| stock | 205,8 | 204,3 | -0,7 % | 334,2 | 704,5 | 956,6 |
| equipes | 111,0 | 110,9 | -0,2 % | 226,3 | 324,7 | 272,5 |
| report | 208,6 | 208,3 | -0,2 % | 343,1 | 407,1 | 552,2 |
| cartons | 200,8 | 200,3 | -0,2 % | 349,8 | 621,2 | 555,8 |
| thermostat | 160,0 | 158,5 | -0,9 % | 269,5 | 411,2 | 353,2 |
| palettes | 153,2 | 152,3 | -0,6 % | 350,7 | 437,0 | 422,5 |
| garantie | 143,1 | 142,6 | -0,3 % | 224,7 | 338,4 | 320,5 |
| franchise | 109,5 | 106,7 | -2,5 % | 158,7 | 270,9 | 340,4 |
| alerte | 83,1 | 82,3 | -1,0 % | 91,0 | 463,2 | 442,3 |
| tarifs | 151,0 | 147,8 | -2,1 % | 235,3 | 490,5 | 490,3 |
| plafond | 95,2 | 94,8 | -0,4 % | 187,5 | 318,7 | 241,4 |

La dev.4 devance la dev.3 sur 15 des 18 médianes et 11 des 18 P99. Face à Go optimisé, les comptes sont de 18 et 15. La variation relative du P99 la moins favorable concerne stock (+35,8 %).

Les 60 passages couvrent dix fois les six permutations. Cinq fichiers de chauffe précèdent les vingt fichiers comptés à chaque passage. Le P99 reste sensible à la charge du Mac. Source · latences-v2.json.

## Du même fichier aux mêmes lignes.

Voici une seconde série sur les 18 situations. Chaque colonne repose sur 40 fichiers par cas. Les programmes utilisent les mêmes entrées et la vérification de la sortie entière se fait hors chronomètre.

### Médiane par fichier en microsecondes

| Fichier | Dev.4 | Générale | Go | Go optimisé | Python | JavaScript |
|---|---|---|---|---|---|---|
| capteurs | 102,4 | 3 633,7 | 609,0 | 199,3 | 6 229,2 | 4 865,3 |
| commandes | 201,8 | 1 075,9 | 421,5 | 317,9 | 1 946,5 | 850,6 |
| froid | 76,1 | 814,0 | 223,0 | 187,8 | 1 277,1 | 694,1 |
| expeditions | 203,1 | 1 046,2 | 441,0 | 323,7 | 1 879,1 | 926,4 |
| retards | 103,0 | 812,3 | 235,9 | 205,1 | 1 372,4 | 894,2 |
| energie | 226,7 | 1 012,7 | 455,6 | 341,2 | 2 044,5 | 1 050,2 |
| attente | 82,9 | 864,3 | 227,5 | 193,1 | 974,5 | 840,2 |
| stock | 171,0 | 763,0 | 283,1 | 276,4 | 1 563,9 | 758,2 |
| equipes | 99,3 | 816,6 | 229,8 | 199,4 | 1 042,2 | 752,4 |
| report | 176,1 | 840,7 | 318,5 | 274,2 | 1 478,2 | 916,6 |
| cartons | 151,0 | 539,4 | 322,6 | 270,1 | 1 418,3 | 818,0 |
| thermostat | 129,2 | 791,3 | 243,9 | 215,8 | 1 554,5 | 759,9 |
| palettes | 114,3 | 763,0 | 395,2 | 286,3 | 1 287,2 | 910,2 |
| garantie | 116,1 | 642,8 | 218,7 | 187,4 | 1 297,6 | 760,2 |
| franchise | 91,7 | 1 042,5 | 278,0 | 130,7 | 1 196,7 | 839,5 |
| alerte | 66,4 | 973,4 | 194,1 | 66,6 | 769,4 | 692,2 |
| tarifs | 124,4 | 3 315,6 | 222,2 | 182,7 | 792,0 | 849,2 |
| plafond | 77,9 | 699,2 | 197,2 | 148,7 | 1 048,9 | 665,4 |

Les 18 situations de cette série et les quatre séries de colis ou de tarifs donnent les 22 cas du comparateur. Le générateur et la longueur de la série diffèrent de la campagne précédente. Les temps des deux pages ne doivent pas être additionnés.

Environnement de mesure · macOS 26.6.2 · Apple M3 arm64, go1.27.5, Python 3.14.6, Node.js v24.19.0. Les témoins ont été écrits pour ces tâches. Le classement ne préjuge pas des performances de chaque langage sur une autre charge.

## Changer une politique sur 10 000 dossiers.

Le comparatif historique applique deux politiques à chaque dossier. Il conserve les décisions qui ne changent pas et vérifie les deux séries avant de comparer les temps à ressources égales.

### Médianes en millisecondes, par nombre de processeurs logiques

| Situation | SiAlors 1 | Go 1 | SiAlors 2 | Go 2 | SiAlors 4 | Go 4 |
|---|---|---|---|---|---|---|
| site | 0,360 | 0,399 | 0,171 | 0,167 | 0,188 | 0,214 |
| varie | 0,420 | 0,514 | 0,181 | 0,218 | 0,228 | 0,285 |
| reserve | 0,666 | 0,526 | 0,205 | 0,220 | 0,368 | 0,368 |
| diffusion | 0,344 | 0,413 | 0,162 | 0,186 | 0,159 | 0,184 |
| rendement | 0,497 | 0,521 | 0,216 | 0,226 | 0,210 | 0,261 |
| echeance | 0,439 | 0,572 | 0,216 | 0,272 | 0,150 | 0,173 |
| export | 0,402 | 0,444 | 0,198 | 0,207 | 0,176 | 0,137 |
| qualite | 0,390 | 0,421 | 0,206 | 0,221 | 0,130 | 0,138 |
| location | 0,597 | 1,361 | 0,297 | 0,676 | 0,173 | 0,372 |
| entretien | 0,938 | 1,859 | 0,450 | 0,872 | 0,362 | 0,524 |
| achats | 0,401 | 0,472 | 0,205 | 0,229 | 0,183 | 0,202 |
| tri | 1,990 | 2,289 | 1,107 | 1,282 | 0,554 | 0,696 |
| recours | 0,904 | 1,466 | 0,547 | 1,009 | 0,266 | 0,418 |
| colisage | 0,351 | 0,401 | 0,260 | 0,310 | 0,126 | 0,138 |
| uniques | 2,988 | 4,029 | 2,091 | 2,909 | 0,854 | 1,140 |
| relais | 1,518 | 4,440 | 0,891 | 2,601 | 0,419 | 1,300 |

SiAlors obtient une médiane inférieure à celle du programme Go spécialisé sur 15 situations avec un processeur logique, 15 avec deux et 14 avec quatre. Chaque série contient 100 passages.

Le corpus compte 33 413 changements et 126 587 décisions conservées. Les deux résultats par dossier représentent 320 000 avis contrôlés. Les 9 600 mesures à ressources égales figurent dans duel-v2.json et deux-v2.json. La comparaison historique à quatre langages est dans comparatif-v2.json.

## Ce que coûte une clé texte.

Le classement par numéro de quai sert de repère. Une clé texte quelconque impose d’autres contrôles. Les lots aux numéros entiers et les nouveaux lots à identifiants texte restent séparés.

### Huit quais, médianes par lot en microsecondes

| Numéros | Dev.3 | Dev.4 | Dev.4 direct | Go | Go dense |
|---|---|---|---|---|---|
| Référence | 138,7 | 151,7 | 135,6 | 646,7 | 183,3 |
| Décalés | 262,0 | 255,5 | 243,5 | 752,6 | 228,9 |
| Dispersés | 467,0 | 415,6 | 391,7 | 908,5 | 594,1 |
| Forte pointe | 303,1 | 351,8 | 344,0 | 1 189,4 | 338,7 |

Le profil de référence porte sur 180 lots. Les trois variantes en ajoutent 90 chacune. La voie directe conserve les numéros de colis. L’autre regroupe les fiches. Le deuxième témoin Go adapte son index aux numéros reçus.

### Octets alloués par lot de 10 000 envois

| Clés texte | Dev.3 | Dev.4 | Générale | Go |
|---|---|---|---|---|
| Répartition égale | 9 853 379 | 4 517 605 | 9 853 395 | 2 400 936 |
| Cinq groupes vides | 10 149 336 | 4 803 961 | 10 149 352 | 2 667 024 |
| Pointe sur Lyon | 10 380 869 | 4 804 022 | 10 380 884 | 2 886 390 |
| Tarifs JSON | — | 18 472 817 | 20 502 844 | 6 954 163 |

Six séries de dix lots mesurent séparément les allocations. Le chemin optimisé reconnaît une projection de champ sans effet et maintient les mêmes contrôles logiques que la voie générale. Les champs CSV complexes gardent le lecteur complet.

Le coût de l’aller-retour typé reste important. Dans cette dernière ligne, le programme construit les offres puis deux documents JSON. La comparaison mesure la chaîne complète sur des entrées valides.

Sources · quais-v2.json, variations-v2.json, memoire-projets-v2.json et allocations-v2.json

## Les limites à garder en vue.

Les essais historiques vérifient que les changements de langage restent compatibles avec les services et la prévision intégrée. Ces deux expériences ont des limites différentes.

### SQLite sur 100 connexions locales

| Charge | Reçus/s | P50 en ms | P95 en ms | P99 en ms |
|---|---|---|---|---|
| Continu · Dev.3 | 62 704 | 1,274 | 3,222 | 4,420 |
| Continu · Dev.4 | 62 204 | 1,300 | 3,271 | 4,745 |
| Continu · Go | 69 278 | 1,256 | 2,730 | 3,648 |
| Rafales · Dev.3 | 65 576 | 1,038 | 2,028 | 2,876 |
| Rafales · Dev.4 | 63 978 | 1,016 | 2,160 | 3,088 |
| Rafales · Go | 69 077 | 0,974 | 1,902 | 2,665 |

Les 24 passages continus et 12 passages en rafales par outil représentent 1 080 000 reçus vérifiés. Sur ce Mac, le débit médian de la dev.4 baisse et le P99 augmente dans les deux profils par rapport à la dev.3.

### Prévision, erreur absolue moyenne en unités

| Séries | Dernier relevé | Tendance | Incertains sur 500 |
|---|---|---|---|
| Hausse | 4,424 | 1,578 | 0 |
| Stationnaire | 4,088 | 3,388 | 0 |
| Pointes isolées | 54,672 | 34,924 | 255 |
| Cycle | 19,810 | 0,820 | 0 |
| Rupture | 2,326 | 37,562 | 423 |
| Baisse | 5,084 | 2,968 | 1 |

Les deux lecteurs ont reproduit les 3 000 prévisions historiques. Après une rupture, la dernière valeur connue fait mieux que la tendance. Aucun modèle n’a été entraîné dans cette tâche. Sources · continu-v2.json, rafales-v2.json et previsions-v2.json.

## Lire le langage sans exécuter le site.

La référence publique répondait déjà en HTTP 200. Elle contenait onze liens qui menaient à une page introuvable. Un lecteur web externe refusait aussi l’ensemble du domaine, y compris l’accueil.

### Site publié en 2.0.0-dev.4

Les liens de dépôt ont une destination publique. Les anciennes adresses rejoignent ces ressources. Le plan du site et l’en-tête des trois pages annoncent les documents. Les exemples peuvent être lus séparément et les caractères accentués sont servis en UTF-8.

| Point d’entrée | Contenu disponible |
|---|---|
| /langage.txt | Référence du moteur en ligne, 100 155 octets. |
| /llms/chapitres.txt | 11 parties de 12 Kio au plus. Elles redonnent ensemble la référence du guide, à l’octet près. |
| /llms.txt | Liens directs vers les ressources et les cas pratiques. |
| /llms-full.txt | Guide complet et 11 exemples de la dev.4. |
| /llms.json | Versions, adresses, lignes, tailles et empreintes. |
| /grammaire.txt | Grammaire des premiers programmes de cette édition. |

Sur le domaine public, 319 fichiers correspondent au manifeste. Les contrôles couvrent 106 documents en GET et HEAD, 37 parcours, les onze anciens liens et 56 lectures avec en-têtes simulés. Le pied de page ouvre la dev.4, même après consultation d’une ancienne édition.

Un service externe peut limiter les domaines qu’il consulte. Les essais HTTP ne garantissent pas l’accès de chaque assistant. Une copie texte réunit le guide, la référence et la grammaire publics pour les outils acceptant les pièces jointes.

Site · https://sialors.ayinamaerik.workers.dev/llms.txt
Contrôles · site/tests/llms.mjs et docs/publication-site-2.0-dev.4.md

## Ce que couvre la validation.

Les essais partent de la dev.3 et de la refonte terminée. Les deux projets ajoutés sont synthétiques. Les comparaisons sont locales et les validations Linux emploient des machines virtuelles.

| Périmètre | Vérification réalisée |
|---|---|
| Langage | 56 programmes et 51 décisions en parité. Analyse statique, tests avec détection de courses et contrôle des instructions natives. |
| Entrées générées | 31 cibles et 4 140 848 exécutions sans échec pendant la campagne. |
| Éditeurs | 21 projets par éditeur, deux ordres. Modification, fermeture, réouverture et isolation des dossiers. |
| WebAssembly | 21 projets vérifiés, 10 sorties, 8 diagnostics partagés et 7 contrôles d’isolement. Les ports et les fichiers restent interdits. |
| Services | SQLite et PostgreSQL local. Les deux lecteurs, les reprises, les droits et les refus sont contrôlés. |
| Compatibilité | 13 éditions de la 0.9 à la dev.3. Pour chacune, 101 résultats JSON et 123 lignes de simulation comparés. Migrations sur copies. |
| Construction | Reconstruction du compilateur sur Mac et sous Linux arm64 et amd64. L’autonomie du lecteur siac est contrôlée séparément. |
| Site | Trois navigateurs, deux thèmes, 990 contrôles de dimensions et 68 vues analysées avec axe-core. Clavier, toucher émulé, mouvement réduit et ateliers hors ligne. |

### Essayer la version livrée

```sh
./bin/siac tester projets/programmes/offres
./bin/siac executer projets/programmes/offres
./bin/sialors tester projets/services/envois
```

Sans terminal, ouvrir Atelier.html et choisir l’étape 6. Le site complet s’utilise en ligne ou avec son serveur local. La distribution Mac porte une signature locale et n’est pas notariée. L’atelier public exécute la dev.4.

Inventaire · docs/mesures/distribution-v2.json. Protocole · banc/README.md. Les relevés de la version précédente sont conservés dans docs/mesures/dev.3/.

[Choix de conception](architecture-2.0-dev.4.md) · [Référence](langage.md) · [Exemple Offres](../projets/programmes/offres/README.md) · [Service Envois](../projets/services/envois/README.md) · [Protocole du banc](../banc/README.md) · [Inventaire de distribution](mesures/distribution-v2.json) · [Publication du site](publication-site-2.0-dev.4.md)
