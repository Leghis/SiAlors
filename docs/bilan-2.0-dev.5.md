# SiAlors 2.0.0-dev.5 · Bilan de la tâche 2 du 26 décembre 2026

## À 100 €, que change un seul signe ?

La boutique envisage de vérifier les retours dès 100 €. Sur le dossier du dernier jour, la ligne 5 remplacerait la revue simplifiée de la ligne 6. Le reçu d’origine reste intact.

- **10 000** retours fictifs enregistrés puis relus après redémarrage
- **3 093** retours qui passeraient en vérification
- **0** désaccord avec l’attente indépendante sur les deux métiers

### Ce que l’on peut faire

Relire la décision d’origine, vérifier le calcul historique, puis essayer une autre règle sur les mêmes faits. Le rapport restitue les dossiers inchangés et les écarts d’action, de motif, de branche ou de ligne.

Dans l’atelier, passez des retours au support puis à une commande de 2 600 €. Aucune somme, aucun accord ni aucun message n’est engagé.

## Un seul dossier sur cinq.

La première condition écarte les demandes après trente jours. La seconde oriente les montants supérieurs à 100 €. Que se passe-t-il exactement au seuil ?

```sialors
règle garantie
  entrée montant : décimal
  entrée jours : entier
  si jours > 30 alors proposer "Hors délai"
  si montant > 100.00 alors vérifier
  sinon proposer "Revue simplifiée"
fin
```

### Remplacer > par >= à la ligne 5

| Dossier | Faits | À l’origine | Après simulation |
|---|---|---|---|
| R1 | 100 € · J30 | Revue · l. 6 | Vérifier · l. 5 |
| R2 | 100,01 € · J30 | Vérifier · l. 5 | Vérifier · l. 5 |
| R3 | 100 € · J31 | Hors délai · l. 4 | Hors délai · l. 4 |
| R4 | 99,999999 € · J30 | Revue · l. 6 | Revue · l. 6 |
| R5 | 100,000001 € · J30 | Vérifier · l. 5 | Vérifier · l. 5 |

R1 passe en vérification. À J31, la règle a déjà conclu à la ligne 4. R4 et R5 encadrent le seuil à un millionième. Aucun arrondi ne transforme le premier en 100 €.

La simulation n’écrit rien dans la boutique. Pour changer le traitement réel, il faut modifier la règle, adapter son exemple à 100 €, rejouer les contrôles du service et déployer la nouvelle version.

Sources · projets/services/retours/garantie.sialors et exemples/avis, fichiers regle.sialors, inclusive.sialors et retours.csv.

## Conserver ce qui explique l’avis.

Le service garde les faits nécessaires à la décision, la règle effectivement exécutée et ses modules. Le dossier et la preuve sont écrits dans la même transaction.

```sialors
soit faits = Faits(montant: x.montant, jours: x.jours)
soit recu = dresser(x, garantie.consigner(faits, x.code))
vérifier dossiers.creer(recu)
```

L’appel decider reste un calcul pur. L’appel consigner exige une action d’écriture protégée. Un refus ou un conflit annule l’écriture. Répéter une demande valide sous la même clé restitue la première réponse.

| Pièce | Conservée dans la base | Disponible en lecture |
|---|---|---|
| Décision | Action, motif, branche, ligne | Les quatre champs |
| Dossier | Référence et titulaire associé | Référence du dossier |
| Version | Moteur, schéma et politique | Version, types et empreintes |
| Instructions | Règle SIA2 et modules nommés | Empreintes seulement |
| Faits | Champs utiles à la règle | Aucune valeur brute |
| Validité | Début et fin de conservation | Dates en UTC |

### Qui peut relire le passé ?

Le rôle lecture_avis donne accès au reçu du titulaire désigné. Le rôle analyse_avis permet aussi le recalcul et la simulation. Le serveur reconfirme le droit à chaque appel. Réserver l’analyse aux personnes autorisées à connaître les faits, que plusieurs essais pourraient révéler par déduction.

Conservation de 90 jours par défaut, réglable entre 1 et 3 650 jours. À échéance, l’accès cesse. La purge intervient à la prochaine ouverture ou consignation. Dossiers métier, sauvegardes et réponses d’idempotence gardent leurs propres durées.

Les empreintes détectent une incohérence. Elles ne prouvent pas l’identité de l’auteur et ne remplacent pas la protection de la base. Sources · historique/avis.go et services/avis.go.

## Vérifier avant de simuler.

