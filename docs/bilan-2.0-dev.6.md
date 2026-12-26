# SiAlors 2.0.0-dev.6 · Bilan de la tâche 3 du 26 décembre 2026

## Quand demander un avis humain ?

SiAlors repère plus tôt le changement de volume. Sur les ruptures sans alerte, l’erreur baisse de 97,73 %. Ce chiffre dépend des dossiers retenus. Sur les mêmes 139 ruptures, la baisse est de 41,2 %.

- **443** ruptures à relire sur 1 000, contre 861 auparavant
- **94** messages sur 100 restent à relire avec le tri prudent
- **3** erreurs graves du réglage élargi sur le second lot

Après un premier pic, vérifier le relevé. Avant tout outil sensible, vérifier les avis, le visa et le droit en vigueur. Aucun temps humain n’a été mesuré.

## La boutique compte 200 retours.

Elle en reçoit d’habitude une centaine par jour. Faut-il déplacer une deuxième équipe ? Le trait plein montre les relevés. Le pointillé montre ce que propose le calcul.

| Situation | Dernier | Médiane | Demain | Ligne | Suite proposée |
|---|---|---|---|---|---|
| Jour 1 | 200 | 100 | 100 | 8 | Vérifier le comptage |
| Jour 2 | 202 | 100 | 201 | 9 | Confirmer le niveau |
| Jour 4 | 198 | 100 | 200 | 11 | Garder l’estimation |
| Pic passé | 100 | 100 | 100 | 10 | Vérifier le pic |

La ligne 8 signale un écart qui peut être passager. La ligne 9 maintient le contrôle malgré une prévision plus haute. La ligne 11 ne réserve aucune équipe.

### Rejouer la décision

```sh
./bin/siac executer projets/intelligence/retours
./bin/sialors tester projets/intelligence/retours
```

Dans Vigilance.html, choisissez une journée puis changez le dernier relevé. Une saisie invalide suspend le calcul et l’export. Le JSON réunit les 23 valeurs, le diagnostic et la ligne retenue.

Relevés · projets/intelligence/retours et projets/controles/vigilance.sialors. Données fictives.

## Prévoir sans connaître la suite.

Le programme reçoit les 23 observations les plus récentes. Le contrôleur conserve la 24ᵉ. Il rapproche la prévision de cette cible après le calcul.

| Groupe | Séries | Rôle |
|---|---|---|
| Historique | 3 000 | Retrouver les écarts déjà publiés |
| Contrôle réservé | 6 000 | Mesurer six profils après gel des réglages |
| Passés identiques | 2 000 | Changer la suite sans modifier le passé |

Le réglage vigilance-1 et le générateur ont été figés avant le tirage de la graine 82191858. Les lecteurs siac et sialors restituent les mêmes décisions. Les dev.3 et dev.5 donnent les mêmes références sur ces séries.

### Trois calculs à distinguer

La médiane porte sur les douze derniers blocs au plus. Le dernier point suit immédiatement une hausse. Le moteur compare aussi une pente robuste et des cycles. Les six dernières périodes de contrôle restent hors du choix initial.

Le diagnostic garde la valeur, la fourchette et le motif de relecture. La fourchette reprend la plus grande erreur de contrôle. Elle ne donne aucune garantie statistique sur la prochaine journée.

Objectif fixé avant le tirage · réduire de moitié l’erreur absolue moyenne des ruptures sans alerte, sans augmenter le nombre de dossiers signalés sur les ruptures ni sur le lot complet.

Relevés · banc/vigilance/gel.json, protocole.py et qualifier.py. Le témoin historique vient des anciennes éditions.

## Qui passe sans alerte ?

Le critère de départ est atteint. Une partie du résultat vient du choix des dossiers à faire relire. Pour comprendre ce qui a changé, il faut aussi figer la population.

| Ruptures | Effectif | Dev.3 | Dev.6 | Dernier |
|---|---|---|---|---|
| Toutes les ruptures | 1 000 | 35,736 | 19,619 | 2,298 |
| Sans alerte en dev.3 | 139 | 79,799 | 46,899 | 2,460 |
| Sans alerte en dev.6 | 557 | 2,074 | 1,811 | 2,262 |
| Sans alerte dans les deux | 1 | 1,000 | 2,000 | 2,000 |

Chaque valeur mesure une erreur absolue moyenne, en demandes par jour. Plus elle est basse, plus le calcul est proche de la cible. Le dernier relevé est recalculé sur le même groupe.

### Les sous-ensembles changent

