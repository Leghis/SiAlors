# SiAlors 0.9.0 · Du bouton à la base de données

[Essayer la boutique dans le navigateur](https://sialors.ayinamaerik.workers.dev/services) · [Faire les quatre exercices](https://sialors.ayinamaerik.workers.dev/services#apprendre) · [Comparer les performances](https://sialors.ayinamaerik.workers.dev/performances#reseau09) · [Lire la référence](https://sialors.ayinamaerik.workers.dev/langage.txt)

## Le résultat en une minute

Deux personnes demandent la dernière lampe. Le serveur accorde la première réservation, retire l’unité du stock et prépare l’expédition dans une seule transaction. L’autre personne voit le refus. Les deux écrans affichent « Épuisé ». Une nouvelle tentative avec le même identifiant rend le reçu d’origine. Si la file est pleine, les trois écritures sont annulées.

Le développeur écrit le formulaire, l’action et le stockage dans un seul fichier `principal.sialors`. Aucun code Go, JavaScript ou SQL n’est à écrire. Le moteur reste développé en Go, SQLite est embarqué et le moteur fournit les ressources JavaScript et WebAssembly de l’interface. Cette édition est expérimentale et les serveurs écoutent sur la machine locale.

## Essayer avec le Mac

1. Décompressez `SiAlors-0.9.0-Mac-arm64.zip` sur un Mac avec puce Apple. Ouvrez **Essayer la boutique.command**. L’essai crée une base temporaire et une clé privée.
2. Dès que le message « prêt » apparaît, ouvrez [la boutique sur cet ordinateur](http://127.0.0.1:9080). Entrez la clé affichée dans le terminal. Gardez-la privée.
3. Réservez une unité de l’article A. Vérifiez le total de **45 €**, la quantité zéro et votre historique. Réessayez. Une seule commande doit subsister.
4. Arrêtez avec Ctrl + C. Le raccourci efface les données de son propre essai. Pour conserver un projet, suivez [le guide de création](https://sialors.ayinamaerik.workers.dev/guide#services). Le projet complet est aussi dans `projets/services/boutique`.

Le second raccourci, **Essayer SiAlors.command**, vérifie la boutique sans ouvrir de port, calcule les carrés en parallèle puis reprend les exemples historiques. Le binaire fourni ne nécessite aucune installation des outils de développement. La signature est locale, sans certificat Developer ID ni notarisation. macOS peut donc demander une validation supplémentaire.

## Les deux chantiers

| Chantier | Ce qu’on peut faire | Preuve ou limite |
|---|---|---|
| 3 · Réseau | Relier un client et un service par TCP, UDP, TLS, HTTP, HTTPS ou WebSocket. Envoyer du texte, des octets et des lots. | Échanges locaux, certificat de test, client lent, message tronqué et trame trop longue. TCP utilise un préfixe de longueur fixe. |
| 3 · Concurrence | Lancer des tâches bornées, attendre dans l’ordre initial, annuler un groupe et programmer une minuterie. | 1 à 32 tâches de calcul sur des valeurs simples. Les minuteries ne survivent pas à un arrêt. |
| 3 · File durable | Grouper des dépôts, limiter la capacité, ordonner par référence, réessayer et inspecter un échec. | Reprise après arrêt forcé sur 100 connexions. Le journal conserve une seule ligne par clé. Un serveur à la fois, sans réplication distribuée. |
| 4 · Application | Décrire un formulaire, un tableau et un graphique. Utiliser l’API existante depuis une autre application grâce au contrat OpenAPI. | Deux sessions de navigateur, validation dans WebAssembly puis sur le serveur, rafraîchissement des vues toutes les 1,2 secondes en onglet visible. |
| 4 · Données | Utiliser SQLite ou un serveur PostgreSQL configuré séparément, rechercher, paginer, indexer et ajouter des colonnes. | Même test de réservation sur SQLite et PostgreSQL 18.7. Restauration SQLite dans un autre dossier. Changements incompatibles de colonnes refusés. |
| 4 · Autorisations | Contrôler le rôle et le propriétaire de chaque ligne privée. Déclarer séparément chaque écoute, base et destination. | Les essais refusent les clés invalides, le mauvais rôle, les champs ajoutés, les données d’un autre compte et les requêtes intersites. |

### Un exemple de syntaxe

Cet extrait du projet indique que le serveur peut traiter quatre commandes en parallèle. Deux commandes de la même référence attendent leur tour.

```text
file expeditions de Reservation
  conserver sur disque
  limite 10000 messages
  traiter 4 en parallèle
  ordre par reference
  réessayer 3 fois
  sinon envoyer vers incidents
  à chaque colis appeler preparer(colis)
fin
```

La fonction `preparer` du modèle produit une consigne locale. Elle ne commande aucune expédition réelle. Une livraison HTTPS peut être ajoutée à une destination explicitement autorisée. En cas de perte de réponse, le test avec destinataire sans déduplication a produit **une requête et un état incertain**. Le destinataire capable de reconnaître la même clé a reçu **deux requêtes pour un seul effet**. La garantie de traitement chez un tiers dépend donc de sa coopération.

## Performances mesurées

### 100 clients simultanés

Même Mac Apple M3, 100 connexions TCP ouvertes avant la mesure, 100 demandes par connexion, 64 octets utiles par trame et quatre passages par implémentation. Chaque essai vérifie les 10 000 réponses et, pour les dépôts, les 10 000 contenus en base. Le débit et le délai sont les médianes des quatre passages. Le P95 est le temps que 95 % des échanges d’un passage ne dépassent pas.

| Situation | Serveur | Réponses par seconde ↑ | P95 en ms ↓ | Pic observé en Mio ↓ |
|---|---|---:|---:|---:|
| Réponse directe | **SiAlors** | **181 333** | **1,355** | **18,6** |
| | Go | 184 305 | 1,543 | 14,3 |
| | JavaScript | 141 040 | 1,494 | 56,5 |
| | Python | 116 509 | 1,446 | 27,7 |
| Dépôt durable | **SiAlors** | **57 554** | **2,508** | **24,2** |
| | Go par lots | 41 978 | 4,730 | 18,4 |
| | Go par ligne | 18 186 | 6,315 | 17,8 |
| | JavaScript par ligne | 24 345 | 6,971 | 58,7 |
| | Python par ligne | 19 478 | 7,126 | 29,0 |

Sur la réponse directe, le débit médian de SiAlors se situe **1,6 % sous Go**. Son délai P95 est plus faible, avec davantage de mémoire. Sur le dépôt durable, le débit médian dépasse celui de Go par lots de **37,1 %**. Un des quatre passages de Go par lots a pourtant atteint 61 899 réponses par seconde, au-dessus des quatre passages de SiAlors.

Les dépôts attendent la validation SQLite en mode WAL avec synchronisation complète. SiAlors et Go par lots regroupent jusqu’à 128 écritures. SiAlors gère aussi les états de file et exécute un consommateur. Les autres témoins valident une ligne à la fois. Le temps couvre la réception du reçu. Le consommateur peut terminer plus tard. Le client commun et chaque serveur écrit en Go ont chacun un plafond d’un processeur logique pour le code Go. L’ordonnanceur, les entrées-sorties et le client consomment aussi des ressources. Les résultats décrivent ces programmes et ce matériel.

Le débit de la première implémentation de la file en 0.9 était de 10 783 dépôts par seconde. Le regroupement et la réutilisation des requêtes ont multiplié ce chiffre par **5,34**. La 0.8 ne disposait pas de cette file.

[Relevés réseau](https://sialors.ayinamaerik.workers.dev/services.json) · [Avant optimisation](https://sialors.ayinamaerik.workers.dev/services-avant.json) · [Repos et connexions](https://sialors.ayinamaerik.workers.dev/repos.json)

### Panne et mémoire

Lors du contrôle final du binaire, le serveur a été arrêté de force après 1 504 écritures. Le client a renvoyé les 10 000 demandes avec les mêmes clés sur 100 connexions. Chaque clé correspond au bon contenu, les 10 000 lignes sont livrées et aucun doublon n’apparaît. Plusieurs répétitions ont interrompu le serveur à des points différents. Cet essai couvre un arrêt de processus sur le même disque.

Un second essai conserve un processus par scénario pendant dix vagues de 10 000 messages. Les neuf répétitions du dépôt réutilisent les mêmes clés. Chaque vague laisse zéro connexion cliente ouverte. Quatre secondes après la dernière, l’écho occupe 19,0 Mio contre 13,3 au démarrage et la file 24,8 Mio contre 15,2. La mémoire résidente reste supérieure au niveau initial. La mesure ponctuelle par échantillonnage ne permet pas d’exclure une fuite sur une plus longue durée.

### Boucles sur 10 000 éléments

Durées médianes en microsecondes sur 100 mesures après échauffement. Une valeur plus petite est meilleure. Les chiffres de 0.8 proviennent de la campagne précédente.

| Calcul | SiAlors 0.8 | SiAlors 0.9 | Go | JavaScript | Python |
|---|---:|---:|---:|---:|---:|
| Additionner des numéros | 4,77 | 5,13 | 2,79 | 43,21 | 106,15 |
| Somme des carrés | 5,00 | 5,00 | 2,75 | 7,29 | 219,37 |
| Inventaire de 97 références | 119,58 | 120,98 | 56,04 | 119,63 | 401,46 |
| Calcul des remises | 289,10 | 210,77 | 8,58 | 10,13 | 436,15 |

Les remises demandent **27,1 % de temps en moins**. L’optimisation déplace des constantes hors de la boucle et retire des opérations redondantes, tout en conservant les contrôles et le coût logique. L’addition est plus lente de 7,4 % et l’inventaire de 1,2 %. Les carrés sont inchangés à la précision publiée. **Go reste devant sur ces quatre calculs**, de loin sur les remises. Une comparaison sur une seule machine n’établit pas de supériorité générale.

### Décisions et compatibilité

Les seize scénarios historiques produisent les mêmes 320 000 décisions avant et après application des règles, dans les quatre implémentations. À budget égal, la médiane de SiAlors devance celle du témoin Go optimisé dans **12 cas sur 16 avec un processeur logique et 9 sur 16 avec quatre**. Le décompte est identique à celui de la 0.8. Les 101 résultats JSON et 123 lignes de simulation du contrôle de compatibilité restent identiques.

Dix passages alternés par version sur le même Mac comparent aussi les opérations du moteur historique. La comparaison de 10 000 tickets varie de −0,6 % et celle de 100 000 tickets de +1,1 %. Les écarts sont modestes. Les deux nouveaux cas réseau portent le nombre de scénarios comparatifs à **22**.

[Comparaison Go à ressources égales](https://sialors.ayinamaerik.workers.dev/duel.json) · [Programmes](https://sialors.ayinamaerik.workers.dev/programmes.json) · [Décisions](https://sialors.ayinamaerik.workers.dev/comparatif.json)

## Validation, sécurité et limites

- Le compilateur sépare les fonctions de calcul et les effets. Les requêtes sont paramétrées. Chaque POST métier exige un rôle, une clé de demande et des champs typés. Les confirmations de la file suivent la validation de la transaction.
- Les tests ont examiné la troncature, la taille, la lenteur, l’annulation, la saturation, l’ordre par référence, les refus d’accès, la perte d’une réponse, l’interruption d’une session PostgreSQL et la restauration. Les essais automatisés de génération d’entrées ont exercé 446 666 trames et 13 939 entrées du langage.
- Les contrôles de concurrence et d’analyse statique passent. Les recherches de vulnérabilités connues sur les dépendances, le terminal et WebAssembly n’ont remonté aucun résultat. La couverture observée est de 55,3 % des instructions du paquet services et de 70,6 % de celles du compilateur de programmes. Aucun audit indépendant n’a été effectué.
- Les 24 leçons et les quatre exercices de programmes sont conservés. Quatre exercices supplémentaires expliquent les services. Le nouveau parcours a été contrôlé de 320 à 1 440 pixels, avec clavier, thèmes, mouvement réduit et reprise après interruption. La démonstration WebAssembly simule le stockage et l’ordre des demandes. Des processus et navigateurs distincts vérifient la concurrence réelle sur le Mac.
- Les comptes sont configurés au démarrage. Les clés de session expirent après quinze minutes. Le fichier de base local conserve données, résultats et reçus sans chiffrement applicatif. Prévoir une gestion des secrets, une politique de rétention, des sauvegardes, un audit et des essais de longue durée avant toute utilisation sensible. La restauration a eu lieu dans un second dossier du même Mac, sans essai sur un deuxième appareil physique.

## Reproduire

Les sources, les modèles, les licences et les relevés sont dans l’archive. Depuis la racine du dossier extrait, les commandes ci-dessous supposent les outils de développement décrits dans `README.md`. Les tests PostgreSQL nécessitent une base jetable explicitement configurée via `SIALORS_PG_ESSAI`. Les campagnes de vitesse doivent être exécutées une par une sur une machine au repos. Elles peuvent renouveler les mesures enregistrées dans la copie de travail.

```sh
make verifier
make comparer
make duel
make programmes
make services
python3 -B banc/services/repos.py
```

Consultez `banc/README.md` pour les protocoles et `docs/architecture-0.9.md` pour les choix de conception. La prochaine étape du canevas reste la 1.0, avec l’intelligence locale supervisée et le compilateur en SiAlors.
