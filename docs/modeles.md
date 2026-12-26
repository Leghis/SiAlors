# Classer un texte avec SiAlors 0.7

Une boutique souhaite répondre aux questions de suivi et de facturation. Un message peut concerner les deux. Dans ce cas, donner le dossier entier à une personne peut être préférable à une réponse incomplète.

[Essayer dans le navigateur](https://sialors.ayinamaerik.workers.dev/ia#essai-ia) · [Lire le programme complet](../projets/tri/boutique.sialors) · [Examiner les 78 résultats](https://sialors.ayinamaerik.workers.dev/ia#prudence)

## Premier essai

Depuis la racine de l’archive, exécuter ces commandes indépendantes.

```sh
./bin/sialors tester projets/tri/boutique.sialors
./bin/sialors --trace evaluer projets/tri/boutique.sialors "message=Mon colis est en retard"
./bin/sialors --trace evaluer projets/tri/boutique.sialors "message=Le colis et la facture"
./bin/sialors --trace evaluer projets/tri/boutique.sialors "message=Ce n’est pas une question de paiement"
```

| Message | Ce que le moteur reconnaît | Suite proposée |
| --- | --- | --- |
| Mon colis est en retard | Livraison avec un score de 86 pour un seuil de 60 | Logistique |
| Le colis et la facture | Deux sujets incompatibles | Relire les deux demandes ensemble |
| Ce n’est pas une question de paiement | Une expression signalée | Vérifier le sens de la phrase |

Le terminal, l’application Go et l’atelier utilisent le même moteur. Une règle se compile avant de servir. Ses données d’apprentissage tiennent dans son fichier. Pas de serveur d’inférence, de clé, de téléchargement de poids ni d’entraînement sur les textes reçus.

## Ajouter une précaution

Après les exemples de `classe`, la boutique déclare les situations à relire. Ces lignes sont un extrait.

```text
séparer livraison facture
écarter "ne concerne pas"
écarter "ne parle pas"
écarter "ce n’est pas"
écarter "ni"
```

`séparer` cherche au moins un mot propre à chacune des deux catégories. Un mot appris dans les deux catégories ne suffit pas pour les départager. `écarter` cherche des mots consécutifs en ignorant la casse et la ponctuation. La présence d’un troisième mot au milieu de la séquence empêche la correspondance. Le modèle reconnaît des indices lexicaux. Il ne comprend pas toutes les nuances d’une négation, une faute d’orthographe ou une nouvelle façon de dire la même chose.

La trace donne le motif de relecture sans inclure la saisie. Les deux instructions imposent un score nul et la catégorie `inconnu`. Le programme de la boutique classe également les questions hors sujet dans `autre` et les confie à une personne. Le score n’est pas une probabilité de succès mesurée. Il faut vérifier la justesse des orientations sur des messages étiquetés séparément.

## Ce que coûtent les précautions

On conserve les mêmes 24 phrases d’apprentissage et on compare trois réglages sur 78 textes distincts de ces phrases. Les [24 messages de la 0.6](../projets/tri/evaluation.csv) sont complétés par [30 cas contrastés](../projets/tri/contraste.csv) et [24 variantes](../projets/tri/variantes.csv). Les catégories attendues sont livraison, facture et relecture. Les 26 messages qui doivent rester à relire ne sont jamais comptés comme des réussites automatiques.

| Réglage | Orientations justes | Erreurs | Relectures | Part orientée |
| --- | ---: | ---: | ---: | ---: |
| Seuil de 60, sans précautions | 41 | 4 | 33 | 57,7 % |
| Boutique, seuil de 60 | 40 | 0 | 38 | 51,3 % |
| Boutique, seuil de 80 | 17 | 0 | 61 | 21,8 % |

La boutique utilise 60 avec les précautions. Elle oriente correctement 40 des 52 demandes à sujet unique. Elle transmet les 26 autres demandes à une personne ainsi que 12 questions à sujet unique. Parmi les cinq relectures supplémentaires, « Pouvez-vous changer la date de la facture ? » était auparavant bien orientée. Le mot « date » était propre à la livraison dans les exemples. Ce cas illustre le risque d’un vocabulaire trop étroit. Ce jeu fictif a guidé le développement. Le résultat ne prédit pas celui d’une autre équipe.

## Refaire les contrôles

```sh
python3 scripts/evaluer_boutique.py
go test ./moteur -run '^$' -bench '^BenchmarkTriMetier$' -benchmem -benchtime=500ms -count=10
```

Le premier programme confronte chaque sortie à [la référence de développement](mesures/boutique.json). Le second traite les 54 premiers messages en mémoire. La médiane sur Apple M3 est de 16,39 microsecondes pour le lot avec les précautions, sans allocation sur le tas rapportée par le banc une fois le moteur chaud. Il n’y a ni appel de service, ni démarrage du terminal, ni lecture de CSV dans ce temps. [Dix séries brutes](mesures/metier.txt).

L’apprentissage calcule les poids du [classifieur de la 0.6](architecture-0.6.md). Le moteur associe les expressions à repérer à des positions binaires. Il suit en un passage les séquences en cours. Dans une comparaison les scores bruts ne sont réutilisés que pour une définition de modèle et un texte identiques. Le seuil et les droits sont appliqués séparément. Le contexte est nettoyé en fin d’appel.

Pour un premier usage réel, constituer des exemples représentatifs sans données sensibles. Garder des demandes récentes à part. Choisir les règles sur le premier groupe, les figer, puis mesurer les erreurs par sujet et la charge de relecture sur le groupe réservé. Prévoir une revue humaine pour les actions à conséquence et relire les erreurs avec l’équipe métier.