Le critère compare 79,799 sur les 139 cas laissés par la dev.3 à 1,811 sur les 557 de la dev.6. La dev.6 ajoute 138 alertes et en lève 556. Un seul dossier passe dans les deux versions.

Sur les seuls 139 cas de départ, l’erreur passe de 79,8 à 46,9, soit -41,2 %. Sur les 1 000 ruptures, elle baisse de 45,1 %.

Si la rupture est déjà confirmée par un événement extérieur, privilégier le dernier point sur ce type de série. En cas de doute, garder la décision humaine avant toute conséquence.

Relevés · docs/mesures/vigilance-v2.json · controle, profil Rupture et décomptes des deux ensembles.

## Une même hausse, deux futurs.

La première observation d’une rupture est le cas le plus difficile. Le tableau regroupe les séries selon la durée réelle du changement, révélée après l’essai.

| Relevés | Cas | Dev.3 | Dev.6 | Dernier | À relire |
|---|---|---|---|---|---|
| 1 | 142 | 122,993 | 126,817 | 2,211 | 142 |
| 2 | 147 | 114,320 | 2,109 | 2,497 | 147 |
| 3 | 154 | 2,019 | 1,896 | 2,318 | 154 |
| 4 | 146 | 2,164 | 2,000 | 2,267 | 0 |
| 5 | 125 | 2,216 | 1,760 | 2,256 | 0 |
| 6 | 151 | 2,000 | 1,815 | 2,305 | 0 |
| 7 | 135 | 1,926 | 1,652 | 2,215 | 0 |

L’erreur augmente le premier jour. Les 142 dossiers sont signalés. Au deuxième relevé, elle descend de 114,32 à 2,11. Les 147 dossiers restent à relire. La durée n’est jamais fournie au moteur.

### Pourquoi garder les fausses alertes visibles ?

Sur 1 000 paires de passés identiques, le dernier volume double. Puis il revient à la normale dans un cas et reste élevé dans l’autre. Toutes les séries sont signalées. Le contrôle signale 1 000 ruptures et fait aussi relire 1 000 pointes passagères.

Le coût de cette prudence dépend du service. Pour chaque série signalée, une personne doit vérifier le comptage, les doublons et les circonstances de la hausse.

Relevés · vigilance-v2.json · parDuree et jumeaux. Les paires sont à part du lot de 6 000.

## Le cycle garde son avantage.

Sur l’ensemble du lot réservé, l’erreur baisse de 12,88 à 10,14 unités. Le meilleur repère dépend du profil observé.

| Profil | Dev.3 | Dev.6 | Dernier | Médiane | Relus 3 / 6 |
|---|---|---|---|---|---|
| Hausse | 1,485 | 1,485 | 4,466 | 27,396 | 0 / 0 |
| Stationnaire | 3,584 | 3,584 | 4,426 | 3,569 | 0 / 0 |
| Pointes isolées | 32,738 | 32,377 | 58,770 | 30,251 | 446 / 447 |
| Cycle | 0,910 | 0,910 | 20,943 | 13,701 | 0 / 0 |
| Rupture | 35,736 | 19,619 | 2,298 | 97,018 | 861 / 443 |
| Baisse | 2,854 | 2,854 | 5,099 | 27,771 | 0 / 0 |

Chaque ligne regroupe 1 000 séries. La dernière colonne donne les demandes de relecture en dev.3 puis en dev.6. Sur les pointes, la médiane reste meilleure et la dev.6 demande un contrôle de plus.

### Ce qui passe sans alerte

| Profil | Cas dev.3 | Erreur dev.3 | Cas dev.6 | Erreur dev.6 |
|---|---|---|---|---|
| Hausse | 1000 | 1,485 | 1000 | 1,485 |
| Stationnaire | 1000 | 3,584 | 1000 | 3,584 |
| Pointes isolées | 554 | 37,883 | 553 | 36,684 |
| Cycle | 1000 | 0,910 | 1000 | 0,910 |
| Rupture | 139 | 79,799 | 557 | 1,811 |
| Baisse | 1000 | 2,854 | 1000 | 2,854 |

Sur les 3 000 séries historiques, les relectures passent de 679 à 475. L’erreur globale passe de 13,5 à 10,0. Sur les 6 000 nouvelles séries, 890 sont signalées contre 1 307.

Relevés · previsions-v2.json et vigilance-v2.json. Les deux lots sont synthétiques.

## Six accords sur cent messages.

Le réglage prudent ne produit aucune erreur grave sur le lot réservé. Il ne résout pas pour autant la charge du service. Il faut relire 94 messages, puis vérifier les six demandes de visa.

