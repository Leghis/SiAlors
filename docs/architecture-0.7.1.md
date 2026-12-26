# Deux défis avant la 0.8 · protocole initial de la 0.7.1

## Engagements

Garder la 0.7.0 et les témoins historiques intacts. Le moteur de SiAlors est écrit en Go. Une victoire sur un programme mesuré ne prouverait rien pour les autres programmes, processeurs ou métiers. Garder les temps et les échecs. Cette édition reste dans la série 0.7.

### Temps et ressources

Le profil du moteur 0.7.0 (Apple M3, Go 1.27.5) sur les tickets, les agents et le tri donne 12,1 % de temps propre à la lecture CSV et 10,8 % au découpage en mots. Les quinze comparatifs disponibles utilisent un seul fil de calcul par programme. Les témoins Go sont spécialisés, le langage reste configurable.

- Rejouer les quinze situations sur 10 000 dossiers, ajouter un cas où la totalité des messages est distincte. Préserver les quatre implémentations, la graine, les validations et les sorties attendues. Conserver les cent temps, la médiane et le 95e percentile.
- Mesurer séparément le moteur avec un seul processeur logique et la version parallèle. Comparer à Go historique et à une nouvelle version Go qui dispose, elle aussi, de quatre processeurs logiques. Mesurer la version précédente sur la même machine. Afficher clairement le nombre de tâches et le coût mémoire. Ne pas ralentir le témoin, supprimer des validations, coder les réponses en dur ni conserver le résultat d’un lot d’un passage au suivant.
- Les dossiers n’ont aucun effet de bord. Répartir les gros CSV par lignes complètes, indépendamment de leur contenu métier. Préserver le budget global avant de lancer du travail. Garder des contextes et des contrôles d’identifiants par tranche. Réduire dans l’ordre d’origine et détecter les doublons entre tranches. Une erreur invalide tout le résultat. Conserver le chemin simple pour les petits lots, les formats complexes et la comparaison exhaustive. Comparer les deux chemins avec des entrées invalides et concurrentes.
- Éviter de modifier le compilateur Go installé. Les mesures portent sur le travail du moteur et la bibliothèque standard.

### Intelligence de décision

Conserver le calcul rapide et les scores historiques des programmes existants. Créer une option native fondée sur des mots, paires de mots et fragments de mots. Apprendre des poids qui distinguent les classes plutôt que de compter uniquement leurs occurrences. Réserver la voie enrichie aux programmes qui le demandent. Ne jamais contourner une règle de prudence ou accorder de capacité. Borner les tailles, les calculs et la durée d’apprentissage par construction. Les programmes, modèles et requêtes restent sur la machine.

- Garder les 78 exemples de boutique, en comptant séparément les mauvaises orientations et les relectures. Ajouter de nouveaux tests de formulations, fautes, accents, ambiguïtés et inconnus.
- Employer le corpus public [MASSIVE 1.0, Amazon Science](https://github.com/alexa/massive) avec les partitions officielles. Français, anglais, espagnol, swahili, arabe et hindi. Sélection des paramètres sur le développement en français, puis gel avant de mesurer le test. Aucun texte du test ne sert à l’apprentissage. Ne publier que des agrégats. Compter aussi les doublons textuels entre train et test et les résultats sans ces doublons.
- Comparer le classifieur de la 0.7.0 sur des groupes de six intentions (ordre alphabétique des 60 intentions, douze phrases d’apprentissage par intention au maximum). Ajouter un test avec toutes les intentions simultanément, sans fournir la famille attendue. Comparer alors à une extension de l’algorithme bayésien car le langage 0.7.0 n’accepte que huit classes. Ne pas présenter cette extension comme la 0.7.0. Mesurer justesse sur toutes les demandes, macro-F1, taux de relecture et erreurs restantes. Afficher les régressions et les limites.
- Garder les décisions sensibles sous supervision humaine. Un essai sur des intentions d’assistant vocal n’est pas une validation de production sur des dossiers d’entreprise.

## Gel avant la première évaluation externe

L'option `modèle nom enrichi` emploie des mots (poids 9), des paires consécutives (8) et des fragments de trois et quatre caractères (4). Apprentissage discriminant avec correction de marge plafonnée à 0,5 et moyenne de huit passages. Choix sur le développement français uniquement. Le réglage final sur 2 033 demandes donne 1 734 bonnes réponses dans le test à 60 classes et 1 452 dans les groupes de six. À 60 classes le seuil de 60 est également suivi pour chiffrer le coût des abstentions. Les seuils 20, 40 et 80 figurent dans le détail. Les mots vides d’indices reconnus et les égalités déclenchent une abstention.

Le logiciel de mesure est `scripts/massive.py` avec `banc/massive`. L'archive attendue est Amazon MASSIVE 1.0, SHA-256 `7df623fd2d300a4d235d6ee5bd396c9a28258d3a0ccb29abdb054506eba153f8`. Les phrases sans lettre ni chiffre seront dénombrées séparément. Les textes de test ne sont pas consultés pour choisir les réglages. Les programmes à six classes reçoivent la famille correcte, jamais le modèle de bibliothèque à soixante classes. Le seuil zéro est celui de la mesure de justesse globale, avec toute abstention comptée comme un échec. Ne pas changer les poids sur la base du test.