Sur une demande déjà traitée, l’application ne doit pas remplacer une ancienne règle indisponible par celle du jour. Chaque opération indique ce qu’elle a réellement pu vérifier.

| Opération | Question | Résultat attendu |
|---|---|---|
| Relire | Quel était l’avis du magasin ? | Reçu enregistré, sans nouveau calcul. |
| Recalculer | Retrouve-t-on la même ligne ? | Même résultat avec les instructions archivées. |
| Simuler | Qui changerait de circuit ? | Autre règle sur les mêmes faits après recalcul conforme. |

### Quand arrêter la comparaison

Sans les faits, la politique ou la version nécessaire, le rapport liste les éléments manquants. Un recalcul divergent empêche aussi la simulation. Une décision sans preuve ne compte jamais parmi les décisions identiques.

```sh
siac avis relire http://127.0.0.1:9086 garantie R1
siac avis recalculer http://127.0.0.1:9086 garantie R1
siac avis simuler http://127.0.0.1:9086 garantie R1 \
  exemples/avis/inclusive.sialors
```

Ces appels supposent un service local, un dossier R1 et le jeton de lecture ou d’analyse fourni par l’hôte. Le terminal n’accepte que la boucle locale avec port. Il ne suit pas de redirection. Le jeton n’est pas un argument.

Code 0 pour un résultat confirmé, 1 pour un rapport incomplet ou divergent et 2 en cas d’erreur. Un accès interdit, un reçu absent ou expiré ne renvoie aucune décision reconstituée.

Sources · cmd/sialors/avis.go, services/avis_http.go et docs/mesures/retours-openapi.json.

## Un délai, puis un accord.

Le service client veut traiter plus tôt les demandes sans réponse humaine. Les deux règles lisent les mêmes six tickets. Il suffit de remplacer quatre heures par deux.

| Ticket | Réponse | Attente | Avant | Après |
|---|---|---|---|---|
| 42 | Aucune | 1 h 10 | Conserver · 7 | Conserver · 7 |
| 43 | Automatique | 2 h | Conserver · 7 | Prioritaire · 6 |
| 44 | Aucune | 3 h 10 | Conserver · 7 | Prioritaire · 6 |
| 45 | Aucune | 4 h 30 | Prioritaire · 6 | Prioritaire · 6 |
| 46 | Humaine | 5 h | Conserver · 5 | Conserver · 5 |
| 47 | Inconnue | 5 h 40 | Vérifier · 4 | Vérifier · 4 |

Les numéros donnent la ligne exécutée. Seuls les tickets 43 et 44 changeraient de file. Un message automatique n’arrête pas l’attente. Le ticket 46 a bien reçu une réponse humaine.

### Deux approbations pour une commande de 2 600 €

La règle des achats reçoit le montant en centimes. Dès 2 500 €, elle propose deux accords. Avec un seuil porté à 3 000 €, l’action resterait « proposer » et le motif deviendrait « Un accord ». La branche et la ligne changeraient aussi.

```sialors
si montant >= 250000 alors proposer "Deux accords"
sinon proposer "Un accord"
```

Dans le service, l’acheteur, le responsable et le contrôleur ont des identités distinctes. Après changement de règle ou révocation des droits, la tentative d’engager l’ancien dossier est refusée. Aucun message n’est envoyé. Il faut une nouvelle demande.

Sources · exemples/support, projets/services/achats, exemples/avis/controle.sialors et scripts/avis.py.

## Vérifier aussi les lignes identiques.

L’ancienne commande comparer résume l’effet d’un changement. La nouvelle commande avis comparer retourne chaque paire dans l’ordre du fichier, même après le 200ᵉ changement.

```sh
./bin/siac --json avis comparer exemples/avis/regle.sialors \
  exemples/avis/inclusive.sialors exemples/avis/retours.csv
```

### Lire le JSON de R1

| Champ | Avant | Après | Différent |
|---|---|---|---|
| Action | proposer | vérifier | Oui |
| Motif | Revue simplifiée | Aucun | Oui |
| Branche | 3 | 2 | Oui |
| Ligne | 6 | 5 | Oui |

Les quatre indicateurs peuvent se cumuler. Pour obtenir un total sans double compte, la rubrique principale retient le premier changement dans l’ordre du tableau. Ici, R1 compte une fois comme changement d’action.

Insérer une ligne vide déplace la position sans changer la réponse. Modifier uniquement le libellé change le motif. Une branche ajoutée avant le cas retenu peut en déplacer le rang. Ces trois situations ont des contrôles distincts.