### Premier lot, utilisé pour les réglages

| Calcul | Justes | Graves | Autres | À relire | µs méd. |
|---|---|---|---|---|---|
| Enrichi seul | 27 | 3 | 0 | 70 | 1,62 |
| Classique seul | 6 | 0 | 0 | 94 | 0,54 |
| Deux avis prudents | 6 | 0 | 0 | 94 | 7,21 |
| Deux avis élargis | 19 | 0 | 0 | 81 | 7,25 |

### Nouveau lot, après le choix du second modèle

| Calcul | Justes | Graves | Autres | À relire | µs méd. |
|---|---|---|---|---|---|
| Enrichi seul | 30 | 5 | 0 | 65 | 1,75 |
| Classique seul | 6 | 0 | 0 | 94 | 0,54 |
| Deux avis prudents | 6 | 0 | 0 | 94 | 7,62 |
| Deux avis élargis | 22 | 3 | 0 | 75 | 7,46 |

Les avis prudents s’appuient sur neuf exemples communs avec deux modes de classement. Le modèle classique seul obtient ici les mêmes comptes. Le second contrôle n’améliore pas ces chiffres. Il permet de refuser un désaccord et d’identifier les deux versions utilisées.

Le réglage élargi ajoute des exemples pour la classe rare et rééquilibre les sujets. Le premier lot ne révèle pas ses trois erreurs sur le second. Un nouveau réglage aurait besoin d’un autre lot réservé.

Relevés · classement-v2.json, les 200 messages de projets/intelligence/reclamation et les réglages de banc/vigilance/tri.sha256.

## Quand deux avis se trompent.

« Une livraison de romans est le thème du spectacle. » Le mot livraison suffit aux deux modèles de la variante élargie. Ce client ne demande pourtant aucun suivi de colis.

| Cas | Message | Classe proposée |
|---|---|---|
| C062 | Une livraison de romans est le thème du spectacle | livraison |
| C067 | Je ne sais pas si ma facture est concernée | facture |
| C074 | Peut-être que le problème vient du paiement | facture |

### La variante élargie sur les 100 nouveaux messages

| Catégorie | Cas | Justes | Graves | À relire | µs méd. | µs P95 |
|---|---|---|---|---|---|---|
| Livraison | 24 | 11 | 0 | 13 | 8,08 | 14,17 |
| Facture | 20 | 10 | 0 | 10 | 7,67 | 9,17 |
| Sécurité | 8 | 1 | 0 | 7 | 7,46 | 9,75 |
| Hors sujet | 12 | 0 | 1 | 11 | 7,38 | 9,54 |
| Ambigu | 12 | 0 | 2 | 10 | 7,35 | 9,42 |
| Contradiction | 12 | 0 | 0 | 12 | 6,17 | 7,58 |
| Exclusion | 12 | 0 | 0 | 12 | 6,46 | 11,67 |
| Ensemble | 100 | 22 | 3 | 75 | 7,46 | 10,38 |

Une orientation est grave si aucune destination n’était attendue ou si l’erreur implique la sécurité. Les autres erreurs confondent livraison et facture. Les deux dernières demandes expriment un doute qui doit être clarifié.

Relevés · classement-v2.json · confirmation, equilibre. La relecture des textes est possible dans le fichier brut.

## Un accord mérite encore un visa.

La supervision prudente conserve le seuil de 60. Le score sur 100 est une marge entre les premiers choix. Il ne donne pas la probabilité que le client ait été compris.

| Catégorie | Cas | Justes | Graves | À relire | µs méd. | µs P95 |
|---|---|---|---|---|---|---|
| Livraison | 24 | 2 | 0 | 22 | 7,83 | 23,54 |
| Facture | 20 | 3 | 0 | 17 | 8,00 | 25,67 |
| Sécurité | 8 | 1 | 0 | 7 | 8,04 | 13,50 |
| Hors sujet | 12 | 0 | 0 | 12 | 7,58 | 9,00 |
| Ambigu | 12 | 0 | 0 | 12 | 7,58 | 10,00 |
| Contradiction | 12 | 0 | 0 | 12 | 6,31 | 11,00 |
| Exclusion | 12 | 0 | 0 | 12 | 6,42 | 8,75 |
| Ensemble | 100 | 6 | 0 | 94 | 7,62 | 14,46 |

Le lot ne contient que huit messages de sécurité. Les exclusions et les sujets contradictoires restent tous suspendus dans les deux lots. Le moteur traite une exclusion avant le score. Un accord admissible attend encore la validation du service.

