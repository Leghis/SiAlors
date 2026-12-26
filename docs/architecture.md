# SiAlors · décisions de conception

Cette note décrit les premières règles du projet et leur atelier. Pour les programmes, les services et les éditions récentes, consulter l’[architecture actuelle](../ARCHITECTURE.md). La [dev.5](architecture-2.0-dev.5.md) reprend le cas de support ci-dessous et permet de comparer les effets du nouveau seuil sur toutes les lignes.

Consulter [la conception de la 0.7](architecture-0.7.md) et [la reprise contrôlée](workflows.md). Consulter [la conception de la 0.6](architecture-0.6.md) pour le classement local, les nouveaux calculs et le service. Le [guide des connecteurs](integration.md) explique les limites du dépôt et de la reprise. Lire [les choix de la 0.5](architecture-0.5.md) sur les dates, les tests de refus, les accords et la préparation des lots. Consulter [les choix de la version 0.4](architecture-0.4.md) pour les structures, les droits, les erreurs, les traces et les mesures. Le [protocole de mise à jour](editions.md) précise les contrôles à maintenir.

## Le problème
Une responsable du support veut intervenir plus tôt. Le seuil passe de quatre heures à deux. Un robot a déjà répondu à certains clients. Elle doit pouvoir vérifier quelles demandes changent de file, comprendre chaque exception et garder un cas de référence avec la règle. Le projet est utile si le binôme métier et technique peut corriger la règle et en prédire les effets.

## Deux usages, une frontière
1. La vitrine doit se comprendre dès le premier écran. Des illustrations expliquent la lecture des données, les conditions et les propositions. Trente-deux scénarios utilisent des entrées fictives. Une personne peut changer un paramètre sans créer de compte.
2. Le moteur interprète des règles locales et renvoie des décisions. Aucune instruction du langage ne lit un fichier, ne contacte un serveur ni ne déclenche une opération métier. L’application hôte fournit des données, contrôle les permissions et conserve la responsabilité des effets.
3. L’atelier dans le navigateur et la commande locale doivent employer la même sémantique. Les scénarios guidés restent consultables en l’absence du moteur. Un exemple guidé doit être identifié comme tel.

## Choix du moteur
La première esquisse évoquait Python. La cible de vitesse et le besoin d’un seul moteur distribuable sur Mac et dans le navigateur motivent le choix de Go. Une bibliothèque sans dépendance d’exécution tierce, un exécutable natif, une compilation WebAssembly pour le navigateur. Le compilateur lit la source une seule fois, vérifie les types et prépare les conditions. Chaque dossier traverse les conditions dans l’ordre. La première correspondance produit une décision, sa cause et un numéro de ligne. Le cas par défaut est obligatoire.

## Périmètre et qualité
La première version prend en charge un programme de décision par fichier. Conditions booléennes, priorités explicites, unités de durée et cas de test couvrent les six domaines. Les limites de taille et de complexité doivent précéder l’évaluation. Les erreurs sont en français. La mesure de vitesse sépare compilation, décision et parcours de fichier. Un résultat sur ce Mac ne garantit aucun débit en production.

| Étape | Preuve attendue |
| --- | --- |
| Site public | Parcours au clavier et au toucher, affichages de 320 px au grand écran, URL publique vérifiée |
| Noyau | Grammaire, erreurs localisées, types, tests positifs et négatifs, pas d’exécution de code hôte |
| Support | Six tickets, deux changements lorsque le délai passe de quatre à deux heures |
| IA native | Classer les messages, conserver un résultat inconnu et évaluer les erreurs sur un jeu distinct |
| Service local | Tester des événements, un échec de livraison, le doublon et la reprise avec une clé stable |
| Intégration à un assistant | Décider qui relit un courriel, avec un cas de donnée inconnue |
| Qualité | Signaler les doublons potentiels et conserver les homonymes |
| Commerce | Orienter une demande incomplète sans décider du droit au retour |
| DevOps | Simuler les avis avant mise en production, sans déployer |
| Enseignement | Faire constater la différence entre une borne stricte et une borne incluse |

## Limite de confiance
Valider un exemple évite une régression sur cet exemple. Cela ne démontre pas qu’une politique est correcte. Avant une utilisation opérationnelle, prévoir une revue indépendante, un essai sur dossiers anonymisés, un contrôle des rôles et des tests d’intégration avec chaque service concerné. Aucune donnée réelle ni clé ne doit être publiée dans le répertoire de diffusion.