### Lire toutes les réponses

Le JSON complet comprend les schémas et les effectifs. L’option --jsonl écrit une paire par ligne. Les clients Go, Python et JavaScript consomment les deux métiers et la simulation d’un reçu. Ils sont distincts des témoins de performance, qui implémentent eux-mêmes les deux règles.

Sources · moteur/avis.go, exemples/avis/README.md et contrats OpenAPI des retours, des achats et des envois dans docs/mesures.

## De la première à la dernière paire.

Une attente indépendante fixe l’action, le motif, la branche et la ligne de chaque décision. Les quatre langages produisent des rapports identiques sur le même CSV.

| Fichier | Avis | Action différente | Identiques | À vérifier avant | Après |
|---|---|---|---|---|---|
| Retours · 1 | 2 | 1 | 0 | 0 | 1 |
| Retours · 5 | 10 | 1 | 4 | 2 | 3 |
| Retours · 10 000 | 20 000 | 3 093 | 6 907 | 3 027 | 6 120 |
| Support · 1 | 2 | 1 | 0 | 0 | 0 |
| Support · 6 | 12 | 2 | 4 | 1 | 1 |
| Support · 10 000 | 20 000 | 1 819 | 8 181 | 2 500 | 2 500 |

Les deux dernières colonnes dénombrent les demandes de vérification, y compris les dossiers qui en exigeaient déjà une. Sur le lot de support, l’action peut changer sans ajouter une seule relecture.

### Deux contrôles complémentaires

Le calcul indépendant utilise des décimaux exacts et un classement par intervalles. Chaque rapport entier est confronté à sa sortie attendue, octet par octet, hors du temps mesuré. La dernière paire de chaque grand fichier change volontairement. Toutes les lignes identiques sont contrôlées.

Ensuite, le service de retours enregistre les 10 000 demandes dans une base SQLite neuve. Après arrêt du service et retrait des fichiers sources de l’essai, la même application rouvre sa base. Les 100 pages de 100 reçus retrouvent les 20 000 avis attendus.

Le contenu de chaque table est comparé avant et après la simulation, y compris les données métier, les reprises et la file. La relecture de R1 rend le même reçu. Aucune différence n’a été constatée.

Les trois petits exemples de l’atelier sont fictifs. Les deux grands lots ne mesurent pas une fréquence observée en boutique. Sources · banc/avis/mesurer.py et scripts/avis_lot.py.

## Écrire le rapport prend du temps.

Le calcul produit toutes les paires. Une seconde mesure porte sur leur écriture en JSON UTF-8 en mémoire. Le contrôle complet des réponses et les lectures sur disque sont hors chronomètre.

### SiAlors sur 10 000 dossiers, médianes en millisecondes

### SiAlors, premier passage et médiane en microsecondes

| Dossiers | Calcul initial | Calcul | JSON initial | JSON | Octets JSON |
|---|---|---|---|---|---|
| Retours · 1 | 6,625 | 0,667 | 63,063 | 1,438 | 335 |
| Retours · 5 | 8,791 | 1,291 | 78,895 | 3,938 | 1 311 |
| Retours · 10 000 | 1 129,667 | 583,792 | 11 778,084 | 5 891,958 | 2 468 892 |
| Support · 1 | 6,750 | 0,688 | 58,625 | 1,375 | 329 |
| Support · 6 | 7,604 | 1,042 | 69,417 | 4,521 | 1 507 |
| Support · 10 000 | 738,167 | 832,354 | 12 317,438 | 6 816,376 | 2 380 816 |

Le premier passage est la médiane des huit premiers calculs après préparation des données, dans huit processus distincts. Pour chaque processus, deux passages de chauffe précèdent les quinze mesures retenues. Les médianes en régime courant portent sur 120 observations.

Le temps humain est distinct. L’exercice facultatif démarre à la demande et s’arrête à la première explication correcte après simulation. Son résultat reste sur l’appareil. Aucune durée humaine n’a été recueillie.

Le banc exclut la compilation, l’analyse du CSV, le démarrage du processus, le réseau et la base. Les très petits temps dépendent de la précision de l’horloge. Source · avis-v2.json.

## Qui calcule et qui écrit le plus vite ?

Le témoin Go est spécialisé pour ces entrées. Les témoins Python et JavaScript exécutent leurs propres conditions. Chaque rapport inclut les décisions inchangées.

### Calcul des 20 000 avis · ms