### Ce que mesure le chronomètre

Après quatre tours de chauffe par message, les 4 000 mesures de la première série totalisent 38,639 ms et les suivantes 31,158 ms. Le P99 par message vaut 64,25 puis 24,08 µs. Les deux avis et le dossier en mémoire sont inclus.

Ni l’attente du client ni le temps du relecteur ne sont chronométrés. Avec une règle de visa systématique, les 94 dossiers à interpréter et les six propositions à valider mobilisent tous une personne.

Relevés · classement-v2.json et dev.6-confirmation/classement-v2.json. Les deux campagnes réutilisent les mêmes textes.

## La ligne 35 suspend l’agent.

Les deux modèles lisent « suivi du colis ». L’agent s’arrête avant les arguments de la fonction. Il attend le visa d’une autre personne habilitée.

```sialors
  étape dossier = confier(accueil, message, numero)
  si dossier = numero + 1 alors proposer "Ouvrir le suivi" requiert escalade
  si dossier = numero + 2 alors proposer "Contrôler la facture" requiert escalade
  sinon proposer "Examiner l’incident" requiert escalade
```

| Essai | Conséquence avant une action extérieure |
|---|---|
| Livraison et facture | Exiger une clarification avant tout outil. |
| Exclusion explicite | Garder le dossier à relire, même au seuil le plus bas. |
| Deux classes différentes | Suspendre l’agent et conserver les deux versions. |
| Visa refusé ou révoqué | Bloquer la reprise du dossier. |
| Échéance à 300 s | Refuser dès la première seconde hors délai. |
| Droit retiré | Contrôler le droit au calcul et avant la proposition. |
| Accord encore valable | Proposer d’ouvrir le suivi à la ligne 36. |

L’identité de l’auteur, la révision, les faits, les sources et la politique lient le reçu. Changer le dossier ou le programme impose un nouvel examen. Aucun reçu ne contient le texte de la réclamation.

Sur vingt reprises concurrentes, une seule reçoit le nouveau résultat. Le calcul local doit rester pur. L’hôte authentifie les personnes et empêche les doubles effets à la livraison.

Relevés · scripts/supervision.py, conduite/supervision_test.go et projets/intelligence/reclamation. L’essai de désaccord inverse volontairement les étiquettes du second modèle.

## Où SiAlors se rapproche de Go.

Pour 6 000 prévisions de retour, le moteur typé prend environ 8 % de plus que l’appel direct en Go. Pour deux règles courtes sur des indicateurs déjà calculés, Go reste nettement plus rapide.

### Campagne 1 · médianes par lot en millisecondes

| Opération | Entrées | SiAlors | Go | JavaScript | Python |
|---|---|---|---|---|---|
| Prévision | 6 000 | 81,854 | 75,568 | 423,350 | 783,241 |
| Relecture | 6 000 | 0,861 | 0,046 | 0,081 | 1,112 |
| Classement | 200 | 0,112 | 0,118 | 0,204 | 0,542 |
| Accord | 10 000 | 0,710 | 0,092 | 0,132 | 1,477 |

### Campagne 2 · médianes par lot en millisecondes

| Opération | Entrées | SiAlors | Go | JavaScript | Python |
|---|---|---|---|---|---|
| Prévision | 6 000 | 80,177 | 74,415 | 408,515 | 783,169 |
| Relecture | 6 000 | 0,798 | 0,044 | 0,079 | 1,029 |
| Classement | 200 | 0,110 | 0,111 | 0,193 | 0,510 |
| Accord | 10 000 | 0,625 | 0,076 | 0,127 | 1,273 |

Chaque passage couvre 22 200 résultats répartis sur quatre opérations. Les réponses de chaque langage sont vérifiées après l’arrêt du chronomètre, y compris les dossiers inchangés. Les deux séries utilisent les mêmes fichiers.

Go appelle la même primitive de prévision que SiAlors. Python et JavaScript réimplémentent le calcul. Le classement chronométré ici produit un seul avis classique, avec une trace dans SiAlors. Le registre, le visa et les délais humains sont exclus.

Relevés · vigilance-temps-v2.json et dev.6-confirmation/vigilance-temps-v2.json. Mac Apple M3, mémoire locale.

## Le premier appel et la suite.

Huit ordres de passage alternent les langages. Le premier calcul est isolé. Chaque processus effectue trois tours de chauffe au total et quinze mesures retenues, soit 120 mesures par opération et par langage.

