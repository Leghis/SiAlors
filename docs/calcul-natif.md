# Choisir comment livrer un calcul

Dans la [simulation de conduite](../exemples/panorama/conduite.sialors), le programme calcule une suite de positions et de manœuvres. C’est du texte. Sur le site, un [lecteur SVG](../site/src/conduite.mjs) le transforme en une scène interactive. Au terminal, on peut obtenir exactement la même suite sans interface graphique. Le circuit n’accepte aucune entrée matérielle et ne commande aucun véhicule.

## Trois commandes pour une même source

Depuis la racine du dépôt après `make executable`, utilisez des noms de sortie libres. Les deux commandes `sialors` et `siac` sont utilisables.

| Commande | Résultat | Ce qui est nécessaire |
| --- | --- | --- |
| `./bin/siac compiler exemples/panorama/conduite.sialors circuit-sia2` | Exécutable pour le poste avec la machine SiAlors et son code Go | Outil SiAlors déjà construit |
| `./bin/siac emettre-c exemples/panorama/conduite.sialors circuit.c` | Texte C11 lisible et autonome | Outil SiAlors ou export du navigateur |
| `./bin/siac natif exemples/panorama/conduite.sialors circuit` | Exécutable de calcul sans machine SiAlors, sans interpréteur et sans moteur Go | Outil SiAlors et `/usr/bin/cc` avec entiers sur 128 bits |

Lancer `./circuit` écrit les trois repères fixes, puis six lignes par pas de temps. Dans l’ordre, on lit la distance parcourue en centimètres, l’écart latéral en centimètres, l’avancement par pas de 0,2 seconde, la position de la voiture bleue, l’état du feu et la décision. Pour convertir la troisième valeur en kilomètres par heure, multipliez-la par 0,18. Après le premier pas, la position est de 148 cm.

```sh
./circuit-sia2 > reference.txt
./circuit > trajet.txt
cmp reference.txt trajet.txt
./circuit --json
./circuit --json --budget 1
```

Les deux textes doivent être identiques. Le premier appel JSON rend la sortie, le nombre d’opérations et la mémoire logique. Le dernier doit échouer à la ligne où le budget s’épuise, avec le code 2 et sans sortie partielle. Une application déjà produite reste indépendante des changements ultérieurs du fichier source. Recompilez sous un nouveau nom pour tester une variante. Les téléchargements de la [formation](https://sialors.ayinamaerik.workers.dev/formation#etape-54) fournissent aussi les deux sources dans les neuf derniers exercices.

## Périmètre de la dev.9

- Valeurs simples en `entier`, `décimal`, `booléen` et `texte`. Littéraux, variables, affectation, comparaisons, conditions courtes, boucles, fonctions directes et récursives, vérifications et affichage de scalaires.
- Addition, soustraction, multiplication, division exacte et reste. `quotient(a, b)` tronque vers zéro. Six décimales sont conservées. Un résultat impossible à exprimer exactement, une division par zéro ou un dépassement de capacité sont signalés.
- Concaténation, conversion d’un scalaire en texte, comptage de caractères, listes simples en lecture, indexation et intervalles à borne finale exclue. Une liste de listes, la modification d’une case et les opérations de collection non couvertes demandent SIA2.
- Le programme principal, les fonctions, les modules liés et les tests doivent tous rester dans le périmètre. Les tests sont exécutés à la construction par SiAlors et ne sont pas embarqués dans l’application C. Une branche jamais atteinte qui demande un type ou un outil non pris en charge suffit à refuser la construction.
- Les règles liées, les services, la persistance, les modèles, les entrées du système, les droits, les fonctions indirectes, les flottants, les structures, les variantes, les types génériques, les autres collections, les tâches et les bibliothèques non prises en charge restent du ressort de SIA2. La commande ne choisit jamais une cible de remplacement à votre insu.

## Limites et diagnostics

Le [générateur](../programme/cible_c.go) vérifie la représentation après le typage. Il accepte 128 fonctions et tests et 8 192 instructions au total. Une fonction peut utiliser 32 paramètres et 2 048 registres. Le source produit est limité à 2 Mio. L’exécution plafonne à 64 niveaux d’appel, 100 000 éléments par collection, 10 000 000 d’opérations, 64 Mio de mémoire logique et 1 Mio de sortie. Le budget entier peut être abaissé avec `--budget`. Les opérations et les octets logiques permettent la comparaison avec SIA2. Ils ne mesurent ni les cycles du processeur ni la mémoire physique du processus.

Le compilateur système doit être celui d’un poste de confiance. Le lancement natif utilise un répertoire temporaire privé, des options fixées par SiAlors, une limite de 45 secondes et un lien de sortie exclusif. Une modification de `PATH` ou `CC` par le projet ne choisit pas le compilateur. Le C produit utilise le type entier étendu [`__int128`](https://gcc.gnu.org/onlinedocs/gcc/_005f_005fint128.html) et la bibliothèque C du système. Sur un autre poste compatible, après avoir contrôlé la provenance de `circuit.c`, la commande `cc -std=c11 -O2 circuit.c -o circuit` convient dans un dossier neuf. Une modification manuelle du C sort du contrat de SiAlors. Lancer du code natif inconnu reste une opération distincte qui demande un environnement adapté.

Pour refaire les comparaisons, voir le [contrôle des calculs et des refus](../scripts/cible_c.py), les [51 départs](../banc/distribution/conduite.py) et la [mesure des deux cibles](../banc/distribution/mesurer.py). La présence d’un exécutable ne garantit ni sa portabilité entre systèmes ni sa qualification pour un usage critique.