| Métier et langage | Premier | P50 | P95 | P99 | Pic en Mio |
|---|---|---|---|---|---|
| Retours · SiAlors | 1,130 | 0,584 | 0,749 | 0,953 | 23,5 |
| Retours · Go | 0,531 | 0,472 | 0,875 | 0,989 | 25,7 |
| Retours · JavaScript | 1,888 | 0,548 | 1,159 | 1,390 | 115,6 |
| Retours · Python | 9,875 | 9,039 | 11,666 | 18,102 | 75,3 |
| Support · SiAlors | 0,738 | 0,832 | 1,292 | 1,699 | 21,2 |
| Support · Go | 0,638 | 0,675 | 1,153 | 1,242 | 24,5 |
| Support · JavaScript | 3,886 | 0,740 | 1,606 | 2,103 | 121,3 |
| Support · Python | 11,369 | 10,963 | 13,984 | 17,279 | 113,3 |

### Écriture des 10 000 paires en JSON · ms

| Métier et langage | Premier | P50 | P95 | P99 | Pic en Mio |
|---|---|---|---|---|---|
| Retours · SiAlors | 11,778 | 5,892 | 6,480 | 6,751 | 23,5 |
| Retours · Go | 10,538 | 5,917 | 8,747 | 11,380 | 25,7 |
| Retours · JavaScript | 4,417 | 4,256 | 4,885 | 5,116 | 115,6 |
| Retours · Python | 14,758 | 14,700 | 18,952 | 38,856 | 75,3 |
| Support · SiAlors | 12,317 | 6,816 | 9,271 | 10,201 | 21,2 |
| Support · Go | 12,785 | 6,911 | 10,195 | 13,714 | 24,5 |
| Support · JavaScript | 5,366 | 4,837 | 6,727 | 7,981 | 121,3 |
| Support · Python | 16,725 | 17,556 | 22,281 | 24,754 | 113,3 |

Le P95 et le P99 sont les 114ᵉ et 119ᵉ valeurs triées sur 120. Le pic est le maximum de mémoire résidente du processus entier, partagé entre les deux phases. Il ne mesure pas les allocations d’une opération.

## Le même travail, une autre série.

Le second passage utilise les mêmes sources, fichiers, effectifs, ordres et règles de vérification. Les variations mesurent la sensibilité aux conditions d’exécution sur ce Mac.

### Deux médianes par phase et par langage, en ms

| Dossier et langage | Calcul 1 | Calcul 2 | JSON 1 | JSON 2 |
|---|---|---|---|---|
| Retours · SiAlors | 0,584 | 1,178 | 5,892 | 11,364 |
| Retours · Go | 0,472 | 0,944 | 5,917 | 10,578 |
| Retours · JavaScript | 0,548 | 1,175 | 4,256 | 8,251 |
| Retours · Python | 9,039 | 19,626 | 14,700 | 30,199 |
| Support · SiAlors | 0,832 | 1,156 | 6,816 | 8,919 |
| Support · Go | 0,675 | 0,949 | 6,911 | 9,255 |
| Support · JavaScript | 0,740 | 1,069 | 4,837 | 6,657 |
| Support · Python | 10,963 | 15,962 | 17,556 | 23,941 |

### Par rapport au programme Go spécialisé

Calcul · Sur les retours, l’écart de SiAlors est de +23,8 % puis +24,7 %. Sur le support, il est de +23,4 % puis +21,8 %. Un écart positif signifie un temps plus long.

Écriture du rapport · Sur les retours, l’écart de SiAlors est de -0,4 % puis +7,4 %. Sur le support, il est de -1,4 % puis -3,6 %. Un écart positif signifie un temps plus long.

Sur les grands lots, la médiane d’écriture du rapport représente de 7,7 à 10,1 fois la médiane de calcul en SiAlors. Pour réduire le temps total, il faudra donc aussi étudier la production du JSON.

Les deux phases sont mesurées à chaque passage. La somme de deux médianes ne donne pas la médiane de bout en bout. Relevés · avis-v2.json et dev.5-confirmation/avis-v2.json.

## Où le moteur ralentit-il ?

Sur chaque situation, les deux versions et le programme Go optimisé traitent les mêmes 1 200 fichiers de 10 000 valeurs. Les temps sont exprimés en microsecondes par fichier.