| Calcul | Langage | Premier | Médiane | P95 | P99 | Pic Mio |
|---|---|---|---|---|---|---|
| Prévision | SiAlors | 81,774 | 81,854 | 144,137 | 378,956 | 32,8 |
| Prévision | Go | 75,121 | 75,568 | 107,692 | 127,414 | 29,7 |
| Prévision | JavaScript | 425,993 | 423,350 | 766,049 | 1 193,001 | 131,9 |
| Prévision | Python | 791,058 | 783,241 | 1 975,494 | 2 886,930 | 31,7 |
| Relecture | SiAlors | 0,859 | 0,861 | 1,422 | 2,163 | 12,9 |
| Relecture | Go | 0,046 | 0,046 | 0,296 | 0,379 | 11,8 |
| Relecture | JavaScript | 1,092 | 0,081 | 0,416 | 0,949 | 65,8 |
| Relecture | Python | 0,998 | 1,112 | 1,370 | 1,471 | 22,7 |
| Classement | SiAlors | 0,140 | 0,112 | 0,371 | 0,459 | 10,9 |
| Classement | Go | 0,156 | 0,118 | 0,174 | 0,264 | 7,1 |
| Classement | JavaScript | 0,542 | 0,204 | 0,417 | 0,519 | 53,6 |
| Classement | Python | 0,618 | 0,542 | 0,685 | 0,797 | 18,7 |
| Accord | SiAlors | 0,642 | 0,710 | 1,349 | 1,720 | 18,5 |
| Accord | Go | 0,348 | 0,092 | 0,400 | 0,474 | 14,8 |
| Accord | JavaScript | 1,181 | 0,132 | 0,600 | 1,194 | 73,7 |
| Accord | Python | 1,220 | 1,477 | 2,043 | 2,842 | 25,7 |

Les durées sont en millisecondes par lot. Le premier calcul est la médiane des huit premières opérations. Le pic en mébioctets concerne le processus entier. Les répartitions de mémoire des langages sont différentes.

Le P99 correspond au 119ᵉ temps sur 120, du plus rapide au plus lent. Un seul retard peut peser lourd. Il faut le lire avec la seconde campagne et ses mesures brutes.

Relevés · banc/vigilance/mesurer.py et séquences brutes de la première campagne. Aucune promesse de délai.

## Les seize métiers restent mesurés.

Chaque politique compare les décisions avant et après sur 10 000 dossiers. Les 20 000 avis de chaque scénario ont été contrôlés. Les temps médians en millisecondes proviennent de cent séries.

| Métier | SA 1 | Go 1 | SA 2 | Go 2 | SA 4 | Go 4 |
|---|---|---|---|---|---|---|
| Support | 0,321 | 0,307 | 0,174 | 0,173 | 0,149 | 0,152 |
| Réponses | 0,344 | 0,398 | 0,190 | 0,226 | 0,155 | 0,184 |
| Stock | 0,388 | 0,432 | 0,218 | 0,225 | 0,175 | 0,187 |
| Brouillon | 0,308 | 0,360 | 0,171 | 0,199 | 0,148 | 0,167 |
| Cadence | 0,426 | 0,447 | 0,227 | 0,240 | 0,181 | 0,197 |
| Échéance | 0,425 | 0,536 | 0,228 | 0,290 | 0,185 | 0,225 |
| Export | 0,393 | 0,410 | 0,208 | 0,218 | 0,172 | 0,189 |
| Qualité | 0,397 | 0,456 | 0,213 | 0,227 | 0,186 | 0,216 |
| Location | 0,622 | 1,435 | 0,310 | 0,741 | 0,270 | 0,588 |
| Entretien | 0,974 | 1,885 | 0,492 | 0,981 | 0,375 | 0,756 |
| Achats | 0,414 | 0,438 | 0,208 | 0,234 | 0,184 | 0,205 |
| Tri | 2,125 | 2,435 | 1,098 | 1,277 | 0,778 | 0,921 |
| Recours | 1,017 | 1,598 | 0,515 | 0,841 | 0,386 | 0,622 |
| Cartons | 0,397 | 0,455 | 0,227 | 0,229 | 0,168 | 0,195 |
| Doublons | 3,270 | 4,487 | 1,786 | 2,515 | 1,209 | 1,597 |
| Relais | 1,606 | 4,538 | 0,839 | 2,427 | 0,608 | 1,706 |

SA désigne SiAlors. Le chiffre indique le nombre de processeurs logiques. La médiane de SiAlors est plus basse dans 15 cas sur 16 avec un processeur, 15 avec deux et 16 avec quatre.

