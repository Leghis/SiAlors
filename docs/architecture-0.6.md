# SiAlors 0.6 · architecture avant développement

## Question de départ

Une équipe de location veut compter les jours de prêt et prévenir les contrôles à venir. Lorsqu’elle renouvelle du matériel, une commande importante nécessite deux regards indépendants. Les trois problèmes partagent un besoin de règles rejouables et de données faciles à relire. La formation doit permettre d’écrire la règle de commande puis de vérifier son comportement en faisant varier les autorisations.

## Ce que la 0.5 nous apprend

Le profil du tag `v0.5.0` situe le coût dans la lecture du CSV, le décodage et le choix des branches. Un lot de 10 000 demandes occupe environ 1,06 Mo d’allocations lors de sa préparation. Chaque valeur dispose aujourd’hui de place pour une chaîne et une liste, même quand toutes les données se représentent par un entier. Une copie du fichier complet reste référencée par les identifiants. Le chemin spécialisé du moteur permet d’éviter ces deux coûts. Une décision sur dossier isolé coûte déjà moins de 35 ns sur ce cas simple.

## Décisions et critères d’acceptation

| Axe | Conception | Contrôle |
| --- | --- | --- |
| Mémoire | Stocker en continu les données numériques, booléens, choix, dates et durées. Détacher les identifiants du CSV. Garder les textes exacts sur le chemin général. Aucune donnée de dossier dans une réserve globale. | Comparer les résultats avec la lecture directe, y compris les colonnes inversées, doublons, identifiants atypiques, textes échappés, dates, préconditions et règles concurrentes. Limites inchangées de 8 Mio, 100 000 lignes de données et 400 000 valeurs préparées. |
| Vitesse | Pour les règles qui comparent uniquement des scalaires à des constantes, partager les tests identiques des deux versions et ne recalculer que les branches différentes. Revenir au chemin général si les schémas ou expressions ne conviennent pas. | Les décisions de deux branches de même condition peuvent différer, notamment avec des permissions différentes. Comparer lignes et libellés avec le chemin général. Mesurer la préparation à deux et huit colonnes et une explication complète. |
| Calendrier | `jours_entre(debut, fin)` produit un nombre entier signé. `ajouter_jours(date, entier)` produit une date civile. Le jour de départ est le jour zéro. Aucune lecture de l’horloge. Dates de 0001 à 9999 et vérification des bornes avant tout décalage. | Tester le 29 février, les siècles, les dates inversées, les années extrêmes, les décalages signés et les erreurs tardives. Une date hors limites interrompt le lot. |
| Sécurité | L’application Go peut imposer deux validations distinctes pour une proposition protégée. L’auteur ne peut pas se compter comme relecteur. Chaque validation est liée au dossier, à sa révision, à l’empreinte du programme et à la capacité. Réévaluer les droits des deux personnes avant la consommation. Le contrôle de l’identité et l’action finale appartiennent à l’application. | Vérifier le double clic, la copie de l’accord, l’expiration en cours de validation, le retrait d’un droit, une révision remplacée, l’absence d’autorisation, la révocation et les appels simultanés. Un accord ne renvoie la proposition qu’une fois. Les rappels de l’hôte ne s’exécutent pas sous verrou. |
| Apprentissage | Trois cas dans les quatre langages, des leçons supplémentaires et un projet en deux fichiers, vérifié par le moteur réel du navigateur. L’apprenant doit voir ce qui est attendu, ce qu’il a obtenu et la raison de l’écart. | Conserver les douze leçons et les deux mini-projets. Tester les erreurs, la correction, la progression, l’import du module, les bornes et les permissions sur ordinateur et petit écran. L’apprenant peut télécharger ses fichiers. |