| Fichier | P50 dev.4 | P50 dev.5 | Écart | P50 Go | P99 dev.4 | P99 dev.5 |
|---|---|---|---|---|---|---|
| capteurs | 101,2 | 100,7 | -0,5 % | 203,0 | 186,3 | 263,0 |
| commandes | 198,4 | 198,5 | +0,1 % | 333,8 | 270,7 | 327,7 |
| froid | 79,4 | 79,2 | -0,2 % | 203,5 | 223,0 | 160,5 |
| expeditions | 228,2 | 226,6 | -0,7 % | 362,7 | 389,7 | 484,0 |
| retards | 118,9 | 119,9 | +0,9 % | 246,1 | 205,0 | 388,6 |
| energie | 255,2 | 259,6 | +1,7 % | 384,2 | 419,7 | 449,8 |
| attente | 90,5 | 90,2 | -0,2 % | 216,2 | 181,9 | 139,8 |
| stock | 172,8 | 174,4 | +0,9 % | 277,5 | 287,7 | 267,8 |
| equipes | 143,9 | 141,9 | -1,4 % | 288,6 | 1 305,6 | 1 219,7 |
| report | 184,1 | 184,0 | -0,1 % | 305,4 | 241,6 | 286,6 |
| cartons | 169,5 | 169,5 | ≈ 0 % | 298,1 | 287,5 | 325,4 |
| thermostat | 150,4 | 150,9 | +0,3 % | 253,6 | 248,0 | 265,4 |
| palettes | 170,0 | 173,1 | +1,8 % | 391,8 | 466,2 | 579,9 |
| garantie | 140,7 | 141,2 | +0,4 % | 231,7 | 257,2 | 255,5 |
| franchise | 104,9 | 104,4 | -0,5 % | 157,5 | 208,6 | 237,7 |
| alerte | 74,9 | 74,9 | ≈ 0 % | 83,5 | 135,8 | 133,0 |
| tarifs | 145,4 | 147,2 | +1,2 % | 233,9 | 306,3 | 304,5 |
| plafond | 93,0 | 93,4 | +0,4 % | 184,4 | 290,1 | 242,2 |

Face à la dev.4, 10 médianes et 10 P99 augmentent. La plus forte hausse de P99 concerne « retards » (+89,5 %).

Dans la seconde série, le P99 de « retards » passe de 202,3 à 240,5 µs. Le P99 augmente sur 5 cas dans cette série. La hausse se répète dans 1 cas sur 18.

La dev.5 prend moins de temps que Go optimisé sur 18 médianes, 18 P95 et 18 P99 sur 18. Le P99 reste sensible à la charge du poste. Sources · latences-v2.json et dev.5-confirmation/latences-v2.json.

## Un fichier, six chemins de calcul.

Cette série utilise 40 fichiers par situation. La voie générale de SiAlors et le témoin Go non spécialisé donnent deux repères supplémentaires. Les sorties sont vérifiées séparément.

### Médianes par fichier en microsecondes

| Fichier | Dev.5 | Générale | Go | Go optimisé | Python | JavaScript |
|---|---|---|---|---|---|---|
| capteurs | 100,4 | 3 950,5 | 621,6 | 200,5 | 6 995,0 | 5 321,8 |
| commandes | 201,5 | 1 114,1 | 431,7 | 328,9 | 2 034,3 | 901,3 |
| froid | 74,8 | 856,3 | 224,2 | 191,0 | 1 344,9 | 763,9 |
| expeditions | 210,6 | 1 111,0 | 449,8 | 335,0 | 1 955,2 | 958,1 |
| retards | 103,9 | 856,4 | 241,8 | 206,4 | 1 423,2 | 974,4 |
| energie | 232,7 | 1 021,7 | 466,6 | 352,0 | 2 125,3 | 1 141,0 |
| attente | 83,5 | 962,6 | 236,6 | 193,7 | 1 000,9 | 830,2 |
| stock | 175,7 | 842,1 | 284,9 | 278,6 | 1 604,4 | 781,1 |
| equipes | 99,2 | 845,1 | 233,6 | 201,0 | 1 090,4 | 748,2 |
| report | 179,7 | 833,4 | 327,6 | 283,2 | 1 566,0 | 1 054,2 |
| cartons | 152,0 | 539,2 | 315,5 | 279,0 | 1 445,4 | 837,4 |
| thermostat | 130,2 | 813,8 | 244,7 | 220,1 | 1 615,6 | 708,6 |
| palettes | 115,0 | 714,2 | 425,9 | 321,9 | 1 360,7 | 976,2 |
| garantie | 115,9 | 640,4 | 214,9 | 189,3 | 1 314,2 | 765,9 |
| franchise | 86,2 | 1 099,4 | 287,0 | 131,1 | 1 281,9 | 873,6 |
| alerte | 63,5 | 1 047,1 | 200,0 | 66,3 | 864,3 | 768,9 |
| tarifs | 128,4 | 3 258,4 | 219,1 | 182,5 | 779,5 | 805,4 |
| plafond | 78,5 | 811,3 | 201,9 | 149,9 | 1 144,4 | 699,5 |