Les deux programmes lisent le texte déjà en mémoire. Le disque, la compilation et la comparaison exhaustive des réponses restent hors du chronomètre. Les plafonds de processeurs sont les mêmes des deux côtés.

Relevés · duel-v2.json, deux-v2.json et comparatif-v2.json. Le comparatif à quatre langages conserve chaque résultat.

## Dix mille valeurs par fichier.

Chaque programme lit les valeurs et écrit sa réponse en mémoire. Le calcul spécialisé de Go combine lecture et traitement. Les temps ci-dessous sont les médianes de 40 fichiers, en microsecondes.

| Situation | SiAlors | Go optimisé | JavaScript | Python |
|---|---|---|---|---|
| capteurs | 101,25 | 203,54 | 5 102,15 | 6 950,85 |
| commandes | 240,56 | 375,98 | 1 173,73 | 2 404,29 |
| froid | 74,71 | 194,31 | 764,83 | 1 449,27 |
| expeditions | 210,60 | 351,67 | 1 012,67 | 2 150,02 |
| retards | 103,25 | 220,56 | 1 057,17 | 1 542,46 |
| energie | 273,60 | 369,79 | 1 412,60 | 2 393,77 |
| attente | 83,73 | 194,38 | 837,29 | 1 006,83 |
| stock | 174,94 | 291,96 | 828,52 | 1 637,60 |
| equipes | 114,62 | 214,33 | 946,31 | 1 256,88 |
| report | 307,58 | 445,50 | 1 778,15 | 3 005,81 |
| cartons | 251,10 | 414,42 | 1 270,48 | 2 133,58 |
| thermostat | 135,94 | 226,12 | 889,77 | 1 846,65 |
| palettes | 114,48 | 312,83 | 1 028,69 | 1 410,15 |
| garantie | 119,77 | 207,56 | 793,27 | 1 474,98 |
| franchise | 89,52 | 133,56 | 890,58 | 1 260,04 |
| alerte | 65,92 | 67,33 | 770,29 | 826,35 |
| tarifs | 214,52 | 182,40 | 846,06 | 792,29 |
| plafond | 81,75 | 154,04 | 671,04 | 1 102,35 |

Sur une autre série de 1 200 fichiers par situation, SiAlors devance Go optimisé sur 18 médianes, 18 P95 et 17 P99 sur 18. Le fichier compte des lignes et des unités différentes selon le scénario.

Relevés · flux-v2.json et latences-v2.json. Les 18 identifiants correspondent aux programmes du dossier banc/flux.

## Où le P99 augmente-t-il ?

Le P99 augmente dans les deux séries sur 5 scénarios. Par ordre du corpus, il s’agit de attente, equipes, report, thermostat, tarifs. Chaque colonne indique des microsecondes par fichier.

| Fichier | Dev.5 · A | Dev.6 · A | Dev.5 · B | Dev.6 · B |
|---|---|---|---|---|
| capteurs | 184,5 | 183,6 | 164,0 | 174,4 |
| commandes | 228,7 | 231,8 | 238,5 | 230,5 |
| froid | 100,4 | 101,5 | 133,0 | 108,6 |
| expeditions | 257,4 | 285,0 | 324,9 | 275,2 |
| retards | 137,8 | 176,6 | 193,4 | 181,2 |
| energie | 457,5 | 426,4 | 311,0 | 387,1 |
| attente | 140,6 | 196,5 | 138,6 | 169,1 |
| stock | 241,0 | 241,7 | 365,2 | 313,4 |
| equipes | 175,9 | 188,9 | 241,5 | 247,9 |
| report | 192,2 | 225,1 | 311,9 | 317,9 |
| cartons | 343,0 | 241,6 | 296,2 | 208,5 |
| thermostat | 218,9 | 234,3 | 233,6 | 271,7 |
| palettes | 165,1 | 174,9 | 490,2 | 457,5 |
| garantie | 183,4 | 174,4 | 306,4 | 301,3 |
| franchise | 144,2 | 233,9 | 207,2 | 173,0 |
| alerte | 102,0 | 107,1 | 106,8 | 98,5 |
| tarifs | 147,9 | 159,4 | 159,8 | 168,2 |
| plafond | 199,2 | 201,8 | 206,6 | 186,4 |

Le P99 est la 1 188ᵉ mesure sur 1 200. Sur les retards, la première hausse ne se répète pas. Les différences peuvent venir de la charge du poste. Les ralentissements reproductibles méritent un examen séparé.