Les lectures de calendrier s’appuient sur les jours du calendrier grégorien et sur la [bibliothèque Go](https://pkg.go.dev/time#Time.AddDate). La [fiche OWASP sur l’autorisation de transactions](https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html) sert de point de comparaison pour la vérification du contenu au dernier moment. L’hôte local ne prétend pas authentifier une personne. Le site emploie des identités fictives sans action réelle.

## Campagne de validation

Rejouer les huit comparatifs de la 0.5 puis ajouter les prêts, les entretiens et les demandes d’achat. Les quatre implémentations doivent produire les mêmes identifiants, lignes et propositions sur tous les dossiers, même inchangés. Conserver tous les temps. Relever séparément le traitement direct, la préparation et les relectures. Mesurer dix passages par version en alternance et documenter les compromis. Garder les résultats déclenchés par l’utilisateur dans la page distincts des mesures natives.

## Révision du périmètre avant l’implémentation de l’API et de l’IA

La feuille de route fournie par le propriétaire prime sur le plan initial de ce fichier. La 0.5 ne proposait pas encore de service HTTP, de connecteur de sortie ni d’automatisation exécutable. Le moteur 0.6 les complète et donne au langage une fonction d’apprentissage locale. La sécurité, le calendrier, la formation et la réduction de mémoire restent des objectifs complémentaires.

| Version prévue | Vérification dans la 0.6 |
| --- | --- |
| 0.1 · moteur et simulations | Rejouer les programmes historiques, les exemples, les simulations et les comparaisons JSON. |
| 0.2 · langage et performances | Conserver le typage, les bornes et les calculs exacts. Étendre les mesures aux grands lots et à la trace. |
| 0.3 · fonctions, listes et modules | Garder le devis de réparation et proposer un projet réutilisable d’achat en deux fichiers avec vérification indépendante des résultats. |
| 0.4 · permissions et sécurité | Maintenir le refus par défaut. L’hôte peut imposer deux validations différentes et vérifier les habilitations à l’utilisation. Aucun envoi ni opération système dans la règle. |
| 0.5 · automatisation, API et connecteurs | Service HTTP local sur 127.0.0.1, authentification obligatoire, programme précompilé. Traiter des lots CSV ou JSON Lines et des événements HTTP. Enregistrer localement chaque réponse avec un identifiant unique. Relayer sur commande vers un webhook choisi par l’exploitant. |
| 0.6 · IA native | Déclarer des exemples étiquetés dans un bloc `modèle`. Apprendre à la compilation. Appeler `classer` et `score_ia` dans une règle, au terminal, en WebAssembly ou via l’API. Évaluer des textes distincts des exemples d’apprentissage. |
| 0.7 à 1.0 | Agents et workflows, outils développeurs, stabilisation et audits puis version stable entreprise restent dans cet ordre. |

### Frontière de confiance

Le serveur embarque une règle choisie au démarrage. Aucune route ne compile de source reçue, ne choisit de chemin, de connecteur ou de permission. Refuser les clés JSON répétées, champs inconnus, corps trop grands, méthodes ou types de contenu inattendus. Borner les requêtes concurrentes, les durées, les lots et les valeurs. Un événement contient une clé indépendante de la décision et ne peut écraser un fichier existant. Les lots sont validés avant toute écriture, puis chaque dépôt est atomique. Une erreur de stockage peut laisser des dépôts déjà terminés, identifiables par leur clé.

Le relais est inactif sans configuration. Avec une destination configurée au lancement du serveur, chaque nouvel événement HTTP enregistré est transmis. La commande de lot reste locale. La reprise d’une livraison est explicite. Sa destination est la configuration de l’hôte. Ne suivre aucune redirection, ne pas inclure les textes d’entrée ou les secrets dans l’enveloppe. Limiter les essais réels à deux services de boucle locale. Le site Cloudflare reste statique, sans service exposé, aucun secret ni données utilisateur. Voir les [recommandations REST de l’OWASP](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html).

### IA dans le moteur

Choisir un [classifieur naïf de Bayes multinomial](https://scikit-learn.org/stable/modules/naive_bayes.html#multinomial-naive-bayes) avec des classes équiprobables, un lissage de Laplace et un vocabulaire appris. Stocker les poids logarithmiques arrondis au millionième. Le résultat est un choix fermé qui inclut `inconnu`. Aucun mot reconnu, une égalité ou un score inférieur au seuil choisi entraînent l’abstention. Le score entier de 0 à 100 indique une préférence relative du modèle. Sa valeur ne garantit pas la fiabilité. Les phrases reçues restent des données. Une proposition prédite reste soumise aux mêmes permissions. Borner à quatre modèles, huit classes par modèle, 128 exemples et 512 mots différents par modèle. Ajouter au comparatif un douzième scénario où les quatre implémentations apprennent sur les mêmes exemples et évaluent les mêmes messages. Isoler les temps d’apprentissage de l’inférence.

La formation reliera une phrase, la catégorie prédite, le seuil, la branche et le résultat. Le site distinguera clairement classifieur, application hôte et agent autonome. Conserver le jalon 0.5 historique tel qu’il a été livré en mentionnant le rattrapage en 0.6.