Les 18 exercices sur des nombres, les quatre situations de colis et les quatre mesures d’avis composent les 26 entrées du graphique du site. L’unité et le périmètre dépendent du travail choisi.

Environnement · Mac Apple M3, go1.27.5, Node.js v24.19.0, Python 3.14.6. Ces résultats concernent les programmes testés et les fichiers indiqués. Source · flux-v2.json.

## Garder le même budget de calcul.

Le banc historique applique deux règles sur chaque dossier. Il compare les décisions hors chronomètre, y compris celles qui restent inchangées. La rédaction du nouveau rapport est mesurée à part.

### Médianes en ms par nombre de processeurs logiques

| Situation | SiAlors 1 | Go 1 | SiAlors 2 | Go 2 | SiAlors 4 | Go 4 |
|---|---|---|---|---|---|---|
| site | 0,320 | 0,321 | 0,169 | 0,167 | 0,144 | 0,149 |
| varie | 0,349 | 0,406 | 0,192 | 0,228 | 0,151 | 0,183 |
| reserve | 0,401 | 0,437 | 0,219 | 0,243 | 0,170 | 0,191 |
| diffusion | 0,304 | 0,353 | 0,178 | 0,202 | 0,141 | 0,165 |
| rendement | 0,396 | 0,422 | 0,237 | 0,241 | 0,177 | 0,197 |
| echeance | 0,397 | 0,515 | 0,233 | 0,291 | 0,181 | 0,226 |
| export | 0,365 | 0,393 | 0,212 | 0,218 | 0,168 | 0,181 |
| qualite | 0,391 | 0,412 | 0,217 | 0,234 | 0,174 | 0,188 |
| location | 0,603 | 1,425 | 0,318 | 0,757 | 0,251 | 0,560 |
| entretien | 0,943 | 1,834 | 0,503 | 0,988 | 0,364 | 0,733 |
| achats | 0,396 | 0,434 | 0,212 | 0,235 | 0,173 | 0,195 |
| tri | 2,168 | 2,553 | 1,105 | 1,276 | 0,812 | 0,945 |
| recours | 0,997 | 1,597 | 0,530 | 0,824 | 0,384 | 0,603 |
| colisage | 0,378 | 0,439 | 0,204 | 0,236 | 0,171 | 0,197 |
| uniques | 3,130 | 4,328 | 1,668 | 2,145 | 1,158 | 1,554 |
| relais | 1,599 | 4,598 | 0,847 | 2,421 | 0,586 | 1,698 |

SiAlors obtient une médiane inférieure à celle du témoin Go spécialisé sur 16 situations avec un processeur logique, 15 avec deux et 16 avec quatre. Chaque série comporte 100 mesures.

33 413 décisions changent et 126 587 sont conservées. Les 9 600 mesures sont dans duel-v2.json et deux-v2.json. La série à quatre langages est dans comparatif-v2.json.

## Quand les destinations se concentrent.

Une clé texte permet de regrouper les colis par ville. Chaque lot restitue aussi les groupes vides. Pour la tarification, chaque réponse JSON est relue et comparée.

### Médianes en ms sur 60 lots de 10 000 dossiers

| Situation | Dev.4 | Dev.5 | Go | Python | JavaScript | Dev.5 bis |
|---|---|---|---|---|---|---|
| Répartition égale | 4,604 | 4,848 | 2,022 | 4,990 | 4,478 | 4,631 |
| Cinq villes vides | 4,184 | 4,458 | 2,082 | 4,812 | 4,197 | 4,373 |
| Pointe sur Lyon | 4,111 | 4,603 | 2,188 | 4,728 | 4,674 | 3,997 |
| Tarifs JSON | 14,737 | 14,603 | 6,790 | 12,653 | 4,856 | 13,175 |

Sur les huit médianes comparées, 8 sont plus faibles avec le programme Go spécialisé. Chaque série couvre 2,4 millions d’envois par voie. Les résultats du second passage complètent la première série.

### Numéros de quai, médianes par lot en µs