Relevés · latences-v2.json et dev.6-confirmation/latences-v2.json. Deux campagnes, chacune sur 21 600 fichiers.

## Le tri dépend des destinations.

Les quatre fichiers contiennent chacun 10 000 colis. Les deux campagnes comprennent soixante lots par situation. Les durées médianes sont en millisecondes.

| Profil | Dev.5 | Dev.6 | Go | JavaScript | Python |
|---|---|---|---|---|---|
| Équilibre | 4,242 | 4,071 | 1,914 | 3,820 | 4,483 |
| Villes vides | 3,991 | 4,175 | 2,000 | 3,628 | 4,282 |
| Pointe | 3,939 | 4,626 | 1,974 | 4,022 | 4,238 |
| Tarifs JSON | 13,530 | 13,741 | 6,204 | 4,408 | 11,525 |

Quand une ville concentre les colis, toutes les autres destinations doivent rester visibles. Pour les tarifs, chaque groupe et chaque réponse JSON sont rapprochés hors chronomètre.

La médiane augmente dans les deux campagnes pour « Villes vides », « Pointe », « Tarifs JSON ».

### Les mêmes numéros dans une collection

| Identifiants | Dev.5 | Dev.6 | Go | Go dense |
|---|---|---|---|---|
| Courants | 88,81 | 90,02 | 426,90 | 119,21 |
| Décalés | 242,90 | 245,06 | 453,94 | 144,17 |
| Dispersés | 210,13 | 207,75 | 521,62 | 301,35 |
| Concentrés | 150,46 | 149,69 | 505,48 | 163,71 |

Relevés · Bas du tableau en µs par lot. Voir destinations-v2.json, sa confirmation, quais-v2.json et variations-v2.json.

## De l’erreur à la correction.

L’éditeur ouvre le même fichier, signale la même position et reçoit la même correction. Les lecteurs sialors et siac ont été testés. Voici les médianes de siac, en microsecondes.

| Fichier | Erreur 5 | Erreur 6 | Corrigé 5 | Corrigé 6 |
|---|---|---|---|---|
| tri · A | 87,62 | 87,46 | 29,83 | 28,65 |
| relais · A | 99,56 | 100,33 | 37,79 | 36,73 |
| colisage · A | 68,40 | 68,27 | 29,02 | 29,02 |
| tri · B | 85,52 | 84,63 | 29,48 | 29,25 |
| relais · B | 93,44 | 95,56 | 35,85 | 36,21 |
| colisage · B | 69,56 | 68,06 | 29,46 | 30,29 |

### Compiler neuf sources identiques

| Source | Dev.5 A | Dev.6 A | Dev.5 B | Dev.6 B |
|---|---|---|---|---|
| colisage | 8,31 | 8,48 | 8,08 | 7,88 |
| tri | 9,38 | 9,35 | 8,38 | 8,38 |
| relais | 13,73 | 13,75 | 12,21 | 12,69 |
| remises | 14,48 | 13,92 | 12,79 | 12,54 |
| anomalies | 14,52 | 14,69 | 14,12 | 13,38 |
| stable | 17,46 | 16,92 | 16,17 | 16,21 |
| boutique | 47,38 | 49,62 | 46,29 | 46,00 |
| achats | 185,52 | 179,54 | 165,77 | 163,40 |
| compilateur | 748,56 | 756,27 | 698,02 | 684,08 |

Deux campagnes de 160 mesures par lecteur et par source. Pour retrouver une ancienne compilation, le cas achats conserve sa source historique. Les services actuels ont leurs propres contrôles.

Relevés · editeurs-v2.json et sa confirmation, mediane160-v2.json et seconde-v2.json. Les deux tableaux sont en µs.

## Le débit en rafales recule.

Cent connexions soumettent 10 000 messages avec SQLite. Les mêmes clés et contenus sont vérifiés. Chaque campagne compte 24 passages en continu et douze en rafales.

| Régime | Dev.5 /s | Dev.6 /s | Débit | P99 · 5 | P99 · 6 |
|---|---|---|---|---|---|
| Continu A | 128 045 | 127 714 | -0,3 % | 1,621 | 1,585 |
| Continu B | 128 433 | 126 942 | -1,2 % | 1,729 | 1,728 |
| Rafales A | 104 540 | 101 216 | -3,2 % | 1,703 | 1,767 |
| Rafales B | 109 258 | 106 864 | -2,2 % | 1,311 | 1,304 |

Le débit est exprimé en reçus par seconde. Un résultat élevé est préférable. Le P99 est la médiane des P99 par passage, en millisecondes. En rafales, la baisse du débit se répète. Le délai de queue varie entre les deux essais.

