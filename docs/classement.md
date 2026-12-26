# Choisir une méthode de tri en 1.0

Pour une équipe informatique, « imprimnte » a probablement un rapport avec l’imprimante. Un moteur peut chercher le mot entier ou regarder quelles parties restent reconnaissables. Les deux méthodes fonctionnent localement. [Comparer dans le navigateur](https://sialors.ayinamaerik.workers.dev/ia#enrichi).

| Besoin | Méthode | Vigilance |
| --- | --- | --- |
| Vocabulaire stable, faible coût et compatibilité | `modèle demande`, classique | Un terme absent de l’apprentissage est ignoré |
| Formulations et orthographes variées | `modèle demande enrichi` | Une ressemblance peut conduire à une mauvaise équipe |
| Jusqu’à 64 catégories dans un programme SiAlors | `ia.apprendre`, `ia.classer` et `ia.evaluer` | L’application doit définir ses propres contrôles et l’accord humain |
| Dossier sensible | Classer puis demander une validation | Un score ne prouve ni l’identité ni le droit d’agir |

## Entraîner et tester en SiAlors

Le [programme des intentions](../projets/intelligence/intentions/principal.sialors) sépare les fichiers d’apprentissage et de contrôle. Lancez `./bin/sialors executer projets/intelligence/intentions --lire apprentissage.csv --lire controle.csv`. Essayez le seuil 60 au lieu de 0. Pour obtenir un bilan, remplacez la boucle par `soit bilan = ia.evaluer(modele, demandes, 60)` et affichez `bilan.justes`, `bilan.erreurs` et `bilan.relectures`. La [référence](langage.md) détaille les types, les limites, la version et la gestion des ambiguïtés. Le [protocole](protocole-1.0.md) explique la sélection des réglages.

## Essayer sur un nouveau métier

```sh
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=imprimnte"
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=Imprimante et wifi"
./bin/sialors --trace evaluer projets/assistance/tri.sialors "message=Mon écran est cassé"
python3 scripts/assistance.py
```

[Le programme](../projets/assistance/tri.sialors) apprend 18 phrases. Sur les [36 contrôles fictifs](../projets/assistance/controle.csv), au seuil numérique 60, le mode classique donne 4 bonnes orientations, 3 erreurs et 29 relectures. Le mode enrichi en donne 13, 2 et 21. Le calcul des scores diffère. Les méthodes n’ont pas une fiabilité équivalente pour un même nombre.

Le mode enrichi oriente « Mon écran est cassé » vers les accès avec un score de 62. Un seuil à 70 réserverait ce dossier à une personne. « Connexion refusée au portail » est mal orienté par les deux méthodes. Ces deux erreurs restent dans les [résultats complets](mesures/assistance.json). Réexaminer les catégories et les messages hors sujet avant déploiement. Le tri [de la boutique](modeles.md) reste classique, ses contrôles et ses précautions sont conservés.

## Utiliser la bibliothèque de l’application

Le programme ci-dessous est fourni dans [la démonstration Go](../projets/assistance/exemple.go). Exécuter `go run ./projets/assistance` depuis la racine.

```go
modele, err := classement.Apprendre(exemples)
if err != nil {
    return err
}
r, err := modele.Classer(message, 60)
if err != nil {
    return err
}
if r.Indice == 0 {
    return relire()
}
return proposer(r.Classe)
```

Ce fragment illustre les appels du moteur. L’application définit ici `relire` et `proposer`. Les classes suivent l’ordre de leur première apparition, les indices commencent à 1 et zéro signifie une abstention. Un modèle appris est immuable et peut être interrogé simultanément depuis plusieurs goroutines. Une nouvelle version du vocabulaire demande un nouvel apprentissage. Les poids sont construits en mémoire.

La bibliothèque accepte 2 à 64 classes, jusqu’à 20 000 exemples, 8 Mio de textes, 1 024 octets et 128 mots par message. Le plafond de 240 000 indices, 12 millions de coefficients et 2,5 millions d’occurrences peut être atteint avant le plafond du nombre de textes. Le mode enrichi de la syntaxe SiAlors conserve les limites plus basses des programmes exécutables et leurs protections. Les effets restent du ressort de l’application.

## Fonctionnement

1. Le mode enrichi découpe des mots et conserve les marques combinatoires. Il ajoute des paires de mots voisins et des fragments de trois et quatre caractères, avec des indices de début et de fin.
2. Il donne moins de poids aux indices présents dans beaucoup de phrases. Une répétition d’un indice appris dans la même phrase ne lui donne pas plusieurs votes. Les indices sans correspondance atténuent la préférence.
3. Huit passages déterministes ajustent les poids pour séparer la bonne classe de sa concurrente la mieux notée. Le moteur combine les corrections en une moyenne et conserve des poids entiers. Il ne récupère aucun entraînement externe.
4. À l’inférence, la séparation entre les deux premières catégories est convertie en un nombre entre 0 et 100. Une absence de signal, une égalité, une exclusion, une incompatibilité déclarée ou un score insuffisant mènent à la relecture dans l’exemple. Le score ne représente pas une probabilité calibrée.

Les mots-clés `écarter` et `séparer` utilisent des termes exacts selon le découpage du langage. Les variantes mal orthographiées d’une phrase exclue ne sont pas nécessairement écartées. Prévoir des validations en aval. Ne pas appliquer une action sensible au seul vu d’une orientation.

## Reproduire l’évaluation linguistique

Les phrases du corpus public [MASSIVE 1.0, Amazon Science](https://github.com/alexa/massive) et les informations sur [les partitions et la licence CC BY 4.0](https://huggingface.co/datasets/AmazonScience/massive) proviennent des auteurs. Référence bibliographique [FitzGerald et al., MASSIVE, 2022](https://arxiv.org/abs/2204.08582). Les six langues sont des localisations des mêmes demandes. L’archive de données n’est requise que pour refaire ce test. Le langage, le site, les exemples et les autres contrôles n’en dépendent pas.

Télécharger l’[archive de données MASSIVE 1.0](https://amazon-massive-nlu-dataset.s3.amazonaws.com/amazon-massive-dataset-1.0.tar.gz) dans un répertoire de travail. Les commandes suivantes supposent qu’elle se trouve dans le dossier courant. Les fichiers de sortie sont distincts des références. Python 3.11 ou supérieur est requis.

```sh
python3 scripts/massive.py amazon-massive-dataset-1.0.tar.gz dev-local.json
python3 scripts/massive.py amazon-massive-dataset-1.0.tar.gz test-local.json --test
```

Le script contrôle l’empreinte publiée dans le protocole, lit seulement les membres JSON Lines attendus, conserve le texte et la classe, neutralise les guillemets, contrôles et espaces superflus puis fournit les exemples au programme Go. Les textes ne quittent pas la machine. Le test linguistique n’utilise pas le service HTTP.

- [Développement](mesures/massive-dev.json) sur la partition officielle française. Réglages figés avant la première lecture des résultats de test. [Décisions d’architecture](architecture-0.7.1.md).
- [Test](mesures/massive.json) sur les partitions officielles de six langues. Les résultats sans doublons excluent les demandes égales à une phrase d’apprentissage après découpage, passage en minuscules et retrait de la ponctuation. Ce filtre ne détecte pas les paraphrases.
- **Six catégories à la fois**. Dix groupes de six intentions triées par ordre alphabétique. Chaque groupe est connu avant le classement. Douze premiers exemples d’apprentissage par catégorie au maximum dans l’ordre des identifiants. Même sélection et mêmes groupes pour les deux modes. `python3 -B scripts/temoin_070.py archive.tar.gz /chemin/vers/ancien/bin/sialors` permet de vérifier les décomptes avec le binaire authentique de la 0.7.0.
- **Soixante catégories à la fois**. Un classifieur distinct par langue reçoit 11 514 exemples. Toutes les intentions participent au même choix sans indication du groupe attendu. Le témoin est une extension indépendante de l’algorithme bayésien historique sans la limite de huit classes. Il ne représente pas un programme de la version précédente. Le contrôle à six catégories vérifie sa concordance avec le mode classique sur les groupes actifs.
- Un premier essai a détecté une erreur dans le témoin auxiliaire de contrôle qui laissait participer les 54 catégories absentes d’un groupe de six. Le contrôle a été corrigé et exécuté sur les six langues. Une demande hindi de 1 065 octets dépasse le plafond. Elle vaut un échec compté en relecture pour toutes les méthodes. Les réglages d’apprentissage n’ont pas changé.
- La justesse divise les bonnes réponses par toutes les demandes. La précision des orientations exclut les relectures du dénominateur. La macro-F1 calcule une moyenne non pondérée des F1 par classe. Les relectures sont des omissions pour la classe attendue. Le jeu ne teste pas un service autonome capable de gérer toute demande inconnue.

Avant un usage métier, réserver un nouveau jeu de données qui n’a jamais servi aux réglages. Mesurer séparément les demandes hors sujet, les erreurs graves, la charge des personnes et la latence de l’application. Les partitions déjà publiées sont désormais des contrôles de régression.