| Numéros | Dev.4 | Dev.5 | Direct | Go | Go dense |
|---|---|---|---|---|---|
| Répartition initiale | 104,6 | 110,0 | 101,4 | 521,4 | 131,6 |
| Décalés | 266,2 | 294,9 | 229,0 | 597,7 | 178,2 |
| Dispersés | 237,4 | 269,2 | 245,7 | 618,8 | 370,9 |
| Forte pointe | 175,5 | 169,9 | 167,4 | 546,4 | 167,1 |

Ici, la voie directe conserve seulement les numéros. Le premier profil comprend 180 lots. Les trois autres en comptent 90 chacun. Un numéro en double doit toujours interrompre le calcul.

Les clés entières et les clés texte n’ont ni le même coût ni le même format d’entrée. Sources · destinations-v2.json, quais-v2.json, variations-v2.json et dev.5-confirmation/destinations-v2.json.

## Du fichier à la correction.

Les deux lecteurs préparent le même programme pour la même machine d’exécution. Deux campagnes de 160 mesures par source confrontent la dev.4 et la dev.5 au lecteur écrit en Go.

### Compilation complète, médianes en µs

| Source | Dev.4 A | Dev.5 A | Go A | Dev.4 B | Dev.5 B | Go B |
|---|---|---|---|---|---|---|
| Colisage | 9,23 | 9,06 | 9,58 | 9,58 | 10,92 | 11,40 |
| Tri | 9,85 | 9,33 | 10,23 | 10,69 | 12,21 | 12,79 |
| Relais | 14,15 | 14,62 | 14,67 | 17,29 | 17,81 | 17,21 |
| Remises | 15,35 | 13,83 | 15,12 | 17,02 | 15,69 | 17,27 |
| Anomalies | 16,75 | 14,79 | 17,25 | 16,42 | 16,08 | 18,29 |
| Stable | 17,79 | 17,06 | 18,50 | 18,44 | 19,65 | 21,08 |
| Boutique | 52,08 | 49,42 | 58,02 | 58,46 | 54,46 | 63,83 |
| Achats | 192,23 | 181,04 | 220,21 | 211,15 | 216,27 | 255,40 |
| Compilateur | 779,83 | 740,73 | 1 524,69 | 832,54 | 858,83 | 1 758,73 |

Le compilateur SiAlors est devant le lecteur Go sur 9 sources puis 8 sur neuf. Le fichier des achats est la copie exacte de l’ancien exercice pour les deux lecteurs. Le nouveau service est contrôlé séparément.

### Éditeur siac, médianes en µs sur 40 sessions

| Projet | Erreur dev.4 | Dev.5 | Correction dev.4 | Dev.5 | Erreur dev.5 bis |
|---|---|---|---|---|---|
| Tri | 84,2 | 86,2 | 29,3 | 29,6 | 81,7 |
| Relais | 103,7 | 102,6 | 37,5 | 49,8 | 92,0 |
| Colisage | 70,8 | 71,1 | 28,7 | 29,2 | 68,6 |

Sur la petite règle de tri, le volume médian alloué par compilation passe de 5 228 à 5 228 octets. Les campagnes conservent aussi les positions et les délais des deux éditeurs.

## Quels délais surveiller ?

Le contrôle SQLite à cent connexions et les essais de prévision locale reprennent les cas historiques. Ils n’estiment pas la durée d’un déploiement en entreprise.

### SQLite · débit et médiane des centiles par passage

| Charge | Reçus/s | P50 en ms | P95 en ms | P99 en ms |
|---|---|---|---|---|
| Continu · Dev.4 | 105 896 | 0,851 | 1,487 | 2,211 |
| Continu · Dev.5 | 100 183 | 0,902 | 1,624 | 2,241 |
| Continu · Go | 106 920 | 0,847 | 1,537 | 1,998 |
| Rafales · Dev.4 | 73 560 | 0,953 | 1,722 | 2,495 |
| Rafales · Dev.5 | 66 040 | 1,090 | 2,002 | 2,647 |
| Rafales · Go | 70 894 | 0,948 | 1,879 | 2,359 |

Par rapport à la dev.4, le débit varie de -5,4 % en continu et de -10,2 % en rafales. Le P99 varie de +1,4 % et +6,1 %. Un débit supérieur est favorable, un P99 supérieur signale davantage d’attente.

À la seconde série, le débit varie de +0,2 % en continu et -4,3 % en rafales. Le P99 varie de +0,3 % et +19,7 %. Les deux campagnes restent séparées.

Par série, 24 passages continus et 12 en rafales par voie, soit 1 080 000 reçus vérifiés. Go garde la clé et le message. SiAlors garde aussi l’état et le résultat. Ces essais ne mesurent pas la nouvelle consignation des retours.