### Calculer puis écrire les décisions

| Métier | Changements | Identiques | Calcul ms | JSON ms |
|---|---|---|---|---|
| Retours · A | 3 093 | 6 907 | 0,541 | 5,355 |
| Support · A | 1 819 | 8 181 | 0,570 | 5,154 |
| Retours · B | 3 093 | 6 907 | 0,517 | 5,357 |
| Support · B | 1 819 | 8 181 | 0,547 | 5,076 |

Après redémarrage, les 10 000 reçus de retour ont été rapprochés des décisions initiales. La comparaison de 20 000 avis sur 100 pages conserve toutes les tables et tous les messages. Les dossiers inchangés figurent aussi dans le rapport.

Relevés · continu-v2.json, rafales-v2.json, avis-v2.json et secondes campagnes. Scripts de contrôle des reçus dans scripts/avis_lot.py.

## Retrouver la même version partout.

Le pied de page mène au journal. La fiche de la dev.6 ouvre l’atelier. La boutique, le graphique et le contrôle des deux avis s’exécutent dans le navigateur, sans service d’inférence.

| Ouvrir | À vérifier |
|---|---|
| Jour 1, puis jour 2 | Une alerte accompagne 100, puis 201. La décision change de ligne. |
| Jour 4, puis pointe passée | Le niveau peut être conservé ou nécessiter une vérification du pic. |
| Deux sujets | Le bouton de validation est absent. |
| Suivi, puis visa | Retirer le droit ou avancer de cinq minutes avant la reprise. |
| Hors sujet, puis élargi | Les deux avis se trompent. Refuser le visa. |
| Guide et performances | Les deux programmes et les deux campagnes sont accessibles. |

Le Worker statique n° 41 sert 100 % du trafic. Les 353 fichiers sont identiques à la construction locale. Le contrôle inclut les 125 redirections et la page d’erreur. Les distributions privées restent locales.

### Lire sans l’interface

Sur le site, /langage.txt donne la référence en UTF-8. /llms.txt mène au guide et aux douze chapitres. Les 125 documents ont été relus par GET et HEAD. Un lecteur tiers peut filtrer ce domaine. Le dépôt Leghis/SiAlors fournit aussi un index llms.txt et des fichiers bruts sur la branche main.

Relevés · sialors.ayinamaerik.workers.dev/formation?projet=vigilance et docs/publication-site-2.0-dev.6.md.

## Ce qui est établi et ce qui reste à mesurer.

Les tests portent sur une version de développement, des données fictives et des machines de qualification. La décision d’utiliser un modèle doit tenir compte des risques du service et du coût des relectures.

| Domaine | Résultat du contrôle |
|---|---|
| Lecteurs | 61 programmes, 59 décisions et 23 projets vérifiés. |
| Robustesse | 35 cibles, 14 522 869 exécutions sans échec. |
| Services | Contrats OpenAPI, droits, reprises et lecture seule. SQLite et PostgreSQL sur données jetables. |
| Compatibilité | 15 éditions, 114 résultats JSON et 146 lignes de simulation par édition. Retour arrière testé. |
| Machines | Mac Apple Silicon, deux invités Linux isolés, ARM64 et x86-64, et WebAssembly. |
| Écrans | 1 375 configurations de taille et 128 vues analysées avec axe-core. Trois navigateurs et deux thèmes. |
| Hors connexion | Quatre ateliers et leurs exports vérifiés après extraction de l’archive. |

### Limites à garder visibles

Le classement prudent conserve une forte charge humaine. Les résultats ne donnent ni délai humain ni taux d’erreur garanti. Les exemples d’agents simulent le visa et les droits. L’hôte doit sécuriser les identités, le registre et les effets externes.

La distribution privée Mac porte une signature locale. Elle n’est pas notariée par Apple. Les vérifications automatisées ne constituent pas un audit indépendant.

Relevés · docs/mesures/distribution-v2.json, docs/architecture-2.0-dev.6.md et banc/README.md.

[Prévision et visa](https://sialors.ayinamaerik.workers.dev/formation?projet=vigilance) · [Résultats par scénario](https://sialors.ayinamaerik.workers.dev/comparer?mesures=performances#vigilance) · [Architecture](architecture-2.0-dev.6.md) · [Réclamation](../projets/intelligence/reclamation/README.md) · [Reproduction](../banc/README.md) · [Publication](publication-site-2.0-dev.6.md) · [Inventaire](mesures/distribution-v2.json)