### Prévision locale, erreur absolue moyenne en unités

| Séries | Dernier relevé | Tendance | À relire sur 500 |
|---|---|---|---|
| Hausse | 4,424 | 1,578 | 0 |
| Stationnaire | 4,088 | 3,388 | 0 |
| Pointes isolées | 54,672 | 34,924 | 255 |
| Cycle | 19,810 | 0,820 | 0 |
| Rupture | 2,326 | 37,562 | 423 |
| Baisse | 5,084 | 2,968 | 1 |

Les deux lecteurs ont rejoué les 3 000 prévisions en local. Ces erreurs portent sur des séries fictives, avec 500 essais par situation.

## Une version à retrouver partout.

Le pied de page, le journal des versions et le moteur WebAssembly doivent annoncer la même édition, y compris au retour d’une ancienne fiche.

### Trois chemins vers les reçus

| Parcours | À vérifier |
|---|---|
| Formation | Choisir le projet des avis. Relire R1, recalculer, simuler puis exporter le rapport. |
| Recherche | Saisir « reçu de décision » ou « comparaison de seuil ». Ouvrir le résultat proposé. |
| Journal | Ouvrir l’édition affichée au pied de page. Sélectionner une ancienne version, recharger puis revenir à la plus récente. |

### Du site construit aux fichiers servis

La version 40 du site distribue la dev.5 à 100 % du trafic. Les 335 fichiers publics correspondent au manifeste, avec 91 règles d’en-têtes et 119 règles d’adresse. Les quatre pieds de page et l’ouverture du journal ont été contrôlés sur le domaine public.

Sans compte ni JavaScript, les requêtes GET et HEAD ont couvert 115 documents. Le guide des assistants contient 13 exemples autonomes. La référence est aussi disponible en 11 chapitres. La concaténation redonne les mêmes octets.

Un lecteur externe peut encore filtrer un domaine. Les profils d’agents simulés testent les réponses HTTP. Le dépôt fournit la référence, les exemples et une copie du guide complet. La distribution contient aussi Documentation-LLM.txt.

Adresses · sialors.ayinamaerik.workers.dev/llms.txt, /langage.txt et /llms.json. Source et repères de lecture · github.com/Leghis/SiAlors.

## Ce que couvrent les essais.

Le contrôle porte sur des dossiers fictifs et des applications locales. Les mesures du Mac et les essais de navigation ne remplacent ni une revue indépendante ni une validation en situation réelle.

| Volet | Vérification effectuée |
|---|---|
| Moteur | 58 programmes et 55 décisions en parité. Analyse statique et détection de courses. |
| Entrées générées | 33 cibles et 3 342 986 exécutions sans échec dans la campagne. |
| Projets | 21 projets, 10 sorties, 9 diagnostics et 7 contrôles d’isolement dans le navigateur. |
| Droits | SQLite et PostgreSQL. Deux titulaires, lecture séparée, révocation, conflits, expiration et reprise. |
| Compatibilité | 14 éditions de la 0.9 à la dev.4. Pour chacune, 108 résultats JSON et 128 lignes de simulation comparés. |
| Reconstruction | Trois générations identiques du compilateur par plateforme sur Mac ARM64 et sous Linux ARM64 et x86-64. |
| Site | Trois navigateurs, deux thèmes, 1 210 contrôles de dimensions et 84 vues analysées avec axe-core. Clavier, mouvement réduit, exports et archives. |

### Reproduire le trajet

```sh
./bin/siac avis comparer exemples/avis/regle.sialors \
  exemples/avis/inclusive.sialors exemples/avis/retours.csv
python3 -B scripts/avis_lot.py
```

Hors ligne, ouvrir Avis.html. Sur Mac, la signature de la distribution privée est locale, sans notarisation Apple. L’hôte gère les sauvegardes, les comptes autorisés et la conservation des données.

Sources · docs/mesures/distribution-v2.json, docs/architecture-2.0-dev.5.md et banc/README.md. L’édition précédente reste dans docs/mesures/dev.4.

[Architecture](architecture-2.0-dev.5.md) · [Clients et exemples](../exemples/avis/README.md) · [Règles et commandes](langage.md) · [Protocole du banc](../banc/README.md) · [Campagnes](mesures/) · [Vérification du site](publication-site-2.0-dev.5.md) · [Atelier](https://sialors.ayinamaerik.workers.dev/formation?projet=avis)
